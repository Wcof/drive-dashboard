import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { DEPTH, ELEVATION, FLAT_DEPTH, YAW, projectSite, siteCoord } from "../safety-dashboard/site-model.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const html = read("../safety-dashboard.html");
const app = read("../safety-dashboard/app.js");
const css = read("../safety-dashboard/styles.css");
const mapCss = read("../safety-dashboard/site-map.css");
const commandCss = read("../safety-dashboard/command.css");
const siteMap = read("../safety-dashboard/site-map.js");
const siteScene = read("../safety-dashboard/site-scene.js");
const siteModel = read("../safety-dashboard/site-model.js");
const standalone = read("../standalone.html");

test("the map fills the screen under two floating sidebars and a persistent alert bubble", () => {
  const columns = [...html.matchAll(/<aside [^>]*>([\s\S]*?)<\/aside>/g)];
  const titles = columns.map(([, body]) => [...body.matchAll(/<h3 [^>]*>([^<]+)<\/h3>/g)].map(m => m[1]));
  assert.deepEqual(titles, [["机器人", "巡检任务", "作业看护"], ["装置情况"]]);
  assert.doesNotMatch(html, /demo-label|snapshot-label|snapshot-time/);
  assert.doesNotMatch(app, /getElementById\('snapshot-time'\)/);

  [
    "inspection-summary",
    "critical-alerts",
    "operations",
    "resources",
    "toggle-sidebar",
    "toggle-right",
    "robot-stats",
    "alert-bubble",
    "alert-tray",
    "fleet-total",
    "guard-total",
    "guard-calendar",
    "patrol-totals",
    "patrol-cols",
    "side-inspect-list",
    "side-alert-viewport",
    "side-inspect-pager",
    "device-situation",
  ].forEach((nodeId) => assert.match(html, new RegExp(`id="${nodeId}"`)));
  assert.doesNotMatch(html, /command-summary|patrol-deck|cmd-right|robot-body-list/);
  assert.match(html, /id="alert-bubble">/);
  assert.match(html, /id="alert-tray" hidden/);
  assert.ok(html.indexOf('id="alert-tray"') < html.indexOf('id="resources"'));
  assert.doesNotMatch(html, /边巡边检|alert-categories|ds-overview/);
  assert.match(commandCss, /\.cmd-center\s*\{[^}]*position: absolute;[^}]*inset: 0;/);
  assert.match(commandCss, /\.cmd-col\s*\{[^}]*position: absolute;/);
  assert.ok(siteMap.includes("observer.observe(leftPanel)"));
  assert.ok(siteMap.includes("observer.observe(rightPanel)"));
  assert.ok(app.includes("const frame = map.getFrame()"));
  assert.match(html, /华御智工/);
  assert.match(html, /智能机器人集群指挥中心 - 华御智工/);
  assert.doesNotMatch(html, /极客光年/);
  ["机器人本体", "看护任务", "业务本体", "参考工厂", "大为制氨", "overview-panel", "ontology-panel", "alarm-overview", "business-ontology"]
    .forEach((stale) => assert.doesNotMatch(html, new RegExp(stale)));
  ["参考工厂", "业务本体", "机器人本体"].forEach((stale) => assert.doesNotMatch(app, new RegExp(stale)));
});

test("command KPIs distinguish safety signals, evidence, snapshots and dispatch availability", () => {
  for (const label of ["严重未闭环", "有效巡检率", "待补检与核验", "正在看护", 'data-review="fleet/ready"']) {
    assert.ok(app.includes(label), label);
  }
  for (const label of ["园区天气", "连续安全天数", "业务预留"]) assert.ok(!html.includes(label));
  assert.doesNotMatch(app, /气体压力突降|robot\.online !== false/);
  assert.ok(app.includes("压力表读数失败"));
  assert.ok(app.includes("target: item.linkedTaskId"));
  assert.ok(app.includes("method: 'daily', linkedTaskId: 'T-02'"));
  assert.ok(app.includes("category: 'capture'"));
  assert.ok(app.includes("isOpenAlert(alert)"));
});

