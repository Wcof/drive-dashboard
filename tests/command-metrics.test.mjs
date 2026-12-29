import assert from "node:assert/strict";
import test from "node:test";
import { alertSummary, compareSamples, fleetSummary, groupRobotSchedule, guardSummary, inspectionQuality, nearbySchedule, robotState } from "../safety-dashboard/command-data.js";

const valid = { time: "09:01", outcome: "valid", evidence: "EV-1" };
const blocked = { time: "09:02", outcome: "blocked", reason: "遮挡" };
const check = (attempts, due = "09:00") => ({ due, attempts });

test("accompanying guards share their linked robot patrol while preserving individual detail targets", () => {
  const patrol = { kind: "patrol", robotId: "R-12", taskId: "T-02", target: "T-02", start: 540, end: 690 };
  const guard = { kind: "guard", robotId: "R-12", shared: true, linkedTaskId: "T-02", target: "W-01", start: 540, end: 690 };
  const shorterGuard = { ...guard, target: "W-02", start: 570, end: 620 };
  const events = [patrol, guard, shorterGuard];
  assert.deepEqual(groupRobotSchedule(events, "R-12"), [{ ...patrol, guards: [guard, shorterGuard] }]);
  assert.deepEqual(events, [patrol, guard, shorterGuard]);
  assert.equal(patrol.guards, undefined);
});

test("unlinked work, charging, other robots and guard intervals beyond the patrol stay distinct", () => {
  const patrol = { kind: "patrol", robotId: "R-12", taskId: "T-02", start: 540, end: 690 };
  const guard = { kind: "guard", robotId: "R-12", shared: true, linkedTaskId: "T-02", start: 540, end: 690 };
  const separate = [
    { ...guard, shared: false },
    { ...guard, linkedTaskId: "T-01" },
    { ...guard, start: 530 },
    { ...guard, end: 710 },
    { ...guard, kind: "charge" },
  ];
  const events = [patrol, ...separate, { ...guard, robotId: "R-07" }];
  assert.deepEqual(groupRobotSchedule(events, "R-12"), [patrol, ...separate].map(entry => ({ ...entry, guards: [] })));
  assert.deepEqual(groupRobotSchedule(events, "R-00"), []);
});

test("the five-hour schedule clips partial events, preserves labels and keeps shared tasks", () => {
  const items = ["11:15–12:45", "08:30–09:00", "08:40–10:15", "13:30–15:00", "14:00–16:00", "09:00–11:30", "09:00–11:30"]
    .map((window, id) => ({ id, window, robotId: "R-07" }));
  const { now, first, last, entries } = nearbySchedule("10:40", items);
  assert.deepEqual([now, first, last], [640, 540, 840]);
  assert.deepEqual(entries.map(e => [e.id, e.start, e.end]), [
    [2, 540, 615], [5, 540, 690], [6, 540, 690], [0, 675, 765], [3, 810, 840],
  ]);
  assert.equal(entries[0].window, "08:40–10:15");
  assert.equal(entries.at(-1).window, "13:30–15:00");
});

test("the schedule stays inside the snapshot day and skips invalid or unassigned intervals", () => {
  for (const snapshot of ["24:00", "10:60", null, "", "invalid"]) assert.equal(nearbySchedule(snapshot, []), null);
  const invalid = ["01:60–02:10", "02:30–02:20", "02:30–02:30", "01:00–02:00–03:00", "03:00–24:01", null]
    .map(window => ({ robotId: "R-12", window }));
  invalid.push({ window: "00:00–03:00" });
  assert.deepEqual(nearbySchedule("00:01", invalid), { first: 0, last: 300, now: 1, entries: [] });
  const item = { robotId: "R-07", window: "23:00–24:00" };
  assert.deepEqual(nearbySchedule("23:59", [item]), {
    first: 1140, last: 1440, now: 1439, entries: [{ ...item, start: 1380, end: 1440 }],
  });
});

test("only due inspection items count, with missing data separated from missing visits", () => {
  const result = inspectionQuality([
    check([valid]), check([]), check([blocked]), check(undefined), check([{ ...valid, evidence: null }]),
    check([valid], "10:01"), check([], "10:00"),
  ], "10:00");
  assert.deepEqual(result.due.map(row => row.outcome), ["valid", "missed", "blocked", "unknown", "unknown", "missed"]);
  assert.equal(result.rate, 16.7);
  assert.equal(result.valid + result.missed + result.blocked + result.unknown, result.due.length);
  assert.equal(inspectionQuality([check([], "10:01")], "10:00").rate, null);
  assert.equal(inspectionQuality([], "10:00").rate, null);
});

