import type { AudioSettings, CadenceConfig } from '../../types';
import { createWakeLock } from './wakeLock';

export type EnginePhase =
  | 'prep'
  | 'concentric'
  | 'top_pause'
  | 'eccentric'
  | 'bottom_pause'
  | 'completed';

export interface EngineCallbacks {
  onPrepTick(secondsLeft: number): void;
  /** Progress is the fraction of the set elapsed at the phase boundary (0–1). */
  onPhaseChange(phase: EnginePhase, currentRep: number, totalReps: number, progress: number): void;
  onComplete(): void;
  /** Reps are one-based. Zero means playback stopped before the first rep. */
  onStopped(stoppedAtRep: number): void;
}

const GAIN_RAMP_SEC = 0.02;
const SCHEDULE_LEAD_SEC = 0.03;
const CLICK_SEC = 0.06;

interface Voice {
  oscillator: OscillatorNode;
  gain: GainNode;
  start: number;
  end: number;
  level: number;
  ramp: number;
  disconnect(): void;
}

interface Run {
  context: AudioContext;
  controller: AbortController;
  callbacks: EngineCallbacks;
  cycles: number;
  voices: Set<Voice>;
  repStarts: number[];
  endAt?: number;
  timer?: ReturnType<typeof setTimeout>;
}

interface Notification {
  at: number;
  notify(): void;
}

// Reuse the unlocked context across sets and engine instances on this page.
let audioContext: AudioContext | undefined;

function getAudioContext(): AudioContext {
  const browser = globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext };
  const Context = browser.AudioContext ?? browser.webkitAudioContext;
  if (!Context) throw new Error('Web Audio API indisponível.');
  if (!audioContext || audioContext.state === 'closed') audioContext = new Context();
  return audioContext;
}

function resumeAudio(context: AudioContext, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  if (context.state === 'running') return Promise.resolve(true);

  return new Promise((resolve, reject) => {
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const finish = (running: boolean) => {
      listeners.abort();
      resolve(running);
    };
    const onStateChange = () => {
      if (context.state === 'running') finish(true);
    };
    const resume = () => {
      void context.resume().then(onStateChange, (error: unknown) => {
        listeners.abort();
        reject(error);
      });
    };
    const onGesture = (event: Event) => {
      if (event.isTrusted) resume();
    };

    signal.addEventListener('abort', () => finish(false), options);
    context.addEventListener('statechange', onStateChange, options);
    if (typeof document !== 'undefined') {
      const gestureOptions = { ...options, capture: true };
      document.addEventListener('click', onGesture, gestureOptions);
      document.addEventListener('touchend', onGesture, gestureOptions);
      document.addEventListener('keydown', onGesture, gestureOptions);
    }
    // Call resume before yielding so start() can use the caller's activation.
    resume();
  });
}

function scheduleVoice(
  context: AudioContext,
  voices: Set<Voice>,
  waveform: AudioSettings['waveform'],
  level: number,
  start: number,
  end: number,
): OscillatorNode {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const ramp = Math.min(GAIN_RAMP_SEC, (end - start) / 2);
  const voice: Voice = {
    oscillator, gain, start, end, level, ramp,
    disconnect() {
      oscillator.onended = null;
      oscillator.disconnect();
      gain.disconnect();
      voices.delete(voice);
    },
  };

  oscillator.type = waveform;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(level, start + ramp);
  gain.gain.setValueAtTime(level, end - ramp);
  gain.gain.linearRampToValueAtTime(0, end);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.onended = voice.disconnect;
  voices.add(voice);
  oscillator.start(start);
  oscillator.stop(end);
  return oscillator;
}

function stopVoices(context: AudioContext, voices: Set<Voice>): void {
  const now = context.currentTime;
  for (const voice of voices) {
    if (now <= voice.start || now >= voice.end || context.state !== 'running') {
      if (now < voice.end) voice.oscillator.stop(now);
      voice.disconnect();
      continue;
    }

    const gain = voice.gain.gain;
    const releaseEnd = Math.min(now + GAIN_RAMP_SEC, voice.end);
    // Recompute the current envelope level for browsers without cancelAndHoldAtTime.
    const level = voice.level * Math.min(1, (now - voice.start) / voice.ramp,
      (voice.end - now) / voice.ramp);
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.linearRampToValueAtTime(0, releaseEnd);
    voice.oscillator.stop(releaseEnd);
    voices.delete(voice);
  }
}

