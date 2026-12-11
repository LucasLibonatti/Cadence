import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AudioSettings, CadenceConfig } from '../../types';

const settings: AudioSettings = {
  baseNoteHz: 261.63,
  peakNoteHz: 392,
  waveform: 'triangle',
  prepDelaySec: 2,
  volume: 0.5,
  restEndBeep: true,
};

const cadence: CadenceConfig = {
  concentricSec: 1,
  topPauseSec: 1,
  eccentricSec: 2,
  bottomPauseSec: 1,
};

function createCallbacks() {
  return {
    onPrepTick: vi.fn(),
    onPhaseChange: vi.fn(),
    onComplete: vi.fn(),
    onStopped: vi.fn(),
  };
}

function createOscillator() {
  return {
    type: 'sine',
    frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as (() => void) | null,
  };
}

function createGain() {
  return {
    gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
}

class TestAudioContext extends EventTarget {
  state = 'running';
  readonly destination = {};
  readonly oscillators: ReturnType<typeof createOscillator>[] = [];
  readonly gains: ReturnType<typeof createGain>[] = [];
  readonly resume = vi.fn(async () => { this.state = 'running'; });
  clockOverride?: number;

  get currentTime() {
    return this.clockOverride ?? Date.now() / 1000;
  }

  createOscillator() {
    const oscillator = createOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }

  createGain() {
    const gain = createGain();
    this.gains.push(gain);
    return gain;
  }
}

class TestDocument extends EventTarget {
  visibilityState = 'visible';
}

function createSentinel() {
  return { released: false, release: vi.fn(async () => {}) };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((settle) => { resolve = settle; });
  return { promise, resolve };
}

let context: TestAudioContext;
let testDocument: TestDocument;

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(0);
  context = new TestAudioContext();
  testDocument = new TestDocument();
  vi.stubGlobal('AudioContext', class { constructor() { return context; } });
  vi.stubGlobal('document', testDocument);
  vi.stubGlobal('navigator', {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('CadenceAudioEngine', () => {
  it('schedules the countdown, both pitch ramps, each phase and completion on the audio clock', async () => {
    const { CadenceAudioEngine } = await import('./index');
    const engine = new CadenceAudioEngine();
    const callbacks = createCallbacks();
    await engine.start(cadence, 2, settings, callbacks);

    const [prepClick, , wave, repClick] = context.oscillators;
    expect(prepClick.start).toHaveBeenCalledWith(0.03);
    expect(wave.type).toBe('triangle');
    expect(wave.start).toHaveBeenCalledWith(2.03);
    const ramps = wave.frequency.exponentialRampToValueAtTime.mock.calls;
    expect(ramps.map(([frequency]) => frequency)).toEqual([392, 261.63, 392, 261.63]);
    [3.03, 6.03, 8.03, 11.03].forEach((at, index) => expect(ramps[index][1]).toBeCloseTo(at));
    expect(repClick.start.mock.calls[0][0]).toBeCloseTo(7.03);
    expect(context.gains[2].gain.linearRampToValueAtTime.mock.calls[0][1]).toBeCloseTo(2.05);

    await vi.advanceTimersByTimeAsync(12_200);
    expect(callbacks.onPrepTick.mock.calls).toEqual([[2], [1]]);
    expect(callbacks.onPhaseChange.mock.calls).toEqual([
      ['prep', 0, 2, 0],
      ['concentric', 1, 2, 0], ['top_pause', 1, 2, 0.1], ['eccentric', 1, 2, 0.2],
      ['bottom_pause', 1, 2, 0.4], ['concentric', 2, 2, 0.5], ['top_pause', 2, 2, 0.6],
      ['eccentric', 2, 2, 0.7], ['bottom_pause', 2, 2, 0.9], ['completed', 2, 2, 1],
    ]);
    expect(callbacks.onComplete).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops the rep at the audio boundary even when no UI timers have run', async () => {
    const { CadenceAudioEngine } = await import('./index');
    const engine = new CadenceAudioEngine();
    const callbacks = createCallbacks();
    await engine.start({ ...cadence, topPauseSec: 0 }, 3, { ...settings, prepDelaySec: 0 }, callbacks);

    const [wave, , futureClick] = context.oscillators;
    context.clockOverride = 4.03;
    expect(engine.stop()).toBe(2);
    expect(callbacks.onStopped).toHaveBeenCalledExactlyOnceWith(2);
    expect(wave.stop.mock.calls.at(-1)?.[0]).toBeCloseTo(4.05);
    expect(context.gains[0].gain.linearRampToValueAtTime.mock.calls.at(-1)?.[0]).toBe(0);
    expect(futureClick.disconnect).toHaveBeenCalledOnce();
    wave.onended?.();
    expect(wave.disconnect).toHaveBeenCalledOnce();
    await vi.runAllTimersAsync();
    expect(callbacks.onPhaseChange).not.toHaveBeenCalled();
    expect(callbacks.onComplete).not.toHaveBeenCalled();
  });

  it('attempts resume synchronously and can stop while activation is pending', async () => {
    const { CadenceAudioEngine } = await import('./index');
    const engine = new CadenceAudioEngine();
    const callbacks = createCallbacks();
    context.state = 'suspended';
    const resume = deferred<void>();
    context.resume.mockReturnValueOnce(resume.promise);

    const started = engine.start(cadence, 2, settings, callbacks);
    expect(context.resume).toHaveBeenCalledOnce();
    expect(engine.stop()).toBe(0);
    await started;
    resume.resolve();
    expect(callbacks.onStopped).toHaveBeenCalledExactlyOnceWith(0);
    expect(context.oscillators).toHaveLength(0);
  });

  it('honors the rest beep setting and schedules exactly three ramped beeps', async () => {
    const { CadenceAudioEngine } = await import('./index');
    const engine = new CadenceAudioEngine();
    engine.playRestEndBeeps({ ...settings, restEndBeep: false });
    await vi.advanceTimersByTimeAsync(0);
    expect(context.oscillators).toHaveLength(0);

    engine.playRestEndBeeps(settings);
    await vi.advanceTimersByTimeAsync(0);
    expect(context.oscillators).toHaveLength(3);
    for (const [index, oscillator] of context.oscillators.entries()) {
      expect(oscillator.start.mock.calls[0][0]).toBeCloseTo(0.03 + index * 0.18);
      expect(context.gains[index].gain.linearRampToValueAtTime.mock.calls.at(-1)?.[0]).toBe(0);
    }
  });
});

describe('Screen Wake Lock', () => {
  it('reacquires a revoked lock when visible and removes the listener on release', async () => {
    const { requestWakeLock, releaseWakeLock } = await import('./index');
    const first = createSentinel();
    const second = createSentinel();
    const request = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    vi.stubGlobal('navigator', { wakeLock: { request } });
    await requestWakeLock();

    testDocument.visibilityState = 'hidden';
    first.released = true;
    testDocument.dispatchEvent(new Event('visibilitychange'));
    expect(request).toHaveBeenCalledExactlyOnceWith('screen');
    testDocument.visibilityState = 'visible';
    testDocument.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(request).toHaveBeenCalledTimes(2);

    await releaseWakeLock();
    expect(second.release).toHaveBeenCalledOnce();
    testDocument.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('releases a sentinel granted after stop and tolerates a missing API', async () => {
    const { requestWakeLock, releaseWakeLock } = await import('./index');
    await expect(requestWakeLock()).resolves.toBeUndefined();

    const sentinel = createSentinel();
    const pending = deferred<typeof sentinel>();
    const request = vi.fn().mockReturnValue(pending.promise);
    vi.stubGlobal('navigator', { wakeLock: { request } });
    const acquiring = requestWakeLock();
    await Promise.resolve();
    expect(request).toHaveBeenCalledOnce();

    const releasing = releaseWakeLock();
    pending.resolve(sentinel);
    await Promise.all([acquiring, releasing]);
    expect(sentinel.release).toHaveBeenCalledOnce();
  });
});
