import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { ELEVATION, FLAT_DEPTH, YAW, projectSite, siteCoord } from "../safety-dashboard/site-model.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const html = read("../safety-dashboard.html");
const app = read("../safety-dashboard/app.js");
const css = read("../safety-dashboard/styles.css");
const mapCss = read("../safety-dashboard/site-map.css");
const commandCss = read("../safety-dashboard/command.css");
const siteMap = read("../safety-dashboard/site-map.js");
const siteScene = read("../safety-dashboard/site-scene.js");
const standalone = read("../standalone.html");

test("command screen uses the renamed blocks and merged device-status block", () => {
  [
    "机器人",
    "巡检任务",
    "作业看护",
    "边巡边检",
    "装置情况",
    "业务预留",
    "四轮 / 挂轨",
  ].forEach((label) => assert.match(html, new RegExp(label)));

  [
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
  assert.match(app, /const renderDeviceSituation = \(\) =>/);
  assert.match(app, /alerts\.filter\(\(a\) => a\.level === 'danger'\)\.length/);
  assert.match(app, /classifyRiskCategory\(alert\)/);
  assert.match(app, /item\.system\.toLowerCase\(\)/);
  assert.match(app, /空分装置/);
  assert.match(app, /合成装置/);
  assert.match(commandCss, /\.ds-ov-bars\s*\{[^}]*grid-template-columns:\s*1fr 1fr/s);
});

test("edge-inspection warnings paginate, auto-rotate and scroll when more than three exist", () => {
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
  assert.match(commandCss, /\.side-alert\s*\{[^}]*height:\s*62px/s);
  assert.match(commandCss, /\.side-alert-list\s*\{[^}]*scroll-snap-type:\s*y proximity/s);
  assert.match(commandCss, /\.side-alert-viewport\.is-multipage\s+\.side-alert-fade/);
  assert.match(commandCss, /\.sap-dot\.is-active/);
});

test("guard schedule is a per-robot time calendar, not one shared strip", () => {
  ["guard-calendar", "今日看护排期", "车辆"].forEach((token) => {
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

test("command styles use the existing theme tokens and retain modal styles", () => {
  ["--accent-titan", "--accent-smog"].forEach((token) => assert.match(css, new RegExp(token)));
  ["control-modal-content", "bottom-timeline"].forEach((token) => assert.match(css, new RegExp(token)));
  assert.match(mapCss, /\.site-pin/);
  assert.match(commandCss, /\.cmd-center/);
  assert.match(html, /safety-dashboard\/command\.css/);
});

test("standalone entry is a classic script build so file:// works without a server", () => {
  assert.match(standalone, /<script src="safety-dashboard\/bundle\.js"><\/script>/);
  assert.doesNotMatch(standalone, /type="module"/);
  assert.ok(existsSync(new URL("../safety-dashboard/bundle.js", import.meta.url)));
  assert.ok(existsSync(new URL("../scripts/build-standalone.mjs", import.meta.url)));
  assert.match(read("../scripts/build-standalone.mjs"), /safety-dashboard\/bundle\.js/);
});
