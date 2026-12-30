# Repository Guidelines

## Project Structure

`index.html` redirects to `safety-dashboard.html`, which defines the robot inspection dashboard. Keep dashboard changes in that page and `safety-dashboard/`.

- Keep dashboard records in `DATA` and selections in `state` in `app.js`. Derive patrol routes and work zones from those records. Share one projection between the Three.js site, markers, and popups.
- Keep snapshot calculations in `command-data.js`. Chrome can block the former `command-metrics.js` URL, so check startup in the user's browser as well as a clean test browser after changing module entry points.
- `styles.css` defines the layout and theme. Reuse `:root` variables such as `--accent-titan`.
- `site-map.css` defines the map stage, toolbar, and marker styles.
- Use the local Three.js build in `vendor/` for the site and `assets/site-map-2d.jpg` for the flat view. Redraw on demand. Check marker alignment in both views.

### 直接双击打开（离线版）

- `standalone.html` 是生成的可直接双击打开的入口：通过 `file://` 访问时无需启动本地服务器。它复用 `safety-dashboard/styles.css`、`site-map.css`、`assets/site-map-2d.jpg`，并把模块化源码打包成经典脚本 `safety-dashboard/bundle.js`。
- 源码仍保持 ES Module 结构（`safety-dashboard.html` → `app.js` 等）；修改 `safety-dashboard/*.js` 后运行 `node scripts/build-standalone.mjs` 重新生成 `bundle.js` 与 `standalone.html`，再验证双击打开效果。
- 浏览器对 `file://` 下的 `type="module"` 脚本施加 CORS 限制，因此不能直接双击 `index.html` 或 `safety-dashboard.html`；开发调试请使用本地 HTTP 服务。

The Axure prototype starts at `start.html`. Its Chinese-named pages, such as `远程控制模式.html`, depend on `data/`, `files/`, `images/`, `plugins/`, and `resources/`. Preserve these paths when editing the prototype.

## Product Direction

