# Loading regression tests

Requires Node.js, Playwright and a Playwright-compatible Chromium. `TEST_BROWSER` can override the executable; `NODE_PATH` can point to existing packages.

From the repository root:

```sh
python3 tests/build-showcase.py
node tests/loading.cjs . /tmp/loading-results.json
node tests/recovery.cjs .
node tests/live-loading.cjs http://127.0.0.1:8808/
```

Rebuild showcase.json and item-details.json whenever editing the original items, board, orbit posters or ref2va-extra JSON. Commit both generated files and the generated central-poster preload in index.html. Full prompts and original segments remain in the detail file; only display metadata is on the initial path.

loading.cjs fulfills local requests from the selected directory without starting a server. It uses five cold runs per viewport (1440/390), synthetic per-response latency (150 ms + gzip bytes / 125 bytes per ms), and excludes external media. This is a deterministic comparison, not shared-bandwidth or real-user measurement. It measures central cover readiness, method image loading, image proportions, CLS and JS errors. It also delays audio by 10 seconds and injects HTTP failures. New-code assertions exit nonzero for failures; historical versions are recorded for comparison.

recovery.cjs tests the actual 8-second audio timeout, chapter/core HTTP failures, manual retry, preservation of carousel selection, and on-demand prompt detail requests.

live-loading.cjs uses real HTTP without interception, checks fresh-context and repeated visits at both widths, and accepts a deployed base URL (with trailing slash). Local HTTP timings do not predict GitHub Pages latency. Safari/iOS and remote video first-frame performance are not covered by these Chromium tests.
