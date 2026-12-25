// WCAG 2.x relative luminance of a #RRGGBB color.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// A #RRGGBBAA tint laid over an opaque #RRGGBB background, as the screen shows it.
export function over(tint: string, bg: string): string {
  const a = Number.parseInt(tint.slice(7, 9), 16) / 255;
  const mix = [1, 3, 5].map((i) => {
    const f = Number.parseInt(tint.slice(i, i + 2), 16);
    const b = Number.parseInt(bg.slice(i, i + 2), 16);
    return Math.round(f * a + b * (1 - a))
      .toString(16)
      .padStart(2, '0');
  });
  return `#${mix.join('')}`;
}
