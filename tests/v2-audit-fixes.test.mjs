import assert from "node:assert/strict";
import test from "node:test";
import { reviewScreen } from "../safety-dashboard/review.js";

function makeFixture() {
  const data = {
    snapshot: { date: "2026-06-24", time: "10:40" },
    inspectionChecks: [
      { id: "C-06", objectId: "OBJ-039-1", pointId: "IP-B1", scheduleId: "P-03", name: "主门人员防护", method: "安全帽识别", target: "A-06", due: "09:05", measured: "未检测到安全帽", standard: "全程佩戴", conclusion: "识别异常", attempts: [{ time: "09:03", outcome: "valid", evidence: "EV-06" }], history: [{ date: "06-24", time: "09:03", value: "未识别", status: "warn" }] },
      { id: "C-07", objectId: "OBJ-039-2", pointId: "IP-B1", scheduleId: "P-03", name: "主门通道占用", method: "占用识别", target: "IP-B1", due: "09:10", measured: null, standard: "无占道", conclusion: "漏检", attempts: [], history: [{ date: "06-23", time: "09:08", value: "畅通", status: "normal" }] },
      { id: "C-09", objectId: "OBJ-001-1", pointId: "IP-001", scheduleId: "P-02", name: "动力站门禁", method: "状态识别", target: "T-01", due: "09:55", measured: "闭合", standard: "闭合", conclusion: "正常", attempts: [{ time: "09:50", outcome: "valid", evidence: "EV-09" }] },
      { id: "C-10", objectId: "OBJ-004-1", pointId: "IP-004", scheduleId: "P-02", name: "配电柜接头测温", method: "红外测温", target: "A-04", due: "10:20", measured: 76, unit: "℃", threshold: 70, standard: "≤ 70 ℃", conclusion: "异常超限", attempts: [{ time: "10:15", outcome: "valid", evidence: "EV-10" }] },
      { id: "C-12", objectId: "OBJ-008-1", pointId: "IP-E3", scheduleId: "P-02", name: "冷凝机组轴承听诊", method: "声纹听诊", target: "A-01", due: "10:35", measured: 800, unit: "Hz 峰值", threshold: null, standard: "待补充", conclusion: "异常异响", attempts: [{ time: "10:32", outcome: "valid", evidence: "EV-12" }], history: [{ date: "06-23", time: "15:00", value: "未见异响", status: "normal" }] },
      { id: "C-13", objectId: "OBJ-038-1", pointId: "IP-E5", scheduleId: "P-02", name: "冷凝塔外观", method: "外观识别", target: "IP-E5", due: "10:55", measured: null, standard: "无渗漏", conclusion: "待巡检", attempts: [] }
    ],
    patrolSchedules: [
      { id: "P-02", type: "四轮", state: "running", name: "动力站房综合特巡", robotId: "R-07", taskId: "T-01", window: "09:10–11:00" },
      { id: "P-03", type: "四轮", state: "running", name: "主干道例行安防护卫", robotId: "R-12", taskId: "T-02", window: "09:00–11:30" },
      { id: "P-06", type: "挂轨", state: "pending", name: "液氨罐区挂轨巡检", robotId: null, window: "15:30–17:00" }
    ],
    chargingSchedules: [],
    workTickets: [
      { id: "W-01", ticketNo: "WT-2026-0624-001", name: "阀门检修", areaName: "B 区管廊", workType: "动火作业", workLevel: "一级动火", method: "daily", linkedTaskId: "T-02", executions: [{ id: "G-01", startedAt: "09:00", verification: "双人已核验", evidence: "09:15 已留存" }], pointId: "IP-B3", state: "guarding", robotId: "R-12", window: "09:00–11:30", scheduled: true },
      { id: "W-02", ticketNo: "WT-2026-0624-002", name: "高处作业", areaName: "E 区冷凝塔", workType: "高处作业", workLevel: "二级高处", method: "assigned", executions: [], pointId: "IP-E5", state: "pending", robotId: "R-07", window: "14:00–16:00", scheduled: true }
    ],
    robots: [
      { id: "R-07", online: true, dispatchable: false, dayKm: 37, totalKm: 4820, status: "safe", label: "执行中", task: "特巡", battery: 82, taskId: "T-01", robotType: "四轮", model: "轮式" },
      { id: "R-99", online: false, dispatchable: false, dayKm: 0, totalKm: 100, status: "offline", label: "离线", task: "", battery: 50, taskId: null, robotType: "四轮", model: "轮式" }
    ],
    tasks: {
      "T-01": { bot: "R-07", taskName: "动力站房综合特巡", state: "running", prog: "60%", stage: "前往变压器", timeline: { nodes: [] } },
      "T-02": { bot: "R-12", taskName: "主干道例行安防护卫", state: "running", prog: "40%", stage: "巡航", timeline: { nodes: [] } }
    },
    alerts: [
      { id: "A-01", eventType: "alarm", time: "10:32", level: "danger", state: "未确认", source: "定点巡检", device: "2 号冷凝机组", loc: "E 区 3 号点", defect: "冷凝机组轴承异响", pointId: "IP-E3", coords: [121.47, 31.23], eviResult: "800 Hz 峰值", lastTime: "昨日", lastResult: "未见异响", video: { status: "ready", demo: true, camera: "CAM-01", coverage: "10:31:48 – 10:32:18", duration: 30, eventOffset: 12 }, criteria: { kind: "spectrum", conclusion: "异响", spectrum: [{ freq: "800Hz", base: 30, cur: 78, peak: true }], criteriaMissing: true } },
      { id: "A-12", eventType: "alarm", time: "10:08", level: "warn", state: "未确认", source: "定点巡检", device: "冷媒出口压力表", loc: "E 区 3 号机组", defect: "压力表读数超限 1.85 MPa", pointId: "IP-E3", coords: [121.47, 31.23], eviResult: "1.85 MPa", lastTime: "昨日", lastResult: "1.32 MPa", video: { status: "ready", demo: true, camera: "CAM-02", coverage: "10:07:48 – 10:08:18", duration: 30, eventOffset: 12 }, criteria: { kind: "numeric", measured: 1.85, threshold: [0.80, 1.60], min: 0.4, max: 2.2, unit: "MPa" } },
      { id: "A-08", eventType: "warning", time: "10:28", level: "warn", state: "待核查", source: "趋势预警", device: "变压器", loc: "套管", defect: "套管温度持续上升预警", pointId: "IP-012", coords: [121.47, 31.23], eviResult: "66 ℃", lastTime: "昨日", lastResult: "62 ℃", video: { status: "ready", demo: true, camera: "CAM-01", coverage: "10:27:45 – 10:28:15", duration: 30, eventOffset: 14 }, criteria: { kind: "numeric", measured: 66, warnThreshold: 65, alarmThreshold: 70, min: 35, max: 85, unit: "℃" } },
      { id: "A-09", eventType: "warning", time: "10:39", level: "info", state: "待核查", source: "装置趋势预警", device: "合成装置", loc: "合成塔区", defect: "氨气浓度上升趋势预警", eviResult: "14 ppm", lastTime: "09:39", lastResult: "10 ppm", video: { status: "none", reason: "纯数据趋势预警" }, criteria: { kind: "numeric", measured: 14, warnThreshold: 12, alarmThreshold: 25, min: 0, max: 30, unit: "ppm", sensorSeries: [{ time: "09:39", value: 10, status: "normal" }, { time: "10:39", value: 14, status: "warn" }] } }
    ],
    docks: [],
    apDevices: [{ id: "AP-C3", name: "C 区-仓储AP", area: "C", status: "danger", signal: "-87dBm", users: 1, uptime: "离线" }],
    businessOntology: { units: [] }
  };
  const features = [
    { id: "IP-E3", kind: "point", name: "E 区 3 号机组", reached: true, plannedTime: "10:35", coords: [121.47, 31.23], objects: [{ id: "OBJ-008-1", name: "冷凝机组轴承", method: "听诊" }, { id: "OBJ-008-3", name: "电机外壳", method: "测温" }] },
    { id: "IP-B1", kind: "point", name: "B 区主门入闸点", reached: true, plannedTime: "09:05", coords: [121.47, 31.23], objects: [{ id: "OBJ-039-1", name: "入场人员", method: "安全帽识别" }, { id: "OBJ-039-2", name: "主门通道", method: "占用识别" }] },
    { id: "IP-012", kind: "point", name: "变压器", reached: true, coords: [121.47, 31.23], objects: [] },
    { id: "W-01", kind: "work", ...data.workTickets[0], coords: [121.47, 31.23] },
    { id: "AP-C3", kind: "ap", ...data.apDevices[0], coords: [121.47, 31.23] },
    { id: "R-99", kind: "robot", ...data.robots[1], coords: [121.47, 31.23] }
  ];
  return { data, features };
}

