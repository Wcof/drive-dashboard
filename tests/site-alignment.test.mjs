import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { OrthographicCamera, Vector3 } from "../safety-dashboard/vendor/three.js";
import { routePopupPosition } from "../safety-dashboard/site-map.js";
import {
  BUILDINGS, DEPTH, EAST_RACK, ELEVATION, LAWNS, NORTH_ROAD, PIPE_RACKS,
  PLAN_HEIGHT, PLAN_UNIT, PLAN_WIDTH, RACK_HEIGHT, SITE_POLYGON, SOUTH_ROAD,
  YAW, getSiteFeatures, isOpenAlert, offsetSite, planCoord, projectSite, routeStops, searchSite, siteCoord, visibleFeatures,
} from "../safety-dashboard/site-model.js";

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, actual + " vs " + expected);

function mapFeatures({ workTickets = [], alerts = [] }) {
  const data = {
    tasks: {
      "T-01": { bot: "R-07", taskName: "北线" },
      "T-02": { bot: "R-12", taskName: "南线" },
    },
    taskHierarchy: { "T-01": { inspectionPoints: [{ id: "IP-B3", name: "换热阀" }] } },
    robots: [], docks: [], apDevices: [], alerts,
    workTickets: workTickets.map(ticket => ({ pointId: "IP-B3", ...ticket })),
  };
  return getSiteFeatures(data, { "IP-B3": planCoord(...SOUTH_ROAD[5]) });
}

test("explicit work method wins over robot presence and the point's original route", () => {
  const items = mapFeatures({ workTickets: [
    { id: "W-01", method: "daily", linkedTaskId: "T-02", robotId: "R-12", ticketNo: "WT-01", state: "guarding" },
    { id: "W-02", method: "assigned", robotId: "R-11", state: "pending" },
    { id: "W-03", method: "assigned", state: "pending" },
    { id: "W-04", method: "daily", linkedTaskId: "missing", state: "pending" },
  ] });
  const active = searchSite(items, "work", "wt-01");
  assert.equal(active.method, "跟随日常巡检");
  assert.equal(active.linkedTaskId, "T-02");
  assert.equal(active.route, "南线");
  assert.equal(active.robot, "R-12");
  assert.deepEqual(active.coords, planCoord(...SOUTH_ROAD[5]));
  const pending = visibleFeatures(items, { mode: "work", zones: true, workStatus: "pending" });
  assert.deepEqual(pending.map(item => item.id), ["W-02", "W-03", "W-04"]);
  assert.equal(pending[0].method, "指定机器人巡检");
  assert.equal(pending[0].robot, "R-11");
  assert.equal(pending[0].route, null);
  assert.equal(pending[1].method, "指定机器人巡检");
  assert.ok(!pending[1].robot && !pending[1].route);
  assert.ok(!pending[2].robot && !pending[2].route);
  assert.deepEqual(visibleFeatures(items, { mode: "patrol", work: true, zones: true, workStatus: "all" }), []);
});

test("legacy tickets still infer a route or a designated robot when method is absent", () => {
  const items = mapFeatures({ workTickets: [{ id: "W-01" }, { id: "W-02", robotId: "R-11" }] });
  const works = visibleFeatures(items, { mode: "all", work: true, workStatus: "all" });
  assert.deepEqual(works.map(item => [item.method, item.robot, item.route]), [
    ["跟随日常巡检", "R-07", "北线"], ["指定机器人巡检", "R-11", null],
  ]);
});

test("the map keeps paused and terminated work separate from active or completed jobs", () => {
  const items = mapFeatures({ workTickets: [{ id: "W-01", state: "paused" }, { id: "W-02", state: "terminated" }] });
  for (const [workStatus, status] of [["paused", "已挂起"], ["terminated", "已终止"]]) {
    const result = visibleFeatures(items, { mode: "work", work: true, workStatus });
    assert.deepEqual(result.map(item => item.status), [status]);
  }
  assert.deepEqual(visibleFeatures(items, { mode: "work", zones: true, workStatus: "guarding" }), []);
});

test("unresolved alerts remain searchable and retain severity until closure or false alarm", () => {
  const states = ["未确认", "待复核", "已发单处置", "已关闭", "现场已查无异常", "查无异常", "已闭环", "已查无异常", "关闭"];
  const records = states.map((state, index) => ({
    id: "A-" + index, state, level: index === 1 ? "warn" : "danger",
  }));
  assert.deepEqual(records.filter(isOpenAlert).map(a => a.state), ["未确认", "待复核", "已发单处置"]);
  const items = mapFeatures({ alerts: records });
  const alerts = visibleFeatures(items, { alerts: true });
  assert.deepEqual(alerts.map(a => [a.id, a.level]), [["A-0", "danger"], ["A-1", "warn"], ["A-2", "danger"]]);
  assert.equal(searchSite(items, "alert", "a-2").state, "已发单处置");
  assert.equal(searchSite(items, "alert", "A-4"), undefined);
  assert.deepEqual(visibleFeatures(items, { alerts: false }), []);
});