- Before changing the dashboard information architecture, read [`docs/dashboard-direction.md`](docs/dashboard-direction.md). It records the 2026-12-23 direction — three main blocks (机器人本体 / 巡检任务（四轮和挂轨） / 看护任务) plus three reserved business areas (边巡边检 / 概览 / 业务本体) — and the questions still to confirm. It is a recorded direction, not an approved specification.
- The map fills the complete screen behind the header and two independent floating sidebars. Fade translucent side backgrounds toward the center. Treat the surroundings outside the site polygon as an illustrative backdrop only, sharing the map projection without adding operational points. The left contains 机器人 (status totals and a compact schedule for the two wheeled robots), 巡检任务 (quality and route progress) and 作业看护. The right contains 装置情况 with GDS/SIS/CDS comparisons. Keep both switches in the right-hand map icon toolbar. Use a persistent bottom-right bubble for open alerts from all sources, with details on demand. Do not add a dedicated alert column or a category chart. Do not show `参考工厂` / `业务本体` / `大为制氨` on screen.
- Count stops separately from inspection objects and evidence-backed checks. Map each inspection point to one demo stop with one or more objects. Keep the stop on its patrol line, including height. Link alerts and tickets by ID, never by proximity.
- The command screen uses the 1920×1080 (16:9) design ratio with one uniform scale from `fitScreen()` in `app.js`. To fill the window edge-to-edge without stretching or letterbox bars, `fitScreen` sets `#screen` to `innerWidth/scale × innerHeight/scale` (at least 1920×1080); the map and flexible panels absorb the extra width/height. Do not add scrolling to the main screen: the map and both sidebars must fit at 1920×1080 and scaled sizes (1600×900, 1366×768, 1920×950, 1600×1000). Avoid viewport-based layout (`100vw`/`100vh`) inside `#screen`.
- Charging, patrol and work monitoring share a compact per-robot calendar around the snapshot time (`renderGuardCalendar` → `guard-calendar`, rows `gc-row`, hour ticks `gc-ticks`), with a small battery under each ID. Embed accompanying guard work as an inline button inside the associated patrol interval, with independent detail actions and no nested buttons. Keep the four panel titles free of numeric prefixes. Active wheeled robots use a local vehicle illustration on both maps. Keep past rail runs searchable without adding a live robot or a control target. Use filtered tables for aggregate metrics and a right-side inspector for a specific operation. Preserve the selected record, filter, and return path across drill-downs. Link evidence and alerts to the exact inspection record.
- The command-room view keeps the site map central. Show unresolved critical alerts outside the carousel. Rotate only other open items in groups of three every 5 seconds. Keep mouse, touch and keyboard controls, and allow a manual pause. Share open/closed rules with the map. Dispatch does not close an alert or lower severity.
- Keep the demo snapshot distinct from the system clock. Derive inspection quality from due checks with evidence. Show missed and uninspectable items separately. Distinguish work permits, guard tasks and their executions. A patrol and its accompanying guard share one robot. Never infer availability from missing data or a valid measurement from a failed read. See [command-room metric definitions](docs/dashboard-direction.md#指挥室大屏口径).
- The center map is orbitable: `site-map.js` exposes `rotateBy`, `tiltBy`, `getOrbit`; left-drag pans, right-drag or Shift+drag orbits/tilts, on-screen buttons/arrow keys also rotate/tilt and the projection is shared by the Three.js scene, flat image and markers. `onOrbit` keeps the angle readouts (`orbit-readout`, `tilt-readout`) in sync.
- The uploaded plan is `safety-dashboard/assets/site-map-2d.jpg` (2690 × 1558). Trace ground positions in original image pixels from the upper left. Use `planCoord(x, y, height)` in `app.js` and `PLAN_UNIT` in `site-scene.js`. Keep `DEPTH = FLAT_DEPTH`. The local `vendor/three.js` is the full three 0.188.0 ESM build for `Shape` and `ExtrudeGeometry`. The baseline before the initial 3D rebuild is `219d414`.
- Keep `SITE_POLYGON`, `BUILDINGS`, `LAWNS` and `LANDMARKS` in `site-model.js`. Use its `NORTH_ROAD` and `SOUTH_ROAD` for the two wheeled patrols, and `EAST_RACK` with `RACK_HEIGHT` for the elevated route. Each robot occupies the junction of the completed and remaining segments. Heights are illustrative. Keep 3D captions under `名称显示`, prioritize larger roofs at low zoom and avoid paths, badges and controls. The 2D plan includes its own text.

## Development and Test Commands

The checked-in files are ready to serve. Run these commands from the repository root. Keep map assets local for offline displays.

- Run `python3 -m http.server 8000 --bind 127.0.0.1` and open <http://127.0.0.1:8000/>.
- Run `node --test` to execute the test suite. To check just the dashboard, run `node --test tests/dashboard-static.test.mjs`.

## Coding Style and Naming

Use four spaces and single quotes in `app.js`. Indent HTML, CSS, and tests with two spaces. Use double quotes in tests. Check formatting manually against nearby code.

Use camelCase for functions (`handleMapSearch`), UPPER_SNAKE_CASE for constants (`SITE_CENTER`), and kebab-case for IDs and classes (`map-toolbar`).

## Testing Guidelines

Name files `tests/<feature>.test.mjs` and describe the expected behavior in each `node:test` case. The suite uses `node:assert/strict` to check source text. Update assertions alongside intentional changes to Chinese labels, selectors, or layer IDs.

For map changes, open `查询`, enter `R-07`, and click `定位`. Check the robot popup. Toggle robot visibility and verify that markers disappear and return. Check patrol and work layers independently, including a ticket search and view reset.

## Commits and Pull Requests

Commit `a1a5eef` uses a short Chinese action phrase. For new commits, prefix a Chinese summary with `init:`, `feat:`, `fix:`, `refactor:`, `docs:`, or `chore:`. For example, `fix: 同步图层状态，避免机器人标记消失`.

Record project progress and verification results in `ROADMAP.md`. In the PR, explain what changed and why, link related issues, and report test results. For visual changes, include before-and-after screenshots at the same viewport size.
