import { vi } from "vitest";

export function lastProps<P>(component: (props: P) => unknown): P {
  const call = vi.mocked(component).mock.lastCall;
  if (!call) throw new Error("The component was not rendered");
  return call[0];
}

export function renderCount(component: (...args: never[]) => unknown) {
  return vi.mocked(component).mock.calls.length;
}
