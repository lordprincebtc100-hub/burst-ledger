# Peak Traffic Finder

[Open the calculator](https://lordprincebtc100-hub.github.io/burst-ledger/) · [Technical design](docs/ARCHITECTURE.md)

## When did the most requests arrive at once?

Imagine a ticket sale opening at noon. A website can look quiet over a whole minute and still receive a rush of orders in one second. This tool finds the busiest stretch of time in a list of requests.

## How it works

Enter the time of each request in milliseconds, measured from the same starting point. The tool puts the times in order. At each request, it looks back over the period you chose and counts the requests still inside it. It leaves out anything exactly one full period earlier.

## Try it in your browser

1. Copy `[1000,0,999,1001,1002]` into the box, including the square brackets.
2. Set the window to 1,000 milliseconds (one second).
3. Select **Analyze**. Your browser does the calculation on your device.

**Reading the report** — Peak is 4 and End Ms is 1,002. The busiest second includes requests at 999, 1,000, 1,001 and 1,002 milliseconds. The request at zero is too early.

Use the peak to plan a load test. It counts requests, so one person refreshing a page can count more than once.

Choose **Download JSON** to save a copy of the results as a text file, or **Clear** to start again.

---

## Window boundary and equal peaks

A request at 1,000 ms falls outside a window starting at 0 ms. Two windows tie at two requests, so the first peak ends at 999 ms.

[Calculation](src/engine.ts) · [Regression test](tests/check.mjs) · [Related work: Downtime Calculator](https://github.com/lordprincebtc100-hub/outage-atlas) · [Portfolio](https://github.com/lordprincebtc100-hub/data-analysis-portfolio)

## Developer quickstart

Install Node.js 24 and run from the repository root.

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8080 in a modern browser. On Windows use `py -3` for Python. Paste `[0,100,999,1000,1950]` and choose **Analyze** with default settings. Expect `{"peak": 3, "endMs": 999}`. Download the report as JSON or clear the form.

## Contract

Request timestamps in milliseconds, in any order. Use nonnegative JavaScript safe integers. Window (ms) defaults to 1000. Use an integer from 1 through 2,147,483,647. Supply 1 through 1,000,000 entries and at most 32 million characters to the text interface. Send integer literals without decimals or exponents. JSON numbers are parsed as IEEE 754 doubles before validation.

Sort a private copy. For each right endpoint discard timestamps at least one window behind. The left pointer can only advance, so each event expires once. The earliest endpoint wins ties. The window excludes its left boundary and includes its right. Sorting accommodates late arrivals at O(n log n) time and O(n) space. Already sorted feeds could skip sorting with a separate ordered interface.

## Integration

```js
import { analyze } from "./dist/engine.js"
console.log(analyze([0,100,999,1000,1950]))
```

Use `run(text)` for JSON. Invalid inputs throw synchronously. Both functions leave caller arrays unchanged. Use `npm run build` before importing. The package exports the engine and its declarations.

**Batch pipeline** — feed a single JSON array from an export job. The optional argument overrides the default parameter where applicable.

```sh
node examples/batch.mjs < batch.json > report.json
```

**Observability pipeline** — extract `timestampMs` from each newline-delimited JSON record and emit Prometheus text samples at default settings. Use one independent batch per invocation. Stage the output in a temporary file and rename on success for a node_exporter textfile collector.

```sh
node examples/telemetry.mjs < events.ndjson > report.tmp && mv report.tmp report.prom
```

Example events.ndjson

```jsonl
{"timestampMs": 0}
{"timestampMs": 100}
{"timestampMs": 999}
{"timestampMs": 1000}
{"timestampMs": 1950}
```

## Benchmark

Run `npm run bench`. This snapshot uses 50,000 synthetic observations, seed 17, default settings, five warmups and 31 timed calls per isolated Node process. Throughput uses median time. Peak resident memory includes the runtime, input generation and warmups. The engine validates input while the independent reference assumes valid data. Parsing and rendering are excluded. Hardware and scheduler load affect these numbers.

v24.22.3 linux x64 INTEL(R) XEON(R) PLATINUM 8573C

| Method | Median ms | p95 ms | Rows/s | Peak RSS MiB |
|---|---:|---:|---:|---:|
| Two pointers | 93.094 | 187.306 | 537089 | 78.1 |
| Binary search per event | 185.199 | 414.128 | 269980 | 70.0 |

## Deployment and maintenance

Run `npm run build` and publish only `dist/` on an HTTPS static host with JavaScript MIME types and module workers enabled. [Live application](https://lordprincebtc100-hub.github.io/burst-ledger/). GitHub Pages publishes the root of main on push. Run `npm test` and commit the refreshed root HTML, JavaScript and CSS alongside source changes. CI checks those files on three operating systems. Branch publishing runs independently of CI. The manual deploy job is for installations configured with GitHub Actions as the Pages source. See [architecture](docs/ARCHITECTURE.md), [contributing](CONTRIBUTING.md), [security](SECURITY.md) and [MIT license](LICENSE).

## Release and privacy

A historical peak does not predict future capacity needs. See the [deployment, data handling and recovery checklist](RELEASE.md).

## Operational report

Peak per second normalises the busiest window to a rate. A short spike may exceed sustained demand. Compare equal window lengths before changing capacity.

### Optional capacity budget
Enter the maximum number of requests allowed in the **selected sliding window**, rather than a rate unless that window is exactly one second. With `[1000,0,999,1001,1002]`, a 1,000 ms window and a budget of 2, the peak is 4 at 1,002 ms, the excess is 2, and exactly two of five distinct arrival endpoints exceeded the budget; the first ended at 1,001 ms. Simultaneous observations count together, and the left boundary remains exclusive. The optional JSON fields include the peak window's exclusive start, budget, remaining/excess count, total evaluated distinct arrival endpoints, number over budget and the first exceeded end if any. This helps select a realistic test workload. It does **not** simulate actual token-bucket throttling, duration spent over budget, rejected requests, future demand or system throughput capacity. Use complete representative records, a common timestamp clock and an independently agreed budget; a negative start means the lookback crosses the timestamp origin.

Node integrations can call `capacityBudgetReport(text, windowMs, capacityRequests)` with a nonnegative whole-number count up to 2,147,483,647. Existing `run`, `analyze` and `operationalReport` remain stable. Counts and comparisons are exact; the displayed rate is descriptive. The browser JSON export includes the observation count. The existing run and analyze functions retain their original result shape.
