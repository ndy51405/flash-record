import type { AppStateStatus } from 'react-native';
import { create } from 'zustand';
import {
  createRecord,
  deleteRecord,
  listRecords,
  updateRecord,
  updateRecordLocation,
} from '../db/recordRepository';
import { initDatabase } from '../db/schema';
import {
  getLocationPermissionStatus,
  requestLocationPermission,
  startLocationWarmup,
  type LocationSnapshot,
  type LocationWarmupHandle,
} from '../services/locationService';
import {
  getSpeechPermissionStatus,
  requestSpeechPermissions,
  startSpeechSession,
  type SpeechSessionHandle,
} from '../services/speechService';
import { parseSpokenTime } from '../services/timeParser';
import { tStatic } from '../i18n/useTranslation';
import { useSettingsStore } from './useSettingsStore';
import type {
  RecordItem,
  UpdateLocationInput,
  UpdateRecordInput,
} from '../types/record';

export type RecordingState = 'idle' | 'listening' | 'saving';

export const WARM_RESUME_AUTO_RECORD_MS = 30_000;

export interface RecordStoreState {
  records: RecordItem[];
  searchQuery: string;
  isInitialized: boolean;
  isLoading: boolean;

  recordingState: RecordingState;
  partialTranscript: string;
  volumeLevel: number;
  micPermissionDenied: boolean;
  speechError: string | null;

  lastSavedRecord: RecordItem | null;

  initialize: () => Promise<void>;
  loadRecords: (query?: string) => Promise<void>;
  setSearchQuery: (q: string) => void;
  startVoiceSession: () => Promise<void>;
  finishVoiceSession: () => void;
  cancelVoiceSession: () => void;
  addManualRecord: (
    content: string,
    occurredAt: number,
    isTimeSpecified: boolean,
    location?: UpdateLocationInput
  ) => Promise<RecordItem | null>;
  editRecord: (
    id: string,
    patch: UpdateRecordInput
  ) => Promise<RecordItem | null>;
  removeRecord: (id: string) => Promise<void>;
  dismissSnackbar: () => void;
  clearSpeechError: () => void;
  handleAppStateChange: (nextState: AppStateStatus) => void;
}

let initPromise: Promise<void> | null = null;
let activeSpeechSession: SpeechSessionHandle | null = null;
let activeLocationWarmup: LocationWarmupHandle | null = null;
let backgroundedAt: number | null = null;
let lastAppState: AppStateStatus = 'active';

function sortRecords(items: RecordItem[]): RecordItem[] {
  return [...items].sort((a, b) => {
    if (b.occurredAt !== a.occurredAt) {
      return b.occurredAt - a.occurredAt;
    }
    return b.createdAt - a.createdAt;
  });
}

function matchesSearchQuery(record: RecordItem, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;
  return record.content.toLowerCase().includes(trimmed);
}

function scheduleLocationBackfill(
  recordId: string,
  initialSnapshot: LocationSnapshot,
  warmup: LocationWarmupHandle,
  applyLocation: (id: string, loc: LocationSnapshot) => void
): void {
  if (
    initialSnapshot.locationStatus === 'precise' ||
    initialSnapshot.locationStatus === 'denied' ||
    initialSnapshot.locationStatus === 'unavailable'
  ) {
    return;
  }

  void warmup.waitForPrecise().then(async (finalLoc) => {
    if (!finalLoc) return;

    const shouldUpdate =
      finalLoc.locationStatus === 'precise' ||
      (initialSnapshot.locationStatus === 'pending' &&
        finalLoc.locationStatus !== 'pending');

    if (!shouldUpdate) return;

    try {
      await updateRecordLocation(recordId, finalLoc);
      applyLocation(recordId, finalLoc);
    } catch {
      // Ignore backfill DB error if record was deleted in the meantime
    }
  });
}