test("V2 secondary modals remove related records and teams while emphasizing charts, video evidence, and business jumps", () => {
  const review = read("../safety-dashboard/review.js");
  assert.doesNotMatch(review, /关联记录|责任班组|所属班组|开启拾音|同步听诊拾音/);
  assert.doesNotMatch(app.slice(app.indexOf("    alerts: ["), app.indexOf("    docks: [")), /owner:/);
  for (const token of [
    "rv-hbar-list", "rv-hist-bars", "rv-gauge", "rv-spectrum", "rv-trend-svg", "rv-gc",
    "AI结论摘要", "sensorLineChartSvg",
    "data-video-player", "演示视频", "视频证据缺口", "判定依据待补充",
    "data-biz-jump", "进入告警处置", "进入预警核查", "进入巡检统计",
    "进入巡检检查", "进入补检处理", "进入调度台", "进入远程控制", "进入作业票", "进入装置监测"
  ]) {
    assert.ok(review.includes(token), token);
  }
  assert.ok(app.includes("source: '定点巡检'"));
  assert.ok(app.includes("sensorSeries:"));
  assert.ok(html.includes('id="tray-tabs"'));
  assert.ok(html.includes('data-legend="past"'));
  assert.ok(html.includes('id="biz-jump-toast"'));
  assert.ok(app.includes("initVideoPlayer"));
  assert.ok(app.includes("handleBizJump"));
  assert.ok(app.includes("state.preModeLayers"));
});

test("alert details show demo imagery beside the record without a second modal", () => {
  const detail = app.slice(app.indexOf("const renderAlertPreview"), app.indexOf("const reviewHistory"));
  assert.doesNotMatch(app, /data-evidence|dataset\.evidence|查看演示影像/);
  assert.doesNotMatch(detail, /openEvidenceModal/);
  for (const text of ["alert-preview", "alert-record", "演示影像", "本次记录", "上次记录", "责任班组", "下一步", "查看告警位置", "查看巡检路线"]) {
    assert.ok(detail.includes(text), text);
  }
  assert.match(detail, /selectView\(views\[0\]\)/);
  assert.match(detail, /image\.src = view\.src/);
  assert.match(detail, /aria-pressed/);
  assert.match(commandCss, /\[data-kind="alert"\] \.alert-detail\s*\{[^}]*grid-template-columns/);
  assert.match(html, /id="evi-modal"/, "inspection points retain their independent photo viewer");
});

test("alert previews use local assets and handle missing evidence and image failures", () => {
  const alertData = app.slice(app.indexOf("    alerts: ["), app.indexOf("    docks: ["));
  const images = new Set(Array.from(alertData.matchAll(/(?:bgImg|thermalImg): '([^']+)'/g), match => match[1]));
  assert.ok(images.size > 0);
  for (const file of images) {
    assert.match(file, /^safety-dashboard\/assets\//);
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), file);
  }
  assert.match(app, /const views = check\?\.outcome === 'valid'/);
  assert.match(app, /暂无有效影像/);
  assert.match(app, /image\.onerror[\s\S]*?重新加载/);
});

