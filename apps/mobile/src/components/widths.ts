import { useState } from 'react';
import { laidOut } from '../lib/laid-out';

// Measured widths by key: `measure(key)` is the onLayout of what `widths[key]` is for.
export function useWidths() {
  const [widths, setWidths] = useState<Record<string, number>>({});
  const measure = (key: string) =>
    laidOut(({ width }) => setWidths((p) => (p[key] === width ? p : { ...p, [key]: width })));
  return [widths, measure] as const;
}
