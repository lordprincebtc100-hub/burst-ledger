export function reference(a, k = 1000) {
  const s = [...a].sort((x, y) => x - y);
  let peak = 0,
    endMs = 0;
  s.forEach((v, i) => {
    let l = 0,
      h = i;
    while (l < h) {
      const m = (l + h) >> 1;
      if (s[m] <= v - k) l = m + 1;
      else h = m;
    }
    if (i - l + 1 > peak) {
      peak = i - l + 1;
      endMs = v;
    }
  });
  return { peak, endMs };
}
export function generate(n, seed = 17) {
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % 10000;
  }
  return Array.from({ length: n }, () => rnd() * 10);
}
