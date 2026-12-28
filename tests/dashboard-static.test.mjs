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

test("command screen uses the renamed blocks and merged device-status block", () => {
  [
    "机器人",
    "巡检任务",
    "作业看护",
    "边巡边检",
    "装置情况",
    "演示数据",
    "四轮 / 挂轨",
  ].forEach((label) => assert.match(html, new RegExp(label)));

  [
    "command-summary",
    "critical-alerts",
    "snapshot-time",
    "robot-body-kpis",
    "robot-body-list",
    "guard-summary",
    "guard-active",
    "guard-calendar",
    "patrol-totals",
    "patrol-cols",
    "side-inspect-list",
    "side-alert-viewport",
    "side-inspect-pager",
    "device-situation",
  ].forEach((nodeId) => assert.match(html, new RegExp(`id="${nodeId}"`)));
  assert.match(html, /华御智工/);
  assert.match(html, /智能巡检机器人指挥中心 - 华御智工/);
  assert.doesNotMatch(html, /极客光年/);
  ["机器人本体", "看护任务", "业务本体", "参考工厂", "大为制氨", "overview-panel", "ontology-panel", "alarm-overview", "business-ontology"]
    .forEach((stale) => assert.doesNotMatch(html, new RegExp(stale)));
  ["参考工厂", "业务本体", "机器人本体", "看护任务"].forEach((stale) => assert.doesNotMatch(app, new RegExp(stale)));
});

test("command KPIs distinguish safety signals, evidence, snapshots and dispatch availability", () => {
  for (const label of ["未闭环严重告警", "有效巡检率", "待补检与核验", "正在看护", "可调度机器人"]) {
    assert.ok(app.includes(label));
  }
  for (const label of ["园区天气", "连续安全天数", "业务预留"]) assert.ok(!html.includes(label));
  assert.doesNotMatch(app, /气体压力突降|robot\.online !== false/);
  assert.ok(app.includes("压力表读数失败"));
  assert.ok(app.includes("target: item.linkedTaskId"));
  assert.ok(app.includes("method: 'daily', linkedTaskId: 'T-02'"));
  assert.ok(app.includes("category: 'capture'"));
  assert.ok(app.includes("isOpenAlert(alert)"));
});

test("alert details show demo imagery beside the record without a second modal", () => {
  const detail = app.slice(app.indexOf("const renderAlertPreview"), app.indexOf("const showAlertList"));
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

test("plant status merges alarm overview with GDS/SIS/CDS remote-vs-robot comparison", () => {
  ["装置情况", "报警概览"].forEach((token) => assert.match(`${html}\n${app}`, new RegExp(token)));
  ["ds-overview", "ds-cmp-row", "ds-cmp-head", "ds-sys", "ds-remote", "ds-robot", "ds-delta"].forEach((token) => {
    assert.match(app, new RegExp(token));
    assert.match(commandCss, new RegExp(`\\.${token}`));
  });
  assert.ok(app.includes("const renderDeviceSituation = ({ alerts })"));
  assert.ok(app.includes("alerts.open.filter(alert => classifyRiskCategory(alert)"));
  assert.ok(app.includes("compareSamples(item)"));
  assert.ok(app.includes("showSampleDetail(btn.dataset.unit, btn.dataset.system)"));
  assert.match(app, /空分装置/);
  assert.match(app, /合成装置/);
  assert.ok(commandCss.includes("grid-template-columns: repeat(5, 1fr)"));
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

test("guard schedule is a per-robot time calendar, not one shared strip", () => {
  ["guard-calendar", "当日看护排期", "车辆"].forEach((token) => {
    assert.match(`${html}\n${app}`, new RegExp(token));
  });
  ["gc-head", "gc-axis", "gc-rows", "gc-track", "gc-task"].forEach((token) => assert.match(app, new RegExp(token)));
  assert.match(app, /const renderGuardCalendar = \(tickets\) =>/);
  assert.match(app, /DATA\.robots\.map\(\(robot\) =>/);
  assert.match(app, /ticket\.robotId === robot\.id/);
  assert.match(app, /robotId: 'R-11'/);
  assert.match(app, /robotId: 'R-07'/);
  assert.match(commandCss, /\.gc-task\s*\{[^}]*position:\s*absolute/s);
  assert.doesNotMatch(html, /id="guard-schedule"/);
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
  assert.match(app, /data-work/);
  assert.match(app, /data-alert/);
  assert.match(app, /data-overview-cat/);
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
  assert.match(app, /'IP-E3': north/);
  assert.match(app, /'IP-E5': north/);
  assert.match(app, /'IP-B1': south/);
  assert.match(app, /'IP-B3': south/);
  assert.match(app, /coords: rackPatrol.robotCoords/);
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
