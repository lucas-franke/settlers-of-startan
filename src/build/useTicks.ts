import { useState } from 'react';

export const TICKS_KEY = 'startan.build';

function load(map: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(TICKS_KEY) ?? 'null');
    if (saved && typeof saved === 'object' && 'map' in saved && saved.map === map && 'ticks' in saved && Array.isArray(saved.ticks)) {
      return saved.ticks.filter((tick): tick is string => typeof tick === 'string');
    }
  } catch {
    // Storage is blocked or holds junk: start without ticks.
  }
  return [];
}

/** Ticked rows, kept on the device for one map only. */
export function useTicks(map: string): [ReadonlySet<string>, (id: string) => void] {
  const [ticks, setTicks] = useState(() => new Set(load(map)));
  const toggle = (id: string) => {
    const next = new Set(ticks);
    if (!next.delete(id)) next.add(id);
    setTicks(next);
    try {
      localStorage.setItem(TICKS_KEY, JSON.stringify({ map, ticks: [...next] }));
    } catch {
      // Ticks then only last while the view is open.
    }
  };
  return [ticks, toggle];
}
