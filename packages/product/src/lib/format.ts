/** 2164673 → "2,164,673" */
export const full = (n: number): string => n.toLocaleString('en-US');

/**
 * The way the apps abbreviate counts: 2164673 → "2.16M", 114008 → "114K",
 * 15712 → "15.7K", 834 → "834". Truncates rather than rounds, so an
 * abbreviated figure never reads higher than the real one.
 */
export const compact = (n: number): string => {
  const cut = (v: number, dp: number) => (Math.floor(v * 10 ** dp) / 10 ** dp).toFixed(dp).replace(/\.?0+$/, '');
  if (n >= 1e6) return `${cut(n / 1e6, 2)}M`;
  if (n >= 1e5) return `${Math.floor(n / 1e3)}K`;
  if (n >= 1e4) return `${cut(n / 1e3, 1)}K`;
  return full(n);
};
