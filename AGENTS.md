# Repository Guidelines

## Project Structure

`index.html` redirects to `safety-dashboard.html`, which defines the robot inspection dashboard. Keep dashboard changes in that page and `safety-dashboard/`.

- Keep dashboard records in `DATA` and selections in `state` in `app.js`. Derive patrol routes and work zones from those records. Share one projection between the Three.js site, markers, and popups.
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
- The blocks were renamed on 2026-12-25: 01 机器人 (left), 03 作业看护 (left bottom), 02 巡检任务（四轮/挂轨, map deck）, 04 边巡边检 and 05 装置情况 (right). `装置情况` merges the old `概览` and business ontology into one panel: alarm-category overview plus GDS/SIS/CDS remote-vs-robot comparison (`DATA.businessOntology.units[].comparisons`). Do not show `参考工厂` / `业务本体` / `大为制氨` on screen; 大为制氨 is only the default factory assumption.
- The command screen uses the 1920×1080 (16:9) design ratio with one uniform scale from `fitScreen()` in `app.js`. To fill the window edge-to-edge without stretching or letterbox bars, `fitScreen` sets `#screen` to `innerWidth/scale × innerHeight/scale` (at least 1920×1080); the flex grid's middle column and flexible panels absorb the extra width/height. Do not add scrolling to the main screen: all six blocks must fit at 1920×1080 and scaled sizes (1600×900, 1366×768, 1920×950, 1600×1000). Avoid viewport-based layout (`100vw`/`100vh`) inside `#screen`.
- The guard schedule is a per-robot day calendar (`renderGuardCalendar` → `guard-calendar`, rows `gc-row`, hour ticks `gc-ticks`), not a single timeline. Task and guard popups use the `tp-*` card-grid markup/CSS in `command.css` (`showTaskPopup` in `app.js`); keep its styling intact.
- `边巡边检` shows `ALERT_PAGE_SIZE = 3` alerts per page; `initAlertCarousel` auto-advances every 5 s (pauses on hover/interaction), with `side-inspect-prev/next`, dots, wheel/touch/keyboard scrolling. `renderEdgeInspection` owns the pager; the list lives in `#side-alert-viewport` and scrolls internally (the main screen still never scrolls).
- The center map is orbitable: `site-map.js` exposes `rotateBy`, `tiltBy`, `getOrbit`; left-drag pans, right-drag or Shift+drag orbits/tilts, on-screen buttons/arrow keys also rotate/tilt and the projection is shared by the Three.js scene, flat image and markers. `onOrbit` keeps the angle readouts (`orbit-readout`, `tilt-readout`) in sync.
- The 2D photo was replaced on 2026-12-25 with `safety-dashboard/assets/site-map-2d.jpg` (uploaded 2690×1558 site photo); `FLAT_DEPTH` in `site-model.js` matches its aspect. The Three.js scene was intentionally left unchanged, and 2D marker alignment to the new photo is pending the future model rebuild — do not treat the old coordinates as final alignment.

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