function scheduleTick(
  context: AudioContext, voices: Set<Voice>, at: number, duration: number,
  frequency: number, level: number,
): void {
  const oscillator = scheduleVoice(context, voices, 'sine', level, at, at + duration);
  oscillator.frequency.setValueAtTime(frequency, at);
}

export class CadenceAudioEngine {
  private readonly wakeLock = createWakeLock();
  private run?: Run;
  private readonly restVoices = new Set<Voice>();
  private restController?: AbortController;

  async start(
    cadence: CadenceConfig,
    cycles: number,
    settings: AudioSettings,
    callbacks: EngineCallbacks,
  ): Promise<void> {
    const phases = [
      ['concentric', cadence.concentricSec],
      ['top_pause', cadence.topPauseSec],
      ['eccentric', cadence.eccentricSec],
      ['bottom_pause', cadence.bottomPauseSec],
    ] as const;
    const repDuration = phases.reduce((total, [, duration]) => total + duration, 0);
    const { baseNoteHz, peakNoteHz, waveform, prepDelaySec, volume } = settings;
    if (!Number.isSafeInteger(cycles) || cycles < 1 ||
        phases.some(([, duration]) => !Number.isFinite(duration) || duration < 0) ||
        !Number.isFinite(repDuration * cycles) || repDuration <= 0 ||
        !Number.isFinite(prepDelaySec) || prepDelaySec < 0 ||
        !Number.isFinite(baseNoteHz) || baseNoteHz <= 0 ||
        !Number.isFinite(peakNoteHz) || peakNoteHz <= 0 || !Number.isFinite(volume)) {
      throw new RangeError('Configuração de cadência ou áudio inválida.');
    }

    const context = getAudioContext();
    this.stop();
    if (this.run) return; // A callback may have started another set during stop().

    const run: Run = {
      context, callbacks, cycles, controller: new AbortController(),
      voices: new Set(), repStarts: [],
    };
    this.run = run;
    try {
      if (!await resumeAudio(context, run.controller.signal) || this.run !== run) return;

      const level = Math.max(0, Math.min(1, volume));
      const prepStart = context.currentTime + SCHEDULE_LEAD_SEC;
      const firstRepAt = prepStart + prepDelaySec;
      const repsEnd = firstRepAt + repDuration * cycles;
      const events: Notification[] = [];
      if (prepDelaySec > 0) {
        events.push({ at: prepStart, notify: () => callbacks.onPhaseChange('prep', 0, cycles, 0) });
        for (let secondsLeft = Math.ceil(prepDelaySec); secondsLeft >= 1; secondsLeft--) {
          const at = Math.max(prepStart, firstRepAt - secondsLeft);
          const duration = Math.min(CLICK_SEC, firstRepAt - at);
          scheduleTick(context, run.voices, at, duration, peakNoteHz, level * 0.2);
          events.push({ at, notify: () => callbacks.onPrepTick(secondsLeft) });
        }
      }

      // Reserve headroom for the rep click when it overlaps the next rep.
      const wave = scheduleVoice(context, run.voices, waveform, level * 0.8, firstRepAt, repsEnd);
      const clickDuration = Math.min(CLICK_SEC, repDuration);
      for (let index = 0; index < cycles; index++) {
        const repOffset = index * repDuration;
        const repEnd = firstRepAt + (index + 1) * repDuration;
        run.repStarts.push(firstRepAt + repOffset);
        let phaseOffset = 0;
        for (const [phase, duration] of phases) {
          if (duration === 0) continue;
          const at = firstRepAt + (repOffset + phaseOffset);
          const progress = (repOffset + phaseOffset) / (repDuration * cycles);
          const high = phase === 'top_pause' || phase === 'eccentric';
          wave.frequency.setValueAtTime(high ? peakNoteHz : baseNoteHz, at);
          phaseOffset += duration;
          const end = phaseOffset === repDuration ? repEnd : firstRepAt + (repOffset + phaseOffset);
          if (phase === 'concentric') wave.frequency.exponentialRampToValueAtTime(peakNoteHz, end);
          if (phase === 'eccentric') wave.frequency.exponentialRampToValueAtTime(baseNoteHz, end);
          events.push({ at, notify: () => callbacks.onPhaseChange(phase, index + 1, cycles, progress) });
        }
        scheduleTick(context, run.voices, repEnd, clickDuration, peakNoteHz * 1.5, level * 0.2);
      }

      run.endAt = repsEnd + clickDuration;
      events.push({ at: run.endAt, notify: () => this.complete(run) });
      void this.wakeLock.requestWakeLock();
      this.dispatch(run, events);
    } catch (error) {
      if (this.run === run) {
        this.clearRun(run);
        stopVoices(context, run.voices);
      }
      throw error;
    }
  }