test("Audit 01 & 12: point view never borrows another object's check/history and updates header time per object", () => {
  const { data, features } = makeFixture();
  const res = reviewScreen("item/IP-E3/result/OBJ-008-3", data, features);
  const selectedSection = res.html.slice(0, res.html.indexOf("该点对象检查结果矩阵"));
  assert.match(selectedSection, /当前所选对象（电机外壳）暂无本次检查记录/);
  assert.doesNotMatch(selectedSection, /800 Hz/);

  const hist = reviewScreen("item/IP-E3/history/OBJ-008-3", data, features);
  assert.match(hist.html, /当前所选对象（电机外壳）暂无历史采样记录/);
  assert.doesNotMatch(hist.html, /未见异响/);

  const b1Obj1 = reviewScreen("item/IP-B1/result/OBJ-039-1", data, features);
  const b1Obj2 = reviewScreen("item/IP-B1/result/OBJ-039-2", data, features);
  assert.match(b1Obj1.desc, /应检 09:05/);
  assert.match(b1Obj2.desc, /应检 09:10/);
});

test("Audit 02 & 06: event list separates real vs demo video and syncs KPI/action with warning filter", () => {
  const { data, features } = makeFixture();
  const warnOnly = reviewScreen("alerts/all/warning", data, features);
  assert.match(warnOnly.desc, /当前筛选 2 起/);
  assert.match(warnOnly.html, /0 实录/);
  assert.match(warnOnly.html, /演示 1 · 无视频 1/);
  assert.match(warnOnly.html, /进入预警核查/);
  assert.doesNotMatch(warnOnly.html, /已附事件视频/);
});

