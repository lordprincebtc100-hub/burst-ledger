# BurstLedger

Find the busiest rolling window in a request log. This local web application and strict TypeScript library use two pointers. The browser processes each batch in a dedicated worker. No server, API credentials or runtime packages are required.

## Quickstart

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