test("dashboard data drives 四轮/挂轨 patrol schedules and guard schedule windows", () => {
  assert.match(app, /patrolSchedules:\s*\[/);
  assert.match(app, /type:\s*'挂轨'/);
  assert.match(app, /type:\s*'四轮'/);
  assert.match(app, /window:\s*'09:00–11:30'/);
  ["P-01", "P-06", "W-01", "W-02", "W-03"].forEach((id) => assert.match(app, new RegExp(`id: '${id}'`)));
  assert.match(html, /guarding|待执行/);
});

test("dashboard data includes robot body information, variables, and factory-configured ontology", () => {
  [
    "robotType",
    "battery",
    "ROBOT_MILEAGE_KM",
    "ATTACHMENT_SUMMARY_BASE",
    "gasSensors",
    "gimbals",
    "businessOntology",
    "空分装置",
    "合成装置",
    "comparisons:",
    "GDS",
    "SIS",
    "CDS",
    "remote:",
    "robot:",
    "机器人采集",
  ].forEach((token) => assert.match(app, new RegExp(token)));
});

test("dashboard avoids unsupported value claims and direct handling wording", () => {
  ["替代人工", "减少高危进入", "预估减少损失", "省钱", "进入处置"].forEach((forbidden) => {
    assert.doesNotMatch(html, new RegExp(forbidden));
  });
});

test("screen keeps 1920×1080 proportions with one uniform scale and no letterbox", () => {
  assert.match(commandCss, /#screen\s*\{[^}]*width:\s*1920px[^}]*height:\s*1080px/s);
  assert.match(commandCss, /html,\s*body\s*\{[^}]*overflow:\s*hidden/s);
  assert.match(commandCss, /\.cmd-panel\s*\{[^}]*overflow:\s*hidden/s);
  assert.match(app, /DESIGN_WIDTH = 1920/);
  assert.match(app, /DESIGN_HEIGHT = 1080/);
  assert.match(app, /const fitScreen = \(\) =>/);
  assert.match(app, /window\.addEventListener\('resize', fitScreen\)/);
  assert.match(app, /const scale = Math\.min\(window\.innerWidth \/ DESIGN_WIDTH, window\.innerHeight \/ DESIGN_HEIGHT\)/);
  assert.match(app, /screen\.style\.width = `\$\{window\.innerWidth \/ scale\}px`/);
  assert.match(app, /screen\.style\.height = `\$\{window\.innerHeight \/ scale\}px`/);
  assert.match(app, /screen\.style\.transform = `scale\(\$\{scale\}\)`/);
  assert.doesNotMatch(app, /screen\.style\.transform = `scale\(\$\{scaleX\}, \$\{scaleY\}\)`/);
  assert.doesNotMatch(commandCss, /#app\.command-center\s*\{[^}]*overflow:\s*(auto|scroll)/s);
  assert.match(commandCss, /\.side-alert-list\s*\{[^}]*overflow-y:\s*auto/s);
});

test("fleet totals and nearby work share the panel while route and inspection progress stay distinct", () => {
  const panel = html.slice(html.indexOf('class="cmd-panel cmd-robot"'), html.indexOf('class="cmd-panel cmd-patrol"'));
  assert.match(panel, /近期日程[\s\S]*id="fleet-total"[\s\S]*id="guard-calendar"[\s\S]*id="robot-stats"/);
  assert.doesNotMatch(panel, /hidden>|fleet-switch|robot-status/);
  assert.match(commandCss, /\.gc-robot span::before\s*\{[^}]*width: 17px/);
  assert.doesNotMatch(app, /class="battery"|fleetView/);
  assert.ok(app.includes("const due = quality.due.length"));
  assert.ok(app.includes("const share = count / due * 100"));
  assert.ok(app.includes("quality.rate === null ? '—'"));
  assert.ok(app.includes("points.filter(point => point.reached).length"));
  assert.match(app, /class="pd-progress"/);
  assert.match(app, /class="quality-ring" data-detail="quality"/);
});

test("station-wide alerts share the floating tray while device comparisons stay separate", () => {
  ["装置情况", "告警与预警"].forEach((token) => assert.match(`${html}\n${app}`, new RegExp(token)));
  ["ds-cmp-row", "ds-cmp-head", "ds-sys", "ds-remote", "ds-robot", "ds-delta"].forEach((token) => {
    assert.match(html + app, new RegExp(token));
    assert.match(commandCss, new RegExp(`\\.${token}`));
  });
  assert.ok(app.includes("const renderDeviceSituation = ()"));
  assert.doesNotMatch(html + commandCss + app, /ds-ov-bar|data-overview-cat|alarm-column/);
  assert.ok(app.includes("alerts: alertSummary(DATA.alerts)"));
  assert.ok(app.includes("alertTray.hidden = !open"));
  assert.ok(app.includes("source: '设备监测', apId: 'AP-C3'"));
  assert.ok(app.includes("alertSource(alert)"));
  assert.ok(app.includes("compareSamples(item)"));
  assert.ok(app.includes("navigateReview('sample/'+btn.dataset.unit+'/'+btn.dataset.system)"));
  assert.match(app, /空分装置/);
  assert.match(app, /合成装置/);
});

test("critical alarms stay outside the scrollable three-item carousel", () => {
  ["A-04", "A-05", "A-06"].forEach((id) => assert.match(app, new RegExp(`id: '${id}'`)));
  assert.match(app, /const ALERT_PAGE_SIZE = 3;/);
  assert.match(app, /const initAlertCarousel = \(\) =>/);
  assert.match(app, /const goAlertPage = \(page/);
  assert.match(app, /side-inspect-prev/);
  assert.match(app, /side-inspect-next/);
  assert.match(app, /alertCarouselTimer = setInterval\(/);
  assert.match(app, /, 5000\);/);
  assert.match(app, /listEl\.scrollTo\(\{ top/);
  assert.match(app, /alertCarouselPauseUntil/);
  assert.match(app, /data-alert-page/);
  assert.ok(app.includes("pinned.innerHTML = critical.slice(0, 3).map(alertRow)"));
  assert.ok(app.includes("others.slice(i, i + ALERT_PAGE_SIZE)"));
  assert.ok(app.includes("state.alertCarouselPaused"));
  assert.ok(commandCss.includes("scroll-snap-type: y mandatory"));
  assert.ok(html.indexOf('id="critical-alerts"') < html.indexOf('id="side-alert-viewport"'));
  assert.match(commandCss, /\.sap-dot\.is-active/);
});

test("the calendar puts charging, patrol and accompanying guard on each robot row", () => {
  for (const token of ["gc-axis", "gc-rows", "gc-track", "gc-task", "gc-robot", "gc-now", "gc-grid"]) {
    assert.ok((app + html).includes(token));
  }
  const fleet = app.slice(app.indexOf("    robots: ["), app.indexOf("    tasks: {"));
  assert.deepEqual([...fleet.matchAll(/id: '(R-[0-9]+)'/g)].map(m => m[1]), ["R-07", "R-12"]);
  assert.doesNotMatch(app, /R-11|R-05/);
  for (const source of ["chargingSchedules", "patrolSchedules", "workTickets"]) {
    assert.ok(app.slice(app.indexOf("const renderGuardCalendar")).includes("DATA." + source));
  }
  assert.ok(app.includes("groupRobotSchedule(entries, robot.id)"));
  assert.ok(app.includes('class="gc-insets" role="group"'));
  assert.ok(app.includes('class="gc-inset" data-feature-id="${guard.target}"'));
  assert.doesNotMatch(commandCss, /gc-task\.paired|gc-task\.shared/);
  assert.doesNotMatch(html + commandCss, /sec-idx/);
  assert.ok(app.includes("nearbySchedule(DATA.snapshot.time, ["));
  assert.ok(commandCss.includes(".gc-task { position: absolute"));
});

test("both map views use the same local vehicle image and keep the rail trip historical", () => {
  const image = "safety-dashboard/assets/patrol-car.svg";
  assert.ok(existsSync(new URL(`../${image}`, import.meta.url)));
  assert.ok(siteMap.includes(`<img src="${image}"`));
  assert.ok(mapCss.includes("url('assets/patrol-car.svg')"));
  assert.match(app, /id: 'P-05', type: '挂轨', state: 'completed'.*taskId: 'T-03'/);
  assert.match(app, /'T-03': \{\s*bot: 'R-02',[^}]+state: 'completed'/);
  assert.doesNotMatch(app, /robotId: 'R-02', dockId/);
  assert.match(app, /target: item.state === 'running' && DATA.robots.find/);
});

test("the right tool strip groups view, search, layer, plane, orbit and zoom controls", () => {
  const strip = html.slice(html.indexOf('id="map-toolbar"'), html.indexOf('id="map"'));
  for (const name of ["全局态势", "巡检路线", "作业看护", "查询", "图层", "放大地图", "缩小地图", "旋转与俯仰"]) {
    assert.ok(strip.includes('aria-label="' + name + '"'));
  }
  assert.ok(strip.includes('id="btn-plane"'));
  assert.ok(mapCss.slice(mapCss.indexOf(".map-toolbar {"), mapCss.indexOf(".map-tools > i")).includes("flex-direction: column"));
});

test("both sidebar icons remain independent of the toolbar popovers", () => {
  for (const source of [html, standalone]) {
    const tools = source.slice(source.indexOf('id="map-toolbar"'), source.indexOf('class="toolbar-popover"'));
    const toggles = [...tools.matchAll(/<button class="panel-toggle" ([^>]*)>\s*<svg[^>]*>.*?<\/svg>\s*<\/button>/g)];
    assert.equal(toggles.length, 2);
    assert.match(toggles[0][1], /aria-controls="operations".*aria-label="收起左栏"/);
    assert.match(toggles[1][1], /aria-controls="resources".*aria-label="收起右栏"/);
    assert.equal(tools.match(/data-popover /g).length, 3);
    assert.doesNotMatch(source, /panel-switches/);
  }
  assert.ok(app.includes("toolbar.querySelectorAll('[data-popover]')"));
  assert.ok(!app.includes("toolbar.querySelectorAll('[aria-controls]')"));
  assert.ok(app.includes("button.setAttribute('aria-label', button.title)"));
});

test("task and guard popups use the command-center card styling", () => {
  ["tp-head", "tp-grid", "tp-kv", "tp-link", "tp-state", "tp-foot"].forEach((token) => {
    assert.match(app, new RegExp(token));
    assert.match(commandCss, new RegExp(`\\.${token}`));
  });
  assert.match(commandCss, /\.map-popup\.task-popup\s*\{/);
  assert.match(commandCss, /\.tp-head \.popup-close-btn\s*\{[^}]*border:\s*0/s);
  assert.doesNotMatch(app, /el\.innerHTML = '<div class="map-popup task-popup"><div class="popup-header"><strong>/);
});

test("map can orbit and tilt with on-screen controls, drag, and keyboard", () => {
  ["btn-orbit-left", "btn-orbit-right", "btn-orbit-up", "btn-orbit-down", "btn-orbit-auto", "orbit-readout", "tilt-readout"]
    .forEach((id) => assert.match(html, new RegExp(`id="${id}"`)));

  ["orbit =", "rotateBy", "tiltBy", "getOrbit", "MIN_TILT", "MAX_TILT"].forEach((token) => assert.match(siteMap, new RegExp(token)));
  assert.match(siteMap, /event\.button === 2 \|\| event\.shiftKey/);
  assert.match(siteMap, /park\.render\(\{[^}]*yaw:[^}]*elevation:/s);
  assert.match(siteScene, /function setCamera\(yaw, elevation\)/);
  assert.match(app, /initOrbitControls/);
  assert.match(app, /ArrowLeft/);
  assert.match(app, /state\.autoRotate = !state\.autoRotate/);
});

test("a map orbit rotates both the Three.js view and shared point projection", () => {
  assert.ok(Number.isFinite(YAW) && Number.isFinite(ELEVATION));
  const coords = siteCoord(0.8, 0.3);
  const base = projectSite(coords, false);
  const turned = projectSite(coords, false, { yaw: Math.PI / 2, elevation: ELEVATION });
  assert.ok(base && turned);
  assert.ok(Math.abs(base.x - turned.x) + Math.abs(base.y - turned.y) > 1);

  const flat = projectSite(coords, true);
  const flatQuarter = projectSite(coords, true, { yaw: Math.PI / 2 });
  assert.ok(Math.abs(flatQuarter.x - (-flat.y)) < 1e-6);
  assert.ok(Math.abs(flatQuarter.y - flat.x) < 1e-6);
});

test("map keeps its existing search, layer, popup, task and guard interactions", () => {
  [
    "map-info-popup",
    "map-popup-body",
    "btn-display-control",
    "display-control-popover",
    "map-search-popover",
    "data-map-toggle-check=\"labels\"",
    "data-map-toggle-check=\"robots\"",
    "data-map-toggle-check=\"points\"",
    "data-map-toggle-check=\"route\"",
  ].forEach((token) => assert.match(html, new RegExp(token)));

  ["showRobotPopup", "showTaskPopup", "showAlertModal", "closeMapPopup", "positionPopupAtFeature", "handleMapSearch"]
    .forEach((token) => assert.match(app, new RegExp(token)));

  assert.match(app, /data-patrol-task/);
  assert.match(app, /data-feature-id/);
  assert.match(app, /data-alert/);
  assert.match(app, /renderAlertBubble/);
  assert.match(app, /renderGuardCalendar/);
});

test("dashboard reuses the local map asset and local Three.js build", () => {
  assert.match(siteMap, /safety-dashboard\/assets\/site-map-2d\.jpg/);
  assert.doesNotMatch(siteMap, /safety-dashboard\/assets\/site-map\.png/);
  assert.match(siteScene, /\.\/vendor\/three\.js/);
  assert.ok(existsSync(new URL("../safety-dashboard/vendor/three.js", import.meta.url)));
  assert.ok(existsSync(new URL("../safety-dashboard/assets/site-map-2d.jpg", import.meta.url)));
  assert.ok(Math.abs(FLAT_DEPTH / 1000 - 1558 / 2690) < 1e-6);
});

test("the local surroundings track the ground plane behind both map views", () => {
  assert.ok(existsSync(new URL("../safety-dashboard/assets/site-surroundings.jpg", import.meta.url)));
  assert.ok(html.includes('id="site-surroundings" aria-hidden="true"'));
  assert.ok(html.indexOf('id="site-surroundings"') < html.indexOf('id="site-scene"'));
  assert.ok(siteMap.includes("paintSurroundings(cx, cy)"));
  assert.ok(siteMap.includes("context.createPattern(district, 'repeat')"));
  assert.match(commandCss, /\.cmd-main::before\s*\{[^}]*linear-gradient\(90deg,[^}]*transparent/);
  assert.match(commandCss, /\.cmd-main::after\s*\{[^}]*linear-gradient\(270deg,[^}]*transparent/);
});

test("the 3D model, photo and dashboard use the same plan coordinates", () => {
  assert.equal(DEPTH, FLAT_DEPTH);
  assert.match(siteModel, /export const SITE_POLYGON = \[/);
  assert.match(siteScene, /ExtrudeGeometry/);
  assert.match(siteScene, /CanvasTexture/);
  ["NORTH_ROAD", "SOUTH_ROAD", "EAST_RACK", "RACK_HEIGHT"].forEach(name => {
    assert.ok(siteModel.includes(name));
    assert.ok(app.includes(name));
  });
  ["磷酸铁合成车间", "空分装置", "循环水站", "氧化一线", "成品库", "废水处理"].forEach((label) =>
    assert.match(siteModel, new RegExp(label)));
  for (const id of ["IP-E3", "IP-E5", "IP-B1", "IP-B3"]) assert.ok(app.includes("['" + id + "',"));
  assert.ok(app.includes("a.pointId === pointId"));
  assert.doesNotMatch(app, /getNearestInspectionPointId/);
  assert.match(app, /patrolPath\(rail, rail.length - 1\)/);
  assert.match(app, /coords: northPatrol.robotCoords/);
  assert.match(app, /coords: southPatrol.robotCoords/);
  assert.doesNotMatch(app, /applySiteLayout/);
  assert.match(siteMap, /route-rail/);
  assert.match(mapCss, /\.site-pin\[hidden\]\s*\{ display: none/);
});

test("opening a route or point refreshes its actual timeline and keeps elevated waypoints", () => {
  assert.ok(app.includes("if (visible) renderTimeline();"));
  assert.ok(app.includes("const nodes = t.timeline.nodes.map("));
  assert.ok(app.includes("waypoint: node.coords"));
  assert.ok(siteMap.includes("project(waypoint)"));
  assert.ok(siteMap.includes("route-waypoint"));
  assert.ok(app.includes("ui[key] = true;"));
  assert.ok(app.includes("state.autoRotate = false;"));
});

test("3D buildings carry Chinese name captions like the 2D photo", () => {
  ["磷酸铁合成车间", "空分装置", "循环水站", "氧化一线", "成品库", "总变电站", "尾气处理系统", "备品备件库二"]
    .forEach((name) => assert.match(siteModel, new RegExp(name)));
  assert.match(html, /id="building-labels"/);
  assert.match(siteMap, /placeBuildingLabels/);
  assert.match(siteMap, /buildingLabels = labelSpecs\.map/);
  assert.match(siteModel, /export const LANDMARKS = \[/);
  assert.match(siteMap, /!flat && layers\.labels/);
  assert.match(mapCss, /\.building-label\s*\{/);
  assert.match(html, /data-map-toggle-check="labels"/);
});

test("command styles use the existing theme tokens and retain modal styles", () => {
  ["--accent-titan", "--accent-smog"].forEach((token) => assert.match(css, new RegExp(token)));
  ["control-modal-content", "bottom-timeline"].forEach((token) => assert.match(css, new RegExp(token)));
  assert.match(mapCss, /\.site-pin/);
  assert.match(commandCss, /\.cmd-center/);
  assert.match(html, /safety-dashboard\/command\.css/);
});

test("standalone entry is a classic script build so file:// works without a server", () => {
  assert.equal(standalone, html.replace('type="module" src="safety-dashboard/app.js"', 'src="safety-dashboard/bundle.js"'));
  assert.match(standalone, /<script src="safety-dashboard\/bundle\.js"><\/script>/);
  assert.doesNotMatch(standalone, /type="module"/);
  assert.ok(existsSync(new URL("../safety-dashboard/bundle.js", import.meta.url)));
  assert.ok(existsSync(new URL("../scripts/build-standalone.mjs", import.meta.url)));
  assert.match(read("../scripts/build-standalone.mjs"), /safety-dashboard\/bundle\.js/);
});
