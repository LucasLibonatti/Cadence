interface LockRequest {
  sentinel?: WakeLockSentinel;
  pending?: Promise<void>;
}

export function createWakeLock() {
  let active: LockRequest | undefined;

  async function releaseSentinel(sentinel?: WakeLockSentinel): Promise<void> {
    try {
      await sentinel?.release();
    } catch {
      // The browser may already have revoked the lock.
    }
  }

  async function acquire(request: LockRequest): Promise<void> {
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      if (active === request && document.visibilityState === 'visible') {
        request.sentinel = sentinel;
      } else {
        await releaseSentinel(sentinel);
      }
    } catch {
      // Wake lock is optional and can be denied even on supported browsers.
    } finally {
      request.pending = undefined;
    }
  }

  function acquireIfVisible(request: LockRequest): Promise<void> {
    if (
      active !== request ||
      document.visibilityState !== 'visible' ||
      (request.sentinel && !request.sentinel.released)
    ) {
      return Promise.resolve();
    }

    // Defer acquisition so pending is set even if the request throws synchronously.
    return (request.pending ??= Promise.resolve().then(() => {
      if (active !== request || document.visibilityState !== 'visible') {
        request.pending = undefined;
        return;
      }
      return acquire(request);
    }));
  }

  function onVisibilityChange(): void {
    const request = active;
    if (!request || document.visibilityState !== 'visible') return;

    // A request made before the tab was hidden can still be settling.
    void Promise.resolve(request.pending).then(() => acquireIfVisible(request));
  }

  async function requestWakeLock(): Promise<void> {
    if (typeof document === 'undefined' || typeof navigator === 'undefined' ||
        typeof navigator.wakeLock?.request !== 'function') return;

    if (!active) {
      active = {};
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    await acquireIfVisible(active);
  }

  async function releaseWakeLock(): Promise<void> {
    const request = active;
    if (!request) return;

    active = undefined;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    await Promise.all([releaseSentinel(request.sentinel), request.pending]);
  }

  return { requestWakeLock, releaseWakeLock };
}

export const { requestWakeLock, releaseWakeLock } = createWakeLock();
