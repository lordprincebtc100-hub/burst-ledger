function integer(x) {
    return typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
}
function validRow(v) {
    return integer(v);
}
export function analyze(a, k = 1000) {
    if (!Array.isArray(a) || a.length === 0 || a.length > 1000000)
        throw new RangeError("Provide 1 to 1,000,000 observations");
    if (!Number.isSafeInteger(k) || k < 1 || k > 2147483647)
        throw new RangeError("Parameter must be an integer from 1 to 2147483647");
    for (let i = 0; i < a.length; i++)
        if (!validRow(a[i]))
            throw new TypeError("Invalid observation at index " + i);
    // Two pointers
    const sorted = a.slice().sort((x, y) => x - y);
    let left = 0, peak = 0, endMs = 0;
    for (const [right, time] of sorted.entries()) {
        while (time - sorted[left] >= k)
            left++;
        const count = right - left + 1;
        if (count > peak) {
            peak = count;
            endMs = time;
        }
    }
    return { peak, endMs };
}
function parseBatch(text) {
    if (text.length > 32000000)
        throw new RangeError("Input exceeds 32 million characters");
    // Reject lossy coercions such as 1e-400 becoming zero or a fraction
    // near MAX_SAFE_INTEGER silently rounding to a whole number.
    if (/[.eE]/.test(text))
        throw new TypeError("Use whole numbers without decimals or exponents.");
    const values = JSON.parse(text);
    if (!Array.isArray(values))
        throw new TypeError("Expected a JSON array");
    return values;
}
export function run(text, parameter) {
    return analyze(parseBatch(text), parameter);
}
// Keep the core API stable while making the browser export self-describing.
export function operationalReport(text, parameter) {
    const values = parseBatch(text);
    const report = analyze(values, parameter);
    const count = values.length;
    return { ...report, observations: count, windowMs: parameter, peakPerSecond: report.peak * 1000 / parameter };
}