function inside([x, y], polygon) {
  let hit = false;
  for (let i = 0; i < polygon.length; i++) {
    const [x0, y0] = polygon[i];
    const [x1, y1] = polygon[(i + 1) % polygon.length];
    if ((y0 > y) !== (y1 > y) && x < x0 + (x1 - x0) * (y - y0) / (y1 - y0)) hit = !hit;
  }
  return hit;
}

test("calibration uses the actual plan perimeter, gate, cooling plant and elevated pipe corridor", () => {
  assert.equal(PLAN_WIDTH, 2690);
  assert.equal(PLAN_HEIGHT, 1558);
  close(DEPTH, 1558 * 1000 / 2690);
  assert.deepEqual(SITE_POLYGON.map(([u, v]) => [Math.round(u * PLAN_WIDTH), Math.round(v * PLAN_HEIGHT)]),
    [[0, 0], [2278, 0], [2443, 568], [2607, 568], [2690, 1558], [367, 1558], [137, 605]]);
  assert.deepEqual(SOUTH_ROAD[0], [752, 1511]);
  assert.deepEqual(NORTH_ROAD.at(-1), [1344, 848]);
  assert.deepEqual(EAST_RACK[3], [1593, 889]);
  assert.ok(PIPE_RACKS.includes(EAST_RACK));
  assert.ok(RACK_HEIGHT > 0);
  for (const [u0, v0, u1, v1, height] of BUILDINGS) {
    assert.ok(u1 > u0 && v1 > v0 && height > 0);
    for (const u of [u0, u1]) for (const v of [v0, v1]) assert.ok(inside([u, v], SITE_POLYGON));
  }
});

test("both wheeled patrols stay on site and clear every roof and lawn, including between waypoints", () => {
  for (const path of [NORTH_ROAD, SOUTH_ROAD]) {
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1];
      const [dx, dy] = [path[i][0] - ax, path[i][1] - ay];
      const steps = Math.ceil(Math.hypot(dx, dy));
      assert.ok(steps > 0);
      for (let n = 0; n <= steps; n++) {
        const u = (ax + dx * n / steps) / PLAN_WIDTH;
        const v = (ay + dy * n / steps) / PLAN_HEIGHT;
        assert.ok(inside([u, v], SITE_POLYGON));
        assert.ok(!LAWNS.some(lawn => inside([u, v], lawn)));
        assert.ok(!BUILDINGS.some(([u0, v0, u1, v1]) => u >= u0 && u <= u1 && v >= v0 && v <= v1));
      }
    }
  }
});

test("2D stations reconstruct source pixels, while 3D anchors match the local Three.js camera", () => {
  // Project independently using the same camera pose as the WebGL renderer.
  const camera = new OrthographicCamera(-500, 500, 400, -400, 1, 4200);
  for (const yaw of [0, Math.PI / 2, Math.PI, -1.87]) {
    for (const elevation of [ELEVATION, 20 * Math.PI / 180, 78 * Math.PI / 180]) {
      const horizontal = Math.cos(elevation) * 1400;
      camera.position.set(Math.sin(YAW + yaw) * horizontal, 1400 * Math.sin(elevation), Math.cos(YAW + yaw) * horizontal);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      for (const path of [NORTH_ROAD, SOUTH_ROAD, EAST_RACK]) {
        const height = path === EAST_RACK ? RACK_HEIGHT : 0;
        for (const [x, y] of path) {
          const coords = planCoord(x, y, height);
          const flat = projectSite(coords, true);
          close(flat.x / PLAN_UNIT + PLAN_WIDTH / 2, x);
          close(flat.y / PLAN_UNIT + PLAN_HEIGHT / 2, y);
          const world = new Vector3((x - PLAN_WIDTH / 2) * PLAN_UNIT, height, (y - PLAN_HEIGHT / 2) * PLAN_UNIT);
          const projected = world.project(camera);
          const anchor = projectSite(coords, false, { yaw, elevation });
          close(anchor.x, projected.x * 500);
          close(anchor.y, -projected.y * 400);
        }
      }
    }
  }
});

test("pan and cursor zoom invert the current plane without dropping rail height", () => {
  for (const flat of [true, false]) {
    for (const yaw of [0, 0.6, Math.PI / 2, -Math.PI]) {
      const orbit = { yaw, elevation: 0.55 };
      const center = siteCoord(0.5, 0.5, RACK_HEIGHT);
      const moved = offsetSite(center, 100, -60, flat, orbit);
      const p = projectSite(center, flat, orbit);
      const q = projectSite(moved, flat, orbit);
      assert.equal(moved[2], RACK_HEIGHT);
      close(q.x - p.x, 100);
      close(q.y - p.y, -60);
      assert.ok(projectSite(offsetSite(center, 2000, -2100, flat, orbit), flat, orbit));
    }
  }
});

