import {
  ExpoSpeechRecognitionModule,
  type ExpoSpeechRecognitionErrorCode,
  type ExpoSpeechRecognitionErrorEvent,
  type ExpoSpeechRecognitionResultEvent,
} from 'expo-speech-recognition';
import { tStatic } from '../i18n/useTranslation';

export const DEFAULT_SPEECH_LANG = 'zh-TW';
export const SILENCE_AUTO_STOP_MS = 1800;
export const NO_SPEECH_TIMEOUT_MS = 5000;
const FINALIZE_GRACE_MS = 400;

export interface PermissionResult {
  granted: boolean;
  canAskAgain: boolean;
  status: string;
}

export type SpeechCancelReason = 'user' | 'no-speech';

export interface SpeechSessionCallbacks {
  onStart?: () => void;
  onPartialResult?: (transcript: string) => void;
  onVolumeChange?: (normalizedVolume: number) => void;
  onComplete: (finalTranscript: string) => void;
  onCancel: (reason: SpeechCancelReason) => void;
  onError: (message: string, code?: ExpoSpeechRecognitionErrorCode | 'unavailable') => void;
}

export interface SpeechSessionOptions {
  lang?: string;
  silenceTimeoutMs?: number;
  noSpeechTimeoutMs?: number;
}

export interface SpeechSessionHandle {
  /** Stop listening and commit the current transcript (if non-empty). */
  stop: () => void;
  /** Abort listening immediately without saving. */
  cancel: () => void;
}

interface RemovableSubscription {
  remove: () => void;
}

export async function getSpeechPermissionStatus(): Promise<PermissionResult> {
  try {
    const res = await ExpoSpeechRecognitionModule.getPermissionsAsync();
    return {
      granted: res.granted,
      canAskAgain: res.canAskAgain,
      status: res.status,
    };
  } catch {
    return { granted: false, canAskAgain: false, status: 'undetermined' };
  }
}

export async function requestSpeechPermissions(): Promise<PermissionResult> {
  try {
    const res = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    return {
      granted: res.granted,
      canAskAgain: res.canAskAgain,
      status: res.status,
    };
  } catch {
    return { granted: false, canAskAgain: false, status: 'denied' };
  }
}

function normalizeVolume(rawValue: number): number {
  if (!Number.isFinite(rawValue) || rawValue <= 0) {
    return 0;
  }
  return Math.min(1, rawValue / 10);
}

function mapSpeechErrorMessage(
  code: ExpoSpeechRecognitionErrorCode,
  isOfflineFallback: boolean
): string {
  switch (code) {
    case 'not-allowed':
      return tStatic('speechError.notAllowed');
    case 'network':
      return isOfflineFallback
        ? tStatic('speechError.networkOfflineFailed')
        : tStatic('speechError.networkUnavailable');
    case 'language-not-supported':
      return tStatic('speechError.languageNotSupported');
    case 'service-not-allowed':
      return tStatic('speechError.serviceNotAllowed');
    case 'audio-capture':
      return tStatic('speechError.audioCapture');
    case 'busy':
    case 'too-many-requests':
      return tStatic('speechError.busy');
    case 'interrupted':
      return tStatic('speechError.interrupted');
    default:
      return tStatic('speechError.default');
  }
}

/**
 * Starts a single speech recognition session with streaming partial results,
 * silence auto-stop (~1.8s), 5-second no-speech auto-cancel, and offline fallback.
 */