test("a successful recheck counts once and a future result cannot cure a gap", () => {
  const item = check([{ ...valid, time: "09:10" }, blocked, valid]);
  assert.equal(inspectionQuality([item], "09:00").missed, 1);
  assert.equal(inspectionQuality([item], "09:02").blocked, 1);
  const final = inspectionQuality([item], "09:10");
  assert.equal(final.rate, 100);
  assert.equal(final.valid, 1);
  assert.equal(final.due[0].latest.time, "09:10");
});

test("critical dispatch stays open and pinned, other open items sort by event time", () => {
  const alerts = [
    { id: "A", time: "09:04", level: "warn", state: "待复核" },
    { id: "B", time: "08:30", level: "danger", state: "已发单处置" },
    { id: "C", time: "09:15", level: "danger", state: "现场已查无异常" },
    { id: "D", time: "09:14", level: "warn", state: "未确认" },
    { id: "E", time: "09:12", level: "danger", state: "未确认" },
    { id: "F", time: "09:12", level: "warn", state: "已闭环" },
  ];
  const s = alertSummary(alerts);
  assert.deepEqual(s.critical.map(a => a.id), ["E", "B"]);
  assert.deepEqual(s.others.map(a => a.id), ["D", "A"]);
  assert.equal(s.dispatched, 1);
  assert.deepEqual(s.open.map(a => a.id), ["E", "B", "D", "A"]);
  assert.deepEqual(alertSummary([]).open, []);
});

test("availability needs an explicit online and dispatchable report with no reservation", () => {
  const idle = { id: "R", online: true, dispatchable: true, status: "safe" };
  assert.equal(fleetSummary([idle], [], []).ready, 1);
  for (const robot of [
    { ...idle, online: undefined }, { ...idle, online: false }, { ...idle, dispatchable: undefined },
    { ...idle, status: "charging" }, { ...idle, status: "danger" }, { ...idle, status: "warn" },
    { ...idle, status: "returning" }, { ...idle, taskId: "T-01" }, { ...idle, status: null },
  ]) assert.equal(fleetSummary([robot], [], []).ready, 0);
  assert.equal(robotState({}), "unknown");
  assert.equal(fleetSummary([{}], [], []).online, 0);
  assert.equal(fleetSummary([idle], [{ robotId: "R", state: "paused" }], []).ready, 0);
  assert.equal(fleetSummary([idle], [], [{ robotId: "R", state: "running" }]).ready, 0);
  const both = fleetSummary([{ ...idle, taskId: "T-01" }], [{ robotId: "R", state: "guarding" }], [{ robotId: "R", state: "running" }]);
  assert.equal(both.executing, 1);
});

test("one permit can cover multiple guard tasks and distinct executions", () => {
  const run = { id: "E-1", startedAt: "08:15" };
  const summary = guardSummary([
    { ticketNo: "WT-1", state: "guarding", executions: [run, run] },
    { ticketNo: "WT-1", state: "paused", executions: [{ ...run, id: "E-2" }] },
    { ticketNo: "WT-2", state: "terminated", executions: [{ ...run, id: "E-3" }] },
    { ticketNo: "WT-2", state: "pending", executions: [{ id: "E-4" }] },
  ]);
  assert.deepEqual(summary, { permits: 2, tasks: 4, executions: 3, guarding: 1, paused: 1, pending: 1, completed: 0, terminated: 1, unknown: 0 });
});

test("sample comparison applies direction, percentage points and data-quality guards", () => {
  const remote = { time: "10:38", unit: "%", value: 99.6, quality: "valid" };
  const robot = { ...remote, value: 99.4 };
  assert.deepEqual(compareSamples({ remote, robot }), { delta: -0.2, unit: "百分点" });
  assert.deepEqual(compareSamples({ remote: { ...remote, unit: "ppm", value: 0 }, robot: { ...robot, unit: "ppm", value: 2 } }), { delta: 2, unit: "ppm" });
  assert.equal(compareSamples({ remote, robot: { ...robot, quality: "blurred" } }).reason, "待复核");
  assert.equal(compareSamples({ remote, robot: { ...robot, time: "10:37" } }).reason, "不同步");
  assert.equal(compareSamples({ remote, robot: { ...robot, unit: "ppm" } }).reason, "单位不符");
  assert.equal(compareSamples({ remote, robot: null }).reason, "缺数据");
  assert.equal(compareSamples({ remote, robot: { ...robot, value: NaN } }).reason, "缺数据");
});