test("invalid coordinates never reach the camera or produce overlay geometry", () => {
  for (const coords of [null, [], [1], [1, 2, 3, 4], siteCoord(-0.1, 0.5), siteCoord(0.1, 1.01),
    [NaN, 31.23], [121.47, 31.23, Infinity], [121.47, 31.23, null], Array(2)]) {
    assert.equal(projectSite(coords, true), null);
    assert.equal(projectSite(coords, false), null);
  }
});

test("the route card clears each selected patrol, its robot and the map controls in both views", () => {
  const viewports = [[1014, 738], [990, 650], [986, 642]];
  for (const [plan, index, height, cardHeight] of [[NORTH_ROAD, 3, 0, 290], [SOUTH_ROAD, 6, 0, 290], [EAST_RACK, 2, RACK_HEIGHT, 232]]) {
    for (const [width, mapHeight] of viewports) for (const flat of [false, true]) {
      const cardWidth = 360;
      const corners = SITE_POLYGON.map(([u, v]) => projectSite(siteCoord(u, v), flat));
      const scale = 1.25 * Math.min(
        (width - 32) / (2 * Math.max(...corners.map(p => Math.abs(p.x)))),
        (mapHeight - 76) / (2 * Math.max(...corners.map(p => Math.abs(p.y))))
      );
      const path = plan.map(([x, y]) => projectSite(planCoord(x, y, height), flat));
      const points = path.map(p => ({
        x: width / 2 + (p.x - path[index].x) * scale,
        y: mapHeight / 2 + (p.y - path[index].y) * scale,
      }));
      const { left, top } = routePopupPosition(points, points[index], width, mapHeight, cardWidth, cardHeight);
      const right = left + cardWidth, bottom = top + cardHeight;
      assert.ok(left >= 0 && top >= 0 && bottom <= mapHeight - 8);
      assert.ok(right <= width - 56 || (right <= width - 48 && bottom <= mapHeight - 180));
      assert.ok(left >= 250 || bottom <= mapHeight - 96);
      assert.ok(right < width / 2 - 80 || left > width / 2 + 80 || bottom < mapHeight / 2 - 55 || top > mapHeight / 2 + 55);
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const length = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
        for (let k = 0; k <= length; k++) {
          const x = a.x + k / length * (b.x - a.x), y = a.y + k / length * (b.y - a.y);
          assert.ok(x < left - 3 || x > right + 3 || y < top - 3 || y > bottom + 3);
        }
      }
    }
  }
});

test("the demo samples 100 distinct stops and preserves existing work and alert positions", () => {
  const app = readFileSync(new URL("../safety-dashboard/app.js", import.meta.url), "utf8");
  const intervals = [...app.matchAll(/intervals: (.+), area: /g)].map(match => JSON.parse(match[1]));
  const rack = EAST_RACK.map(([x, y]) => planCoord(x, y, RACK_HEIGHT));
  rack.splice(1, 0, planCoord(1595, 378, RACK_HEIGHT));
  const north = routeStops(NORTH_ROAD.map(p => planCoord(...p)), intervals[0]);
  const south = routeStops(SOUTH_ROAD.map(p => planCoord(...p)), intervals[1]);
  const rail = routeStops(rack, intervals[2]);
  assert.deepEqual([north.length, south.length, rail.length], [38, 35, 27]);
  const stops = [...north, ...south, ...rail];
  assert.equal(new Set(stops.map(p => p.join(","))).size, 100);
  assert.ok(rail.every(p => p[2] === RACK_HEIGHT));
  assert.deepEqual(north[7], planCoord(...NORTH_ROAD[2]));
  assert.deepEqual(north[37], planCoord(...NORTH_ROAD[11]));
  assert.deepEqual(south[0], planCoord(...SOUTH_ROAD[0]));
  assert.deepEqual(south[18], planCoord(...SOUTH_ROAD[5]));
  assert.deepEqual(rail[4], planCoord(...EAST_RACK[2], RACK_HEIGHT));
  assert.ok(stops.every(p => projectSite(p, false) && projectSite(p, true)));
});

test("sampling rejects missing segments and invalid or unordered stop fractions", () => {
  const line = [[1, 1], [3, 2]];
  for (const invalid of [[], [0], [-1], [1.5], [[0]], [[0.8, 0.5]], [[1.1]], [[NaN]]]) {
    assert.throws(() => routeStops(line, invalid), RangeError);
  }
});

test("the parking position and all its objects resolve to one searchable inspection point", () => {
  const point = { kind: "point", id: "IP-E3", parkingId: "PS-008", objects: [
    { id: "OBJ-008-1", name: "冷凝机组轴承" }, { id: "OBJ-008-2", name: "冷媒出口压力表" }
  ] };
  for (const keyword of ["ip-e3", "PS-008", "OBJ-008-1", " obj-008-2 ", "冷媒出口压力表"]) {
    assert.equal(searchSite([point], "point", keyword), point);
  }
  assert.equal(searchSite([point], "point", "OBJ-008-9"), undefined);
  assert.equal(searchSite([point], "work", "PS-008"), undefined);
  assert.equal(searchSite([point], "all", "  "), null);
});
