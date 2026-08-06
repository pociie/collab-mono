export const isLight = (hex: string): boolean => {
  const h = hex.replace('#', '').padEnd(6, '0');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return true;
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  return r * 299 + g * 587 + b * 114 > 148000;
};
