export type Observation = number;
export interface Batch {
  values: readonly Observation[];
  parameter?: number;
}
function integer(x: unknown): x is number {
  return typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
}
function validRow(v: unknown): v is Observation {
  return integer(v);
}
function validateInput(a: readonly Observation[], k: number) {
  if (!Array.isArray(a) || a.length === 0 || a.length > 1000000)
    throw new RangeError("Provide 1 to 1,000,000 observations");
  if (!Number.isSafeInteger(k) || k < 1 || k > 2147483647)
    throw new RangeError("Parameter must be an integer from 1 to 2147483647");
  for (let i = 0; i < a.length; i++)
    if (!validRow(a[i]))
      throw new TypeError("Invalid observation at index " + i);
}
export function analyze(a: readonly Observation[], k = 1000) {
  validateInput(a, k);
  // Two pointers

  const sorted = a.slice().sort((x, y) => x - y);
  let left = 0,
    peak = 0,
    endMs = 0;
  for (const [right, time] of sorted.entries()) {
    while (time - sorted[left]! >= k) left++;
    const count = right - left + 1;
    if (count > peak) {
      peak = count;
      endMs = time;
    }
  }
  return { peak, endMs };
}
export type Report = ReturnType<typeof analyze>;
function parseBatch(text: string) {
  if (text.length > 32000000)
    throw new RangeError("Input exceeds 32 million characters");
  // Reject lossy coercions such as 1e-400 becoming zero or a fraction
  // near MAX_SAFE_INTEGER silently rounding to a whole number.
  if (/[.eE]/.test(text))
    throw new TypeError("Use whole numbers without decimals or exponents.");
  const values: unknown = JSON.parse(text);
  if (!Array.isArray(values)) throw new TypeError("Expected a JSON array");
  return values;
}

export function run(text: string, parameter?: number): Report {
  return analyze(parseBatch(text), parameter);
}

// Keep the core API stable while making the browser export self-describing.
export function operationalReport(text: string, parameter: number) {
  const values = parseBatch(text);
  const report = analyze(values, parameter);
  const count = values.length;
  return { ...report, observations: count, windowMs: parameter, peakPerSecond: report.peak * 1000 / parameter };
}

/**
 * Assess a fixed request-count budget in the same sliding window as the peak.
 * Each distinct observed arrival timestamp is evaluated exactly once after
 * counting all simultaneous arrivals. This does not simulate a rate limiter,
 * predict future traffic, or measure time spent above capacity.
 */
export function capacityBudgetReport(text: string, windowMs: number, capacityRequests: number) {
  const values = parseBatch(text);
  validateInput(values, windowMs);
  if (!integer(capacityRequests) || capacityRequests > 2147483647)
    throw new RangeError("Capacity must be a whole request count from 0 to 2147483647");
  const sorted = values.slice().sort((a, b) => a - b);
  let left = 0, right = 0, peak = 0, endMs = 0,
    evaluatedArrivalWindows = 0, overBudgetArrivalWindows = 0;
  let firstExceededEndMs: number | undefined;
  while (right < sorted.length) {
    const time = sorted[right]!;
    // Include all requests with the same timestamp before judging this endpoint.
    while (right < sorted.length && sorted[right] === time) right++;
    while (time - sorted[left]! >= windowMs) left++;
    const count = right - left;
    evaluatedArrivalWindows++;
    if (count > peak) {
      peak = count;
      endMs = time;
    }
    if (count > capacityRequests) {
      overBudgetArrivalWindows++;
      if (firstExceededEndMs === undefined) firstExceededEndMs = time;
    }
  }
  return {
    peak, endMs,
    observations: sorted.length,
    windowMs,
    peakPerSecond: peak * 1000 / windowMs,
    peakWindowStartExclusiveMs: endMs - windowMs,
    capacityBudgetRequests: capacityRequests,
    remainingCapacityRequests: Math.max(0, capacityRequests - peak),
    excessRequestsAtPeak: Math.max(0, peak - capacityRequests),
    evaluatedArrivalWindows,
    overBudgetArrivalWindows,
    ...(firstExceededEndMs === undefined ? {} : { firstExceededEndMs }),
  };
}
