import { useSyncExternalStore } from "react";

// A store, not a window event: listeners that mount late still read the right value.
let done = false;
const listeners = new Set<() => void>();

export function finishIntro() {
  done = true;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useIntroDone() {
  return useSyncExternalStore(subscribe, () => done, () => false);
}