  stop(): number {
    this.restController?.abort();
    this.restController = undefined;
    if (audioContext) stopVoices(audioContext, this.restVoices);

    const run = this.run;
    if (!run) return 0;
    const now = run.context.currentTime;
    if (run.endAt !== undefined && now >= run.endAt) {
      this.complete(run);
      return 0;
    }

    const nextRepIndex = run.repStarts.findIndex((start) => start > now);
    const stoppedAtRep = nextRepIndex < 0 ? run.repStarts.length : nextRepIndex;
    this.clearRun(run);
    stopVoices(run.context, run.voices);
    run.callbacks.onStopped(stoppedAtRep);
    return stoppedAtRep;
  }

  playRestEndBeeps(settings: AudioSettings): void {
    if (!settings.restEndBeep || !Number.isFinite(settings.peakNoteHz) ||
        settings.peakNoteHz <= 0 || !Number.isFinite(settings.volume) || settings.volume <= 0) return;

    this.restController?.abort();
    if (audioContext) stopVoices(audioContext, this.restVoices);
    const controller = new AbortController();
    this.restController = controller;
    void this.scheduleRestBeeps(settings.peakNoteHz, Math.min(1, settings.volume) * 0.25, controller);
  }

  private async scheduleRestBeeps(frequency: number, level: number, controller: AbortController): Promise<void> {
    try {
      const context = getAudioContext();
      if (!await resumeAudio(context, controller.signal) || controller.signal.aborted) return;

      const start = context.currentTime + SCHEDULE_LEAD_SEC;
      for (let index = 0; index < 3; index++) {
        scheduleTick(context, this.restVoices, start + index * 0.18, 0.10, frequency, level);
      }
    } catch {
      // Rest alerts are optional when playback is unavailable.
      if (this.restController === controller && audioContext) stopVoices(audioContext, this.restVoices);
    } finally {
      if (this.restController === controller) this.restController = undefined;
    }
  }

  private dispatch(run: Run, events: Notification[]): void {
    let index = 0;
    const notifyDueEvents = () => {
      try {
        while (this.run === run && index < events.length && events[index].at <= run.context.currentTime) {
          events[index++].notify();
        }
      } finally {
        if (this.run === run && index < events.length) {
          const msUntilNext = (events[index].at - run.context.currentTime) * 1000;
          run.timer = setTimeout(notifyDueEvents, Math.min(2_147_483_647, Math.max(8, msUntilNext)));
        }
      }
    };
    run.timer = setTimeout(notifyDueEvents, 0);
  }

  private clearRun(run: Run): void {
    this.run = undefined;
    run.controller.abort();
    clearTimeout(run.timer);
    void this.wakeLock.releaseWakeLock();
  }

  private complete(run: Run): void {
    this.clearRun(run);
    stopVoices(run.context, run.voices);
    try {
      run.callbacks.onPhaseChange('completed', run.cycles, run.cycles, 1);
    } finally {
      run.callbacks.onComplete();
    }
  }
}