test("Audit 03: quality drill-down excludes future pending checks", () => {
  const { data, features } = makeFixture();
  const q = reviewScreen("quality/task", data, features);
  assert.match(q.html, /checks\/P-02\/due\/day\/all/);
  const drill = reviewScreen("checks/P-02/due/day/all", data, features);
  assert.match(drill.desc, /共 3 项/);
  assert.doesNotMatch(drill.html, /冷凝塔外观/);
});

test("Audit 04: multi-tier warning/alarm and range thresholds render accurately", () => {
  const { data, features } = makeFixture();
  const a08 = reviewScreen("item/A-08", data, features);
  assert.match(a08.html, /预警 ≥ 65 · 告警 ≥ 70 ℃/);
  assert.match(a08.html, /预警 65/);
  assert.match(a08.html, /告警 70/);

  const a12 = reviewScreen("item/A-12", data, features);
  assert.match(a12.html, /0\.8–1\.6 MPa/);
  assert.match(a12.html, /下限 0\.8/);
  assert.match(a12.html, /上限 1\.6/);
});

test("Audit 05, 07, 11, 13: dynamic guard progress, honest AP band, coordinate-less alert, unprovided checklist, offline robot", () => {
  const { data, features } = makeFixture();
  const w01 = reviewScreen("item/W-01", data, features);
  assert.match(w01.html, /66\.7%/);
  assert.doesNotMatch(w01.html, /width:64%/);

  const ap = reviewScreen("item/AP-C3", data, features);
  assert.match(ap.html, /暂无该设备近期在线历史采样记录/);
  assert.doesNotMatch(ap.html, /09:30/);

  const a09 = reviewScreen("item/A-09", data, features);
  assert.match(a09.html, /无地图坐标/);
  assert.doesNotMatch(a09.html, /data-map-locate=/);

  const p06 = reviewScreen("item/P-06", data, features);
  assert.match(p06.html, /缺口：清单未提供/);
  assert.match(p06.html, /清单未提供/);
  assert.doesNotMatch(p06.html, /缺口 0 项|无待检项/);

  const r99 = reviewScreen("item/R-99", data, features);
  assert.match(r99.html, /离线不可调度/);
  assert.doesNotMatch(r99.html, /执行占用中/);
});
