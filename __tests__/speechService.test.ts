/// <reference types="jest" />
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import {
  NO_SPEECH_TIMEOUT_MS,
  SILENCE_AUTO_STOP_MS,
  startSpeechSession,
} from '../src/services/speechService';

type ListenerCallback = (event: any) => void;

const mockListeners = new Map<string, Set<ListenerCallback>>();

jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    isRecognitionAvailable: jest.fn(() => true),
    supportsOnDeviceRecognition: jest.fn(() => false),
    getPermissionsAsync: jest.fn(),
    requestPermissionsAsync: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
    addListener: jest.fn((eventName: string, cb: ListenerCallback) => {
      if (!mockListeners.has(eventName)) {
        mockListeners.set(eventName, new Set());
      }
      mockListeners.get(eventName)!.add(cb);
      return {
        remove: jest.fn(() => {
          mockListeners.get(eventName)?.delete(cb);
        }),
      };
    }),
  },
}));

function emitNativeEvent(eventName: string, payload?: any) {
  const callbacks = mockListeners.get(eventName);
  if (!callbacks) return;
  for (const cb of Array.from(callbacks)) {
    cb(payload);
  }
}

describe('speechService silence timeout and session lifecycle', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockListeners.clear();
    (ExpoSpeechRecognitionModule.isRecognitionAvailable as jest.Mock).mockReturnValue(
      true
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('auto-stops and completes with transcript after custom silenceTimeoutMs without calling stop()', () => {
    const onPartialResult = jest.fn();
    const onComplete = jest.fn();
    const onCancel = jest.fn();
    const onError = jest.fn();

    startSpeechSession(
      { onPartialResult, onComplete, onCancel, onError },
      { silenceTimeoutMs: 3000 }
    );

    emitNativeEvent('result', {
      results: [{ transcript: '明天早上十點開會' }],
      isFinal: false,
    });

    expect(onPartialResult).toHaveBeenCalledWith('明天早上十點開會');

    // Should not stop before 3000ms
    jest.advanceTimersByTime(2999);
    expect(ExpoSpeechRecognitionModule.stop).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();

    // At 3000ms, stop() is triggered automatically
    jest.advanceTimersByTime(1);
    expect(ExpoSpeechRecognitionModule.stop).toHaveBeenCalledTimes(1);

    // Simulate native `end` event following stop()
    emitNativeEvent('end');
    expect(onComplete).toHaveBeenCalledWith('明天早上十點開會');
    expect(onCancel).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('auto-finalizes via grace timer if native end does not arrive after silenceTimeoutMs', () => {
    const onComplete = jest.fn();
    const onCancel = jest.fn();
    const onError = jest.fn();

    startSpeechSession(
      { onComplete, onCancel, onError },
      { silenceTimeoutMs: 1500 }
    );

    emitNativeEvent('result', {
      results: [{ transcript: '買咖啡' }],
      isFinal: false,
    });

    jest.advanceTimersByTime(1500);
    expect(ExpoSpeechRecognitionModule.stop).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();

    // Grace timer (400ms) fires and saves the latest transcript
    jest.advanceTimersByTime(400);
    expect(onComplete).toHaveBeenCalledWith('買咖啡');
  });

  it('resets the silence timer whenever a new partial result arrives', () => {
    const onComplete = jest.fn();
    const onCancel = jest.fn();
    const onError = jest.fn();

    startSpeechSession(
      { onComplete, onCancel, onError },
      { silenceTimeoutMs: 3000 }
    );

    emitNativeEvent('result', {
      results: [{ transcript: '下午三點' }],
      isFinal: false,
    });

    // Advance 2000ms (less than 3000ms), then user keeps speaking
    jest.advanceTimersByTime(2000);
    expect(ExpoSpeechRecognitionModule.stop).not.toHaveBeenCalled();

    emitNativeEvent('result', {
      results: [{ transcript: '下午三點和設計團隊開會' }],
      isFinal: false,
    });

    // Advance 2000ms again (4000ms total, 2000ms since last partial) -> still listening
    jest.advanceTimersByTime(2000);
    expect(ExpoSpeechRecognitionModule.stop).not.toHaveBeenCalled();

    // Advance remaining 1000ms (3000ms since last partial) -> auto-stops
    jest.advanceTimersByTime(1000);
    expect(ExpoSpeechRecognitionModule.stop).toHaveBeenCalledTimes(1);

    emitNativeEvent('end');
    expect(onComplete).toHaveBeenCalledWith('下午三點和設計團隊開會');
  });

  it('cancels with no-speech when no speech arrives before noSpeechTimeoutMs', () => {
    const onComplete = jest.fn();
    const onCancel = jest.fn();
    const onError = jest.fn();

    startSpeechSession({ onComplete, onCancel, onError });

    jest.advanceTimersByTime(NO_SPEECH_TIMEOUT_MS - 1);
    expect(onCancel).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(ExpoSpeechRecognitionModule.abort).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledWith('no-speech');
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('does not trigger no-speech timeout once partial speech is received', () => {
    const onComplete = jest.fn();
    const onCancel = jest.fn();
    const onError = jest.fn();

    startSpeechSession(
      { onComplete, onCancel, onError },
      { silenceTimeoutMs: 8000, noSpeechTimeoutMs: 2000 }
    );

    emitNativeEvent('result', {
      results: [{ transcript: '長停頓測試' }],
      isFinal: false,
    });

    // Pass noSpeechTimeoutMs (2000ms) -> should NOT cancel
    jest.advanceTimersByTime(5000);
    expect(onCancel).not.toHaveBeenCalled();
    expect(ExpoSpeechRecognitionModule.stop).not.toHaveBeenCalled();

    // Reach 8000ms silenceTimeoutMs -> stops and completes
    jest.advanceTimersByTime(3000);
    expect(ExpoSpeechRecognitionModule.stop).toHaveBeenCalledTimes(1);
    emitNativeEvent('end');
    expect(onComplete).toHaveBeenCalledWith('長停頓測試');
  });

  it('falls back to SILENCE_AUTO_STOP_MS when invalid silenceTimeoutMs is provided', () => {
    const onComplete = jest.fn();
    const onCancel = jest.fn();
    const onError = jest.fn();

    startSpeechSession(
      { onComplete, onCancel, onError },
      { silenceTimeoutMs: -500 }
    );

    emitNativeEvent('result', {
      results: [{ transcript: '預設時間測試' }],
      isFinal: false,
    });

    jest.advanceTimersByTime(SILENCE_AUTO_STOP_MS - 1);
    expect(ExpoSpeechRecognitionModule.stop).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(ExpoSpeechRecognitionModule.stop).toHaveBeenCalledTimes(1);
  });
});