export function startSpeechSession(
  callbacks: SpeechSessionCallbacks,
  options: SpeechSessionOptions = {}
): SpeechSessionHandle {
  const lang = options.lang ?? DEFAULT_SPEECH_LANG;
  const silenceTimeoutMs =
    typeof options.silenceTimeoutMs === 'number' &&
    Number.isFinite(options.silenceTimeoutMs) &&
    options.silenceTimeoutMs > 0
      ? Math.round(options.silenceTimeoutMs)
      : SILENCE_AUTO_STOP_MS;
  const noSpeechTimeoutMs =
    typeof options.noSpeechTimeoutMs === 'number' &&
    Number.isFinite(options.noSpeechTimeoutMs) &&
    options.noSpeechTimeoutMs > 0
      ? Math.round(options.noSpeechTimeoutMs)
      : NO_SPEECH_TIMEOUT_MS;

  let settled = false;
  let stopping = false;
  let speechDetected = false;
  let latestTranscript = '';
  let triedOfflineFallback = false;
  let ignoringTrailingEnd = false;

  let noSpeechTimer: ReturnType<typeof setTimeout> | null = null;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;
  let finalizeGraceTimer: ReturnType<typeof setTimeout> | null = null;
  const subscriptions: RemovableSubscription[] = [];

  const clearTimers = () => {
    if (noSpeechTimer !== null) {
      clearTimeout(noSpeechTimer);
      noSpeechTimer = null;
    }
    if (silenceTimer !== null) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (finalizeGraceTimer !== null) {
      clearTimeout(finalizeGraceTimer);
      finalizeGraceTimer = null;
    }
  };

  const cleanup = () => {
    clearTimers();
    while (subscriptions.length > 0) {
      const sub = subscriptions.pop();
      try {
        sub?.remove();
      } catch {
        // ignore listener cleanup errors
      }
    }
  };

  const settleComplete = (transcript: string) => {
    if (settled) return;
    settled = true;
    cleanup();
    const trimmed = transcript.trim();
    if (trimmed.length > 0) {
      callbacks.onComplete(trimmed);
    } else {
      callbacks.onCancel('no-speech');
    }
  };

  const settleCancel = (reason: SpeechCancelReason) => {
    if (settled) return;
    settled = true;
    cleanup();
    callbacks.onCancel(reason);
  };

  const settleError = (
    message: string,
    code?: ExpoSpeechRecognitionErrorCode | 'unavailable'
  ) => {
    if (settled) return;
    settled = true;
    cleanup();
    callbacks.onError(message, code);
  };

  const requestStopAndFinalize = () => {
    if (settled || stopping) return;
    stopping = true;
    clearTimers();
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      settleComplete(latestTranscript);
      return;
    }
    // Safety net in case native `end` or final `result` does not arrive promptly
    finalizeGraceTimer = setTimeout(() => {
      settleComplete(latestTranscript);
    }, FINALIZE_GRACE_MS);
  };

  const resetSilenceTimer = () => {
    if (silenceTimer !== null) {
      clearTimeout(silenceTimer);
    }
    silenceTimer = setTimeout(() => {
      if (!settled) {
        requestStopAndFinalize();
      }
    }, silenceTimeoutMs);
  };

  const startNoSpeechTimer = () => {
    if (noSpeechTimer !== null) {
      clearTimeout(noSpeechTimer);
    }
    noSpeechTimer = setTimeout(() => {
      if (settled) return;
      if (latestTranscript.trim().length > 0) {
        requestStopAndFinalize();
        return;
      }
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        // ignore
      }
      settleCancel('no-speech');
    }, noSpeechTimeoutMs);
  };

  const startNativeRecognition = (requiresOnDeviceRecognition: boolean) => {
    ExpoSpeechRecognitionModule.start({
      lang,
      interimResults: true,
      continuous: false,
      requiresOnDeviceRecognition,
      addsPunctuation: false,
      volumeChangeEventOptions: {
        enabled: true,
        intervalMillis: 100,
      },
    });
  };

  // Pre-check recognition availability
  try {
    if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
      settleError(
        tStatic('speechError.unavailable'),
        'unavailable'
      );
      return {
        stop: () => {},
        cancel: () => {},
      };
    }
  } catch {
    // Proceed and let start() surface any concrete native error
  }

  subscriptions.push(
    ExpoSpeechRecognitionModule.addListener('start', () => {
      if (settled) return;
      ignoringTrailingEnd = false;
      callbacks.onStart?.();
    }),
    ExpoSpeechRecognitionModule.addListener('speechstart', () => {
      if (settled) return;
      speechDetected = true;
      if (noSpeechTimer !== null) {
        clearTimeout(noSpeechTimer);
        noSpeechTimer = null;
      }
    }),
    ExpoSpeechRecognitionModule.addListener(
      'result',
      (event: ExpoSpeechRecognitionResultEvent) => {
        if (settled) return;
        const transcript = event.results?.[0]?.transcript ?? '';
        const trimmed = transcript.trim();

        if (trimmed.length > 0) {
          speechDetected = true;
          latestTranscript = trimmed;
          if (noSpeechTimer !== null) {
            clearTimeout(noSpeechTimer);
            noSpeechTimer = null;
          }
          callbacks.onPartialResult?.(trimmed);

          if (event.isFinal) {
            settleComplete(trimmed);
            return;
          }
          if (!stopping) {
            resetSilenceTimer();
          }
        } else if (event.isFinal && stopping) {
          settleComplete(latestTranscript);
        }
      }
    ),
    ExpoSpeechRecognitionModule.addListener('speechend', () => {
      if (settled || stopping) return;
      if (latestTranscript.trim().length > 0) {
        resetSilenceTimer();
      }
    }),
    ExpoSpeechRecognitionModule.addListener('volumechange', (event) => {
      if (settled) return;
      callbacks.onVolumeChange?.(normalizeVolume(event.value));
    }),
    ExpoSpeechRecognitionModule.addListener('nomatch', () => {
      if (settled) return;
      if (latestTranscript.trim().length > 0) {
        settleComplete(latestTranscript);
      } else {
        settleCancel('no-speech');
      }
    }),
    ExpoSpeechRecognitionModule.addListener('end', () => {
      if (settled) return;
      if (ignoringTrailingEnd) {
        ignoringTrailingEnd = false;
        return;
      }
      if (latestTranscript.trim().length > 0) {
        settleComplete(latestTranscript);
      } else {
        settleCancel('no-speech');
      }
    }),
    ExpoSpeechRecognitionModule.addListener(
      'error',
      (event: ExpoSpeechRecognitionErrorEvent) => {
        if (settled) return;
        const code = event.error;

        if (code === 'aborted') {
          settleCancel('user');
          return;
        }

        if (code === 'no-speech' || code === 'speech-timeout') {
          if (latestTranscript.trim().length > 0) {
            settleComplete(latestTranscript);
          } else {
            settleCancel('no-speech');
          }
          return;
        }

        // Graceful offline fallback when network is unavailable and device supports on-device STT
        if (
          code === 'network' &&
          !triedOfflineFallback &&
          !speechDetected &&
          latestTranscript.length === 0
        ) {
          let supportsOnDevice = false;
          try {
            supportsOnDevice =
              ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
          } catch {
            supportsOnDevice = false;
          }
          if (supportsOnDevice) {
            triedOfflineFallback = true;
            ignoringTrailingEnd = true;
            try {
              startNoSpeechTimer();
              startNativeRecognition(true);
              return;
            } catch {
              ignoringTrailingEnd = false;
              // Fall through to error reporting
            }
          }
        }

        // If we already captured usable speech before a trailing error, save it instead of discarding
        if (latestTranscript.trim().length > 0 && code !== 'not-allowed') {
          settleComplete(latestTranscript);
          return;
        }

        settleError(mapSpeechErrorMessage(code, triedOfflineFallback), code);
      }
    )
  );

  startNoSpeechTimer();

  try {
    startNativeRecognition(false);
  } catch {
    settleError(tStatic('speechError.startFailed'), 'unknown');
  }

  return {
    stop: () => {
      if (settled) return;
      if (latestTranscript.trim().length > 0) {
        requestStopAndFinalize();
      } else {
        try {
          ExpoSpeechRecognitionModule.abort();
        } catch {
          // ignore
        }
        settleCancel('no-speech');
      }
    },
    cancel: () => {
      if (settled) return;
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        // ignore
      }
      settleCancel('user');
    },
  };
}
