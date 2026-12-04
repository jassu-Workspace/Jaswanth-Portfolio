/** Next canvas resolution scale from the average frame time in milliseconds. */
export function nextScale(scale, avgMs) {
  const next = avgMs > 22 ? scale - 0.15 : avgMs < 17.5 ? scale + 0.05 : scale;
  return Math.round(Math.min(1, Math.max(0.5, next)) * 100) / 100;
}