export const useRecordStore = create<RecordStoreState>((set, get) => {
  const applyLocationToState = (id: string, loc: LocationSnapshot) => {
    set((state) => ({
      records: state.records.map((rec) =>
        rec.id === id
          ? {
              ...rec,
              latitude: loc.latitude,
              longitude: loc.longitude,
              accuracy: loc.accuracy,
              locationCapturedAt: loc.locationCapturedAt,
              locationStatus: loc.locationStatus,
              updatedAt: Date.now(),
            }
          : rec
      ),
      lastSavedRecord:
        state.lastSavedRecord?.id === id
          ? {
              ...state.lastSavedRecord,
              latitude: loc.latitude,
              longitude: loc.longitude,
              accuracy: loc.accuracy,
              locationCapturedAt: loc.locationCapturedAt,
              locationStatus: loc.locationStatus,
              updatedAt: Date.now(),
            }
          : state.lastSavedRecord,
    }));
  };

  const saveVoiceTranscript = async (
    rawTranscript: string,
    warmup: LocationWarmupHandle
  ) => {
    const trimmed = rawTranscript.trim();
    if (!trimmed) {
      warmup.cancel();
      set({
        recordingState: 'idle',
        partialTranscript: '',
        volumeLevel: 0,
      });
      return;
    }

    set({ recordingState: 'saving' });

    try {
      const now = new Date();
      const parsed = parseSpokenTime(trimmed, now);
      const initialLoc = warmup.getBestSnapshot();

      const saved = await createRecord({
        content: parsed.content,
        occurredAt: parsed.occurredAt.getTime(),
        createdAt: now.getTime(),
        isTimeSpecified: parsed.isTimeSpecified,
        inputMethod: 'voice',
        latitude: initialLoc.latitude,
        longitude: initialLoc.longitude,
        accuracy: initialLoc.accuracy,
        locationCapturedAt: initialLoc.locationCapturedAt,
        locationStatus: initialLoc.locationStatus,
      });

      set((state) => {
        const nextRecords = matchesSearchQuery(saved, state.searchQuery)
          ? sortRecords([saved, ...state.records])
          : state.records;
        return {
          records: nextRecords,
          recordingState: 'idle',
          partialTranscript: '',
          volumeLevel: 0,
          speechError: null,
          lastSavedRecord: saved,
        };
      });

      scheduleLocationBackfill(saved.id, initialLoc, warmup, applyLocationToState);
    } catch {
      warmup.cancel();
      set({
        recordingState: 'idle',
        partialTranscript: '',
        volumeLevel: 0,
        speechError: tStatic('storeError.saveFailed'),
      });
    }
  };

  return {
    records: [],
    searchQuery: '',
    isInitialized: false,
    isLoading: false,

    recordingState: 'idle',
    partialTranscript: '',
    volumeLevel: 0,
    micPermissionDenied: false,
    speechError: null,

    lastSavedRecord: null,

    initialize: async () => {
      if (get().isInitialized) return;
      if (initPromise) return initPromise;

      initPromise = (async () => {
        set({ isLoading: true });

        // Run DB init + initial records load in parallel with permission checks & auto-record
        const dbTask = initDatabase()
          .then(() => listRecords(''))
          .then((items) => {
            set({ records: items, isLoading: false });
          })
          .catch(() => {
            set({ isLoading: false });
          });

        // Request/check permissions and immediately start cold-start voice recording
        let speechPerm = await getSpeechPermissionStatus();
        if (!speechPerm.granted && speechPerm.canAskAgain) {
          speechPerm = await requestSpeechPermissions();
        }

        // Only prompt for location on first launch ('undetermined'); never nag if denied
        const locPerm = await getLocationPermissionStatus();
        if (
          !locPerm.granted &&
          locPerm.status === 'undetermined' &&
          locPerm.canAskAgain
        ) {
          await requestLocationPermission();
        }

        if (speechPerm.granted) {
          set({ micPermissionDenied: false });
          void get().startVoiceSession();
        } else {
          set({ micPermissionDenied: true });
        }

        await dbTask;
        set({ isInitialized: true });
      })().finally(() => {
        initPromise = null;
      });

      return initPromise;
    },

    loadRecords: async (query?: string) => {
      const effectiveQuery = query !== undefined ? query : get().searchQuery;
      set({ isLoading: true });
      try {
        const items = await listRecords(effectiveQuery);
        set({ records: items, isLoading: false });
      } catch {
        set({ isLoading: false });
      }
    },

    setSearchQuery: (q: string) => {
      set({ searchQuery: q });
    },

    startVoiceSession: async () => {
      if (get().recordingState !== 'idle') return;

      let perm = await getSpeechPermissionStatus();
      if (!perm.granted && perm.canAskAgain) {
        perm = await requestSpeechPermissions();
      }
      if (!perm.granted) {
        set({ micPermissionDenied: true, speechError: null });
        return;
      }

      // Clean up any stale handles
      activeSpeechSession?.cancel();
      activeSpeechSession = null;
      activeLocationWarmup?.cancel();
      activeLocationWarmup = null;

      set({
        micPermissionDenied: false,
        speechError: null,
        partialTranscript: '',
        volumeLevel: 0,
        recordingState: 'listening',
      });

      const warmup = startLocationWarmup();
      activeLocationWarmup = warmup;

      if (!useSettingsStore.getState().isLoaded) {
        await useSettingsStore.getState().loadSettings();
      }

      const silenceTimeoutMs = useSettingsStore
        .getState()
        .getRecordingSilenceTimeoutMs();

      activeSpeechSession = startSpeechSession(
        {
          onPartialResult: (transcript) => {
            set({ partialTranscript: transcript });
          },
          onVolumeChange: (volume) => {
            set({ volumeLevel: volume });
          },
          onComplete: (finalTranscript) => {
            activeSpeechSession = null;
            if (activeLocationWarmup === warmup) {
              activeLocationWarmup = null;
            }
            void saveVoiceTranscript(finalTranscript, warmup);
          },
          onCancel: () => {
            activeSpeechSession = null;
            if (activeLocationWarmup === warmup) {
              activeLocationWarmup = null;
            }
            warmup.cancel();
            set({
              recordingState: 'idle',
              partialTranscript: '',
              volumeLevel: 0,
            });
          },
          onError: (message, code) => {
            activeSpeechSession = null;
            if (activeLocationWarmup === warmup) {
              activeLocationWarmup = null;
            }
            warmup.cancel();
            set({
              recordingState: 'idle',
              partialTranscript: '',
              volumeLevel: 0,
              speechError: message,
              micPermissionDenied:
                code === 'not-allowed' ? true : get().micPermissionDenied,
            });
          },
        },
        { silenceTimeoutMs }
      );
    },

    finishVoiceSession: () => {
      if (activeSpeechSession) {
        activeSpeechSession.stop();
      } else if (get().recordingState === 'listening') {
        set({
          recordingState: 'idle',
          partialTranscript: '',
          volumeLevel: 0,
        });
      }
    },

    cancelVoiceSession: () => {
      if (activeSpeechSession) {
        activeSpeechSession.cancel();
        activeSpeechSession = null;
      }
      if (activeLocationWarmup) {
        activeLocationWarmup.cancel();
        activeLocationWarmup = null;
      }
      set({
        recordingState: 'idle',
        partialTranscript: '',
        volumeLevel: 0,
      });
    },

    addManualRecord: async (
      content: string,
      occurredAt: number,
      isTimeSpecified: boolean,
      location?: UpdateLocationInput
    ) => {
      const trimmed = content.trim();
      if (!trimmed) return null;

      const warmup = location ? null : startLocationWarmup();
      const initialLoc = location ?? warmup!.getBestSnapshot();

      const saved = await createRecord({
        content: trimmed,
        occurredAt,
        isTimeSpecified,
        inputMethod: 'manual',
        latitude: initialLoc.latitude,
        longitude: initialLoc.longitude,
        accuracy: initialLoc.accuracy,
        locationCapturedAt: initialLoc.locationCapturedAt,
        locationStatus: initialLoc.locationStatus,
      });

      set((state) => {
        const nextRecords = matchesSearchQuery(saved, state.searchQuery)
          ? sortRecords([saved, ...state.records])
          : state.records;
        return {
          records: nextRecords,
          lastSavedRecord: saved,
        };
      });

      if (warmup) {
        scheduleLocationBackfill(saved.id, initialLoc, warmup, applyLocationToState);
      }
      return saved;
    },

    editRecord: async (id: string, patch: UpdateRecordInput) => {
      const updated = await updateRecord(id, patch);
      if (!updated) return null;

      set((state) => {
        const filtered = state.records.filter((r) => r.id !== id);
        const nextRecords = matchesSearchQuery(updated, state.searchQuery)
          ? sortRecords([updated, ...filtered])
          : filtered;
        return {
          records: nextRecords,
          lastSavedRecord:
            state.lastSavedRecord?.id === id ? updated : state.lastSavedRecord,
        };
      });

      return updated;
    },

    removeRecord: async (id: string) => {
      await deleteRecord(id);
      set((state) => ({
        records: state.records.filter((r) => r.id !== id),
        lastSavedRecord:
          state.lastSavedRecord?.id === id ? null : state.lastSavedRecord,
      }));
    },

    dismissSnackbar: () => {
      set({ lastSavedRecord: null });
    },

    clearSpeechError: () => {
      set({ speechError: null });
    },

    handleAppStateChange: (nextState: AppStateStatus) => {
      const prevState = lastAppState;
      lastAppState = nextState;

      if (nextState === 'background') {
        backgroundedAt = Date.now();
        if (get().recordingState === 'listening') {
          get().cancelVoiceSession();
        }
        return;
      }

      if (nextState === 'active' && prevState !== 'active') {
        const elapsedMs =
          backgroundedAt !== null ? Date.now() - backgroundedAt : 0;
        backgroundedAt = null;

        // Refresh mic permission state in case user just returned from Settings
        void getSpeechPermissionStatus().then((perm) => {
          if (perm.granted && get().micPermissionDenied) {
            set({ micPermissionDenied: false });
          }
          if (
            perm.granted &&
            elapsedMs > WARM_RESUME_AUTO_RECORD_MS &&
            get().isInitialized &&
            get().recordingState === 'idle'
          ) {
            void get().startVoiceSession();
          }
        });
      }
    },
  };
});
