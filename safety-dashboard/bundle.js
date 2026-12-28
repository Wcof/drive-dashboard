(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn2, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn2 && (res = (0, fn2[__getOwnPropNames(fn2)[0]])(fn2 = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // safety-dashboard/site-model.js
  function siteCoord(u, v, height = 0) {
    const coords = [WEST + (EAST - WEST) * u, NORTH + (SOUTH - NORTH) * v];
    if (height !== 0) coords.push(height);
    return coords;
  }
  function projectSite(coords, flat, orbit) {
    if (!Array.isArray(coords) || coords.length !== 2 && coords.length !== 3 || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1]) || coords.length === 3 && !Number.isFinite(coords[2])) return null;
    const u = (coords[0] - WEST) / (EAST - WEST);
    const v = (coords[1] - NORTH) / (SOUTH - NORTH);
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    const x = (u - 0.5) * 1e3;
    const yawOffset = orbit?.yaw ?? 0;
    const elevation = orbit?.elevation ?? ELEVATION;
    if (flat) {
      const y = (v - 0.5) * FLAT_DEPTH;
      const c = Math.cos(yawOffset), s29 = Math.sin(yawOffset);
      return { x: x * c - y * s29, y: x * s29 + y * c };
    }
    const z = (v - 0.5) * DEPTH;
    const yaw = YAW + yawOffset;
    return {
      x: x * Math.cos(yaw) - z * Math.sin(yaw),
      y: (x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.sin(elevation) - (coords[2] ?? 0) * Math.cos(elevation)
    };
  }
  function offsetSite(center, dx2, dy2, flat, orbit) {
    const yaw = orbit.yaw + (flat ? 0 : YAW);
    const depth = flat ? dy2 : dy2 / Math.sin(orbit.elevation);
    const x = dx2 * Math.cos(yaw) + depth * Math.sin(yaw);
    const z = depth * Math.cos(yaw) - dx2 * Math.sin(yaw);
    const u = (center[0] - WEST) / (EAST - WEST) + x / 1e3;
    const v = (center[1] - NORTH) / (SOUTH - NORTH) + z / DEPTH;
    return siteCoord(Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)), center[2]);
  }
  function isOpenAlert(alert) {
    return !CLOSED_ALERT_STATES.has(alert.state);
  }
  function getLayers(ui2) {
    const patrol = ui2.mode !== "work";
    const work = ui2.mode !== "patrol";
    return {
      ...ui2,
      points: patrol && ui2.points,
      route: patrol && ui2.route,
      work: work && ui2.work,
      zones: work && ui2.zones
    };
  }
  function getSiteFeatures(data, coords) {
    const routes = Object.entries(data.tasks).map(([id2, task]) => ({
      ...task,
      id: id2,
      kind: "route",
      name: task.taskName,
      status: PATROL_STATUS[task.state],
      coords: task.robotCoords || task.path?.[0] || task.futurePath?.[0]
    }));
    const points = Object.entries(data.taskHierarchy).flatMap(
      ([taskId, task]) => task.inspectionPoints.map((point) => ({
        ...point,
        kind: "point",
        coords: coords[point.id],
        taskId,
        area: point.id.slice(3, 4)
      }))
    );
    const work = data.workTickets.map((ticket) => {
      const point = points.find((p) => p.id === ticket.pointId);
      const method = ticket.method ?? (ticket.robotId ? "assigned" : "daily");
      const linkedTaskId = method === "daily" ? ticket.linkedTaskId ?? point?.taskId : null;
      const task = linkedTaskId && data.tasks[linkedTaskId];
      return {
        ...ticket,
        kind: "work",
        point,
        coords: point?.coords,
        status: WORK_STATUS[ticket.state],
        method: method === "daily" ? "\u8DDF\u968F\u65E5\u5E38\u5DE1\u68C0" : method === "assigned" ? "\u6307\u5B9A\u673A\u5668\u4EBA\u5DE1\u68C0" : "\u65B9\u5F0F\u5F85\u786E\u8BA4",
        robot: ticket.robotId || task?.bot,
        linkedTaskId,
        route: task?.taskName ?? null
      };
    });
    const robots = data.robots.map((r) => ({ ...r, kind: "robot", name: r.task }));
    const docks = data.docks.map((d) => ({ ...d, kind: "dock" }));
    const aps = data.apDevices.map((ap2) => ({ ...ap2, kind: "ap" }));
    const alerts = data.alerts.filter(isOpenAlert).map((a) => ({ ...a, kind: "alert", name: a.device }));
    return [...robots, ...docks, ...points, ...aps, ...alerts, ...routes, ...work];
  }
  function visibleFeatures(features, ui2) {
    const layers = getLayers(ui2);
    return features.filter((feature) => {
      switch (feature.kind) {
        case "work":
          return (layers.work || layers.zones) && (layers.workStatus === "all" || feature.state === layers.workStatus);
        case "route":
          return layers.route;
        case "robot":
          return layers.robots;
        case "dock":
          return layers.docks;
        case "alert":
          return layers.alerts;
        case "ap":
          return layers.aps && layers.pointAreas[feature.area];
        case "point":
          return layers.points && layers.pointAreas[feature.area];
        default:
          return false;
      }
    });
  }
  function searchSite(features, type, text) {
    const query2 = text.trim().toLowerCase();
    if (!query2) return null;
    const candidates = features.filter((item) => type === "all" || item.kind === type);
    return candidates.find((item) => item.id.toLowerCase() === query2) || candidates.find(
      (item) => [item.id, item.name, item.ticketNo, item.point?.name, item.pointId, item.robot, item.bot, item.areaName].some((field) => field?.toLowerCase().includes(query2))
    );
  }
  var WEST, EAST, NORTH, SOUTH, PLAN_WIDTH, PLAN_HEIGHT, PLAN_UNIT, FLAT_DEPTH, DEPTH, YAW, ELEVATION, planCoord, uv, WORK_STATUS, PATROL_STATUS, CLOSED_ALERT_STATES, SITE_POLYGON, NORTH_ROAD, SOUTH_ROAD, RACK_HEIGHT, EAST_RACK, PIPE_RACKS, LAWNS, BUILDINGS, LANDMARKS;
  var init_site_model = __esm({
    "safety-dashboard/site-model.js"() {
      WEST = 121.4688;
      EAST = 121.4794;
      NORTH = 31.2356;
      SOUTH = 31.2264;
      PLAN_WIDTH = 2690;
      PLAN_HEIGHT = 1558;
      PLAN_UNIT = 1e3 / PLAN_WIDTH;
      FLAT_DEPTH = PLAN_HEIGHT * PLAN_UNIT;
      DEPTH = FLAT_DEPTH;
      YAW = 18 * Math.PI / 180;
      ELEVATION = 48 * Math.PI / 180;
      planCoord = (x, y, height = 0) => siteCoord(x / PLAN_WIDTH, y / PLAN_HEIGHT, height);
      uv = ([x, y]) => [x / PLAN_WIDTH, y / PLAN_HEIGHT];
      WORK_STATUS = {
        guarding: "\u770B\u62A4\u4E2D",
        pending: "\u5F85\u6267\u884C",
        completed: "\u5DF2\u5B8C\u6210",
        paused: "\u5DF2\u6302\u8D77",
        terminated: "\u5DF2\u7EC8\u6B62"
      };
      PATROL_STATUS = { running: "\u6267\u884C\u4E2D", pending: "\u5F85\u6267\u884C", completed: "\u5DF2\u5B8C\u6210" };
      CLOSED_ALERT_STATES = /* @__PURE__ */ new Set(["\u5DF2\u5173\u95ED", "\u5173\u95ED", "\u5DF2\u95ED\u73AF", "\u73B0\u573A\u5DF2\u67E5\u65E0\u5F02\u5E38", "\u5DF2\u67E5\u65E0\u5F02\u5E38", "\u67E5\u65E0\u5F02\u5E38"]);
      SITE_POLYGON = [
        [0, 0],
        [2278, 0],
        [2443, 568],
        [2607, 568],
        [2690, 1558],
        [367, 1558],
        [137, 605]
      ].map(uv);
      NORTH_ROAD = [
        [541, 320],
        [752, 321],
        [1004, 323],
        [1154, 324],
        [1262, 324],
        [1545, 325],
        [1700, 326],
        [1896, 327],
        [1895, 711],
        [1569, 710],
        [1569, 849],
        [1344, 848]
      ];
      SOUTH_ROAD = [
        [752, 1511],
        [752, 1320],
        [752, 1025],
        [983, 1027],
        [1222, 1028],
        [1364, 1029],
        [1486, 1029],
        [1569, 1029],
        [1764, 1029],
        [1894, 1029],
        [1894, 1215],
        [1894, 1396],
        [1894, 1513]
      ];
      RACK_HEIGHT = 12;
      EAST_RACK = [
        [1595, 296],
        [1595, 473],
        [1594, 602],
        [1593, 889],
        [1895, 890],
        [2128, 890],
        [2358, 891],
        [2559, 891],
        [2559, 694]
      ];
      PIPE_RACKS = [
        EAST_RACK,
        [[566, 233], [561, 1056], [1204, 1057], [1538, 1058], [1538, 889], EAST_RACK[3]],
        [[792, 290], EAST_RACK[0], [2347, 303]],
        [[1204, 1057], [1204, 1293], [1538, 1293]],
        [[1538, 1058], [1538, 1504], [1736, 1504]],
        [[2358, 891], [2358, 645], [2423, 645]]
      ];
      LAWNS = [
        [[118, 45], [468, 48], [467, 275], [119, 275]],
        [[158, 324], [490, 288], [490, 563], [178, 564]],
        [[566, 338], [736, 338], [736, 574], [664, 574], [664, 484], [566, 484]],
        [[768, 339], [1878, 345], [1878, 692], [1554, 692], [1554, 830], [768, 830]],
        [[1585, 727], [1878, 727], [1878, 826], [1585, 826]],
        [[1914, 347], [2315, 347], [2384, 606], [2240, 615], [2240, 831], [1914, 831]],
        [[1914, 51], [2242, 53], [2242, 299], [1914, 299]],
        [[2142, 890], [2166, 890], [2166, 1504], [2142, 1504]],
        [[775, 870], [1202, 870], [1202, 894], [775, 894]],
        [[1585, 1172], [1740, 1172], [1740, 1494], [1585, 1494]]
      ].map((polygon) => polygon.map(uv));
      BUILDINGS = [
        [128, 80, 196, 235, 13, 6388368, "flat"],
        [258, 127, 338, 230, 12, 7442862, "shed"],
        [401, 81, 461, 239, 17, 4685234, "shed"],
        [567, 53, 729, 234, 24, 9026008, "hall", "\u6210\u54C1\u5E93"],
        [779, 54, 1238, 279, 32, 4485033, "hall", "\u78F7\u9178\u94C1\u5408\u6210\u8F66\u95F4"],
        [1281, 58, 1306, 148, 10, 10269892, "flat", "\u4EEA\u8868\u673A\u67DC\u95F4"],
        [1335, 58, 1420, 114, 15, 8434381, "shed", "\u538B\u6EE4"],
        [1329, 220, 1506, 281, 21, 6858701, "hall", "\u6EB6\u94C1\u8F66\u95F4"],
        [1567, 58, 1626, 281, 22, 9419478, "hall", "\u539F\u6599\u4ED3\u5E93"],
        [1766, 58, 1826, 279, 14, 8694986, "process", "\u5E9F\u6C34\u5904\u7406"],
        [1851, 60, 1877, 270, 12, 10202810, "flat", "\u533A\u57DF\u914D\u7535\u7AD9"],
        [1957, 102, 2010, 161, 12, 10534864, "flat", "\u78F7\u9178\u7F50\u533A"],
        [1955, 205, 2044, 261, 18, 5674429, "process", "\u5236\u9178\u8F66\u95F4"],
        [186, 571, 476, 670, 10, 7573927, "process", "\u603B\u53D8\u7535\u7AD9"],
        [275, 726, 429, 791, 13, 11650767, "flat", "\u5458\u5DE5\u9910\u5385"],
        [370, 796, 432, 1087, 27, 8957637, "flat", "\u529E\u516C\u697C"],
        [585, 492, 650, 972, 23, 3440566, "hall", "\u7A7A\u5206\u88C5\u7F6E"],
        [1671, 746, 1803, 814, 17, 7119561, "shed", "\u53CC\u6C27\u6C34\u7F50\u533A"],
        [2247, 659, 2293, 740, 18, 6988486, "shed"],
        [2293, 659, 2347, 822, 18, 6988486, "shed", "\u538B\u6EE4"],
        [2380, 783, 2431, 823, 15, 9351101, "flat", "MVR"],
        [2503, 663, 2542, 805, 12, 8494254, "process", "\u5C3E\u6C14\u5904\u7406\u7CFB\u7EDF"],
        [825, 902, 962, 983, 14, 9217723, "flat", "\u533A\u57DF\u53D8\u914D\u7535\u5BA4"],
        [1006, 902, 1048, 983, 12, 10202810, "flat", "\u4EEA\u8868\u673A\u67DC\u95F4"],
        [1049, 902, 1189, 983, 18, 7776971, "shed", "\u8F85\u6599\u5E93"],
        [1251, 869, 1450, 1009, 9, 6396080, "process", "\u5FAA\u73AF\u6C34\u7AD9"],
        [1482, 899, 1525, 983, 12, 9349566, "flat", "\u51B7\u51BB\u7AD9"],
        [1597, 930, 1656, 985, 15, 7972544, "shed", "\u94DD\u7C92\u5E93"],
        [1714, 902, 1747, 996, 15, 8105416, "shed", "\u56DB\u6C2F\u5316\u949B\u7F50\u533A"],
        [1784, 905, 1827, 964, 9, 8625585, "flat", "\u7532\u7C7B\u7F50\u533A"],
        [1936, 915, 1989, 954, 10, 9221065, "flat", "\u5371\u5E9F\u5E93"],
        [1936, 1002, 1989, 1194, 19, 7777226, "hall", "\u4E94\u91D1\u7EF4\u4FEE\u8F66\u95F4"],
        [2257, 926, 2316, 1061, 17, 7446205, "shed", "\u5806\u6E23\u5E93\u623F"],
        [2266, 1094, 2316, 1171, 16, 8300228, "shed", "\u538B\u6EE4"],
        [2345, 1006, 2430, 1086, 13, 7577020, "flat", "\u76D0\u6C34\u7CBE\u5236"],
        [549, 1073, 591, 1221, 16, 10072e3, "flat", "\u8D28\u68C0\u697C"],
        [592, 1073, 709, 1130, 21, 8430264, "flat", "\u4E2D\u63A7\u697C"],
        [549, 1317, 710, 1434, 18, 9352135, "shed", "\u8F85\u6599\u5E93"],
        [795, 1073, 950, 1438, 26, 3243198, "hall", "\u6210\u54C1\u5E93"],
        [890, 1438, 950, 1480, 24, 3243198, "shed"],
        [991, 1076, 1188, 1185, 17, 5343416, "process", "\u540E\u5904\u7406\u4E00\u7EBF"],
        [988, 1219, 1188, 1297, 16, 4815010, "shed", "\u8BD5\u5242\u914D\u5236"],
        [1008, 1323, 1200, 1467, 20, 3768767, "process", "\u540E\u5904\u7406\u4E8C\u7EBF"],
        [1233, 1073, 1522, 1134, 12, 4229815, "process", "\u6C27\u5316\u4E00\u7EBF"],
        [1306, 1177, 1524, 1240, 13, 6987452, "process", "\u6C2F\u5316\u4E00\u7EBF"],
        [1243, 1310, 1375, 1404, 14, 6588840, "process", "\u6C2F\u5316\u4E8C\u7EBF"],
        [1384, 1310, 1522, 1404, 14, 5540268, "process", "\u6C2F\u5316\u4E09\u7EBF"],
        [1243, 1451, 1522, 1532, 12, 4229815, "process", "\u6C27\u5316\u4E8C\u7EBF"],
        [1595, 1164, 1733, 1476, 24, 8172498, "hall", "\u5BCC\u949B\u6599\u5E93"],
        [1794, 1073, 1844, 1339, 21, 7841482, "shed", "\u77F3\u6CB9\u7126\u5E93"],
        [1934, 1234, 1997, 1469, 21, 7710921, "hall", "\u5907\u54C1\u5907\u4EF6\u5E93\u4E00"],
        [2033, 1234, 2097, 1469, 21, 7710921, "hall", "\u5907\u54C1\u5907\u4EF6\u5E93\u4E8C"],
        [2200, 1421, 2266, 1480, 12, 8036025, "flat", "\u4E00\u822C\u56FA\u5E9F\u6682\u5B58\u95F4"],
        [2286, 1267, 2314, 1397, 15, 4753591, "process", "\u6C2F\u5316\u6E23\u538B\u6EE4\u6C34\u5904\u7406"],
        [2352, 1229, 2423, 1262, 13, 9350334, "flat", "\u914D\u7535\u5BA4"],
        [2352, 1263, 2407, 1416, 16, 3505848, "process", "\u6539\u6027\u5BCC\u4EA7\u76D0\u6C34\u819C\u96C6\u6210\u7CFB\u7EDF"],
        [2520, 1084, 2617, 1171, 12, 7972290, "flat", "\u5316\u6C34\u7AD9"],
        [2479, 1249, 2545, 1339, 15, 3242940, "shed", "\u5316\u6C34\u7AD9"]
      ].map(([x0, y0, x1, y1, ...rest]) => [...uv([x0, y0]), ...uv([x1, y1]), ...rest]);
      LANDMARKS = [
        [1476, 93, 17, "\u7EFC\u5408\u7F50\u533A"],
        [2178, 247, 20, "\u9EC4\u78F7\u8D2E\u69FD"],
        [2401, 694, 12, "\u4E2D\u548C\u53CD\u5E94\u6C60"],
        [2552, 956, 19, "\u7EFC\u5408\u7F50\u533A"],
        [1684, 1101, 12, "\u5E9F\u6DB2\u5904\u7F6E\u533A"],
        [2587, 1374, 1, "\u521D\u671F\u96E8\u6C34\u6C60\u53CA\u4E8B\u6545\u6C34\u6C60"]
      ].map(([x, y, ...rest]) => [...uv([x, y]), ...rest]);
    }
  });

  // safety-dashboard/vendor/three.js
  function bg(s29) {
    for (let t = s29.length - 1; t >= 0; --t) if (s29[t] >= 65535) return true;
    return false;
  }
  function Cp(s29) {
    return ArrayBuffer.isView(s29) && !(s29 instanceof DataView);
  }
  function As(s29) {
    return document.createElementNS("http://www.w3.org/1999/xhtml", s29);
  }
  function Ip() {
    let s29 = As("canvas");
    return s29.style.display = "block", s29;
  }
  function xr(...s29) {
    let t = "THREE." + s29.shift();
    gi ? gi("log", t, ...s29) : console.log(t, ...s29);
  }
  function Pp(s29) {
    let t = s29[0];
    if (typeof t == "string" && t.startsWith("TSL:")) {
      let e = s29[1];
      e && e.isStackTrace ? s29[0] += " " + e.getLocation() : s29[1] = 'Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.';
    }
    return s29;
  }
  function gt(...s29) {
    s29 = Pp(s29);
    let t = "THREE." + s29.shift();
    if (gi) gi("warn", t, ...s29);
    else {
      let e = s29[0];
      e && e.isStackTrace ? console.warn(e.getError(t)) : console.warn(t, ...s29);
    }
  }
  function Lt(...s29) {
    s29 = Pp(s29);
    let t = "THREE." + s29.shift();
    if (gi) gi("error", t, ...s29);
    else {
      let e = s29[0];
      e && e.isStackTrace ? console.error(e.getError(t)) : console.error(t, ...s29);
    }
  }
  function qe(...s29) {
    let t = s29.join(" ");
    t in Rd || (Rd[t] = true, gt(...s29));
  }
  function Lp(s29, t, e) {
    return new Promise(function(n, i) {
      function r() {
        switch (s29.clientWaitSync(t, s29.SYNC_FLUSH_COMMANDS_BIT, 0)) {
          case s29.WAIT_FAILED:
            i();
            break;
          case s29.TIMEOUT_EXPIRED:
            setTimeout(r, e);
            break;
          default:
            n();
        }
      }
      setTimeout(r, e);
    });
  }
  function _n() {
    let s29 = Math.random() * 4294967295 | 0, t = Math.random() * 4294967295 | 0, e = Math.random() * 4294967295 | 0, n = Math.random() * 4294967295 | 0;
    return (He[s29 & 255] + He[s29 >> 8 & 255] + He[s29 >> 16 & 255] + He[s29 >> 24 & 255] + "-" + He[t & 255] + He[t >> 8 & 255] + "-" + He[t >> 16 & 15 | 64] + He[t >> 24 & 255] + "-" + He[e & 63 | 128] + He[e >> 8 & 255] + "-" + He[e >> 16 & 255] + He[e >> 24 & 255] + He[n & 255] + He[n >> 8 & 255] + He[n >> 16 & 255] + He[n >> 24 & 255]).toLowerCase();
  }
  function kt(s29, t, e) {
    return Math.max(t, Math.min(e, s29));
  }
  function Ku(s29, t) {
    return (s29 % t + t) % t;
  }
  function cr(s29, t, e) {
    return (1 - e) * s29 + e * t;
  }
  function oa(s29) {
    return Math.pow(2, Math.floor(Math.log2(s29)));
  }
  function pc(s29) {
    switch (s29.constructor) {
      case Uint32Array:
        return 4294967295;
      case Uint16Array:
        return 65535;
      case Uint8Array:
      case Uint8ClampedArray:
        return 255;
      case Int32Array:
        return 2147483647;
      case Int16Array:
        return 32767;
      case Int8Array:
        return 127;
      default:
        return;
    }
  }
  function Qu(s29, t) {
    if (t.constructor === Float32Array || typeof Float16Array < "u" && t.constructor === Float16Array) return s29;
    let e = pc(t);
    if (e === void 0) throw new Error("THREE.MathUtils: Invalid component type.");
    return Math.max(s29 / e, -1);
  }
  function ju(s29, t) {
    if (t.constructor === Float32Array || typeof Float16Array < "u" && t.constructor === Float16Array) return s29;
    let e = pc(t);
    if (e === void 0) throw new Error("THREE.MathUtils: Invalid component type.");
    return Math.round(s29 * e);
  }
  function Gg() {
    let s29 = { enabled: true, workingColorSpace: gr, spaces: {}, convert: function(i, r, a) {
      return this.enabled === false || r === a || !r || !a || (this.spaces[r].transfer === he && (i.r = jn(i.r), i.g = jn(i.g), i.b = jn(i.b)), this.spaces[r].primaries !== this.spaces[a].primaries && (i.applyMatrix3(this.spaces[r].toXYZ), i.applyMatrix3(this.spaces[a].fromXYZ)), this.spaces[a].transfer === he && (i.r = bs(i.r), i.g = bs(i.g), i.b = bs(i.b))), i;
    }, workingToColorSpace: function(i, r) {
      return this.convert(i, this.workingColorSpace, r);
    }, colorSpaceToWorking: function(i, r) {
      return this.convert(i, r, this.workingColorSpace);
    }, getPrimaries: function(i) {
      return this.spaces[i].primaries;
    }, getTransfer: function(i) {
      return i === li ? _r : this.spaces[i].transfer;
    }, getToneMappingMode: function(i) {
      return this.spaces[i].outputColorSpaceConfig.toneMappingMode || "standard";
    }, getLuminanceCoefficients: function(i, r = this.workingColorSpace) {
      return i.fromArray(this.spaces[r].luminanceCoefficients);
    }, define: function(i) {
      Object.assign(this.spaces, i);
    }, _getMatrix: function(i, r, a) {
      return i.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ);
    }, _getDrawingBufferColorSpace: function(i) {
      return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace;
    }, _getUnpackColorSpace: function(i = this.workingColorSpace) {
      return this.spaces[i].workingColorSpaceConfig.unpackColorSpace;
    } }, t = [0.64, 0.33, 0.3, 0.6, 0.15, 0.06], e = [0.2126, 0.7152, 0.0722], n = [0.3127, 0.329];
    return s29.define({ [gr]: { primaries: t, whitePoint: n, transfer: _r, toXYZ: Pd, fromXYZ: Ld, luminanceCoefficients: e, workingColorSpaceConfig: { unpackColorSpace: en }, outputColorSpaceConfig: { drawingBufferColorSpace: en } }, [en]: { primaries: t, whitePoint: n, transfer: he, toXYZ: Pd, fromXYZ: Ld, luminanceCoefficients: e, outputColorSpaceConfig: { drawingBufferColorSpace: en } } }), s29;
  }
  function jn(s29) {
    return s29 < 0.04045 ? s29 * 0.0773993808 : Math.pow(s29 * 0.9478672986 + 0.0521327014, 2.4);
  }
  function bs(s29) {
    return s29 < 31308e-7 ? s29 * 12.92 : 1.055 * Math.pow(s29, 0.41666) - 0.055;
  }
  function wc(s29) {
    return typeof HTMLImageElement < "u" && s29 instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && s29 instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && s29 instanceof ImageBitmap ? xo.getDataURL(s29) : s29.data ? { data: Array.from(s29.data), width: s29.width, height: s29.height, type: s29.data.constructor.name } : (gt("Texture: Unable to serialize Texture."), {});
  }
  function Lc(s29, t, e) {
    return e < 0 && (e += 1), e > 1 && (e -= 1), e < 1 / 6 ? s29 + (t - s29) * 6 * e : e < 1 / 2 ? t : e < 2 / 3 ? s29 + (t - s29) * 6 * (2 / 3 - e) : s29;
  }
  function kc(s29, t, e, n, i) {
    for (let r = 0, a = s29.length - 3; r <= a; r += 3) {
      Ri.fromArray(s29, r);
      let o = i.x * Math.abs(Ri.x) + i.y * Math.abs(Ri.y) + i.z * Math.abs(Ri.z), l = t.dot(Ri), c = e.dot(Ri), h = n.dot(Ri);
      if (Math.max(-Math.max(l, c, h), Math.min(l, c, h)) > o) return false;
    }
    return true;
  }
  function r_(s29, t, e, n, i, r, a, o) {
    let l;
    if (t.side === je ? l = n.intersectTriangle(a, r, i, true, o) : l = n.intersectTriangle(i, r, a, t.side === Mi, o), l === null) return null;
    Ua.copy(o), Ua.applyMatrix4(s29.matrixWorld);
    let c = e.ray.origin.distanceTo(Ua);
    return c < e.near || c > e.far ? null : { distance: c, point: Ua.clone(), object: s29 };
  }
  function Fa(s29, t, e, n, i, r, a, o, l, c) {
    s29.getVertexAttribute("position", o, Ra), s29.getVertexAttribute("position", l, Ca), s29.getVertexAttribute("position", c, Ia);
    let h = r_(s29, t, e, n, Ra, Ca, Ia, $d);
    if (h) {
      let d = new C();
      Gi.getBarycoord($d, Ra, Ca, Ia, d), i && (s29.getVertexAttribute("uv", o, Pa), s29.getVertexAttribute("uv", l, La), s29.getVertexAttribute("uv", c, Da), h.uv = new tt().addScaledVector(Pa, d.x).addScaledVector(La, d.y).addScaledVector(Da, d.z)), r && (s29.getVertexAttribute("uv1", o, Pa), s29.getVertexAttribute("uv1", l, La), s29.getVertexAttribute("uv1", c, Da), h.uv1 = new tt().addScaledVector(Pa, d.x).addScaledVector(La, d.y).addScaledVector(Da, d.z)), a && (s29.getVertexAttribute("normal", o, Yd), s29.getVertexAttribute("normal", l, Zd), s29.getVertexAttribute("normal", c, Jd), h.normal = new C().addScaledVector(Yd, d.x).addScaledVector(Zd, d.y).addScaledVector(Jd, d.z), h.normal.dot(n.direction) > 0 && h.normal.multiplyScalar(-1));
      let u = { a: o, b: l, c, normal: new C(), materialIndex: 0 };
      Gi.getNormal(Ra, Ca, Ia, u.normal), h.face = u, h.barycoord = d;
    }
    return h;
  }
  function td() {
    let s29 = 0, t = 0, e = 0, n = 0;
    function i(r, a, o, l) {
      s29 = r, t = o, e = -3 * r + 3 * a - 2 * o - l, n = 2 * r - 2 * a + o + l;
    }
    return { initCatmullRom: function(r, a, o, l, c) {
      i(a, o, c * (o - r), c * (l - a));
    }, initNonuniformCatmullRom: function(r, a, o, l, c, h, d) {
      let u = (a - r) / c - (o - r) / (c + h) + (o - a) / h, f = (o - a) / h - (l - a) / (h + d) + (l - o) / d;
      u *= h, f *= h, i(a, o, u, f);
    }, calc: function(r) {
      let a = r * r, o = a * r;
      return s29 + t * r + e * a + n * o;
    } };
  }
  function gf(s29, t, e, n, i) {
    let r = (n - t) * 0.5, a = (i - e) * 0.5, o = s29 * s29, l = s29 * o;
    return (2 * e - 2 * n + r + a) * l + (-3 * e + 3 * n - 2 * r - a) * o + r * s29 + e;
  }
  function __(s29, t) {
    let e = 1 - s29;
    return e * e * t;
  }
  function x_(s29, t) {
    return 2 * (1 - s29) * s29 * t;
  }
  function v_(s29, t) {
    return s29 * s29 * t;
  }
  function hr(s29, t, e, n) {
    return __(s29, t) + x_(s29, e) + v_(s29, n);
  }
  function y_(s29, t) {
    let e = 1 - s29;
    return e * e * e * t;
  }
  function M_(s29, t) {
    let e = 1 - s29;
    return 3 * e * e * s29 * t;
  }
  function S_(s29, t) {
    return 3 * (1 - s29) * s29 * s29 * t;
  }
  function b_(s29, t) {
    return s29 * s29 * s29 * t;
  }
  function ur(s29, t, e, n, i) {
    return y_(s29, t) + M_(s29, e) + S_(s29, n) + b_(s29, i);
  }
  function T_(s29, t, e = 2) {
    let n = t && t.length, i = n ? t[0] * e : s29.length, r = Fp(s29, 0, i, e, true), a = [];
    if (!r || r.next === r.prev) return a;
    let o, l, c;
    if (n && (r = C_(s29, t, r, e)), s29.length > 80 * e) {
      o = s29[0], l = s29[1];
      let h = o, d = l;
      for (let u = e; u < i; u += e) {
        let f = s29[u], p = s29[u + 1];
        f < o && (o = f), p < l && (l = p), f > h && (h = f), p > d && (d = p);
      }
      c = Math.max(h - o, d - l), c = c !== 0 ? 32767 / c : 0;
    }
    return Ur(r, a, e, o, l, c, 0), a;
  }
  function Fp(s29, t, e, n, i) {
    let r;
    if (i === k_(s29, t, e, n) > 0) for (let a = t; a < e; a += n) r = _f(a / n | 0, s29[a], s29[a + 1], r);
    else for (let a = e - n; a >= t; a -= n) r = _f(a / n | 0, s29[a], s29[a + 1], r);
    return r && Ds(r, r.next) && (Or(r), r = r.next), r;
  }
  function Zi(s29, t) {
    if (!s29) return s29;
    t || (t = s29);
    let e = s29, n;
    do
      if (n = false, !e.steiner && (Ds(e, e.next) || ye(e.prev, e, e.next) === 0)) {
        if (Or(e), e = t = e.prev, e === e.next) break;
        n = true;
      } else e = e.next;
    while (n || e !== t);
    return t;
  }
  function Ur(s29, t, e, n, i, r, a) {
    if (!s29) return;
    !a && r && N_(s29, n, i, r);
    let o = s29;
    for (; s29.prev !== s29.next; ) {
      let l = s29.prev, c = s29.next;
      if (r ? E_(s29, n, i, r) : A_(s29)) {
        t.push(l.i, s29.i, c.i), Or(s29), s29 = c.next, o = c.next;
        continue;
      }
      if (s29 = c, s29 === o) {
        a ? a === 1 ? (s29 = w_(Zi(s29), t), Ur(s29, t, e, n, i, r, 2)) : a === 2 && R_(s29, t, e, n, i, r) : Ur(Zi(s29), t, e, n, i, r, 1);
        break;
      }
    }
  }
  function A_(s29) {
    let t = s29.prev, e = s29, n = s29.next;
    if (ye(t, e, n) >= 0) return false;
    let i = t.x, r = e.x, a = n.x, o = t.y, l = e.y, c = n.y, h = Math.min(i, r, a), d = Math.min(o, l, c), u = Math.max(i, r, a), f = Math.max(o, l, c), p = n.next;
    for (; p !== t; ) {
      if (p.x >= h && p.x <= u && p.y >= d && p.y <= f && lr(i, o, r, l, a, c, p.x, p.y) && ye(p.prev, p, p.next) >= 0) return false;
      p = p.next;
    }
    return true;
  }
  function E_(s29, t, e, n) {
    let i = s29.prev, r = s29, a = s29.next;
    if (ye(i, r, a) >= 0) return false;
    let o = i.x, l = r.x, c = a.x, h = i.y, d = r.y, u = a.y, f = Math.min(o, l, c), p = Math.min(h, d, u), x = Math.max(o, l, c), m = Math.max(h, d, u), g = Rh(f, p, t, e, n), v = Rh(x, m, t, e, n), M = s29.prevZ, y = s29.nextZ;
    for (; M && M.z >= g && y && y.z <= v; ) {
      if (M.x >= f && M.x <= x && M.y >= p && M.y <= m && M !== i && M !== a && lr(o, h, l, d, c, u, M.x, M.y) && ye(M.prev, M, M.next) >= 0 || (M = M.prevZ, y.x >= f && y.x <= x && y.y >= p && y.y <= m && y !== i && y !== a && lr(o, h, l, d, c, u, y.x, y.y) && ye(y.prev, y, y.next) >= 0)) return false;
      y = y.nextZ;
    }
    for (; M && M.z >= g; ) {
      if (M.x >= f && M.x <= x && M.y >= p && M.y <= m && M !== i && M !== a && lr(o, h, l, d, c, u, M.x, M.y) && ye(M.prev, M, M.next) >= 0) return false;
      M = M.prevZ;
    }
    for (; y && y.z <= v; ) {
      if (y.x >= f && y.x <= x && y.y >= p && y.y <= m && y !== i && y !== a && lr(o, h, l, d, c, u, y.x, y.y) && ye(y.prev, y, y.next) >= 0) return false;
      y = y.nextZ;
    }
    return true;
  }
  function w_(s29, t) {
    let e = s29;
    do {
      let n = e.prev, i = e.next.next;
      !Ds(n, i) && Bp(n, e, e.next, i) && Fr(n, i) && Fr(i, n) && (t.push(n.i, e.i, i.i), Or(e), Or(e.next), e = s29 = i), e = e.next;
    } while (e !== s29);
    return Zi(e);
  }
  function R_(s29, t, e, n, i, r) {
    let a = s29;
    do {
      let o = a.next.next;
      for (; o !== a.prev; ) {
        if (a.i !== o.i && O_(a, o)) {
          let l = zp(a, o);
          a = Zi(a, a.next), l = Zi(l, l.next), Ur(a, t, e, n, i, r, 0), Ur(l, t, e, n, i, r, 0);
          return;
        }
        o = o.next;
      }
      a = a.next;
    } while (a !== s29);
  }
  function C_(s29, t, e, n) {
    let i = [];
    for (let r = 0, a = t.length; r < a; r++) {
      let o = t[r] * n, l = r < a - 1 ? t[r + 1] * n : s29.length, c = Fp(s29, o, l, n, false);
      c === c.next && (c.steiner = true), i.push(F_(c));
    }
    i.sort(I_);
    for (let r = 0; r < i.length; r++) e = P_(i[r], e);
    return e;
  }
  function I_(s29, t) {
    let e = s29.x - t.x;
    if (e === 0 && (e = s29.y - t.y, e === 0)) {
      let n = (s29.next.y - s29.y) / (s29.next.x - s29.x), i = (t.next.y - t.y) / (t.next.x - t.x);
      e = n - i;
    }
    return e;
  }
  function P_(s29, t) {
    let e = L_(s29, t);
    if (!e) return t;
    let n = zp(e, s29);
    return Zi(n, n.next), Zi(e, e.next);
  }
  function L_(s29, t) {
    let e = t, n = s29.x, i = s29.y, r = -1 / 0, a;
    if (Ds(s29, e)) return e;
    do {
      if (Ds(s29, e.next)) return e.next;
      if (i <= e.y && i >= e.next.y && e.next.y !== e.y) {
        let d = e.x + (i - e.y) * (e.next.x - e.x) / (e.next.y - e.y);
        if (d <= n && d > r && (r = d, a = e.x < e.next.x ? e : e.next, d === n)) return a;
      }
      e = e.next;
    } while (e !== t);
    if (!a) return null;
    let o = a, l = a.x, c = a.y, h = 1 / 0;
    e = a;
    do {
      if (n >= e.x && e.x >= l && n !== e.x && Op(i < c ? n : r, i, l, c, i < c ? r : n, i, e.x, e.y)) {
        let d = Math.abs(i - e.y) / (n - e.x);
        Fr(e, s29) && (d < h || d === h && (e.x > a.x || e.x === a.x && D_(a, e))) && (a = e, h = d);
      }
      e = e.next;
    } while (e !== o);
    return a;
  }
  function D_(s29, t) {
    return ye(s29.prev, s29, t.prev) < 0 && ye(t.next, s29, s29.next) < 0;
  }
  function N_(s29, t, e, n) {
    let i = s29;
    do
      i.z === 0 && (i.z = Rh(i.x, i.y, t, e, n)), i.prevZ = i.prev, i.nextZ = i.next, i = i.next;
    while (i !== s29);
    i.prevZ.nextZ = null, i.prevZ = null, U_(i);
  }
  function U_(s29) {
    let t, e = 1;
    do {
      let n = s29, i;
      s29 = null;
      let r = null;
      for (t = 0; n; ) {
        t++;
        let a = n, o = 0;
        for (let c = 0; c < e && (o++, a = a.nextZ, !!a); c++) ;
        let l = e;
        for (; o > 0 || l > 0 && a; ) o !== 0 && (l === 0 || !a || n.z <= a.z) ? (i = n, n = n.nextZ, o--) : (i = a, a = a.nextZ, l--), r ? r.nextZ = i : s29 = i, i.prevZ = r, r = i;
        n = a;
      }
      r.nextZ = null, e *= 2;
    } while (t > 1);
    return s29;
  }
  function Rh(s29, t, e, n, i) {
    return s29 = (s29 - e) * i | 0, t = (t - n) * i | 0, s29 = (s29 | s29 << 8) & 16711935, s29 = (s29 | s29 << 4) & 252645135, s29 = (s29 | s29 << 2) & 858993459, s29 = (s29 | s29 << 1) & 1431655765, t = (t | t << 8) & 16711935, t = (t | t << 4) & 252645135, t = (t | t << 2) & 858993459, t = (t | t << 1) & 1431655765, s29 | t << 1;
  }
  function F_(s29) {
    let t = s29, e = s29;
    do
      (t.x < e.x || t.x === e.x && t.y < e.y) && (e = t), t = t.next;
    while (t !== s29);
    return e;
  }
  function Op(s29, t, e, n, i, r, a, o) {
    return (i - a) * (t - o) >= (s29 - a) * (r - o) && (s29 - a) * (n - o) >= (e - a) * (t - o) && (e - a) * (r - o) >= (i - a) * (n - o);
  }
  function lr(s29, t, e, n, i, r, a, o) {
    return !(s29 === a && t === o) && Op(s29, t, e, n, i, r, a, o);
  }
  function O_(s29, t) {
    return s29.next.i !== t.i && s29.prev.i !== t.i && !B_(s29, t) && (Fr(s29, t) && Fr(t, s29) && z_(s29, t) && (ye(s29.prev, s29, t.prev) || ye(s29, t.prev, t)) || Ds(s29, t) && ye(s29.prev, s29, s29.next) > 0 && ye(t.prev, t, t.next) > 0);
  }
  function ye(s29, t, e) {
    return (t.y - s29.y) * (e.x - t.x) - (t.x - s29.x) * (e.y - t.y);
  }
  function Ds(s29, t) {
    return s29.x === t.x && s29.y === t.y;
  }
  function Bp(s29, t, e, n) {
    let i = $a(ye(s29, t, e)), r = $a(ye(s29, t, n)), a = $a(ye(e, n, s29)), o = $a(ye(e, n, t));
    return !!(i !== r && a !== o || i === 0 && Ja(s29, e, t) || r === 0 && Ja(s29, n, t) || a === 0 && Ja(e, s29, n) || o === 0 && Ja(e, t, n));
  }
  function Ja(s29, t, e) {
    return t.x <= Math.max(s29.x, e.x) && t.x >= Math.min(s29.x, e.x) && t.y <= Math.max(s29.y, e.y) && t.y >= Math.min(s29.y, e.y);
  }
  function $a(s29) {
    return s29 > 0 ? 1 : s29 < 0 ? -1 : 0;
  }
  function B_(s29, t) {
    let e = s29;
    do {
      if (e.i !== s29.i && e.next.i !== s29.i && e.i !== t.i && e.next.i !== t.i && Bp(e, e.next, s29, t)) return true;
      e = e.next;
    } while (e !== s29);
    return false;
  }
  function Fr(s29, t) {
    return ye(s29.prev, s29, s29.next) < 0 ? ye(s29, t, s29.next) >= 0 && ye(s29, s29.prev, t) >= 0 : ye(s29, t, s29.prev) < 0 || ye(s29, s29.next, t) < 0;
  }
  function z_(s29, t) {
    let e = s29, n = false, i = (s29.x + t.x) / 2, r = (s29.y + t.y) / 2;
    do
      e.y > r != e.next.y > r && e.next.y !== e.y && i < (e.next.x - e.x) * (r - e.y) / (e.next.y - e.y) + e.x && (n = !n), e = e.next;
    while (e !== s29);
    return n;
  }
  function zp(s29, t) {
    let e = Ch(s29.i, s29.x, s29.y), n = Ch(t.i, t.x, t.y), i = s29.next, r = t.prev;
    return s29.next = t, t.prev = s29, e.next = i, i.prev = e, n.next = e, e.prev = n, r.next = n, n.prev = r, n;
  }
  function _f(s29, t, e, n) {
    let i = Ch(s29, t, e);
    return n ? (i.next = n.next, i.prev = n, n.next.prev = i, n.next = i) : (i.prev = i, i.next = i), i;
  }
  function Or(s29) {
    s29.next.prev = s29.prev, s29.prev.next = s29.next, s29.prevZ && (s29.prevZ.nextZ = s29.nextZ), s29.nextZ && (s29.nextZ.prevZ = s29.prevZ);
  }
  function Ch(s29, t, e) {
    return { i: s29, x: t, y: e, prev: null, next: null, z: 0, prevZ: null, nextZ: null, steiner: false };
  }
  function k_(s29, t, e, n) {
    let i = 0;
    for (let r = t, a = e - n; r < e; r += n) i += (s29[a] - s29[r]) * (s29[r + 1] + s29[a + 1]), a = r;
    return i;
  }
  function xf(s29) {
    let t = s29.length;
    t > 2 && s29[t - 1].equals(s29[0]) && s29.pop();
  }
  function vf(s29, t) {
    for (let e = 0; e < t.length; e++) s29.push(t[e].x), s29.push(t[e].y);
  }
  function G_(s29, t, e) {
    if (e.shapes = [], Array.isArray(s29)) for (let n = 0, i = s29.length; n < i; n++) {
      let r = s29[n];
      e.shapes.push(r.uuid);
    }
    else e.shapes.push(s29.uuid);
    return e.options = Object.assign({}, t), t.extrudePath !== void 0 && (e.options.extrudePath = t.extrudePath.toJSON()), e;
  }
  function H_(s29, t) {
    if (t.shapes = [], Array.isArray(s29)) for (let e = 0, n = s29.length; e < n; e++) {
      let i = s29[e];
      t.shapes.push(i.uuid);
    }
    else t.shapes.push(s29.uuid);
    return t;
  }
  function yf(s29, t, e) {
    let n = `${s29.x},${s29.y},${s29.z}-${t.x},${t.y},${t.z}`, i = `${t.x},${t.y},${t.z}-${s29.x},${s29.y},${s29.z}`;
    return e.has(n) === true || e.has(i) === true ? false : (e.add(n), e.add(i), true);
  }
  function ts(s29) {
    let t = {};
    for (let e in s29) {
      t[e] = {};
      for (let n in s29[e]) {
        let i = s29[e][n];
        if (Sf(i)) i.isRenderTargetTexture ? (gt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."), t[e][n] = null) : t[e][n] = i.clone();
        else if (Array.isArray(i)) if (Sf(i[0])) {
          let r = [];
          for (let a = 0, o = i.length; a < o; a++) r[a] = i[a].clone();
          t[e][n] = r;
        } else t[e][n] = i.slice();
        else t[e][n] = i;
      }
    }
    return t;
  }
  function Je(s29) {
    let t = {};
    for (let e = 0; e < s29.length; e++) {
      let n = ts(s29[e]);
      for (let i in n) t[i] = n[i];
    }
    return t;
  }
  function Sf(s29) {
    return s29 && (s29.isColor || s29.isMatrix3 || s29.isMatrix4 || s29.isVector2 || s29.isVector3 || s29.isVector4 || s29.isTexture || s29.isQuaternion);
  }
  function W_(s29) {
    let t = [];
    for (let e = 0; e < s29.length; e++) t.push(s29[e].clone());
    return t;
  }
  function ed(s29) {
    let t = s29.getRenderTarget();
    return t === null ? s29.outputColorSpace : t.isXRRenderTarget === true ? t.texture.colorSpace : ne.workingColorSpace;
  }
  function An(s29, t) {
    return !s29 || s29.constructor === t ? s29 : typeof t.BYTES_PER_ELEMENT == "number" ? new t(s29) : Array.prototype.slice.call(s29);
  }
  function Ss(s29) {
    return s29 !== void 0 && s29.inTangents !== void 0 && s29.outTangents !== void 0;
  }
  function Hp(s29, t, e, n, i) {
    let r = 1 - s29;
    return r * r * r * t + 3 * r * r * s29 * e + 3 * r * s29 * s29 * n + s29 * s29 * s29 * i;
  }
  function J_(s29, t, e, n, i) {
    let r = 1 - s29;
    return 3 * r * r * (e - t) + 6 * r * s29 * (n - e) + 3 * s29 * s29 * (i - n);
  }
  function $_(s29, t, e, n, i) {
    let r = (s29 - t) / (i - t);
    for (let a = 0; a < 8; a++) {
      let o = Hp(r, t, e, n, i) - s29;
      if (Math.abs(o) < 1e-10) break;
      let l = J_(r, t, e, n, i);
      if (Math.abs(l) < 1e-10) break;
      r = Math.max(0, Math.min(1, r - o / l));
    }
    return r;
  }
  function bf(s29, t) {
    for (let e = 0, n = s29.length; e !== n; e += 2) s29[e] += t;
  }
  function Tf(s29, t) {
    for (let e = 0, n = s29.length; e !== n; e += 2) s29[e] *= t;
  }
  function g0() {
    let s29 = new ArrayBuffer(4), t = new Float32Array(s29), e = new Uint32Array(s29), n = new Uint32Array(512), i = new Uint32Array(512);
    for (let l = 0; l < 256; ++l) {
      let c = l - 127;
      c < -27 ? (n[l] = 0, n[l | 256] = 32768, i[l] = 24, i[l | 256] = 24) : c < -14 ? (n[l] = 1024 >> -c - 14, n[l | 256] = 1024 >> -c - 14 | 32768, i[l] = -c - 1, i[l | 256] = -c - 1) : c <= 15 ? (n[l] = c + 15 << 10, n[l | 256] = c + 15 << 10 | 32768, i[l] = 13, i[l | 256] = 13) : c < 128 ? (n[l] = 31744, n[l | 256] = 64512, i[l] = 24, i[l | 256] = 24) : (n[l] = 31744, n[l | 256] = 64512, i[l] = 13, i[l | 256] = 13);
    }
    let r = new Uint32Array(2048), a = new Uint32Array(64), o = new Uint32Array(64);
    for (let l = 1; l < 1024; ++l) {
      let c = l << 13, h = 0;
      for (; (c & 8388608) === 0; ) c <<= 1, h -= 8388608;
      c &= -8388609, h += 947912704, r[l] = c | h;
    }
    for (let l = 1024; l < 2048; ++l) r[l] = 939524096 + (l - 1024 << 13);
    for (let l = 1; l < 31; ++l) a[l] = l << 23;
    a[31] = 1199570944, a[32] = 2147483648;
    for (let l = 33; l < 63; ++l) a[l] = 2147483648 + (l - 32 << 23);
    a[63] = 3347054592;
    for (let l = 1; l < 64; ++l) l !== 32 && (o[l] = 1024);
    return { floatView: t, uint32View: e, baseTable: n, shiftTable: i, mantissaTable: r, exponentTable: a, offsetTable: o };
  }
  function mc(s29, t, e, n) {
    let i = S0(n);
    switch (e) {
      case Wu:
        return s29 * t;
      case Dl:
        return s29 * t / i.components * i.byteLength;
      case ta:
        return s29 * t / i.components * i.byteLength;
      case Si:
        return s29 * t * 2 / i.components * i.byteLength;
      case Nl:
        return s29 * t * 2 / i.components * i.byteLength;
      case Xu:
        return s29 * t * 3 / i.components * i.byteLength;
      case rn:
        return s29 * t * 4 / i.components * i.byteLength;
      case Ul:
        return s29 * t * 4 / i.components * i.byteLength;
      case ea:
      case na:
        return Math.floor((s29 + 3) / 4) * Math.floor((t + 3) / 4) * 8;
      case ia:
      case sa:
        return Math.floor((s29 + 3) / 4) * Math.floor((t + 3) / 4) * 16;
      case Ol:
      case zl:
        return Math.max(s29, 16) * Math.max(t, 8) / 4;
      case Fl:
      case Bl:
        return Math.max(s29, 8) * Math.max(t, 8) / 2;
      case kl:
      case Vl:
      case Hl:
      case Wl:
        return Math.floor((s29 + 3) / 4) * Math.floor((t + 3) / 4) * 8;
      case Gl:
      case ra:
      case Xl:
        return Math.floor((s29 + 3) / 4) * Math.floor((t + 3) / 4) * 16;
      case ql:
        return Math.floor((s29 + 3) / 4) * Math.floor((t + 3) / 4) * 16;
      case Yl:
        return Math.floor((s29 + 4) / 5) * Math.floor((t + 3) / 4) * 16;
      case Zl:
        return Math.floor((s29 + 4) / 5) * Math.floor((t + 4) / 5) * 16;
      case Jl:
        return Math.floor((s29 + 5) / 6) * Math.floor((t + 4) / 5) * 16;
      case $l:
        return Math.floor((s29 + 5) / 6) * Math.floor((t + 5) / 6) * 16;
      case Kl:
        return Math.floor((s29 + 7) / 8) * Math.floor((t + 4) / 5) * 16;
      case Ql:
        return Math.floor((s29 + 7) / 8) * Math.floor((t + 5) / 6) * 16;
      case jl:
        return Math.floor((s29 + 7) / 8) * Math.floor((t + 7) / 8) * 16;
      case tc:
        return Math.floor((s29 + 9) / 10) * Math.floor((t + 4) / 5) * 16;
      case ec:
        return Math.floor((s29 + 9) / 10) * Math.floor((t + 5) / 6) * 16;
      case nc:
        return Math.floor((s29 + 9) / 10) * Math.floor((t + 7) / 8) * 16;
      case ic:
        return Math.floor((s29 + 9) / 10) * Math.floor((t + 9) / 10) * 16;
      case sc:
        return Math.floor((s29 + 11) / 12) * Math.floor((t + 9) / 10) * 16;
      case rc:
        return Math.floor((s29 + 11) / 12) * Math.floor((t + 11) / 12) * 16;
      case ac:
      case oc:
      case lc:
        return Math.ceil(s29 / 4) * Math.ceil(t / 4) * 16;
      case cc:
      case hc:
        return Math.ceil(s29 / 4) * Math.ceil(t / 4) * 8;
      case aa:
      case uc:
        return Math.ceil(s29 / 4) * Math.ceil(t / 4) * 16;
    }
    throw new Error(`Unable to determine texture byte length for ${e} format.`);
  }
  function S0(s29) {
    switch (s29) {
      case on:
      case ku:
        return { byteLength: 1, components: 1 };
      case Xs:
      case Vu:
      case Pn:
        return { byteLength: 2, components: 1 };
      case Pl:
      case Ll:
        return { byteLength: 2, components: 4 };
      case gn:
      case Il:
      case Ye:
        return { byteLength: 4, components: 1 };
      case Gu:
      case Hu:
        return { byteLength: 4, components: 3 };
    }
    throw new Error(`THREE.TextureUtils: Unknown texture type ${s29}.`);
  }
  function pm() {
    let s29 = null, t = false, e = null, n = null;
    function i(r, a) {
      n = s29.requestAnimationFrame(i), e(r, a);
    }
    return { start: function() {
      t !== true && e !== null && s29 !== null && (n = s29.requestAnimationFrame(i), t = true);
    }, stop: function() {
      s29 !== null && s29.cancelAnimationFrame(n), t = false;
    }, setAnimationLoop: function(r) {
      e = r;
    }, setContext: function(r) {
      s29 = r;
    } };
  }
  function b0(s29) {
    let t = /* @__PURE__ */ new WeakMap();
    function e(l, c) {
      let h = l.array, d = l.usage, u = h.byteLength, f = s29.createBuffer();
      s29.bindBuffer(c, f), s29.bufferData(c, h, d), l.onUploadCallback();
      let p;
      if (h instanceof Float32Array) p = s29.FLOAT;
      else if (typeof Float16Array < "u" && h instanceof Float16Array) p = s29.HALF_FLOAT;
      else if (h instanceof Uint16Array) p = s29.UNSIGNED_SHORT;
      else if (h instanceof Int16Array) p = s29.SHORT;
      else if (h instanceof Uint32Array) p = s29.UNSIGNED_INT;
      else if (h instanceof Int32Array) p = s29.INT;
      else if (h instanceof Int8Array) p = s29.BYTE;
      else if (h instanceof Uint8Array) p = s29.UNSIGNED_BYTE;
      else if (h instanceof Uint8ClampedArray) p = s29.UNSIGNED_BYTE;
      else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: " + h);
      return { buffer: f, type: p, bytesPerElement: h.BYTES_PER_ELEMENT, version: l.version, size: u };
    }
    function n(l, c, h) {
      let d = c.array, u = c.updateRanges;
      if (s29.bindBuffer(h, l), u.length === 0) s29.bufferSubData(h, 0, d);
      else {
        u.sort(i);
        let f = 0;
        for (let p = 1; p < u.length; p++) {
          let x = u[f], m = u[p];
          m.start <= x.start + x.count + 1 ? x.count = Math.max(x.count, m.start + m.count - x.start) : (++f, u[f] = m);
        }
        u.length = f + 1;
        for (let p = 0, x = u.length; p < x; p++) {
          let m = u[p];
          s29.bufferSubData(h, m.start * d.BYTES_PER_ELEMENT, d, m.start, m.count);
        }
        c.clearUpdateRanges();
      }
      c.onUploadCallback();
    }
    function i(l, c) {
      return l.start - c.start;
    }
    function r(l) {
      return l.isInterleavedBufferAttribute && (l = l.data), t.get(l);
    }
    function a(l) {
      l.isInterleavedBufferAttribute && (l = l.data);
      let c = t.get(l);
      c && (s29.deleteBuffer(c.buffer), t.delete(l));
    }
    function o(l, c) {
      if (l.isInterleavedBufferAttribute && (l = l.data), l.isGLBufferAttribute) {
        let d = t.get(l);
        (!d || d.version < l.version) && t.set(l, { buffer: l.buffer, type: l.type, bytesPerElement: l.elementSize, version: l.version });
        return;
      }
      let h = t.get(l);
      if (h === void 0) t.set(l, e(l, c));
      else if (h.version < l.version) {
        if (h.size !== l.array.byteLength) throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");
        n(h.buffer, l, c), h.version = l.version;
      }
    }
    return { get: r, remove: a, update: o };
  }
  function vc(s29, t, e) {
    return new ha(s29, { minFilter: ai, generateMipmaps: t, type: Pn, colorSpace: gr, depthBuffer: e });
  }
  function Ys(s29, t, e) {
    return new Rn({ name: s29, uniforms: t, vertexShader: Kt.cube_vert, fragmentShader: e, side: je, blending: Ki, depthTest: false, depthWrite: false });
  }
  function qp(s29) {
    return Ys(s29 + "EquirectangularToCubemap", { envMap: { value: null } }, `

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`);
  }
  function Yp(s29) {
    return Ys(s29 + "CubemapToCubemap", { envMap: { value: null }, flipEnvMap: { value: -1 } }, `

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`);
  }
  function ry() {
    return Ys("BackgroundBlur", { envMap: { value: null }, falloff: { value: 0 }, level: { value: 0 }, sourceSize: { value: 0 }, radius: { value: 0 } }, `

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`);
  }
  function oy(s29, t, e, n, i, r) {
    let a = new bt(0), o = i === true ? 0 : 1, l, c, h = null, d = 0, u = null, f = /* @__PURE__ */ new WeakMap(), p = null;
    function x(E) {
      let A = E.isScene === true ? E.background : null;
      if (A && A.isTexture) {
        let _ = A.mapping;
        (_ === In || _ === ri || _ === Hs || _ === Ws) && E.backgroundBlurriness > 0 && A.isPMREMTexture === false ? A = m(E) : A = t.get(A);
      }
      return A;
    }
    function m(E) {
      let A = E.background, _ = f.get(E);
      _ === void 0 && (_ = { texture: null, version: 0, blurriness: 0, renderTarget: null, onTextureDispose: function() {
        _.texture.removeEventListener("dispose", _.onTextureDispose), _.texture = null, _.renderTarget.dispose(), _.renderTarget = null;
      } }, f.set(E, _));
      let b = E.backgroundBlurriness;
      if (_.texture !== A || _.version !== A.pmremVersion || _.blurriness !== b) {
        let I = A.image;
        if (!(I && (A.isCubeTexture === true ? I.length === 6 && I.includes(void 0) === false : I.height > 0))) return null;
        p === null && (p = new ad(s29)), _.renderTarget = p.fromTexture(A, b, _.renderTarget), _.texture !== A && (_.texture !== null && _.texture.removeEventListener("dispose", _.onTextureDispose), A.addEventListener("dispose", _.onTextureDispose), _.texture = A), _.version = A.pmremVersion, _.blurriness = b;
      }
      return _.renderTarget.texture;
    }
    function g(E) {
      let A = false, _ = x(E);
      _ === null ? M(a, o) : _ && _.isColor && (M(_, 1), A = true);
      let b = s29.xr.getEnvironmentBlendMode();
      b === "additive" ? e.buffers.color.setClear(0, 0, 0, 1, r) : b === "alpha-blend" && e.buffers.color.setClear(0, 0, 0, 0, r), (s29.autoClear || A) && (e.buffers.depth.setTest(true), e.buffers.depth.setMask(true), e.buffers.color.setMask(true), s29.clear(s29.autoClearColor, s29.autoClearDepth, s29.autoClearStencil));
    }
    function v(E, A) {
      let _ = x(A);
      _ && _.isCubeTexture ? (c === void 0 && (c = new Ie(new Xi(1, 1, 1), new Rn({ name: "BackgroundCubeMaterial", uniforms: ts(Xn.backgroundCube.uniforms), vertexShader: Xn.backgroundCube.vertexShader, fragmentShader: Xn.backgroundCube.fragmentShader, side: je, depthTest: false, depthWrite: false, fog: false, allowOverride: false })), c.geometry.deleteAttribute("normal"), c.geometry.deleteAttribute("uv"), c.onBeforeRender = function(b, I, w) {
        this.matrixWorld.copyPosition(w.matrixWorld);
      }, Object.defineProperty(c.material, "envMap", { get: function() {
        return this.uniforms.envMap.value;
      } }), n.update(c)), c.material.uniforms.envMap.value = _, c.material.uniforms.backgroundBlurriness.value = A.backgroundBlurriness, c.material.uniforms.backgroundIntensity.value = A.backgroundIntensity, c.material.uniforms.backgroundRotation.value.setFromMatrix4(ay.makeRotationFromEuler(A.backgroundRotation)).transpose(), _.isRenderTargetTexture === false && c.material.uniforms.backgroundRotation.value.premultiply(mm), c.material.toneMapped = ne.getTransfer(_.colorSpace) !== he, (h !== _ || d !== _.version || u !== s29.toneMapping) && (c.material.needsUpdate = true, h = _, d = _.version, u = s29.toneMapping), c.layers.enableAll(), E.unshift(c, c.geometry, c.material, 0, 0, null)) : _ && _.isTexture && (l === void 0 && (l = new Ie(new Ns(2, 2), new Rn({ name: "BackgroundMaterial", uniforms: ts(Xn.background.uniforms), vertexShader: Xn.background.vertexShader, fragmentShader: Xn.background.fragmentShader, side: Mi, depthTest: false, depthWrite: false, fog: false, allowOverride: false })), l.geometry.deleteAttribute("normal"), Object.defineProperty(l.material, "map", { get: function() {
        return this.uniforms.t2D.value;
      } }), n.update(l)), l.material.uniforms.t2D.value = _, l.material.uniforms.backgroundIntensity.value = A.backgroundIntensity, l.material.toneMapped = ne.getTransfer(_.colorSpace) !== he, _.matrixAutoUpdate === true && _.updateMatrix(), l.material.uniforms.uvTransform.value.copy(_.matrix), (h !== _ || d !== _.version || u !== s29.toneMapping) && (l.material.needsUpdate = true, h = _, d = _.version, u = s29.toneMapping), l.layers.enableAll(), E.unshift(l, l.geometry, l.material, 0, 0, null));
    }
    function M(E, A) {
      E.getRGB(gc, ed(s29)), e.buffers.color.setClear(gc.r, gc.g, gc.b, A, r);
    }
    function y() {
      c !== void 0 && (c.geometry.dispose(), c.material.dispose(), c = void 0), l !== void 0 && (l.geometry.dispose(), l.material.dispose(), l = void 0), f = /* @__PURE__ */ new WeakMap(), p !== null && (p.dispose(), p = null);
    }
    return { getClearColor: function() {
      return a;
    }, setClearColor: function(E, A = 1) {
      a.set(E), o = A, M(a, o);
    }, getClearAlpha: function() {
      return o;
    }, setClearAlpha: function(E) {
      o = E, M(a, o);
    }, render: g, addToRenderList: v, dispose: y };
  }
  function ly(s29, t) {
    let e = s29.getParameter(s29.MAX_VERTEX_ATTRIBS), n = {}, i = u(null), r = i, a = false;
    function o(L, F, U, O, G) {
      let q = false, V = d(L, O, U, F);
      r !== V && (r = V, c(r.object)), q = f(L, O, U, G), q && p(L, O, U, G), G !== null && t.update(G, s29.ELEMENT_ARRAY_BUFFER), (q || a) && (a = false, y(L, F, U, O), G !== null && s29.bindBuffer(s29.ELEMENT_ARRAY_BUFFER, t.get(G).buffer));
    }
    function l() {
      return s29.createVertexArray();
    }
    function c(L) {
      return s29.bindVertexArray(L);
    }
    function h(L) {
      return s29.deleteVertexArray(L);
    }
    function d(L, F, U, O) {
      let G = O.wireframe === true, q = n[F.id];
      q === void 0 && (q = {}, n[F.id] = q);
      let V = L.isInstancedMesh === true ? L.id : 0, Q = q[V];
      Q === void 0 && (Q = {}, q[V] = Q);
      let W = Q[U.id];
      W === void 0 && (W = {}, Q[U.id] = W);
      let j = W[G];
      return j === void 0 && (j = u(l()), W[G] = j), j;
    }
    function u(L) {
      let F = [], U = [], O = [];
      for (let G = 0; G < e; G++) F[G] = 0, U[G] = 0, O[G] = 0;
      return { geometry: null, program: null, wireframe: false, newAttributes: F, enabledAttributes: U, attributeDivisors: O, object: L, attributes: {}, index: null };
    }
    function f(L, F, U, O) {
      let G = r.attributes, q = F.attributes, V = 0, Q = U.getAttributes();
      for (let W in Q) if (Q[W].location >= 0) {
        let ht = G[W], Tt = q[W];
        if (Tt === void 0 && (W === "instanceMatrix" && L.instanceMatrix && (Tt = L.instanceMatrix), W === "instanceColor" && L.instanceColor && (Tt = L.instanceColor)), ht === void 0 || ht.attribute !== Tt || Tt && ht.data !== Tt.data) return true;
        V++;
      }
      return r.attributesNum !== V || r.index !== O;
    }
    function p(L, F, U, O) {
      let G = {}, q = F.attributes, V = 0, Q = U.getAttributes();
      for (let W in Q) if (Q[W].location >= 0) {
        let ht = q[W];
        ht === void 0 && (W === "instanceMatrix" && L.instanceMatrix && (ht = L.instanceMatrix), W === "instanceColor" && L.instanceColor && (ht = L.instanceColor));
        let Tt = {};
        Tt.attribute = ht, ht && ht.data && (Tt.data = ht.data), G[W] = Tt, V++;
      }
      r.attributes = G, r.attributesNum = V, r.index = O;
    }
    function x() {
      let L = r.newAttributes;
      for (let F = 0, U = L.length; F < U; F++) L[F] = 0;
    }
    function m(L) {
      g(L, 0);
    }
    function g(L, F) {
      let U = r.newAttributes, O = r.enabledAttributes, G = r.attributeDivisors;
      U[L] = 1, O[L] === 0 && (s29.enableVertexAttribArray(L), O[L] = 1), G[L] !== F && (s29.vertexAttribDivisor(L, F), G[L] = F);
    }
    function v() {
      let L = r.newAttributes, F = r.enabledAttributes;
      for (let U = 0, O = F.length; U < O; U++) F[U] !== L[U] && (s29.disableVertexAttribArray(U), F[U] = 0);
    }
    function M(L, F, U, O, G, q, V) {
      V === true ? s29.vertexAttribIPointer(L, F, U, G, q) : s29.vertexAttribPointer(L, F, U, O, G, q);
    }
    function y(L, F, U, O) {
      x();
      let G = O.attributes, q = U.getAttributes(), V = F.defaultAttributeValues;
      for (let Q in q) {
        let W = q[Q];
        if (W.location >= 0) {
          let j = G[Q];
          if (j === void 0 && (Q === "instanceMatrix" && L.instanceMatrix && (j = L.instanceMatrix), Q === "instanceColor" && L.instanceColor && (j = L.instanceColor)), j !== void 0) {
            let ht = j.normalized, Tt = j.itemSize, qt = t.get(j);
            if (qt === void 0) continue;
            let Y = qt.buffer, _t = qt.type, wt = qt.bytesPerElement, Ft = _t === s29.INT || _t === s29.UNSIGNED_INT || j.gpuType === Il;
            if (j.isInterleavedBufferAttribute) {
              let xt = j.data, Ot = xt.isInterleavedBuffer === true ? xt.stride : xt.itemSize, xe = j.offset;
              if (xt.isInstancedInterleavedBuffer || xt.isInstancedBufferAttribute) {
                for (let Bt = 0; Bt < W.locationSize; Bt++) g(W.location + Bt, xt.meshPerAttribute);
                L.isInstancedMesh !== true && O._maxInstanceCount === void 0 && (O._maxInstanceCount = xt.meshPerAttribute * xt.count);
              } else for (let Bt = 0; Bt < W.locationSize; Bt++) m(W.location + Bt);
              s29.bindBuffer(s29.ARRAY_BUFFER, Y);
              for (let Bt = 0; Bt < W.locationSize; Bt++) M(W.location + Bt, Tt / W.locationSize, _t, ht, Ot * wt, (xe + Tt / W.locationSize * Bt) * wt, Ft);
            } else {
              if (j.isInstancedBufferAttribute) {
                for (let xt = 0; xt < W.locationSize; xt++) g(W.location + xt, j.meshPerAttribute);
                L.isInstancedMesh !== true && O._maxInstanceCount === void 0 && (O._maxInstanceCount = j.meshPerAttribute * j.count);
              } else for (let xt = 0; xt < W.locationSize; xt++) m(W.location + xt);
              s29.bindBuffer(s29.ARRAY_BUFFER, Y);
              for (let xt = 0; xt < W.locationSize; xt++) M(W.location + xt, Tt / W.locationSize, _t, ht, Tt * wt, Tt / W.locationSize * xt * wt, Ft);
            }
          } else if (V !== void 0) {
            let ht = V[Q];
            if (ht !== void 0) switch (ht.length) {
              case 2:
                s29.vertexAttrib2fv(W.location, ht);
                break;
              case 3:
                s29.vertexAttrib3fv(W.location, ht);
                break;
              case 4:
                s29.vertexAttrib4fv(W.location, ht);
                break;
              default:
                s29.vertexAttrib1fv(W.location, ht);
            }
          }
        }
      }
      v();
    }
    function E() {
      I();
      for (let L in n) {
        let F = n[L];
        for (let U in F) {
          let O = F[U];
          for (let G in O) {
            let q = O[G];
            for (let V in q) h(q[V].object), delete q[V];
            delete O[G];
          }
        }
        delete n[L];
      }
    }
    function A(L) {
      if (n[L.id] === void 0) return;
      let F = n[L.id];
      for (let U in F) {
        let O = F[U];
        for (let G in O) {
          let q = O[G];
          for (let V in q) h(q[V].object), delete q[V];
          delete O[G];
        }
      }
      delete n[L.id];
    }
    function _(L) {
      for (let F in n) {
        let U = n[F];
        for (let O in U) {
          let G = U[O];
          if (G[L.id] === void 0) continue;
          let q = G[L.id];
          for (let V in q) h(q[V].object), delete q[V];
          delete G[L.id];
        }
      }
    }
    function b(L) {
      for (let F in n) {
        let U = n[F], O = L.isInstancedMesh === true ? L.id : 0, G = U[O];
        if (G !== void 0) {
          for (let q in G) {
            let V = G[q];
            for (let Q in V) h(V[Q].object), delete V[Q];
            delete G[q];
          }
          delete U[O], Object.keys(U).length === 0 && delete n[F];
        }
      }
    }
    function I() {
      w(), a = true, r !== i && (r = i, c(r.object));
    }
    function w() {
      i.geometry = null, i.program = null, i.wireframe = false;
    }
    return { setup: o, reset: I, resetDefaultState: w, dispose: E, releaseStatesOfGeometry: A, releaseStatesOfObject: b, releaseStatesOfProgram: _, initAttributes: x, enableAttribute: m, disableUnusedAttributes: v };
  }
  function cy(s29, t, e) {
    let n;
    function i(l) {
      n = l;
    }
    function r(l, c) {
      s29.drawArrays(n, l, c), e.update(c, n, 1);
    }
    function a(l, c, h) {
      h !== 0 && (s29.drawArraysInstanced(n, l, c, h), e.update(c, n, h));
    }
    function o(l, c, h) {
      if (h === 0) return;
      t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n, l, 0, c, 0, h);
      let u = 0;
      for (let f = 0; f < h; f++) u += c[f];
      e.update(u, n, 1);
    }
    this.setMode = i, this.render = r, this.renderInstances = a, this.renderMultiDraw = o;
  }
  function hy(s29, t, e, n) {
    let i;
    function r() {
      if (i !== void 0) return i;
      if (t.has("EXT_texture_filter_anisotropic") === true) {
        let _ = t.get("EXT_texture_filter_anisotropic");
        i = s29.getParameter(_.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
      } else i = 0;
      return i;
    }
    function a(_) {
      return !(_ !== rn && n.convert(_) !== s29.getParameter(s29.IMPLEMENTATION_COLOR_READ_FORMAT));
    }
    function o(_) {
      let b = _ === Pn && (t.has("EXT_color_buffer_half_float") || t.has("EXT_color_buffer_float"));
      return !(_ !== on && _ !== Ye && !b && n.convert(_) !== s29.getParameter(s29.IMPLEMENTATION_COLOR_READ_TYPE));
    }
    function l(_) {
      if (_ === "highp") {
        if (s29.getShaderPrecisionFormat(s29.VERTEX_SHADER, s29.HIGH_FLOAT).precision > 0 && s29.getShaderPrecisionFormat(s29.FRAGMENT_SHADER, s29.HIGH_FLOAT).precision > 0) return "highp";
        _ = "mediump";
      }
      return _ === "mediump" && s29.getShaderPrecisionFormat(s29.VERTEX_SHADER, s29.MEDIUM_FLOAT).precision > 0 && s29.getShaderPrecisionFormat(s29.FRAGMENT_SHADER, s29.MEDIUM_FLOAT).precision > 0 ? "mediump" : "lowp";
    }
    let c = e.precision !== void 0 ? e.precision : "highp", h = l(c);
    h !== c && (gt("WebGLRenderer:", c, "not supported, using", h, "instead."), c = h);
    let d = e.reversedDepthBuffer === true && t.has("EXT_clip_control"), u = e.logarithmicDepthBuffer === true && d === false;
    e.reversedDepthBuffer === true && d === false && gt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."), e.logarithmicDepthBuffer === true && d === true && gt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");
    let f = s29.getParameter(s29.MAX_TEXTURE_IMAGE_UNITS), p = s29.getParameter(s29.MAX_VERTEX_TEXTURE_IMAGE_UNITS), x = s29.getParameter(s29.MAX_TEXTURE_SIZE), m = s29.getParameter(s29.MAX_CUBE_MAP_TEXTURE_SIZE), g = s29.getParameter(s29.MAX_VERTEX_ATTRIBS), v = s29.getParameter(s29.MAX_VERTEX_UNIFORM_VECTORS), M = s29.getParameter(s29.MAX_VARYING_VECTORS), y = s29.getParameter(s29.MAX_FRAGMENT_UNIFORM_VECTORS), E = s29.getParameter(s29.MAX_SAMPLES), A = s29.getParameter(s29.SAMPLES);
    return { isWebGL2: true, getMaxAnisotropy: r, getMaxPrecision: l, textureFormatReadable: a, textureTypeReadable: o, precision: c, logarithmicDepthBuffer: u, reversedDepthBuffer: d, maxTextures: f, maxVertexTextures: p, maxTextureSize: x, maxCubemapSize: m, maxAttributes: g, maxVertexUniforms: v, maxVaryings: M, maxFragmentUniforms: y, maxSamples: E, samples: A };
  }
  function uy(s29) {
    let t = this, e = null, n = 0, i = false, r = false, a = new Tn(), o = new Xt(), l = { value: null, needsUpdate: false };
    this.uniform = l, this.numPlanes = 0, this.numIntersection = 0, this.init = function(d, u) {
      let f = d.length !== 0 || u || n !== 0 || i;
      return i = u, n = d.length, f;
    }, this.beginShadows = function() {
      r = true, h(null);
    }, this.endShadows = function() {
      r = false;
    }, this.setGlobalState = function(d, u) {
      e = h(d, u, 0);
    }, this.setState = function(d, u, f) {
      let p = d.clippingPlanes, x = d.clipIntersection, m = d.clipShadows, g = s29.get(d);
      if (!i || p === null || p.length === 0 || r && !m) r ? h(null) : c();
      else {
        let v = r ? 0 : n, M = v * 4, y = g.clippingState || null;
        l.value = y, y = h(p, u, M, f);
        for (let E = 0; E !== M; ++E) y[E] = e[E];
        g.clippingState = y, this.numIntersection = x ? this.numPlanes : 0, this.numPlanes += v;
      }
    };
    function c() {
      l.value !== e && (l.value = e, l.needsUpdate = n > 0), t.numPlanes = n, t.numIntersection = 0;
    }
    function h(d, u, f, p) {
      let x = d !== null ? d.length : 0, m = null;
      if (x !== 0) {
        if (m = l.value, p !== true || m === null) {
          let g = f + x * 4, v = u.matrixWorldInverse;
          o.getNormalMatrix(v), (m === null || m.length < g) && (m = new Float32Array(g));
          for (let M = 0, y = f; M !== x; ++M, y += 4) a.copy(d[M]).applyMatrix4(v, o), a.normal.toArray(m, y), m[y + 3] = a.constant;
        }
        l.value = m, l.needsUpdate = true;
      }
      return t.numPlanes = x, t.numIntersection = 0, m;
    }
  }
  function _y() {
    return Ys("PMREMGGXConvolution", { envMap: { value: null }, roughness: { value: 0 }, lodBias: { value: 0 } }, `

		#define GGX_SAMPLES ${gm}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`);
  }
  function xy() {
    return Ys("PMREMGGXIntegration", { envMap: { value: null }, roughness: { value: 0 }, sourceLod: { value: 0 }, sourceSize: { value: _m } }, `

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`);
  }
  function vy() {
    return Ys("PMREMSphericalGaussianBlur", { envMap: { value: null }, sigma: { value: 0 } }, `

		#define SAMPLES ${fy}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`);
  }
  function yy(s29) {
    let t = /* @__PURE__ */ new WeakMap(), e = /* @__PURE__ */ new WeakMap(), n = null;
    function i(u, f = false) {
      return u == null ? null : f ? a(u) : r(u);
    }
    function r(u) {
      if (u && u.isTexture) {
        let f = u.mapping;
        if (f === Hs || f === Ws) if (t.has(u)) {
          let p = t.get(u).texture;
          return o(p, u.mapping);
        } else {
          let p = u.image;
          if (p && p.height > 0) {
            let x = new ha(p.height);
            return x.fromEquirectangularTexture(s29, u), t.set(u, x), u.addEventListener("dispose", c), o(x.texture, u.mapping);
          } else return null;
        }
      }
      return u;
    }
    function a(u) {
      if (u && u.isTexture && u.isPMREMTexture !== true) {
        let f = u.mapping, p = f === Hs || f === Ws, x = f === In || f === ri;
        if (p || x) {
          let m = e.get(u), g = m !== void 0 ? m.texture.pmremVersion : 0;
          if (u.isRenderTargetTexture && u.pmremVersion !== g) return n === null && (n = new yc(s29)), m = p ? n.fromEquirectangular(u, m) : n.fromCubemap(u, m), m.texture.pmremVersion = u.pmremVersion, e.set(u, m), m.texture;
          if (m !== void 0) return m.texture;
          {
            let v = u.image;
            return p && v && v.height > 0 || x && v && l(v) ? (n === null && (n = new yc(s29)), m = p ? n.fromEquirectangular(u) : n.fromCubemap(u), m.texture.pmremVersion = u.pmremVersion, e.set(u, m), u.addEventListener("dispose", h), m.texture) : null;
          }
        }
      }
      return u;
    }
    function o(u, f) {
      return f === Hs ? u.mapping = In : f === Ws && (u.mapping = ri), u;
    }
    function l(u) {
      let f = 0, p = 6;
      for (let x = 0; x < p; x++) u[x] !== void 0 && f++;
      return f === p;
    }
    function c(u) {
      let f = u.target;
      f.removeEventListener("dispose", c);
      let p = t.get(f);
      p !== void 0 && (t.delete(f), p.dispose());
    }
    function h(u) {
      let f = u.target;
      f.removeEventListener("dispose", h);
      let p = e.get(f);
      p !== void 0 && (e.delete(f), p.dispose());
    }
    function d() {
      t = /* @__PURE__ */ new WeakMap(), e = /* @__PURE__ */ new WeakMap(), n !== null && (n.dispose(), n = null);
    }
    return { get: i, dispose: d };
  }
  function My(s29) {
    let t = {};
    function e(n) {
      if (t[n] !== void 0) return t[n];
      let i = s29.getExtension(n);
      return t[n] = i, i;
    }
    return { has: function(n) {
      return e(n) !== null;
    }, init: function() {
      e("EXT_color_buffer_float"), e("WEBGL_clip_cull_distance"), e("OES_texture_float_linear"), e("EXT_color_buffer_half_float"), e("WEBGL_multisampled_render_to_texture"), e("WEBGL_render_shared_exponent");
    }, get: function(n) {
      let i = e(n);
      return i === null && qe("WebGLRenderer: " + n + " extension not supported."), i;
    } };
  }
  function Sy(s29, t, e, n) {
    let i = {}, r = /* @__PURE__ */ new WeakMap(), a = new FinalizationRegistry((p) => delete i[p]);
    function o(p) {
      l(p.target);
    }
    function l(p) {
      p.index !== null && t.remove(p.index);
      for (let m in p.attributes) t.remove(p.attributes[m]);
      p.removeEventListener("dispose", o), delete i[p.id], a.unregister(p);
      let x = r.get(p);
      x && (t.remove(x), r.delete(p)), n.releaseStatesOfGeometry(p), p.isInstancedBufferGeometry === true && delete p._maxInstanceCount, e.memory.geometries--;
    }
    function c(p, x) {
      return i[x.id] !== void 0 || (x.addEventListener("dispose", o), i[x.id] = new WeakRef(x), a.register(x, x.id, x), e.memory.geometries++), x;
    }
    function h(p) {
      let x = p.attributes;
      for (let m in x) t.update(x[m], s29.ARRAY_BUFFER);
    }
    function d(p) {
      let x = p.index, m = p.attributes.position, g = 0;
      if (m === void 0) return;
      let v = x !== null ? x.count : m.count - 1, M = m.count >= 65535 ? Mr : yr, y = new M(Math.ceil(v / 3) * 6, 1), E = y.array;
      if (x !== null) {
        let _ = x.array;
        g = x.version;
        for (let b = 0, I = 0; b < v; b += 3) {
          let w = _[b + 0], L = _[b + 1], F = _[b + 2];
          E[I++] = w, E[I++] = L, E[I++] = L, E[I++] = F, E[I++] = F, E[I++] = w;
        }
      } else {
        g = m.version;
        for (let _ = 0, b = 0; _ < v; _ += 3) {
          let I = _ + 0, w = _ + 1, L = _ + 2;
          E[b++] = I, E[b++] = w, E[b++] = w, E[b++] = L, E[b++] = L, E[b++] = I;
        }
      }
      y.version = g;
      let A = r.get(p);
      A && t.remove(A), r.set(p, y);
    }
    function u(p) {
      let x = r.get(p);
      if (x) {
        let m = p.index;
        m !== null && x.version < m.version && d(p);
      } else d(p);
      return r.get(p);
    }
    function f() {
      for (let p in i) {
        let x = i[p].deref();
        x !== void 0 && l(x);
      }
    }
    return { get: c, update: h, getWireframeAttribute: u, dispose: f };
  }
  function by(s29, t, e) {
    let n;
    function i(d) {
      n = d;
    }
    let r, a;
    function o(d) {
      r = d.type, a = d.bytesPerElement;
    }
    function l(d, u) {
      s29.drawElements(n, u, r, d * a), e.update(u, n, 1);
    }
    function c(d, u, f) {
      f !== 0 && (s29.drawElementsInstanced(n, u, r, d * a, f), e.update(u, n, f));
    }
    function h(d, u, f) {
      if (f === 0) return;
      t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n, u, 0, r, d, 0, f);
      let x = 0;
      for (let m = 0; m < f; m++) x += u[m];
      e.update(x, n, 1);
    }
    this.setMode = i, this.setIndex = o, this.render = l, this.renderInstances = c, this.renderMultiDraw = h;
  }
  function Ty(s29) {
    let t = { geometries: 0, textures: 0 }, e = { frame: 0, calls: 0, triangles: 0, points: 0, lines: 0 };
    function n(r, a, o) {
      switch (e.calls++, a) {
        case s29.TRIANGLES:
          e.triangles += o * (r / 3);
          break;
        case s29.LINES:
          e.lines += o * (r / 2);
          break;
        case s29.LINE_STRIP:
          e.lines += o * (r - 1);
          break;
        case s29.LINE_LOOP:
          e.lines += o * r;
          break;
        case s29.POINTS:
          e.points += o * r;
          break;
        default:
          Lt("WebGLInfo: Unknown draw mode:", a);
          break;
      }
    }
    function i() {
      e.calls = 0, e.triangles = 0, e.points = 0, e.lines = 0;
    }
    return { memory: t, render: e, programs: null, autoReset: true, reset: i, update: n };
  }
  function Ay(s29, t, e) {
    let n = /* @__PURE__ */ new WeakMap(), i = new le();
    function r(a, o, l) {
      let c = a.morphTargetInfluences, h = o.morphAttributes.position || o.morphAttributes.normal || o.morphAttributes.color, d = h !== void 0 ? h.length : 0, u = n.get(o);
      if (u === void 0 || u.count !== d) {
        let I = function() {
          _.dispose(), n.delete(o), o.removeEventListener("dispose", I);
        };
        u !== void 0 && u.texture.dispose();
        let f = o.morphAttributes.position !== void 0, p = o.morphAttributes.normal !== void 0, x = o.morphAttributes.color !== void 0, m = o.morphAttributes.position || [], g = o.morphAttributes.normal || [], v = o.morphAttributes.color || [], M = 0;
        f === true && (M = 1), p === true && (M = 2), x === true && (M = 3);
        let y = o.attributes.position.count * M, E = 1;
        y > t.maxTextureSize && (E = Math.ceil(y / t.maxTextureSize), y = t.maxTextureSize);
        let A = new Float32Array(y * E * 4 * d), _ = new Es(A, y, E, d);
        _.type = Ye, _.needsUpdate = true;
        let b = M * 4;
        for (let w = 0; w < d; w++) {
          let L = m[w], F = g[w], U = v[w], O = y * E * 4 * w;
          for (let G = 0; G < L.count; G++) {
            let q = G * b;
            f === true && (i.fromBufferAttribute(L, G), A[O + q + 0] = i.x, A[O + q + 1] = i.y, A[O + q + 2] = i.z, A[O + q + 3] = 0), p === true && (i.fromBufferAttribute(F, G), A[O + q + 4] = i.x, A[O + q + 5] = i.y, A[O + q + 6] = i.z, A[O + q + 7] = 0), x === true && (i.fromBufferAttribute(U, G), A[O + q + 8] = i.x, A[O + q + 9] = i.y, A[O + q + 10] = i.z, A[O + q + 11] = U.itemSize === 4 ? i.w : 1);
          }
        }
        u = { count: d, texture: _, size: new tt(y, E) }, n.set(o, u), o.addEventListener("dispose", I);
      }
      if (a.isInstancedMesh === true && a.morphTexture !== null) l.getUniforms().setValue(s29, "morphTexture", a.morphTexture, e);
      else {
        let f = 0;
        for (let x = 0; x < c.length; x++) f += c[x];
        let p = o.morphTargetsRelative ? 1 : 1 - f;
        l.getUniforms().setValue(s29, "morphTargetBaseInfluence", p), l.getUniforms().setValue(s29, "morphTargetInfluences", c);
      }
      l.getUniforms().setValue(s29, "morphTargetsTexture", u.texture, e), l.getUniforms().setValue(s29, "morphTargetsTextureSize", u.size);
    }
    return { update: r };
  }
  function Ey(s29, t, e, n, i) {
    let r = /* @__PURE__ */ new WeakMap();
    function a(c) {
      let h = i.render.frame, d = c.geometry, u = t.get(c, d);
      if (r.get(u) !== h && (t.update(u), r.set(u, h)), c.isInstancedMesh && (c.hasEventListener("dispose", l) === false && c.addEventListener("dispose", l), r.get(c) !== h && (e.update(c.instanceMatrix, s29.ARRAY_BUFFER), c.instanceColor !== null && e.update(c.instanceColor, s29.ARRAY_BUFFER), r.set(c, h))), c.isSkinnedMesh) {
        let f = c.skeleton;
        r.get(f) !== h && (f.update(), r.set(f, h));
      }
      return u;
    }
    function o() {
      r = /* @__PURE__ */ new WeakMap();
    }
    function l(c) {
      let h = c.target;
      h.removeEventListener("dispose", l), n.releaseStatesOfObject(h), e.remove(h.instanceMatrix), h.instanceColor !== null && e.remove(h.instanceColor);
    }
    return { update: a, dispose: o };
  }
  function Ry(s29, t, e, n, i, r) {
    let a = new Qe(t, e, { type: s29, depthBuffer: i, stencilBuffer: r, samples: n ? 4 : 0, storeMultisampledDepthBuffer: false, storeMultisampledStencilBuffer: false, resolveDepthBuffer: false, resolveStencilBuffer: false }), o = null, l = null, c = null, h = new Zt();
    h.setAttribute("position", new At([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)), h.setAttribute("uv", new At([0, 2, 0, 0, 2, 0], 2));
    let d = new kr({ uniforms: { tDiffuse: { value: null } }, vertexShader: `
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`, fragmentShader: `
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`, depthTest: false, depthWrite: false }), u = new Ie(h, d), f = new zs(-1, 1, 1, -1, 0, 1), p = null, x = null, m = false, g, v = null, M = [], y = false, E = performance.now();
    this.setSize = function(A, _) {
      a.setSize(A, _), o !== null && o.setSize(A, _), l !== null && l.setSize(A, _);
      for (let b = 0; b < M.length; b++) {
        let I = M[b];
        I.setSize && I.setSize(A, _);
      }
    }, this.setEffects = function(A) {
      M = A, y = M.length > 0 && M[0].isRenderPass === true;
      let _ = a.width, b = a.height;
      M.length > 0 && o === null && (o = new Qe(_, b, { type: Pn, depthBuffer: false, stencilBuffer: false }), l = new Qe(_, b, { type: Pn, depthBuffer: false, stencilBuffer: false }));
      let I = i === true && M.some((w) => w.needsDepthTexture === true);
      I !== (a.depthTexture !== null) && (I === true && c === null && (c = new ni(_, b), r === true && (c.format = Hn, c.type = ji)), a.dispose(), a.depthTexture = I ? c : null, a.resolveDepthBuffer = I, a.storeMultisampledDepthBuffer = I);
      for (let w = 0; w < M.length; w++) {
        let L = M[w];
        L.setSize && L.setSize(_, b), I && L.needsDepthTexture === true && L.setDepthTexture && L.setDepthTexture(c);
      }
    }, this.begin = function(A, _) {
      if (m || A.toneMapping === Gn && M.length === 0) return false;
      if (v = _, _ !== null) {
        let b = _.width, I = _.height;
        (a.width !== b || a.height !== I) && this.setSize(b, I);
      }
      return y === false && A.setRenderTarget(a), g = A.toneMapping, A.toneMapping = Gn, true;
    }, this.hasRenderPass = function() {
      return y;
    }, this.end = function(A) {
      A.toneMapping = g, m = true;
      let _ = performance.now(), b = (_ - E) / 1e3;
      E = _;
      let I = a, w = o;
      for (let L = 0; L < M.length; L++) {
        let F = M[L];
        F.enabled !== false && (F.render(A, w, I, b), F.needsSwap !== false && (I = w, w = w === o ? l : o));
      }
      if (p !== A.outputColorSpace || x !== A.toneMapping) {
        p = A.outputColorSpace, x = A.toneMapping, d.defines = {}, ne.getTransfer(p) === he && (d.defines.SRGB_TRANSFER = "");
        let L = wy[x];
        L && (d.defines[L] = ""), d.needsUpdate = true;
      }
      d.uniforms.tDiffuse.value = I.texture, A.setRenderTarget(v), A.render(u, f), v = null, m = false;
    }, this.isCompositing = function() {
      return m;
    }, this.dispose = function() {
      a.dispose(), o !== null && o.dispose(), l !== null && l.dispose(), c !== null && c.dispose(), h.dispose(), d.dispose();
    };
  }
  function Zs(s29, t, e) {
    let n = s29[0];
    if (n <= 0 || n > 0) return s29;
    let i = t * e, r = $p[i];
    if (r === void 0 && (r = new Float32Array(i), $p[i] = r), t !== 0) {
      n.toArray(r, 0);
      for (let a = 1, o = 0; a !== t; ++a) o += e, s29[a].toArray(r, o);
    }
    return r;
  }
  function Ne(s29, t) {
    if (s29.length !== t.length) return false;
    for (let e = 0, n = s29.length; e < n; e++) if (s29[e] !== t[e]) return false;
    return true;
  }
  function Ue(s29, t) {
    for (let e = 0, n = t.length; e < n; e++) s29[e] = t[e];
  }
  function Mc(s29, t) {
    let e = Kp[t];
    e === void 0 && (e = new Int32Array(t), Kp[t] = e);
    for (let n = 0; n !== t; ++n) e[n] = s29.allocateTextureUnit();
    return e;
  }
  function Cy(s29, t) {
    let e = this.cache;
    e[0] !== t && (s29.uniform1f(this.addr, t), e[0] = t);
  }
  function Iy(s29, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y) && (s29.uniform2f(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
    else {
      if (Ne(e, t)) return;
      s29.uniform2fv(this.addr, t), Ue(e, t);
    }
  }
  function Py(s29, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (s29.uniform3f(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
    else if (t.r !== void 0) (e[0] !== t.r || e[1] !== t.g || e[2] !== t.b) && (s29.uniform3f(this.addr, t.r, t.g, t.b), e[0] = t.r, e[1] = t.g, e[2] = t.b);
    else {
      if (Ne(e, t)) return;
      s29.uniform3fv(this.addr, t), Ue(e, t);
    }
  }
  function Ly(s29, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (s29.uniform4f(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
    else {
      if (Ne(e, t)) return;
      s29.uniform4fv(this.addr, t), Ue(e, t);
    }
  }
  function Dy(s29, t) {
    let e = this.cache, n = t.elements;
    if (n === void 0) {
      if (Ne(e, t)) return;
      s29.uniformMatrix2fv(this.addr, false, t), Ue(e, t);
    } else {
      if (Ne(e, n)) return;
      tm.set(n), s29.uniformMatrix2fv(this.addr, false, tm), Ue(e, n);
    }
  }
  function Ny(s29, t) {
    let e = this.cache, n = t.elements;
    if (n === void 0) {
      if (Ne(e, t)) return;
      s29.uniformMatrix3fv(this.addr, false, t), Ue(e, t);
    } else {
      if (Ne(e, n)) return;
      jp.set(n), s29.uniformMatrix3fv(this.addr, false, jp), Ue(e, n);
    }
  }
  function Uy(s29, t) {
    let e = this.cache, n = t.elements;
    if (n === void 0) {
      if (Ne(e, t)) return;
      s29.uniformMatrix4fv(this.addr, false, t), Ue(e, t);
    } else {
      if (Ne(e, n)) return;
      Qp.set(n), s29.uniformMatrix4fv(this.addr, false, Qp), Ue(e, n);
    }
  }
  function Fy(s29, t) {
    let e = this.cache;
    t = Number(t), e[0] !== t && (s29.uniform1i(this.addr, t), e[0] = t);
  }
  function Oy(s29, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y) && (s29.uniform2i(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
    else {
      if (Ne(e, t)) return;
      s29.uniform2iv(this.addr, t), Ue(e, t);
    }
  }
  function By(s29, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (s29.uniform3i(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
    else {
      if (Ne(e, t)) return;
      s29.uniform3iv(this.addr, t), Ue(e, t);
    }
  }
  function zy(s29, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (s29.uniform4i(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
    else {
      if (Ne(e, t)) return;
      s29.uniform4iv(this.addr, t), Ue(e, t);
    }
  }
  function ky(s29, t) {
    let e = this.cache;
    e[0] !== t && (s29.uniform1ui(this.addr, t), e[0] = t);
  }
  function Vy(s29, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y) && (s29.uniform2ui(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
    else {
      if (Ne(e, t)) return;
      s29.uniform2uiv(this.addr, t), Ue(e, t);
    }
  }
  function Gy(s29, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (s29.uniform3ui(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
    else {
      if (Ne(e, t)) return;
      s29.uniform3uiv(this.addr, t), Ue(e, t);
    }
  }
  function Hy(s29, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (s29.uniform4ui(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
    else {
      if (Ne(e, t)) return;
      s29.uniform4uiv(this.addr, t), Ue(e, t);
    }
  }
  function Sc(s29) {
    return s29.version === 0 && (s29.compareFunction = Ju, s29.needsUpdate = true), s29;
  }
  function Wy(s29, t, e) {
    let n = this.cache, i = e.allocateTextureUnit();
    n[0] !== i && (s29.uniform1i(this.addr, i), n[0] = i);
    let r;
    this.type === s29.SAMPLER_2D_SHADOW ? r = Sc(vm) : r = xm, e.setTexture2D(t || r, i);
  }
  function Xy(s29, t, e) {
    let n = this.cache, i = e.allocateTextureUnit();
    n[0] !== i && (s29.uniform1i(this.addr, i), n[0] = i), e.setTexture3D(t || Sm, i);
  }
  function qy(s29, t, e) {
    let n = this.cache, i = e.allocateTextureUnit();
    n[0] !== i && (s29.uniform1i(this.addr, i), n[0] = i);
    let r;
    this.type === s29.SAMPLER_CUBE_SHADOW ? r = Sc(ym) : r = bm, e.setTextureCube(t || r, i);
  }
  function Yy(s29, t, e) {
    let n = this.cache, i = e.allocateTextureUnit();
    n[0] !== i && (s29.uniform1i(this.addr, i), n[0] = i), e.setTexture2DArray(t || Mm, i);
  }
  function Zy(s29) {
    switch (s29) {
      case 5126:
        return Cy;
      case 35664:
        return Iy;
      case 35665:
        return Py;
      case 35666:
        return Ly;
      case 35674:
        return Dy;
      case 35675:
        return Ny;
      case 35676:
        return Uy;
      case 5124:
      case 35670:
        return Fy;
      case 35667:
      case 35671:
        return Oy;
      case 35668:
      case 35672:
        return By;
      case 35669:
      case 35673:
        return zy;
      case 5125:
        return ky;
      case 36294:
        return Vy;
      case 36295:
        return Gy;
      case 36296:
        return Hy;
      case 35678:
      case 36198:
      case 36298:
      case 36306:
      case 35682:
        return Wy;
      case 35679:
      case 36299:
      case 36307:
        return Xy;
      case 35680:
      case 36300:
      case 36308:
      case 36293:
        return qy;
      case 36289:
      case 36303:
      case 36311:
      case 36292:
        return Yy;
    }
  }
  function Jy(s29, t) {
    s29.uniform1fv(this.addr, t);
  }
  function $y(s29, t) {
    let e = Zs(t, this.size, 2);
    s29.uniform2fv(this.addr, e);
  }
  function Ky(s29, t) {
    let e = Zs(t, this.size, 3);
    s29.uniform3fv(this.addr, e);
  }
  function Qy(s29, t) {
    let e = Zs(t, this.size, 4);
    s29.uniform4fv(this.addr, e);
  }
  function jy(s29, t) {
    let e = Zs(t, this.size, 4);
    s29.uniformMatrix2fv(this.addr, false, e);
  }
  function tM(s29, t) {
    let e = Zs(t, this.size, 9);
    s29.uniformMatrix3fv(this.addr, false, e);
  }
  function eM(s29, t) {
    let e = Zs(t, this.size, 16);
    s29.uniformMatrix4fv(this.addr, false, e);
  }
  function nM(s29, t) {
    s29.uniform1iv(this.addr, t);
  }
  function iM(s29, t) {
    s29.uniform2iv(this.addr, t);
  }
  function sM(s29, t) {
    s29.uniform3iv(this.addr, t);
  }
  function rM(s29, t) {
    s29.uniform4iv(this.addr, t);
  }
  function aM(s29, t) {
    s29.uniform1uiv(this.addr, t);
  }
  function oM(s29, t) {
    s29.uniform2uiv(this.addr, t);
  }
  function lM(s29, t) {
    s29.uniform3uiv(this.addr, t);
  }
  function cM(s29, t) {
    s29.uniform4uiv(this.addr, t);
  }
  function hM(s29, t, e) {
    let n = this.cache, i = t.length, r = Mc(e, i);
    Ne(n, r) || (s29.uniform1iv(this.addr, r), Ue(n, r));
    let a;
    this.type === s29.SAMPLER_2D_SHADOW ? a = Sc(vm) : a = xm;
    for (let o = 0; o !== i; ++o) e.setTexture2D(t[o] || a, r[o]);
  }
  function uM(s29, t, e) {
    let n = this.cache, i = t.length, r = Mc(e, i);
    Ne(n, r) || (s29.uniform1iv(this.addr, r), Ue(n, r));
    for (let a = 0; a !== i; ++a) e.setTexture3D(t[a] || Sm, r[a]);
  }
  function dM(s29, t, e) {
    let n = this.cache, i = t.length, r = Mc(e, i);
    Ne(n, r) || (s29.uniform1iv(this.addr, r), Ue(n, r));
    let a;
    this.type === s29.SAMPLER_CUBE_SHADOW ? a = Sc(ym) : a = bm;
    for (let o = 0; o !== i; ++o) e.setTextureCube(t[o] || a, r[o]);
  }
  function fM(s29, t, e) {
    let n = this.cache, i = t.length, r = Mc(e, i);
    Ne(n, r) || (s29.uniform1iv(this.addr, r), Ue(n, r));
    for (let a = 0; a !== i; ++a) e.setTexture2DArray(t[a] || Mm, r[a]);
  }
  function pM(s29) {
    switch (s29) {
      case 5126:
        return Jy;
      case 35664:
        return $y;
      case 35665:
        return Ky;
      case 35666:
        return Qy;
      case 35674:
        return jy;
      case 35675:
        return tM;
      case 35676:
        return eM;
      case 5124:
      case 35670:
        return nM;
      case 35667:
      case 35671:
        return iM;
      case 35668:
      case 35672:
        return sM;
      case 35669:
      case 35673:
        return rM;
      case 5125:
        return aM;
      case 36294:
        return oM;
      case 36295:
        return lM;
      case 36296:
        return cM;
      case 35678:
      case 36198:
      case 36298:
      case 36306:
      case 35682:
        return hM;
      case 35679:
      case 36299:
      case 36307:
        return uM;
      case 35680:
      case 36300:
      case 36308:
      case 36293:
        return dM;
      case 36289:
      case 36303:
      case 36311:
      case 36292:
        return fM;
    }
  }
  function em(s29, t) {
    s29.seq.push(t), s29.map[t.id] = t;
  }
  function mM(s29, t, e) {
    let n = s29.name, i = n.length;
    for (sd.lastIndex = 0; ; ) {
      let r = sd.exec(n), a = sd.lastIndex, o = r[1], l = r[2] === "]", c = r[3];
      if (l && (o = o | 0), c === void 0 || c === "[" && a + 2 === i) {
        em(e, c === void 0 ? new od(o, s29, t) : new ld(o, s29, t));
        break;
      } else {
        let d = e.map[o];
        d === void 0 && (d = new cd(o), em(e, d)), e = d;
      }
    }
  }
  function nm(s29, t, e) {
    let n = s29.createShader(t);
    return s29.shaderSource(n, e), s29.compileShader(n), n;
  }
  function xM(s29, t) {
    let e = s29.split(`
`), n = [], i = Math.max(t - 6, 0), r = Math.min(t + 6, e.length);
    for (let a = i; a < r; a++) {
      let o = a + 1;
      n.push(`${o === t ? ">" : " "} ${o}: ${e[a]}`);
    }
    return n.join(`
`);
  }
  function vM(s29) {
    ne._getMatrix(im, ne.workingColorSpace, s29);
    let t = `mat3( ${im.elements.map((e) => e.toFixed(4))} )`;
    switch (ne.getTransfer(s29)) {
      case _r:
        return [t, "LinearTransferOETF"];
      case he:
        return [t, "sRGBTransferOETF"];
      default:
        return gt("WebGLProgram: Unsupported color space: ", s29), [t, "LinearTransferOETF"];
    }
  }
  function sm(s29, t, e) {
    let n = s29.getShaderParameter(t, s29.COMPILE_STATUS), r = (s29.getShaderInfoLog(t) || "").trim();
    if (n && r === "") return "";
    let a = /ERROR: 0:(\d+)/.exec(r);
    if (a) {
      let o = parseInt(a[1]);
      return e.toUpperCase() + `

` + r + `

` + xM(s29.getShaderSource(t), o);
    } else return r;
  }
  function yM(s29, t) {
    let e = vM(t);
    return [`vec4 ${s29}( vec4 value ) {`, `	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`, "}"].join(`
`);
  }
  function SM(s29, t) {
    let e = MM[t];
    return e === void 0 ? (gt("WebGLProgram: Unsupported toneMapping:", t), "vec3 " + s29 + "( vec3 color ) { return LinearToneMapping( color ); }") : "vec3 " + s29 + "( vec3 color ) { return " + e + "ToneMapping( color ); }";
  }
  function bM() {
    ne.getLuminanceCoefficients(_c);
    let s29 = _c.x.toFixed(4), t = _c.y.toFixed(4), e = _c.z.toFixed(4);
    return ["float luminance( const in vec3 rgb ) {", `	const vec3 weights = vec3( ${s29}, ${t}, ${e} );`, "	return dot( weights, rgb );", "}"].join(`
`);
  }
  function TM(s29) {
    return [s29.extensionClipCullDistance ? "#extension GL_ANGLE_clip_cull_distance : require" : "", s29.extensionMultiDraw ? "#extension GL_ANGLE_multi_draw : require" : ""].filter(ca).join(`
`);
  }
  function AM(s29) {
    let t = [];
    for (let e in s29) {
      let n = s29[e];
      n !== false && t.push("#define " + e + " " + n);
    }
    return t.join(`
`);
  }
  function EM(s29, t) {
    let e = {}, n = s29.getProgramParameter(t, s29.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < n; i++) {
      let r = s29.getActiveAttrib(t, i), a = r.name, o = 1;
      r.type === s29.FLOAT_MAT2 && (o = 2), r.type === s29.FLOAT_MAT3 && (o = 3), r.type === s29.FLOAT_MAT4 && (o = 4), e[a] = { type: r.type, location: s29.getAttribLocation(t, a), locationSize: o };
    }
    return e;
  }
  function ca(s29) {
    return s29 !== "";
  }
  function rm(s29, t) {
    let e = t.numSpotLightShadows + t.numSpotLightMaps - t.numSpotLightShadowsWithMaps;
    return s29.replace(/NUM_SUN_LIGHTS/g, t.numSunLights).replace(/NUM_DIR_LIGHTS/g, t.numDirLights).replace(/NUM_SPOT_LIGHTS/g, t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g, t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g, e).replace(/NUM_RECT_AREA_LIGHTS/g, t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g, t.numPointLights).replace(/NUM_HEMI_LIGHTS/g, t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g, t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g, t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g, t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g, t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g, t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g, t.numLightProbeGrids);
  }
  function am(s29, t) {
    return s29.replace(/NUM_CLIPPING_PLANES/g, t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g, t.numClippingPlanes - t.numClipIntersection);
  }
  function hd(s29) {
    return s29.replace(wM, RM);
  }
  function RM(s29, t) {
    let e = Kt[t];
    if (e === void 0) throw new Error("THREE.WebGLProgram: Can not resolve #include <" + t + ">");
    return hd(e);
  }
  function om(s29) {
    return s29.replace(CM, IM);
  }
  function IM(s29, t, e, n) {
    let i = "";
    for (let r = parseInt(t); r < parseInt(e); r++) i += n.replace(/\[\s*i\s*\]/g, "[ " + r + " ]").replace(/UNROLLED_LOOP_INDEX/g, r);
    return i;
  }
  function lm(s29) {
    let t = `precision ${s29.precision} float;
	precision ${s29.precision} int;
	precision ${s29.precision} sampler2D;
	precision ${s29.precision} samplerCube;
	precision ${s29.precision} sampler3D;
	precision ${s29.precision} sampler2DArray;
	precision ${s29.precision} sampler2DShadow;
	precision ${s29.precision} samplerCubeShadow;
	precision ${s29.precision} sampler2DArrayShadow;
	precision ${s29.precision} isampler2D;
	precision ${s29.precision} isampler3D;
	precision ${s29.precision} isamplerCube;
	precision ${s29.precision} isampler2DArray;
	precision ${s29.precision} usampler2D;
	precision ${s29.precision} usampler3D;
	precision ${s29.precision} usamplerCube;
	precision ${s29.precision} usampler2DArray;
	`;
    return s29.precision === "highp" ? t += `
#define HIGH_PRECISION` : s29.precision === "mediump" ? t += `
#define MEDIUM_PRECISION` : s29.precision === "lowp" && (t += `
#define LOW_PRECISION`), t;
  }
  function LM(s29) {
    return PM[s29.shadowMapType] || "SHADOWMAP_TYPE_BASIC";
  }
  function NM(s29) {
    return s29.envMap === false ? "ENVMAP_MODE_REFLECTION" : DM[s29.envMapMode] || "ENVMAP_MODE_REFLECTION";
  }
  function FM(s29) {
    return s29.envMap === false ? "ENVMAP_BLENDING_NONE" : UM[s29.combine] || "ENVMAP_BLENDING_NONE";
  }
  function OM(s29, t, e, n) {
    let i = s29.getContext(), r = e.defines, a = e.vertexShader, o = e.fragmentShader, l = LM(e), c = e.envMapPMREM === true ? "ENVMAP_TYPE_PMREM" : "ENVMAP_TYPE_CUBE", h = NM(e), d = FM(e), u = TM(e), f = AM(r), p = i.createProgram(), x, m, g = e.glslVersion ? "#version " + e.glslVersion + `
` : "";
    e.isRawShaderMaterial ? (x = ["#define SHADER_TYPE " + e.shaderType, "#define SHADER_NAME " + e.shaderName, f].filter(ca).join(`
`), x.length > 0 && (x += `
`), m = ["#define SHADER_TYPE " + e.shaderType, "#define SHADER_NAME " + e.shaderName, f].filter(ca).join(`
`), m.length > 0 && (m += `
`)) : (x = [lm(e), "#define SHADER_TYPE " + e.shaderType, "#define SHADER_NAME " + e.shaderName, f, e.extensionClipCullDistance ? "#define USE_CLIP_DISTANCE" : "", e.batching ? "#define USE_BATCHING" : "", e.batchingColor ? "#define USE_BATCHING_COLOR" : "", e.instancing ? "#define USE_INSTANCING" : "", e.instancingColor ? "#define USE_INSTANCING_COLOR" : "", e.instancingMorph ? "#define USE_INSTANCING_MORPH" : "", e.useFog && e.fog ? "#define USE_FOG" : "", e.useFog && e.fogExp2 ? "#define FOG_EXP2" : "", e.map ? "#define USE_MAP" : "", e.envMap ? "#define USE_ENVMAP" : "", e.envMap ? "#define " + h : "", e.lightMap ? "#define USE_LIGHTMAP" : "", e.aoMap ? "#define USE_AOMAP" : "", e.bumpMap ? "#define USE_BUMPMAP" : "", e.normalMap ? "#define USE_NORMALMAP" : "", e.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "", e.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "", e.displacementMap ? "#define USE_DISPLACEMENTMAP" : "", e.emissiveMap ? "#define USE_EMISSIVEMAP" : "", e.anisotropy ? "#define USE_ANISOTROPY" : "", e.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "", e.clearcoatMap ? "#define USE_CLEARCOATMAP" : "", e.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "", e.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "", e.diffuseRoughnessMap ? "#define USE_DIFFUSE_ROUGHNESSMAP" : "", e.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "", e.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "", e.specularMap ? "#define USE_SPECULARMAP" : "", e.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "", e.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "", e.roughnessMap ? "#define USE_ROUGHNESSMAP" : "", e.metalnessMap ? "#define USE_METALNESSMAP" : "", e.alphaMap ? "#define USE_ALPHAMAP" : "", e.alphaHash ? "#define USE_ALPHAHASH" : "", e.transmission ? "#define USE_TRANSMISSION" : "", e.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "", e.thicknessMap ? "#define USE_THICKNESSMAP" : "", e.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "", e.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "", e.mapUv ? "#define MAP_UV " + e.mapUv : "", e.alphaMapUv ? "#define ALPHAMAP_UV " + e.alphaMapUv : "", e.lightMapUv ? "#define LIGHTMAP_UV " + e.lightMapUv : "", e.aoMapUv ? "#define AOMAP_UV " + e.aoMapUv : "", e.emissiveMapUv ? "#define EMISSIVEMAP_UV " + e.emissiveMapUv : "", e.bumpMapUv ? "#define BUMPMAP_UV " + e.bumpMapUv : "", e.normalMapUv ? "#define NORMALMAP_UV " + e.normalMapUv : "", e.displacementMapUv ? "#define DISPLACEMENTMAP_UV " + e.displacementMapUv : "", e.metalnessMapUv ? "#define METALNESSMAP_UV " + e.metalnessMapUv : "", e.roughnessMapUv ? "#define ROUGHNESSMAP_UV " + e.roughnessMapUv : "", e.anisotropyMapUv ? "#define ANISOTROPYMAP_UV " + e.anisotropyMapUv : "", e.clearcoatMapUv ? "#define CLEARCOATMAP_UV " + e.clearcoatMapUv : "", e.clearcoatNormalMapUv ? "#define CLEARCOAT_NORMALMAP_UV " + e.clearcoatNormalMapUv : "", e.clearcoatRoughnessMapUv ? "#define CLEARCOAT_ROUGHNESSMAP_UV " + e.clearcoatRoughnessMapUv : "", e.diffuseRoughnessMapUv ? "#define DIFFUSE_ROUGHNESSMAP_UV " + e.diffuseRoughnessMapUv : "", e.iridescenceMapUv ? "#define IRIDESCENCEMAP_UV " + e.iridescenceMapUv : "", e.iridescenceThicknessMapUv ? "#define IRIDESCENCE_THICKNESSMAP_UV " + e.iridescenceThicknessMapUv : "", e.sheenColorMapUv ? "#define SHEEN_COLORMAP_UV " + e.sheenColorMapUv : "", e.sheenRoughnessMapUv ? "#define SHEEN_ROUGHNESSMAP_UV " + e.sheenRoughnessMapUv : "", e.specularMapUv ? "#define SPECULARMAP_UV " + e.specularMapUv : "", e.specularColorMapUv ? "#define SPECULAR_COLORMAP_UV " + e.specularColorMapUv : "", e.specularIntensityMapUv ? "#define SPECULAR_INTENSITYMAP_UV " + e.specularIntensityMapUv : "", e.transmissionMapUv ? "#define TRANSMISSIONMAP_UV " + e.transmissionMapUv : "", e.thicknessMapUv ? "#define THICKNESSMAP_UV " + e.thicknessMapUv : "", e.vertexTangents && e.flatShading === false ? "#define USE_TANGENT" : "", e.vertexNormals ? "#define HAS_NORMAL" : "", e.vertexColors ? "#define USE_COLOR" : "", e.vertexAlphas ? "#define USE_COLOR_ALPHA" : "", e.vertexUv1s ? "#define USE_UV1" : "", e.vertexUv2s ? "#define USE_UV2" : "", e.vertexUv3s ? "#define USE_UV3" : "", e.pointsUvs ? "#define USE_POINTS_UV" : "", e.flatShading ? "#define FLAT_SHADED" : "", e.skinning ? "#define USE_SKINNING" : "", e.morphTargets ? "#define USE_MORPHTARGETS" : "", e.morphNormals && e.flatShading === false ? "#define USE_MORPHNORMALS" : "", e.morphColors ? "#define USE_MORPHCOLORS" : "", e.morphTargetsCount > 0 ? "#define MORPHTARGETS_TEXTURE_STRIDE " + e.morphTextureStride : "", e.morphTargetsCount > 0 ? "#define MORPHTARGETS_COUNT " + e.morphTargetsCount : "", e.doubleSided ? "#define DOUBLE_SIDED" : "", e.flipSided ? "#define FLIP_SIDED" : "", e.shadowMapEnabled ? "#define USE_SHADOWMAP" : "", e.shadowMapEnabled ? "#define " + l : "", e.sizeAttenuation ? "#define USE_SIZEATTENUATION" : "", e.logarithmicDepthBuffer ? "#define USE_LOGARITHMIC_DEPTH_BUFFER" : "", e.reversedDepthBuffer ? "#define USE_REVERSED_DEPTH_BUFFER" : "", "uniform mat4 modelMatrix;", "uniform mat4 modelViewMatrix;", "uniform mat4 projectionMatrix;", "uniform mat4 viewMatrix;", "uniform mat3 normalMatrix;", "uniform vec3 cameraPosition;", "uniform bool isOrthographic;", "#ifdef USE_INSTANCING", "	attribute mat4 instanceMatrix;", "#endif", "#ifdef USE_INSTANCING_COLOR", "	attribute vec3 instanceColor;", "#endif", "#ifdef USE_INSTANCING_MORPH", "	uniform sampler2D morphTexture;", "#endif", "attribute vec3 position;", "attribute vec3 normal;", "attribute vec2 uv;", "#ifdef USE_UV1", "	attribute vec2 uv1;", "#endif", "#ifdef USE_UV2", "	attribute vec2 uv2;", "#endif", "#ifdef USE_UV3", "	attribute vec2 uv3;", "#endif", "#ifdef USE_TANGENT", "	attribute vec4 tangent;", "#endif", "#if defined( USE_COLOR_ALPHA )", "	attribute vec4 color;", "#elif defined( USE_COLOR )", "	attribute vec3 color;", "#endif", "#ifdef USE_SKINNING", "	attribute vec4 skinIndex;", "	attribute vec4 skinWeight;", "#endif", `
`].filter(ca).join(`
`), m = [lm(e), "#define SHADER_TYPE " + e.shaderType, "#define SHADER_NAME " + e.shaderName, f, e.useFog && e.fog ? "#define USE_FOG" : "", e.useFog && e.fogExp2 ? "#define FOG_EXP2" : "", e.alphaToCoverage ? "#define ALPHA_TO_COVERAGE" : "", e.map ? "#define USE_MAP" : "", e.matcap ? "#define USE_MATCAP" : "", e.envMap ? "#define USE_ENVMAP" : "", e.envMap ? "#define " + c : "", e.envMap ? "#define " + h : "", e.envMap ? "#define " + d : "", e.envMapPMREM ? "#define ENVMAP_MAX_LOD " + e.envMapMaxLod + ".0" : "", e.envMapPMREM ? "#define ENVMAP_SIZE " + e.envMapSize + ".0" : "", e.lightMap ? "#define USE_LIGHTMAP" : "", e.aoMap ? "#define USE_AOMAP" : "", e.bumpMap ? "#define USE_BUMPMAP" : "", e.normalMap ? "#define USE_NORMALMAP" : "", e.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "", e.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "", e.packedNormalMap ? "#define USE_PACKED_NORMALMAP" : "", e.emissiveMap ? "#define USE_EMISSIVEMAP" : "", e.anisotropy ? "#define USE_ANISOTROPY" : "", e.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "", e.clearcoat ? "#define USE_CLEARCOAT" : "", e.clearcoatMap ? "#define USE_CLEARCOATMAP" : "", e.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "", e.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "", e.diffuseRoughness ? "#define USE_DIFFUSE_ROUGHNESS" : "", e.diffuseRoughnessMap ? "#define USE_DIFFUSE_ROUGHNESSMAP" : "", e.dispersion ? "#define USE_DISPERSION" : "", e.retroreflection ? "#define USE_RETROREFLECTION" : "", e.iridescence ? "#define USE_IRIDESCENCE" : "", e.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "", e.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "", e.specularMap ? "#define USE_SPECULARMAP" : "", e.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "", e.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "", e.roughnessMap ? "#define USE_ROUGHNESSMAP" : "", e.metalnessMap ? "#define USE_METALNESSMAP" : "", e.alphaMap ? "#define USE_ALPHAMAP" : "", e.alphaTest ? "#define USE_ALPHATEST" : "", e.alphaHash ? "#define USE_ALPHAHASH" : "", e.sheen ? "#define USE_SHEEN" : "", e.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "", e.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "", e.transmission ? "#define USE_TRANSMISSION" : "", e.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "", e.thicknessMap ? "#define USE_THICKNESSMAP" : "", e.vertexTangents && e.flatShading === false ? "#define USE_TANGENT" : "", e.vertexColors || e.instancingColor ? "#define USE_COLOR" : "", e.vertexAlphas || e.batchingColor ? "#define USE_COLOR_ALPHA" : "", e.vertexUv1s ? "#define USE_UV1" : "", e.vertexUv2s ? "#define USE_UV2" : "", e.vertexUv3s ? "#define USE_UV3" : "", e.pointsUvs ? "#define USE_POINTS_UV" : "", e.gradientMap ? "#define USE_GRADIENTMAP" : "", e.flatShading ? "#define FLAT_SHADED" : "", e.doubleSided ? "#define DOUBLE_SIDED" : "", e.flipSided ? "#define FLIP_SIDED" : "", e.shadowMapEnabled ? "#define USE_SHADOWMAP" : "", e.shadowMapEnabled ? "#define " + l : "", e.premultipliedAlpha ? "#define PREMULTIPLIED_ALPHA" : "", e.decodeVideoTexture ? "#define DECODE_VIDEO_TEXTURE" : "", e.decodeVideoTextureEmissive ? "#define DECODE_VIDEO_TEXTURE_EMISSIVE" : "", e.logarithmicDepthBuffer ? "#define USE_LOGARITHMIC_DEPTH_BUFFER" : "", e.reversedDepthBuffer ? "#define USE_REVERSED_DEPTH_BUFFER" : "", "uniform mat4 viewMatrix;", "uniform vec3 cameraPosition;", "uniform bool isOrthographic;", e.toneMapping !== Gn ? "#define TONE_MAPPING" : "", e.toneMapping !== Gn ? Kt.tonemapping_pars_fragment : "", e.toneMapping !== Gn ? SM("toneMapping", e.toneMapping) : "", e.dithering ? "#define DITHERING" : "", e.opaque ? "#define OPAQUE" : "", Kt.colorspace_pars_fragment, yM("linearToOutputTexel", e.outputColorSpace), bM(), e.useDepthPacking ? "#define DEPTH_PACKING " + e.depthPacking : "", `
`].filter(ca).join(`
`)), a = hd(a), a = rm(a, e), a = am(a, e), o = hd(o), o = rm(o, e), o = am(o, e), a = om(a), o = om(o), e.isRawShaderMaterial !== true && (g = `#version 300 es
`, x = [u, "#define attribute in", "#define varying out", "#define texture2D texture"].join(`
`) + `
` + x, m = ["#define varying in", e.glslVersion === $u ? "" : "layout(location = 0) out highp vec4 pc_fragColor;", e.glslVersion === $u ? "" : "#define gl_FragColor pc_fragColor", "#define gl_FragDepthEXT gl_FragDepth", "#define texture2D texture", "#define textureCube texture", "#define texture2DProj textureProj", "#define texture2DLodEXT textureLod", "#define texture2DProjLodEXT textureProjLod", "#define textureCubeLodEXT textureLod", "#define texture2DGradEXT textureGrad", "#define texture2DProjGradEXT textureProjGrad", "#define textureCubeGradEXT textureGrad"].join(`
`) + `
` + m);
    let v = g + x + a, M = g + m + o, y = nm(i, i.VERTEX_SHADER, v), E = nm(i, i.FRAGMENT_SHADER, M);
    i.attachShader(p, y), i.attachShader(p, E), e.index0AttributeName !== void 0 ? i.bindAttribLocation(p, 0, e.index0AttributeName) : e.hasPositionAttribute === true && i.bindAttribLocation(p, 0, "position"), i.linkProgram(p);
    function A(w) {
      if (s29.debug.checkShaderErrors) {
        let L = i.getProgramInfoLog(p) || "", F = i.getShaderInfoLog(y) || "", U = i.getShaderInfoLog(E) || "", O = L.trim(), G = F.trim(), q = U.trim(), V = true, Q = true;
        if (i.getProgramParameter(p, i.LINK_STATUS) === false) if (V = false, typeof s29.debug.onShaderError == "function") s29.debug.onShaderError(i, p, y, E);
        else {
          let W = sm(i, y, "vertex"), j = sm(i, E, "fragment");
          Lt("WebGLProgram: Shader Error " + i.getError() + " - VALIDATE_STATUS " + i.getProgramParameter(p, i.VALIDATE_STATUS) + `

Material Name: ` + w.name + `
Material Type: ` + w.type + `

Program Info Log: ` + O + `
` + W + `
` + j);
        }
        else O !== "" ? gt("WebGLProgram: Program Info Log:", O) : (G === "" || q === "") && (Q = false);
        Q && (w.diagnostics = { runnable: V, programLog: O, vertexShader: { log: G, prefix: x }, fragmentShader: { log: q, prefix: m } });
      }
      i.deleteShader(y), i.deleteShader(E), _ = new qs(i, p), b = EM(i, p);
    }
    let _;
    this.getUniforms = function() {
      return _ === void 0 && A(this), _;
    };
    let b;
    this.getAttributes = function() {
      return b === void 0 && A(this), b;
    };
    let I = e.rendererExtensionParallelShaderCompile === false;
    return this.isReady = function() {
      return I === false && (I = i.getProgramParameter(p, gM)), I;
    }, this.destroy = function() {
      n.releaseStatesOfProgram(this), i.deleteProgram(p), this.program = void 0;
    }, this.type = e.shaderType, this.name = e.shaderName, this.id = _M++, this.cacheKey = t, this.usedTimes = 1, this.program = p, this.vertexShader = y, this.fragmentShader = E, this;
  }
  function zM(s29) {
    return s29 === Si || s29 === ra || s29 === aa;
  }
  function kM(s29, t, e, n, i, r) {
    let a = new Rs(), o = new ud(), l = /* @__PURE__ */ new Set(), c = [], h = /* @__PURE__ */ new Map(), d = n.logarithmicDepthBuffer, u = { MeshDepthMaterial: "depth", MeshDistanceMaterial: "distance", MeshNormalMaterial: "normal", MeshBasicMaterial: "basic", MeshLambertMaterial: "lambert", MeshPhongMaterial: "phong", MeshToonMaterial: "toon", MeshStandardMaterial: "physical", MeshPhysicalMaterial: "physical", MeshMatcapMaterial: "matcap", LineBasicMaterial: "basic", LineDashedMaterial: "dashed", PointsMaterial: "points", ShadowMaterial: "shadow", SpriteMaterial: "sprite" };
    function f(_) {
      return l.add(_), _ === 0 ? "uv" : `uv${_}`;
    }
    function p(_, b, I, w, L, F) {
      let U = w.fog, O = L.geometry, G = _.isMeshStandardMaterial || _.isMeshLambertMaterial || _.isMeshPhongMaterial ? w.environment : null, q = _.isMeshStandardMaterial || _.isMeshLambertMaterial && !_.envMap || _.isMeshPhongMaterial && !_.envMap, V = t.get(_.envMap || G, q), Q = u[_.type], W = n.precision;
      _.precision !== null && (W = n.getMaxPrecision(_.precision), W !== _.precision && gt("WebGLProgram.getParameters:", _.precision, "not supported, using", W, "instead."));
      let j = O.morphAttributes.position || O.morphAttributes.normal || O.morphAttributes.color, ht = j !== void 0 ? j.length : 0, Tt = 0;
      O.morphAttributes.position !== void 0 && (Tt = 1), O.morphAttributes.normal !== void 0 && (Tt = 2), O.morphAttributes.color !== void 0 && (Tt = 3);
      let qt, Y, _t, wt;
      if (Q) {
        let yt = Xn[Q];
        qt = yt.vertexShader, Y = yt.fragmentShader;
      } else {
        qt = _.vertexShader, Y = _.fragmentShader;
        let yt = o.getVertexShaderStage(_), $t = o.getFragmentShaderStage(_);
        o.update(_, yt, $t), _t = yt.id, wt = $t.id;
      }
      let Ft = s29.getRenderTarget(), xt = s29.state.buffers.depth.getReversed(), Ot = L.isInstancedMesh === true, xe = L.isBatchedMesh === true, Bt = !!_.map, Qt = !!_.matcap, re = !!V, K = re && V.isPMREMTexture === true, lt = !!_.aoMap, rt = !!_.lightMap, Et = !!_.bumpMap && _.wireframe === false, pt = !!_.normalMap, Yt = !!_.displacementMap, Nt = !!_.emissiveMap, jt = !!_.metalnessMap, ie = !!_.roughnessMap, oe = _.anisotropy > 0, N = _.clearcoat > 0, we = _.diffuseRoughness > 0, te = _.dispersion > 0, fe = _.retroreflectivity > 0, at = _.iridescence > 0, Se = _.sheen > 0, zt = _.transmission > 0, Ht = oe && !!_.anisotropyMap, R = N && !!_.clearcoatMap, S = N && !!_.clearcoatNormalMap, B = N && !!_.clearcoatRoughnessMap, et = we && !!_.diffuseRoughnessMap, $ = at && !!_.iridescenceMap, ot = at && !!_.iridescenceThicknessMap, ut = Se && !!_.sheenColorMap, Z = Se && !!_.sheenRoughnessMap, J = !!_.specularMap, ct = !!_.specularColorMap, Rt = !!_.specularIntensityMap, P = zt && !!_.transmissionMap, X = zt && !!_.thicknessMap, nt = !!_.gradientMap, st = !!_.alphaMap, mt = _.alphaTest > 0, vt = !!_.alphaHash, Vt = !!_.extensions, it = Gn;
      _.toneMapped && (Ft === null || Ft.isXRRenderTarget === true) && (it = s29.toneMapping);
      let Jt = K ? V.isCompressedCubeTexture ? V.image[0].mipmaps : V.mipmaps : null, Dt = { shaderID: Q, shaderType: _.type, shaderName: _.name, vertexShader: qt, fragmentShader: Y, defines: _.defines, customVertexShaderID: _t, customFragmentShaderID: wt, isRawShaderMaterial: _.isRawShaderMaterial === true, glslVersion: _.glslVersion, precision: W, batching: xe, batchingColor: xe && L._colorsTexture !== null, instancing: Ot, instancingColor: Ot && L.instanceColor !== null, instancingMorph: Ot && L.morphTexture !== null, outputColorSpace: Ft === null ? s29.outputColorSpace : Ft.isXRRenderTarget === true ? Ft.texture.colorSpace : ne.workingColorSpace, alphaToCoverage: !!_.alphaToCoverage, map: Bt, matcap: Qt, envMap: re, envMapMode: re && V.mapping, envMapPMREM: K, envMapMaxLod: K ? Jt.length - 1 : null, envMapSize: K ? Jt[0].width : null, aoMap: lt, lightMap: rt, bumpMap: Et, normalMap: pt, displacementMap: Yt, emissiveMap: Nt, normalMapObjectSpace: pt && _.normalMapType === Mp, normalMapTangentSpace: pt && _.normalMapType === oi, packedNormalMap: pt && _.normalMapType === oi && zM(_.normalMap.format), metalnessMap: jt, roughnessMap: ie, anisotropy: oe, anisotropyMap: Ht, clearcoat: N, clearcoatMap: R, clearcoatNormalMap: S, clearcoatRoughnessMap: B, diffuseRoughness: we, diffuseRoughnessMap: et, dispersion: te, retroreflection: fe, iridescence: at, iridescenceMap: $, iridescenceThicknessMap: ot, sheen: Se, sheenColorMap: ut, sheenRoughnessMap: Z, specularMap: J, specularColorMap: ct, specularIntensityMap: Rt, transmission: zt, transmissionMap: P, thicknessMap: X, gradientMap: nt, opaque: _.transparent === false && _.blending === Gs && _.alphaToCoverage === false, alphaMap: st, alphaTest: mt, alphaHash: vt, combine: _.combine, mapUv: Bt && f(_.map.channel), aoMapUv: lt && f(_.aoMap.channel), lightMapUv: rt && f(_.lightMap.channel), bumpMapUv: Et && f(_.bumpMap.channel), normalMapUv: pt && f(_.normalMap.channel), displacementMapUv: Yt && f(_.displacementMap.channel), emissiveMapUv: Nt && f(_.emissiveMap.channel), metalnessMapUv: jt && f(_.metalnessMap.channel), roughnessMapUv: ie && f(_.roughnessMap.channel), anisotropyMapUv: Ht && f(_.anisotropyMap.channel), clearcoatMapUv: R && f(_.clearcoatMap.channel), clearcoatNormalMapUv: S && f(_.clearcoatNormalMap.channel), clearcoatRoughnessMapUv: B && f(_.clearcoatRoughnessMap.channel), diffuseRoughnessMapUv: et && f(_.diffuseRoughnessMap.channel), iridescenceMapUv: $ && f(_.iridescenceMap.channel), iridescenceThicknessMapUv: ot && f(_.iridescenceThicknessMap.channel), sheenColorMapUv: ut && f(_.sheenColorMap.channel), sheenRoughnessMapUv: Z && f(_.sheenRoughnessMap.channel), specularMapUv: J && f(_.specularMap.channel), specularColorMapUv: ct && f(_.specularColorMap.channel), specularIntensityMapUv: Rt && f(_.specularIntensityMap.channel), transmissionMapUv: P && f(_.transmissionMap.channel), thicknessMapUv: X && f(_.thicknessMap.channel), alphaMapUv: st && f(_.alphaMap.channel), vertexTangents: !!O.attributes.tangent && (pt || oe), vertexNormals: !!O.attributes.normal, vertexColors: _.vertexColors, vertexAlphas: _.vertexColors === true && !!O.attributes.color && O.attributes.color.itemSize === 4, pointsUvs: L.isPoints === true && !!O.attributes.uv && (Bt || st), fog: !!U, useFog: _.fog === true, fogExp2: !!U && U.isFogExp2, flatShading: _.wireframe === false && (_.flatShading === true || O.attributes.normal === void 0 && pt === false && (_.isMeshLambertMaterial || _.isMeshPhongMaterial || _.isMeshStandardMaterial || _.isMeshPhysicalMaterial)), sizeAttenuation: _.sizeAttenuation === true, logarithmicDepthBuffer: d, reversedDepthBuffer: xt, skinning: L.isSkinnedMesh === true, hasPositionAttribute: O.attributes.position !== void 0, morphTargets: O.morphAttributes.position !== void 0, morphNormals: O.morphAttributes.normal !== void 0, morphColors: O.morphAttributes.color !== void 0, morphTargetsCount: ht, morphTextureStride: Tt, numSunLights: b.sun.length, numDirLights: b.directional.length, numPointLights: b.point.length, numSpotLights: b.spot.length, numSpotLightMaps: b.spotLightMap.length, numRectAreaLights: b.rectArea.length, numHemiLights: b.hemi.length, numSunLightShadows: b.sunShadowMap.length, numDirLightShadows: b.directionalShadowMap.length, numPointLightShadows: b.pointShadowMap.length, numSpotLightShadows: b.spotShadowMap.length, numSpotLightShadowsWithMaps: b.numSpotLightShadowsWithMaps, numLightProbeGrids: F.filter((yt) => yt.texture !== null).length, numClippingPlanes: r.numPlanes, numClipIntersection: r.numIntersection, dithering: _.dithering, shadowMapEnabled: s29.shadowMap.enabled && I.length > 0, shadowMapType: s29.shadowMap.type, toneMapping: it, decodeVideoTexture: Bt && _.map.isVideoTexture === true && ne.getTransfer(_.map.colorSpace) === he, decodeVideoTextureEmissive: Nt && _.emissiveMap.isVideoTexture === true && ne.getTransfer(_.emissiveMap.colorSpace) === he, premultipliedAlpha: _.premultipliedAlpha, doubleSided: _.side === Vn, flipSided: _.side === je, useDepthPacking: _.depthPacking >= 0, depthPacking: _.depthPacking || 0, index0AttributeName: _.index0AttributeName, extensionClipCullDistance: Vt && _.extensions.clipCullDistance === true && e.has("WEBGL_clip_cull_distance"), extensionMultiDraw: (Vt && _.extensions.multiDraw === true || xe) && e.has("WEBGL_multi_draw"), rendererExtensionParallelShaderCompile: e.has("KHR_parallel_shader_compile"), customProgramCacheKey: _.customProgramCacheKey() };
      return Dt.vertexUv1s = l.has(1), Dt.vertexUv2s = l.has(2), Dt.vertexUv3s = l.has(3), l.clear(), Dt;
    }
    function x(_) {
      let b = [];
      if (_.shaderID ? b.push(_.shaderID) : (b.push(_.customVertexShaderID), b.push(_.customFragmentShaderID)), _.defines !== void 0) for (let I in _.defines) b.push(I), b.push(_.defines[I]);
      return _.isRawShaderMaterial === false && (m(b, _), g(b, _)), b.push(_.customProgramCacheKey), b.join();
    }
    function m(_, b) {
      _.push(b.precision), _.push(b.outputColorSpace), _.push(b.envMapMode), _.push(b.envMapPMREM), _.push(b.envMapMaxLod), _.push(b.envMapSize), _.push(b.mapUv), _.push(b.alphaMapUv), _.push(b.lightMapUv), _.push(b.aoMapUv), _.push(b.bumpMapUv), _.push(b.normalMapUv), _.push(b.displacementMapUv), _.push(b.emissiveMapUv), _.push(b.metalnessMapUv), _.push(b.roughnessMapUv), _.push(b.anisotropyMapUv), _.push(b.clearcoatMapUv), _.push(b.clearcoatNormalMapUv), _.push(b.clearcoatRoughnessMapUv), _.push(b.diffuseRoughnessMapUv), _.push(b.iridescenceMapUv), _.push(b.iridescenceThicknessMapUv), _.push(b.sheenColorMapUv), _.push(b.sheenRoughnessMapUv), _.push(b.specularMapUv), _.push(b.specularColorMapUv), _.push(b.specularIntensityMapUv), _.push(b.transmissionMapUv), _.push(b.thicknessMapUv), _.push(b.combine), _.push(b.fogExp2), _.push(b.sizeAttenuation), _.push(b.morphTargetsCount), _.push(b.numSunLights), _.push(b.numDirLights), _.push(b.numPointLights), _.push(b.numSpotLights), _.push(b.numSpotLightMaps), _.push(b.numHemiLights), _.push(b.numRectAreaLights), _.push(b.numSunLightShadows), _.push(b.numDirLightShadows), _.push(b.numPointLightShadows), _.push(b.numSpotLightShadows), _.push(b.numSpotLightShadowsWithMaps), _.push(b.numLightProbeGrids), _.push(b.shadowMapType), _.push(b.toneMapping), _.push(b.numClippingPlanes), _.push(b.numClipIntersection), _.push(b.depthPacking);
    }
    function g(_, b) {
      a.disableAll(), b.instancing && a.enable(0), b.instancingColor && a.enable(1), b.instancingMorph && a.enable(2), b.matcap && a.enable(3), b.envMap && a.enable(4), b.normalMapObjectSpace && a.enable(5), b.normalMapTangentSpace && a.enable(6), b.clearcoat && a.enable(7), b.iridescence && a.enable(8), b.alphaTest && a.enable(9), b.vertexColors && a.enable(10), b.vertexAlphas && a.enable(11), b.vertexUv1s && a.enable(12), b.vertexUv2s && a.enable(13), b.vertexUv3s && a.enable(14), b.vertexTangents && a.enable(15), b.anisotropy && a.enable(16), b.alphaHash && a.enable(17), b.batching && a.enable(18), b.dispersion && a.enable(19), b.retroreflection && a.enable(24), b.diffuseRoughness && a.enable(25), b.batchingColor && a.enable(20), b.gradientMap && a.enable(21), b.packedNormalMap && a.enable(22), b.vertexNormals && a.enable(23), _.push(a.mask), a.disableAll(), b.fog && a.enable(0), b.useFog && a.enable(1), b.flatShading && a.enable(2), b.logarithmicDepthBuffer && a.enable(3), b.reversedDepthBuffer && a.enable(4), b.skinning && a.enable(5), b.morphTargets && a.enable(6), b.morphNormals && a.enable(7), b.morphColors && a.enable(8), b.premultipliedAlpha && a.enable(9), b.shadowMapEnabled && a.enable(10), b.doubleSided && a.enable(11), b.flipSided && a.enable(12), b.useDepthPacking && a.enable(13), b.dithering && a.enable(14), b.transmission && a.enable(15), b.sheen && a.enable(16), b.opaque && a.enable(17), b.pointsUvs && a.enable(18), b.decodeVideoTexture && a.enable(19), b.decodeVideoTextureEmissive && a.enable(20), b.alphaToCoverage && a.enable(21), b.numLightProbeGrids > 0 && a.enable(22), b.hasPositionAttribute && a.enable(23), _.push(a.mask);
    }
    function v(_) {
      let b = u[_.type], I;
      if (b) {
        let w = Xn[b];
        I = kp.clone(w.uniforms);
      } else I = _.uniforms;
      return I;
    }
    function M(_, b) {
      let I = h.get(b);
      return I !== void 0 ? ++I.usedTimes : (I = new OM(s29, b, _, i), c.push(I), h.set(b, I)), I;
    }
    function y(_) {
      if (--_.usedTimes === 0) {
        let b = c.indexOf(_);
        c[b] = c[c.length - 1], c.pop(), h.delete(_.cacheKey), _.destroy();
      }
    }
    function E(_) {
      o.remove(_);
    }
    function A() {
      o.dispose();
    }
    return { getParameters: p, getProgramCacheKey: x, getUniforms: v, acquireProgram: M, releaseProgram: y, releaseShaderCache: E, programs: c, dispose: A };
  }
  function VM() {
    let s29 = /* @__PURE__ */ new WeakMap();
    function t(a) {
      return s29.has(a);
    }
    function e(a) {
      let o = s29.get(a);
      return o === void 0 && (o = {}, s29.set(a, o)), o;
    }
    function n(a) {
      s29.delete(a);
    }
    function i(a, o, l) {
      s29.get(a)[o] = l;
    }
    function r() {
      s29 = /* @__PURE__ */ new WeakMap();
    }
    return { has: t, get: e, remove: n, update: i, dispose: r };
  }
  function GM(s29, t) {
    return s29.groupOrder !== t.groupOrder ? s29.groupOrder - t.groupOrder : s29.renderOrder !== t.renderOrder ? s29.renderOrder - t.renderOrder : s29.material.id !== t.material.id ? s29.material.id - t.material.id : s29.materialVariant !== t.materialVariant ? s29.materialVariant - t.materialVariant : s29.z !== t.z ? s29.z - t.z : s29.id - t.id;
  }
  function cm(s29, t) {
    return s29.groupOrder !== t.groupOrder ? s29.groupOrder - t.groupOrder : s29.renderOrder !== t.renderOrder ? s29.renderOrder - t.renderOrder : s29.z !== t.z ? t.z - s29.z : s29.id - t.id;
  }
  function hm() {
    let s29 = [], t = 0, e = [], n = [], i = [];
    function r() {
      t = 0, e.length = 0, n.length = 0, i.length = 0;
    }
    function a(u) {
      let f = 0;
      return u.isInstancedMesh && (f += 2), u.isSkinnedMesh && (f += 1), f;
    }
    function o(u, f, p, x, m, g) {
      let v = s29[t];
      return v === void 0 ? (v = { id: u.id, object: u, geometry: f, material: p, materialVariant: a(u), groupOrder: x, renderOrder: u.renderOrder, z: m, group: g }, s29[t] = v) : (v.id = u.id, v.object = u, v.geometry = f, v.material = p, v.materialVariant = a(u), v.groupOrder = x, v.renderOrder = u.renderOrder, v.z = m, v.group = g), t++, v;
    }
    function l(u, f, p, x, m, g, v) {
      v.reversedDepth === true && (m = -m);
      let M = o(u, f, p, x, m, g);
      p.transmission > 0 ? n.push(M) : p.transparent === true ? i.push(M) : e.push(M);
    }
    function c(u, f, p, x, m, g) {
      let v = o(u, f, p, x, m, g);
      p.transmission > 0 ? n.unshift(v) : p.transparent === true ? i.unshift(v) : e.unshift(v);
    }
    function h(u, f) {
      e.length > 1 && e.sort(u || GM), n.length > 1 && n.sort(f || cm), i.length > 1 && i.sort(f || cm);
    }
    function d() {
      for (let u = t, f = s29.length; u < f; u++) {
        let p = s29[u];
        if (p.id === null) break;
        p.id = null, p.object = null, p.geometry = null, p.material = null, p.group = null;
      }
    }
    return { opaque: e, transmissive: n, transparent: i, init: r, push: l, unshift: c, finish: d, sort: h };
  }
  function HM() {
    let s29 = /* @__PURE__ */ new WeakMap();
    function t(n, i) {
      let r = s29.get(n), a;
      return r === void 0 ? (a = new hm(), s29.set(n, [a])) : i >= r.length ? (a = new hm(), r.push(a)) : a = r[i], a;
    }
    function e() {
      s29 = /* @__PURE__ */ new WeakMap();
    }
    return { get: t, dispose: e };
  }
  function WM() {
    let s29 = {};
    return { get: function(t) {
      if (s29[t.id] !== void 0) return s29[t.id];
      let e;
      switch (t.type) {
        case "SunLight":
        case "DirectionalLight":
          e = { direction: new C(), color: new bt() };
          break;
        case "SpotLight":
          e = { position: new C(), direction: new C(), color: new bt(), distance: 0, coneCos: 0, penumbraCos: 0, decay: 0 };
          break;
        case "PointLight":
          e = { position: new C(), color: new bt(), distance: 0, decay: 0 };
          break;
        case "HemisphereLight":
          e = { direction: new C(), skyColor: new bt(), groundColor: new bt() };
          break;
        case "RectAreaLight":
          e = { color: new bt(), position: new C(), halfWidth: new C(), halfHeight: new C() };
          break;
      }
      return s29[t.id] = e, e;
    } };
  }
  function XM() {
    let s29 = {};
    return { get: function(t) {
      if (s29[t.id] !== void 0) return s29[t.id];
      let e;
      switch (t.type) {
        case "SunLight":
        case "DirectionalLight":
          e = { shadowIntensity: 1, shadowBias: 0, shadowNormalBias: 0, shadowRadius: 1, shadowMapSize: new tt() };
          break;
        case "SpotLight":
          e = { shadowIntensity: 1, shadowBias: 0, shadowNormalBias: 0, shadowRadius: 1, shadowMapSize: new tt() };
          break;
        case "PointLight":
          e = { shadowIntensity: 1, shadowBias: 0, shadowNormalBias: 0, shadowRadius: 1, shadowMapSize: new tt(), shadowCameraNear: 1, shadowCameraFar: 1e3 };
          break;
      }
      return s29[t.id] = e, e;
    } };
  }
  function YM(s29, t) {
    return (t.castShadow ? 2 : 0) - (s29.castShadow ? 2 : 0) + (t.map ? 1 : 0) - (s29.map ? 1 : 0);
  }
  function ZM(s29) {
    let t = new WM(), e = XM(), n = { version: 0, hash: { sunLength: -1, directionalLength: -1, pointLength: -1, spotLength: -1, rectAreaLength: -1, hemiLength: -1, numSunShadows: -1, numDirectionalShadows: -1, numPointShadows: -1, numSpotShadows: -1, numSpotMaps: -1 }, ambient: [0, 0, 0], sun: [], sunShadow: [], sunShadowMap: [], sunShadowMatrix: [], sunShadowCascade: [], directional: [], directionalShadow: [], directionalShadowMap: [], directionalShadowMatrix: [], spot: [], spotLightMap: [], spotShadow: [], spotShadowMap: [], spotLightMatrix: [], rectArea: [], rectAreaLTC1: null, rectAreaLTC2: null, point: [], pointShadow: [], pointShadowMap: [], pointShadowMatrix: [], hemi: [], numSpotLightShadowsWithMaps: 0 }, i = new C(), r = new Wt(), a = new Wt();
    function o(c) {
      let h = 0, d = 0, u = 0, f = 0, p = 0, x = 0, m = 0, g = 0, v = 0, M = 0, y = 0, E = 0, A = 0, _ = 0, b = 0, I = 0;
      c.sort(YM);
      for (let L = 0, F = c.length; L < F; L++) {
        let U = c[L], O = U.color, G = U.intensity, q = U.distance, V = null;
        if (U.shadow && U.shadow.map && (U.shadow.map.texture.format === Si ? V = U.shadow.map.texture : V = U.shadow.map.depthTexture || U.shadow.map.texture), U.isAmbientLight) h += O.r * G, d += O.g * G, u += O.b * G;
        else if (U.isSunLight) {
          let Q = t.get(U);
          if (Q.color.copy(U.color).multiplyScalar(U.intensity), U.castShadow) {
            let W = U.shadow, j = e.get(U);
            j.shadowIntensity = W.intensity, j.shadowBias = W.bias, j.shadowNormalBias = W.normalBias, j.shadowRadius = W.radius, j.shadowMapSize.copy(W.mapSize).multiply(W.getFrameExtents()), n.sunShadow[p] = j, n.sunShadowMap[p] = V;
            let ht = W.getViewportCount();
            for (let Tt = 0; Tt < ht; Tt++) n.sunShadowMatrix[x + Tt] = W.getMatrix(Tt), n.sunShadowCascade[x + Tt] = W._cascadeData[Tt];
            x += ht, p++;
          }
          n.sun[f] = Q, f++;
        } else if (U.isDirectionalLight) {
          let Q = t.get(U);
          if (Q.color.copy(U.color).multiplyScalar(U.intensity), U.castShadow) {
            let W = U.shadow, j = e.get(U);
            j.shadowIntensity = W.intensity, j.shadowBias = W.bias, j.shadowNormalBias = W.normalBias, j.shadowRadius = W.radius, j.shadowMapSize = W.mapSize, n.directionalShadow[m] = j, n.directionalShadowMap[m] = V, n.directionalShadowMatrix[m] = U.shadow.matrix, E++;
          }
          n.directional[m] = Q, m++;
        } else if (U.isSpotLight) {
          let Q = t.get(U);
          Q.position.setFromMatrixPosition(U.matrixWorld), Q.color.copy(O).multiplyScalar(G), Q.distance = q, Q.coneCos = Math.cos(U.angle), Q.penumbraCos = Math.cos(U.angle * (1 - U.penumbra)), Q.decay = U.decay, n.spot[v] = Q;
          let W = U.shadow;
          if (U.map && (n.spotLightMap[b] = U.map, b++, W.updateMatrices(U), U.castShadow && I++), n.spotLightMatrix[v] = W.matrix, U.castShadow) {
            let j = e.get(U);
            j.shadowIntensity = W.intensity, j.shadowBias = W.bias, j.shadowNormalBias = W.normalBias, j.shadowRadius = W.radius, j.shadowMapSize = W.mapSize, n.spotShadow[v] = j, n.spotShadowMap[v] = V, _++;
          }
          v++;
        } else if (U.isRectAreaLight) {
          let Q = t.get(U);
          Q.color.copy(O).multiplyScalar(G), Q.halfWidth.set(U.width * 0.5, 0, 0), Q.halfHeight.set(0, U.height * 0.5, 0), n.rectArea[M] = Q, M++;
        } else if (U.isPointLight) {
          let Q = t.get(U);
          if (Q.color.copy(U.color).multiplyScalar(U.intensity), Q.distance = U.distance, Q.decay = U.decay, U.castShadow) {
            let W = U.shadow, j = e.get(U);
            j.shadowIntensity = W.intensity, j.shadowBias = W.bias, j.shadowNormalBias = W.normalBias, j.shadowRadius = W.radius, j.shadowMapSize = W.mapSize, j.shadowCameraNear = W.camera.near, j.shadowCameraFar = W.camera.far, n.pointShadow[g] = j, n.pointShadowMap[g] = V, n.pointShadowMatrix[g] = U.shadow.matrix, A++;
          }
          n.point[g] = Q, g++;
        } else if (U.isHemisphereLight) {
          let Q = t.get(U);
          Q.skyColor.copy(U.color).multiplyScalar(G), Q.groundColor.copy(U.groundColor).multiplyScalar(G), n.hemi[y] = Q, y++;
        }
      }
      M > 0 && (s29.has("OES_texture_float_linear") === true ? (n.rectAreaLTC1 = Mt.LTC_FLOAT_1, n.rectAreaLTC2 = Mt.LTC_FLOAT_2) : (n.rectAreaLTC1 = Mt.LTC_HALF_1, n.rectAreaLTC2 = Mt.LTC_HALF_2)), n.ambient[0] = h, n.ambient[1] = d, n.ambient[2] = u;
      let w = n.hash;
      (w.sunLength !== f || w.directionalLength !== m || w.pointLength !== g || w.spotLength !== v || w.rectAreaLength !== M || w.hemiLength !== y || w.numSunShadows !== p || w.numDirectionalShadows !== E || w.numPointShadows !== A || w.numSpotShadows !== _ || w.numSpotMaps !== b) && (n.sun.length = f, n.directional.length = m, n.spot.length = v, n.rectArea.length = M, n.point.length = g, n.hemi.length = y, n.sunShadow.length = p, n.sunShadowMap.length = p, n.sunShadowMatrix.length = x, n.sunShadowCascade.length = x, n.directionalShadow.length = E, n.directionalShadowMap.length = E, n.directionalShadowMatrix.length = E, n.pointShadow.length = A, n.pointShadowMap.length = A, n.pointShadowMatrix.length = A, n.spotShadow.length = _, n.spotShadowMap.length = _, n.spotLightMatrix.length = _ + b - I, n.spotLightMap.length = b, n.numSpotLightShadowsWithMaps = I, w.sunLength = f, w.directionalLength = m, w.pointLength = g, w.spotLength = v, w.rectAreaLength = M, w.hemiLength = y, w.numSunShadows = p, w.numDirectionalShadows = E, w.numPointShadows = A, w.numSpotShadows = _, w.numSpotMaps = b, n.version = qM++);
    }
    function l(c, h) {
      let d = 0, u = 0, f = 0, p = 0, x = 0, m = 0, g = h.matrixWorldInverse;
      for (let v = 0, M = c.length; v < M; v++) {
        let y = c[v];
        if (y.isSunLight) {
          let E = n.sun[d];
          E.direction.setFromMatrixPosition(y.matrixWorld), E.direction.transformDirection(g), d++;
        } else if (y.isDirectionalLight) {
          let E = n.directional[u];
          E.direction.setFromMatrixPosition(y.matrixWorld), i.setFromMatrixPosition(y.target.matrixWorld), E.direction.sub(i), E.direction.transformDirection(g), u++;
        } else if (y.isSpotLight) {
          let E = n.spot[p];
          E.position.setFromMatrixPosition(y.matrixWorld), E.position.applyMatrix4(g), E.direction.setFromMatrixPosition(y.matrixWorld), i.setFromMatrixPosition(y.target.matrixWorld), E.direction.sub(i), E.direction.transformDirection(g), p++;
        } else if (y.isRectAreaLight) {
          let E = n.rectArea[x];
          E.position.setFromMatrixPosition(y.matrixWorld), E.position.applyMatrix4(g), a.identity(), r.copy(y.matrixWorld), r.premultiply(g), a.extractRotation(r), E.halfWidth.set(y.width * 0.5, 0, 0), E.halfHeight.set(0, y.height * 0.5, 0), E.halfWidth.applyMatrix4(a), E.halfHeight.applyMatrix4(a), x++;
        } else if (y.isPointLight) {
          let E = n.point[f];
          E.position.setFromMatrixPosition(y.matrixWorld), E.position.applyMatrix4(g), f++;
        } else if (y.isHemisphereLight) {
          let E = n.hemi[m];
          E.direction.setFromMatrixPosition(y.matrixWorld), E.direction.transformDirection(g), m++;
        }
      }
    }
    return { setup: o, setupView: l, state: n };
  }
  function um(s29) {
    let t = new ZM(s29), e = [], n = [], i = [];
    function r(d) {
      h.camera = d, e.length = 0, n.length = 0, i.length = 0;
    }
    function a(d) {
      d.isLightProbeGrid ? i.push(d) : e.push(d);
    }
    function o(d) {
      n.push(d);
    }
    function l() {
      t.setup(e), i.sort((d, u) => d.priority - u.priority || d.id - u.id);
    }
    function c(d) {
      t.setupView(e, d);
    }
    let h = { lightsArray: e, shadowsArray: n, lightProbeGridArray: i, camera: null, lights: t, transmissionRenderTarget: {}, textureUnits: 0 };
    return { init: r, state: h, setupLights: l, setupLightsView: c, pushLight: a, pushShadow: o };
  }
  function JM(s29) {
    let t = /* @__PURE__ */ new WeakMap();
    function e(i, r = 0) {
      let a = t.get(i), o;
      return a === void 0 ? (o = new um(s29), t.set(i, [o])) : r >= a.length ? (o = new um(s29), a.push(o)) : o = a[r], o;
    }
    function n() {
      t = /* @__PURE__ */ new WeakMap();
    }
    return { get: e, dispose: n };
  }
  function tS(s29, t, e) {
    let n = new ei(), i = new tt(), r = new tt(), a = new le(), o = new Gr(), l = new Hr(), c = {}, h = e.maxTextureSize, d = { [Mi]: je, [je]: Mi, [Vn]: Vn }, u = new Rn({ defines: { VSM_SAMPLES: 8 }, uniforms: { shadow_pass: { value: null }, resolution: { value: new tt() }, radius: { value: 4 } }, vertexShader: $M, fragmentShader: KM }), f = u.clone();
    f.defines.HORIZONTAL_PASS = 1;
    let p = new Zt();
    p.setAttribute("position", new me(new Float32Array([-1, -1, 0.5, 3, -1, 0.5, -1, 3, 0.5]), 3));
    let x = new Ie(p, u), m = this;
    this.enabled = false, this.autoUpdate = true, this.needsUpdate = false, this.type = Kr;
    let g = this.type;
    this.render = function(A, _, b) {
      if (m.enabled === false || m.autoUpdate === false && m.needsUpdate === false || A.length === 0) return;
      this.type === Jf && (gt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."), this.type = Kr);
      let I = s29.getRenderTarget(), w = s29.getActiveCubeFace(), L = s29.getActiveMipmapLevel(), F = s29.state;
      F.setBlending(Ki), F.buffers.depth.getReversed() === true ? F.buffers.color.setClear(0, 0, 0, 0) : F.buffers.color.setClear(1, 1, 1, 1), F.buffers.depth.setTest(true), F.setScissorTest(false);
      let U = g !== this.type;
      U && _.traverse(function(O) {
        O.material && (Array.isArray(O.material) ? O.material.forEach((G) => G.needsUpdate = true) : O.material.needsUpdate = true);
      });
      for (let O = 0, G = A.length; O < G; O++) {
        let q = A[O], V = q.shadow;
        if (V === void 0) {
          gt("WebGLShadowMap:", q, "has no shadow.");
          continue;
        }
        if (V.autoUpdate === false && V.needsUpdate === false) continue;
        i.copy(V.mapSize);
        let Q = V.getFrameExtents();
        i.multiply(Q), r.copy(V.mapSize), (i.x > h || i.y > h) && (i.x > h && (r.x = Math.floor(h / Q.x), i.x = r.x * Q.x, V.mapSize.x = r.x), i.y > h && (r.y = Math.floor(h / Q.y), i.y = r.y * Q.y, V.mapSize.y = r.y));
        let W = s29.state.buffers.depth.getReversed();
        if (V.camera._reversedDepth = W, V.map === null || U === true) {
          if (V.map !== null && (V.map.depthTexture !== null && (V.map.depthTexture.dispose(), V.map.depthTexture = null), V.map.dispose()), this.type === Vs) {
            if (q.isPointLight) {
              gt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");
              continue;
            }
            V.map = new Qe(i.x, i.y, { format: Si, type: Pn, minFilter: Me, magFilter: Me, generateMipmaps: false }), V.map.texture.name = q.name + ".shadowMap", V.map.depthTexture = new ni(i.x, i.y, Ye), V.map.depthTexture.name = q.name + ".shadowMapDepth", V.map.depthTexture.format = Bn, V.map.depthTexture.compareFunction = null, V.map.depthTexture.minFilter = _e, V.map.depthTexture.magFilter = _e;
          } else q.isPointLight ? (V.map = new ha(i.x), V.map.depthTexture = new Er(i.x, gn)) : (V.map = new Qe(i.x, i.y), V.map.depthTexture = new ni(i.x, i.y, gn)), V.map.depthTexture.name = q.name + ".shadowMap", V.map.depthTexture.format = Bn, this.type === Kr ? (V.map.depthTexture.compareFunction = W ? Zu : Yu, V.map.depthTexture.minFilter = Me, V.map.depthTexture.magFilter = Me) : (V.map.depthTexture.compareFunction = null, V.map.depthTexture.minFilter = _e, V.map.depthTexture.magFilter = _e);
          V.camera.updateProjectionMatrix();
        }
        V.map.isWebGLCubeRenderTarget !== true && (V.map.width !== i.x || V.map.height !== i.y) && V.map.setSize(i.x, i.y);
        let j = V.map.isWebGLCubeRenderTarget ? 6 : V.getViewportCount();
        q.isPointLight !== true && V.updateMatrices(q, b);
        let ht = (V.camera.layers.mask & 4294967294) !== 0 ? V.camera.layers : b.layers;
        for (let Tt = 0; Tt < j; Tt++) {
          let qt = V.getCamera(Tt);
          if (q.isPointLight) {
            let Y = V.camera, _t = V.matrix, wt = q.distance || Y.far;
            wt !== Y.far && (Y.far = wt, Y.updateProjectionMatrix()), la.setFromMatrixPosition(q.matrixWorld), Y.position.copy(la), rd.copy(Y.position), rd.add(QM[Tt]), Y.up.copy(jM[Tt]), Y.lookAt(rd), Y.updateMatrixWorld(), _t.makeTranslation(-la.x, -la.y, -la.z), dm.multiplyMatrices(Y.projectionMatrix, Y.matrixWorldInverse), V._frustum.setFromProjectionMatrix(dm, Y.coordinateSystem, Y.reversedDepth);
          }
          if (V.map.isWebGLCubeRenderTarget) s29.setRenderTarget(V.map, Tt), s29.clear();
          else {
            Tt === 0 && (s29.setRenderTarget(V.map), s29.clear());
            let Y = V.getViewport(Tt);
            a.set(r.x * Y.x, r.y * Y.y, r.x * Y.z, r.y * Y.w), F.viewport(a);
          }
          n = V.getFrustum(Tt), y(_, b, qt, q, ht, this.type);
        }
        V.isPointLightShadow !== true && this.type === Vs && v(V, b), V.needsUpdate = false;
      }
      g = this.type, m.needsUpdate = false, s29.setRenderTarget(I, w, L);
    };
    function v(A, _) {
      let b = t.update(x);
      u.defines.VSM_SAMPLES !== A.blurSamples && (u.defines.VSM_SAMPLES = A.blurSamples, f.defines.VSM_SAMPLES = A.blurSamples, u.needsUpdate = true, f.needsUpdate = true), A.mapPass === null ? A.mapPass = new Qe(i.x, i.y, { format: Si, type: Pn }) : (A.mapPass.width !== A.map.width || A.mapPass.height !== A.map.height) && A.mapPass.setSize(A.map.width, A.map.height), u.uniforms.shadow_pass.value = A.map.depthTexture, u.uniforms.resolution.value.set(A.map.width, A.map.height), u.uniforms.radius.value = A.radius, s29.setRenderTarget(A.mapPass), s29.clear(), s29.renderBufferDirect(_, null, b, u, x, null), f.uniforms.shadow_pass.value = A.mapPass.texture, f.uniforms.resolution.value.set(A.map.width, A.map.height), f.uniforms.radius.value = A.radius, s29.setRenderTarget(A.map), s29.clear(), s29.renderBufferDirect(_, null, b, f, x, null);
    }
    function M(A, _, b, I) {
      let w = null, L = b.isPointLight === true ? A.customDistanceMaterial : A.customDepthMaterial;
      if (L !== void 0) w = L;
      else if (w = b.isPointLight === true ? l : o, s29.localClippingEnabled && _.clipShadows === true && Array.isArray(_.clippingPlanes) && _.clippingPlanes.length !== 0 || _.displacementMap && _.displacementScale !== 0 || _.alphaMap && _.alphaTest > 0 || _.map && _.alphaTest > 0 || _.alphaToCoverage === true) {
        let F = w.uuid, U = _.uuid, O = c[F];
        O === void 0 && (O = {}, c[F] = O);
        let G = O[U];
        G === void 0 && (G = w.clone(), O[U] = G, _.addEventListener("dispose", E)), w = G;
      }
      if (w.visible = _.visible, w.wireframe = _.wireframe, I === Vs ? w.side = _.shadowSide !== null ? _.shadowSide : _.side : w.side = _.shadowSide !== null ? _.shadowSide : d[_.side], w.alphaMap = _.alphaMap, w.alphaTest = _.alphaToCoverage === true ? 0.5 : _.alphaTest, w.map = _.map, w.clipShadows = _.clipShadows, w.clippingPlanes = _.clippingPlanes, w.clipIntersection = _.clipIntersection, w.displacementMap = _.displacementMap, w.displacementScale = _.displacementScale, w.displacementBias = _.displacementBias, w.wireframeLinewidth = _.wireframeLinewidth, w.linewidth = _.linewidth, b.isPointLight === true && w.isMeshDistanceMaterial === true) {
        let F = s29.properties.get(w);
        F.light = b;
      }
      return w;
    }
    function y(A, _, b, I, w, L) {
      if (A.visible === false) return;
      if (A.layers.test(w) && (A.isMesh || A.isLine || A.isPoints) && (A.castShadow || A.receiveShadow && L === Vs) && (!A.frustumCulled || A.intersectsFrustum(n))) {
        A.modelViewMatrix.multiplyMatrices(b.matrixWorldInverse, A.matrixWorld);
        let O = t.update(A), G = A.material;
        if (Array.isArray(G)) {
          let q = O.groups;
          for (let V = 0, Q = q.length; V < Q; V++) {
            let W = q[V], j = G[W.materialIndex];
            if (j && j.visible) {
              let ht = M(A, j, I, L);
              A.onBeforeShadow(s29, A, _, b, O, ht, W), s29.renderBufferDirect(b, null, O, ht, A, W), A.onAfterShadow(s29, A, _, b, O, ht, W);
            }
          }
        } else if (G.visible) {
          let q = M(A, G, I, L);
          A.onBeforeShadow(s29, A, _, b, O, q, null), s29.renderBufferDirect(b, null, O, q, A, null), A.onAfterShadow(s29, A, _, b, O, q, null);
        }
      }
      let U = A.children;
      for (let O = 0, G = U.length; O < G; O++) y(U[O], _, b, I, w, L);
    }
    function E(A) {
      A.target.removeEventListener("dispose", E);
      for (let b in c) {
        let I = c[b], w = A.target.uuid;
        w in I && (I[w].dispose(), delete I[w]);
      }
    }
  }
  function eS(s29, t) {
    function e() {
      let P = false, X = new le(), nt = null, st = new le(0, 0, 0, 0);
      return { setMask: function(mt) {
        nt !== mt && !P && (s29.colorMask(mt, mt, mt, mt), nt = mt);
      }, setLocked: function(mt) {
        P = mt;
      }, setClear: function(mt, vt, Vt, it, Jt) {
        Jt === true && (mt *= it, vt *= it, Vt *= it), X.set(mt, vt, Vt, it), st.equals(X) === false && (s29.clearColor(mt, vt, Vt, it), st.copy(X));
      }, reset: function() {
        P = false, nt = null, st.set(-1, 0, 0, 0);
      } };
    }
    function n() {
      let P = false, X = false, nt = null, st = null, mt = null;
      return { setReversed: function(vt) {
        if (X !== vt) {
          let Vt = t.get("EXT_clip_control");
          vt ? Vt.clipControlEXT(Vt.LOWER_LEFT_EXT, Vt.ZERO_TO_ONE_EXT) : Vt.clipControlEXT(Vt.LOWER_LEFT_EXT, Vt.NEGATIVE_ONE_TO_ONE_EXT), X = vt;
          let it = mt;
          mt = null, this.setClear(it);
        }
      }, getReversed: function() {
        return X;
      }, setTest: function(vt) {
        vt ? xt(s29.DEPTH_TEST) : Ot(s29.DEPTH_TEST);
      }, setMask: function(vt) {
        nt !== vt && !P && (s29.depthMask(vt), nt = vt);
      }, setFunc: function(vt) {
        if (X && (vt = Dp[vt]), st !== vt) {
          switch (vt) {
            case co:
              s29.depthFunc(s29.NEVER);
              break;
            case ho:
              s29.depthFunc(s29.ALWAYS);
              break;
            case uo:
              s29.depthFunc(s29.LESS);
              break;
            case Ts:
              s29.depthFunc(s29.LEQUAL);
              break;
            case fo:
              s29.depthFunc(s29.EQUAL);
              break;
            case po:
              s29.depthFunc(s29.GEQUAL);
              break;
            case mo:
              s29.depthFunc(s29.GREATER);
              break;
            case go:
              s29.depthFunc(s29.NOTEQUAL);
              break;
            default:
              s29.depthFunc(s29.LEQUAL);
          }
          st = vt;
        }
      }, setLocked: function(vt) {
        P = vt;
      }, setClear: function(vt) {
        mt !== vt && (mt = vt, X && (vt = 1 - vt), s29.clearDepth(vt));
      }, reset: function() {
        P = false, nt = null, st = null, mt = null, X = false;
      } };
    }
    function i() {
      let P = false, X = null, nt = null, st = null, mt = null, vt = null, Vt = null, it = null, Jt = null;
      return { setTest: function(Dt) {
        P || (Dt ? xt(s29.STENCIL_TEST) : Ot(s29.STENCIL_TEST));
      }, setMask: function(Dt) {
        X !== Dt && !P && (s29.stencilMask(Dt), X = Dt);
      }, setFunc: function(Dt, yt, $t) {
        (nt !== Dt || st !== yt || mt !== $t) && (s29.stencilFunc(Dt, yt, $t), nt = Dt, st = yt, mt = $t);
      }, setOp: function(Dt, yt, $t) {
        (vt !== Dt || Vt !== yt || it !== $t) && (s29.stencilOp(Dt, yt, $t), vt = Dt, Vt = yt, it = $t);
      }, setLocked: function(Dt) {
        P = Dt;
      }, setClear: function(Dt) {
        Jt !== Dt && (s29.clearStencil(Dt), Jt = Dt);
      }, reset: function() {
        P = false, X = null, nt = null, st = null, mt = null, vt = null, Vt = null, it = null, Jt = null;
      } };
    }
    let r = new e(), a = new n(), o = new i(), l = {}, c = /* @__PURE__ */ new WeakMap(), h = {}, d = {}, u = {}, f = /* @__PURE__ */ new WeakMap(), p = [], x = null, m = false, g = null, v = null, M = null, y = null, E = null, A = null, _ = null, b = new bt(0, 0, 0), I = 0, w = false, L = null, F = null, U = null, O = null, G = null, q = s29.getParameter(s29.MAX_COMBINED_TEXTURE_IMAGE_UNITS), V = false, Q = 0, W = s29.getParameter(s29.VERSION);
    W.indexOf("WebGL") !== -1 ? (Q = parseFloat(/^WebGL (\d)/.exec(W)[1]), V = Q >= 1) : W.indexOf("OpenGL ES") !== -1 && (Q = parseFloat(/^OpenGL ES (\d)/.exec(W)[1]), V = Q >= 2);
    let j = null, ht = {}, Tt = s29.getParameter(s29.SCISSOR_BOX), qt = s29.getParameter(s29.VIEWPORT), Y = new le().fromArray(Tt), _t = new le().fromArray(qt);
    function wt(P, X, nt, st) {
      let mt = new Uint8Array(4), vt = s29.createTexture();
      s29.bindTexture(P, vt), s29.texParameteri(P, s29.TEXTURE_MIN_FILTER, s29.NEAREST), s29.texParameteri(P, s29.TEXTURE_MAG_FILTER, s29.NEAREST);
      for (let Vt = 0; Vt < nt; Vt++) P === s29.TEXTURE_3D || P === s29.TEXTURE_2D_ARRAY ? s29.texImage3D(X, 0, s29.RGBA, 1, 1, st, 0, s29.RGBA, s29.UNSIGNED_BYTE, mt) : s29.texImage2D(X + Vt, 0, s29.RGBA, 1, 1, 0, s29.RGBA, s29.UNSIGNED_BYTE, mt);
      return vt;
    }
    let Ft = {};
    Ft[s29.TEXTURE_2D] = wt(s29.TEXTURE_2D, s29.TEXTURE_2D, 1), Ft[s29.TEXTURE_CUBE_MAP] = wt(s29.TEXTURE_CUBE_MAP, s29.TEXTURE_CUBE_MAP_POSITIVE_X, 6), Ft[s29.TEXTURE_2D_ARRAY] = wt(s29.TEXTURE_2D_ARRAY, s29.TEXTURE_2D_ARRAY, 1, 1), Ft[s29.TEXTURE_3D] = wt(s29.TEXTURE_3D, s29.TEXTURE_3D, 1, 1), r.setClear(0, 0, 0, 1), a.setClear(1), o.setClear(0), xt(s29.DEPTH_TEST), a.setFunc(Ts), pt(false), Yt(Eu), xt(s29.CULL_FACE), rt(Ki);
    function xt(P) {
      h[P] !== true && (s29.enable(P), h[P] = true);
    }
    function Ot(P) {
      h[P] !== false && (s29.disable(P), h[P] = false);
    }
    function xe(P, X) {
      return P === s29.FRAMEBUFFER ? u[s29.DRAW_FRAMEBUFFER] === X && u[s29.READ_FRAMEBUFFER] === X ? false : (s29.bindFramebuffer(s29.FRAMEBUFFER, X), u[s29.DRAW_FRAMEBUFFER] = X, u[s29.READ_FRAMEBUFFER] = X, true) : u[P] === X ? false : (s29.bindFramebuffer(P, X), u[P] = X, true);
    }
    function Bt(P) {
      return P === s29.FRAMEBUFFER && (P = s29.DRAW_FRAMEBUFFER), u[P] || null;
    }
    function Qt(P, X) {
      let nt = p, st = false;
      if (P) {
        nt = f.get(X), nt === void 0 && (nt = [], f.set(X, nt));
        let mt = P.textures;
        if (nt.length !== mt.length || nt[0] !== s29.COLOR_ATTACHMENT0) {
          for (let vt = 0, Vt = mt.length; vt < Vt; vt++) nt[vt] = s29.COLOR_ATTACHMENT0 + vt;
          nt.length = mt.length, st = true;
        }
      } else nt[0] !== s29.BACK && (nt[0] = s29.BACK, st = true);
      st && s29.drawBuffers(nt);
    }
    function re(P) {
      return x !== P ? (s29.useProgram(P), x = P, true) : false;
    }
    let K = { [Qi]: s29.FUNC_ADD, [Kf]: s29.FUNC_SUBTRACT, [Qf]: s29.FUNC_REVERSE_SUBTRACT };
    K[jf] = s29.MIN, K[tp] = s29.MAX;
    let lt = { [ep]: s29.ZERO, [np]: s29.ONE, [ip]: s29.SRC_COLOR, [Iu]: s29.SRC_ALPHA, [cp]: s29.SRC_ALPHA_SATURATE, [op]: s29.DST_COLOR, [rp]: s29.DST_ALPHA, [sp]: s29.ONE_MINUS_SRC_COLOR, [Pu]: s29.ONE_MINUS_SRC_ALPHA, [lp]: s29.ONE_MINUS_DST_COLOR, [ap]: s29.ONE_MINUS_DST_ALPHA, [hp]: s29.CONSTANT_COLOR, [up]: s29.ONE_MINUS_CONSTANT_COLOR, [dp]: s29.CONSTANT_ALPHA, [fp]: s29.ONE_MINUS_CONSTANT_ALPHA };
    function rt(P, X, nt, st, mt, vt, Vt, it, Jt, Dt) {
      if (P === Ki) {
        m === true && (Ot(s29.BLEND), m = false);
        return;
      }
      if (m === false && (xt(s29.BLEND), m = true), P !== $f) {
        if (P !== g || Dt !== w) {
          if ((v !== Qi || E !== Qi) && (s29.blendEquation(s29.FUNC_ADD), v = Qi, E = Qi), Dt) switch (P) {
            case Gs:
              s29.blendFuncSeparate(s29.ONE, s29.ONE_MINUS_SRC_ALPHA, s29.ONE, s29.ONE_MINUS_SRC_ALPHA);
              break;
            case wu:
              s29.blendFunc(s29.ONE, s29.ONE);
              break;
            case Ru:
              s29.blendFuncSeparate(s29.ZERO, s29.ONE_MINUS_SRC_COLOR, s29.ZERO, s29.ONE);
              break;
            case Cu:
              s29.blendFuncSeparate(s29.DST_COLOR, s29.ONE_MINUS_SRC_ALPHA, s29.ZERO, s29.ONE);
              break;
            default:
              Lt("WebGLState: Invalid blending: ", P);
              break;
          }
          else switch (P) {
            case Gs:
              s29.blendFuncSeparate(s29.SRC_ALPHA, s29.ONE_MINUS_SRC_ALPHA, s29.ONE, s29.ONE_MINUS_SRC_ALPHA);
              break;
            case wu:
              s29.blendFuncSeparate(s29.SRC_ALPHA, s29.ONE, s29.ONE, s29.ONE);
              break;
            case Ru:
              Lt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");
              break;
            case Cu:
              Lt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");
              break;
            default:
              Lt("WebGLState: Invalid blending: ", P);
              break;
          }
          M = null, y = null, A = null, _ = null, b.set(0, 0, 0), I = 0, g = P, w = Dt;
        }
        return;
      }
      mt = mt || X, vt = vt || nt, Vt = Vt || st, (X !== v || mt !== E) && (s29.blendEquationSeparate(K[X], K[mt]), v = X, E = mt), (nt !== M || st !== y || vt !== A || Vt !== _) && (s29.blendFuncSeparate(lt[nt], lt[st], lt[vt], lt[Vt]), M = nt, y = st, A = vt, _ = Vt), (it.equals(b) === false || Jt !== I) && (s29.blendColor(it.r, it.g, it.b, Jt), b.copy(it), I = Jt), g = P, w = false;
    }
    function Et(P, X) {
      P.side === Vn ? Ot(s29.CULL_FACE) : xt(s29.CULL_FACE);
      let nt = P.side === je;
      X && (nt = !nt), pt(nt), P.blending === Gs && P.transparent === false ? rt(Ki) : rt(P.blending, P.blendEquation, P.blendSrc, P.blendDst, P.blendEquationAlpha, P.blendSrcAlpha, P.blendDstAlpha, P.blendColor, P.blendAlpha, P.premultipliedAlpha), a.setFunc(P.depthFunc), a.setTest(P.depthTest), a.setMask(P.depthWrite), r.setMask(P.colorWrite);
      let st = P.stencilWrite;
      o.setTest(st), st && (o.setMask(P.stencilWriteMask), o.setFunc(P.stencilFunc, P.stencilRef, P.stencilFuncMask), o.setOp(P.stencilFail, P.stencilZFail, P.stencilZPass)), jt(P.polygonOffset, P.polygonOffsetFactor, P.polygonOffsetUnits), P.alphaToCoverage === true ? xt(s29.SAMPLE_ALPHA_TO_COVERAGE) : Ot(s29.SAMPLE_ALPHA_TO_COVERAGE);
    }
    function pt(P) {
      L !== P && (P ? s29.frontFace(s29.CW) : s29.frontFace(s29.CCW), L = P);
    }
    function Yt(P) {
      P !== Yf ? (xt(s29.CULL_FACE), P !== F && (P === Eu ? s29.cullFace(s29.BACK) : P === Zf ? s29.cullFace(s29.FRONT) : s29.cullFace(s29.FRONT_AND_BACK))) : Ot(s29.CULL_FACE), F = P;
    }
    function Nt(P) {
      P !== U && (V && s29.lineWidth(P), U = P);
    }
    function jt(P, X, nt) {
      P ? (xt(s29.POLYGON_OFFSET_FILL), (O !== X || G !== nt) && (O = X, G = nt, a.getReversed() && (X = -X, nt = -nt), s29.polygonOffset(X, nt))) : Ot(s29.POLYGON_OFFSET_FILL);
    }
    function ie(P) {
      P ? xt(s29.SCISSOR_TEST) : Ot(s29.SCISSOR_TEST);
    }
    function oe(P) {
      P === void 0 && (P = s29.TEXTURE0 + q - 1), j !== P && (s29.activeTexture(P), j = P);
    }
    function N(P, X, nt) {
      nt === void 0 && (j === null ? nt = s29.TEXTURE0 + q - 1 : nt = j);
      let st = ht[nt];
      st === void 0 && (st = { type: void 0, texture: void 0 }, ht[nt] = st), (st.type !== P || st.texture !== X) && (j !== nt && (s29.activeTexture(nt), j = nt), s29.bindTexture(P, X || Ft[P]), st.type = P, st.texture = X);
    }
    function we() {
      let P = ht[j];
      P !== void 0 && P.type !== void 0 && (s29.bindTexture(P.type, null), P.type = void 0, P.texture = void 0);
    }
    function te() {
      try {
        s29.compressedTexImage2D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function fe() {
      try {
        s29.compressedTexImage3D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function at() {
      try {
        s29.texSubImage2D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function Se() {
      try {
        s29.texSubImage3D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function zt() {
      try {
        s29.compressedTexSubImage2D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function Ht() {
      try {
        s29.compressedTexSubImage3D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function R() {
      try {
        s29.texStorage2D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function S() {
      try {
        s29.texStorage3D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function B() {
      try {
        s29.texImage2D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function et() {
      try {
        s29.texImage3D(...arguments);
      } catch (P) {
        Lt("WebGLState:", P);
      }
    }
    function $(P) {
      return d[P] !== void 0 ? d[P] : s29.getParameter(P);
    }
    function ot(P, X) {
      d[P] !== X && (s29.pixelStorei(P, X), d[P] = X);
    }
    function ut(P) {
      Y.equals(P) === false && (s29.scissor(P.x, P.y, P.z, P.w), Y.copy(P));
    }
    function Z(P) {
      _t.equals(P) === false && (s29.viewport(P.x, P.y, P.z, P.w), _t.copy(P));
    }
    function J(P, X) {
      let nt = c.get(X);
      nt === void 0 && (nt = /* @__PURE__ */ new WeakMap(), c.set(X, nt));
      let st = nt.get(P);
      st === void 0 && (st = s29.getUniformBlockIndex(X, P.name), s29.uniformBlockBinding(X, st, st), nt.set(P, st));
    }
    function ct(P, X, nt) {
      let mt = c.get(X).get(P);
      l[mt] !== nt && (s29.bindBufferBase(s29.UNIFORM_BUFFER, mt, nt), l[mt] = nt);
    }
    function Rt() {
      s29.disable(s29.BLEND), s29.disable(s29.CULL_FACE), s29.disable(s29.DEPTH_TEST), s29.disable(s29.POLYGON_OFFSET_FILL), s29.disable(s29.SCISSOR_TEST), s29.disable(s29.STENCIL_TEST), s29.disable(s29.SAMPLE_ALPHA_TO_COVERAGE), s29.blendEquation(s29.FUNC_ADD), s29.blendFunc(s29.ONE, s29.ZERO), s29.blendFuncSeparate(s29.ONE, s29.ZERO, s29.ONE, s29.ZERO), s29.blendColor(0, 0, 0, 0), s29.colorMask(true, true, true, true), s29.clearColor(0, 0, 0, 0), s29.depthMask(true), s29.depthFunc(s29.LESS), a.setReversed(false), s29.clearDepth(1), s29.stencilMask(4294967295), s29.stencilFunc(s29.ALWAYS, 0, 4294967295), s29.stencilOp(s29.KEEP, s29.KEEP, s29.KEEP), s29.clearStencil(0), s29.cullFace(s29.BACK), s29.frontFace(s29.CCW), s29.polygonOffset(0, 0), s29.activeTexture(s29.TEXTURE0), s29.bindFramebuffer(s29.FRAMEBUFFER, null), s29.bindFramebuffer(s29.DRAW_FRAMEBUFFER, null), s29.bindFramebuffer(s29.READ_FRAMEBUFFER, null), s29.useProgram(null), s29.lineWidth(1), s29.scissor(0, 0, s29.canvas.width, s29.canvas.height), s29.viewport(0, 0, s29.canvas.width, s29.canvas.height), s29.pixelStorei(s29.PACK_ALIGNMENT, 4), s29.pixelStorei(s29.UNPACK_ALIGNMENT, 4), s29.pixelStorei(s29.UNPACK_FLIP_Y_WEBGL, false), s29.pixelStorei(s29.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false), s29.pixelStorei(s29.UNPACK_COLORSPACE_CONVERSION_WEBGL, s29.BROWSER_DEFAULT_WEBGL), s29.pixelStorei(s29.PACK_ROW_LENGTH, 0), s29.pixelStorei(s29.PACK_SKIP_PIXELS, 0), s29.pixelStorei(s29.PACK_SKIP_ROWS, 0), s29.pixelStorei(s29.UNPACK_ROW_LENGTH, 0), s29.pixelStorei(s29.UNPACK_IMAGE_HEIGHT, 0), s29.pixelStorei(s29.UNPACK_SKIP_PIXELS, 0), s29.pixelStorei(s29.UNPACK_SKIP_ROWS, 0), s29.pixelStorei(s29.UNPACK_SKIP_IMAGES, 0), h = {}, d = {}, j = null, ht = {}, u = {}, l = {}, f = /* @__PURE__ */ new WeakMap(), p = [], x = null, m = false, g = null, v = null, M = null, y = null, E = null, A = null, _ = null, b = new bt(0, 0, 0), I = 0, w = false, L = null, F = null, U = null, O = null, G = null, Y.set(0, 0, s29.canvas.width, s29.canvas.height), _t.set(0, 0, s29.canvas.width, s29.canvas.height), r.reset(), a.reset(), o.reset();
    }
    return { buffers: { color: r, depth: a, stencil: o }, enable: xt, disable: Ot, bindFramebuffer: xe, getBoundFramebuffer: Bt, drawBuffers: Qt, useProgram: re, setBlending: rt, setMaterial: Et, setFlipSided: pt, setCullFace: Yt, setLineWidth: Nt, setPolygonOffset: jt, setScissorTest: ie, activeTexture: oe, bindTexture: N, unbindTexture: we, compressedTexImage2D: te, compressedTexImage3D: fe, texImage2D: B, texImage3D: et, pixelStorei: ot, getParameter: $, updateUBOMapping: J, uniformBlockBinding: ct, texStorage2D: R, texStorage3D: S, texSubImage2D: at, texSubImage3D: Se, compressedTexSubImage2D: zt, compressedTexSubImage3D: Ht, scissor: ut, viewport: Z, reset: Rt };
  }
  function nS(s29, t, e, n, i, r, a) {
    let o = t.has("WEBGL_multisampled_render_to_texture") ? t.get("WEBGL_multisampled_render_to_texture") : null, l = typeof navigator > "u" ? false : /OculusBrowser/g.test(navigator.userAgent), c = new tt(), h = /* @__PURE__ */ new WeakMap(), d = /* @__PURE__ */ new Set(), u, f = /* @__PURE__ */ new WeakMap(), p = /* @__PURE__ */ new Set(), x = new FinalizationRegistry((R) => p.delete(R)), m = false;
    try {
      m = typeof OffscreenCanvas < "u" && new OffscreenCanvas(1, 1).getContext("2d") !== null;
    } catch {
    }
    function g(R, S) {
      return m ? new OffscreenCanvas(R, S) : As("canvas");
    }
    function v(R, S, B) {
      let et = 1, $ = Ht(R);
      if (($.width > B || $.height > B) && (et = B / Math.max($.width, $.height)), et < 1) if (typeof HTMLImageElement < "u" && R instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && R instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && R instanceof ImageBitmap || typeof VideoFrame < "u" && R instanceof VideoFrame) {
        let ot = Math.floor(et * $.width), ut = Math.floor(et * $.height);
        u === void 0 && (u = g(ot, ut));
        let Z = S ? g(ot, ut) : u;
        return Z.width = ot, Z.height = ut, Z.getContext("2d").drawImage(R, 0, 0, ot, ut), gt("WebGLRenderer: Texture has been resized from (" + $.width + "x" + $.height + ") to (" + ot + "x" + ut + ")."), Z;
      } else return "data" in R && gt("WebGLRenderer: Image in DataTexture is too big (" + $.width + "x" + $.height + ")."), R;
      return R;
    }
    function M(R) {
      return R.type === Ye && (t.has("OES_texture_float_linear") === false || t.has("EXT_color_buffer_float") === false) ? false : R.generateMipmaps;
    }
    function y(R) {
      s29.generateMipmap(R);
    }
    function E(R) {
      return R.isWebGLCubeRenderTarget ? s29.TEXTURE_CUBE_MAP : R.isWebGL3DRenderTarget ? s29.TEXTURE_3D : R.isWebGLArrayRenderTarget || R.isCompressedArrayTexture ? s29.TEXTURE_2D_ARRAY : s29.TEXTURE_2D;
    }
    function A(R, S, B, et, $, ot = false) {
      if (R !== null) {
        if (s29[R] !== void 0) return s29[R];
        gt("WebGLRenderer: Attempt to use non-existing WebGL internal format '" + R + "'");
      }
      let ut;
      et && (ut = t.get("EXT_texture_norm16"), ut || gt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));
      let Z = S;
      if (S === s29.RED && (B === s29.FLOAT && (Z = s29.R32F), B === s29.HALF_FLOAT && (Z = s29.R16F), B === s29.UNSIGNED_BYTE && (Z = s29.R8), B === s29.UNSIGNED_SHORT && ut && (Z = ut.R16_EXT), B === s29.SHORT && ut && (Z = ut.R16_SNORM_EXT)), S === s29.RED_INTEGER && (B === s29.UNSIGNED_BYTE && (Z = s29.R8UI), B === s29.UNSIGNED_SHORT && (Z = s29.R16UI), B === s29.UNSIGNED_INT && (Z = s29.R32UI), B === s29.BYTE && (Z = s29.R8I), B === s29.SHORT && (Z = s29.R16I), B === s29.INT && (Z = s29.R32I)), S === s29.RG && (B === s29.FLOAT && (Z = s29.RG32F), B === s29.HALF_FLOAT && (Z = s29.RG16F), B === s29.UNSIGNED_BYTE && (Z = s29.RG8), B === s29.UNSIGNED_SHORT && ut && (Z = ut.RG16_EXT), B === s29.SHORT && ut && (Z = ut.RG16_SNORM_EXT)), S === s29.RG_INTEGER && (B === s29.UNSIGNED_BYTE && (Z = s29.RG8UI), B === s29.UNSIGNED_SHORT && (Z = s29.RG16UI), B === s29.UNSIGNED_INT && (Z = s29.RG32UI), B === s29.BYTE && (Z = s29.RG8I), B === s29.SHORT && (Z = s29.RG16I), B === s29.INT && (Z = s29.RG32I)), S === s29.RGB_INTEGER && (B === s29.UNSIGNED_BYTE && (Z = s29.RGB8UI), B === s29.UNSIGNED_SHORT && (Z = s29.RGB16UI), B === s29.UNSIGNED_INT && (Z = s29.RGB32UI), B === s29.BYTE && (Z = s29.RGB8I), B === s29.SHORT && (Z = s29.RGB16I), B === s29.INT && (Z = s29.RGB32I)), S === s29.RGBA_INTEGER && (B === s29.UNSIGNED_BYTE && (Z = s29.RGBA8UI), B === s29.UNSIGNED_SHORT && (Z = s29.RGBA16UI), B === s29.UNSIGNED_INT && (Z = s29.RGBA32UI), B === s29.BYTE && (Z = s29.RGBA8I), B === s29.SHORT && (Z = s29.RGBA16I), B === s29.INT && (Z = s29.RGBA32I)), S === s29.RGB && (B === s29.UNSIGNED_SHORT && ut && (Z = ut.RGB16_EXT), B === s29.SHORT && ut && (Z = ut.RGB16_SNORM_EXT), B === s29.UNSIGNED_INT_5_9_9_9_REV && (Z = s29.RGB9_E5), B === s29.UNSIGNED_INT_10F_11F_11F_REV && (Z = s29.R11F_G11F_B10F)), S === s29.RGBA) {
        let J = ot ? _r : ne.getTransfer($);
        B === s29.FLOAT && (Z = s29.RGBA32F), B === s29.HALF_FLOAT && (Z = s29.RGBA16F), B === s29.UNSIGNED_BYTE && (Z = J === he ? s29.SRGB8_ALPHA8 : s29.RGBA8), B === s29.UNSIGNED_SHORT && ut && (Z = ut.RGBA16_EXT), B === s29.SHORT && ut && (Z = ut.RGBA16_SNORM_EXT), B === s29.UNSIGNED_SHORT_4_4_4_4 && (Z = s29.RGBA4), B === s29.UNSIGNED_SHORT_5_5_5_1 && (Z = s29.RGB5_A1);
      }
      return (Z === s29.R16F || Z === s29.R32F || Z === s29.RG16F || Z === s29.RG32F || Z === s29.RGBA16F || Z === s29.RGBA32F) && t.get("EXT_color_buffer_float"), Z;
    }
    function _(R, S) {
      let B;
      return R ? S === null || S === gn || S === ji ? B = s29.DEPTH24_STENCIL8 : S === Ye ? B = s29.DEPTH32F_STENCIL8 : S === Xs && (B = s29.DEPTH24_STENCIL8, gt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")) : S === null || S === gn || S === ji ? B = s29.DEPTH_COMPONENT24 : S === Ye ? B = s29.DEPTH_COMPONENT32F : S === Xs && (B = s29.DEPTH_COMPONENT16), B;
    }
    function b(R, S) {
      return M(R) === true || R.isFramebufferTexture && R.minFilter !== _e && R.minFilter !== Me ? Math.log2(Math.max(S.width, S.height)) + 1 : R.mipmaps.length > 0 ? R.mipmaps.length : R.isCompressedTexture && Array.isArray(R.image) ? S.mipmaps.length : 1;
    }
    function I(R) {
      let S = new WeakRef(R);
      n.get(R).__ref = S, p.add(S), x.register(R, S, S);
    }
    function w(R) {
      let S = n.get(R).__ref;
      S !== void 0 && (p.delete(S), x.unregister(S));
    }
    function L(R) {
      U(R.target);
    }
    function F(R) {
      O(R.target);
    }
    function U(R) {
      R.removeEventListener("dispose", L), w(R), q(R), R.isVideoTexture && h.delete(R), R.isHTMLTexture && d.delete(R);
    }
    function O(R) {
      R.removeEventListener("dispose", F), w(R), Q(R);
    }
    function G() {
      for (let R of p) {
        let S = R.deref();
        S !== void 0 && (S.isRenderTarget === true ? O(S) : U(S));
      }
      p.clear(), d.clear();
    }
    function q(R) {
      let S = n.get(R);
      if (S.__webglInit === void 0) return;
      let B = R.source, et = f.get(B);
      if (et) {
        let $ = et[S.__cacheKey];
        $.usedTimes--, $.usedTimes === 0 && V(R), Object.keys(et).length === 0 && f.delete(B);
      }
      n.remove(R);
    }
    function V(R) {
      let S = n.get(R);
      s29.deleteTexture(S.__webglTexture);
      let B = R.source, et = f.get(B);
      delete et[S.__cacheKey], a.memory.textures--;
    }
    function Q(R) {
      let S = n.get(R);
      S.__depthDisposeCallback && S.__depthDisposeCallback();
      let B = R.depthTexture;
      if (B && B.renderTarget === R && U(B), R.isWebGLCubeRenderTarget) for (let $ = 0; $ < 6; $++) {
        if (Array.isArray(S.__webglFramebuffer[$])) for (let ot = 0; ot < S.__webglFramebuffer[$].length; ot++) s29.deleteFramebuffer(S.__webglFramebuffer[$][ot]);
        else s29.deleteFramebuffer(S.__webglFramebuffer[$]);
        S.__webglDepthbuffer && s29.deleteRenderbuffer(S.__webglDepthbuffer[$]);
      }
      else {
        if (Array.isArray(S.__webglFramebuffer)) for (let $ = 0; $ < S.__webglFramebuffer.length; $++) s29.deleteFramebuffer(S.__webglFramebuffer[$]);
        else s29.deleteFramebuffer(S.__webglFramebuffer);
        if (S.__webglDepthbuffer && s29.deleteRenderbuffer(S.__webglDepthbuffer), S.__webglMultisampledFramebuffer && s29.deleteFramebuffer(S.__webglMultisampledFramebuffer), S.__webglColorRenderbuffer) for (let $ = 0; $ < S.__webglColorRenderbuffer.length; $++) S.__webglColorRenderbuffer[$] && s29.deleteRenderbuffer(S.__webglColorRenderbuffer[$]);
        S.__webglDepthRenderbuffer && s29.deleteRenderbuffer(S.__webglDepthRenderbuffer);
      }
      let et = R.textures;
      for (let $ = 0, ot = et.length; $ < ot; $++) {
        let ut = n.get(et[$]);
        ut.__webglTexture && (s29.deleteTexture(ut.__webglTexture), a.memory.textures--), n.remove(et[$]);
      }
      n.remove(R);
    }
    let W = 0;
    function j() {
      W = 0;
    }
    function ht() {
      return W;
    }
    function Tt(R) {
      W = R;
    }
    function qt() {
      let R = W;
      return R >= i.maxTextures && gt("WebGLTextures: Trying to use " + (R + 1) + " texture units while this GPU supports only " + i.maxTextures), W += 1, R;
    }
    function Y(R) {
      let S = [];
      return S.push(R.wrapS), S.push(R.wrapT), S.push(R.wrapR || 0), S.push(R.magFilter), S.push(R.minFilter), S.push(R.anisotropy), S.push(R.internalFormat), S.push(R.format), S.push(R.type), S.push(R.generateMipmaps), S.push(R.mipmapsAutoUpdate), S.push(R.premultiplyAlpha), S.push(R.flipY), S.push(R.unpackAlignment), S.push(R.colorSpace), S.join();
    }
    function _t(R, S) {
      let B = n.get(R);
      if (R.isVideoTexture && Se(R), R.isRenderTargetTexture === false && R.isExternalTexture !== true && R.version > 0 && B.__version !== R.version) {
        let et = R.image;
        if (et === null) gt("WebGLRenderer: Texture marked for update but no image data found.");
        else if (et.complete === false) gt("WebGLRenderer: Texture marked for update but image is incomplete");
        else {
          rt(B, R, S);
          return;
        }
      } else R.isExternalTexture && (B.__webglTexture = R.sourceTexture ? R.sourceTexture : null);
      e.bindTexture(s29.TEXTURE_2D, B.__webglTexture, s29.TEXTURE0 + S);
    }
    function wt(R, S) {
      let B = n.get(R);
      if (R.isRenderTargetTexture === false && R.version > 0 && B.__version !== R.version) {
        rt(B, R, S);
        return;
      } else R.isExternalTexture && (B.__webglTexture = R.sourceTexture ? R.sourceTexture : null);
      e.bindTexture(s29.TEXTURE_2D_ARRAY, B.__webglTexture, s29.TEXTURE0 + S);
    }
    function Ft(R, S) {
      let B = n.get(R);
      if (R.isRenderTargetTexture === false && R.version > 0 && B.__version !== R.version) {
        rt(B, R, S);
        return;
      }
      e.bindTexture(s29.TEXTURE_3D, B.__webglTexture, s29.TEXTURE0 + S);
    }
    function xt(R, S) {
      let B = n.get(R);
      if (R.version > 0 && B.__version !== R.version) {
        Et(B, R, S);
        return;
      }
      e.bindTexture(s29.TEXTURE_CUBE_MAP, B.__webglTexture, s29.TEXTURE0 + S);
    }
    let Ot = { [dr]: s29.REPEAT, [nn]: s29.CLAMP_TO_EDGE, [fr]: s29.MIRRORED_REPEAT }, xe = { [_e]: s29.NEAREST, [jr]: s29.NEAREST_MIPMAP_NEAREST, [Cl]: s29.NEAREST_MIPMAP_LINEAR, [Me]: s29.LINEAR, [zu]: s29.LINEAR_MIPMAP_NEAREST, [ai]: s29.LINEAR_MIPMAP_LINEAR }, Bt = { [bp]: s29.NEVER, [Ju]: s29.ALWAYS, [Tp]: s29.LESS, [Yu]: s29.LEQUAL, [Ap]: s29.EQUAL, [Zu]: s29.GEQUAL, [Ep]: s29.GREATER, [wp]: s29.NOTEQUAL };
    function Qt(R, S) {
      let B = S.magFilter, et = S.minFilter;
      if (S.type === Ye && S.format !== Bn && S.format !== Hn && t.has("OES_texture_float_linear") === false && ((B !== _e || et !== _e && et !== jr) && qe("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering."), B = _e, et = et !== _e && et !== Me && S.mipmaps.length > 0 ? jr : _e), s29.texParameteri(R, s29.TEXTURE_WRAP_S, Ot[S.wrapS]), s29.texParameteri(R, s29.TEXTURE_WRAP_T, Ot[S.wrapT]), (R === s29.TEXTURE_3D || R === s29.TEXTURE_2D_ARRAY) && s29.texParameteri(R, s29.TEXTURE_WRAP_R, Ot[S.wrapR]), s29.texParameteri(R, s29.TEXTURE_MAG_FILTER, xe[B]), s29.texParameteri(R, s29.TEXTURE_MIN_FILTER, xe[et]), S.compareFunction && (s29.texParameteri(R, s29.TEXTURE_COMPARE_MODE, s29.COMPARE_REF_TO_TEXTURE), s29.texParameteri(R, s29.TEXTURE_COMPARE_FUNC, Bt[S.compareFunction])), t.has("EXT_texture_filter_anisotropic") === true) {
        if (S.magFilter === _e || S.minFilter !== Cl && S.minFilter !== ai || S.type === Ye && t.has("OES_texture_float_linear") === false) return;
        if (S.anisotropy > 1 || n.get(S).__currentAnisotropy) {
          let $ = t.get("EXT_texture_filter_anisotropic");
          s29.texParameterf(R, $.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(S.anisotropy, i.getMaxAnisotropy())), n.get(S).__currentAnisotropy = S.anisotropy;
        }
      }
    }
    function re(R, S) {
      let B = false;
      R.__webglInit === void 0 && (R.__webglInit = true, S.addEventListener("dispose", L), I(S));
      let et = S.source, $ = f.get(et);
      $ === void 0 && ($ = {}, f.set(et, $));
      let ot = Y(S);
      if (ot !== R.__cacheKey) {
        $[ot] === void 0 && ($[ot] = { texture: s29.createTexture(), usedTimes: 0 }, a.memory.textures++, B = true), $[ot].usedTimes++;
        let ut = $[R.__cacheKey];
        ut !== void 0 && ($[R.__cacheKey].usedTimes--, ut.usedTimes === 0 && V(S)), R.__cacheKey = ot, R.__webglTexture = $[ot].texture;
      }
      return B;
    }
    function K(R, S, B) {
      return Math.floor(Math.floor(R / B) / S);
    }
    function lt(R, S, B, et) {
      let ot = R.updateRanges;
      if (ot.length === 0) e.texSubImage2D(s29.TEXTURE_2D, 0, 0, 0, S.width, S.height, B, et, S.data);
      else {
        ot.sort((Rt, P) => Rt.start - P.start);
        let ut = 0;
        for (let Rt = 1; Rt < ot.length; Rt++) {
          let P = ot[ut], X = ot[Rt], nt = P.start + P.count, st = K(X.start, S.width, 4), mt = K(P.start, S.width, 4);
          X.start <= nt + 1 && st === mt && K(X.start + X.count - 1, S.width, 4) === st ? P.count = Math.max(P.count, X.start + X.count - P.start) : (++ut, ot[ut] = X);
        }
        ot.length = ut + 1;
        let Z = e.getParameter(s29.UNPACK_ROW_LENGTH), J = e.getParameter(s29.UNPACK_SKIP_PIXELS), ct = e.getParameter(s29.UNPACK_SKIP_ROWS);
        e.pixelStorei(s29.UNPACK_ROW_LENGTH, S.width);
        for (let Rt = 0, P = ot.length; Rt < P; Rt++) {
          let X = ot[Rt], nt = Math.floor(X.start / 4), st = Math.ceil(X.count / 4), mt = nt % S.width, vt = Math.floor(nt / S.width), Vt = st, it = 1;
          e.pixelStorei(s29.UNPACK_SKIP_PIXELS, mt), e.pixelStorei(s29.UNPACK_SKIP_ROWS, vt), e.texSubImage2D(s29.TEXTURE_2D, 0, mt, vt, Vt, it, B, et, S.data);
        }
        R.clearUpdateRanges(), e.pixelStorei(s29.UNPACK_ROW_LENGTH, Z), e.pixelStorei(s29.UNPACK_SKIP_PIXELS, J), e.pixelStorei(s29.UNPACK_SKIP_ROWS, ct);
      }
    }
    function rt(R, S, B) {
      let et = s29.TEXTURE_2D;
      (S.isDataArrayTexture || S.isCompressedArrayTexture) && (et = s29.TEXTURE_2D_ARRAY), S.isData3DTexture && (et = s29.TEXTURE_3D);
      let $ = re(R, S), ot = S.source;
      e.bindTexture(et, R.__webglTexture, s29.TEXTURE0 + B);
      let ut = n.get(ot);
      if (ot.version !== ut.__version || $ === true) {
        if (e.activeTexture(s29.TEXTURE0 + B), (typeof ImageBitmap < "u" && S.image instanceof ImageBitmap) === false) {
          let it = ne.getPrimaries(ne.workingColorSpace), Jt = S.colorSpace === li ? null : ne.getPrimaries(S.colorSpace), Dt = S.colorSpace === li || it === Jt ? s29.NONE : s29.BROWSER_DEFAULT_WEBGL;
          e.pixelStorei(s29.UNPACK_FLIP_Y_WEBGL, S.flipY), e.pixelStorei(s29.UNPACK_PREMULTIPLY_ALPHA_WEBGL, S.premultiplyAlpha), e.pixelStorei(s29.UNPACK_COLORSPACE_CONVERSION_WEBGL, Dt);
        }
        e.pixelStorei(s29.UNPACK_ALIGNMENT, S.unpackAlignment);
        let J = v(S.image, false, i.maxTextureSize);
        J = zt(S, J);
        let ct = r.convert(S.format, S.colorSpace), Rt = r.convert(S.type), P = A(S.internalFormat, ct, Rt, S.normalized, S.colorSpace, S.isVideoTexture);
        Qt(et, S);
        let X, nt = S.mipmaps, st = S.isVideoTexture !== true, mt = ut.__version === void 0 || $ === true, vt = ot.dataReady, Vt = b(S, J);
        if (S.isDepthTexture) P = _(S.format === Hn, S.type), mt && (st ? e.texStorage2D(s29.TEXTURE_2D, 1, P, J.width, J.height) : e.texImage2D(s29.TEXTURE_2D, 0, P, J.width, J.height, 0, ct, Rt, null));
        else if (S.isDataTexture) if (nt.length > 0) {
          st && mt && e.texStorage2D(s29.TEXTURE_2D, Vt, P, nt[0].width, nt[0].height);
          for (let it = 0, Jt = nt.length; it < Jt; it++) X = nt[it], st ? vt && e.texSubImage2D(s29.TEXTURE_2D, it, 0, 0, X.width, X.height, ct, Rt, X.data) : e.texImage2D(s29.TEXTURE_2D, it, P, X.width, X.height, 0, ct, Rt, X.data);
          S.generateMipmaps = false;
        } else st ? (mt && e.texStorage2D(s29.TEXTURE_2D, Vt, P, J.width, J.height), vt && lt(S, J, ct, Rt)) : e.texImage2D(s29.TEXTURE_2D, 0, P, J.width, J.height, 0, ct, Rt, J.data);
        else if (S.isCompressedTexture) if (S.isCompressedArrayTexture) {
          st && mt && e.texStorage3D(s29.TEXTURE_2D_ARRAY, Vt, P, nt[0].width, nt[0].height, J.depth);
          for (let it = 0, Jt = nt.length; it < Jt; it++) if (X = nt[it], S.format !== rn) if (ct !== null) if (st) {
            if (vt) if (S.layerUpdates.size > 0) {
              let Dt = mc(X.width, X.height, S.format, S.type);
              for (let yt of S.layerUpdates) {
                let $t = X.data.subarray(yt * Dt / X.data.BYTES_PER_ELEMENT, (yt + 1) * Dt / X.data.BYTES_PER_ELEMENT);
                e.compressedTexSubImage3D(s29.TEXTURE_2D_ARRAY, it, 0, 0, yt, X.width, X.height, 1, ct, $t);
              }
            } else e.compressedTexSubImage3D(s29.TEXTURE_2D_ARRAY, it, 0, 0, 0, X.width, X.height, J.depth, ct, X.data);
          } else e.compressedTexImage3D(s29.TEXTURE_2D_ARRAY, it, P, X.width, X.height, J.depth, 0, X.data, 0, 0);
          else gt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");
          else st ? vt && e.texSubImage3D(s29.TEXTURE_2D_ARRAY, it, 0, 0, 0, X.width, X.height, J.depth, ct, Rt, X.data) : e.texImage3D(s29.TEXTURE_2D_ARRAY, it, P, X.width, X.height, J.depth, 0, ct, Rt, X.data);
          S.layerUpdates.size > 0 && S.clearLayerUpdates();
        } else {
          st && mt && e.texStorage2D(s29.TEXTURE_2D, Vt, P, nt[0].width, nt[0].height);
          for (let it = 0, Jt = nt.length; it < Jt; it++) X = nt[it], S.format !== rn ? ct !== null ? st ? vt && e.compressedTexSubImage2D(s29.TEXTURE_2D, it, 0, 0, X.width, X.height, ct, X.data) : e.compressedTexImage2D(s29.TEXTURE_2D, it, P, X.width, X.height, 0, X.data) : gt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()") : st ? vt && e.texSubImage2D(s29.TEXTURE_2D, it, 0, 0, X.width, X.height, ct, Rt, X.data) : e.texImage2D(s29.TEXTURE_2D, it, P, X.width, X.height, 0, ct, Rt, X.data);
        }
        else if (S.isDataArrayTexture) if (st) {
          if (mt && e.texStorage3D(s29.TEXTURE_2D_ARRAY, Vt, P, J.width, J.height, J.depth), vt) if (S.layerUpdates.size > 0) {
            let it = mc(J.width, J.height, S.format, S.type);
            for (let Jt of S.layerUpdates) {
              let Dt = J.data.subarray(Jt * it / J.data.BYTES_PER_ELEMENT, (Jt + 1) * it / J.data.BYTES_PER_ELEMENT);
              e.texSubImage3D(s29.TEXTURE_2D_ARRAY, 0, 0, 0, Jt, J.width, J.height, 1, ct, Rt, Dt);
            }
            S.clearLayerUpdates();
          } else e.texSubImage3D(s29.TEXTURE_2D_ARRAY, 0, 0, 0, 0, J.width, J.height, J.depth, ct, Rt, J.data);
        } else e.texImage3D(s29.TEXTURE_2D_ARRAY, 0, P, J.width, J.height, J.depth, 0, ct, Rt, J.data);
        else if (S.isData3DTexture) st ? (mt && e.texStorage3D(s29.TEXTURE_3D, Vt, P, J.width, J.height, J.depth), vt && e.texSubImage3D(s29.TEXTURE_3D, 0, 0, 0, 0, J.width, J.height, J.depth, ct, Rt, J.data)) : e.texImage3D(s29.TEXTURE_3D, 0, P, J.width, J.height, J.depth, 0, ct, Rt, J.data);
        else if (S.isFramebufferTexture) {
          if (mt) if (st) e.texStorage2D(s29.TEXTURE_2D, Vt, P, J.width, J.height);
          else {
            let it = J.width, Jt = J.height;
            for (let Dt = 0; Dt < Vt; Dt++) e.texImage2D(s29.TEXTURE_2D, Dt, P, it, Jt, 0, ct, Rt, null), it >>= 1, Jt >>= 1;
          }
        } else if (S.isHTMLTexture) {
          if (typeof s29.texElementSubImage2D == "function") {
            let it = s29.canvas;
            if (it.getAttribute("content") !== "drawable" && it.setAttribute("content", "drawable"), J.hasAttribute("drawable") || J.setAttribute("drawable", ""), J.parentNode !== it) {
              it.appendChild(J), d.add(S), it.onpaint = ($t) => {
                let Re = $t.changedElements;
                for (let xn of d) Re.includes(xn.image) && (xn.needsUpdate = true);
              }, it.requestPaint();
              return;
            }
            let Jt;
            try {
              Jt = it.getElementImageDefaultSize(J);
            } catch ($t) {
              if ($t.name !== "InvalidStateError") throw $t;
              it.requestPaint();
              return;
            }
            let Dt = Math.ceil(Jt.width), yt = Math.ceil(Jt.height);
            if (Dt === 0 || yt === 0) return;
            (mt || R.__width !== Dt || R.__height !== yt) && (e.texImage2D(s29.TEXTURE_2D, 0, s29.RGBA8, Dt, yt, 0, s29.RGBA, s29.UNSIGNED_BYTE, null), R.__width = Dt, R.__height = yt), s29.texElementSubImage2D(s29.TEXTURE_2D, 0, 0, 0, J, { width: Dt, height: yt }), s29.texParameteri(s29.TEXTURE_2D, s29.TEXTURE_MIN_FILTER, s29.LINEAR), s29.texParameteri(s29.TEXTURE_2D, s29.TEXTURE_WRAP_S, s29.CLAMP_TO_EDGE), s29.texParameteri(s29.TEXTURE_2D, s29.TEXTURE_WRAP_T, s29.CLAMP_TO_EDGE);
          }
        } else if (nt.length > 0) {
          if (st && mt) {
            let it = Ht(nt[0]);
            e.texStorage2D(s29.TEXTURE_2D, Vt, P, it.width, it.height);
          }
          for (let it = 0, Jt = nt.length; it < Jt; it++) X = nt[it], st ? vt && e.texSubImage2D(s29.TEXTURE_2D, it, 0, 0, ct, Rt, X) : e.texImage2D(s29.TEXTURE_2D, it, P, ct, Rt, X);
          S.generateMipmaps = false;
        } else if (st) {
          if (mt) {
            let it = Ht(J);
            e.texStorage2D(s29.TEXTURE_2D, Vt, P, it.width, it.height);
          }
          vt && e.texSubImage2D(s29.TEXTURE_2D, 0, 0, 0, ct, Rt, J);
        } else e.texImage2D(s29.TEXTURE_2D, 0, P, ct, Rt, J);
        M(S) && S.mipmapsAutoUpdate === true && y(et), ut.__version = ot.version, S.onUpdate && S.onUpdate(S);
      }
      R.__version = S.version;
    }
    function Et(R, S, B) {
      if (S.image.length !== 6) return;
      let et = re(R, S), $ = S.source;
      e.bindTexture(s29.TEXTURE_CUBE_MAP, R.__webglTexture, s29.TEXTURE0 + B);
      let ot = n.get($);
      if ($.version !== ot.__version || et === true) {
        e.activeTexture(s29.TEXTURE0 + B);
        let ut = ne.getPrimaries(ne.workingColorSpace), Z = S.colorSpace === li ? null : ne.getPrimaries(S.colorSpace), J = S.colorSpace === li || ut === Z ? s29.NONE : s29.BROWSER_DEFAULT_WEBGL;
        e.pixelStorei(s29.UNPACK_FLIP_Y_WEBGL, S.flipY), e.pixelStorei(s29.UNPACK_PREMULTIPLY_ALPHA_WEBGL, S.premultiplyAlpha), e.pixelStorei(s29.UNPACK_ALIGNMENT, S.unpackAlignment), e.pixelStorei(s29.UNPACK_COLORSPACE_CONVERSION_WEBGL, J);
        let ct = S.isCompressedTexture || S.image[0].isCompressedTexture, Rt = S.image[0] && S.image[0].isDataTexture, P = [];
        for (let yt = 0; yt < 6; yt++) !ct && !Rt ? P[yt] = v(S.image[yt], true, i.maxCubemapSize) : P[yt] = Rt ? S.image[yt].image : S.image[yt], P[yt] = zt(S, P[yt]);
        let X = P[0], nt = r.convert(S.format, S.colorSpace), st = r.convert(S.type), mt = A(S.internalFormat, nt, st, S.normalized, S.colorSpace), vt = S.isVideoTexture !== true, Vt = ot.__version === void 0 || et === true, it = $.dataReady, Jt = b(S, X);
        Qt(s29.TEXTURE_CUBE_MAP, S);
        let Dt;
        if (S.isDepthTexture) {
          if (mt = _(S.format === Hn, S.type), Vt) if (vt) e.texStorage2D(s29.TEXTURE_CUBE_MAP, 1, mt, X.width, X.height);
          else for (let yt = 0; yt < 6; yt++) e.texImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, 0, mt, X.width, X.height, 0, nt, st, null);
        } else if (ct) {
          vt && Vt && e.texStorage2D(s29.TEXTURE_CUBE_MAP, Jt, mt, X.width, X.height);
          for (let yt = 0; yt < 6; yt++) {
            Dt = P[yt].mipmaps;
            for (let $t = 0; $t < Dt.length; $t++) {
              let Re = Dt[$t];
              S.format !== rn ? nt !== null ? vt ? it && e.compressedTexSubImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, $t, 0, 0, Re.width, Re.height, nt, Re.data) : e.compressedTexImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, $t, mt, Re.width, Re.height, 0, Re.data) : gt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()") : vt ? it && e.texSubImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, $t, 0, 0, Re.width, Re.height, nt, st, Re.data) : e.texImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, $t, mt, Re.width, Re.height, 0, nt, st, Re.data);
            }
          }
        } else {
          if (Dt = S.mipmaps, vt && Vt) {
            Dt.length > 0 && Jt++;
            let yt = Ht(P[0]);
            e.texStorage2D(s29.TEXTURE_CUBE_MAP, Jt, mt, yt.width, yt.height);
          }
          for (let yt = 0; yt < 6; yt++) if (Rt) {
            vt ? it && e.texSubImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, 0, 0, 0, P[yt].width, P[yt].height, nt, st, P[yt].data) : e.texImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, 0, mt, P[yt].width, P[yt].height, 0, nt, st, P[yt].data);
            for (let $t = 0; $t < Dt.length; $t++) {
              let xn = Dt[$t].image[yt].image;
              vt ? it && e.texSubImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, $t + 1, 0, 0, xn.width, xn.height, nt, st, xn.data) : e.texImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, $t + 1, mt, xn.width, xn.height, 0, nt, st, xn.data);
            }
          } else {
            vt ? it && e.texSubImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, 0, 0, 0, nt, st, P[yt]) : e.texImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, 0, mt, nt, st, P[yt]);
            for (let $t = 0; $t < Dt.length; $t++) {
              let Re = Dt[$t];
              vt ? it && e.texSubImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, $t + 1, 0, 0, nt, st, Re.image[yt]) : e.texImage2D(s29.TEXTURE_CUBE_MAP_POSITIVE_X + yt, $t + 1, mt, nt, st, Re.image[yt]);
            }
          }
        }
        M(S) && S.mipmapsAutoUpdate === true && y(s29.TEXTURE_CUBE_MAP), ot.__version = $.version, S.onUpdate && S.onUpdate(S);
      }
      R.__version = S.version;
    }
    function pt(R, S, B, et, $, ot) {
      let ut = r.convert(B.format, B.colorSpace), Z = r.convert(B.type), J = A(B.internalFormat, ut, Z, B.normalized, B.colorSpace), ct = n.get(S), Rt = n.get(B);
      if (Rt.__renderTarget = S, !ct.__hasExternalTextures) {
        let P = Math.max(1, S.width >> ot), X = Math.max(1, S.height >> ot);
        $ === s29.TEXTURE_3D || $ === s29.TEXTURE_2D_ARRAY ? e.texImage3D($, ot, J, P, X, S.depth, 0, ut, Z, null) : e.texImage2D($, ot, J, P, X, 0, ut, Z, null);
      }
      e.bindFramebuffer(s29.FRAMEBUFFER, R), at(S) ? o.framebufferTexture2DMultisampleEXT(s29.FRAMEBUFFER, et, $, Rt.__webglTexture, 0, fe(S)) : ($ === s29.TEXTURE_2D || $ >= s29.TEXTURE_CUBE_MAP_POSITIVE_X && $ <= s29.TEXTURE_CUBE_MAP_NEGATIVE_Z) && s29.framebufferTexture2D(s29.FRAMEBUFFER, et, $, Rt.__webglTexture, ot), e.bindFramebuffer(s29.FRAMEBUFFER, null);
    }
    function Yt(R, S, B) {
      if (s29.bindRenderbuffer(s29.RENDERBUFFER, R), S.depthBuffer) {
        let et = S.depthTexture, $ = et && et.isDepthTexture ? et.type : null, ot = _(S.stencilBuffer, $), ut = S.stencilBuffer ? s29.DEPTH_STENCIL_ATTACHMENT : s29.DEPTH_ATTACHMENT;
        at(S) ? o.renderbufferStorageMultisampleEXT(s29.RENDERBUFFER, fe(S), ot, S.width, S.height) : B ? s29.renderbufferStorageMultisample(s29.RENDERBUFFER, fe(S), ot, S.width, S.height) : s29.renderbufferStorage(s29.RENDERBUFFER, ot, S.width, S.height), s29.framebufferRenderbuffer(s29.FRAMEBUFFER, ut, s29.RENDERBUFFER, R);
      } else {
        let et = S.textures;
        for (let $ = 0; $ < et.length; $++) {
          let ot = et[$], ut = r.convert(ot.format, ot.colorSpace), Z = r.convert(ot.type), J = A(ot.internalFormat, ut, Z, ot.normalized, ot.colorSpace);
          at(S) ? o.renderbufferStorageMultisampleEXT(s29.RENDERBUFFER, fe(S), J, S.width, S.height) : B ? s29.renderbufferStorageMultisample(s29.RENDERBUFFER, fe(S), J, S.width, S.height) : s29.renderbufferStorage(s29.RENDERBUFFER, J, S.width, S.height);
        }
      }
      s29.bindRenderbuffer(s29.RENDERBUFFER, null);
    }
    function Nt(R, S, B) {
      let et = S.isWebGLCubeRenderTarget === true;
      if (e.bindFramebuffer(s29.FRAMEBUFFER, R), !(S.depthTexture && S.depthTexture.isDepthTexture)) throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");
      let $ = n.get(S.depthTexture);
      $.__renderTarget = S;
      let ot = et ? S.depthTexture.image[0] : S.depthTexture.image;
      (!$.__webglTexture || ot.width !== S.width || ot.height !== S.height) && (ot.width = S.width, ot.height = S.height, S.depthTexture.needsUpdate = true), et ? xt(S.depthTexture, 0) : _t(S.depthTexture, 0);
      let ut = $.__webglTexture, Z = fe(S), J = et ? s29.TEXTURE_CUBE_MAP_POSITIVE_X + B : s29.TEXTURE_2D, ct = S.depthTexture.format === Hn ? s29.DEPTH_STENCIL_ATTACHMENT : s29.DEPTH_ATTACHMENT;
      if (S.depthTexture.format === Bn) at(S) ? o.framebufferTexture2DMultisampleEXT(s29.FRAMEBUFFER, ct, J, ut, 0, Z) : s29.framebufferTexture2D(s29.FRAMEBUFFER, ct, J, ut, 0);
      else if (S.depthTexture.format === Hn) at(S) ? o.framebufferTexture2DMultisampleEXT(s29.FRAMEBUFFER, ct, J, ut, 0, Z) : s29.framebufferTexture2D(s29.FRAMEBUFFER, ct, J, ut, 0);
      else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.");
    }
    function jt(R) {
      let S = n.get(R), B = R.isWebGLCubeRenderTarget === true;
      if (S.__boundDepthTexture !== R.depthTexture) {
        let et = R.depthTexture;
        if (S.__depthDisposeCallback && S.__depthDisposeCallback(), et) {
          let $ = () => {
            delete S.__boundDepthTexture, delete S.__depthDisposeCallback, et.removeEventListener("dispose", $);
          };
          et.addEventListener("dispose", $), S.__depthDisposeCallback = $;
        }
        S.__boundDepthTexture = et;
      }
      if (R.depthTexture && !S.__autoAllocateDepthBuffer) if (B) for (let et = 0; et < 6; et++) Nt(S.__webglFramebuffer[et], R, et);
      else R.texture.mipmaps.length > 0 ? Nt(S.__webglFramebuffer[0], R, 0) : Nt(S.__webglFramebuffer, R, 0);
      else if (B) {
        S.__webglDepthbuffer = [];
        for (let et = 0; et < 6; et++) if (e.bindFramebuffer(s29.FRAMEBUFFER, S.__webglFramebuffer[et]), S.__webglDepthbuffer[et] === void 0) S.__webglDepthbuffer[et] = s29.createRenderbuffer(), Yt(S.__webglDepthbuffer[et], R, false);
        else {
          let $ = R.stencilBuffer ? s29.DEPTH_STENCIL_ATTACHMENT : s29.DEPTH_ATTACHMENT, ot = S.__webglDepthbuffer[et];
          s29.bindRenderbuffer(s29.RENDERBUFFER, ot), s29.framebufferRenderbuffer(s29.FRAMEBUFFER, $, s29.RENDERBUFFER, ot);
        }
      } else if (R.texture.mipmaps.length > 0 ? e.bindFramebuffer(s29.FRAMEBUFFER, S.__webglFramebuffer[0]) : e.bindFramebuffer(s29.FRAMEBUFFER, S.__webglFramebuffer), S.__webglDepthbuffer === void 0) S.__webglDepthbuffer = s29.createRenderbuffer(), Yt(S.__webglDepthbuffer, R, false);
      else {
        let $ = R.stencilBuffer ? s29.DEPTH_STENCIL_ATTACHMENT : s29.DEPTH_ATTACHMENT, ot = S.__webglDepthbuffer;
        s29.bindRenderbuffer(s29.RENDERBUFFER, ot), s29.framebufferRenderbuffer(s29.FRAMEBUFFER, $, s29.RENDERBUFFER, ot);
      }
      e.bindFramebuffer(s29.FRAMEBUFFER, null);
    }
    function ie(R, S, B) {
      let et = n.get(R);
      S !== void 0 && pt(et.__webglFramebuffer, R, R.texture, s29.COLOR_ATTACHMENT0, s29.TEXTURE_2D, 0), B !== void 0 && jt(R);
    }
    function oe(R) {
      let S = R.texture, B = n.get(R), et = n.get(S);
      R.addEventListener("dispose", F), I(R);
      let $ = R.textures, ot = R.isWebGLCubeRenderTarget === true, ut = $.length > 1;
      if (ut || (et.__webglTexture === void 0 && (et.__webglTexture = s29.createTexture()), et.__version = S.version, a.memory.textures++), ot) {
        B.__webglFramebuffer = [];
        for (let Z = 0; Z < 6; Z++) if (S.mipmaps.length > 0) {
          B.__webglFramebuffer[Z] = [];
          for (let J = 0; J < S.mipmaps.length; J++) B.__webglFramebuffer[Z][J] = s29.createFramebuffer();
        } else B.__webglFramebuffer[Z] = s29.createFramebuffer();
      } else {
        if (S.mipmaps.length > 0) {
          B.__webglFramebuffer = [];
          for (let Z = 0; Z < S.mipmaps.length; Z++) B.__webglFramebuffer[Z] = s29.createFramebuffer();
        } else B.__webglFramebuffer = s29.createFramebuffer();
        if (ut) for (let Z = 0, J = $.length; Z < J; Z++) {
          let ct = n.get($[Z]);
          ct.__webglTexture === void 0 && (ct.__webglTexture = s29.createTexture(), a.memory.textures++);
        }
        if (R.samples > 0 && at(R) === false) {
          B.__webglMultisampledFramebuffer = s29.createFramebuffer(), B.__webglColorRenderbuffer = [], e.bindFramebuffer(s29.FRAMEBUFFER, B.__webglMultisampledFramebuffer);
          for (let Z = 0; Z < $.length; Z++) {
            let J = $[Z];
            B.__webglColorRenderbuffer[Z] = s29.createRenderbuffer(), s29.bindRenderbuffer(s29.RENDERBUFFER, B.__webglColorRenderbuffer[Z]);
            let ct = r.convert(J.format, J.colorSpace), Rt = r.convert(J.type), P = A(J.internalFormat, ct, Rt, J.normalized, J.colorSpace, R.isXRRenderTarget === true), X = fe(R);
            s29.renderbufferStorageMultisample(s29.RENDERBUFFER, X, P, R.width, R.height), s29.framebufferRenderbuffer(s29.FRAMEBUFFER, s29.COLOR_ATTACHMENT0 + Z, s29.RENDERBUFFER, B.__webglColorRenderbuffer[Z]);
          }
          s29.bindRenderbuffer(s29.RENDERBUFFER, null), R.depthBuffer && (B.__webglDepthRenderbuffer = s29.createRenderbuffer(), Yt(B.__webglDepthRenderbuffer, R, true)), e.bindFramebuffer(s29.FRAMEBUFFER, null);
        }
      }
      if (ot) {
        e.bindTexture(s29.TEXTURE_CUBE_MAP, et.__webglTexture), Qt(s29.TEXTURE_CUBE_MAP, S);
        for (let Z = 0; Z < 6; Z++) if (S.mipmaps.length > 0) for (let J = 0; J < S.mipmaps.length; J++) pt(B.__webglFramebuffer[Z][J], R, S, s29.COLOR_ATTACHMENT0, s29.TEXTURE_CUBE_MAP_POSITIVE_X + Z, J);
        else pt(B.__webglFramebuffer[Z], R, S, s29.COLOR_ATTACHMENT0, s29.TEXTURE_CUBE_MAP_POSITIVE_X + Z, 0);
        M(S) ? y(s29.TEXTURE_CUBE_MAP) : S.mipmaps.length > 0 && s29.texParameteri(s29.TEXTURE_CUBE_MAP, s29.TEXTURE_MAX_LEVEL, S.mipmaps.length - 1), e.unbindTexture();
      } else if (ut) {
        for (let Z = 0, J = $.length; Z < J; Z++) {
          let ct = $[Z], Rt = n.get(ct), P = s29.TEXTURE_2D;
          (R.isWebGL3DRenderTarget || R.isWebGLArrayRenderTarget) && (P = R.isWebGL3DRenderTarget ? s29.TEXTURE_3D : s29.TEXTURE_2D_ARRAY), e.bindTexture(P, Rt.__webglTexture), Qt(P, ct), pt(B.__webglFramebuffer, R, ct, s29.COLOR_ATTACHMENT0 + Z, P, 0), M(ct) && y(P);
        }
        e.unbindTexture();
      } else {
        let Z = s29.TEXTURE_2D;
        if ((R.isWebGL3DRenderTarget || R.isWebGLArrayRenderTarget) && (Z = R.isWebGL3DRenderTarget ? s29.TEXTURE_3D : s29.TEXTURE_2D_ARRAY), e.bindTexture(Z, et.__webglTexture), Qt(Z, S), S.mipmaps.length > 0) for (let J = 0; J < S.mipmaps.length; J++) pt(B.__webglFramebuffer[J], R, S, s29.COLOR_ATTACHMENT0, Z, J);
        else pt(B.__webglFramebuffer, R, S, s29.COLOR_ATTACHMENT0, Z, 0);
        M(S) ? y(Z) : S.mipmaps.length > 0 && s29.texParameteri(Z, s29.TEXTURE_MAX_LEVEL, S.mipmaps.length - 1), e.unbindTexture();
      }
      R.depthBuffer && jt(R);
    }
    function N(R) {
      let S = R.textures;
      for (let B = 0, et = S.length; B < et; B++) {
        let $ = S[B];
        if (M($) && $.mipmapsAutoUpdate === true) {
          let ot = E(R), ut = n.get($).__webglTexture;
          e.bindTexture(ot, ut), y(ot), e.unbindTexture();
        }
      }
    }
    let we = [];
    function te(R) {
      if (R.samples > 0) {
        if (at(R) === false) {
          let S = R.textures, B = R.width, et = R.height, $ = s29.COLOR_BUFFER_BIT, ot = R.stencilBuffer ? s29.DEPTH_STENCIL_ATTACHMENT : s29.DEPTH_ATTACHMENT, ut = n.get(R), Z = S.length > 1;
          if (Z) for (let ct = 0; ct < S.length; ct++) e.bindFramebuffer(s29.FRAMEBUFFER, ut.__webglMultisampledFramebuffer), s29.framebufferRenderbuffer(s29.FRAMEBUFFER, s29.COLOR_ATTACHMENT0 + ct, s29.RENDERBUFFER, null), e.bindFramebuffer(s29.FRAMEBUFFER, ut.__webglFramebuffer), s29.framebufferTexture2D(s29.DRAW_FRAMEBUFFER, s29.COLOR_ATTACHMENT0 + ct, s29.TEXTURE_2D, null, 0);
          e.bindFramebuffer(s29.READ_FRAMEBUFFER, ut.__webglMultisampledFramebuffer), R.texture.mipmaps.length > 0 ? e.bindFramebuffer(s29.DRAW_FRAMEBUFFER, ut.__webglFramebuffer[0]) : e.bindFramebuffer(s29.DRAW_FRAMEBUFFER, ut.__webglFramebuffer);
          for (let ct = 0; ct < S.length; ct++) {
            if (R.resolveDepthBuffer && (R.depthBuffer && ($ |= s29.DEPTH_BUFFER_BIT), R.stencilBuffer && R.resolveStencilBuffer && ($ |= s29.STENCIL_BUFFER_BIT)), Z) {
              s29.framebufferRenderbuffer(s29.READ_FRAMEBUFFER, s29.COLOR_ATTACHMENT0, s29.RENDERBUFFER, ut.__webglColorRenderbuffer[ct]);
              let Rt = n.get(S[ct]).__webglTexture;
              s29.framebufferTexture2D(s29.DRAW_FRAMEBUFFER, s29.COLOR_ATTACHMENT0, s29.TEXTURE_2D, Rt, 0);
            }
            s29.blitFramebuffer(0, 0, B, et, 0, 0, B, et, $, s29.NEAREST), l === true && (we.length = 0, we.push(s29.COLOR_ATTACHMENT0 + ct), R.depthBuffer && R.storeMultisampledDepthBuffer === false && we.push(ot), s29.invalidateFramebuffer(s29.READ_FRAMEBUFFER, we));
          }
          if (e.bindFramebuffer(s29.READ_FRAMEBUFFER, null), e.bindFramebuffer(s29.DRAW_FRAMEBUFFER, null), Z) for (let ct = 0; ct < S.length; ct++) {
            e.bindFramebuffer(s29.FRAMEBUFFER, ut.__webglMultisampledFramebuffer), s29.framebufferRenderbuffer(s29.FRAMEBUFFER, s29.COLOR_ATTACHMENT0 + ct, s29.RENDERBUFFER, ut.__webglColorRenderbuffer[ct]);
            let Rt = n.get(S[ct]).__webglTexture;
            e.bindFramebuffer(s29.FRAMEBUFFER, ut.__webglFramebuffer), s29.framebufferTexture2D(s29.DRAW_FRAMEBUFFER, s29.COLOR_ATTACHMENT0 + ct, s29.TEXTURE_2D, Rt, 0);
          }
          e.bindFramebuffer(s29.DRAW_FRAMEBUFFER, ut.__webglMultisampledFramebuffer);
        } else if (R.depthBuffer && R.storeMultisampledDepthBuffer === false && l) {
          let S = R.stencilBuffer ? s29.DEPTH_STENCIL_ATTACHMENT : s29.DEPTH_ATTACHMENT;
          s29.invalidateFramebuffer(s29.DRAW_FRAMEBUFFER, [S]);
        }
      }
    }
    function fe(R) {
      return Math.min(i.maxSamples, R.samples);
    }
    function at(R) {
      let S = n.get(R);
      return R.samples > 0 && t.has("WEBGL_multisampled_render_to_texture") === true && S.__useRenderToTexture !== false;
    }
    function Se(R) {
      let S = a.render.frame;
      h.get(R) !== S && (h.set(R, S), R.update());
    }
    function zt(R, S) {
      let B = R.colorSpace, et = R.format, $ = R.type;
      return R.isCompressedTexture === true || R.isVideoTexture === true || B !== gr && B !== li && (ne.getTransfer(B) === he ? (et !== rn || $ !== on) && gt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.") : Lt("WebGLTextures: Unsupported texture color space:", B)), S;
    }
    function Ht(R) {
      return typeof HTMLImageElement < "u" && R instanceof HTMLImageElement ? (c.width = R.naturalWidth || R.width, c.height = R.naturalHeight || R.height) : typeof VideoFrame < "u" && R instanceof VideoFrame ? (c.width = R.displayWidth, c.height = R.displayHeight) : (c.width = R.width, c.height = R.height), c;
    }
    this.allocateTextureUnit = qt, this.resetTextureUnits = j, this.getTextureUnits = ht, this.setTextureUnits = Tt, this.setTexture2D = _t, this.setTexture2DArray = wt, this.setTexture3D = Ft, this.setTextureCube = xt, this.rebindTextures = ie, this.setupRenderTarget = oe, this.updateRenderTargetMipmap = N, this.updateMultisampleRenderTarget = te, this.setupDepthRenderbuffer = jt, this.setupFrameBufferTexture = pt, this.useMultisampledRTT = at, this.dispose = G;
  }
  function iS(s29, t) {
    function e(n, i = li) {
      let r, a = ne.getTransfer(i);
      if (n === on) return s29.UNSIGNED_BYTE;
      if (n === Pl) return s29.UNSIGNED_SHORT_4_4_4_4;
      if (n === Ll) return s29.UNSIGNED_SHORT_5_5_5_1;
      if (n === Gu) return s29.UNSIGNED_INT_5_9_9_9_REV;
      if (n === Hu) return s29.UNSIGNED_INT_10F_11F_11F_REV;
      if (n === ku) return s29.BYTE;
      if (n === Vu) return s29.SHORT;
      if (n === Xs) return s29.UNSIGNED_SHORT;
      if (n === Il) return s29.INT;
      if (n === gn) return s29.UNSIGNED_INT;
      if (n === Ye) return s29.FLOAT;
      if (n === Pn) return s29.HALF_FLOAT;
      if (n === Wu) return s29.ALPHA;
      if (n === Xu) return s29.RGB;
      if (n === rn) return s29.RGBA;
      if (n === Bn) return s29.DEPTH_COMPONENT;
      if (n === Hn) return s29.DEPTH_STENCIL;
      if (n === Dl) return s29.RED;
      if (n === ta) return s29.RED_INTEGER;
      if (n === Si) return s29.RG;
      if (n === Nl) return s29.RG_INTEGER;
      if (n === Ul) return s29.RGBA_INTEGER;
      if (n === ea || n === na || n === ia || n === sa) if (a === he) if (r = t.get("WEBGL_compressed_texture_s3tc_srgb"), r !== null) {
        if (n === ea) return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;
        if (n === na) return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;
        if (n === ia) return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;
        if (n === sa) return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT;
      } else return null;
      else if (r = t.get("WEBGL_compressed_texture_s3tc"), r !== null) {
        if (n === ea) return r.COMPRESSED_RGB_S3TC_DXT1_EXT;
        if (n === na) return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;
        if (n === ia) return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;
        if (n === sa) return r.COMPRESSED_RGBA_S3TC_DXT5_EXT;
      } else return null;
      if (n === Fl || n === Ol || n === Bl || n === zl) if (r = t.get("WEBGL_compressed_texture_pvrtc"), r !== null) {
        if (n === Fl) return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;
        if (n === Ol) return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;
        if (n === Bl) return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;
        if (n === zl) return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG;
      } else return null;
      if (n === kl || n === Vl || n === Gl || n === Hl || n === Wl || n === ra || n === Xl) if (r = t.get("WEBGL_compressed_texture_etc"), r !== null) {
        if (n === kl || n === Vl) return a === he ? r.COMPRESSED_SRGB8_ETC2 : r.COMPRESSED_RGB8_ETC2;
        if (n === Gl) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC : r.COMPRESSED_RGBA8_ETC2_EAC;
        if (n === Hl) return r.COMPRESSED_R11_EAC;
        if (n === Wl) return r.COMPRESSED_SIGNED_R11_EAC;
        if (n === ra) return r.COMPRESSED_RG11_EAC;
        if (n === Xl) return r.COMPRESSED_SIGNED_RG11_EAC;
      } else return null;
      if (n === ql || n === Yl || n === Zl || n === Jl || n === $l || n === Kl || n === Ql || n === jl || n === tc || n === ec || n === nc || n === ic || n === sc || n === rc) if (r = t.get("WEBGL_compressed_texture_astc"), r !== null) {
        if (n === ql) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : r.COMPRESSED_RGBA_ASTC_4x4_KHR;
        if (n === Yl) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR : r.COMPRESSED_RGBA_ASTC_5x4_KHR;
        if (n === Zl) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR : r.COMPRESSED_RGBA_ASTC_5x5_KHR;
        if (n === Jl) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR : r.COMPRESSED_RGBA_ASTC_6x5_KHR;
        if (n === $l) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR : r.COMPRESSED_RGBA_ASTC_6x6_KHR;
        if (n === Kl) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR : r.COMPRESSED_RGBA_ASTC_8x5_KHR;
        if (n === Ql) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR : r.COMPRESSED_RGBA_ASTC_8x6_KHR;
        if (n === jl) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR : r.COMPRESSED_RGBA_ASTC_8x8_KHR;
        if (n === tc) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR : r.COMPRESSED_RGBA_ASTC_10x5_KHR;
        if (n === ec) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR : r.COMPRESSED_RGBA_ASTC_10x6_KHR;
        if (n === nc) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR : r.COMPRESSED_RGBA_ASTC_10x8_KHR;
        if (n === ic) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR : r.COMPRESSED_RGBA_ASTC_10x10_KHR;
        if (n === sc) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR : r.COMPRESSED_RGBA_ASTC_12x10_KHR;
        if (n === rc) return a === he ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR : r.COMPRESSED_RGBA_ASTC_12x12_KHR;
      } else return null;
      if (n === ac || n === oc || n === lc) if (r = t.get("EXT_texture_compression_bptc"), r !== null) {
        if (n === ac) return a === he ? r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : r.COMPRESSED_RGBA_BPTC_UNORM_EXT;
        if (n === oc) return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;
        if (n === lc) return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT;
      } else return null;
      if (n === cc || n === hc || n === aa || n === uc) if (r = t.get("EXT_texture_compression_rgtc"), r !== null) {
        if (n === cc) return r.COMPRESSED_RED_RGTC1_EXT;
        if (n === hc) return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;
        if (n === aa) return r.COMPRESSED_RED_GREEN_RGTC2_EXT;
        if (n === uc) return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT;
      } else return null;
      return n === ji ? s29.UNSIGNED_INT_24_8 : s29[n] !== void 0 ? s29[n] : null;
    }
    return { convert: e };
  }
  function oS(s29, t) {
    function e(m, g) {
      m.matrixAutoUpdate === true && m.updateMatrix(), g.value.copy(m.matrix);
    }
    function n(m, g) {
      g.color.getRGB(m.fogColor.value, ed(s29)), g.isFog ? (m.fogNear.value = g.near, m.fogFar.value = g.far) : g.isFogExp2 && (m.fogDensity.value = g.density);
    }
    function i(m, g, v, M, y) {
      g.isNodeMaterial ? g.uniformsNeedUpdate = false : g.isMeshBasicMaterial ? r(m, g) : g.isMeshLambertMaterial ? (r(m, g), g.envMap && (m.envMapIntensity.value = g.envMapIntensity)) : g.isMeshToonMaterial ? (r(m, g), d(m, g)) : g.isMeshPhongMaterial ? (r(m, g), h(m, g), g.envMap && (m.envMapIntensity.value = g.envMapIntensity)) : g.isMeshStandardMaterial ? (r(m, g), u(m, g), g.isMeshPhysicalMaterial && f(m, g, y)) : g.isMeshMatcapMaterial ? (r(m, g), p(m, g)) : g.isMeshDepthMaterial ? r(m, g) : g.isMeshDistanceMaterial ? (r(m, g), x(m, g)) : g.isMeshNormalMaterial ? r(m, g) : g.isLineBasicMaterial ? (a(m, g), g.isLineDashedMaterial && o(m, g)) : g.isPointsMaterial ? l(m, g, v, M) : g.isSpriteMaterial ? c(m, g) : g.isShadowMaterial ? (m.color.value.copy(g.color), m.opacity.value = g.opacity) : g.isShaderMaterial && (g.uniformsNeedUpdate = false);
    }
    function r(m, g) {
      m.opacity.value = g.opacity, g.color && m.diffuse.value.copy(g.color), g.emissive && m.emissive.value.copy(g.emissive).multiplyScalar(g.emissiveIntensity), g.map && (m.map.value = g.map, e(g.map, m.mapTransform)), g.alphaMap && (m.alphaMap.value = g.alphaMap, e(g.alphaMap, m.alphaMapTransform)), g.bumpMap && (m.bumpMap.value = g.bumpMap, e(g.bumpMap, m.bumpMapTransform), m.bumpScale.value = g.bumpScale, g.side === je && (m.bumpScale.value *= -1)), g.normalMap && (m.normalMap.value = g.normalMap, e(g.normalMap, m.normalMapTransform), m.normalScale.value.copy(g.normalScale), g.side === je && m.normalScale.value.negate()), g.displacementMap && (m.displacementMap.value = g.displacementMap, e(g.displacementMap, m.displacementMapTransform), m.displacementScale.value = g.displacementScale, m.displacementBias.value = g.displacementBias), g.emissiveMap && (m.emissiveMap.value = g.emissiveMap, e(g.emissiveMap, m.emissiveMapTransform)), g.specularMap && (m.specularMap.value = g.specularMap, e(g.specularMap, m.specularMapTransform)), g.alphaTest > 0 && (m.alphaTest.value = g.alphaTest);
      let v = t.get(g), M = v.envMap, y = v.envMapRotation;
      M && (m.envMap.value = M, m.envMapRotation.value.setFromMatrix4(aS.makeRotationFromEuler(y)).transpose(), M.isCubeTexture && M.isRenderTargetTexture === false && m.envMapRotation.value.premultiply(Tm), m.reflectivity.value = g.reflectivity, m.ior.value = g.ior, m.refractionRatio.value = g.refractionRatio), g.lightMap && (m.lightMap.value = g.lightMap, m.lightMapIntensity.value = g.lightMapIntensity, e(g.lightMap, m.lightMapTransform)), g.aoMap && (m.aoMap.value = g.aoMap, m.aoMapIntensity.value = g.aoMapIntensity, e(g.aoMap, m.aoMapTransform));
    }
    function a(m, g) {
      m.diffuse.value.copy(g.color), m.opacity.value = g.opacity, g.map && (m.map.value = g.map, e(g.map, m.mapTransform));
    }
    function o(m, g) {
      m.dashSize.value = g.dashSize, m.totalSize.value = g.dashSize + g.gapSize, m.scale.value = g.scale;
    }
    function l(m, g, v, M) {
      m.diffuse.value.copy(g.color), m.opacity.value = g.opacity, m.size.value = g.size * v, m.scale.value = M * 0.5, g.map && (m.map.value = g.map, e(g.map, m.uvTransform)), g.alphaMap && (m.alphaMap.value = g.alphaMap, e(g.alphaMap, m.alphaMapTransform)), g.alphaTest > 0 && (m.alphaTest.value = g.alphaTest);
    }
    function c(m, g) {
      m.diffuse.value.copy(g.color), m.opacity.value = g.opacity, m.rotation.value = g.rotation, g.map && (m.map.value = g.map, e(g.map, m.mapTransform)), g.alphaMap && (m.alphaMap.value = g.alphaMap, e(g.alphaMap, m.alphaMapTransform)), g.alphaTest > 0 && (m.alphaTest.value = g.alphaTest);
    }
    function h(m, g) {
      m.specular.value.copy(g.specular), m.shininess.value = Math.max(g.shininess, 1e-4);
    }
    function d(m, g) {
      g.gradientMap && (m.gradientMap.value = g.gradientMap);
    }
    function u(m, g) {
      m.metalness.value = g.metalness, g.metalnessMap && (m.metalnessMap.value = g.metalnessMap, e(g.metalnessMap, m.metalnessMapTransform)), m.roughness.value = g.roughness, g.roughnessMap && (m.roughnessMap.value = g.roughnessMap, e(g.roughnessMap, m.roughnessMapTransform)), g.envMap && (m.envMapIntensity.value = g.envMapIntensity);
    }
    function f(m, g, v) {
      m.ior.value = g.ior, g.diffuseRoughness > 0 && (m.diffuseRoughness.value = g.diffuseRoughness, g.diffuseRoughnessMap && (m.diffuseRoughnessMap.value = g.diffuseRoughnessMap, e(g.diffuseRoughnessMap, m.diffuseRoughnessMapTransform))), g.sheen > 0 && (m.sheenColor.value.copy(g.sheenColor).multiplyScalar(g.sheen), m.sheenRoughness.value = g.sheenRoughness, g.sheenColorMap && (m.sheenColorMap.value = g.sheenColorMap, e(g.sheenColorMap, m.sheenColorMapTransform)), g.sheenRoughnessMap && (m.sheenRoughnessMap.value = g.sheenRoughnessMap, e(g.sheenRoughnessMap, m.sheenRoughnessMapTransform))), g.clearcoat > 0 && (m.clearcoat.value = g.clearcoat, m.clearcoatRoughness.value = g.clearcoatRoughness, g.clearcoatMap && (m.clearcoatMap.value = g.clearcoatMap, e(g.clearcoatMap, m.clearcoatMapTransform)), g.clearcoatRoughnessMap && (m.clearcoatRoughnessMap.value = g.clearcoatRoughnessMap, e(g.clearcoatRoughnessMap, m.clearcoatRoughnessMapTransform)), g.clearcoatNormalMap && (m.clearcoatNormalMap.value = g.clearcoatNormalMap, e(g.clearcoatNormalMap, m.clearcoatNormalMapTransform), m.clearcoatNormalScale.value.copy(g.clearcoatNormalScale), g.side === je && m.clearcoatNormalScale.value.negate())), g.dispersion > 0 && (m.dispersion.value = g.dispersion), g.retroreflectivity > 0 && (m.retroreflectivity.value = g.retroreflectivity), g.iridescence > 0 && (m.iridescence.value = g.iridescence, m.iridescenceIOR.value = g.iridescenceIOR, m.iridescenceThicknessMinimum.value = g.iridescenceThicknessMinimum, m.iridescenceThicknessMaximum.value = g.iridescenceThicknessMaximum, g.iridescenceMap && (m.iridescenceMap.value = g.iridescenceMap, e(g.iridescenceMap, m.iridescenceMapTransform)), g.iridescenceThicknessMap && (m.iridescenceThicknessMap.value = g.iridescenceThicknessMap, e(g.iridescenceThicknessMap, m.iridescenceThicknessMapTransform))), g.transmission > 0 && (m.transmission.value = g.transmission, m.transmissionSamplerMap.value = v.texture, m.transmissionSamplerSize.value.set(v.width, v.height), g.transmissionMap && (m.transmissionMap.value = g.transmissionMap, e(g.transmissionMap, m.transmissionMapTransform)), m.thickness.value = g.thickness, g.thicknessMap && (m.thicknessMap.value = g.thicknessMap, e(g.thicknessMap, m.thicknessMapTransform)), m.attenuationDistance.value = g.attenuationDistance, m.attenuationColor.value.copy(g.attenuationColor)), g.anisotropy > 0 && (m.anisotropyVector.value.set(g.anisotropy * Math.cos(g.anisotropyRotation), g.anisotropy * Math.sin(g.anisotropyRotation)), g.anisotropyMap && (m.anisotropyMap.value = g.anisotropyMap, e(g.anisotropyMap, m.anisotropyMapTransform))), m.specularIntensity.value = g.specularIntensity, m.specularColor.value.copy(g.specularColor), g.specularColorMap && (m.specularColorMap.value = g.specularColorMap, e(g.specularColorMap, m.specularColorMapTransform)), g.specularIntensityMap && (m.specularIntensityMap.value = g.specularIntensityMap, e(g.specularIntensityMap, m.specularIntensityMapTransform));
    }
    function p(m, g) {
      g.matcap && (m.matcap.value = g.matcap);
    }
    function x(m, g) {
      let v = t.get(g).light;
      m.referencePosition.value.setFromMatrixPosition(v.matrixWorld), m.nearDistance.value = v.shadow.camera.near, m.farDistance.value = v.shadow.camera.far;
    }
    return { refreshFogUniforms: n, refreshMaterialUniforms: i };
  }
  function lS(s29, t, e, n) {
    let i = {}, r = {};
    function a(v, M) {
      let y = M.program;
      n.uniformBlockBinding(v, y, i[v.id]);
    }
    function o(v, M) {
      let y = i[v.id];
      y === void 0 && (p(v), y = l(v), i[v.id] = y, v.addEventListener("dispose", m));
      let E = M.program;
      n.updateUBOMapping(v, E);
      let A = t.render.frame;
      r[v.id] !== A && (c(v), r[v.id] = A);
    }
    function l(v) {
      let M = s29.createBuffer(), y = v.__size, E = v.usage;
      return s29.bindBuffer(s29.UNIFORM_BUFFER, M), s29.bufferData(s29.UNIFORM_BUFFER, y, E), s29.bindBuffer(s29.UNIFORM_BUFFER, null), M;
    }
    function c(v) {
      let M = i[v.id], y = v.uniforms, E = v.__cache;
      s29.bindBuffer(s29.UNIFORM_BUFFER, M);
      for (let A = 0, _ = y.length; A < _; A++) {
        let b = y[A];
        if (Array.isArray(b)) for (let I = 0, w = b.length; I < w; I++) h(b[I], A, I, E);
        else h(b, A, 0, E);
      }
      s29.bindBuffer(s29.UNIFORM_BUFFER, null);
    }
    function h(v, M, y, E) {
      if (u(v, M, y, E) === true) {
        let A = v.__offset, _ = v.value;
        if (Array.isArray(_)) {
          let b = 0;
          for (let I = 0; I < _.length; I++) {
            let w = _[I], L = x(w, true);
            d(w, v.__data, b), b += L.storage / Float32Array.BYTES_PER_ELEMENT;
          }
        } else d(_, v.__data, 0);
        s29.bufferSubData(s29.UNIFORM_BUFFER, A, v.__data);
      }
    }
    function d(v, M, y) {
      typeof v == "number" || typeof v == "boolean" ? M[y] = v : v.isMatrix3 ? (M[y] = v.elements[0], M[y + 1] = v.elements[1], M[y + 2] = v.elements[2], M[y + 3] = 0, M[y + 4] = v.elements[3], M[y + 5] = v.elements[4], M[y + 6] = v.elements[5], M[y + 7] = 0, M[y + 8] = v.elements[6], M[y + 9] = v.elements[7], M[y + 10] = v.elements[8], M[y + 11] = 0) : ArrayBuffer.isView(v) ? M.set(v.subarray(0, M.length - y), y) : v.toArray(M, y);
    }
    function u(v, M, y, E) {
      let A = v.value, _ = M + "_" + y;
      if (Array.isArray(A)) {
        E[_] === void 0 && (E[_] = []);
        let b = E[_], I = false;
        for (let w = 0; w < A.length; w++) f(A[w], b, w) === true && (I = true);
        return I;
      }
      return f(A, E, _);
    }
    function f(v, M, y) {
      if (M[y] === void 0) return typeof v == "number" || typeof v == "boolean" ? M[y] = v : ArrayBuffer.isView(v) ? M[y] = v.slice() : M[y] = v.clone(), true;
      {
        let E = M[y];
        if (typeof v == "number" || typeof v == "boolean") {
          if (E !== v) return M[y] = v, true;
        } else {
          if (ArrayBuffer.isView(v)) return true;
          if (E.equals(v) === false) return E.copy(v), true;
        }
      }
      return false;
    }
    function p(v) {
      let M = v.uniforms, y = 0, E = 16;
      for (let _ = 0, b = M.length; _ < b; _++) {
        let I = Array.isArray(M[_]) ? M[_] : [M[_]];
        for (let w = 0, L = I.length; w < L; w++) {
          let F = I[w], U = Array.isArray(F.value) ? F.value : [F.value], O = Array.isArray(M[_]) || Array.isArray(F.value), G = y;
          for (let V = 0, Q = U.length; V < Q; V++) {
            let W = U[V], j = x(W, O), ht = y % E, Tt = ht % j.boundary, qt = ht + Tt;
            y += Tt, qt !== 0 && E - qt < j.storage && (y += E - qt), V === 0 && (G = y), y += j.storage;
          }
          let q = F.type === "int" ? Int32Array : F.type === "uint" ? Uint32Array : Float32Array;
          F.__data = new q((y - G) / Float32Array.BYTES_PER_ELEMENT), F.__offset = G;
        }
      }
      let A = y % E;
      return A > 0 && (y += E - A), v.__size = y, v.__cache = {}, this;
    }
    function x(v, M) {
      let y = { boundary: 0, storage: 0 };
      return typeof v == "number" || typeof v == "boolean" ? (y.boundary = 4, y.storage = 4) : v.isVector2 ? (y.boundary = 8, y.storage = 8) : v.isVector3 || v.isColor ? (y.boundary = 16, y.storage = 12) : v.isVector4 ? (y.boundary = 16, y.storage = 16) : v.isMatrix3 ? (y.boundary = 16, y.storage = 48) : v.isMatrix4 ? (y.boundary = 16, y.storage = 64) : v.isTexture ? gt("WebGLRenderer: Texture samplers can not be part of an uniforms group.") : ArrayBuffer.isView(v) ? (y.boundary = 16, y.storage = v.byteLength) : gt("WebGLRenderer: Unsupported uniform value type.", v), M === true && (y.boundary = 16, y.storage = Math.ceil(y.storage / 16) * 16), y;
    }
    function m(v) {
      let M = v.target;
      M.removeEventListener("dispose", m), s29.deleteBuffer(i[M.id]), delete i[M.id], delete r[M.id];
    }
    function g() {
      for (let v in i) s29.deleteBuffer(i[v]);
      i = {}, r = {};
    }
    return { bind: a, update: o, dispose: g };
  }
  function hS() {
    return Wn === null && (Wn = new sn(cS, 16, 16, Si, Pn), Wn.name = "DFG_LUT", Wn.minFilter = Me, Wn.magFilter = Me, Wn.wrapS = nn, Wn.wrapT = nn, Wn.generateMipmaps = false, Wn.needsUpdate = true), Wn;
  }
  var Yf, Eu, Zf, Kr, Jf, Vs, Mi, je, Vn, Ki, Gs, wu, Ru, Cu, $f, Qi, Kf, Qf, jf, tp, ep, np, ip, sp, Iu, Pu, rp, ap, op, lp, cp, hp, up, dp, fp, co, ho, uo, Ts, fo, po, mo, go, Qr, pp, mp, Gn, Lu, Du, Nu, Uu, Fu, Ou, Bu, Rl, In, ri, Hs, Ws, dr, nn, fr, _e, jr, Cl, Me, zu, ai, on, ku, Vu, Xs, Il, gn, Ye, Pn, Pl, Ll, ji, Gu, Hu, Wu, Xu, rn, Bn, Hn, Dl, ta, Si, Nl, Ul, ea, na, ia, sa, Fl, Ol, Bl, zl, kl, Vl, Gl, Hl, Wl, ra, Xl, ql, Yl, Zl, Jl, $l, Kl, Ql, jl, tc, ec, nc, ic, sc, rc, ac, oc, lc, cc, hc, aa, uc, pr, _o, oo, hh, Oi, Bi, mr, yp, oi, Mp, li, en, gr, _r, he, lo, Sp, bp, Tp, Ap, Yu, Ep, wp, Zu, Ju, fc, $u, hn, ki, Rp, Rd, gi, Dp, un, He, zi, Vi, _a, tt, ze, _a2, C, Ac, Id, _a3, Xt, Ec, Pd, Ld, ne, es, xo, Hg, pn, Wg, Rc, Ee, _a4, le, vr, Qe, Es, ws, _a5, Wt, ns, yn, Xg, qg, hi, fa, ln, Dd, Nd, wn, Rs, Yg, Ud, is, qn, pa, $s, Zg, Jg, Fd, Od, Bd, zd, $g, ss, Cc, Ic, Pc, de, mi, Kg, Cs, Np, Mn, Ei, bt, We, Mo, Sn, Yn, Dc, Zn, rs, as, kd, Nc, Uc, Fc, Oc, Bc, zc, Gi, Be, Jn, bn, ma, os, ls, cs, ui, di, wi, Ks, ga, _a6, Ri, Qg, Ce, xa, jg, me, yr, Mr, At, t_, Qs, Vc, Le, e_, fn, Gc, hs, cn, js, Dn, va, ya, Zt, Ke, Hc, n_, i_, Tn, s_, De, tr, ds, fs, ps, er, Up, Ma, nr, Sa, Gd, Wc, Hd, Ta, Wd, $n, Xc, Aa, Ea, _i, ti, Xd, Ci, wa, qd, Ra, Ca, Ia, Yd, Zd, Jd, Pa, La, Da, qc, Na, $d, Ua, Ie, ir, Kd, Qd, jd, sr, Oa, Yc, tf, Zc, sn, ef, a_, xi, ms, nf, Ba, sf, o_, rr, ar, Eo, Ii, l_, za, ei, rf, Tr, yh, tn, d_, f_, p_, ka, Nn, Jc, af, of, m_, $c, Xe, Ro, Co, lf, or, Ga, Kc, cf, hf, uf, df, Mh, Wa, Xa, Wi, Eh, ni, Er, wr, Xi, Do, No, Rr, Cr, vi, Uo, qa, Ya, Qc, Za, Fo, dn, Ls, Oo, pf, mf, jc, th, eh, Bo, Ir, zo, Pr, ko, Lr, Dr, Nr, Vo, Go, qi, Yi, Ih, En, Ho, V_, Wo, Xo, Br, Ns, qo, Yo, zr, Zo, Jo, $o, Ko, Qo, Mf, kp, X_, q_, Rn, kr, sl, Gr, Hr, yi, ol, Wr, ll, cl, an, ii, Xr, Us, hl, Fs, si, qr, Yr, Wp, Ze, kn, ul, nh, Ef, wf, Os, Ka, Qa, Fn, Bs, fi, Rf, Cf, Oe, zs, Vh, pl, Df, Nf, Pi, _s, xs, ks, Sl, Li, rh, e0, Di, Ni, Ui, Uf, n0, Fi, nd, i0, id, s0, r0, a0, o0, l0, c0, h0, to, Jh, ue, u0, Ff, _a7, ou, Bf, zf, eo, vs, ys, ah, f0, p0, kf, pi, no, oh, m0, Vf, Gf, Hf, io, Wf, so, Te, ro, Xf, Qn, T0, A0, E0, w0, R0, C0, I0, P0, L0, D0, N0, U0, F0, O0, B0, z0, k0, V0, G0, H0, W0, X0, q0, Y0, Z0, J0, $0, K0, Q0, j0, tx, ex, nx, ix, sx, rx, ax, ox, lx, cx, hx, ux, dx, fx, px, mx, gx, _x, xx, vx, yx, Mx, Sx, bx, Tx, Ax, Ex, wx, Rx, Cx, Ix, Px, Lx, Dx, Nx, Ux, Fx, Ox, Bx, zx, kx, Vx, Gx, Hx, Wx, Xx, qx, Yx, Zx, Jx, $x, Kx, Qx, jx, tv, ev, nv, iv, sv, rv, av, ov, lv, cv, hv, uv2, dv, fv, pv, mv, gv, _v, xv, vv, yv, Mv, Sv, bv, Tv, Av, Ev, wv, Rv, Cv, Iv, Pv, Lv, Dv, Nv, Uv, Fv, Ov, Bv, zv, kv, Vv, Gv, Hv, Wv, Xv, qv, Yv, Zv, Jv, $v, Kv, Qv, jv, ty, ey, ny, Kt, ha, xc, iy, Zp, sy, ad, Mt, Xn, gc, ay, mm, Jp, dy, fy, gm, _m, py, my, gy, yc, wy, xm, vm, ym, Mm, Sm, bm, $p, Kp, Qp, jp, tm, od, ld, cd, sd, qs, gM, _M, im, MM, _c, wM, CM, PM, DM, UM, BM, ud, dd, qM, $M, KM, QM, jM, dm, la, rd, sS, rS, fd, pd, aS, Tm, cS, Wn, fm;
  var init_three = __esm({
    "safety-dashboard/vendor/three.js"() {
      Yf = 0;
      Eu = 1;
      Zf = 2;
      Kr = 1;
      Jf = 2;
      Vs = 3;
      Mi = 0;
      je = 1;
      Vn = 2;
      Ki = 0;
      Gs = 1;
      wu = 2;
      Ru = 3;
      Cu = 4;
      $f = 5;
      Qi = 100;
      Kf = 101;
      Qf = 102;
      jf = 103;
      tp = 104;
      ep = 200;
      np = 201;
      ip = 202;
      sp = 203;
      Iu = 204;
      Pu = 205;
      rp = 206;
      ap = 207;
      op = 208;
      lp = 209;
      cp = 210;
      hp = 211;
      up = 212;
      dp = 213;
      fp = 214;
      co = 0;
      ho = 1;
      uo = 2;
      Ts = 3;
      fo = 4;
      po = 5;
      mo = 6;
      go = 7;
      Qr = 0;
      pp = 1;
      mp = 2;
      Gn = 0;
      Lu = 1;
      Du = 2;
      Nu = 3;
      Uu = 4;
      Fu = 5;
      Ou = 6;
      Bu = 7;
      Rl = 300;
      In = 301;
      ri = 302;
      Hs = 303;
      Ws = 304;
      dr = 1e3;
      nn = 1001;
      fr = 1002;
      _e = 1003;
      jr = 1004;
      Cl = 1005;
      Me = 1006;
      zu = 1007;
      ai = 1008;
      on = 1009;
      ku = 1010;
      Vu = 1011;
      Xs = 1012;
      Il = 1013;
      gn = 1014;
      Ye = 1015;
      Pn = 1016;
      Pl = 1017;
      Ll = 1018;
      ji = 1020;
      Gu = 35902;
      Hu = 35899;
      Wu = 1021;
      Xu = 1022;
      rn = 1023;
      Bn = 1026;
      Hn = 1027;
      Dl = 1028;
      ta = 1029;
      Si = 1030;
      Nl = 1031;
      Ul = 1033;
      ea = 33776;
      na = 33777;
      ia = 33778;
      sa = 33779;
      Fl = 35840;
      Ol = 35841;
      Bl = 35842;
      zl = 35843;
      kl = 36196;
      Vl = 37492;
      Gl = 37496;
      Hl = 37488;
      Wl = 37489;
      ra = 37490;
      Xl = 37491;
      ql = 37808;
      Yl = 37809;
      Zl = 37810;
      Jl = 37811;
      $l = 37812;
      Kl = 37813;
      Ql = 37814;
      jl = 37815;
      tc = 37816;
      ec = 37817;
      nc = 37818;
      ic = 37819;
      sc = 37820;
      rc = 37821;
      ac = 36492;
      oc = 36494;
      lc = 36495;
      cc = 36283;
      hc = 36284;
      aa = 36285;
      uc = 36286;
      pr = 2300;
      _o = 2301;
      oo = 2302;
      hh = 2303;
      Oi = 2400;
      Bi = 2401;
      mr = 2402;
      yp = 3200;
      oi = 0;
      Mp = 1;
      li = "";
      en = "srgb";
      gr = "srgb-linear";
      _r = "linear";
      he = "srgb";
      lo = 7680;
      Sp = 519;
      bp = 512;
      Tp = 513;
      Ap = 514;
      Yu = 515;
      Ep = 516;
      wp = 517;
      Zu = 518;
      Ju = 519;
      fc = 35044;
      $u = "300 es";
      hn = 2e3;
      ki = 2001;
      Rp = { Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array };
      typeof Float16Array < "u" && (Rp.Float16Array = Float16Array);
      Rd = {};
      gi = null;
      Dp = { [co]: co, [uo]: mo, [fo]: fo, [Ts]: po, [ho]: ho, [mo]: uo, [go]: go, [po]: Ts };
      un = class {
        addEventListener(t, e) {
          this._listeners === void 0 && (this._listeners = {});
          let n = this._listeners;
          n[t] === void 0 && (n[t] = []), n[t].indexOf(e) === -1 && n[t].push(e);
        }
        hasEventListener(t, e) {
          let n = this._listeners;
          return n === void 0 ? false : n[t] !== void 0 && n[t].indexOf(e) !== -1;
        }
        removeEventListener(t, e) {
          let n = this._listeners;
          if (n === void 0) return;
          let i = n[t];
          if (i !== void 0) {
            let r = i.indexOf(e);
            r !== -1 && i.splice(r, 1);
          }
        }
        dispatchEvent(t) {
          let e = this._listeners;
          if (e === void 0) return;
          let n = e[t.type];
          if (n !== void 0) {
            t.target = this;
            let i = n.slice(0);
            for (let r = 0, a = i.length; r < a; r++) i[r].call(this, t);
            t.target = null;
          }
        }
      };
      He = ["00", "01", "02", "03", "04", "05", "06", "07", "08", "09", "0a", "0b", "0c", "0d", "0e", "0f", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "1a", "1b", "1c", "1d", "1e", "1f", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "2a", "2b", "2c", "2d", "2e", "2f", "30", "31", "32", "33", "34", "35", "36", "37", "38", "39", "3a", "3b", "3c", "3d", "3e", "3f", "40", "41", "42", "43", "44", "45", "46", "47", "48", "49", "4a", "4b", "4c", "4d", "4e", "4f", "50", "51", "52", "53", "54", "55", "56", "57", "58", "59", "5a", "5b", "5c", "5d", "5e", "5f", "60", "61", "62", "63", "64", "65", "66", "67", "68", "69", "6a", "6b", "6c", "6d", "6e", "6f", "70", "71", "72", "73", "74", "75", "76", "77", "78", "79", "7a", "7b", "7c", "7d", "7e", "7f", "80", "81", "82", "83", "84", "85", "86", "87", "88", "89", "8a", "8b", "8c", "8d", "8e", "8f", "90", "91", "92", "93", "94", "95", "96", "97", "98", "99", "9a", "9b", "9c", "9d", "9e", "9f", "a0", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "aa", "ab", "ac", "ad", "ae", "af", "b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9", "ba", "bb", "bc", "bd", "be", "bf", "c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "ca", "cb", "cc", "cd", "ce", "cf", "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8", "d9", "da", "db", "dc", "dd", "de", "df", "e0", "e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "ea", "eb", "ec", "ed", "ee", "ef", "f0", "f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "fa", "fb", "fc", "fd", "fe", "ff"];
      zi = Math.PI / 180;
      Vi = 180 / Math.PI;
      tt = (_a = class {
        constructor(t = 0, e = 0) {
          this.x = t, this.y = e;
        }
        get width() {
          return this.x;
        }
        set width(t) {
          this.x = t;
        }
        get height() {
          return this.y;
        }
        set height(t) {
          this.y = t;
        }
        set(t, e) {
          return this.x = t, this.y = e, this;
        }
        setScalar(t) {
          return this.x = t, this.y = t, this;
        }
        setX(t) {
          return this.x = t, this;
        }
        setY(t) {
          return this.y = t, this;
        }
        setComponent(t, e) {
          switch (t) {
            case 0:
              this.x = e;
              break;
            case 1:
              this.y = e;
              break;
            default:
              throw new Error("THREE.Vector2: index is out of range: " + t);
          }
          return this;
        }
        getComponent(t) {
          switch (t) {
            case 0:
              return this.x;
            case 1:
              return this.y;
            default:
              throw new Error("THREE.Vector2: index is out of range: " + t);
          }
        }
        clone() {
          return new this.constructor(this.x, this.y);
        }
        copy(t) {
          return this.x = t.x, this.y = t.y, this;
        }
        add(t) {
          return this.x += t.x, this.y += t.y, this;
        }
        addScalar(t) {
          return this.x += t, this.y += t, this;
        }
        addVectors(t, e) {
          return this.x = t.x + e.x, this.y = t.y + e.y, this;
        }
        addScaledVector(t, e) {
          return this.x += t.x * e, this.y += t.y * e, this;
        }
        sub(t) {
          return this.x -= t.x, this.y -= t.y, this;
        }
        subScalar(t) {
          return this.x -= t, this.y -= t, this;
        }
        subVectors(t, e) {
          return this.x = t.x - e.x, this.y = t.y - e.y, this;
        }
        multiply(t) {
          return this.x *= t.x, this.y *= t.y, this;
        }
        multiplyScalar(t) {
          return this.x *= t, this.y *= t, this;
        }
        divide(t) {
          return this.x /= t.x, this.y /= t.y, this;
        }
        divideScalar(t) {
          return this.multiplyScalar(1 / t);
        }
        applyMatrix3(t) {
          let e = this.x, n = this.y, i = t.elements;
          return this.x = i[0] * e + i[3] * n + i[6], this.y = i[1] * e + i[4] * n + i[7], this;
        }
        min(t) {
          return this.x = Math.min(this.x, t.x), this.y = Math.min(this.y, t.y), this;
        }
        max(t) {
          return this.x = Math.max(this.x, t.x), this.y = Math.max(this.y, t.y), this;
        }
        clamp(t, e) {
          return this.x = kt(this.x, t.x, e.x), this.y = kt(this.y, t.y, e.y), this;
        }
        clampScalar(t, e) {
          return this.x = kt(this.x, t, e), this.y = kt(this.y, t, e), this;
        }
        clampLength(t, e) {
          let n = this.length();
          return this.divideScalar(n || 1).multiplyScalar(kt(n, t, e));
        }
        floor() {
          return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this;
        }
        ceil() {
          return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this;
        }
        round() {
          return this.x = Math.round(this.x), this.y = Math.round(this.y), this;
        }
        roundToZero() {
          return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this;
        }
        negate() {
          return this.x = -this.x, this.y = -this.y, this;
        }
        dot(t) {
          return this.x * t.x + this.y * t.y;
        }
        cross(t) {
          return this.x * t.y - this.y * t.x;
        }
        lengthSq() {
          return this.x * this.x + this.y * this.y;
        }
        length() {
          return Math.sqrt(this.x * this.x + this.y * this.y);
        }
        manhattanLength() {
          return Math.abs(this.x) + Math.abs(this.y);
        }
        normalize() {
          return this.divideScalar(this.length() || 1);
        }
        angle() {
          return Math.atan2(-this.y, -this.x) + Math.PI;
        }
        angleTo(t) {
          let e = Math.sqrt(this.lengthSq() * t.lengthSq());
          if (e === 0) return Math.PI / 2;
          let n = this.dot(t) / e;
          return Math.acos(kt(n, -1, 1));
        }
        distanceTo(t) {
          return Math.sqrt(this.distanceToSquared(t));
        }
        distanceToSquared(t) {
          let e = this.x - t.x, n = this.y - t.y;
          return e * e + n * n;
        }
        manhattanDistanceTo(t) {
          return Math.abs(this.x - t.x) + Math.abs(this.y - t.y);
        }
        setLength(t) {
          return this.normalize().multiplyScalar(t);
        }
        lerp(t, e) {
          return this.x += (t.x - this.x) * e, this.y += (t.y - this.y) * e, this;
        }
        lerpVectors(t, e, n) {
          return this.x = t.x + (e.x - t.x) * n, this.y = t.y + (e.y - t.y) * n, this;
        }
        equals(t) {
          return t.x === this.x && t.y === this.y;
        }
        fromArray(t, e = 0) {
          return this.x = t[e], this.y = t[e + 1], this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this.x, t[e + 1] = this.y, t;
        }
        fromBufferAttribute(t, e) {
          return this.x = t.getX(e), this.y = t.getY(e), this;
        }
        rotateAround(t, e) {
          let n = Math.cos(e), i = Math.sin(e), r = this.x - t.x, a = this.y - t.y;
          return this.x = r * n - a * i + t.x, this.y = r * i + a * n + t.y, this;
        }
        random() {
          return this.x = Math.random(), this.y = Math.random(), this;
        }
        *[Symbol.iterator]() {
          yield this.x, yield this.y;
        }
      }, _a.prototype.isVector2 = true, _a);
      ze = class {
        constructor(t = 0, e = 0, n = 0, i = 1) {
          this.isQuaternion = true, this._x = t, this._y = e, this._z = n, this._w = i;
        }
        static slerpFlat(t, e, n, i, r, a, o) {
          let l = n[i + 0], c = n[i + 1], h = n[i + 2], d = n[i + 3], u = r[a + 0], f = r[a + 1], p = r[a + 2], x = r[a + 3];
          if (d !== x || l !== u || c !== f || h !== p) {
            let m = l * u + c * f + h * p + d * x;
            m < 0 && (u = -u, f = -f, p = -p, x = -x, m = -m);
            let g = 1 - o;
            if (m < 0.9995) {
              let v = Math.acos(m), M = Math.sin(v);
              g = Math.sin(g * v) / M, o = Math.sin(o * v) / M, l = l * g + u * o, c = c * g + f * o, h = h * g + p * o, d = d * g + x * o;
            } else {
              l = l * g + u * o, c = c * g + f * o, h = h * g + p * o, d = d * g + x * o;
              let v = 1 / Math.sqrt(l * l + c * c + h * h + d * d);
              l *= v, c *= v, h *= v, d *= v;
            }
          }
          t[e] = l, t[e + 1] = c, t[e + 2] = h, t[e + 3] = d;
        }
        static multiplyQuaternionsFlat(t, e, n, i, r, a) {
          let o = n[i], l = n[i + 1], c = n[i + 2], h = n[i + 3], d = r[a], u = r[a + 1], f = r[a + 2], p = r[a + 3];
          return t[e] = o * p + h * d + l * f - c * u, t[e + 1] = l * p + h * u + c * d - o * f, t[e + 2] = c * p + h * f + o * u - l * d, t[e + 3] = h * p - o * d - l * u - c * f, t;
        }
        get x() {
          return this._x;
        }
        set x(t) {
          this._x = t, this._onChangeCallback();
        }
        get y() {
          return this._y;
        }
        set y(t) {
          this._y = t, this._onChangeCallback();
        }
        get z() {
          return this._z;
        }
        set z(t) {
          this._z = t, this._onChangeCallback();
        }
        get w() {
          return this._w;
        }
        set w(t) {
          this._w = t, this._onChangeCallback();
        }
        set(t, e, n, i) {
          return this._x = t, this._y = e, this._z = n, this._w = i, this._onChangeCallback(), this;
        }
        clone() {
          return new this.constructor(this._x, this._y, this._z, this._w);
        }
        copy(t) {
          return this._x = t.x, this._y = t.y, this._z = t.z, this._w = t.w, this._onChangeCallback(), this;
        }
        setFromEuler(t, e = true) {
          let n = t._x, i = t._y, r = t._z, a = t._order, o = Math.cos, l = Math.sin, c = o(n / 2), h = o(i / 2), d = o(r / 2), u = l(n / 2), f = l(i / 2), p = l(r / 2);
          switch (a) {
            case "XYZ":
              this._x = u * h * d + c * f * p, this._y = c * f * d - u * h * p, this._z = c * h * p + u * f * d, this._w = c * h * d - u * f * p;
              break;
            case "YXZ":
              this._x = u * h * d + c * f * p, this._y = c * f * d - u * h * p, this._z = c * h * p - u * f * d, this._w = c * h * d + u * f * p;
              break;
            case "ZXY":
              this._x = u * h * d - c * f * p, this._y = c * f * d + u * h * p, this._z = c * h * p + u * f * d, this._w = c * h * d - u * f * p;
              break;
            case "ZYX":
              this._x = u * h * d - c * f * p, this._y = c * f * d + u * h * p, this._z = c * h * p - u * f * d, this._w = c * h * d + u * f * p;
              break;
            case "YZX":
              this._x = u * h * d + c * f * p, this._y = c * f * d + u * h * p, this._z = c * h * p - u * f * d, this._w = c * h * d - u * f * p;
              break;
            case "XZY":
              this._x = u * h * d - c * f * p, this._y = c * f * d - u * h * p, this._z = c * h * p + u * f * d, this._w = c * h * d + u * f * p;
              break;
            default:
              gt("Quaternion: .setFromEuler() encountered an unknown order: " + a);
          }
          return e === true && this._onChangeCallback(), this;
        }
        setFromAxisAngle(t, e) {
          let n = e / 2, i = Math.sin(n);
          return this._x = t.x * i, this._y = t.y * i, this._z = t.z * i, this._w = Math.cos(n), this._onChangeCallback(), this;
        }
        setFromRotationMatrix(t) {
          let e = t.elements, n = e[0], i = e[4], r = e[8], a = e[1], o = e[5], l = e[9], c = e[2], h = e[6], d = e[10], u = n + o + d;
          if (u > 0) {
            let f = 0.5 / Math.sqrt(u + 1);
            this._w = 0.25 / f, this._x = (h - l) * f, this._y = (r - c) * f, this._z = (a - i) * f;
          } else if (n > o && n > d) {
            let f = 2 * Math.sqrt(1 + n - o - d);
            this._w = (h - l) / f, this._x = 0.25 * f, this._y = (i + a) / f, this._z = (r + c) / f;
          } else if (o > d) {
            let f = 2 * Math.sqrt(1 + o - n - d);
            this._w = (r - c) / f, this._x = (i + a) / f, this._y = 0.25 * f, this._z = (l + h) / f;
          } else {
            let f = 2 * Math.sqrt(1 + d - n - o);
            this._w = (a - i) / f, this._x = (r + c) / f, this._y = (l + h) / f, this._z = 0.25 * f;
          }
          return this._onChangeCallback(), this;
        }
        setFromUnitVectors(t, e) {
          let n = t.dot(e) + 1;
          return n < 1e-8 ? (n = 0, Math.abs(t.x) > Math.abs(t.z) ? (this._x = -t.y, this._y = t.x, this._z = 0, this._w = n) : (this._x = 0, this._y = -t.z, this._z = t.y, this._w = n)) : (this._x = t.y * e.z - t.z * e.y, this._y = t.z * e.x - t.x * e.z, this._z = t.x * e.y - t.y * e.x, this._w = n), this.normalize();
        }
        angleTo(t) {
          return 2 * Math.acos(Math.abs(kt(this.dot(t), -1, 1)));
        }
        rotateTowards(t, e) {
          let n = this.angleTo(t);
          if (n === 0) return this;
          let i = Math.min(1, e / n);
          return this.slerp(t, i), this;
        }
        identity() {
          return this.set(0, 0, 0, 1);
        }
        invert() {
          return this.conjugate();
        }
        conjugate() {
          return this._x *= -1, this._y *= -1, this._z *= -1, this._onChangeCallback(), this;
        }
        dot(t) {
          return this._x * t._x + this._y * t._y + this._z * t._z + this._w * t._w;
        }
        lengthSq() {
          return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
        }
        length() {
          return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
        }
        normalize() {
          let t = this.length();
          return t === 0 ? (this._x = 0, this._y = 0, this._z = 0, this._w = 1) : (t = 1 / t, this._x = this._x * t, this._y = this._y * t, this._z = this._z * t, this._w = this._w * t), this._onChangeCallback(), this;
        }
        multiply(t) {
          return this.multiplyQuaternions(this, t);
        }
        premultiply(t) {
          return this.multiplyQuaternions(t, this);
        }
        multiplyQuaternions(t, e) {
          let n = t._x, i = t._y, r = t._z, a = t._w, o = e._x, l = e._y, c = e._z, h = e._w;
          return this._x = n * h + a * o + i * c - r * l, this._y = i * h + a * l + r * o - n * c, this._z = r * h + a * c + n * l - i * o, this._w = a * h - n * o - i * l - r * c, this._onChangeCallback(), this;
        }
        slerp(t, e) {
          let n = t._x, i = t._y, r = t._z, a = t._w, o = this.dot(t);
          o < 0 && (n = -n, i = -i, r = -r, a = -a, o = -o);
          let l = 1 - e;
          if (o < 0.9995) {
            let c = Math.acos(o), h = Math.sin(c);
            l = Math.sin(l * c) / h, e = Math.sin(e * c) / h, this._x = this._x * l + n * e, this._y = this._y * l + i * e, this._z = this._z * l + r * e, this._w = this._w * l + a * e, this._onChangeCallback();
          } else this._x = this._x * l + n * e, this._y = this._y * l + i * e, this._z = this._z * l + r * e, this._w = this._w * l + a * e, this.normalize();
          return this;
        }
        slerpQuaternions(t, e, n) {
          return this.copy(t).slerp(e, n);
        }
        random() {
          let t = 2 * Math.PI * Math.random(), e = 2 * Math.PI * Math.random(), n = Math.random(), i = Math.sqrt(1 - n), r = Math.sqrt(n);
          return this.set(i * Math.sin(t), i * Math.cos(t), r * Math.sin(e), r * Math.cos(e));
        }
        equals(t) {
          return t._x === this._x && t._y === this._y && t._z === this._z && t._w === this._w;
        }
        fromArray(t, e = 0) {
          return this._x = t[e], this._y = t[e + 1], this._z = t[e + 2], this._w = t[e + 3], this._onChangeCallback(), this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this._x, t[e + 1] = this._y, t[e + 2] = this._z, t[e + 3] = this._w, t;
        }
        fromBufferAttribute(t, e) {
          return this._x = t.getX(e), this._y = t.getY(e), this._z = t.getZ(e), this._w = t.getW(e), this._onChangeCallback(), this;
        }
        toJSON() {
          return this.toArray();
        }
        _onChange(t) {
          return this._onChangeCallback = t, this;
        }
        _onChangeCallback() {
        }
        *[Symbol.iterator]() {
          yield this._x, yield this._y, yield this._z, yield this._w;
        }
      };
      C = (_a2 = class {
        constructor(t = 0, e = 0, n = 0) {
          this.x = t, this.y = e, this.z = n;
        }
        set(t, e, n) {
          return n === void 0 && (n = this.z), this.x = t, this.y = e, this.z = n, this;
        }
        setScalar(t) {
          return this.x = t, this.y = t, this.z = t, this;
        }
        setX(t) {
          return this.x = t, this;
        }
        setY(t) {
          return this.y = t, this;
        }
        setZ(t) {
          return this.z = t, this;
        }
        setComponent(t, e) {
          switch (t) {
            case 0:
              this.x = e;
              break;
            case 1:
              this.y = e;
              break;
            case 2:
              this.z = e;
              break;
            default:
              throw new Error("THREE.Vector3: index is out of range: " + t);
          }
          return this;
        }
        getComponent(t) {
          switch (t) {
            case 0:
              return this.x;
            case 1:
              return this.y;
            case 2:
              return this.z;
            default:
              throw new Error("THREE.Vector3: index is out of range: " + t);
          }
        }
        clone() {
          return new this.constructor(this.x, this.y, this.z);
        }
        copy(t) {
          return this.x = t.x, this.y = t.y, this.z = t.z, this;
        }
        add(t) {
          return this.x += t.x, this.y += t.y, this.z += t.z, this;
        }
        addScalar(t) {
          return this.x += t, this.y += t, this.z += t, this;
        }
        addVectors(t, e) {
          return this.x = t.x + e.x, this.y = t.y + e.y, this.z = t.z + e.z, this;
        }
        addScaledVector(t, e) {
          return this.x += t.x * e, this.y += t.y * e, this.z += t.z * e, this;
        }
        sub(t) {
          return this.x -= t.x, this.y -= t.y, this.z -= t.z, this;
        }
        subScalar(t) {
          return this.x -= t, this.y -= t, this.z -= t, this;
        }
        subVectors(t, e) {
          return this.x = t.x - e.x, this.y = t.y - e.y, this.z = t.z - e.z, this;
        }
        multiply(t) {
          return this.x *= t.x, this.y *= t.y, this.z *= t.z, this;
        }
        multiplyScalar(t) {
          return this.x *= t, this.y *= t, this.z *= t, this;
        }
        multiplyVectors(t, e) {
          return this.x = t.x * e.x, this.y = t.y * e.y, this.z = t.z * e.z, this;
        }
        applyEuler(t) {
          return this.applyQuaternion(Id.setFromEuler(t));
        }
        applyAxisAngle(t, e) {
          return this.applyQuaternion(Id.setFromAxisAngle(t, e));
        }
        applyMatrix3(t) {
          let e = this.x, n = this.y, i = this.z, r = t.elements;
          return this.x = r[0] * e + r[3] * n + r[6] * i, this.y = r[1] * e + r[4] * n + r[7] * i, this.z = r[2] * e + r[5] * n + r[8] * i, this;
        }
        applyNormalMatrix(t) {
          return this.applyMatrix3(t).normalize();
        }
        applyMatrix4(t) {
          let e = this.x, n = this.y, i = this.z, r = t.elements, a = 1 / (r[3] * e + r[7] * n + r[11] * i + r[15]);
          return this.x = (r[0] * e + r[4] * n + r[8] * i + r[12]) * a, this.y = (r[1] * e + r[5] * n + r[9] * i + r[13]) * a, this.z = (r[2] * e + r[6] * n + r[10] * i + r[14]) * a, this;
        }
        applyQuaternion(t) {
          let e = this.x, n = this.y, i = this.z, r = t.x, a = t.y, o = t.z, l = t.w, c = 2 * (a * i - o * n), h = 2 * (o * e - r * i), d = 2 * (r * n - a * e);
          return this.x = e + l * c + a * d - o * h, this.y = n + l * h + o * c - r * d, this.z = i + l * d + r * h - a * c, this;
        }
        project(t) {
          return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix);
        }
        unproject(t) {
          return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld);
        }
        transformDirection(t) {
          let e = this.x, n = this.y, i = this.z, r = t.elements;
          return this.x = r[0] * e + r[4] * n + r[8] * i, this.y = r[1] * e + r[5] * n + r[9] * i, this.z = r[2] * e + r[6] * n + r[10] * i, this.normalize();
        }
        divide(t) {
          return this.x /= t.x, this.y /= t.y, this.z /= t.z, this;
        }
        divideScalar(t) {
          return this.multiplyScalar(1 / t);
        }
        min(t) {
          return this.x = Math.min(this.x, t.x), this.y = Math.min(this.y, t.y), this.z = Math.min(this.z, t.z), this;
        }
        max(t) {
          return this.x = Math.max(this.x, t.x), this.y = Math.max(this.y, t.y), this.z = Math.max(this.z, t.z), this;
        }
        clamp(t, e) {
          return this.x = kt(this.x, t.x, e.x), this.y = kt(this.y, t.y, e.y), this.z = kt(this.z, t.z, e.z), this;
        }
        clampScalar(t, e) {
          return this.x = kt(this.x, t, e), this.y = kt(this.y, t, e), this.z = kt(this.z, t, e), this;
        }
        clampLength(t, e) {
          let n = this.length();
          return this.divideScalar(n || 1).multiplyScalar(kt(n, t, e));
        }
        floor() {
          return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this;
        }
        ceil() {
          return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this;
        }
        round() {
          return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this;
        }
        roundToZero() {
          return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this;
        }
        negate() {
          return this.x = -this.x, this.y = -this.y, this.z = -this.z, this;
        }
        dot(t) {
          return this.x * t.x + this.y * t.y + this.z * t.z;
        }
        lengthSq() {
          return this.x * this.x + this.y * this.y + this.z * this.z;
        }
        length() {
          return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
        }
        manhattanLength() {
          return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z);
        }
        normalize() {
          return this.divideScalar(this.length() || 1);
        }
        setLength(t) {
          return this.normalize().multiplyScalar(t);
        }
        lerp(t, e) {
          return this.x += (t.x - this.x) * e, this.y += (t.y - this.y) * e, this.z += (t.z - this.z) * e, this;
        }
        lerpVectors(t, e, n) {
          return this.x = t.x + (e.x - t.x) * n, this.y = t.y + (e.y - t.y) * n, this.z = t.z + (e.z - t.z) * n, this;
        }
        cross(t) {
          return this.crossVectors(this, t);
        }
        crossVectors(t, e) {
          let n = t.x, i = t.y, r = t.z, a = e.x, o = e.y, l = e.z;
          return this.x = i * l - r * o, this.y = r * a - n * l, this.z = n * o - i * a, this;
        }
        projectOnVector(t) {
          let e = t.lengthSq();
          if (e === 0) return this.set(0, 0, 0);
          let n = t.dot(this) / e;
          return this.copy(t).multiplyScalar(n);
        }
        projectOnPlane(t) {
          return Ac.copy(this).projectOnVector(t), this.sub(Ac);
        }
        reflect(t) {
          return this.sub(Ac.copy(t).multiplyScalar(2 * this.dot(t)));
        }
        angleTo(t) {
          let e = Math.sqrt(this.lengthSq() * t.lengthSq());
          if (e === 0) return Math.PI / 2;
          let n = this.dot(t) / e;
          return Math.acos(kt(n, -1, 1));
        }
        distanceTo(t) {
          return Math.sqrt(this.distanceToSquared(t));
        }
        distanceToSquared(t) {
          let e = this.x - t.x, n = this.y - t.y, i = this.z - t.z;
          return e * e + n * n + i * i;
        }
        manhattanDistanceTo(t) {
          return Math.abs(this.x - t.x) + Math.abs(this.y - t.y) + Math.abs(this.z - t.z);
        }
        setFromSpherical(t) {
          return this.setFromSphericalCoords(t.radius, t.phi, t.theta);
        }
        setFromSphericalCoords(t, e, n) {
          let i = Math.sin(e) * t;
          return this.x = i * Math.sin(n), this.y = Math.cos(e) * t, this.z = i * Math.cos(n), this;
        }
        setFromCylindrical(t) {
          return this.setFromCylindricalCoords(t.radius, t.theta, t.y);
        }
        setFromCylindricalCoords(t, e, n) {
          return this.x = t * Math.sin(e), this.y = n, this.z = t * Math.cos(e), this;
        }
        setFromMatrixPosition(t) {
          let e = t.elements;
          return this.x = e[12], this.y = e[13], this.z = e[14], this;
        }
        setFromMatrixScale(t) {
          let e = this.setFromMatrixColumn(t, 0).length(), n = this.setFromMatrixColumn(t, 1).length(), i = this.setFromMatrixColumn(t, 2).length();
          return this.x = e, this.y = n, this.z = i, this;
        }
        setFromMatrixColumn(t, e) {
          return this.fromArray(t.elements, e * 4);
        }
        setFromMatrix3Column(t, e) {
          return this.fromArray(t.elements, e * 3);
        }
        setFromEuler(t) {
          return this.x = t._x, this.y = t._y, this.z = t._z, this;
        }
        setFromColor(t) {
          return this.x = t.r, this.y = t.g, this.z = t.b, this;
        }
        equals(t) {
          return t.x === this.x && t.y === this.y && t.z === this.z;
        }
        fromArray(t, e = 0) {
          return this.x = t[e], this.y = t[e + 1], this.z = t[e + 2], this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this.x, t[e + 1] = this.y, t[e + 2] = this.z, t;
        }
        fromBufferAttribute(t, e) {
          return this.x = t.getX(e), this.y = t.getY(e), this.z = t.getZ(e), this;
        }
        random() {
          return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this;
        }
        randomDirection() {
          let t = Math.random() * Math.PI * 2, e = Math.random() * 2 - 1, n = Math.sqrt(1 - e * e);
          return this.x = n * Math.cos(t), this.y = e, this.z = n * Math.sin(t), this;
        }
        *[Symbol.iterator]() {
          yield this.x, yield this.y, yield this.z;
        }
      }, _a2.prototype.isVector3 = true, _a2);
      Ac = new C();
      Id = new ze();
      Xt = (_a3 = class {
        constructor(t, e, n, i, r, a, o, l, c) {
          this.elements = [1, 0, 0, 0, 1, 0, 0, 0, 1], t !== void 0 && this.set(t, e, n, i, r, a, o, l, c);
        }
        set(t, e, n, i, r, a, o, l, c) {
          let h = this.elements;
          return h[0] = t, h[1] = i, h[2] = o, h[3] = e, h[4] = r, h[5] = l, h[6] = n, h[7] = a, h[8] = c, this;
        }
        identity() {
          return this.set(1, 0, 0, 0, 1, 0, 0, 0, 1), this;
        }
        copy(t) {
          let e = this.elements, n = t.elements;
          return e[0] = n[0], e[1] = n[1], e[2] = n[2], e[3] = n[3], e[4] = n[4], e[5] = n[5], e[6] = n[6], e[7] = n[7], e[8] = n[8], this;
        }
        extractBasis(t, e, n) {
          return t.setFromMatrix3Column(this, 0), e.setFromMatrix3Column(this, 1), n.setFromMatrix3Column(this, 2), this;
        }
        setFromMatrix4(t) {
          let e = t.elements;
          return this.set(e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]), this;
        }
        multiply(t) {
          return this.multiplyMatrices(this, t);
        }
        premultiply(t) {
          return this.multiplyMatrices(t, this);
        }
        multiplyMatrices(t, e) {
          let n = t.elements, i = e.elements, r = this.elements, a = n[0], o = n[3], l = n[6], c = n[1], h = n[4], d = n[7], u = n[2], f = n[5], p = n[8], x = i[0], m = i[3], g = i[6], v = i[1], M = i[4], y = i[7], E = i[2], A = i[5], _ = i[8];
          return r[0] = a * x + o * v + l * E, r[3] = a * m + o * M + l * A, r[6] = a * g + o * y + l * _, r[1] = c * x + h * v + d * E, r[4] = c * m + h * M + d * A, r[7] = c * g + h * y + d * _, r[2] = u * x + f * v + p * E, r[5] = u * m + f * M + p * A, r[8] = u * g + f * y + p * _, this;
        }
        multiplyScalar(t) {
          let e = this.elements;
          return e[0] *= t, e[3] *= t, e[6] *= t, e[1] *= t, e[4] *= t, e[7] *= t, e[2] *= t, e[5] *= t, e[8] *= t, this;
        }
        determinant() {
          let t = this.elements, e = t[0], n = t[1], i = t[2], r = t[3], a = t[4], o = t[5], l = t[6], c = t[7], h = t[8];
          return e * a * h - e * o * c - n * r * h + n * o * l + i * r * c - i * a * l;
        }
        invert() {
          let t = this.elements, e = t[0], n = t[1], i = t[2], r = t[3], a = t[4], o = t[5], l = t[6], c = t[7], h = t[8], d = h * a - o * c, u = o * l - h * r, f = c * r - a * l, p = e * d + n * u + i * f;
          if (p === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
          let x = 1 / p;
          return t[0] = d * x, t[1] = (i * c - h * n) * x, t[2] = (o * n - i * a) * x, t[3] = u * x, t[4] = (h * e - i * l) * x, t[5] = (i * r - o * e) * x, t[6] = f * x, t[7] = (n * l - c * e) * x, t[8] = (a * e - n * r) * x, this;
        }
        transpose() {
          let t, e = this.elements;
          return t = e[1], e[1] = e[3], e[3] = t, t = e[2], e[2] = e[6], e[6] = t, t = e[5], e[5] = e[7], e[7] = t, this;
        }
        getNormalMatrix(t) {
          return this.setFromMatrix4(t).invert().transpose();
        }
        transposeIntoArray(t) {
          let e = this.elements;
          return t[0] = e[0], t[1] = e[3], t[2] = e[6], t[3] = e[1], t[4] = e[4], t[5] = e[7], t[6] = e[2], t[7] = e[5], t[8] = e[8], this;
        }
        setUvTransform(t, e, n, i, r, a, o) {
          let l = Math.cos(r), c = Math.sin(r);
          return this.set(n * l, n * c, -n * (l * a + c * o) + a + t, -i * c, i * l, -i * (-c * a + l * o) + o + e, 0, 0, 1), this;
        }
        scale(t, e) {
          return qe("Matrix3: .scale() is deprecated. Use .makeScale() instead."), this.premultiply(Ec.makeScale(t, e)), this;
        }
        rotate(t) {
          return qe("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."), this.premultiply(Ec.makeRotation(-t)), this;
        }
        translate(t, e) {
          return qe("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."), this.premultiply(Ec.makeTranslation(t, e)), this;
        }
        makeTranslation(t, e) {
          return t.isVector2 ? this.set(1, 0, t.x, 0, 1, t.y, 0, 0, 1) : this.set(1, 0, t, 0, 1, e, 0, 0, 1), this;
        }
        makeRotation(t) {
          let e = Math.cos(t), n = Math.sin(t);
          return this.set(e, -n, 0, n, e, 0, 0, 0, 1), this;
        }
        makeScale(t, e) {
          return this.set(t, 0, 0, 0, e, 0, 0, 0, 1), this;
        }
        equals(t) {
          let e = this.elements, n = t.elements;
          for (let i = 0; i < 9; i++) if (e[i] !== n[i]) return false;
          return true;
        }
        fromArray(t, e = 0) {
          for (let n = 0; n < 9; n++) this.elements[n] = t[n + e];
          return this;
        }
        toArray(t = [], e = 0) {
          let n = this.elements;
          return t[e] = n[0], t[e + 1] = n[1], t[e + 2] = n[2], t[e + 3] = n[3], t[e + 4] = n[4], t[e + 5] = n[5], t[e + 6] = n[6], t[e + 7] = n[7], t[e + 8] = n[8], t;
        }
        clone() {
          return new this.constructor().fromArray(this.elements);
        }
      }, _a3.prototype.isMatrix3 = true, _a3);
      Ec = new Xt();
      Pd = new Xt().set(0.4123908, 0.3575843, 0.1804808, 0.212639, 0.7151687, 0.0721923, 0.0193308, 0.1191948, 0.9505322);
      Ld = new Xt().set(3.2409699, -1.5373832, -0.4986108, -0.9692436, 1.8759675, 0.0415551, 0.0556301, -0.203977, 1.0569715);
      ne = Gg();
      xo = class {
        static getDataURL(t, e = "image/png") {
          if (/^data:/i.test(t.src) || typeof HTMLCanvasElement > "u") return t.src;
          let n;
          if (t instanceof HTMLCanvasElement) n = t;
          else {
            es === void 0 && (es = As("canvas")), es.width = t.width, es.height = t.height;
            let i = es.getContext("2d");
            t instanceof ImageData ? i.putImageData(t, 0, 0) : i.drawImage(t, 0, 0, t.width, t.height), n = es;
          }
          return n.toDataURL(e);
        }
        static sRGBToLinear(t) {
          if (typeof HTMLImageElement < "u" && t instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && t instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && t instanceof ImageBitmap) {
            let e = As("canvas");
            e.width = t.width, e.height = t.height;
            let n = e.getContext("2d");
            n.drawImage(t, 0, 0, t.width, t.height);
            let i = n.getImageData(0, 0, t.width, t.height), r = i.data;
            for (let a = 0; a < r.length; a++) r[a] = jn(r[a] / 255) * 255;
            return n.putImageData(i, 0, 0), e;
          } else if (t.data) {
            let e = t.data.slice(0);
            for (let n = 0; n < e.length; n++) e instanceof Uint8Array || e instanceof Uint8ClampedArray ? e[n] = Math.floor(jn(e[n] / 255) * 255) : e[n] = jn(e[n]);
            return { data: e, width: t.width, height: t.height };
          } else return gt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."), t;
        }
      };
      Hg = 0;
      pn = class {
        constructor(t = null) {
          this.isTextureSource = true, Object.defineProperty(this, "id", { value: Hg++ }), this.uuid = _n(), this.data = t, this.dataReady = true, this.version = 0;
        }
        getSize(t) {
          let e = this.data;
          return typeof HTMLVideoElement < "u" && e instanceof HTMLVideoElement ? t.set(e.videoWidth, e.videoHeight, 0) : typeof VideoFrame < "u" && e instanceof VideoFrame ? t.set(e.displayWidth, e.displayHeight, 0) : e !== null ? t.set(e.width || 0, e.height || 0, e.depth || 0) : t.set(0, 0, 0), t;
        }
        set needsUpdate(t) {
          t === true && this.version++;
        }
        toJSON(t) {
          let e = t === void 0 || typeof t == "string";
          if (!e && t.images[this.uuid] !== void 0) return t.images[this.uuid];
          let n = { uuid: this.uuid, url: "" }, i = this.data;
          if (i !== null) {
            let r;
            if (Array.isArray(i)) {
              r = [];
              for (let a = 0, o = i.length; a < o; a++) i[a].isDataTexture ? r.push(wc(i[a].image)) : r.push(wc(i[a]));
            } else r = wc(i);
            n.url = r;
          }
          return e || (t.images[this.uuid] = n), n;
        }
      };
      Wg = 0;
      Rc = new C();
      Ee = class s extends un {
        constructor(t = s.DEFAULT_IMAGE, e = s.DEFAULT_MAPPING, n = nn, i = nn, r = Me, a = ai, o = rn, l = on, c = s.DEFAULT_ANISOTROPY, h = li) {
          super(), this.isTexture = true, Object.defineProperty(this, "id", { value: Wg++ }), this.uuid = _n(), this.name = "", this.source = new pn(t), this.mipmaps = [], this.mapping = e, this.channel = 0, this.wrapS = n, this.wrapT = i, this.magFilter = r, this.minFilter = a, this.anisotropy = c, this.format = o, this.internalFormat = null, this.type = l, this.offset = new tt(0, 0), this.repeat = new tt(1, 1), this.center = new tt(0, 0), this.rotation = 0, this.matrixAutoUpdate = true, this.matrix = new Xt(), this.generateMipmaps = true, this.mipmapsAutoUpdate = true, this.premultiplyAlpha = false, this.flipY = true, this.unpackAlignment = 4, this.colorSpace = h, this.userData = {}, this.updateRanges = [], this.version = 0, this.onUpdate = null, this.renderTarget = null, this.isRenderTargetTexture = false, this.isArrayTexture = !!(t && t.depth && t.depth > 1), this.pmremVersion = 0, this.isPMREMTexture = false, this.normalized = false;
        }
        get width() {
          return this.source.getSize(Rc).x;
        }
        get height() {
          return this.source.getSize(Rc).y;
        }
        get depth() {
          return this.source.getSize(Rc).z;
        }
        get image() {
          return this.source.data;
        }
        set image(t) {
          this.source.data = t;
        }
        updateMatrix() {
          this.matrix.setUvTransform(this.offset.x, this.offset.y, this.repeat.x, this.repeat.y, this.rotation, this.center.x, this.center.y);
        }
        addUpdateRange(t, e) {
          this.updateRanges.push({ start: t, count: e });
        }
        clearUpdateRanges() {
          this.updateRanges.length = 0;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          return this.name = t.name, this.source = t.source, this.mipmaps = t.mipmaps.slice(0), this.mapping = t.mapping, this.channel = t.channel, this.wrapS = t.wrapS, this.wrapT = t.wrapT, this.magFilter = t.magFilter, this.minFilter = t.minFilter, this.anisotropy = t.anisotropy, this.format = t.format, this.internalFormat = t.internalFormat, this.type = t.type, this.normalized = t.normalized, this.offset.copy(t.offset), this.repeat.copy(t.repeat), this.center.copy(t.center), this.rotation = t.rotation, this.matrixAutoUpdate = t.matrixAutoUpdate, this.matrix.copy(t.matrix), this.generateMipmaps = t.generateMipmaps, this.mipmapsAutoUpdate = t.mipmapsAutoUpdate, this.premultiplyAlpha = t.premultiplyAlpha, this.flipY = t.flipY, this.unpackAlignment = t.unpackAlignment, this.colorSpace = t.colorSpace, this.renderTarget = t.renderTarget, this.isRenderTargetTexture = t.isRenderTargetTexture, this.isPMREMTexture = t.isPMREMTexture, this.isArrayTexture = t.isArrayTexture, this.userData = JSON.parse(JSON.stringify(t.userData)), this.needsUpdate = true, this;
        }
        setValues(t) {
          for (let e in t) {
            let n = t[e];
            if (n === void 0) {
              gt(`Texture.setValues(): parameter '${e}' has value of undefined.`);
              continue;
            }
            let i = this[e];
            if (i === void 0) {
              gt(`Texture.setValues(): property '${e}' does not exist.`);
              continue;
            }
            i && n && i.isVector2 && n.isVector2 || i && n && i.isVector3 && n.isVector3 || i && n && i.isMatrix3 && n.isMatrix3 ? i.copy(n) : this[e] = n;
          }
        }
        toJSON(t) {
          let e = t === void 0 || typeof t == "string";
          if (!e && t.textures[this.uuid] !== void 0) return t.textures[this.uuid];
          let n = { metadata: { version: 4.7, type: "Texture", generator: "Texture.toJSON" }, uuid: this.uuid, name: this.name, image: this.source.toJSON(t).uuid, mapping: this.mapping, channel: this.channel, repeat: [this.repeat.x, this.repeat.y], offset: [this.offset.x, this.offset.y], center: [this.center.x, this.center.y], rotation: this.rotation, wrap: [this.wrapS, this.wrapT], format: this.format, internalFormat: this.internalFormat, type: this.type, normalized: this.normalized, colorSpace: this.colorSpace, minFilter: this.minFilter, magFilter: this.magFilter, anisotropy: this.anisotropy, flipY: this.flipY, generateMipmaps: this.generateMipmaps, mipmapsAutoUpdate: this.mipmapsAutoUpdate, premultiplyAlpha: this.premultiplyAlpha, unpackAlignment: this.unpackAlignment };
          return Object.keys(this.userData).length > 0 && (n.userData = this.userData), e || (t.textures[this.uuid] = n), n;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
        transformUv(t) {
          if (this.mapping !== Rl) return t;
          if (t.applyMatrix3(this.matrix), t.x < 0 || t.x > 1) switch (this.wrapS) {
            case dr:
              t.x = t.x - Math.floor(t.x);
              break;
            case nn:
              t.x = t.x < 0 ? 0 : 1;
              break;
            case fr:
              Math.abs(Math.floor(t.x) % 2) === 1 ? t.x = Math.ceil(t.x) - t.x : t.x = t.x - Math.floor(t.x);
              break;
          }
          if (t.y < 0 || t.y > 1) switch (this.wrapT) {
            case dr:
              t.y = t.y - Math.floor(t.y);
              break;
            case nn:
              t.y = t.y < 0 ? 0 : 1;
              break;
            case fr:
              Math.abs(Math.floor(t.y) % 2) === 1 ? t.y = Math.ceil(t.y) - t.y : t.y = t.y - Math.floor(t.y);
              break;
          }
          return this.flipY && (t.y = 1 - t.y), t;
        }
        set needsUpdate(t) {
          t === true && (this.version++, this.source.needsUpdate = true);
        }
        set needsPMREMUpdate(t) {
          t === true && this.pmremVersion++;
        }
      };
      Ee.DEFAULT_IMAGE = null;
      Ee.DEFAULT_MAPPING = Rl;
      Ee.DEFAULT_ANISOTROPY = 1;
      le = (_a4 = class {
        constructor(t = 0, e = 0, n = 0, i = 1) {
          this.x = t, this.y = e, this.z = n, this.w = i;
        }
        get width() {
          return this.z;
        }
        set width(t) {
          this.z = t;
        }
        get height() {
          return this.w;
        }
        set height(t) {
          this.w = t;
        }
        set(t, e, n, i) {
          return this.x = t, this.y = e, this.z = n, this.w = i, this;
        }
        setScalar(t) {
          return this.x = t, this.y = t, this.z = t, this.w = t, this;
        }
        setX(t) {
          return this.x = t, this;
        }
        setY(t) {
          return this.y = t, this;
        }
        setZ(t) {
          return this.z = t, this;
        }
        setW(t) {
          return this.w = t, this;
        }
        setComponent(t, e) {
          switch (t) {
            case 0:
              this.x = e;
              break;
            case 1:
              this.y = e;
              break;
            case 2:
              this.z = e;
              break;
            case 3:
              this.w = e;
              break;
            default:
              throw new Error("THREE.Vector4: index is out of range: " + t);
          }
          return this;
        }
        getComponent(t) {
          switch (t) {
            case 0:
              return this.x;
            case 1:
              return this.y;
            case 2:
              return this.z;
            case 3:
              return this.w;
            default:
              throw new Error("THREE.Vector4: index is out of range: " + t);
          }
        }
        clone() {
          return new this.constructor(this.x, this.y, this.z, this.w);
        }
        copy(t) {
          return this.x = t.x, this.y = t.y, this.z = t.z, this.w = t.w !== void 0 ? t.w : 1, this;
        }
        add(t) {
          return this.x += t.x, this.y += t.y, this.z += t.z, this.w += t.w, this;
        }
        addScalar(t) {
          return this.x += t, this.y += t, this.z += t, this.w += t, this;
        }
        addVectors(t, e) {
          return this.x = t.x + e.x, this.y = t.y + e.y, this.z = t.z + e.z, this.w = t.w + e.w, this;
        }
        addScaledVector(t, e) {
          return this.x += t.x * e, this.y += t.y * e, this.z += t.z * e, this.w += t.w * e, this;
        }
        sub(t) {
          return this.x -= t.x, this.y -= t.y, this.z -= t.z, this.w -= t.w, this;
        }
        subScalar(t) {
          return this.x -= t, this.y -= t, this.z -= t, this.w -= t, this;
        }
        subVectors(t, e) {
          return this.x = t.x - e.x, this.y = t.y - e.y, this.z = t.z - e.z, this.w = t.w - e.w, this;
        }
        multiply(t) {
          return this.x *= t.x, this.y *= t.y, this.z *= t.z, this.w *= t.w, this;
        }
        multiplyScalar(t) {
          return this.x *= t, this.y *= t, this.z *= t, this.w *= t, this;
        }
        applyMatrix4(t) {
          let e = this.x, n = this.y, i = this.z, r = this.w, a = t.elements;
          return this.x = a[0] * e + a[4] * n + a[8] * i + a[12] * r, this.y = a[1] * e + a[5] * n + a[9] * i + a[13] * r, this.z = a[2] * e + a[6] * n + a[10] * i + a[14] * r, this.w = a[3] * e + a[7] * n + a[11] * i + a[15] * r, this;
        }
        divide(t) {
          return this.x /= t.x, this.y /= t.y, this.z /= t.z, this.w /= t.w, this;
        }
        divideScalar(t) {
          return this.multiplyScalar(1 / t);
        }
        setAxisAngleFromQuaternion(t) {
          let e = kt(t.w, -1, 1);
          this.w = 2 * Math.acos(e);
          let n = Math.sqrt(1 - e * e);
          return n < 1e-4 ? (this.x = 1, this.y = 0, this.z = 0) : (this.x = t.x / n, this.y = t.y / n, this.z = t.z / n), this;
        }
        setAxisAngleFromRotationMatrix(t) {
          let e, n, i, r, l = t.elements, c = l[0], h = l[4], d = l[8], u = l[1], f = l[5], p = l[9], x = l[2], m = l[6], g = l[10];
          if (Math.abs(h - u) < 0.01 && Math.abs(d - x) < 0.01 && Math.abs(p - m) < 0.01) {
            if (Math.abs(h + u) < 0.1 && Math.abs(d + x) < 0.1 && Math.abs(p + m) < 0.1 && Math.abs(c + f + g - 3) < 0.1) return this.set(1, 0, 0, 0), this;
            e = Math.PI;
            let M = (c + 1) / 2, y = (f + 1) / 2, E = (g + 1) / 2, A = (h + u) / 4, _ = (d + x) / 4, b = (p + m) / 4;
            return M > y && M > E ? M < 0.01 ? (n = 0, i = 0.707106781, r = 0.707106781) : (n = Math.sqrt(M), i = A / n, r = _ / n) : y > E ? y < 0.01 ? (n = 0.707106781, i = 0, r = 0.707106781) : (i = Math.sqrt(y), n = A / i, r = b / i) : E < 0.01 ? (n = 0.707106781, i = 0.707106781, r = 0) : (r = Math.sqrt(E), n = _ / r, i = b / r), this.set(n, i, r, e), this;
          }
          let v = Math.sqrt((m - p) * (m - p) + (d - x) * (d - x) + (u - h) * (u - h));
          return Math.abs(v) < 1e-3 && (v = 1), this.x = (m - p) / v, this.y = (d - x) / v, this.z = (u - h) / v, this.w = Math.acos((c + f + g - 1) / 2), this;
        }
        setFromMatrixPosition(t) {
          let e = t.elements;
          return this.x = e[12], this.y = e[13], this.z = e[14], this.w = e[15], this;
        }
        min(t) {
          return this.x = Math.min(this.x, t.x), this.y = Math.min(this.y, t.y), this.z = Math.min(this.z, t.z), this.w = Math.min(this.w, t.w), this;
        }
        max(t) {
          return this.x = Math.max(this.x, t.x), this.y = Math.max(this.y, t.y), this.z = Math.max(this.z, t.z), this.w = Math.max(this.w, t.w), this;
        }
        clamp(t, e) {
          return this.x = kt(this.x, t.x, e.x), this.y = kt(this.y, t.y, e.y), this.z = kt(this.z, t.z, e.z), this.w = kt(this.w, t.w, e.w), this;
        }
        clampScalar(t, e) {
          return this.x = kt(this.x, t, e), this.y = kt(this.y, t, e), this.z = kt(this.z, t, e), this.w = kt(this.w, t, e), this;
        }
        clampLength(t, e) {
          let n = this.length();
          return this.divideScalar(n || 1).multiplyScalar(kt(n, t, e));
        }
        floor() {
          return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this.w = Math.floor(this.w), this;
        }
        ceil() {
          return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this.w = Math.ceil(this.w), this;
        }
        round() {
          return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this.w = Math.round(this.w), this;
        }
        roundToZero() {
          return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this.w = Math.trunc(this.w), this;
        }
        negate() {
          return this.x = -this.x, this.y = -this.y, this.z = -this.z, this.w = -this.w, this;
        }
        dot(t) {
          return this.x * t.x + this.y * t.y + this.z * t.z + this.w * t.w;
        }
        lengthSq() {
          return this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w;
        }
        length() {
          return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
        }
        manhattanLength() {
          return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z) + Math.abs(this.w);
        }
        normalize() {
          return this.divideScalar(this.length() || 1);
        }
        setLength(t) {
          return this.normalize().multiplyScalar(t);
        }
        lerp(t, e) {
          return this.x += (t.x - this.x) * e, this.y += (t.y - this.y) * e, this.z += (t.z - this.z) * e, this.w += (t.w - this.w) * e, this;
        }
        lerpVectors(t, e, n) {
          return this.x = t.x + (e.x - t.x) * n, this.y = t.y + (e.y - t.y) * n, this.z = t.z + (e.z - t.z) * n, this.w = t.w + (e.w - t.w) * n, this;
        }
        equals(t) {
          return t.x === this.x && t.y === this.y && t.z === this.z && t.w === this.w;
        }
        fromArray(t, e = 0) {
          return this.x = t[e], this.y = t[e + 1], this.z = t[e + 2], this.w = t[e + 3], this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this.x, t[e + 1] = this.y, t[e + 2] = this.z, t[e + 3] = this.w, t;
        }
        fromBufferAttribute(t, e) {
          return this.x = t.getX(e), this.y = t.getY(e), this.z = t.getZ(e), this.w = t.getW(e), this;
        }
        random() {
          return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this.w = Math.random(), this;
        }
        *[Symbol.iterator]() {
          yield this.x, yield this.y, yield this.z, yield this.w;
        }
      }, _a4.prototype.isVector4 = true, _a4);
      vr = class extends un {
        constructor(t = 1, e = 1, n = {}) {
          super(), n = Object.assign({ generateMipmaps: false, internalFormat: null, minFilter: Me, depthBuffer: true, stencilBuffer: false, resolveColorBuffer: true, resolveDepthBuffer: true, resolveStencilBuffer: true, storeMultisampledColorBuffer: true, storeMultisampledDepthBuffer: true, storeMultisampledStencilBuffer: true, depthTexture: null, samples: 0, count: 1, depth: 1, multiview: false, useArrayDepthTexture: false }, n), this.isRenderTarget = true, this.width = t, this.height = e, this.depth = n.depth, this.scissor = new le(0, 0, t, e), this.scissorTest = false, this.viewport = new le(0, 0, t, e), this.textures = [];
          let i = n.count;
          for (let r = 0; r < i; r++) this.textures[r] = new Ee({ width: t, height: e, depth: n.depth }), this.textures[r].isRenderTargetTexture = true, this.textures[r].renderTarget = this;
          this._setTextureOptions(n), this.depthBuffer = n.depthBuffer, this.stencilBuffer = n.stencilBuffer, this.resolveColorBuffer = n.resolveColorBuffer, this.resolveDepthBuffer = n.resolveDepthBuffer, this.resolveStencilBuffer = n.resolveStencilBuffer, this.storeMultisampledColorBuffer = n.storeMultisampledColorBuffer, this.storeMultisampledDepthBuffer = n.storeMultisampledDepthBuffer, this.storeMultisampledStencilBuffer = n.storeMultisampledStencilBuffer, this._depthTexture = null, this.depthTexture = n.depthTexture, this.samples = n.samples, this.multiview = n.multiview, this.useArrayDepthTexture = n.useArrayDepthTexture;
        }
        _setTextureOptions(t = {}) {
          let e = { minFilter: Me, generateMipmaps: false, flipY: false, internalFormat: null };
          t.mapping !== void 0 && (e.mapping = t.mapping), t.wrapS !== void 0 && (e.wrapS = t.wrapS), t.wrapT !== void 0 && (e.wrapT = t.wrapT), t.wrapR !== void 0 && (e.wrapR = t.wrapR), t.magFilter !== void 0 && (e.magFilter = t.magFilter), t.minFilter !== void 0 && (e.minFilter = t.minFilter), t.format !== void 0 && (e.format = t.format), t.type !== void 0 && (e.type = t.type), t.anisotropy !== void 0 && (e.anisotropy = t.anisotropy), t.colorSpace !== void 0 && (e.colorSpace = t.colorSpace), t.flipY !== void 0 && (e.flipY = t.flipY), t.generateMipmaps !== void 0 && (e.generateMipmaps = t.generateMipmaps), t.mipmapsAutoUpdate !== void 0 && (e.mipmapsAutoUpdate = t.mipmapsAutoUpdate), t.internalFormat !== void 0 && (e.internalFormat = t.internalFormat);
          for (let n = 0; n < this.textures.length; n++) this.textures[n].setValues(e);
        }
        get texture() {
          return this.textures[0];
        }
        set texture(t) {
          this.textures[0] = t;
        }
        set depthTexture(t) {
          this._depthTexture !== null && this._depthTexture.renderTarget === this && (this._depthTexture.renderTarget = null), t !== null && t.renderTarget === null && (t.renderTarget = this), this._depthTexture = t;
        }
        get depthTexture() {
          return this._depthTexture;
        }
        setSize(t, e, n = 1) {
          if (this.width !== t || this.height !== e || this.depth !== n) {
            this.width = t, this.height = e, this.depth = n;
            for (let r = 0, a = this.textures.length; r < a; r++) {
              let o = this.textures[r], l = o.images ? o.images[0] : o.image;
              l.width = t, l.height = e, l.depth = n, o.isData3DTexture !== true && (o.isArrayTexture = l.depth > 1);
            }
            let i = this._depthTexture;
            this.textures.length === 0 && i !== null && i.renderTarget === this && (i.image.width = t, i.image.height = e, i.image.depth = n), this.dispose();
          }
          this.viewport.set(0, 0, t, e), this.scissor.set(0, 0, t, e);
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          this.width = t.width, this.height = t.height, this.depth = t.depth, this.scissor.copy(t.scissor), this.scissorTest = t.scissorTest, this.viewport.copy(t.viewport), this.textures.length = 0;
          for (let e = 0, n = t.textures.length; e < n; e++) {
            this.textures[e] = t.textures[e].clone(), this.textures[e].isRenderTargetTexture = true, this.textures[e].renderTarget = this;
            let i = Object.assign({}, t.textures[e].image);
            this.textures[e].source = new pn(i);
          }
          if (this.depthBuffer = t.depthBuffer, this.stencilBuffer = t.stencilBuffer, this.resolveColorBuffer = t.resolveColorBuffer, this.resolveDepthBuffer = t.resolveDepthBuffer, this.resolveStencilBuffer = t.resolveStencilBuffer, this.storeMultisampledColorBuffer = t.storeMultisampledColorBuffer, this.storeMultisampledDepthBuffer = t.storeMultisampledDepthBuffer, this.storeMultisampledStencilBuffer = t.storeMultisampledStencilBuffer, t.depthTexture !== null) if (t.depthTexture.renderTarget === t) {
            let e = t.depthTexture.clone();
            e.renderTarget = null, this.depthTexture = e;
          } else this.depthTexture = t.depthTexture;
          else this.depthTexture = null;
          return this.samples = t.samples, this.multiview = t.multiview, this.useArrayDepthTexture = t.useArrayDepthTexture, this;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
      };
      Qe = class extends vr {
        constructor(t = 1, e = 1, n = {}) {
          super(t, e, n), this.isWebGLRenderTarget = true;
        }
      };
      Es = class extends Ee {
        constructor(t = null, e = 1, n = 1, i = 1) {
          super(null), this.isDataArrayTexture = true, this.image = { data: t, width: e, height: n, depth: i }, this.magFilter = _e, this.minFilter = _e, this.wrapR = nn, this.generateMipmaps = false, this.flipY = false, this.unpackAlignment = 1, this.layerUpdates = /* @__PURE__ */ new Set();
        }
        copy(t) {
          return super.copy(t), this.wrapR = t.wrapR, this;
        }
        addLayerUpdate(t) {
          this.layerUpdates.add(t);
        }
        clearLayerUpdates() {
          this.layerUpdates.clear();
        }
      };
      ws = class extends Ee {
        constructor(t = null, e = 1, n = 1, i = 1) {
          super(null), this.isData3DTexture = true, this.image = { data: t, width: e, height: n, depth: i }, this.magFilter = _e, this.minFilter = _e, this.wrapR = nn, this.generateMipmaps = false, this.flipY = false, this.unpackAlignment = 1;
        }
        copy(t) {
          return super.copy(t), this.wrapR = t.wrapR, this;
        }
      };
      Wt = (_a5 = class {
        constructor(t, e, n, i, r, a, o, l, c, h, d, u, f, p, x, m) {
          this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], t !== void 0 && this.set(t, e, n, i, r, a, o, l, c, h, d, u, f, p, x, m);
        }
        set(t, e, n, i, r, a, o, l, c, h, d, u, f, p, x, m) {
          let g = this.elements;
          return g[0] = t, g[4] = e, g[8] = n, g[12] = i, g[1] = r, g[5] = a, g[9] = o, g[13] = l, g[2] = c, g[6] = h, g[10] = d, g[14] = u, g[3] = f, g[7] = p, g[11] = x, g[15] = m, this;
        }
        identity() {
          return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), this;
        }
        clone() {
          return new _a5().fromArray(this.elements);
        }
        copy(t) {
          let e = this.elements, n = t.elements;
          return e[0] = n[0], e[1] = n[1], e[2] = n[2], e[3] = n[3], e[4] = n[4], e[5] = n[5], e[6] = n[6], e[7] = n[7], e[8] = n[8], e[9] = n[9], e[10] = n[10], e[11] = n[11], e[12] = n[12], e[13] = n[13], e[14] = n[14], e[15] = n[15], this;
        }
        copyPosition(t) {
          let e = this.elements, n = t.elements;
          return e[12] = n[12], e[13] = n[13], e[14] = n[14], this;
        }
        setFromMatrix3(t) {
          let e = t.elements;
          return this.set(e[0], e[3], e[6], 0, e[1], e[4], e[7], 0, e[2], e[5], e[8], 0, 0, 0, 0, 1), this;
        }
        extractBasis(t, e, n) {
          return this.determinantAffine() === 0 ? (t.set(1, 0, 0), e.set(0, 1, 0), n.set(0, 0, 1), this) : (t.setFromMatrixColumn(this, 0), e.setFromMatrixColumn(this, 1), n.setFromMatrixColumn(this, 2), this);
        }
        makeBasis(t, e, n) {
          return this.set(t.x, e.x, n.x, 0, t.y, e.y, n.y, 0, t.z, e.z, n.z, 0, 0, 0, 0, 1), this;
        }
        extractRotation(t) {
          if (t.determinantAffine() === 0) return this.identity();
          let e = this.elements, n = t.elements, i = 1 / ns.setFromMatrixColumn(t, 0).length(), r = 1 / ns.setFromMatrixColumn(t, 1).length(), a = 1 / ns.setFromMatrixColumn(t, 2).length();
          return e[0] = n[0] * i, e[1] = n[1] * i, e[2] = n[2] * i, e[3] = 0, e[4] = n[4] * r, e[5] = n[5] * r, e[6] = n[6] * r, e[7] = 0, e[8] = n[8] * a, e[9] = n[9] * a, e[10] = n[10] * a, e[11] = 0, e[12] = 0, e[13] = 0, e[14] = 0, e[15] = 1, this;
        }
        makeRotationFromEuler(t) {
          let e = this.elements, n = t.x, i = t.y, r = t.z, a = Math.cos(n), o = Math.sin(n), l = Math.cos(i), c = Math.sin(i), h = Math.cos(r), d = Math.sin(r);
          if (t.order === "XYZ") {
            let u = a * h, f = a * d, p = o * h, x = o * d;
            e[0] = l * h, e[4] = -l * d, e[8] = c, e[1] = f + p * c, e[5] = u - x * c, e[9] = -o * l, e[2] = x - u * c, e[6] = p + f * c, e[10] = a * l;
          } else if (t.order === "YXZ") {
            let u = l * h, f = l * d, p = c * h, x = c * d;
            e[0] = u + x * o, e[4] = p * o - f, e[8] = a * c, e[1] = a * d, e[5] = a * h, e[9] = -o, e[2] = f * o - p, e[6] = x + u * o, e[10] = a * l;
          } else if (t.order === "ZXY") {
            let u = l * h, f = l * d, p = c * h, x = c * d;
            e[0] = u - x * o, e[4] = -a * d, e[8] = p + f * o, e[1] = f + p * o, e[5] = a * h, e[9] = x - u * o, e[2] = -a * c, e[6] = o, e[10] = a * l;
          } else if (t.order === "ZYX") {
            let u = a * h, f = a * d, p = o * h, x = o * d;
            e[0] = l * h, e[4] = p * c - f, e[8] = u * c + x, e[1] = l * d, e[5] = x * c + u, e[9] = f * c - p, e[2] = -c, e[6] = o * l, e[10] = a * l;
          } else if (t.order === "YZX") {
            let u = a * l, f = a * c, p = o * l, x = o * c;
            e[0] = l * h, e[4] = x - u * d, e[8] = p * d + f, e[1] = d, e[5] = a * h, e[9] = -o * h, e[2] = -c * h, e[6] = f * d + p, e[10] = u - x * d;
          } else if (t.order === "XZY") {
            let u = a * l, f = a * c, p = o * l, x = o * c;
            e[0] = l * h, e[4] = -d, e[8] = c * h, e[1] = u * d + x, e[5] = a * h, e[9] = f * d - p, e[2] = p * d - f, e[6] = o * h, e[10] = x * d + u;
          }
          return e[3] = 0, e[7] = 0, e[11] = 0, e[12] = 0, e[13] = 0, e[14] = 0, e[15] = 1, this;
        }
        makeRotationFromQuaternion(t) {
          return this.compose(Xg, t, qg);
        }
        lookAt(t, e, n) {
          let i = this.elements;
          return ln.subVectors(t, e), ln.lengthSq() === 0 && (ln.z = 1), ln.normalize(), hi.crossVectors(n, ln), hi.lengthSq() === 0 && (Math.abs(n.z) === 1 ? ln.x += 1e-4 : ln.z += 1e-4, ln.normalize(), hi.crossVectors(n, ln)), hi.normalize(), fa.crossVectors(ln, hi), i[0] = hi.x, i[4] = fa.x, i[8] = ln.x, i[1] = hi.y, i[5] = fa.y, i[9] = ln.y, i[2] = hi.z, i[6] = fa.z, i[10] = ln.z, this;
        }
        multiply(t) {
          return this.multiplyMatrices(this, t);
        }
        premultiply(t) {
          return this.multiplyMatrices(t, this);
        }
        multiplyMatrices(t, e) {
          let n = t.elements, i = e.elements, r = this.elements, a = n[0], o = n[4], l = n[8], c = n[12], h = n[1], d = n[5], u = n[9], f = n[13], p = n[2], x = n[6], m = n[10], g = n[14], v = n[3], M = n[7], y = n[11], E = n[15], A = i[0], _ = i[4], b = i[8], I = i[12], w = i[1], L = i[5], F = i[9], U = i[13], O = i[2], G = i[6], q = i[10], V = i[14], Q = i[3], W = i[7], j = i[11], ht = i[15];
          return r[0] = a * A + o * w + l * O + c * Q, r[4] = a * _ + o * L + l * G + c * W, r[8] = a * b + o * F + l * q + c * j, r[12] = a * I + o * U + l * V + c * ht, r[1] = h * A + d * w + u * O + f * Q, r[5] = h * _ + d * L + u * G + f * W, r[9] = h * b + d * F + u * q + f * j, r[13] = h * I + d * U + u * V + f * ht, r[2] = p * A + x * w + m * O + g * Q, r[6] = p * _ + x * L + m * G + g * W, r[10] = p * b + x * F + m * q + g * j, r[14] = p * I + x * U + m * V + g * ht, r[3] = v * A + M * w + y * O + E * Q, r[7] = v * _ + M * L + y * G + E * W, r[11] = v * b + M * F + y * q + E * j, r[15] = v * I + M * U + y * V + E * ht, this;
        }
        multiplyScalar(t) {
          let e = this.elements;
          return e[0] *= t, e[4] *= t, e[8] *= t, e[12] *= t, e[1] *= t, e[5] *= t, e[9] *= t, e[13] *= t, e[2] *= t, e[6] *= t, e[10] *= t, e[14] *= t, e[3] *= t, e[7] *= t, e[11] *= t, e[15] *= t, this;
        }
        determinant() {
          let t = this.elements, e = t[0], n = t[4], i = t[8], r = t[12], a = t[1], o = t[5], l = t[9], c = t[13], h = t[2], d = t[6], u = t[10], f = t[14], p = t[3], x = t[7], m = t[11], g = t[15], v = l * f - c * u, M = o * f - c * d, y = o * u - l * d, E = a * f - c * h, A = a * u - l * h, _ = a * d - o * h;
          return e * (x * v - m * M + g * y) - n * (p * v - m * E + g * A) + i * (p * M - x * E + g * _) - r * (p * y - x * A + m * _);
        }
        determinantAffine() {
          let t = this.elements, e = t[0], n = t[4], i = t[8], r = t[1], a = t[5], o = t[9], l = t[2], c = t[6], h = t[10];
          return e * (a * h - o * c) - n * (r * h - o * l) + i * (r * c - a * l);
        }
        transpose() {
          let t = this.elements, e;
          return e = t[1], t[1] = t[4], t[4] = e, e = t[2], t[2] = t[8], t[8] = e, e = t[6], t[6] = t[9], t[9] = e, e = t[3], t[3] = t[12], t[12] = e, e = t[7], t[7] = t[13], t[13] = e, e = t[11], t[11] = t[14], t[14] = e, this;
        }
        setPosition(t, e, n) {
          let i = this.elements;
          return t.isVector3 ? (i[12] = t.x, i[13] = t.y, i[14] = t.z) : (i[12] = t, i[13] = e, i[14] = n), this;
        }
        invert() {
          let t = this.elements, e = t[0], n = t[1], i = t[2], r = t[3], a = t[4], o = t[5], l = t[6], c = t[7], h = t[8], d = t[9], u = t[10], f = t[11], p = t[12], x = t[13], m = t[14], g = t[15], v = e * o - n * a, M = e * l - i * a, y = e * c - r * a, E = n * l - i * o, A = n * c - r * o, _ = i * c - r * l, b = h * x - d * p, I = h * m - u * p, w = h * g - f * p, L = d * m - u * x, F = d * g - f * x, U = u * g - f * m, O = v * U - M * F + y * L + E * w - A * I + _ * b;
          if (O === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          let G = 1 / O;
          return t[0] = (o * U - l * F + c * L) * G, t[1] = (i * F - n * U - r * L) * G, t[2] = (x * _ - m * A + g * E) * G, t[3] = (u * A - d * _ - f * E) * G, t[4] = (l * w - a * U - c * I) * G, t[5] = (e * U - i * w + r * I) * G, t[6] = (m * y - p * _ - g * M) * G, t[7] = (h * _ - u * y + f * M) * G, t[8] = (a * F - o * w + c * b) * G, t[9] = (n * w - e * F - r * b) * G, t[10] = (p * A - x * y + g * v) * G, t[11] = (d * y - h * A - f * v) * G, t[12] = (o * I - a * L - l * b) * G, t[13] = (e * L - n * I + i * b) * G, t[14] = (x * M - p * E - m * v) * G, t[15] = (h * E - d * M + u * v) * G, this;
        }
        scale(t) {
          let e = this.elements, n = t.x, i = t.y, r = t.z;
          return e[0] *= n, e[4] *= i, e[8] *= r, e[1] *= n, e[5] *= i, e[9] *= r, e[2] *= n, e[6] *= i, e[10] *= r, e[3] *= n, e[7] *= i, e[11] *= r, this;
        }
        getMaxScaleOnAxis() {
          let t = this.elements, e = t[0] * t[0] + t[1] * t[1] + t[2] * t[2], n = t[4] * t[4] + t[5] * t[5] + t[6] * t[6], i = t[8] * t[8] + t[9] * t[9] + t[10] * t[10];
          return Math.sqrt(Math.max(e, n, i));
        }
        makeTranslation(t, e, n) {
          return t.isVector3 ? this.set(1, 0, 0, t.x, 0, 1, 0, t.y, 0, 0, 1, t.z, 0, 0, 0, 1) : this.set(1, 0, 0, t, 0, 1, 0, e, 0, 0, 1, n, 0, 0, 0, 1), this;
        }
        makeRotationX(t) {
          let e = Math.cos(t), n = Math.sin(t);
          return this.set(1, 0, 0, 0, 0, e, -n, 0, 0, n, e, 0, 0, 0, 0, 1), this;
        }
        makeRotationY(t) {
          let e = Math.cos(t), n = Math.sin(t);
          return this.set(e, 0, n, 0, 0, 1, 0, 0, -n, 0, e, 0, 0, 0, 0, 1), this;
        }
        makeRotationZ(t) {
          let e = Math.cos(t), n = Math.sin(t);
          return this.set(e, -n, 0, 0, n, e, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), this;
        }
        makeRotationAxis(t, e) {
          let n = Math.cos(e), i = Math.sin(e), r = 1 - n, a = t.x, o = t.y, l = t.z, c = r * a, h = r * o;
          return this.set(c * a + n, c * o - i * l, c * l + i * o, 0, c * o + i * l, h * o + n, h * l - i * a, 0, c * l - i * o, h * l + i * a, r * l * l + n, 0, 0, 0, 0, 1), this;
        }
        makeScale(t, e, n) {
          return this.set(t, 0, 0, 0, 0, e, 0, 0, 0, 0, n, 0, 0, 0, 0, 1), this;
        }
        makeShear(t, e, n, i, r, a) {
          return this.set(1, n, r, 0, t, 1, a, 0, e, i, 1, 0, 0, 0, 0, 1), this;
        }
        compose(t, e, n) {
          let i = this.elements, r = e._x, a = e._y, o = e._z, l = e._w, c = r + r, h = a + a, d = o + o, u = r * c, f = r * h, p = r * d, x = a * h, m = a * d, g = o * d, v = l * c, M = l * h, y = l * d, E = n.x, A = n.y, _ = n.z;
          return i[0] = (1 - (x + g)) * E, i[1] = (f + y) * E, i[2] = (p - M) * E, i[3] = 0, i[4] = (f - y) * A, i[5] = (1 - (u + g)) * A, i[6] = (m + v) * A, i[7] = 0, i[8] = (p + M) * _, i[9] = (m - v) * _, i[10] = (1 - (u + x)) * _, i[11] = 0, i[12] = t.x, i[13] = t.y, i[14] = t.z, i[15] = 1, this;
        }
        decompose(t, e, n) {
          let i = this.elements;
          t.x = i[12], t.y = i[13], t.z = i[14];
          let r = this.determinantAffine();
          if (r === 0) return n.set(1, 1, 1), e.identity(), this;
          let a = ns.set(i[0], i[1], i[2]).length(), o = ns.set(i[4], i[5], i[6]).length(), l = ns.set(i[8], i[9], i[10]).length();
          r < 0 && (a = -a), yn.copy(this);
          let c = 1 / a, h = 1 / o, d = 1 / l;
          return yn.elements[0] *= c, yn.elements[1] *= c, yn.elements[2] *= c, yn.elements[4] *= h, yn.elements[5] *= h, yn.elements[6] *= h, yn.elements[8] *= d, yn.elements[9] *= d, yn.elements[10] *= d, e.setFromRotationMatrix(yn), n.x = a, n.y = o, n.z = l, this;
        }
        makePerspective(t, e, n, i, r, a, o = hn, l = false) {
          let c = this.elements, h = 2 * r / (e - t), d = 2 * r / (n - i), u = (e + t) / (e - t), f = (n + i) / (n - i), p, x;
          if (l) p = r / (a - r), x = a * r / (a - r);
          else if (o === hn) p = -(a + r) / (a - r), x = -2 * a * r / (a - r);
          else if (o === ki) p = -a / (a - r), x = -a * r / (a - r);
          else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + o);
          return c[0] = h, c[4] = 0, c[8] = u, c[12] = 0, c[1] = 0, c[5] = d, c[9] = f, c[13] = 0, c[2] = 0, c[6] = 0, c[10] = p, c[14] = x, c[3] = 0, c[7] = 0, c[11] = -1, c[15] = 0, this;
        }
        makeOrthographic(t, e, n, i, r, a, o = hn, l = false) {
          let c = this.elements, h = 2 / (e - t), d = 2 / (n - i), u = -(e + t) / (e - t), f = -(n + i) / (n - i), p, x;
          if (l) p = 1 / (a - r), x = a / (a - r);
          else if (o === hn) p = -2 / (a - r), x = -(a + r) / (a - r);
          else if (o === ki) p = -1 / (a - r), x = -r / (a - r);
          else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + o);
          return c[0] = h, c[4] = 0, c[8] = 0, c[12] = u, c[1] = 0, c[5] = d, c[9] = 0, c[13] = f, c[2] = 0, c[6] = 0, c[10] = p, c[14] = x, c[3] = 0, c[7] = 0, c[11] = 0, c[15] = 1, this;
        }
        equals(t) {
          let e = this.elements, n = t.elements;
          for (let i = 0; i < 16; i++) if (e[i] !== n[i]) return false;
          return true;
        }
        fromArray(t, e = 0) {
          for (let n = 0; n < 16; n++) this.elements[n] = t[n + e];
          return this;
        }
        toArray(t = [], e = 0) {
          let n = this.elements;
          return t[e] = n[0], t[e + 1] = n[1], t[e + 2] = n[2], t[e + 3] = n[3], t[e + 4] = n[4], t[e + 5] = n[5], t[e + 6] = n[6], t[e + 7] = n[7], t[e + 8] = n[8], t[e + 9] = n[9], t[e + 10] = n[10], t[e + 11] = n[11], t[e + 12] = n[12], t[e + 13] = n[13], t[e + 14] = n[14], t[e + 15] = n[15], t;
        }
      }, _a5.prototype.isMatrix4 = true, _a5);
      ns = new C();
      yn = new Wt();
      Xg = new C(0, 0, 0);
      qg = new C(1, 1, 1);
      hi = new C();
      fa = new C();
      ln = new C();
      Dd = new Wt();
      Nd = new ze();
      wn = class s2 {
        constructor(t = 0, e = 0, n = 0, i = s2.DEFAULT_ORDER) {
          this.isEuler = true, this._x = t, this._y = e, this._z = n, this._order = i;
        }
        get x() {
          return this._x;
        }
        set x(t) {
          this._x = t, this._onChangeCallback();
        }
        get y() {
          return this._y;
        }
        set y(t) {
          this._y = t, this._onChangeCallback();
        }
        get z() {
          return this._z;
        }
        set z(t) {
          this._z = t, this._onChangeCallback();
        }
        get order() {
          return this._order;
        }
        set order(t) {
          this._order = t, this._onChangeCallback();
        }
        set(t, e, n, i = this._order) {
          return this._x = t, this._y = e, this._z = n, this._order = i, this._onChangeCallback(), this;
        }
        clone() {
          return new this.constructor(this._x, this._y, this._z, this._order);
        }
        copy(t) {
          return this._x = t._x, this._y = t._y, this._z = t._z, this._order = t._order, this._onChangeCallback(), this;
        }
        setFromRotationMatrix(t, e = this._order, n = true) {
          let i = t.elements, r = i[0], a = i[4], o = i[8], l = i[1], c = i[5], h = i[9], d = i[2], u = i[6], f = i[10];
          switch (e) {
            case "XYZ":
              this._y = Math.asin(kt(o, -1, 1)), Math.abs(o) < 0.9999999 ? (this._x = Math.atan2(-h, f), this._z = Math.atan2(-a, r)) : (this._x = Math.atan2(u, c), this._z = 0);
              break;
            case "YXZ":
              this._x = Math.asin(-kt(h, -1, 1)), Math.abs(h) < 0.9999999 ? (this._y = Math.atan2(o, f), this._z = Math.atan2(l, c)) : (this._y = Math.atan2(-d, r), this._z = 0);
              break;
            case "ZXY":
              this._x = Math.asin(kt(u, -1, 1)), Math.abs(u) < 0.9999999 ? (this._y = Math.atan2(-d, f), this._z = Math.atan2(-a, c)) : (this._y = 0, this._z = Math.atan2(l, r));
              break;
            case "ZYX":
              this._y = Math.asin(-kt(d, -1, 1)), Math.abs(d) < 0.9999999 ? (this._x = Math.atan2(u, f), this._z = Math.atan2(l, r)) : (this._x = 0, this._z = Math.atan2(-a, c));
              break;
            case "YZX":
              this._z = Math.asin(kt(l, -1, 1)), Math.abs(l) < 0.9999999 ? (this._x = Math.atan2(-h, c), this._y = Math.atan2(-d, r)) : (this._x = 0, this._y = Math.atan2(o, f));
              break;
            case "XZY":
              this._z = Math.asin(-kt(a, -1, 1)), Math.abs(a) < 0.9999999 ? (this._x = Math.atan2(u, c), this._y = Math.atan2(o, r)) : (this._x = Math.atan2(-h, f), this._y = 0);
              break;
            default:
              gt("Euler: .setFromRotationMatrix() encountered an unknown order: " + e);
          }
          return this._order = e, n === true && this._onChangeCallback(), this;
        }
        setFromQuaternion(t, e, n) {
          return Dd.makeRotationFromQuaternion(t), this.setFromRotationMatrix(Dd, e, n);
        }
        setFromVector3(t, e = this._order) {
          return this.set(t.x, t.y, t.z, e);
        }
        reorder(t) {
          return Nd.setFromEuler(this), this.setFromQuaternion(Nd, t);
        }
        equals(t) {
          return t._x === this._x && t._y === this._y && t._z === this._z && t._order === this._order;
        }
        fromArray(t) {
          return this._x = t[0], this._y = t[1], this._z = t[2], t[3] !== void 0 && (this._order = t[3]), this._onChangeCallback(), this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this._x, t[e + 1] = this._y, t[e + 2] = this._z, t[e + 3] = this._order, t;
        }
        _onChange(t) {
          return this._onChangeCallback = t, this;
        }
        _onChangeCallback() {
        }
        *[Symbol.iterator]() {
          yield this._x, yield this._y, yield this._z, yield this._order;
        }
      };
      wn.DEFAULT_ORDER = "XYZ";
      Rs = class {
        constructor() {
          this.mask = 1;
        }
        set(t) {
          this.mask = (1 << t | 0) >>> 0;
        }
        enable(t) {
          this.mask |= 1 << t | 0;
        }
        enableAll() {
          this.mask = -1;
        }
        toggle(t) {
          this.mask ^= 1 << t | 0;
        }
        disable(t) {
          this.mask &= ~(1 << t | 0);
        }
        disableAll() {
          this.mask = 0;
        }
        test(t) {
          return (this.mask & t.mask) !== 0;
        }
        isEnabled(t) {
          return (this.mask & (1 << t | 0)) !== 0;
        }
      };
      Yg = 0;
      Ud = new C();
      is = new ze();
      qn = new Wt();
      pa = new C();
      $s = new C();
      Zg = new C();
      Jg = new ze();
      Fd = new C(1, 0, 0);
      Od = new C(0, 1, 0);
      Bd = new C(0, 0, 1);
      zd = { type: "added" };
      $g = { type: "removed" };
      ss = { type: "childadded", child: null };
      Cc = { type: "childremoved", child: null };
      Ic = true;
      Pc = true;
      de = class s3 extends un {
        constructor() {
          super(), this.isObject3D = true, Object.defineProperty(this, "id", { value: Yg++ }), this.uuid = _n(), this.name = "", this.type = "Object3D", this.parent = null, this.children = [], this.up = s3.DEFAULT_UP.clone();
          let t = new C(), e = new wn(), n = new ze(), i = new C(1, 1, 1);
          function r() {
            n.setFromEuler(e, false);
          }
          function a() {
            e.setFromQuaternion(n, void 0, false);
          }
          e._onChange(r), n._onChange(a), Object.defineProperties(this, { position: { configurable: true, enumerable: true, value: t }, rotation: { configurable: true, enumerable: true, value: e }, quaternion: { configurable: true, enumerable: true, value: n }, scale: { configurable: true, enumerable: true, value: i }, modelViewMatrix: { value: new Wt() }, normalMatrix: { value: new Xt() } }), this.matrix = new Wt(), this.matrixWorld = new Wt(), this.matrixAutoUpdate = Ic, this.matrixWorldAutoUpdate = Pc, this.matrixWorldNeedsUpdate = false, this.layers = new Rs(), this.visible = true, this.castShadow = false, this.receiveShadow = false, this.frustumCulled = true, this.renderOrder = 0, this.animations = [], this.customDepthMaterial = void 0, this.customDistanceMaterial = void 0, this.static = false, this.userData = {}, this.pivot = null;
        }
        onBeforeShadow() {
        }
        onAfterShadow() {
        }
        onBeforeRender() {
        }
        onAfterRender() {
        }
        applyMatrix4(t) {
          this.matrixAutoUpdate && this.updateMatrix(), this.matrix.premultiply(t), this.matrix.decompose(this.position, this.quaternion, this.scale), this.pivot !== null && this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot);
        }
        applyQuaternion(t) {
          return this.quaternion.premultiply(t), this;
        }
        setRotationFromAxisAngle(t, e) {
          this.quaternion.setFromAxisAngle(t, e);
        }
        setRotationFromEuler(t) {
          this.quaternion.setFromEuler(t, true);
        }
        setRotationFromMatrix(t) {
          this.quaternion.setFromRotationMatrix(t);
        }
        setRotationFromQuaternion(t) {
          this.quaternion.copy(t);
        }
        rotateOnAxis(t, e) {
          return is.setFromAxisAngle(t, e), this.quaternion.multiply(is), this;
        }
        rotateOnWorldAxis(t, e) {
          return is.setFromAxisAngle(t, e), this.quaternion.premultiply(is), this;
        }
        rotateX(t) {
          return this.rotateOnAxis(Fd, t);
        }
        rotateY(t) {
          return this.rotateOnAxis(Od, t);
        }
        rotateZ(t) {
          return this.rotateOnAxis(Bd, t);
        }
        translateOnAxis(t, e) {
          return Ud.copy(t).applyQuaternion(this.quaternion), this.position.add(Ud.multiplyScalar(e)), this;
        }
        translateX(t) {
          return this.translateOnAxis(Fd, t);
        }
        translateY(t) {
          return this.translateOnAxis(Od, t);
        }
        translateZ(t) {
          return this.translateOnAxis(Bd, t);
        }
        localToWorld(t) {
          return this.updateWorldMatrix(true, false), t.applyMatrix4(this.matrixWorld);
        }
        worldToLocal(t) {
          return this.updateWorldMatrix(true, false), t.applyMatrix4(qn.copy(this.matrixWorld).invert());
        }
        lookAt(t, e, n) {
          t.isVector3 ? pa.copy(t) : pa.set(t, e, n);
          let i = this.parent;
          this.updateWorldMatrix(true, false), $s.setFromMatrixPosition(this.matrixWorld), this.isCamera || this.isLight ? qn.lookAt($s, pa, this.up) : qn.lookAt(pa, $s, this.up), this.quaternion.setFromRotationMatrix(qn), i && (qn.extractRotation(i.matrixWorld), is.setFromRotationMatrix(qn), this.quaternion.premultiply(is.invert()));
        }
        add(t) {
          if (arguments.length > 1) {
            for (let e = 0; e < arguments.length; e++) this.add(arguments[e]);
            return this;
          }
          return t === this ? (Lt("Object3D.add: object can't be added as a child of itself.", t), this) : (t && t.isObject3D ? (t.removeFromParent(), t.parent = this, this.children.push(t), t.dispatchEvent(zd), ss.child = t, this.dispatchEvent(ss), ss.child = null) : Lt("Object3D.add: object not an instance of THREE.Object3D.", t), this);
        }
        remove(t) {
          if (arguments.length > 1) {
            for (let n = 0; n < arguments.length; n++) this.remove(arguments[n]);
            return this;
          }
          let e = this.children.indexOf(t);
          return e !== -1 && (t.parent = null, this.children.splice(e, 1), t.dispatchEvent($g), Cc.child = t, this.dispatchEvent(Cc), Cc.child = null), this;
        }
        removeFromParent() {
          let t = this.parent;
          return t !== null && t.remove(this), this;
        }
        clear() {
          return this.remove(...this.children);
        }
        attach(t) {
          return this.updateWorldMatrix(true, false), qn.copy(this.matrixWorld).invert(), t.parent !== null && (t.parent.updateWorldMatrix(true, false), qn.multiply(t.parent.matrixWorld)), t.applyMatrix4(qn), t.removeFromParent(), t.parent = this, this.children.push(t), t.updateWorldMatrix(false, true), t.dispatchEvent(zd), ss.child = t, this.dispatchEvent(ss), ss.child = null, this;
        }
        getObjectById(t) {
          return this.getObjectByProperty("id", t);
        }
        getObjectByName(t) {
          return this.getObjectByProperty("name", t);
        }
        getObjectByProperty(t, e) {
          if (this[t] === e) return this;
          for (let n = 0, i = this.children.length; n < i; n++) {
            let a = this.children[n].getObjectByProperty(t, e);
            if (a !== void 0) return a;
          }
        }
        getObjectsByProperty(t, e, n = []) {
          this[t] === e && n.push(this);
          let i = this.children;
          for (let r = 0, a = i.length; r < a; r++) i[r].getObjectsByProperty(t, e, n);
          return n;
        }
        getWorldPosition(t) {
          return this.updateWorldMatrix(true, false), t.setFromMatrixPosition(this.matrixWorld);
        }
        getWorldQuaternion(t) {
          return this.updateWorldMatrix(true, false), this.matrixWorld.decompose($s, t, Zg), t;
        }
        getWorldScale(t) {
          return this.updateWorldMatrix(true, false), this.matrixWorld.decompose($s, Jg, t), t;
        }
        getWorldDirection(t) {
          this.updateWorldMatrix(true, false);
          let e = this.matrixWorld.elements;
          return t.set(e[8], e[9], e[10]).normalize();
        }
        raycast() {
        }
        intersectsFrustum() {
          return true;
        }
        traverse(t) {
          t(this);
          let e = this.children;
          for (let n = 0, i = e.length; n < i; n++) e[n].traverse(t);
        }
        traverseVisible(t) {
          if (this.visible === false) return;
          t(this);
          let e = this.children;
          for (let n = 0, i = e.length; n < i; n++) e[n].traverseVisible(t);
        }
        traverseAncestors(t) {
          let e = this.parent;
          e !== null && (t(e), e.traverseAncestors(t));
        }
        updateMatrix() {
          this.matrix.compose(this.position, this.quaternion, this.scale);
          let t = this.pivot;
          if (t !== null) {
            let e = t.x, n = t.y, i = t.z, r = this.matrix.elements;
            r[12] += e - r[0] * e - r[4] * n - r[8] * i, r[13] += n - r[1] * e - r[5] * n - r[9] * i, r[14] += i - r[2] * e - r[6] * n - r[10] * i;
          }
          this.matrixWorldNeedsUpdate = true;
        }
        updateMatrixWorld(t) {
          this.matrixAutoUpdate && this.updateMatrix(), (this.matrixWorldNeedsUpdate || t) && (this.matrixWorldAutoUpdate === true && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), this.matrixWorldNeedsUpdate = false, t = true);
          let e = this.children;
          for (let n = 0, i = e.length; n < i; n++) e[n].updateMatrixWorld(t);
        }
        updateWorldMatrix(t, e, n = false) {
          let i = this.parent;
          if (t === true && i !== null && i.updateWorldMatrix(true, false) === true && (n = true), this.matrixAutoUpdate && this.updateMatrix(), (this.matrixWorldNeedsUpdate || n) && (this.matrixWorldAutoUpdate === true && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), this.matrixWorldNeedsUpdate = false, n = true), e === true) {
            let r = this.children;
            for (let a = 0, o = r.length; a < o; a++) r[a].updateWorldMatrix(false, true, n);
          }
          return n;
        }
        toJSON(t) {
          let e = t === void 0 || typeof t == "string", n = {};
          e && (t = { geometries: {}, materials: {}, textures: {}, images: {}, shapes: {}, skeletons: {}, animations: {}, nodes: {} }, n.metadata = { version: 4.7, type: "Object", generator: "Object3D.toJSON" });
          let i = {};
          i.uuid = this.uuid, i.type = this.type, i.name = this.name, i.castShadow = this.castShadow, i.receiveShadow = this.receiveShadow, i.visible = this.visible, i.frustumCulled = this.frustumCulled, i.renderOrder = this.renderOrder, i.static = this.static, i.matrixAutoUpdate = this.matrixAutoUpdate, i.matrixWorldAutoUpdate = this.matrixWorldAutoUpdate, Object.keys(this.userData).length > 0 && (i.userData = this.userData), i.layers = this.layers.mask, i.matrix = this.matrix.toArray(), i.up = this.up.toArray(), this.pivot !== null && (i.pivot = this.pivot.toArray()), this.morphTargetDictionary !== void 0 && (i.morphTargetDictionary = Object.assign({}, this.morphTargetDictionary)), this.morphTargetInfluences !== void 0 && (i.morphTargetInfluences = this.morphTargetInfluences.slice()), this.isMesh && (i.count = this.count), this.isInstancedMesh && (i.type = "InstancedMesh", i.instanceMatrix = this.instanceMatrix.toJSON(), this.instanceColor !== null && (i.instanceColor = this.instanceColor.toJSON()), this.morphTexture !== null && (i.morphTexture = this.morphTexture.toJSON(t))), this.isBatchedMesh && (i.type = "BatchedMesh", i.perObjectFrustumCulled = this.perObjectFrustumCulled, i.sortObjects = this.sortObjects, i.drawRanges = this._drawRanges, i.reservedRanges = this._reservedRanges, i.geometryInfo = this._geometryInfo.map((o) => ({ ...o, boundingBox: o.boundingBox ? o.boundingBox.toJSON() : void 0, boundingSphere: o.boundingSphere ? o.boundingSphere.toJSON() : void 0 })), i.instanceInfo = this._instanceInfo.map((o) => ({ ...o })), i.availableInstanceIds = this._availableInstanceIds.slice(), i.availableGeometryIds = this._availableGeometryIds.slice(), i.nextIndexStart = this._nextIndexStart, i.nextVertexStart = this._nextVertexStart, i.geometryCount = this._geometryCount, i.maxInstanceCount = this._maxInstanceCount, i.maxVertexCount = this._maxVertexCount, i.maxIndexCount = this._maxIndexCount, i.geometryInitialized = this._geometryInitialized, i.matricesTexture = this._matricesTexture.toJSON(t), i.indirectTexture = this._indirectTexture.toJSON(t), this._colorsTexture !== null && (i.colorsTexture = this._colorsTexture.toJSON(t)), this.boundingSphere !== null && (i.boundingSphere = this.boundingSphere.toJSON()), this.boundingBox !== null && (i.boundingBox = this.boundingBox.toJSON()));
          function r(o, l) {
            return o[l.uuid] === void 0 && (o[l.uuid] = l.toJSON(t)), l.uuid;
          }
          if (this.isScene) this.background && (this.background.isColor ? i.background = this.background.toJSON() : this.background.isTexture && (i.background = this.background.toJSON(t).uuid)), this.environment && this.environment.isTexture && this.environment.isRenderTargetTexture !== true && (i.environment = this.environment.toJSON(t).uuid);
          else if (this.isMesh || this.isLine || this.isPoints) {
            i.geometry = r(t.geometries, this.geometry);
            let o = this.geometry.parameters;
            if (o !== void 0 && o.shapes !== void 0) {
              let l = o.shapes;
              if (Array.isArray(l)) for (let c = 0, h = l.length; c < h; c++) {
                let d = l[c];
                r(t.shapes, d);
              }
              else r(t.shapes, l);
            }
          }
          if (this.isSkinnedMesh && (i.bindMode = this.bindMode, i.bindMatrix = this.bindMatrix.toArray(), this.skeleton !== void 0 && (r(t.skeletons, this.skeleton), i.skeleton = this.skeleton.uuid)), this.material !== void 0) if (Array.isArray(this.material)) {
            let o = [];
            for (let l = 0, c = this.material.length; l < c; l++) o.push(r(t.materials, this.material[l]));
            i.material = o;
          } else i.material = r(t.materials, this.material);
          if (this.children.length > 0) {
            i.children = [];
            for (let o = 0; o < this.children.length; o++) i.children.push(this.children[o].toJSON(t).object);
          }
          if (this.animations.length > 0) {
            i.animations = [];
            for (let o = 0; o < this.animations.length; o++) {
              let l = this.animations[o];
              i.animations.push(r(t.animations, l));
            }
          }
          if (e) {
            let o = a(t.geometries), l = a(t.materials), c = a(t.textures), h = a(t.images), d = a(t.shapes), u = a(t.skeletons), f = a(t.animations), p = a(t.nodes);
            o.length > 0 && (n.geometries = o), l.length > 0 && (n.materials = l), c.length > 0 && (n.textures = c), h.length > 0 && (n.images = h), d.length > 0 && (n.shapes = d), u.length > 0 && (n.skeletons = u), f.length > 0 && (n.animations = f), p.length > 0 && (n.nodes = p);
          }
          return n.object = i, n;
          function a(o) {
            let l = [];
            for (let c in o) {
              let h = o[c];
              delete h.metadata, l.push(h);
            }
            return l;
          }
        }
        clone(t) {
          return new this.constructor().copy(this, t);
        }
        copy(t, e = true) {
          if (this.name = t.name, this.up.copy(t.up), this.position.copy(t.position), this.rotation.order = t.rotation.order, this.quaternion.copy(t.quaternion), this.scale.copy(t.scale), this.pivot = t.pivot !== null ? t.pivot.clone() : null, this.matrix.copy(t.matrix), this.matrixWorld.copy(t.matrixWorld), this.matrixAutoUpdate = t.matrixAutoUpdate, this.matrixWorldAutoUpdate = t.matrixWorldAutoUpdate, this.matrixWorldNeedsUpdate = t.matrixWorldNeedsUpdate, this.layers.mask = t.layers.mask, this.visible = t.visible, this.castShadow = t.castShadow, this.receiveShadow = t.receiveShadow, this.frustumCulled = t.frustumCulled, this.renderOrder = t.renderOrder, this.static = t.static, this.animations = t.animations.slice(), this.userData = JSON.parse(JSON.stringify(t.userData)), e === true) for (let n = 0; n < t.children.length; n++) {
            let i = t.children[n];
            this.add(i.clone());
          }
          return this;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
        static get DEFAULT_MATRIX_AUTO_UPDATE() {
          return qe('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'), Ic;
        }
        static set DEFAULT_MATRIX_AUTO_UPDATE(t) {
          qe('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'), Ic = t;
        }
        static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE() {
          return qe('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'), Pc;
        }
        static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(t) {
          qe('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'), Pc = t;
        }
      };
      de.DEFAULT_UP = new C(0, 1, 0);
      mi = class extends de {
        constructor() {
          super(), this.isGroup = true, this.type = "Group";
        }
      };
      Kg = { type: "move" };
      Cs = class {
        constructor() {
          this._targetRay = null, this._grip = null, this._hand = null;
        }
        getHandSpace() {
          return this._hand === null && (this._hand = new mi(), this._hand.matrixAutoUpdate = false, this._hand.visible = false, this._hand.joints = {}, this._hand.inputState = { pinching: false }), this._hand;
        }
        getTargetRaySpace() {
          return this._targetRay === null && (this._targetRay = new mi(), this._targetRay.matrixAutoUpdate = false, this._targetRay.visible = false, this._targetRay.hasLinearVelocity = false, this._targetRay.linearVelocity = new C(), this._targetRay.hasAngularVelocity = false, this._targetRay.angularVelocity = new C()), this._targetRay;
        }
        getGripSpace() {
          return this._grip === null && (this._grip = new mi(), this._grip.matrixAutoUpdate = false, this._grip.visible = false, this._grip.hasLinearVelocity = false, this._grip.linearVelocity = new C(), this._grip.hasAngularVelocity = false, this._grip.angularVelocity = new C(), this._grip.eventsEnabled = false), this._grip;
        }
        dispatchEvent(t) {
          return this._targetRay !== null && this._targetRay.dispatchEvent(t), this._grip !== null && this._grip.dispatchEvent(t), this._hand !== null && this._hand.dispatchEvent(t), this;
        }
        connect(t) {
          if (t && t.hand) {
            let e = this._hand;
            if (e) for (let n of t.hand.values()) this._getHandJoint(e, n);
          }
          return this.dispatchEvent({ type: "connected", data: t }), this;
        }
        disconnect(t) {
          return this.dispatchEvent({ type: "disconnected", data: t }), this._targetRay !== null && (this._targetRay.visible = false), this._grip !== null && (this._grip.visible = false), this._hand !== null && (this._hand.visible = false), this;
        }
        update(t, e, n) {
          let i = null, r = null, a = null, o = this._targetRay, l = this._grip, c = this._hand;
          if (t && e.session.visibilityState !== "visible-blurred") {
            if (c && t.hand) {
              a = true;
              for (let x of t.hand.values()) {
                let m = e.getJointPose(x, n), g = this._getHandJoint(c, x);
                m !== null && (g.matrix.fromArray(m.transform.matrix), g.matrix.decompose(g.position, g.quaternion, g.scale), g.matrixWorldNeedsUpdate = true, g.jointRadius = m.radius), g.visible = m !== null;
              }
              let h = c.joints["index-finger-tip"], d = c.joints["thumb-tip"], u = h.position.distanceTo(d.position), f = 0.02, p = 5e-3;
              c.inputState.pinching && u > f + p ? (c.inputState.pinching = false, this.dispatchEvent({ type: "pinchend", handedness: t.handedness, target: this })) : !c.inputState.pinching && u <= f - p && (c.inputState.pinching = true, this.dispatchEvent({ type: "pinchstart", handedness: t.handedness, target: this }));
            } else l !== null && t.gripSpace && (r = e.getPose(t.gripSpace, n), r !== null && (l.matrix.fromArray(r.transform.matrix), l.matrix.decompose(l.position, l.quaternion, l.scale), l.matrixWorldNeedsUpdate = true, r.linearVelocity ? (l.hasLinearVelocity = true, l.linearVelocity.copy(r.linearVelocity)) : l.hasLinearVelocity = false, r.angularVelocity ? (l.hasAngularVelocity = true, l.angularVelocity.copy(r.angularVelocity)) : l.hasAngularVelocity = false, l.eventsEnabled && l.dispatchEvent({ type: "gripUpdated", data: t, target: this })));
            o !== null && (i = e.getPose(t.targetRaySpace, n), i === null && r !== null && (i = r), i !== null && (o.matrix.fromArray(i.transform.matrix), o.matrix.decompose(o.position, o.quaternion, o.scale), o.matrixWorldNeedsUpdate = true, i.linearVelocity ? (o.hasLinearVelocity = true, o.linearVelocity.copy(i.linearVelocity)) : o.hasLinearVelocity = false, i.angularVelocity ? (o.hasAngularVelocity = true, o.angularVelocity.copy(i.angularVelocity)) : o.hasAngularVelocity = false, this.dispatchEvent(Kg)));
          }
          return o !== null && (o.visible = i !== null), l !== null && (l.visible = r !== null), c !== null && (c.visible = a !== null), this;
        }
        _getHandJoint(t, e) {
          if (t.joints[e.jointName] === void 0) {
            let n = new mi();
            n.matrixAutoUpdate = false, n.visible = false, t.joints[e.jointName] = n, t.add(n);
          }
          return t.joints[e.jointName];
        }
      };
      Np = { aliceblue: 15792383, antiquewhite: 16444375, aqua: 65535, aquamarine: 8388564, azure: 15794175, beige: 16119260, bisque: 16770244, black: 0, blanchedalmond: 16772045, blue: 255, blueviolet: 9055202, brown: 10824234, burlywood: 14596231, cadetblue: 6266528, chartreuse: 8388352, chocolate: 13789470, coral: 16744272, cornflowerblue: 6591981, cornsilk: 16775388, crimson: 14423100, cyan: 65535, darkblue: 139, darkcyan: 35723, darkgoldenrod: 12092939, darkgray: 11119017, darkgreen: 25600, darkgrey: 11119017, darkkhaki: 12433259, darkmagenta: 9109643, darkolivegreen: 5597999, darkorange: 16747520, darkorchid: 10040012, darkred: 9109504, darksalmon: 15308410, darkseagreen: 9419919, darkslateblue: 4734347, darkslategray: 3100495, darkslategrey: 3100495, darkturquoise: 52945, darkviolet: 9699539, deeppink: 16716947, deepskyblue: 49151, dimgray: 6908265, dimgrey: 6908265, dodgerblue: 2003199, firebrick: 11674146, floralwhite: 16775920, forestgreen: 2263842, fuchsia: 16711935, gainsboro: 14474460, ghostwhite: 16316671, gold: 16766720, goldenrod: 14329120, gray: 8421504, green: 32768, greenyellow: 11403055, grey: 8421504, honeydew: 15794160, hotpink: 16738740, indianred: 13458524, indigo: 4915330, ivory: 16777200, khaki: 15787660, lavender: 15132410, lavenderblush: 16773365, lawngreen: 8190976, lemonchiffon: 16775885, lightblue: 11393254, lightcoral: 15761536, lightcyan: 14745599, lightgoldenrodyellow: 16448210, lightgray: 13882323, lightgreen: 9498256, lightgrey: 13882323, lightpink: 16758465, lightsalmon: 16752762, lightseagreen: 2142890, lightskyblue: 8900346, lightslategray: 7833753, lightslategrey: 7833753, lightsteelblue: 11584734, lightyellow: 16777184, lime: 65280, limegreen: 3329330, linen: 16445670, magenta: 16711935, maroon: 8388608, mediumaquamarine: 6737322, mediumblue: 205, mediumorchid: 12211667, mediumpurple: 9662683, mediumseagreen: 3978097, mediumslateblue: 8087790, mediumspringgreen: 64154, mediumturquoise: 4772300, mediumvioletred: 13047173, midnightblue: 1644912, mintcream: 16121850, mistyrose: 16770273, moccasin: 16770229, navajowhite: 16768685, navy: 128, oldlace: 16643558, olive: 8421376, olivedrab: 7048739, orange: 16753920, orangered: 16729344, orchid: 14315734, palegoldenrod: 15657130, palegreen: 10025880, paleturquoise: 11529966, palevioletred: 14381203, papayawhip: 16773077, peachpuff: 16767673, peru: 13468991, pink: 16761035, plum: 14524637, powderblue: 11591910, purple: 8388736, rebeccapurple: 6697881, red: 16711680, rosybrown: 12357519, royalblue: 4286945, saddlebrown: 9127187, salmon: 16416882, sandybrown: 16032864, seagreen: 3050327, seashell: 16774638, sienna: 10506797, silver: 12632256, skyblue: 8900331, slateblue: 6970061, slategray: 7372944, slategrey: 7372944, snow: 16775930, springgreen: 65407, steelblue: 4620980, tan: 13808780, teal: 32896, thistle: 14204888, tomato: 16737095, turquoise: 4251856, violet: 15631086, wheat: 16113331, white: 16777215, whitesmoke: 16119285, yellow: 16776960, yellowgreen: 10145074 };
      Mn = { h: 0, s: 0, l: 0 };
      Ei = { h: 0, s: 0, l: 0 };
      bt = class {
        constructor(t, e, n) {
          return this.isColor = true, this.r = 1, this.g = 1, this.b = 1, this.set(t, e, n);
        }
        set(t, e, n) {
          if (e === void 0 && n === void 0) {
            let i = t;
            i && i.isColor ? this.copy(i) : typeof i == "number" ? this.setHex(i) : typeof i == "string" && this.setStyle(i);
          } else this.setRGB(t, e, n);
          return this;
        }
        setScalar(t) {
          return this.r = t, this.g = t, this.b = t, this;
        }
        setHex(t, e = en) {
          return t = Math.floor(t), this.r = (t >> 16 & 255) / 255, this.g = (t >> 8 & 255) / 255, this.b = (t & 255) / 255, ne.colorSpaceToWorking(this, e), this;
        }
        setRGB(t, e, n, i = ne.workingColorSpace) {
          return this.r = t, this.g = e, this.b = n, ne.colorSpaceToWorking(this, i), this;
        }
        setHSL(t, e, n, i = ne.workingColorSpace) {
          if (t = Ku(t, 1), e = kt(e, 0, 1), n = kt(n, 0, 1), e === 0) this.r = this.g = this.b = n;
          else {
            let r = n <= 0.5 ? n * (1 + e) : n + e - n * e, a = 2 * n - r;
            this.r = Lc(a, r, t + 1 / 3), this.g = Lc(a, r, t), this.b = Lc(a, r, t - 1 / 3);
          }
          return ne.colorSpaceToWorking(this, i), this;
        }
        setStyle(t, e = en) {
          function n(r) {
            r !== void 0 && parseFloat(r) < 1 && gt("Color: Alpha component of " + t + " will be ignored.");
          }
          let i;
          if (i = /^(\w+)\(([^\)]*)\)/.exec(t)) {
            let r, a = i[1], o = i[2];
            switch (a) {
              case "rgb":
              case "rgba":
                if (r = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o)) return n(r[4]), this.setRGB(Math.min(255, parseInt(r[1], 10)) / 255, Math.min(255, parseInt(r[2], 10)) / 255, Math.min(255, parseInt(r[3], 10)) / 255, e);
                if (r = /^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o)) return n(r[4]), this.setRGB(Math.min(100, parseFloat(r[1])) / 100, Math.min(100, parseFloat(r[2])) / 100, Math.min(100, parseFloat(r[3])) / 100, e);
                break;
              case "hsl":
              case "hsla":
                if (r = /^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o)) return n(r[4]), this.setHSL(parseFloat(r[1]) / 360, parseFloat(r[2]) / 100, parseFloat(r[3]) / 100, e);
                break;
              default:
                gt("Color: Unknown color model " + t);
            }
          } else if (i = /^\#([A-Fa-f\d]+)$/.exec(t)) {
            let r = i[1], a = r.length;
            if (a === 3) return this.setRGB(parseInt(r.charAt(0), 16) / 15, parseInt(r.charAt(1), 16) / 15, parseInt(r.charAt(2), 16) / 15, e);
            if (a === 6) return this.setHex(parseInt(r, 16), e);
            gt("Color: Invalid hex color " + t);
          } else if (t && t.length > 0) return this.setColorName(t, e);
          return this;
        }
        setColorName(t, e = en) {
          let n = Np[t.toLowerCase()];
          return n !== void 0 ? this.setHex(n, e) : gt("Color: Unknown color " + t), this;
        }
        clone() {
          return new this.constructor(this.r, this.g, this.b);
        }
        copy(t) {
          return this.r = t.r, this.g = t.g, this.b = t.b, this;
        }
        copySRGBToLinear(t) {
          return this.r = jn(t.r), this.g = jn(t.g), this.b = jn(t.b), this;
        }
        copyLinearToSRGB(t) {
          return this.r = bs(t.r), this.g = bs(t.g), this.b = bs(t.b), this;
        }
        convertSRGBToLinear() {
          return this.copySRGBToLinear(this), this;
        }
        convertLinearToSRGB() {
          return this.copyLinearToSRGB(this), this;
        }
        getHex(t = en) {
          return ne.workingToColorSpace(We.copy(this), t), Math.round(kt(We.r * 255, 0, 255)) * 65536 + Math.round(kt(We.g * 255, 0, 255)) * 256 + Math.round(kt(We.b * 255, 0, 255));
        }
        getHexString(t = en) {
          return ("000000" + this.getHex(t).toString(16)).slice(-6);
        }
        getHSL(t, e = ne.workingColorSpace) {
          ne.workingToColorSpace(We.copy(this), e);
          let n = We.r, i = We.g, r = We.b, a = Math.max(n, i, r), o = Math.min(n, i, r), l, c, h = (o + a) / 2;
          if (o === a) l = 0, c = 0;
          else {
            let d = a - o;
            switch (c = h <= 0.5 ? d / (a + o) : d / (2 - a - o), a) {
              case n:
                l = (i - r) / d + (i < r ? 6 : 0);
                break;
              case i:
                l = (r - n) / d + 2;
                break;
              case r:
                l = (n - i) / d + 4;
                break;
            }
            l /= 6;
          }
          return t.h = l, t.s = c, t.l = h, t;
        }
        getRGB(t, e = ne.workingColorSpace) {
          return ne.workingToColorSpace(We.copy(this), e), t.r = We.r, t.g = We.g, t.b = We.b, t;
        }
        getStyle(t = en) {
          ne.workingToColorSpace(We.copy(this), t);
          let e = We.r, n = We.g, i = We.b;
          return t !== en ? `color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})` : `rgb(${Math.round(e * 255)},${Math.round(n * 255)},${Math.round(i * 255)})`;
        }
        offsetHSL(t, e, n) {
          return this.getHSL(Mn), this.setHSL(Mn.h + t, Mn.s + e, Mn.l + n);
        }
        add(t) {
          return this.r += t.r, this.g += t.g, this.b += t.b, this;
        }
        addColors(t, e) {
          return this.r = t.r + e.r, this.g = t.g + e.g, this.b = t.b + e.b, this;
        }
        addScalar(t) {
          return this.r += t, this.g += t, this.b += t, this;
        }
        sub(t) {
          return this.r = Math.max(0, this.r - t.r), this.g = Math.max(0, this.g - t.g), this.b = Math.max(0, this.b - t.b), this;
        }
        multiply(t) {
          return this.r *= t.r, this.g *= t.g, this.b *= t.b, this;
        }
        multiplyScalar(t) {
          return this.r *= t, this.g *= t, this.b *= t, this;
        }
        lerp(t, e) {
          return this.r += (t.r - this.r) * e, this.g += (t.g - this.g) * e, this.b += (t.b - this.b) * e, this;
        }
        lerpColors(t, e, n) {
          return this.r = t.r + (e.r - t.r) * n, this.g = t.g + (e.g - t.g) * n, this.b = t.b + (e.b - t.b) * n, this;
        }
        lerpHSL(t, e) {
          this.getHSL(Mn), t.getHSL(Ei), Mn.s === 0 && (Mn.h = Ei.h), Ei.s === 0 && (Ei.h = Mn.h);
          let n = cr(Mn.h, Ei.h, e), i = cr(Mn.s, Ei.s, e), r = cr(Mn.l, Ei.l, e);
          return this.setHSL(n, i, r), this;
        }
        setFromVector3(t) {
          return this.r = t.x, this.g = t.y, this.b = t.z, this;
        }
        applyMatrix3(t) {
          let e = this.r, n = this.g, i = this.b, r = t.elements;
          return this.r = r[0] * e + r[3] * n + r[6] * i, this.g = r[1] * e + r[4] * n + r[7] * i, this.b = r[2] * e + r[5] * n + r[8] * i, this;
        }
        equals(t) {
          return t.r === this.r && t.g === this.g && t.b === this.b;
        }
        fromArray(t, e = 0) {
          return this.r = t[e], this.g = t[e + 1], this.b = t[e + 2], this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this.r, t[e + 1] = this.g, t[e + 2] = this.b, t;
        }
        fromBufferAttribute(t, e) {
          return this.r = t.getX(e), this.g = t.getY(e), this.b = t.getZ(e), this;
        }
        toJSON() {
          return this.getHex();
        }
        *[Symbol.iterator]() {
          yield this.r, yield this.g, yield this.b;
        }
      };
      We = new bt();
      bt.NAMES = Np;
      Mo = class extends de {
        constructor() {
          super(), this.isScene = true, this.type = "Scene", this.background = null, this.environment = null, this.fog = null, this.backgroundBlurriness = 0, this.backgroundIntensity = 1, this.backgroundRotation = new wn(), this.environmentIntensity = 1, this.environmentRotation = new wn(), this.overrideMaterial = null, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
        }
        copy(t, e) {
          return super.copy(t, e), this.background = t.background !== null ? t.background.clone() : null, this.environment = t.environment !== null ? t.environment.clone() : null, this.fog = t.fog !== null ? t.fog.clone() : null, this.backgroundBlurriness = t.backgroundBlurriness, this.backgroundIntensity = t.backgroundIntensity, this.backgroundRotation.copy(t.backgroundRotation), this.environmentIntensity = t.environmentIntensity, this.environmentRotation.copy(t.environmentRotation), this.overrideMaterial = t.overrideMaterial !== null ? t.overrideMaterial.clone() : null, this.matrixAutoUpdate = t.matrixAutoUpdate, this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return this.fog !== null && (e.object.fog = this.fog.toJSON()), e.object.backgroundBlurriness = this.backgroundBlurriness, e.object.backgroundIntensity = this.backgroundIntensity, e.object.backgroundRotation = this.backgroundRotation.toArray(), e.object.environmentIntensity = this.environmentIntensity, e.object.environmentRotation = this.environmentRotation.toArray(), e;
        }
      };
      Sn = new C();
      Yn = new C();
      Dc = new C();
      Zn = new C();
      rs = new C();
      as = new C();
      kd = new C();
      Nc = new C();
      Uc = new C();
      Fc = new C();
      Oc = new le();
      Bc = new le();
      zc = new le();
      Gi = class s4 {
        constructor(t = new C(), e = new C(), n = new C()) {
          this.a = t, this.b = e, this.c = n;
        }
        static getNormal(t, e, n, i) {
          i.subVectors(n, e), Sn.subVectors(t, e), i.cross(Sn);
          let r = i.lengthSq();
          return r > 0 ? i.multiplyScalar(1 / Math.sqrt(r)) : i.set(0, 0, 0);
        }
        static getBarycoord(t, e, n, i, r) {
          Sn.subVectors(i, e), Yn.subVectors(n, e), Dc.subVectors(t, e);
          let a = Sn.dot(Sn), o = Sn.dot(Yn), l = Sn.dot(Dc), c = Yn.dot(Yn), h = Yn.dot(Dc), d = a * c - o * o;
          if (d === 0) return r.set(0, 0, 0), null;
          let u = 1 / d, f = (c * l - o * h) * u, p = (a * h - o * l) * u;
          return r.set(1 - f - p, p, f);
        }
        static containsPoint(t, e, n, i) {
          return this.getBarycoord(t, e, n, i, Zn) === null ? false : Zn.x >= 0 && Zn.y >= 0 && Zn.x + Zn.y <= 1;
        }
        static getInterpolation(t, e, n, i, r, a, o, l) {
          return this.getBarycoord(t, e, n, i, Zn) === null ? (l.x = 0, l.y = 0, "z" in l && (l.z = 0), "w" in l && (l.w = 0), null) : (l.setScalar(0), l.addScaledVector(r, Zn.x), l.addScaledVector(a, Zn.y), l.addScaledVector(o, Zn.z), l);
        }
        static getInterpolatedAttribute(t, e, n, i, r, a) {
          return Oc.setScalar(0), Bc.setScalar(0), zc.setScalar(0), Oc.fromBufferAttribute(t, e), Bc.fromBufferAttribute(t, n), zc.fromBufferAttribute(t, i), a.setScalar(0), a.addScaledVector(Oc, r.x), a.addScaledVector(Bc, r.y), a.addScaledVector(zc, r.z), a;
        }
        static isFrontFacing(t, e, n, i) {
          return Sn.subVectors(n, e), Yn.subVectors(t, e), Sn.cross(Yn).dot(i) < 0;
        }
        set(t, e, n) {
          return this.a.copy(t), this.b.copy(e), this.c.copy(n), this;
        }
        setFromPointsAndIndices(t, e, n, i) {
          return this.a.copy(t[e]), this.b.copy(t[n]), this.c.copy(t[i]), this;
        }
        setFromAttributeAndIndices(t, e, n, i) {
          return this.a.fromBufferAttribute(t, e), this.b.fromBufferAttribute(t, n), this.c.fromBufferAttribute(t, i), this;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          return this.a.copy(t.a), this.b.copy(t.b), this.c.copy(t.c), this;
        }
        getArea() {
          return Sn.subVectors(this.c, this.b), Yn.subVectors(this.a, this.b), Sn.cross(Yn).length() * 0.5;
        }
        getMidpoint(t) {
          return t.addVectors(this.a, this.b).add(this.c).multiplyScalar(1 / 3);
        }
        getNormal(t) {
          return s4.getNormal(this.a, this.b, this.c, t);
        }
        getPlane(t) {
          return t.setFromCoplanarPoints(this.a, this.b, this.c);
        }
        getBarycoord(t, e) {
          return s4.getBarycoord(t, this.a, this.b, this.c, e);
        }
        getInterpolation(t, e, n, i, r) {
          return s4.getInterpolation(t, this.a, this.b, this.c, e, n, i, r);
        }
        containsPoint(t) {
          return s4.containsPoint(t, this.a, this.b, this.c);
        }
        isFrontFacing(t) {
          return s4.isFrontFacing(this.a, this.b, this.c, t);
        }
        intersectsBox(t) {
          return t.intersectsTriangle(this);
        }
        closestPointToPoint(t, e) {
          let n = this.a, i = this.b, r = this.c, a, o;
          rs.subVectors(i, n), as.subVectors(r, n), Nc.subVectors(t, n);
          let l = rs.dot(Nc), c = as.dot(Nc);
          if (l <= 0 && c <= 0) return e.copy(n);
          Uc.subVectors(t, i);
          let h = rs.dot(Uc), d = as.dot(Uc);
          if (h >= 0 && d <= h) return e.copy(i);
          let u = l * d - h * c;
          if (u <= 0 && l >= 0 && h <= 0 && l - h > 0) return a = l / (l - h), e.copy(n).addScaledVector(rs, a);
          Fc.subVectors(t, r);
          let f = rs.dot(Fc), p = as.dot(Fc);
          if (p >= 0 && f <= p) return e.copy(r);
          let x = f * c - l * p;
          if (x <= 0 && c >= 0 && p <= 0) return o = c / (c - p), e.copy(n).addScaledVector(as, o);
          let m = h * p - f * d;
          if (m <= 0 && d - h >= 0 && f - p >= 0) return kd.subVectors(r, i), o = (d - h) / (d - h + (f - p)), e.copy(i).addScaledVector(kd, o);
          let g = 1 / (m + x + u);
          return a = x * g, o = u * g, e.copy(n).addScaledVector(rs, a).addScaledVector(as, o);
        }
        equals(t) {
          return t.a.equals(this.a) && t.b.equals(this.b) && t.c.equals(this.c);
        }
      };
      Be = class {
        constructor(t = new C(1 / 0, 1 / 0, 1 / 0), e = new C(-1 / 0, -1 / 0, -1 / 0)) {
          this.isBox3 = true, this.min = t, this.max = e;
        }
        set(t, e) {
          return this.min.copy(t), this.max.copy(e), this;
        }
        setFromArray(t) {
          this.makeEmpty();
          for (let e = 0, n = t.length; e < n; e += 3) this.expandByPoint(bn.fromArray(t, e));
          return this;
        }
        setFromBufferAttribute(t) {
          this.makeEmpty();
          for (let e = 0, n = t.count; e < n; e++) this.expandByPoint(bn.fromBufferAttribute(t, e));
          return this;
        }
        setFromPoints(t) {
          this.makeEmpty();
          for (let e = 0, n = t.length; e < n; e++) this.expandByPoint(t[e]);
          return this;
        }
        setFromCenterAndSize(t, e) {
          let n = bn.copy(e).multiplyScalar(0.5);
          return this.min.copy(t).sub(n), this.max.copy(t).add(n), this;
        }
        setFromObject(t, e = false) {
          return this.makeEmpty(), this.expandByObject(t, e);
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          return this.min.copy(t.min), this.max.copy(t.max), this;
        }
        makeEmpty() {
          return this.min.x = this.min.y = this.min.z = 1 / 0, this.max.x = this.max.y = this.max.z = -1 / 0, this;
        }
        isEmpty() {
          return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
        }
        getCenter(t) {
          return this.isEmpty() ? t.set(0, 0, 0) : t.addVectors(this.min, this.max).multiplyScalar(0.5);
        }
        getSize(t) {
          return this.isEmpty() ? t.set(0, 0, 0) : t.subVectors(this.max, this.min);
        }
        expandByPoint(t) {
          return this.min.min(t), this.max.max(t), this;
        }
        expandByVector(t) {
          return this.min.sub(t), this.max.add(t), this;
        }
        expandByScalar(t) {
          return this.min.addScalar(-t), this.max.addScalar(t), this;
        }
        expandByObject(t, e = false) {
          t.updateWorldMatrix(false, false);
          let n = t.geometry;
          if (n !== void 0) {
            let r = n.getAttribute("position");
            if (e === true && r !== void 0 && t.isInstancedMesh !== true && t.isBatchedMesh !== true) for (let a = 0, o = r.count; a < o; a++) t.isMesh === true ? t.getVertexPosition(a, bn) : bn.fromBufferAttribute(r, a), bn.applyMatrix4(t.matrixWorld), this.expandByPoint(bn);
            else t.boundingBox !== void 0 ? (t.boundingBox === null && t.computeBoundingBox(), ma.copy(t.boundingBox)) : (n.boundingBox === null && n.computeBoundingBox(), ma.copy(n.boundingBox)), ma.applyMatrix4(t.matrixWorld), this.union(ma);
          }
          let i = t.children;
          for (let r = 0, a = i.length; r < a; r++) this.expandByObject(i[r], e);
          return this;
        }
        containsPoint(t) {
          return t.x >= this.min.x && t.x <= this.max.x && t.y >= this.min.y && t.y <= this.max.y && t.z >= this.min.z && t.z <= this.max.z;
        }
        containsBox(t) {
          return this.min.x <= t.min.x && t.max.x <= this.max.x && this.min.y <= t.min.y && t.max.y <= this.max.y && this.min.z <= t.min.z && t.max.z <= this.max.z;
        }
        getParameter(t, e) {
          return e.set((t.x - this.min.x) / (this.max.x - this.min.x), (t.y - this.min.y) / (this.max.y - this.min.y), (t.z - this.min.z) / (this.max.z - this.min.z));
        }
        intersectsBox(t) {
          return t.max.x >= this.min.x && t.min.x <= this.max.x && t.max.y >= this.min.y && t.min.y <= this.max.y && t.max.z >= this.min.z && t.min.z <= this.max.z;
        }
        intersectsSphere(t) {
          return t.isEmpty() ? false : (this.clampPoint(t.center, bn), bn.distanceToSquared(t.center) <= t.radius * t.radius);
        }
        intersectsPlane(t) {
          let e, n;
          return t.normal.x > 0 ? (e = t.normal.x * this.min.x, n = t.normal.x * this.max.x) : (e = t.normal.x * this.max.x, n = t.normal.x * this.min.x), t.normal.y > 0 ? (e += t.normal.y * this.min.y, n += t.normal.y * this.max.y) : (e += t.normal.y * this.max.y, n += t.normal.y * this.min.y), t.normal.z > 0 ? (e += t.normal.z * this.min.z, n += t.normal.z * this.max.z) : (e += t.normal.z * this.max.z, n += t.normal.z * this.min.z), e <= -t.constant && n >= -t.constant;
        }
        intersectsTriangle(t) {
          if (this.isEmpty() || (this.getCenter(Ks), ga.subVectors(this.max, Ks), os.subVectors(t.a, Ks), ls.subVectors(t.b, Ks), cs.subVectors(t.c, Ks), !kc(Qg, os, ls, cs, ga))) return false;
          ui.subVectors(ls, os), di.subVectors(cs, ls), wi.subVectors(os, cs);
          let e = [0, -ui.z, ui.y, 0, -di.z, di.y, 0, -wi.z, wi.y, ui.z, 0, -ui.x, di.z, 0, -di.x, wi.z, 0, -wi.x, -ui.y, ui.x, 0, -di.y, di.x, 0, -wi.y, wi.x, 0];
          return kc(e, os, ls, cs, ga) ? (_a6.crossVectors(ui, di), e = [_a6.x, _a6.y, _a6.z], kc(e, os, ls, cs, ga)) : false;
        }
        clampPoint(t, e) {
          return e.copy(t).clamp(this.min, this.max);
        }
        distanceToPoint(t) {
          return this.clampPoint(t, bn).distanceTo(t);
        }
        getBoundingSphere(t) {
          return this.isEmpty() ? t.makeEmpty() : (this.getCenter(t.center), t.radius = this.getSize(bn).length() * 0.5), t;
        }
        intersect(t) {
          return this.min.max(t.min), this.max.min(t.max), this.isEmpty() && this.makeEmpty(), this;
        }
        union(t) {
          return this.min.min(t.min), this.max.max(t.max), this;
        }
        applyMatrix4(t) {
          return this.isEmpty() ? this : (Jn[0].set(this.min.x, this.min.y, this.min.z).applyMatrix4(t), Jn[1].set(this.min.x, this.min.y, this.max.z).applyMatrix4(t), Jn[2].set(this.min.x, this.max.y, this.min.z).applyMatrix4(t), Jn[3].set(this.min.x, this.max.y, this.max.z).applyMatrix4(t), Jn[4].set(this.max.x, this.min.y, this.min.z).applyMatrix4(t), Jn[5].set(this.max.x, this.min.y, this.max.z).applyMatrix4(t), Jn[6].set(this.max.x, this.max.y, this.min.z).applyMatrix4(t), Jn[7].set(this.max.x, this.max.y, this.max.z).applyMatrix4(t), this.setFromPoints(Jn), this);
        }
        translate(t) {
          return this.min.add(t), this.max.add(t), this;
        }
        equals(t) {
          return t.min.equals(this.min) && t.max.equals(this.max);
        }
        toJSON() {
          return { min: this.min.toArray(), max: this.max.toArray() };
        }
        fromJSON(t) {
          return this.min.fromArray(t.min), this.max.fromArray(t.max), this;
        }
      };
      Jn = [new C(), new C(), new C(), new C(), new C(), new C(), new C(), new C()];
      bn = new C();
      ma = new Be();
      os = new C();
      ls = new C();
      cs = new C();
      ui = new C();
      di = new C();
      wi = new C();
      Ks = new C();
      ga = new C();
      _a6 = new C();
      Ri = new C();
      Qg = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      Ce = new C();
      xa = new tt();
      jg = 0;
      me = class extends un {
        constructor(t, e, n = false) {
          if (super(), Array.isArray(t)) throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");
          this.isBufferAttribute = true, Object.defineProperty(this, "id", { value: jg++ }), this.name = "", this.array = t, this.itemSize = e, this.count = t !== void 0 ? t.length / e : 0, this.normalized = n, this.usage = fc, this.updateRanges = [], this.gpuType = Ye, this.version = 0, this._normalizationScale = t !== void 0 ? pc(t) : void 0;
        }
        onUploadCallback() {
        }
        set needsUpdate(t) {
          t === true && this.version++;
        }
        setUsage(t) {
          return this.usage = t, this;
        }
        addUpdateRange(t, e) {
          this.updateRanges.push({ start: t, count: e });
        }
        clearUpdateRanges() {
          this.updateRanges.length = 0;
        }
        copy(t) {
          return this.name = t.name, this.array = new t.array.constructor(t.array), this.itemSize = t.itemSize, this.count = t.count, this.normalized = t.normalized, this.usage = t.usage, this.gpuType = t.gpuType, this._normalizationScale = t._normalizationScale, this;
        }
        copyAt(t, e, n) {
          t *= this.itemSize, n *= e.itemSize;
          for (let i = 0, r = this.itemSize; i < r; i++) this.array[t + i] = e.array[n + i];
          return this;
        }
        copyArray(t) {
          return this.array.set(t), this;
        }
        applyMatrix3(t) {
          if (this.itemSize === 2) for (let e = 0, n = this.count; e < n; e++) xa.fromBufferAttribute(this, e), xa.applyMatrix3(t), this.setXY(e, xa.x, xa.y);
          else if (this.itemSize === 3) for (let e = 0, n = this.count; e < n; e++) Ce.fromBufferAttribute(this, e), Ce.applyMatrix3(t), this.setXYZ(e, Ce.x, Ce.y, Ce.z);
          return this;
        }
        applyMatrix4(t) {
          for (let e = 0, n = this.count; e < n; e++) Ce.fromBufferAttribute(this, e), Ce.applyMatrix4(t), this.setXYZ(e, Ce.x, Ce.y, Ce.z);
          return this;
        }
        applyNormalMatrix(t) {
          for (let e = 0, n = this.count; e < n; e++) Ce.fromBufferAttribute(this, e), Ce.applyNormalMatrix(t), this.setXYZ(e, Ce.x, Ce.y, Ce.z);
          return this;
        }
        transformDirection(t) {
          for (let e = 0, n = this.count; e < n; e++) Ce.fromBufferAttribute(this, e), Ce.transformDirection(t), this.setXYZ(e, Ce.x, Ce.y, Ce.z);
          return this;
        }
        set(t, e = 0) {
          return this.array.set(t, e), this;
        }
        getComponent(t, e) {
          let n = this.array[t * this.itemSize + e];
          return this.normalized && (n = this._denormalize(n)), n;
        }
        setComponent(t, e, n) {
          return this.normalized && (n = this._normalize(n)), this.array[t * this.itemSize + e] = n, this;
        }
        getX(t) {
          let e = this.array[t * this.itemSize];
          return this.normalized && (e = this._denormalize(e)), e;
        }
        setX(t, e) {
          return this.normalized && (e = this._normalize(e)), this.array[t * this.itemSize] = e, this;
        }
        getY(t) {
          let e = this.array[t * this.itemSize + 1];
          return this.normalized && (e = this._denormalize(e)), e;
        }
        setY(t, e) {
          return this.normalized && (e = this._normalize(e)), this.array[t * this.itemSize + 1] = e, this;
        }
        getZ(t) {
          let e = this.array[t * this.itemSize + 2];
          return this.normalized && (e = this._denormalize(e)), e;
        }
        setZ(t, e) {
          return this.normalized && (e = this._normalize(e)), this.array[t * this.itemSize + 2] = e, this;
        }
        getW(t) {
          let e = this.array[t * this.itemSize + 3];
          return this.normalized && (e = this._denormalize(e)), e;
        }
        setW(t, e) {
          return this.normalized && (e = this._normalize(e)), this.array[t * this.itemSize + 3] = e, this;
        }
        setXY(t, e, n) {
          return t *= this.itemSize, this.normalized && (e = this._normalize(e), n = this._normalize(n)), this.array[t + 0] = e, this.array[t + 1] = n, this;
        }
        setXYZ(t, e, n, i) {
          return t *= this.itemSize, this.normalized && (e = this._normalize(e), n = this._normalize(n), i = this._normalize(i)), this.array[t + 0] = e, this.array[t + 1] = n, this.array[t + 2] = i, this;
        }
        setXYZW(t, e, n, i, r) {
          return t *= this.itemSize, this.normalized && (e = this._normalize(e), n = this._normalize(n), i = this._normalize(i), r = this._normalize(r)), this.array[t + 0] = e, this.array[t + 1] = n, this.array[t + 2] = i, this.array[t + 3] = r, this;
        }
        onUpload(t) {
          return this.onUploadCallback = t, this;
        }
        clone() {
          return new this.constructor(this.array, this.itemSize).copy(this);
        }
        toJSON() {
          let t = { itemSize: this.itemSize, type: this.array.constructor.name, array: Array.from(this.array), normalized: this.normalized };
          return t.name = this.name, t.usage = this.usage, t.gpuType = this.gpuType, t;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
        _denormalize(t) {
          let e = this._normalizationScale;
          return e !== void 0 ? Math.max(t / e, -1) : Qu(t, this.array);
        }
        _normalize(t) {
          let e = this._normalizationScale;
          return e !== void 0 ? Math.round(t * e) : ju(t, this.array);
        }
      };
      yr = class extends me {
        constructor(t, e, n) {
          super(new Uint16Array(t), e, n);
        }
      };
      Mr = class extends me {
        constructor(t, e, n) {
          super(new Uint32Array(t), e, n);
        }
      };
      At = class extends me {
        constructor(t, e, n) {
          super(new Float32Array(t), e, n);
        }
      };
      t_ = new Be();
      Qs = new C();
      Vc = new C();
      Le = class {
        constructor(t = new C(), e = -1) {
          this.isSphere = true, this.center = t, this.radius = e;
        }
        set(t, e) {
          return this.center.copy(t), this.radius = e, this;
        }
        setFromPoints(t, e) {
          let n = this.center;
          e !== void 0 ? n.copy(e) : t_.setFromPoints(t).getCenter(n);
          let i = 0;
          for (let r = 0, a = t.length; r < a; r++) i = Math.max(i, n.distanceToSquared(t[r]));
          return this.radius = Math.sqrt(i), this;
        }
        copy(t) {
          return this.center.copy(t.center), this.radius = t.radius, this;
        }
        isEmpty() {
          return this.radius < 0;
        }
        makeEmpty() {
          return this.center.set(0, 0, 0), this.radius = -1, this;
        }
        containsPoint(t) {
          return this.radius >= 0 && t.distanceToSquared(this.center) <= this.radius * this.radius;
        }
        distanceToPoint(t) {
          return t.distanceTo(this.center) - this.radius;
        }
        intersectsSphere(t) {
          if (this.isEmpty() || t.isEmpty()) return false;
          let e = this.radius + t.radius;
          return t.center.distanceToSquared(this.center) <= e * e;
        }
        intersectsBox(t) {
          return t.intersectsSphere(this);
        }
        intersectsPlane(t) {
          return Math.abs(t.distanceToPoint(this.center)) <= this.radius;
        }
        clampPoint(t, e) {
          let n = this.center.distanceToSquared(t);
          return e.copy(t), n > this.radius * this.radius && (e.sub(this.center).normalize(), e.multiplyScalar(this.radius).add(this.center)), e;
        }
        getBoundingBox(t) {
          return this.isEmpty() ? (t.makeEmpty(), t) : (t.set(this.center, this.center), t.expandByScalar(this.radius), t);
        }
        applyMatrix4(t) {
          return this.center.applyMatrix4(t), this.radius = this.radius * t.getMaxScaleOnAxis(), this;
        }
        translate(t) {
          return this.center.add(t), this;
        }
        expandByPoint(t) {
          if (this.isEmpty()) return this.center.copy(t), this.radius = 0, this;
          Qs.subVectors(t, this.center);
          let e = Qs.lengthSq();
          if (e > this.radius * this.radius) {
            let n = Math.sqrt(e), i = (n - this.radius) * 0.5;
            this.center.addScaledVector(Qs, i / n), this.radius += i;
          }
          return this;
        }
        union(t) {
          return t.isEmpty() ? this : this.isEmpty() ? (this.copy(t), this) : (this.center.equals(t.center) === true ? this.radius = Math.max(this.radius, t.radius) : (Vc.subVectors(t.center, this.center).setLength(t.radius), this.expandByPoint(Qs.copy(t.center).add(Vc)), this.expandByPoint(Qs.copy(t.center).sub(Vc))), this);
        }
        equals(t) {
          return t.center.equals(this.center) && t.radius === this.radius;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        toJSON() {
          return { radius: this.radius, center: this.center.toArray() };
        }
        fromJSON(t) {
          return this.radius = t.radius, this.center.fromArray(t.center), this;
        }
      };
      e_ = 0;
      fn = new Wt();
      Gc = new de();
      hs = new C();
      cn = new Be();
      js = new Be();
      Dn = new C();
      va = new C();
      ya = new C();
      Zt = class s5 extends un {
        constructor() {
          super(), this.isBufferGeometry = true, Object.defineProperty(this, "id", { value: e_++ }), this.uuid = _n(), this.name = "", this.type = "BufferGeometry", this.index = null, this.indirect = null, this.indirectOffset = 0, this.attributes = {}, this.morphAttributes = {}, this.morphTargetsRelative = false, this.groups = [], this.boundingBox = null, this.boundingSphere = null, this.drawRange = { start: 0, count: 1 / 0 }, this.userData = {}, this._transformed = false;
        }
        getIndex() {
          return this.index;
        }
        setIndex(t) {
          return Array.isArray(t) ? this.index = new (bg(t) ? Mr : yr)(t, 1) : this.index = t, this;
        }
        setIndirect(t, e = 0) {
          return this.indirect = t, this.indirectOffset = e, this;
        }
        getIndirect() {
          return this.indirect;
        }
        getAttribute(t) {
          return this.attributes[t];
        }
        setAttribute(t, e) {
          return this.attributes[t] = e, this;
        }
        deleteAttribute(t) {
          return delete this.attributes[t], this;
        }
        hasAttribute(t) {
          return this.attributes[t] !== void 0;
        }
        addGroup(t, e, n = 0) {
          this.groups.push({ start: t, count: e, materialIndex: n });
        }
        clearGroups() {
          this.groups = [];
        }
        setDrawRange(t, e) {
          this.drawRange.start = t, this.drawRange.count = e;
        }
        applyMatrix4(t) {
          let e = this.attributes.position;
          e !== void 0 && (e.applyMatrix4(t), e.needsUpdate = true);
          let n = this.attributes.normal;
          if (n !== void 0) {
            let r = new Xt().getNormalMatrix(t);
            n.applyNormalMatrix(r), n.needsUpdate = true;
          }
          let i = this.attributes.tangent;
          return i !== void 0 && (i.transformDirection(t), i.needsUpdate = true), this.boundingBox !== null && this.computeBoundingBox(), this.boundingSphere !== null && this.computeBoundingSphere(), this._transformed = true, this;
        }
        applyQuaternion(t) {
          return fn.makeRotationFromQuaternion(t), this.applyMatrix4(fn), this;
        }
        rotateX(t) {
          return fn.makeRotationX(t), this.applyMatrix4(fn), this;
        }
        rotateY(t) {
          return fn.makeRotationY(t), this.applyMatrix4(fn), this;
        }
        rotateZ(t) {
          return fn.makeRotationZ(t), this.applyMatrix4(fn), this;
        }
        translate(t, e, n) {
          return fn.makeTranslation(t, e, n), this.applyMatrix4(fn), this;
        }
        scale(t, e, n) {
          return fn.makeScale(t, e, n), this.applyMatrix4(fn), this;
        }
        lookAt(t) {
          return Gc.lookAt(t), Gc.updateMatrix(), this.applyMatrix4(Gc.matrix), this;
        }
        center() {
          return this.computeBoundingBox(), this.boundingBox.getCenter(hs).negate(), this.translate(hs.x, hs.y, hs.z), this;
        }
        setFromPoints(t) {
          let e = this.getAttribute("position");
          if (e === void 0) {
            let n = [];
            for (let i = 0, r = t.length; i < r; i++) {
              let a = t[i];
              n.push(a.x, a.y, a.z || 0);
            }
            this.setAttribute("position", new At(n, 3));
          } else {
            let n = Math.min(t.length, e.count);
            for (let i = 0; i < n; i++) {
              let r = t[i];
              e.setXYZ(i, r.x, r.y, r.z || 0);
            }
            t.length > e.count && gt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."), e.needsUpdate = true;
          }
          return this;
        }
        computeBoundingBox() {
          this.boundingBox === null && (this.boundingBox = new Be());
          let t = this.attributes.position, e = this.morphAttributes.position;
          if (t && t.isGLBufferAttribute) {
            Lt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.", this), this.boundingBox.set(new C(-1 / 0, -1 / 0, -1 / 0), new C(1 / 0, 1 / 0, 1 / 0));
            return;
          }
          if (t !== void 0) {
            if (this.boundingBox.setFromBufferAttribute(t), e) for (let n = 0, i = e.length; n < i; n++) {
              let r = e[n];
              cn.setFromBufferAttribute(r), this.morphTargetsRelative ? (va.addVectors(this.boundingBox.min, cn.min), ya.addVectors(this.boundingBox.max, cn.max), this.boundingBox.expandByPoint(va), this.boundingBox.expandByPoint(ya)) : (this.boundingBox.expandByPoint(cn.min), this.boundingBox.expandByPoint(cn.max));
            }
          } else this.boundingBox.makeEmpty();
          (isNaN(this.boundingBox.min.x) || isNaN(this.boundingBox.min.y) || isNaN(this.boundingBox.min.z)) && Lt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.', this);
        }
        computeBoundingSphere() {
          this.boundingSphere === null && (this.boundingSphere = new Le());
          let t = this.attributes.position, e = this.morphAttributes.position;
          if (t && t.isGLBufferAttribute) {
            Lt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.", this), this.boundingSphere.set(new C(), 1 / 0);
            return;
          }
          if (t) {
            let n = this.boundingSphere.center;
            if (cn.setFromBufferAttribute(t), e) for (let r = 0, a = e.length; r < a; r++) {
              let o = e[r];
              js.setFromBufferAttribute(o), this.morphTargetsRelative ? (va.addVectors(cn.min, js.min), ya.addVectors(cn.max, js.max), cn.expandByPoint(va), cn.expandByPoint(ya)) : (cn.expandByPoint(js.min), cn.expandByPoint(js.max));
            }
            cn.getCenter(n);
            let i = 0;
            for (let r = 0, a = t.count; r < a; r++) Dn.fromBufferAttribute(t, r), i = Math.max(i, n.distanceToSquared(Dn));
            if (e) for (let r = 0, a = e.length; r < a; r++) {
              let o = e[r], l = this.morphTargetsRelative;
              for (let c = 0, h = o.count; c < h; c++) Dn.fromBufferAttribute(o, c), l && (hs.fromBufferAttribute(t, c), Dn.add(hs)), i = Math.max(i, n.distanceToSquared(Dn));
            }
            this.boundingSphere.radius = Math.sqrt(i), isNaN(this.boundingSphere.radius) && Lt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.', this);
          }
        }
        computeTangents() {
          let t = this.index, e = this.attributes;
          if (t === null || e.position === void 0 || e.normal === void 0 || e.uv === void 0) {
            Lt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");
            return;
          }
          let n = e.position, i = e.normal, r = e.uv, a = this.getAttribute("tangent");
          (a === void 0 || a.count !== n.count) && (a = new me(new Float32Array(4 * n.count), 4), this.setAttribute("tangent", a));
          let o = [], l = [], c = new Uint8Array(n.count);
          for (let I = 0; I < n.count; I++) o[I] = new C(), l[I] = new C();
          let h = new C(), d = new C(), u = new C(), f = new tt(), p = new tt(), x = new tt(), m = new C(), g = new C();
          function v(I, w, L) {
            c[I] = c[w] = c[L] = 1, h.fromBufferAttribute(n, I), d.fromBufferAttribute(n, w), u.fromBufferAttribute(n, L), f.fromBufferAttribute(r, I), p.fromBufferAttribute(r, w), x.fromBufferAttribute(r, L), d.sub(h), u.sub(h), p.sub(f), x.sub(f);
            let F = 1 / (p.x * x.y - x.x * p.y);
            isFinite(F) && (m.copy(d).multiplyScalar(x.y).addScaledVector(u, -p.y).multiplyScalar(F), g.copy(u).multiplyScalar(p.x).addScaledVector(d, -x.x).multiplyScalar(F), o[I].add(m), o[w].add(m), o[L].add(m), l[I].add(g), l[w].add(g), l[L].add(g));
          }
          let M = this.groups;
          M.length === 0 && (M = [{ start: 0, count: t.count }]);
          for (let I = 0, w = M.length; I < w; ++I) {
            let L = M[I], F = L.start, U = L.count;
            for (let O = F, G = Math.min(t.count, F + U); O < G; O += 3) v(t.getX(O + 0), t.getX(O + 1), t.getX(O + 2));
          }
          let y = new C(), E = new C(), A = new C(), _ = new C();
          function b(I) {
            A.fromBufferAttribute(i, I), _.copy(A);
            let w = o[I];
            y.copy(w), y.sub(A.multiplyScalar(A.dot(w))).normalize(), y.lengthSq() === 0 && (Math.abs(_.x) < 0.9 ? y.set(1, 0, 0) : y.set(0, 1, 0), y.crossVectors(_, y).normalize()), E.crossVectors(_, w);
            let F = E.dot(l[I]) < 0 ? -1 : 1;
            a.setXYZW(I, y.x, y.y, y.z, F);
          }
          for (let I = 0, w = n.count; I < w; ++I) c[I] && b(I);
          this._transformed = true;
        }
        computeVertexNormals() {
          let t = this.index, e = this.getAttribute("position");
          if (e !== void 0) {
            let n = this.getAttribute("normal");
            if (n === void 0 || n.count !== e.count) n = new me(new Float32Array(e.count * 3), 3), this.setAttribute("normal", n);
            else for (let u = 0, f = n.count; u < f; u++) n.setXYZ(u, 0, 0, 0);
            let i = new C(), r = new C(), a = new C(), o = new C(), l = new C(), c = new C(), h = new C(), d = new C();
            if (t) for (let u = 0, f = t.count; u < f; u += 3) {
              let p = t.getX(u + 0), x = t.getX(u + 1), m = t.getX(u + 2);
              i.fromBufferAttribute(e, p), r.fromBufferAttribute(e, x), a.fromBufferAttribute(e, m), h.subVectors(a, r), d.subVectors(i, r), h.cross(d), o.fromBufferAttribute(n, p), l.fromBufferAttribute(n, x), c.fromBufferAttribute(n, m), o.add(h), l.add(h), c.add(h), n.setXYZ(p, o.x, o.y, o.z), n.setXYZ(x, l.x, l.y, l.z), n.setXYZ(m, c.x, c.y, c.z);
            }
            else for (let u = 0, f = e.count; u < f; u += 3) i.fromBufferAttribute(e, u + 0), r.fromBufferAttribute(e, u + 1), a.fromBufferAttribute(e, u + 2), h.subVectors(a, r), d.subVectors(i, r), h.cross(d), n.setXYZ(u + 0, h.x, h.y, h.z), n.setXYZ(u + 1, h.x, h.y, h.z), n.setXYZ(u + 2, h.x, h.y, h.z);
            this.normalizeNormals(), n.needsUpdate = true;
          }
        }
        normalizeNormals() {
          let t = this.attributes.normal;
          for (let e = 0, n = t.count; e < n; e++) Dn.fromBufferAttribute(t, e), Dn.normalize(), t.setXYZ(e, Dn.x, Dn.y, Dn.z);
        }
        toNonIndexed() {
          function t(o, l) {
            let c = o.array, h = o.itemSize, d = o.normalized, u = new c.constructor(l.length * h), f = 0, p = 0;
            for (let x = 0, m = l.length; x < m; x++) {
              o.isInterleavedBufferAttribute ? f = l[x] * o.data.stride + o.offset : f = l[x] * h;
              for (let g = 0; g < h; g++) u[p++] = c[f++];
            }
            return new me(u, h, d);
          }
          if (this.index === null) return gt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."), this;
          let e = new s5(), n = this.index.array, i = this.attributes;
          for (let o in i) {
            let l = i[o], c = t(l, n);
            e.setAttribute(o, c);
          }
          let r = this.morphAttributes;
          for (let o in r) {
            let l = [], c = r[o];
            for (let h = 0, d = c.length; h < d; h++) {
              let u = c[h], f = t(u, n);
              l.push(f);
            }
            e.morphAttributes[o] = l;
          }
          e.morphTargetsRelative = this.morphTargetsRelative;
          let a = this.groups;
          for (let o = 0, l = a.length; o < l; o++) {
            let c = a[o];
            e.addGroup(c.start, c.count, c.materialIndex);
          }
          return e;
        }
        toJSON() {
          let t = { metadata: { version: 4.7, type: "BufferGeometry", generator: "BufferGeometry.toJSON" } };
          if (t.uuid = this.uuid, t.type = this.parameters !== void 0 && this._transformed === true ? "BufferGeometry" : this.type, t.name = this.name, Object.keys(this.userData).length > 0 && (t.userData = this.userData), this.parameters !== void 0 && this._transformed !== true) {
            let l = this.parameters;
            for (let c in l) l[c] !== void 0 && (t[c] = l[c]);
            return t;
          }
          t.data = { attributes: {} };
          let e = this.index;
          e !== null && (t.data.index = { type: e.array.constructor.name, array: Array.prototype.slice.call(e.array) });
          let n = this.attributes;
          for (let l in n) {
            let c = n[l];
            t.data.attributes[l] = c.toJSON(t.data);
          }
          let i = {}, r = false;
          for (let l in this.morphAttributes) {
            let c = this.morphAttributes[l], h = [];
            for (let d = 0, u = c.length; d < u; d++) {
              let f = c[d];
              h.push(f.toJSON(t.data));
            }
            h.length > 0 && (i[l] = h, r = true);
          }
          r && (t.data.morphAttributes = i, t.data.morphTargetsRelative = this.morphTargetsRelative);
          let a = this.groups;
          a.length > 0 && (t.data.groups = JSON.parse(JSON.stringify(a)));
          let o = this.boundingSphere;
          return o !== null && (t.data.boundingSphere = o.toJSON()), t;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          this.index = null, this.attributes = {}, this.morphAttributes = {}, this.groups = [], this.boundingBox = null, this.boundingSphere = null;
          let e = {};
          this.name = t.name;
          let n = t.index;
          n !== null && this.setIndex(n.clone());
          let i = t.attributes;
          for (let c in i) {
            let h = i[c];
            this.setAttribute(c, h.clone(e));
          }
          let r = t.morphAttributes;
          for (let c in r) {
            let h = [], d = r[c];
            for (let u = 0, f = d.length; u < f; u++) h.push(d[u].clone(e));
            this.morphAttributes[c] = h;
          }
          this.morphTargetsRelative = t.morphTargetsRelative;
          let a = t.groups;
          for (let c = 0, h = a.length; c < h; c++) {
            let d = a[c];
            this.addGroup(d.start, d.count, d.materialIndex);
          }
          let o = t.boundingBox;
          o !== null && (this.boundingBox = o.clone());
          let l = t.boundingSphere;
          return l !== null && (this.boundingSphere = l.clone()), this.drawRange.start = t.drawRange.start, this.drawRange.count = t.drawRange.count, this.userData = t.userData, this._transformed = t._transformed, this;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
      };
      Ke = new C();
      Hc = new C();
      n_ = new C();
      i_ = new Xt();
      Tn = class {
        constructor(t = new C(1, 0, 0), e = 0) {
          this.isPlane = true, this.normal = t, this.constant = e;
        }
        set(t, e) {
          return this.normal.copy(t), this.constant = e, this;
        }
        setComponents(t, e, n, i) {
          return this.normal.set(t, e, n), this.constant = i, this;
        }
        setFromNormalAndCoplanarPoint(t, e) {
          return this.normal.copy(t), this.constant = -e.dot(this.normal), this;
        }
        setFromCoplanarPoints(t, e, n) {
          let i = Hc.subVectors(n, e).cross(n_.subVectors(t, e)).normalize();
          return this.setFromNormalAndCoplanarPoint(i, t), this;
        }
        copy(t) {
          return this.normal.copy(t.normal), this.constant = t.constant, this;
        }
        normalize() {
          let t = 1 / this.normal.length();
          return this.normal.multiplyScalar(t), this.constant *= t, this;
        }
        negate() {
          return this.constant *= -1, this.normal.negate(), this;
        }
        distanceToPoint(t) {
          return this.normal.dot(t) + this.constant;
        }
        distanceToSphere(t) {
          return this.distanceToPoint(t.center) - t.radius;
        }
        projectPoint(t, e) {
          return e.copy(t).addScaledVector(this.normal, -this.distanceToPoint(t));
        }
        intersectLine(t, e, n = true) {
          let i = t.delta(Hc), r = this.normal.dot(i);
          if (r === 0) return this.distanceToPoint(t.start) === 0 ? e.copy(t.start) : null;
          let a = -(t.start.dot(this.normal) + this.constant) / r;
          return n === true && (a < 0 || a > 1) ? null : e.copy(t.start).addScaledVector(i, a);
        }
        intersectsLine(t) {
          let e = this.distanceToPoint(t.start), n = this.distanceToPoint(t.end);
          return e < 0 && n > 0 || n < 0 && e > 0;
        }
        intersectsBox(t) {
          return t.intersectsPlane(this);
        }
        intersectsSphere(t) {
          return t.intersectsPlane(this);
        }
        coplanarPoint(t) {
          return t.copy(this.normal).multiplyScalar(-this.constant);
        }
        applyMatrix4(t, e) {
          let n = e || i_.getNormalMatrix(t), i = this.coplanarPoint(Hc).applyMatrix4(t), r = this.normal.applyMatrix3(n).normalize();
          return this.constant = -i.dot(r), this;
        }
        translate(t) {
          return this.constant -= t.dot(this.normal), this;
        }
        equals(t) {
          return t.normal.equals(this.normal) && t.constant === this.constant;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        toJSON() {
          return { normal: this.normal.toArray(), constant: this.constant };
        }
        fromJSON(t) {
          return this.normal.fromArray(t.normal), this.constant = t.constant, this;
        }
      };
      s_ = 0;
      De = class extends un {
        constructor() {
          super(), this.isMaterial = true, Object.defineProperty(this, "id", { value: s_++ }), this.uuid = _n(), this.name = "", this.type = "Material", this.blending = Gs, this.side = Mi, this.vertexColors = false, this.opacity = 1, this.transparent = false, this.alphaHash = false, this.blendSrc = Iu, this.blendDst = Pu, this.blendEquation = Qi, this.blendSrcAlpha = null, this.blendDstAlpha = null, this.blendEquationAlpha = null, this.blendColor = new bt(0, 0, 0), this.blendAlpha = 0, this.depthFunc = Ts, this.depthTest = true, this.depthWrite = true, this.stencilWriteMask = 255, this.stencilFunc = Sp, this.stencilRef = 0, this.stencilFuncMask = 255, this.stencilFail = lo, this.stencilZFail = lo, this.stencilZPass = lo, this.stencilWrite = false, this.clippingPlanes = null, this.clipIntersection = false, this.clipShadows = false, this.shadowSide = null, this.colorWrite = true, this.precision = null, this.polygonOffset = false, this.polygonOffsetFactor = 0, this.polygonOffsetUnits = 0, this.dithering = false, this.alphaToCoverage = false, this.premultipliedAlpha = false, this.forceSinglePass = false, this.allowOverride = true, this.visible = true, this.toneMapped = true, this.userData = {}, this.version = 0, this._alphaTest = 0;
        }
        get alphaTest() {
          return this._alphaTest;
        }
        set alphaTest(t) {
          this._alphaTest > 0 != t > 0 && this.version++, this._alphaTest = t;
        }
        onBeforeRender() {
        }
        onBeforeCompile() {
        }
        customProgramCacheKey() {
          return this.onBeforeCompile.toString();
        }
        setValues(t) {
          if (t !== void 0) for (let e in t) {
            let n = t[e];
            if (n === void 0) {
              gt(`Material: parameter '${e}' has value of undefined.`);
              continue;
            }
            let i = this[e];
            if (i === void 0) {
              gt(`Material: '${e}' is not a property of THREE.${this.type}.`);
              continue;
            }
            i && i.isColor ? i.set(n) : i && i.isVector2 && n && n.isVector2 || i && i.isEuler && n && n.isEuler || i && i.isVector3 && n && n.isVector3 ? i.copy(n) : this[e] = n;
          }
        }
        toJSON(t) {
          let e = t === void 0 || typeof t == "string";
          e && (t = { textures: {}, images: {} });
          let n = { metadata: { version: 4.7, type: "Material", generator: "Material.toJSON" } };
          n.uuid = this.uuid, n.type = this.type, n.blending = this.blending, n.side = this.side, n.shadowSide = this.shadowSide, n.vertexColors = this.vertexColors, n.opacity = this.opacity, n.transparent = this.transparent, n.blendSrc = this.blendSrc, n.blendDst = this.blendDst, n.blendEquation = this.blendEquation, n.blendSrcAlpha = this.blendSrcAlpha, n.blendDstAlpha = this.blendDstAlpha, n.blendEquationAlpha = this.blendEquationAlpha, n.blendColor = this.blendColor.getHex(), n.blendAlpha = this.blendAlpha, n.depthFunc = this.depthFunc, n.depthTest = this.depthTest, n.depthWrite = this.depthWrite, n.colorWrite = this.colorWrite, n.clipIntersection = this.clipIntersection, n.clipShadows = this.clipShadows, n.stencilWriteMask = this.stencilWriteMask, n.stencilFunc = this.stencilFunc, n.stencilRef = this.stencilRef, n.stencilFuncMask = this.stencilFuncMask, n.stencilFail = this.stencilFail, n.stencilZFail = this.stencilZFail, n.stencilZPass = this.stencilZPass, n.stencilWrite = this.stencilWrite, n.polygonOffset = this.polygonOffset, n.polygonOffsetFactor = this.polygonOffsetFactor, n.polygonOffsetUnits = this.polygonOffsetUnits, n.dithering = this.dithering, n.alphaTest = this.alphaTest, n.alphaHash = this.alphaHash, n.alphaToCoverage = this.alphaToCoverage, n.premultipliedAlpha = this.premultipliedAlpha, n.forceSinglePass = this.forceSinglePass, n.allowOverride = this.allowOverride, n.visible = this.visible, n.toneMapped = this.toneMapped, n.name = this.name, this.color && this.color.isColor && (n.color = this.color.getHex()), this.roughness !== void 0 && (n.roughness = this.roughness), this.metalness !== void 0 && (n.metalness = this.metalness), this.sheen !== void 0 && (n.sheen = this.sheen), this.sheenColor && this.sheenColor.isColor && (n.sheenColor = this.sheenColor.getHex()), this.sheenRoughness !== void 0 && (n.sheenRoughness = this.sheenRoughness), this.emissive && this.emissive.isColor && (n.emissive = this.emissive.getHex()), this.emissiveIntensity !== void 0 && (n.emissiveIntensity = this.emissiveIntensity), this.specular && this.specular.isColor && (n.specular = this.specular.getHex()), this.specularIntensity !== void 0 && (n.specularIntensity = this.specularIntensity), this.specularColor && this.specularColor.isColor && (n.specularColor = this.specularColor.getHex()), this.shininess !== void 0 && (n.shininess = this.shininess), this.clearcoat !== void 0 && (n.clearcoat = this.clearcoat), this.clearcoatRoughness !== void 0 && (n.clearcoatRoughness = this.clearcoatRoughness), this.diffuseRoughness !== void 0 && (n.diffuseRoughness = this.diffuseRoughness), this.diffuseRoughnessMap && this.diffuseRoughnessMap.isTexture && (n.diffuseRoughnessMap = this.diffuseRoughnessMap.toJSON(t).uuid), this.clearcoatMap && this.clearcoatMap.isTexture && (n.clearcoatMap = this.clearcoatMap.toJSON(t).uuid), this.clearcoatRoughnessMap && this.clearcoatRoughnessMap.isTexture && (n.clearcoatRoughnessMap = this.clearcoatRoughnessMap.toJSON(t).uuid), this.clearcoatNormalMap && this.clearcoatNormalMap.isTexture && (n.clearcoatNormalMap = this.clearcoatNormalMap.toJSON(t).uuid, n.clearcoatNormalScale = this.clearcoatNormalScale.toArray()), this.sheenColorMap && this.sheenColorMap.isTexture && (n.sheenColorMap = this.sheenColorMap.toJSON(t).uuid), this.sheenRoughnessMap && this.sheenRoughnessMap.isTexture && (n.sheenRoughnessMap = this.sheenRoughnessMap.toJSON(t).uuid), this.dispersion !== void 0 && (n.dispersion = this.dispersion), this.retroreflectivity !== void 0 && (n.retroreflectivity = this.retroreflectivity), this.iridescence !== void 0 && (n.iridescence = this.iridescence), this.iridescenceIOR !== void 0 && (n.iridescenceIOR = this.iridescenceIOR), this.iridescenceThicknessMinimum !== void 0 && (n.iridescenceThicknessMinimum = this.iridescenceThicknessMinimum), this.iridescenceThicknessMaximum !== void 0 && (n.iridescenceThicknessMaximum = this.iridescenceThicknessMaximum), this.iridescenceMap && this.iridescenceMap.isTexture && (n.iridescenceMap = this.iridescenceMap.toJSON(t).uuid), this.iridescenceThicknessMap && this.iridescenceThicknessMap.isTexture && (n.iridescenceThicknessMap = this.iridescenceThicknessMap.toJSON(t).uuid), this.anisotropy !== void 0 && (n.anisotropy = this.anisotropy), this.anisotropyRotation !== void 0 && (n.anisotropyRotation = this.anisotropyRotation), this.anisotropyMap && this.anisotropyMap.isTexture && (n.anisotropyMap = this.anisotropyMap.toJSON(t).uuid), this.map && this.map.isTexture && (n.map = this.map.toJSON(t).uuid), this.matcap && this.matcap.isTexture && (n.matcap = this.matcap.toJSON(t).uuid), this.alphaMap && this.alphaMap.isTexture && (n.alphaMap = this.alphaMap.toJSON(t).uuid), this.lightMap && this.lightMap.isTexture && (n.lightMap = this.lightMap.toJSON(t).uuid, n.lightMapIntensity = this.lightMapIntensity), this.aoMap && this.aoMap.isTexture && (n.aoMap = this.aoMap.toJSON(t).uuid, n.aoMapIntensity = this.aoMapIntensity), this.bumpMap && this.bumpMap.isTexture && (n.bumpMap = this.bumpMap.toJSON(t).uuid, n.bumpScale = this.bumpScale), this.normalMap && this.normalMap.isTexture && (n.normalMap = this.normalMap.toJSON(t).uuid, n.normalMapType = this.normalMapType, n.normalScale = this.normalScale.toArray()), this.displacementMap && this.displacementMap.isTexture && (n.displacementMap = this.displacementMap.toJSON(t).uuid, n.displacementScale = this.displacementScale, n.displacementBias = this.displacementBias), this.roughnessMap && this.roughnessMap.isTexture && (n.roughnessMap = this.roughnessMap.toJSON(t).uuid), this.metalnessMap && this.metalnessMap.isTexture && (n.metalnessMap = this.metalnessMap.toJSON(t).uuid), this.emissiveMap && this.emissiveMap.isTexture && (n.emissiveMap = this.emissiveMap.toJSON(t).uuid), this.specularMap && this.specularMap.isTexture && (n.specularMap = this.specularMap.toJSON(t).uuid), this.specularIntensityMap && this.specularIntensityMap.isTexture && (n.specularIntensityMap = this.specularIntensityMap.toJSON(t).uuid), this.specularColorMap && this.specularColorMap.isTexture && (n.specularColorMap = this.specularColorMap.toJSON(t).uuid), this.envMap && this.envMap.isTexture && (n.envMap = this.envMap.toJSON(t).uuid, this.combine !== void 0 && (n.combine = this.combine)), this.envMapRotation !== void 0 && (n.envMapRotation = this.envMapRotation.toArray()), this.envMapIntensity !== void 0 && (n.envMapIntensity = this.envMapIntensity), this.reflectivity !== void 0 && (n.reflectivity = this.reflectivity), this.refractionRatio !== void 0 && (n.refractionRatio = this.refractionRatio), this.gradientMap && this.gradientMap.isTexture && (n.gradientMap = this.gradientMap.toJSON(t).uuid), this.transmission !== void 0 && (n.transmission = this.transmission), this.transmissionMap && this.transmissionMap.isTexture && (n.transmissionMap = this.transmissionMap.toJSON(t).uuid), this.thickness !== void 0 && (n.thickness = this.thickness), this.thicknessMap && this.thicknessMap.isTexture && (n.thicknessMap = this.thicknessMap.toJSON(t).uuid), this.attenuationDistance !== void 0 && (n.attenuationDistance = this.attenuationDistance), this.attenuationColor !== void 0 && (n.attenuationColor = this.attenuationColor.getHex()), this.size !== void 0 && (n.size = this.size), this.sizeAttenuation !== void 0 && (n.sizeAttenuation = this.sizeAttenuation), Array.isArray(this.clippingPlanes) && this.clippingPlanes.length > 0 && (n.clippingPlanes = this.clippingPlanes.map((r) => r.toJSON())), this.rotation !== void 0 && (n.rotation = this.rotation), this.depthPacking !== void 0 && (n.depthPacking = this.depthPacking), this.linewidth !== void 0 && (n.linewidth = this.linewidth), this.linecap !== void 0 && (n.linecap = this.linecap), this.linejoin !== void 0 && (n.linejoin = this.linejoin), this.dashSize !== void 0 && (n.dashSize = this.dashSize), this.gapSize !== void 0 && (n.gapSize = this.gapSize), this.scale !== void 0 && (n.scale = this.scale), this.wireframe !== void 0 && (n.wireframe = this.wireframe), this.wireframeLinewidth !== void 0 && (n.wireframeLinewidth = this.wireframeLinewidth), this.wireframeLinecap !== void 0 && (n.wireframeLinecap = this.wireframeLinecap), this.wireframeLinejoin !== void 0 && (n.wireframeLinejoin = this.wireframeLinejoin), this.flatShading !== void 0 && (n.flatShading = this.flatShading), this.fog !== void 0 && (n.fog = this.fog), Object.keys(this.userData).length > 0 && (n.userData = this.userData);
          function i(r) {
            let a = [];
            for (let o in r) {
              let l = r[o];
              delete l.metadata, a.push(l);
            }
            return a;
          }
          if (e) {
            let r = i(t.textures), a = i(t.images);
            r.length > 0 && (n.textures = r), a.length > 0 && (n.images = a);
          }
          return n;
        }
        fromJSON(t, e) {
          if (t.uuid !== void 0 && (this.uuid = t.uuid), t.name !== void 0 && (this.name = t.name), t.color !== void 0 && this.color !== void 0 && this.color.setHex(t.color), t.roughness !== void 0 && (this.roughness = t.roughness), t.metalness !== void 0 && (this.metalness = t.metalness), t.sheen !== void 0 && (this.sheen = t.sheen), t.sheenColor !== void 0 && (this.sheenColor = new bt().setHex(t.sheenColor)), t.sheenRoughness !== void 0 && (this.sheenRoughness = t.sheenRoughness), t.emissive !== void 0 && this.emissive !== void 0 && this.emissive.setHex(t.emissive), t.specular !== void 0 && this.specular !== void 0 && this.specular.setHex(t.specular), t.specularIntensity !== void 0 && (this.specularIntensity = t.specularIntensity), t.specularColor !== void 0 && this.specularColor !== void 0 && this.specularColor.setHex(t.specularColor), t.shininess !== void 0 && (this.shininess = t.shininess), t.clearcoat !== void 0 && (this.clearcoat = t.clearcoat), t.clearcoatRoughness !== void 0 && (this.clearcoatRoughness = t.clearcoatRoughness), t.diffuseRoughness !== void 0 && (this.diffuseRoughness = t.diffuseRoughness), t.dispersion !== void 0 && (this.dispersion = t.dispersion), t.retroreflectivity !== void 0 && (this.retroreflectivity = t.retroreflectivity), t.iridescence !== void 0 && (this.iridescence = t.iridescence), t.iridescenceIOR !== void 0 && (this.iridescenceIOR = t.iridescenceIOR), t.iridescenceThicknessMinimum !== void 0 && (this.iridescenceThicknessMinimum = t.iridescenceThicknessMinimum), t.iridescenceThicknessMaximum !== void 0 && (this.iridescenceThicknessMaximum = t.iridescenceThicknessMaximum), t.iridescenceThicknessRange !== void 0 && (this.iridescenceThicknessMinimum = t.iridescenceThicknessRange[0], this.iridescenceThicknessMaximum = t.iridescenceThicknessRange[1]), t.transmission !== void 0 && (this.transmission = t.transmission), t.thickness !== void 0 && (this.thickness = t.thickness), t.attenuationDistance !== void 0 && (this.attenuationDistance = t.attenuationDistance === null ? 1 / 0 : t.attenuationDistance), t.attenuationColor !== void 0 && this.attenuationColor !== void 0 && this.attenuationColor.setHex(t.attenuationColor), t.anisotropy !== void 0 && (this.anisotropy = t.anisotropy), t.anisotropyRotation !== void 0 && (this.anisotropyRotation = t.anisotropyRotation), t.fog !== void 0 && (this.fog = t.fog), t.flatShading !== void 0 && (this.flatShading = t.flatShading), t.blending !== void 0 && (this.blending = t.blending), t.combine !== void 0 && (this.combine = t.combine), t.side !== void 0 && (this.side = t.side), t.shadowSide !== void 0 && (this.shadowSide = t.shadowSide), t.opacity !== void 0 && (this.opacity = t.opacity), t.transparent !== void 0 && (this.transparent = t.transparent), t.alphaTest !== void 0 && (this.alphaTest = t.alphaTest), t.alphaHash !== void 0 && (this.alphaHash = t.alphaHash), t.depthFunc !== void 0 && (this.depthFunc = t.depthFunc), t.depthTest !== void 0 && (this.depthTest = t.depthTest), t.depthWrite !== void 0 && (this.depthWrite = t.depthWrite), t.colorWrite !== void 0 && (this.colorWrite = t.colorWrite), t.clippingPlanes !== void 0 && (this.clippingPlanes = t.clippingPlanes.map((n) => new Tn().fromJSON(n))), t.clipIntersection !== void 0 && (this.clipIntersection = t.clipIntersection), t.clipShadows !== void 0 && (this.clipShadows = t.clipShadows), t.depthPacking !== void 0 && (this.depthPacking = t.depthPacking), t.blendSrc !== void 0 && (this.blendSrc = t.blendSrc), t.blendDst !== void 0 && (this.blendDst = t.blendDst), t.blendEquation !== void 0 && (this.blendEquation = t.blendEquation), t.blendSrcAlpha !== void 0 && (this.blendSrcAlpha = t.blendSrcAlpha), t.blendDstAlpha !== void 0 && (this.blendDstAlpha = t.blendDstAlpha), t.blendEquationAlpha !== void 0 && (this.blendEquationAlpha = t.blendEquationAlpha), t.blendColor !== void 0 && this.blendColor !== void 0 && this.blendColor.setHex(t.blendColor), t.blendAlpha !== void 0 && (this.blendAlpha = t.blendAlpha), t.stencilWriteMask !== void 0 && (this.stencilWriteMask = t.stencilWriteMask), t.stencilFunc !== void 0 && (this.stencilFunc = t.stencilFunc), t.stencilRef !== void 0 && (this.stencilRef = t.stencilRef), t.stencilFuncMask !== void 0 && (this.stencilFuncMask = t.stencilFuncMask), t.stencilFail !== void 0 && (this.stencilFail = t.stencilFail), t.stencilZFail !== void 0 && (this.stencilZFail = t.stencilZFail), t.stencilZPass !== void 0 && (this.stencilZPass = t.stencilZPass), t.stencilWrite !== void 0 && (this.stencilWrite = t.stencilWrite), t.wireframe !== void 0 && (this.wireframe = t.wireframe), t.wireframeLinewidth !== void 0 && (this.wireframeLinewidth = t.wireframeLinewidth), t.wireframeLinecap !== void 0 && (this.wireframeLinecap = t.wireframeLinecap), t.wireframeLinejoin !== void 0 && (this.wireframeLinejoin = t.wireframeLinejoin), t.rotation !== void 0 && (this.rotation = t.rotation), t.linewidth !== void 0 && (this.linewidth = t.linewidth), t.linecap !== void 0 && (this.linecap = t.linecap), t.linejoin !== void 0 && (this.linejoin = t.linejoin), t.dashSize !== void 0 && (this.dashSize = t.dashSize), t.gapSize !== void 0 && (this.gapSize = t.gapSize), t.scale !== void 0 && (this.scale = t.scale), t.polygonOffset !== void 0 && (this.polygonOffset = t.polygonOffset), t.polygonOffsetFactor !== void 0 && (this.polygonOffsetFactor = t.polygonOffsetFactor), t.polygonOffsetUnits !== void 0 && (this.polygonOffsetUnits = t.polygonOffsetUnits), t.dithering !== void 0 && (this.dithering = t.dithering), t.alphaToCoverage !== void 0 && (this.alphaToCoverage = t.alphaToCoverage), t.premultipliedAlpha !== void 0 && (this.premultipliedAlpha = t.premultipliedAlpha), t.forceSinglePass !== void 0 && (this.forceSinglePass = t.forceSinglePass), t.allowOverride !== void 0 && (this.allowOverride = t.allowOverride), t.visible !== void 0 && (this.visible = t.visible), t.toneMapped !== void 0 && (this.toneMapped = t.toneMapped), t.userData !== void 0 && (this.userData = t.userData), t.vertexColors !== void 0 && (typeof t.vertexColors == "number" ? this.vertexColors = t.vertexColors > 0 : this.vertexColors = t.vertexColors), t.size !== void 0 && (this.size = t.size), t.sizeAttenuation !== void 0 && (this.sizeAttenuation = t.sizeAttenuation), t.map !== void 0 && (this.map = e[t.map] || null), t.matcap !== void 0 && (this.matcap = e[t.matcap] || null), t.alphaMap !== void 0 && (this.alphaMap = e[t.alphaMap] || null), t.bumpMap !== void 0 && (this.bumpMap = e[t.bumpMap] || null), t.bumpScale !== void 0 && (this.bumpScale = t.bumpScale), t.normalMap !== void 0 && (this.normalMap = e[t.normalMap] || null), t.normalMapType !== void 0 && (this.normalMapType = t.normalMapType), t.normalScale !== void 0) {
            let n = t.normalScale;
            Array.isArray(n) === false && (n = [n, n]), this.normalScale = new tt().fromArray(n);
          }
          return t.displacementMap !== void 0 && (this.displacementMap = e[t.displacementMap] || null), t.displacementScale !== void 0 && (this.displacementScale = t.displacementScale), t.displacementBias !== void 0 && (this.displacementBias = t.displacementBias), t.roughnessMap !== void 0 && (this.roughnessMap = e[t.roughnessMap] || null), t.metalnessMap !== void 0 && (this.metalnessMap = e[t.metalnessMap] || null), t.emissiveMap !== void 0 && (this.emissiveMap = e[t.emissiveMap] || null), t.emissiveIntensity !== void 0 && (this.emissiveIntensity = t.emissiveIntensity), t.specularMap !== void 0 && (this.specularMap = e[t.specularMap] || null), t.specularIntensityMap !== void 0 && (this.specularIntensityMap = e[t.specularIntensityMap] || null), t.specularColorMap !== void 0 && (this.specularColorMap = e[t.specularColorMap] || null), t.envMap !== void 0 && (this.envMap = e[t.envMap] || null), t.envMapRotation !== void 0 && this.envMapRotation.fromArray(t.envMapRotation), t.envMapIntensity !== void 0 && (this.envMapIntensity = t.envMapIntensity), t.reflectivity !== void 0 && (this.reflectivity = t.reflectivity), t.refractionRatio !== void 0 && (this.refractionRatio = t.refractionRatio), t.lightMap !== void 0 && (this.lightMap = e[t.lightMap] || null), t.lightMapIntensity !== void 0 && (this.lightMapIntensity = t.lightMapIntensity), t.aoMap !== void 0 && (this.aoMap = e[t.aoMap] || null), t.aoMapIntensity !== void 0 && (this.aoMapIntensity = t.aoMapIntensity), t.gradientMap !== void 0 && (this.gradientMap = e[t.gradientMap] || null), t.clearcoatMap !== void 0 && (this.clearcoatMap = e[t.clearcoatMap] || null), t.clearcoatRoughnessMap !== void 0 && (this.clearcoatRoughnessMap = e[t.clearcoatRoughnessMap] || null), t.clearcoatNormalMap !== void 0 && (this.clearcoatNormalMap = e[t.clearcoatNormalMap] || null), t.clearcoatNormalScale !== void 0 && (this.clearcoatNormalScale = new tt().fromArray(t.clearcoatNormalScale)), t.diffuseRoughnessMap !== void 0 && (this.diffuseRoughnessMap = e[t.diffuseRoughnessMap] || null), t.iridescenceMap !== void 0 && (this.iridescenceMap = e[t.iridescenceMap] || null), t.iridescenceThicknessMap !== void 0 && (this.iridescenceThicknessMap = e[t.iridescenceThicknessMap] || null), t.transmissionMap !== void 0 && (this.transmissionMap = e[t.transmissionMap] || null), t.thicknessMap !== void 0 && (this.thicknessMap = e[t.thicknessMap] || null), t.anisotropyMap !== void 0 && (this.anisotropyMap = e[t.anisotropyMap] || null), t.sheenColorMap !== void 0 && (this.sheenColorMap = e[t.sheenColorMap] || null), t.sheenRoughnessMap !== void 0 && (this.sheenRoughnessMap = e[t.sheenRoughnessMap] || null), this;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          this.name = t.name, this.blending = t.blending, this.side = t.side, this.vertexColors = t.vertexColors, this.opacity = t.opacity, this.transparent = t.transparent, this.blendSrc = t.blendSrc, this.blendDst = t.blendDst, this.blendEquation = t.blendEquation, this.blendSrcAlpha = t.blendSrcAlpha, this.blendDstAlpha = t.blendDstAlpha, this.blendEquationAlpha = t.blendEquationAlpha, this.blendColor.copy(t.blendColor), this.blendAlpha = t.blendAlpha, this.depthFunc = t.depthFunc, this.depthTest = t.depthTest, this.depthWrite = t.depthWrite, this.stencilWriteMask = t.stencilWriteMask, this.stencilFunc = t.stencilFunc, this.stencilRef = t.stencilRef, this.stencilFuncMask = t.stencilFuncMask, this.stencilFail = t.stencilFail, this.stencilZFail = t.stencilZFail, this.stencilZPass = t.stencilZPass, this.stencilWrite = t.stencilWrite;
          let e = t.clippingPlanes, n = null;
          if (e !== null) {
            let i = e.length;
            n = new Array(i);
            for (let r = 0; r !== i; ++r) n[r] = e[r].clone();
          }
          return this.clippingPlanes = n, this.clipIntersection = t.clipIntersection, this.clipShadows = t.clipShadows, this.shadowSide = t.shadowSide, this.colorWrite = t.colorWrite, this.precision = t.precision, this.polygonOffset = t.polygonOffset, this.polygonOffsetFactor = t.polygonOffsetFactor, this.polygonOffsetUnits = t.polygonOffsetUnits, this.dithering = t.dithering, this.alphaTest = t.alphaTest, this.alphaHash = t.alphaHash, this.alphaToCoverage = t.alphaToCoverage, this.premultipliedAlpha = t.premultipliedAlpha, this.forceSinglePass = t.forceSinglePass, this.allowOverride = t.allowOverride, this.visible = t.visible, this.toneMapped = t.toneMapped, this.userData = JSON.parse(JSON.stringify(t.userData)), this;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
        set needsUpdate(t) {
          t === true && this.version++;
        }
      };
      tr = new C();
      ds = new C();
      fs = new C();
      ps = new tt();
      er = new tt();
      Up = new Wt();
      Ma = new C();
      nr = new C();
      Sa = new C();
      Gd = new tt();
      Wc = new tt();
      Hd = new tt();
      Ta = new C();
      Wd = new C();
      $n = new C();
      Xc = new C();
      Aa = new C();
      Ea = new C();
      _i = class {
        constructor(t = new C(), e = new C(0, 0, -1)) {
          this.origin = t, this.direction = e;
        }
        set(t, e) {
          return this.origin.copy(t), this.direction.copy(e), this;
        }
        copy(t) {
          return this.origin.copy(t.origin), this.direction.copy(t.direction), this;
        }
        at(t, e) {
          return e.copy(this.origin).addScaledVector(this.direction, t);
        }
        lookAt(t) {
          return this.direction.copy(t).sub(this.origin).normalize(), this;
        }
        recast(t) {
          return this.origin.copy(this.at(t, $n)), this;
        }
        closestPointToPoint(t, e) {
          e.subVectors(t, this.origin);
          let n = e.dot(this.direction);
          return n < 0 ? e.copy(this.origin) : e.copy(this.origin).addScaledVector(this.direction, n);
        }
        distanceToPoint(t) {
          return Math.sqrt(this.distanceSqToPoint(t));
        }
        distanceSqToPoint(t) {
          let e = $n.subVectors(t, this.origin).dot(this.direction);
          return e < 0 ? this.origin.distanceToSquared(t) : ($n.copy(this.origin).addScaledVector(this.direction, e), $n.distanceToSquared(t));
        }
        distanceSqToSegment(t, e, n, i) {
          Xc.copy(t).add(e).multiplyScalar(0.5), Aa.copy(e).sub(t).normalize(), Ea.copy(this.origin).sub(Xc);
          let r = t.distanceTo(e) * 0.5, a = -this.direction.dot(Aa), o = Ea.dot(this.direction), l = -Ea.dot(Aa), c = Ea.lengthSq(), h = Math.abs(1 - a * a), d, u, f, p;
          if (h > 0) if (d = a * l - o, u = a * o - l, p = r * h, d >= 0) if (u >= -p) if (u <= p) {
            let x = 1 / h;
            d *= x, u *= x, f = d * (d + a * u + 2 * o) + u * (a * d + u + 2 * l) + c;
          } else u = r, d = Math.max(0, -(a * u + o)), f = -d * d + u * (u + 2 * l) + c;
          else u = -r, d = Math.max(0, -(a * u + o)), f = -d * d + u * (u + 2 * l) + c;
          else u <= -p ? (d = Math.max(0, -(-a * r + o)), u = d > 0 ? -r : Math.min(Math.max(-r, -l), r), f = -d * d + u * (u + 2 * l) + c) : u <= p ? (d = 0, u = Math.min(Math.max(-r, -l), r), f = u * (u + 2 * l) + c) : (d = Math.max(0, -(a * r + o)), u = d > 0 ? r : Math.min(Math.max(-r, -l), r), f = -d * d + u * (u + 2 * l) + c);
          else u = a > 0 ? -r : r, d = Math.max(0, -(a * u + o)), f = -d * d + u * (u + 2 * l) + c;
          return n && n.copy(this.origin).addScaledVector(this.direction, d), i && i.copy(Xc).addScaledVector(Aa, u), f;
        }
        intersectSphere(t, e) {
          if (t.radius < 0) return null;
          $n.subVectors(t.center, this.origin);
          let n = $n.dot(this.direction), i = $n.dot($n) - n * n, r = t.radius * t.radius;
          if (i > r) return null;
          let a = Math.sqrt(r - i), o = n - a, l = n + a;
          return l < 0 ? null : o < 0 ? this.at(l, e) : this.at(o, e);
        }
        intersectsSphere(t) {
          return t.radius < 0 ? false : this.distanceSqToPoint(t.center) <= t.radius * t.radius;
        }
        distanceToPlane(t) {
          let e = t.normal.dot(this.direction);
          if (e === 0) return t.distanceToPoint(this.origin) === 0 ? 0 : null;
          let n = -(this.origin.dot(t.normal) + t.constant) / e;
          return n >= 0 ? n : null;
        }
        intersectPlane(t, e) {
          let n = this.distanceToPlane(t);
          return n === null ? null : this.at(n, e);
        }
        intersectsPlane(t) {
          let e = t.distanceToPoint(this.origin);
          return e === 0 || t.normal.dot(this.direction) * e < 0;
        }
        intersectBox(t, e) {
          let n, i, r, a, o, l, c = 1 / this.direction.x, h = 1 / this.direction.y, d = 1 / this.direction.z, u = this.origin;
          return c >= 0 ? (n = (t.min.x - u.x) * c, i = (t.max.x - u.x) * c) : (n = (t.max.x - u.x) * c, i = (t.min.x - u.x) * c), h >= 0 ? (r = (t.min.y - u.y) * h, a = (t.max.y - u.y) * h) : (r = (t.max.y - u.y) * h, a = (t.min.y - u.y) * h), n > a || r > i || ((r > n || isNaN(n)) && (n = r), (a < i || isNaN(i)) && (i = a), d >= 0 ? (o = (t.min.z - u.z) * d, l = (t.max.z - u.z) * d) : (o = (t.max.z - u.z) * d, l = (t.min.z - u.z) * d), n > l || o > i) || ((o > n || n !== n) && (n = o), (l < i || i !== i) && (i = l), i < 0) ? null : this.at(n >= 0 ? n : i, e);
        }
        intersectsBox(t) {
          return this.intersectBox(t, $n) !== null;
        }
        intersectTriangle(t, e, n, i, r) {
          let a = this.origin, o = this.direction, l = o.x, c = o.y, h = o.z, d = t.x - a.x, u = t.y - a.y, f = t.z - a.z, p = e.x - a.x, x = e.y - a.y, m = e.z - a.z, g = n.x - a.x, v = n.y - a.y, M = n.z - a.z, y = Math.abs(l), E = Math.abs(c), A = Math.abs(h), _, b, I, w, L, F, U, O, G, q, V, Q;
          if (y >= E && y >= A ? (I = l, F = d, G = p, Q = g, l >= 0 ? (_ = c, b = h, w = u, L = f, U = x, O = m, q = v, V = M) : (_ = h, b = c, w = f, L = u, U = m, O = x, q = M, V = v)) : E >= A ? (I = c, F = u, G = x, Q = v, c >= 0 ? (_ = h, b = l, w = f, L = d, U = m, O = p, q = M, V = g) : (_ = l, b = h, w = d, L = f, U = p, O = m, q = g, V = M)) : (I = h, F = f, G = m, Q = M, h >= 0 ? (_ = l, b = c, w = d, L = u, U = p, O = x, q = g, V = v) : (_ = c, b = l, w = u, L = d, U = x, O = p, q = v, V = g)), I === 0) return null;
          let W = _ / I, j = b / I, ht = 1 / I, Tt = w - W * F, qt = L - j * F, Y = U - W * G, _t = O - j * G, wt = q - W * Q, Ft = V - j * Q, xt = wt * _t - Ft * Y, Ot = Tt * Ft - qt * wt, xe = Y * qt - _t * Tt;
          if (i) {
            if (xt < 0 || Ot < 0 || xe < 0) return null;
          } else if ((xt < 0 || Ot < 0 || xe < 0) && (xt > 0 || Ot > 0 || xe > 0)) return null;
          let Bt = xt + Ot + xe;
          if (Bt === 0) return null;
          let Qt = ht * (xt * F + Ot * G + xe * Q);
          return (Bt > 0 ? Qt < 0 : Qt > 0) ? null : this.at(Qt / Bt, r);
        }
        applyMatrix4(t) {
          return this.origin.applyMatrix4(t), this.direction.transformDirection(t), this;
        }
        equals(t) {
          return t.origin.equals(this.origin) && t.direction.equals(this.direction);
        }
        clone() {
          return new this.constructor().copy(this);
        }
      };
      ti = class extends De {
        constructor(t) {
          super(), this.isMeshBasicMaterial = true, this.type = "MeshBasicMaterial", this.color = new bt(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new wn(), this.combine = Qr, this.reflectivity = 1, this.refractionRatio = 0.98, this.wireframe = false, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.fog = true, this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.color.copy(t.color), this.map = t.map, this.lightMap = t.lightMap, this.lightMapIntensity = t.lightMapIntensity, this.aoMap = t.aoMap, this.aoMapIntensity = t.aoMapIntensity, this.specularMap = t.specularMap, this.alphaMap = t.alphaMap, this.envMap = t.envMap, this.envMapRotation.copy(t.envMapRotation), this.combine = t.combine, this.reflectivity = t.reflectivity, this.refractionRatio = t.refractionRatio, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.wireframeLinecap = t.wireframeLinecap, this.wireframeLinejoin = t.wireframeLinejoin, this.fog = t.fog, this;
        }
      };
      Xd = new Wt();
      Ci = new _i();
      wa = new Le();
      qd = new C();
      Ra = new C();
      Ca = new C();
      Ia = new C();
      Yd = new C();
      Zd = new C();
      Jd = new C();
      Pa = new tt();
      La = new tt();
      Da = new tt();
      qc = new le();
      Na = new le();
      $d = new C();
      Ua = new C();
      Ie = class extends de {
        constructor(t = new Zt(), e = new ti()) {
          super(), this.isMesh = true, this.type = "Mesh", this.geometry = t, this.material = e, this.morphTargetDictionary = void 0, this.morphTargetInfluences = void 0, this.count = 1, this.updateMorphTargets();
        }
        copy(t, e) {
          return super.copy(t, e), t.morphTargetInfluences !== void 0 ? this.morphTargetInfluences = t.morphTargetInfluences.slice() : this.morphTargetInfluences = void 0, t.morphTargetDictionary !== void 0 ? this.morphTargetDictionary = Object.assign({}, t.morphTargetDictionary) : this.morphTargetDictionary = void 0, this.material = Array.isArray(t.material) ? t.material.slice() : t.material, this.geometry = t.geometry, this.count = t.count, this;
        }
        updateMorphTargets() {
          let e = this.geometry.morphAttributes, n = Object.keys(e);
          if (n.length > 0) {
            let i = e[n[0]];
            if (i !== void 0) {
              this.morphTargetInfluences = [], this.morphTargetDictionary = {};
              for (let r = 0, a = i.length; r < a; r++) {
                let o = i[r].name || String(r);
                this.morphTargetInfluences.push(0), this.morphTargetDictionary[o] = r;
              }
            }
          }
        }
        getVertexPosition(t, e) {
          return this.getVertexAttribute("position", t, e);
        }
        getVertexAttribute(t, e, n) {
          let i = this.geometry, r = i.attributes[t], a = i.morphAttributes[t], o = i.morphTargetsRelative;
          n.fromBufferAttribute(r, e);
          let l = this.morphTargetInfluences;
          if (a && l) {
            Na.setScalar(0);
            for (let c = 0, h = a.length; c < h; c++) {
              let d = l[c];
              d !== 0 && (qc.fromBufferAttribute(a[c], e), o ? Na.addScaledVector(qc, d) : Na.addScaledVector(qc.sub(n), d));
            }
            n.add(Na);
          }
          return n;
        }
        intersectsFrustum(t) {
          return t.intersectsObject(this);
        }
        raycast(t, e) {
          let n = this.geometry, i = this.material, r = this.matrixWorld;
          i !== void 0 && (n.boundingSphere === null && n.computeBoundingSphere(), wa.copy(n.boundingSphere), wa.applyMatrix4(r), Ci.copy(t.ray).recast(t.near), !(wa.containsPoint(Ci.origin) === false && (Ci.intersectSphere(wa, qd) === null || Ci.origin.distanceToSquared(qd) > (t.far - t.near) ** 2)) && (Xd.copy(r).invert(), Ci.copy(t.ray).applyMatrix4(Xd), !(n.boundingBox !== null && Ci.intersectsBox(n.boundingBox) === false) && this._computeIntersections(t, e, Ci)));
        }
        _computeIntersections(t, e, n) {
          let i, r = this.geometry, a = this.material, o = r.index, l = r.attributes.position, c = r.attributes.uv, h = r.attributes.uv1, d = r.attributes.normal, u = r.groups, f = r.drawRange;
          if (o !== null) if (Array.isArray(a)) for (let p = 0, x = u.length; p < x; p++) {
            let m = u[p], g = a[m.materialIndex], v = Math.max(m.start, f.start), M = Math.min(o.count, Math.min(m.start + m.count, f.start + f.count));
            for (let y = v, E = M; y < E; y += 3) {
              let A = o.getX(y), _ = o.getX(y + 1), b = o.getX(y + 2);
              i = Fa(this, g, t, n, c, h, d, A, _, b), i && (i.faceIndex = Math.floor(y / 3), i.face.materialIndex = m.materialIndex, e.push(i));
            }
          }
          else {
            let p = Math.max(0, f.start), x = Math.min(o.count, f.start + f.count);
            for (let m = p, g = x; m < g; m += 3) {
              let v = o.getX(m), M = o.getX(m + 1), y = o.getX(m + 2);
              i = Fa(this, a, t, n, c, h, d, v, M, y), i && (i.faceIndex = Math.floor(m / 3), e.push(i));
            }
          }
          else if (l !== void 0) if (Array.isArray(a)) for (let p = 0, x = u.length; p < x; p++) {
            let m = u[p], g = a[m.materialIndex], v = Math.max(m.start, f.start), M = Math.min(l.count, Math.min(m.start + m.count, f.start + f.count));
            for (let y = v, E = M; y < E; y += 3) {
              let A = y, _ = y + 1, b = y + 2;
              i = Fa(this, g, t, n, c, h, d, A, _, b), i && (i.faceIndex = Math.floor(y / 3), i.face.materialIndex = m.materialIndex, e.push(i));
            }
          }
          else {
            let p = Math.max(0, f.start), x = Math.min(l.count, f.start + f.count);
            for (let m = p, g = x; m < g; m += 3) {
              let v = m, M = m + 1, y = m + 2;
              i = Fa(this, a, t, n, c, h, d, v, M, y), i && (i.faceIndex = Math.floor(m / 3), e.push(i));
            }
          }
        }
      };
      ir = new le();
      Kd = new le();
      Qd = new le();
      jd = new le();
      sr = new le();
      Oa = new C();
      Yc = new Le();
      tf = new Wt();
      Zc = new _i();
      sn = class extends Ee {
        constructor(t = null, e = 1, n = 1, i, r, a, o, l, c = _e, h = _e, d, u) {
          super(null, a, o, l, c, h, i, r, d, u), this.isDataTexture = true, this.image = { data: t, width: e, height: n }, this.generateMipmaps = false, this.flipY = false, this.unpackAlignment = 1;
        }
      };
      ef = new Wt();
      a_ = new Wt();
      xi = class extends me {
        constructor(t, e, n, i = 1) {
          super(t, e, n), this.isInstancedBufferAttribute = true, this.meshPerAttribute = i;
        }
        copy(t) {
          return super.copy(t), this.meshPerAttribute = t.meshPerAttribute, this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.meshPerAttribute = this.meshPerAttribute, t.isInstancedBufferAttribute = true, t;
        }
      };
      ms = new Wt();
      nf = new Wt();
      Ba = [];
      sf = new Be();
      o_ = new Wt();
      rr = new Ie();
      ar = new Le();
      Eo = class extends Ie {
        constructor(t, e, n) {
          super(t, e), this.isInstancedMesh = true, this.instanceMatrix = new xi(new Float32Array(n * 16), 16), this.instanceColor = null, this.morphTexture = null, this.previousMorphTexture = null, this.count = n, this.boundingBox = null, this.boundingSphere = null;
          for (let i = 0; i < n; i++) this.setMatrixAt(i, o_);
        }
        computeBoundingBox() {
          let t = this.geometry, e = this.count;
          this.boundingBox === null && (this.boundingBox = new Be()), t.boundingBox === null && t.computeBoundingBox(), this.boundingBox.makeEmpty();
          for (let n = 0; n < e; n++) this.getMatrixAt(n, ms), sf.copy(t.boundingBox).applyMatrix4(ms), this.boundingBox.union(sf);
        }
        computeBoundingSphere() {
          let t = this.geometry, e = this.count;
          this.boundingSphere === null && (this.boundingSphere = new Le()), t.boundingSphere === null && t.computeBoundingSphere(), this.boundingSphere.makeEmpty();
          for (let n = 0; n < e; n++) this.getMatrixAt(n, ms), ar.copy(t.boundingSphere).applyMatrix4(ms), this.boundingSphere.union(ar);
        }
        copy(t, e) {
          return super.copy(t, e), this.instanceMatrix.copy(t.instanceMatrix), this.morphTexture = t.morphTexture !== null ? t.morphTexture.clone() : null, this.instanceColor = t.instanceColor !== null ? t.instanceColor.clone() : null, this.count = t.count, this.boundingBox = t.boundingBox !== null ? t.boundingBox.clone() : null, this.boundingSphere = t.boundingSphere !== null ? t.boundingSphere.clone() : null, this;
        }
        getColorAt(t, e) {
          return this.instanceColor === null ? e.setRGB(1, 1, 1) : e.fromArray(this.instanceColor.array, t * 3);
        }
        getMatrixAt(t, e) {
          return e.fromArray(this.instanceMatrix.array, t * 16);
        }
        getMorphAt(t, e) {
          let n = e.morphTargetInfluences, i = this.morphTexture.source.data.data, r = n.length + 1, a = t * r + 1;
          for (let o = 0; o < n.length; o++) n[o] = i[a + o];
        }
        raycast(t, e) {
          let n = this.matrixWorld, i = this.count;
          if (rr.geometry = this.geometry, rr.material = this.material, rr.material !== void 0 && (this.boundingSphere === null && this.computeBoundingSphere(), ar.copy(this.boundingSphere), ar.applyMatrix4(n), t.ray.intersectsSphere(ar) !== false)) for (let r = 0; r < i; r++) {
            this.getMatrixAt(r, ms), nf.multiplyMatrices(n, ms), rr.matrixWorld = nf, rr.raycast(t, Ba);
            for (let a = 0, o = Ba.length; a < o; a++) {
              let l = Ba[a];
              l.instanceId = r, l.object = this, e.push(l);
            }
            Ba.length = 0;
          }
        }
        setColorAt(t, e) {
          return this.instanceColor === null && (this.instanceColor = new xi(new Float32Array(this.instanceMatrix.count * 3).fill(1), 3)), e.toArray(this.instanceColor.array, t * 3), this;
        }
        setMatrixAt(t, e) {
          return e.toArray(this.instanceMatrix.array, t * 16), this;
        }
        setMorphAt(t, e) {
          let n = e.morphTargetInfluences, i = n.length + 1;
          this.morphTexture === null && (this.morphTexture = new sn(new Float32Array(i * this.count), i, this.count, Dl, Ye));
          let r = this.morphTexture.source.data.data, a = 0;
          for (let c = 0; c < n.length; c++) a += n[c];
          let o = this.geometry.morphTargetsRelative ? 1 : 1 - a, l = i * t;
          return r[l] = o, r.set(n, l + 1), this;
        }
        updateMorphTargets() {
        }
        dispose() {
          super.dispose(), this.instanceMatrix.dispose(), this.instanceColor !== null && this.instanceColor.dispose(), this.morphTexture !== null && (this.morphTexture.dispose(), this.morphTexture = null), this.previousMorphTexture !== null && (this.previousMorphTexture.dispose(), this.previousMorphTexture = null);
        }
      };
      Ii = new Le();
      l_ = new tt(0.5, 0.5);
      za = new C();
      ei = class {
        constructor(t = new Tn(), e = new Tn(), n = new Tn(), i = new Tn(), r = new Tn(), a = new Tn()) {
          this.planes = [t, e, n, i, r, a];
        }
        set(t, e, n, i, r, a) {
          let o = this.planes;
          return o[0].copy(t), o[1].copy(e), o[2].copy(n), o[3].copy(i), o[4].copy(r), o[5].copy(a), this;
        }
        copy(t) {
          let e = this.planes;
          for (let n = 0; n < 6; n++) e[n].copy(t.planes[n]);
          return this;
        }
        setFromProjectionMatrix(t, e = hn, n = false) {
          let i = this.planes, r = t.elements, a = r[0], o = r[1], l = r[2], c = r[3], h = r[4], d = r[5], u = r[6], f = r[7], p = r[8], x = r[9], m = r[10], g = r[11], v = r[12], M = r[13], y = r[14], E = r[15];
          if (i[0].setComponents(c - a, f - h, g - p, E - v).normalize(), i[1].setComponents(c + a, f + h, g + p, E + v).normalize(), i[2].setComponents(c + o, f + d, g + x, E + M).normalize(), i[3].setComponents(c - o, f - d, g - x, E - M).normalize(), n) i[4].setComponents(l, u, m, y).normalize(), i[5].setComponents(c - l, f - u, g - m, E - y).normalize();
          else if (i[4].setComponents(c - l, f - u, g - m, E - y).normalize(), e === hn) i[5].setComponents(c + l, f + u, g + m, E + y).normalize();
          else if (e === ki) i[5].setComponents(l, u, m, y).normalize();
          else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: " + e);
          return this;
        }
        intersectsObject(t) {
          if (t.boundingSphere !== void 0) t.boundingSphere === null && t.computeBoundingSphere(), Ii.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);
          else {
            let e = t.geometry;
            e.boundingSphere === null && e.computeBoundingSphere(), Ii.copy(e.boundingSphere).applyMatrix4(t.matrixWorld);
          }
          return this.intersectsSphere(Ii);
        }
        intersectsSprite(t) {
          Ii.center.set(0, 0, 0);
          let e = l_.distanceTo(t.center);
          return Ii.radius = 0.7071067811865476 + e, Ii.applyMatrix4(t.matrixWorld), this.intersectsSphere(Ii);
        }
        intersectsSphere(t) {
          let e = this.planes, n = t.center, i = -t.radius;
          for (let r = 0; r < 6; r++) if (e[r].distanceToPoint(n) < i) return false;
          return true;
        }
        intersectsBox(t) {
          let e = this.planes;
          for (let n = 0; n < 6; n++) {
            let i = e[n];
            if (za.x = i.normal.x > 0 ? t.max.x : t.min.x, za.y = i.normal.y > 0 ? t.max.y : t.min.y, za.z = i.normal.z > 0 ? t.max.z : t.min.z, i.distanceToPoint(za) < 0) return false;
          }
          return true;
        }
        containsPoint(t) {
          let e = this.planes;
          for (let n = 0; n < 6; n++) if (e[n].distanceToPoint(t) < 0) return false;
          return true;
        }
        clone() {
          return new this.constructor().copy(this);
        }
      };
      rf = new Wt();
      Tr = class s6 {
        constructor() {
          this.coordinateSystem = hn, this._frustums = [], this._count = 0;
        }
        setFromArrayCamera(t) {
          let e = t.cameras, n = this._frustums;
          for (let i = 0; i < e.length; i++) {
            let r = e[i];
            rf.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse), n[i] === void 0 && (n[i] = new ei()), n[i].setFromProjectionMatrix(rf, r.coordinateSystem, r.reversedDepth);
          }
          return this._count = e.length, this;
        }
        getFrustum(t) {
          return this._frustums[t];
        }
        intersectsObject(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].intersectsObject(t)) return true;
          return false;
        }
        intersectsSprite(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].intersectsSprite(t)) return true;
          return false;
        }
        intersectsSphere(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].intersectsSphere(t)) return true;
          return false;
        }
        intersectsBox(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].intersectsBox(t)) return true;
          return false;
        }
        containsPoint(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].containsPoint(t)) return true;
          return false;
        }
        copy(t) {
          this.coordinateSystem = t.coordinateSystem;
          let e = this._frustums, n = t._frustums;
          for (let i = 0; i < t._count; i++) e[i] === void 0 && (e[i] = new ei()), e[i].copy(n[i]);
          return this._count = t._count, this;
        }
        clone() {
          return new s6().copy(this);
        }
      };
      yh = class {
        constructor() {
          this.index = 0, this.pool = [], this.list = [];
        }
        push(t, e, n, i) {
          let r = this.pool, a = this.list;
          this.index >= r.length && r.push({ start: -1, count: -1, z: -1, index: -1 });
          let o = r[this.index];
          a.push(o), this.index++, o.start = t, o.count = e, o.z = n, o.index = i;
        }
        reset() {
          this.list.length = 0, this.index = 0;
        }
      };
      tn = new Wt();
      d_ = new bt(1, 1, 1);
      f_ = new ei();
      p_ = new Tr();
      ka = new Be();
      Nn = new Le();
      Jc = new C();
      af = new C();
      of = new C();
      m_ = new C();
      $c = new yh();
      Xe = new Ie();
      Ro = new C();
      Co = new C();
      lf = new Wt();
      or = new _i();
      Ga = new Le();
      Kc = new C();
      cf = new C();
      hf = new C();
      uf = new C();
      df = new Wt();
      Mh = new _i();
      Wa = new Le();
      Xa = new C();
      Wi = class extends Ee {
        constructor(t = [], e = In, n, i, r, a, o, l, c, h) {
          super(t, e, n, i, r, a, o, l, c, h), this.isCubeTexture = true, this.flipY = false;
        }
        get images() {
          return this.image;
        }
        set images(t) {
          this.image = t;
        }
      };
      Eh = class extends Ee {
        constructor(t, e, n, i, r, a, o, l, c) {
          super(t, e, n, i, r, a, o, l, c), this.isCanvasTexture = true, this.needsUpdate = true;
        }
      };
      ni = class extends Ee {
        constructor(t, e, n = gn, i, r, a, o = _e, l = _e, c, h = Bn, d = 1) {
          if (h !== Bn && h !== Hn) throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");
          let u = { width: t, height: e, depth: d };
          super(u, i, r, a, o, l, h, n, c), this.isDepthTexture = true, this.flipY = false, this.generateMipmaps = false, this.compareFunction = null;
        }
        copy(t) {
          return super.copy(t), this.source = new pn(Object.assign({}, t.image)), this.compareFunction = t.compareFunction, this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.compareFunction = this.compareFunction, e;
        }
      };
      Er = class extends ni {
        constructor(t, e = gn, n = In, i, r, a = _e, o = _e, l, c = Bn) {
          let h = { width: t, height: t, depth: 1 }, d = [h, h, h, h, h, h];
          super(t, t, e, n, i, r, a, o, l, c), this.image = d, this.isCubeDepthTexture = true, this.isCubeTexture = true;
        }
        get images() {
          return this.image;
        }
        set images(t) {
          this.image = t;
        }
      };
      wr = class extends Ee {
        constructor(t = null) {
          super(), this.sourceTexture = t, this.isExternalTexture = true;
        }
        copy(t) {
          return super.copy(t), this.sourceTexture = t.sourceTexture, this;
        }
      };
      Xi = class s7 extends Zt {
        constructor(t = 1, e = 1, n = 1, i = 1, r = 1, a = 1) {
          super(), this.type = "BoxGeometry", this.parameters = { width: t, height: e, depth: n, widthSegments: i, heightSegments: r, depthSegments: a };
          let o = this;
          i = Math.floor(i), r = Math.floor(r), a = Math.floor(a);
          let l = [], c = [], h = [], d = [], u = 0, f = 0;
          p("z", "y", "x", -1, -1, n, e, t, a, r, 0), p("z", "y", "x", 1, -1, n, e, -t, a, r, 1), p("x", "z", "y", 1, 1, t, n, e, i, a, 2), p("x", "z", "y", 1, -1, t, n, -e, i, a, 3), p("x", "y", "z", 1, -1, t, e, n, i, r, 4), p("x", "y", "z", -1, -1, t, e, -n, i, r, 5), this.setIndex(l), this.setAttribute("position", new At(c, 3)), this.setAttribute("normal", new At(h, 3)), this.setAttribute("uv", new At(d, 2));
          function p(x, m, g, v, M, y, E, A, _, b, I) {
            let w = y / _, L = E / b, F = y / 2, U = E / 2, O = A / 2, G = _ + 1, q = b + 1, V = 0, Q = 0, W = new C();
            for (let j = 0; j < q; j++) {
              let ht = j * L - U;
              for (let Tt = 0; Tt < G; Tt++) {
                let qt = Tt * w - F;
                W[x] = qt * v, W[m] = ht * M, W[g] = O, c.push(W.x, W.y, W.z), W[x] = 0, W[m] = 0, W[g] = A > 0 ? 1 : -1, h.push(W.x, W.y, W.z), d.push(Tt / _), d.push(1 - j / b), V += 1;
              }
            }
            for (let j = 0; j < b; j++) for (let ht = 0; ht < _; ht++) {
              let Tt = u + ht + G * j, qt = u + ht + G * (j + 1), Y = u + (ht + 1) + G * (j + 1), _t = u + (ht + 1) + G * j;
              l.push(Tt, qt, _t), l.push(qt, Y, _t), Q += 6;
            }
            o.addGroup(f, Q, I), f += Q, u += V;
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s7(t.width, t.height, t.depth, t.widthSegments, t.heightSegments, t.depthSegments);
        }
      };
      Do = class s8 extends Zt {
        constructor(t = 1, e = 1, n = 4, i = 8, r = 1) {
          super(), this.type = "CapsuleGeometry", this.parameters = { radius: t, height: e, capSegments: n, radialSegments: i, heightSegments: r }, e = Math.max(0, e), n = Math.max(1, Math.floor(n)), i = Math.max(3, Math.floor(i)), r = Math.max(1, Math.floor(r));
          let a = [], o = [], l = [], c = [], h = e / 2, d = Math.PI / 2 * t, u = e, f = 2 * d + u, p = n * 2 + r, x = i + 1, m = new C(), g = new C();
          for (let v = 0; v <= p; v++) {
            let M = 0, y = 0, E = 0, A = 0;
            if (v <= n) {
              let I = v / n, w = I * Math.PI / 2;
              y = -h - t * Math.cos(w), E = t * Math.sin(w), A = -t * Math.cos(w), M = I * d;
            } else if (v <= n + r) {
              let I = (v - n) / r;
              y = -h + I * e, E = t, A = 0, M = d + I * u;
            } else {
              let I = (v - n - r) / n, w = I * Math.PI / 2;
              y = h + t * Math.sin(w), E = t * Math.cos(w), A = t * Math.sin(w), M = d + u + I * d;
            }
            let _ = Math.max(0, Math.min(1, M / f)), b = 0;
            v === 0 ? b = -0.5 / i : v === p && (b = 0.5 / i);
            for (let I = 0; I <= i; I++) {
              let w = I / i, L = w * Math.PI * 2, F = Math.sin(L), U = Math.cos(L);
              g.x = -E * U, g.y = y, g.z = E * F, o.push(g.x, g.y, g.z), m.set(-E * U, A, E * F), m.normalize(), l.push(m.x, m.y, m.z), c.push(w + b, _);
            }
            if (v > 0) {
              let I = (v - 1) * x;
              for (let w = 0; w < i; w++) {
                let L = I + w, F = I + w + 1, U = v * x + w, O = v * x + w + 1;
                a.push(L, F, U), a.push(F, O, U);
              }
            }
          }
          this.setIndex(a), this.setAttribute("position", new At(o, 3)), this.setAttribute("normal", new At(l, 3)), this.setAttribute("uv", new At(c, 2));
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s8(t.radius, t.height, t.capSegments, t.radialSegments, t.heightSegments);
        }
      };
      No = class s9 extends Zt {
        constructor(t = 1, e = 32, n = 0, i = Math.PI * 2) {
          super(), this.type = "CircleGeometry", this.parameters = { radius: t, segments: e, thetaStart: n, thetaLength: i }, e = Math.max(3, e);
          let r = [], a = [], o = [], l = [], c = new C(), h = new tt();
          a.push(0, 0, 0), o.push(0, 0, 1), l.push(0.5, 0.5);
          for (let d = 0, u = 3; d <= e; d++, u += 3) {
            let f = n + d / e * i;
            c.x = t * Math.cos(f), c.y = t * Math.sin(f), a.push(c.x, c.y, c.z), o.push(0, 0, 1), h.x = (a[u] / t + 1) / 2, h.y = (a[u + 1] / t + 1) / 2, l.push(h.x, h.y);
          }
          for (let d = 1; d <= e; d++) r.push(d, d + 1, 0);
          this.setIndex(r), this.setAttribute("position", new At(a, 3)), this.setAttribute("normal", new At(o, 3)), this.setAttribute("uv", new At(l, 2));
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s9(t.radius, t.segments, t.thetaStart, t.thetaLength);
        }
      };
      Rr = class s10 extends Zt {
        constructor(t = 1, e = 1, n = 1, i = 32, r = 1, a = false, o = 0, l = Math.PI * 2) {
          super(), this.type = "CylinderGeometry", this.parameters = { radiusTop: t, radiusBottom: e, height: n, radialSegments: i, heightSegments: r, openEnded: a, thetaStart: o, thetaLength: l };
          let c = this;
          i = Math.floor(i), r = Math.floor(r);
          let h = [], d = [], u = [], f = [], p = 0, x = [], m = n / 2, g = 0;
          v(), a === false && (t > 0 && M(true), e > 0 && M(false)), this.setIndex(h), this.setAttribute("position", new At(d, 3)), this.setAttribute("normal", new At(u, 3)), this.setAttribute("uv", new At(f, 2));
          function v() {
            let y = new C(), E = new C(), A = 0, _ = (e - t) / n;
            for (let b = 0; b <= r; b++) {
              let I = [], w = b / r, L = w * (e - t) + t;
              for (let F = 0; F <= i; F++) {
                let U = F / i, O = U * l + o, G = Math.sin(O), q = Math.cos(O);
                E.x = L * G, E.y = -w * n + m, E.z = L * q, d.push(E.x, E.y, E.z), y.set(G, _, q).normalize(), u.push(y.x, y.y, y.z), f.push(U, 1 - w), I.push(p++);
              }
              x.push(I);
            }
            for (let b = 0; b < i; b++) for (let I = 0; I < r; I++) {
              let w = x[I][b], L = x[I + 1][b], F = x[I + 1][b + 1], U = x[I][b + 1];
              (t > 0 || I !== 0) && (h.push(w, L, U), A += 3), (e > 0 || I !== r - 1) && (h.push(L, F, U), A += 3);
            }
            c.addGroup(g, A, 0), g += A;
          }
          function M(y) {
            let E = p, A = new tt(), _ = new C(), b = 0, I = y === true ? t : e, w = y === true ? 1 : -1;
            for (let F = 1; F <= i; F++) d.push(0, m * w, 0), u.push(0, w, 0), f.push(0.5, 0.5), p++;
            let L = p;
            for (let F = 0; F <= i; F++) {
              let O = F / i * l + o, G = Math.cos(O), q = Math.sin(O);
              _.x = I * q, _.y = m * w, _.z = I * G, d.push(_.x, _.y, _.z), u.push(0, w, 0), A.x = G * 0.5 + 0.5, A.y = q * 0.5 * w + 0.5, f.push(A.x, A.y), p++;
            }
            for (let F = 0; F < i; F++) {
              let U = E + F, O = L + F;
              y === true ? h.push(O, O + 1, U) : h.push(O + 1, O, U), b += 3;
            }
            c.addGroup(g, b, y === true ? 1 : 2), g += b;
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s10(t.radiusTop, t.radiusBottom, t.height, t.radialSegments, t.heightSegments, t.openEnded, t.thetaStart, t.thetaLength);
        }
      };
      Cr = class s11 extends Rr {
        constructor(t = 1, e = 1, n = 32, i = 1, r = false, a = 0, o = Math.PI * 2) {
          super(0, t, e, n, i, r, a, o), this.type = "ConeGeometry", this.parameters = { radius: t, height: e, radialSegments: n, heightSegments: i, openEnded: r, thetaStart: a, thetaLength: o };
        }
        static fromJSON(t) {
          return new s11(t.radius, t.height, t.radialSegments, t.heightSegments, t.openEnded, t.thetaStart, t.thetaLength);
        }
      };
      vi = class s12 extends Zt {
        constructor(t = [], e = [], n = 1, i = 0) {
          super(), this.type = "PolyhedronGeometry", this.parameters = { vertices: t, indices: e, radius: n, detail: i };
          let r = [], a = [];
          o(i), c(n), h(), this.setAttribute("position", new At(r, 3)), this.setAttribute("normal", new At(r.slice(), 3)), this.setAttribute("uv", new At(a, 2)), i === 0 ? this.computeVertexNormals() : this.normalizeNormals();
          function o(v) {
            let M = new C(), y = new C(), E = new C();
            for (let A = 0; A < e.length; A += 3) f(e[A + 0], M), f(e[A + 1], y), f(e[A + 2], E), l(M, y, E, v);
          }
          function l(v, M, y, E) {
            let A = E + 1, _ = [];
            for (let b = 0; b <= A; b++) {
              _[b] = [];
              let I = v.clone().lerp(y, b / A), w = M.clone().lerp(y, b / A), L = A - b;
              for (let F = 0; F <= L; F++) F === 0 && b === A ? _[b][F] = I : _[b][F] = I.clone().lerp(w, F / L);
            }
            for (let b = 0; b < A; b++) for (let I = 0; I < 2 * (A - b) - 1; I++) {
              let w = Math.floor(I / 2);
              I % 2 === 0 ? (u(_[b][w + 1]), u(_[b + 1][w]), u(_[b][w])) : (u(_[b][w + 1]), u(_[b + 1][w + 1]), u(_[b + 1][w]));
            }
          }
          function c(v) {
            let M = new C();
            for (let y = 0; y < r.length; y += 3) M.x = r[y + 0], M.y = r[y + 1], M.z = r[y + 2], M.normalize().multiplyScalar(v), r[y + 0] = M.x, r[y + 1] = M.y, r[y + 2] = M.z;
          }
          function h() {
            let v = new C();
            for (let M = 0; M < r.length; M += 3) {
              v.x = r[M + 0], v.y = r[M + 1], v.z = r[M + 2];
              let y = m(v) / 2 / Math.PI + 0.5, E = g(v) / Math.PI + 0.5;
              a.push(y, 1 - E);
            }
            p(), d();
          }
          function d() {
            for (let v = 0; v < a.length; v += 6) {
              let M = a[v + 0], y = a[v + 2], E = a[v + 4], A = Math.max(M, y, E), _ = Math.min(M, y, E);
              A > 0.9 && _ < 0.1 && (M < 0.2 && (a[v + 0] += 1), y < 0.2 && (a[v + 2] += 1), E < 0.2 && (a[v + 4] += 1));
            }
          }
          function u(v) {
            r.push(v.x, v.y, v.z);
          }
          function f(v, M) {
            let y = v * 3;
            M.x = t[y + 0], M.y = t[y + 1], M.z = t[y + 2];
          }
          function p() {
            let v = new C(), M = new C(), y = new C(), E = new C(), A = new tt(), _ = new tt(), b = new tt();
            for (let I = 0, w = 0; I < r.length; I += 9, w += 6) {
              v.set(r[I + 0], r[I + 1], r[I + 2]), M.set(r[I + 3], r[I + 4], r[I + 5]), y.set(r[I + 6], r[I + 7], r[I + 8]), A.set(a[w + 0], a[w + 1]), _.set(a[w + 2], a[w + 3]), b.set(a[w + 4], a[w + 5]), E.copy(v).add(M).add(y).divideScalar(3);
              let L = m(E);
              x(A, w + 0, v, L), x(_, w + 2, M, L), x(b, w + 4, y, L);
            }
          }
          function x(v, M, y, E) {
            E < 0 && v.x === 1 && (a[M] = v.x - 1), y.x === 0 && y.z === 0 && (a[M] = E / 2 / Math.PI + 0.5);
          }
          function m(v) {
            return Math.atan2(v.z, -v.x);
          }
          function g(v) {
            return Math.atan2(-v.y, Math.sqrt(v.x * v.x + v.z * v.z));
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s12(t.vertices, t.indices, t.radius, t.detail);
        }
      };
      Uo = class s13 extends vi {
        constructor(t = 1, e = 0) {
          let n = (1 + Math.sqrt(5)) / 2, i = 1 / n, r = [-1, -1, -1, -1, -1, 1, -1, 1, -1, -1, 1, 1, 1, -1, -1, 1, -1, 1, 1, 1, -1, 1, 1, 1, 0, -i, -n, 0, -i, n, 0, i, -n, 0, i, n, -i, -n, 0, -i, n, 0, i, -n, 0, i, n, 0, -n, 0, -i, n, 0, -i, -n, 0, i, n, 0, i], a = [3, 11, 7, 3, 7, 15, 3, 15, 13, 7, 19, 17, 7, 17, 6, 7, 6, 15, 17, 4, 8, 17, 8, 10, 17, 10, 6, 8, 0, 16, 8, 16, 2, 8, 2, 10, 0, 12, 1, 0, 1, 18, 0, 18, 16, 6, 10, 2, 6, 2, 13, 6, 13, 15, 2, 16, 18, 2, 18, 3, 2, 3, 13, 18, 1, 9, 18, 9, 11, 18, 11, 3, 4, 14, 12, 4, 12, 0, 4, 0, 8, 11, 9, 5, 11, 5, 19, 11, 19, 7, 19, 5, 14, 19, 14, 4, 19, 4, 17, 1, 12, 14, 1, 14, 5, 1, 5, 9];
          super(r, a, t, e), this.type = "DodecahedronGeometry", this.parameters = { radius: t, detail: e };
        }
        static fromJSON(t) {
          return new s13(t.radius, t.detail);
        }
      };
      qa = new C();
      Ya = new C();
      Qc = new C();
      Za = new Gi();
      Fo = class extends Zt {
        constructor(t = null, e = 1) {
          if (super(), this.type = "EdgesGeometry", this.parameters = { geometry: t, thresholdAngle: e }, t !== null) {
            let i = Math.pow(10, 4), r = Math.cos(zi * e), a = t.getIndex(), o = t.getAttribute("position"), l = a ? a.count : o.count, c = [0, 0, 0], h = ["a", "b", "c"], d = new Array(3), u = /* @__PURE__ */ new Map(), f = [];
            for (let p = 0; p < l; p += 3) {
              a ? (c[0] = a.getX(p), c[1] = a.getX(p + 1), c[2] = a.getX(p + 2)) : (c[0] = p, c[1] = p + 1, c[2] = p + 2);
              let { a: x, b: m, c: g } = Za;
              if (x.fromBufferAttribute(o, c[0]), m.fromBufferAttribute(o, c[1]), g.fromBufferAttribute(o, c[2]), Za.getNormal(Qc), d[0] = `${Math.round(x.x * i)},${Math.round(x.y * i)},${Math.round(x.z * i)}`, d[1] = `${Math.round(m.x * i)},${Math.round(m.y * i)},${Math.round(m.z * i)}`, d[2] = `${Math.round(g.x * i)},${Math.round(g.y * i)},${Math.round(g.z * i)}`, !(d[0] === d[1] || d[1] === d[2] || d[2] === d[0])) for (let v = 0; v < 3; v++) {
                let M = (v + 1) % 3, y = d[v], E = d[M], A = Za[h[v]], _ = Za[h[M]], b = `${y}_${E}`, I = `${E}_${y}`, w = u.get(I);
                w ? (Qc.dot(w.normal) <= r && (f.push(A.x, A.y, A.z), f.push(_.x, _.y, _.z)), u.set(I, null)) : u.has(b) || u.set(b, { index0: c[v], index1: c[M], normal: Qc.clone() });
              }
            }
            for (let p of u.values()) if (p) {
              let { index0: x, index1: m } = p;
              qa.fromBufferAttribute(o, x), Ya.fromBufferAttribute(o, m), f.push(qa.x, qa.y, qa.z), f.push(Ya.x, Ya.y, Ya.z);
            }
            this.setAttribute("position", new At(f, 3));
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
      };
      dn = class {
        constructor() {
          this.type = "Curve", this.arcLengthDivisions = 200, this.needsUpdate = false, this.cacheArcLengths = null;
        }
        getPoint() {
          gt("Curve: .getPoint() not implemented.");
        }
        getPointAt(t, e) {
          let n = this.getUtoTmapping(t);
          return this.getPoint(n, e);
        }
        getPoints(t = 5) {
          let e = [];
          for (let n = 0; n <= t; n++) e.push(this.getPoint(n / t));
          return e;
        }
        getSpacedPoints(t = 5) {
          let e = [];
          for (let n = 0; n <= t; n++) e.push(this.getPointAt(n / t));
          return e;
        }
        getLength() {
          let t = this.getLengths();
          return t[t.length - 1];
        }
        getLengths(t = this.arcLengthDivisions) {
          if (this.cacheArcLengths && this.cacheArcLengths.length === t + 1 && !this.needsUpdate) return this.cacheArcLengths;
          this.needsUpdate = false;
          let e = [], n, i = this.getPoint(0), r = 0;
          e.push(0);
          for (let a = 1; a <= t; a++) n = this.getPoint(a / t), r += n.distanceTo(i), e.push(r), i = n;
          return this.cacheArcLengths = e, e;
        }
        updateArcLengths() {
          this.needsUpdate = true, this.getLengths();
        }
        getUtoTmapping(t, e = null) {
          let n = this.getLengths(), i = 0, r = n.length, a;
          e ? a = e : a = t * n[r - 1];
          let o = 0, l = r - 1, c;
          for (; o <= l; ) if (i = Math.floor(o + (l - o) / 2), c = n[i] - a, c < 0) o = i + 1;
          else if (c > 0) l = i - 1;
          else {
            l = i;
            break;
          }
          if (i = l, n[i] === a) return i / (r - 1);
          let h = n[i], u = n[i + 1] - h, f = (a - h) / u;
          return (i + f) / (r - 1);
        }
        getTangent(t, e) {
          let i = t - 1e-4, r = t + 1e-4;
          i < 0 && (i = 0), r > 1 && (r = 1);
          let a = this.getPoint(i), o = this.getPoint(r), l = e || (a.isVector2 ? new tt() : new C());
          return l.copy(o).sub(a).normalize(), l;
        }
        getTangentAt(t, e) {
          let n = this.getUtoTmapping(t);
          return this.getTangent(n, e);
        }
        computeFrenetFrames(t, e = false) {
          let n = new C(), i = [], r = [], a = [], o = new C(), l = new Wt();
          for (let f = 0; f <= t; f++) {
            let p = f / t;
            i[f] = this.getTangentAt(p, new C());
          }
          r[0] = new C(), a[0] = new C();
          let c = Number.MAX_VALUE, h = Math.abs(i[0].x), d = Math.abs(i[0].y), u = Math.abs(i[0].z);
          h <= c && (c = h, n.set(1, 0, 0)), d <= c && (c = d, n.set(0, 1, 0)), u <= c && n.set(0, 0, 1), o.crossVectors(i[0], n).normalize(), r[0].crossVectors(i[0], o), a[0].crossVectors(i[0], r[0]);
          for (let f = 1; f <= t; f++) {
            if (r[f] = r[f - 1].clone(), a[f] = a[f - 1].clone(), o.crossVectors(i[f - 1], i[f]), o.length() > Number.EPSILON) {
              o.normalize();
              let p = Math.acos(kt(i[f - 1].dot(i[f]), -1, 1));
              r[f].applyMatrix4(l.makeRotationAxis(o, p));
            }
            a[f].crossVectors(i[f], r[f]);
          }
          if (e === true) {
            let f = Math.acos(kt(r[0].dot(r[t]), -1, 1));
            f /= t, i[0].dot(o.crossVectors(r[0], r[t])) > 0 && (f = -f);
            for (let p = 1; p <= t; p++) r[p].applyMatrix4(l.makeRotationAxis(i[p], f * p)), a[p].crossVectors(i[p], r[p]);
          }
          return { tangents: i, normals: r, binormals: a };
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          return this.arcLengthDivisions = t.arcLengthDivisions, this.cacheArcLengths = null, this;
        }
        toJSON() {
          let t = { metadata: { version: 4.7, type: "Curve", generator: "Curve.toJSON" } };
          return t.arcLengthDivisions = this.arcLengthDivisions, t.type = this.type, t;
        }
        fromJSON(t) {
          return this.arcLengthDivisions = t.arcLengthDivisions, this.cacheArcLengths = null, this;
        }
      };
      Ls = class extends dn {
        constructor(t = 0, e = 0, n = 1, i = 1, r = 0, a = Math.PI * 2, o = false, l = 0) {
          super(), this.isEllipseCurve = true, this.type = "EllipseCurve", this.aX = t, this.aY = e, this.xRadius = n, this.yRadius = i, this.aStartAngle = r, this.aEndAngle = a, this.aClockwise = o, this.aRotation = l;
        }
        getPoint(t, e = new tt()) {
          let n = e, i = Math.PI * 2, r = this.aEndAngle - this.aStartAngle, a = Math.abs(r) < Number.EPSILON;
          for (; r < 0; ) r += i;
          for (; r > i; ) r -= i;
          r < Number.EPSILON && (a ? r = 0 : r = i), this.aClockwise === true && !a && (r === i ? r = -i : r = r - i);
          let o = this.aStartAngle + t * r, l = this.aX + this.xRadius * Math.cos(o), c = this.aY + this.yRadius * Math.sin(o);
          if (this.aRotation !== 0) {
            let h = Math.cos(this.aRotation), d = Math.sin(this.aRotation), u = l - this.aX, f = c - this.aY;
            l = u * h - f * d + this.aX, c = u * d + f * h + this.aY;
          }
          return n.set(l, c);
        }
        copy(t) {
          return super.copy(t), this.aX = t.aX, this.aY = t.aY, this.xRadius = t.xRadius, this.yRadius = t.yRadius, this.aStartAngle = t.aStartAngle, this.aEndAngle = t.aEndAngle, this.aClockwise = t.aClockwise, this.aRotation = t.aRotation, this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.aX = this.aX, t.aY = this.aY, t.xRadius = this.xRadius, t.yRadius = this.yRadius, t.aStartAngle = this.aStartAngle, t.aEndAngle = this.aEndAngle, t.aClockwise = this.aClockwise, t.aRotation = this.aRotation, t;
        }
        fromJSON(t) {
          return super.fromJSON(t), this.aX = t.aX, this.aY = t.aY, this.xRadius = t.xRadius, this.yRadius = t.yRadius, this.aStartAngle = t.aStartAngle, this.aEndAngle = t.aEndAngle, this.aClockwise = t.aClockwise, this.aRotation = t.aRotation, this;
        }
      };
      Oo = class extends Ls {
        constructor(t, e, n, i, r, a) {
          super(t, e, n, n, i, r, a), this.isArcCurve = true, this.type = "ArcCurve";
        }
      };
      pf = new C();
      mf = new C();
      jc = new td();
      th = new td();
      eh = new td();
      Bo = class extends dn {
        constructor(t = [], e = false, n = "centripetal", i = 0.5) {
          super(), this.isCatmullRomCurve3 = true, this.type = "CatmullRomCurve3", this.points = t, this.closed = e, this.curveType = n, this.tension = i;
        }
        getPoint(t, e = new C()) {
          let n = e, i = this.points, r = i.length, a = (r - (this.closed ? 0 : 1)) * t, o = Math.floor(a), l = a - o;
          this.closed ? o += o > 0 ? 0 : (Math.floor(Math.abs(o) / r) + 1) * r : l === 0 && o === r - 1 && (o = r - 2, l = 1);
          let c, h;
          this.closed || o > 0 ? c = i[(o - 1) % r] : (mf.subVectors(i[0], i[1]).add(i[0]), c = mf);
          let d = i[o % r], u = i[(o + 1) % r];
          if (this.closed || o + 2 < r ? h = i[(o + 2) % r] : (pf.subVectors(i[r - 1], i[r - 2]).add(i[r - 1]), h = pf), this.curveType === "centripetal" || this.curveType === "chordal") {
            let f = this.curveType === "chordal" ? 0.5 : 0.25, p = Math.pow(c.distanceToSquared(d), f), x = Math.pow(d.distanceToSquared(u), f), m = Math.pow(u.distanceToSquared(h), f);
            x < 1e-4 && (x = 1), p < 1e-4 && (p = x), m < 1e-4 && (m = x), jc.initNonuniformCatmullRom(c.x, d.x, u.x, h.x, p, x, m), th.initNonuniformCatmullRom(c.y, d.y, u.y, h.y, p, x, m), eh.initNonuniformCatmullRom(c.z, d.z, u.z, h.z, p, x, m);
          } else this.curveType === "catmullrom" && (jc.initCatmullRom(c.x, d.x, u.x, h.x, this.tension), th.initCatmullRom(c.y, d.y, u.y, h.y, this.tension), eh.initCatmullRom(c.z, d.z, u.z, h.z, this.tension));
          return n.set(jc.calc(l), th.calc(l), eh.calc(l)), n;
        }
        copy(t) {
          super.copy(t), this.points = [];
          for (let e = 0, n = t.points.length; e < n; e++) {
            let i = t.points[e];
            this.points.push(i.clone());
          }
          return this.closed = t.closed, this.curveType = t.curveType, this.tension = t.tension, this;
        }
        toJSON() {
          let t = super.toJSON();
          t.points = [];
          for (let e = 0, n = this.points.length; e < n; e++) {
            let i = this.points[e];
            t.points.push(i.toArray());
          }
          return t.closed = this.closed, t.curveType = this.curveType, t.tension = this.tension, t;
        }
        fromJSON(t) {
          super.fromJSON(t), this.points = [];
          for (let e = 0, n = t.points.length; e < n; e++) {
            let i = t.points[e];
            this.points.push(new C().fromArray(i));
          }
          return this.closed = t.closed, this.curveType = t.curveType, this.tension = t.tension, this;
        }
      };
      Ir = class extends dn {
        constructor(t = new tt(), e = new tt(), n = new tt(), i = new tt()) {
          super(), this.isCubicBezierCurve = true, this.type = "CubicBezierCurve", this.v0 = t, this.v1 = e, this.v2 = n, this.v3 = i;
        }
        getPoint(t, e = new tt()) {
          let n = e, i = this.v0, r = this.v1, a = this.v2, o = this.v3;
          return n.set(ur(t, i.x, r.x, a.x, o.x), ur(t, i.y, r.y, a.y, o.y)), n;
        }
        copy(t) {
          return super.copy(t), this.v0.copy(t.v0), this.v1.copy(t.v1), this.v2.copy(t.v2), this.v3.copy(t.v3), this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.v0 = this.v0.toArray(), t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t.v3 = this.v3.toArray(), t;
        }
        fromJSON(t) {
          return super.fromJSON(t), this.v0.fromArray(t.v0), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this.v3.fromArray(t.v3), this;
        }
      };
      zo = class extends dn {
        constructor(t = new C(), e = new C(), n = new C(), i = new C()) {
          super(), this.isCubicBezierCurve3 = true, this.type = "CubicBezierCurve3", this.v0 = t, this.v1 = e, this.v2 = n, this.v3 = i;
        }
        getPoint(t, e = new C()) {
          let n = e, i = this.v0, r = this.v1, a = this.v2, o = this.v3;
          return n.set(ur(t, i.x, r.x, a.x, o.x), ur(t, i.y, r.y, a.y, o.y), ur(t, i.z, r.z, a.z, o.z)), n;
        }
        copy(t) {
          return super.copy(t), this.v0.copy(t.v0), this.v1.copy(t.v1), this.v2.copy(t.v2), this.v3.copy(t.v3), this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.v0 = this.v0.toArray(), t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t.v3 = this.v3.toArray(), t;
        }
        fromJSON(t) {
          return super.fromJSON(t), this.v0.fromArray(t.v0), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this.v3.fromArray(t.v3), this;
        }
      };
      Pr = class extends dn {
        constructor(t = new tt(), e = new tt()) {
          super(), this.isLineCurve = true, this.type = "LineCurve", this.v1 = t, this.v2 = e;
        }
        getPoint(t, e = new tt()) {
          let n = e;
          return t === 1 ? n.copy(this.v2) : (n.copy(this.v2).sub(this.v1), n.multiplyScalar(t).add(this.v1)), n;
        }
        getPointAt(t, e) {
          return this.getPoint(t, e);
        }
        getTangent(t, e = new tt()) {
          return e.subVectors(this.v2, this.v1).normalize();
        }
        getTangentAt(t, e) {
          return this.getTangent(t, e);
        }
        copy(t) {
          return super.copy(t), this.v1.copy(t.v1), this.v2.copy(t.v2), this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t;
        }
        fromJSON(t) {
          return super.fromJSON(t), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this;
        }
      };
      ko = class extends dn {
        constructor(t = new C(), e = new C()) {
          super(), this.isLineCurve3 = true, this.type = "LineCurve3", this.v1 = t, this.v2 = e;
        }
        getPoint(t, e = new C()) {
          let n = e;
          return t === 1 ? n.copy(this.v2) : (n.copy(this.v2).sub(this.v1), n.multiplyScalar(t).add(this.v1)), n;
        }
        getPointAt(t, e) {
          return this.getPoint(t, e);
        }
        getTangent(t, e = new C()) {
          return e.subVectors(this.v2, this.v1).normalize();
        }
        getTangentAt(t, e) {
          return this.getTangent(t, e);
        }
        copy(t) {
          return super.copy(t), this.v1.copy(t.v1), this.v2.copy(t.v2), this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t;
        }
        fromJSON(t) {
          return super.fromJSON(t), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this;
        }
      };
      Lr = class extends dn {
        constructor(t = new tt(), e = new tt(), n = new tt()) {
          super(), this.isQuadraticBezierCurve = true, this.type = "QuadraticBezierCurve", this.v0 = t, this.v1 = e, this.v2 = n;
        }
        getPoint(t, e = new tt()) {
          let n = e, i = this.v0, r = this.v1, a = this.v2;
          return n.set(hr(t, i.x, r.x, a.x), hr(t, i.y, r.y, a.y)), n;
        }
        copy(t) {
          return super.copy(t), this.v0.copy(t.v0), this.v1.copy(t.v1), this.v2.copy(t.v2), this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.v0 = this.v0.toArray(), t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t;
        }
        fromJSON(t) {
          return super.fromJSON(t), this.v0.fromArray(t.v0), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this;
        }
      };
      Dr = class extends dn {
        constructor(t = new C(), e = new C(), n = new C()) {
          super(), this.isQuadraticBezierCurve3 = true, this.type = "QuadraticBezierCurve3", this.v0 = t, this.v1 = e, this.v2 = n;
        }
        getPoint(t, e = new C()) {
          let n = e, i = this.v0, r = this.v1, a = this.v2;
          return n.set(hr(t, i.x, r.x, a.x), hr(t, i.y, r.y, a.y), hr(t, i.z, r.z, a.z)), n;
        }
        copy(t) {
          return super.copy(t), this.v0.copy(t.v0), this.v1.copy(t.v1), this.v2.copy(t.v2), this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.v0 = this.v0.toArray(), t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t;
        }
        fromJSON(t) {
          return super.fromJSON(t), this.v0.fromArray(t.v0), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this;
        }
      };
      Nr = class extends dn {
        constructor(t = []) {
          super(), this.isSplineCurve = true, this.type = "SplineCurve", this.points = t;
        }
        getPoint(t, e = new tt()) {
          let n = e, i = this.points, r = (i.length - 1) * t, a = Math.floor(r), o = r - a, l = i[a === 0 ? a : a - 1], c = i[a], h = i[a > i.length - 2 ? i.length - 1 : a + 1], d = i[a > i.length - 3 ? i.length - 1 : a + 2];
          return n.set(gf(o, l.x, c.x, h.x, d.x), gf(o, l.y, c.y, h.y, d.y)), n;
        }
        copy(t) {
          super.copy(t), this.points = [];
          for (let e = 0, n = t.points.length; e < n; e++) {
            let i = t.points[e];
            this.points.push(i.clone());
          }
          return this;
        }
        toJSON() {
          let t = super.toJSON();
          t.points = [];
          for (let e = 0, n = this.points.length; e < n; e++) {
            let i = this.points[e];
            t.points.push(i.toArray());
          }
          return t;
        }
        fromJSON(t) {
          super.fromJSON(t), this.points = [];
          for (let e = 0, n = t.points.length; e < n; e++) {
            let i = t.points[e];
            this.points.push(new tt().fromArray(i));
          }
          return this;
        }
      };
      Vo = Object.freeze({ __proto__: null, ArcCurve: Oo, CatmullRomCurve3: Bo, CubicBezierCurve: Ir, CubicBezierCurve3: zo, EllipseCurve: Ls, LineCurve: Pr, LineCurve3: ko, QuadraticBezierCurve: Lr, QuadraticBezierCurve3: Dr, SplineCurve: Nr });
      Go = class extends dn {
        constructor() {
          super(), this.type = "CurvePath", this.curves = [], this.autoClose = false, this.cacheLengths = null;
        }
        add(t) {
          this.curves.push(t);
        }
        closePath() {
          let t = this.curves[0].getPoint(0), e = this.curves[this.curves.length - 1].getPoint(1);
          if (!t.equals(e)) {
            let n = t.isVector2 === true ? "LineCurve" : "LineCurve3";
            this.curves.push(new Vo[n](e, t));
          }
          return this;
        }
        getPoint(t, e) {
          let n = t * this.getLength(), i = this.getCurveLengths(), r = 0;
          for (; r < i.length; ) {
            if (i[r] >= n) {
              let a = i[r] - n, o = this.curves[r], l = o.getLength(), c = l === 0 ? 0 : 1 - a / l;
              return o.getPointAt(c, e);
            }
            r++;
          }
          return null;
        }
        getLength() {
          let t = this.getCurveLengths();
          return t[t.length - 1];
        }
        updateArcLengths() {
          this.needsUpdate = true, this.cacheLengths = null, this.getCurveLengths();
        }
        getCurveLengths() {
          if (this.cacheLengths && this.cacheLengths.length === this.curves.length) return this.cacheLengths;
          let t = [], e = 0;
          for (let n = 0, i = this.curves.length; n < i; n++) e += this.curves[n].getLength(), t.push(e);
          return this.cacheLengths = t, t;
        }
        getSpacedPoints(t = 40) {
          let e = [];
          for (let n = 0; n <= t; n++) e.push(this.getPoint(n / t));
          return this.autoClose && e.push(e[0]), e;
        }
        getPoints(t = 12) {
          let e = [], n;
          for (let i = 0, r = this.curves; i < r.length; i++) {
            let a = r[i], o = a.isEllipseCurve ? t * 2 : a.isLineCurve || a.isLineCurve3 ? 1 : a.isSplineCurve ? t * a.points.length : t, l = a.getPoints(o);
            for (let c = 0; c < l.length; c++) {
              let h = l[c];
              n && n.equals(h) || (e.push(h), n = h);
            }
          }
          return this.autoClose && e.length > 1 && !e[e.length - 1].equals(e[0]) && e.push(e[0]), e;
        }
        copy(t) {
          super.copy(t), this.curves = [];
          for (let e = 0, n = t.curves.length; e < n; e++) {
            let i = t.curves[e];
            this.curves.push(i.clone());
          }
          return this.autoClose = t.autoClose, this.cacheLengths = null, this;
        }
        toJSON() {
          let t = super.toJSON();
          t.autoClose = this.autoClose, t.curves = [];
          for (let e = 0, n = this.curves.length; e < n; e++) {
            let i = this.curves[e];
            t.curves.push(i.toJSON());
          }
          return t;
        }
        fromJSON(t) {
          super.fromJSON(t), this.autoClose = t.autoClose, this.curves = [];
          for (let e = 0, n = t.curves.length; e < n; e++) {
            let i = t.curves[e];
            this.curves.push(new Vo[i.type]().fromJSON(i));
          }
          return this.cacheLengths = null, this;
        }
      };
      qi = class extends Go {
        constructor(t) {
          super(), this.type = "Path", this.currentPoint = new tt(), t && this.setFromPoints(t);
        }
        setFromPoints(t) {
          this.moveTo(t[0].x, t[0].y);
          for (let e = 1, n = t.length; e < n; e++) this.lineTo(t[e].x, t[e].y);
          return this;
        }
        moveTo(t, e) {
          return this.currentPoint.set(t, e), this;
        }
        lineTo(t, e) {
          let n = new Pr(this.currentPoint.clone(), new tt(t, e));
          return this.curves.push(n), this.currentPoint.set(t, e), this;
        }
        quadraticCurveTo(t, e, n, i) {
          let r = new Lr(this.currentPoint.clone(), new tt(t, e), new tt(n, i));
          return this.curves.push(r), this.currentPoint.set(n, i), this;
        }
        bezierCurveTo(t, e, n, i, r, a) {
          let o = new Ir(this.currentPoint.clone(), new tt(t, e), new tt(n, i), new tt(r, a));
          return this.curves.push(o), this.currentPoint.set(r, a), this;
        }
        splineThru(t) {
          let e = [this.currentPoint.clone()].concat(t), n = new Nr(e);
          return this.curves.push(n), this.currentPoint.copy(t[t.length - 1]), this;
        }
        arc(t, e, n, i, r, a) {
          let o = this.currentPoint.x, l = this.currentPoint.y;
          return this.absarc(t + o, e + l, n, i, r, a), this;
        }
        absarc(t, e, n, i, r, a) {
          return this.absellipse(t, e, n, n, i, r, a), this;
        }
        ellipse(t, e, n, i, r, a, o, l) {
          let c = this.currentPoint.x, h = this.currentPoint.y;
          return this.absellipse(t + c, e + h, n, i, r, a, o, l), this;
        }
        absellipse(t, e, n, i, r, a, o, l) {
          let c = new Ls(t, e, n, i, r, a, o, l);
          if (this.curves.length > 0) {
            let d = c.getPoint(0);
            d.equals(this.currentPoint) || this.lineTo(d.x, d.y);
          }
          this.curves.push(c);
          let h = c.getPoint(1);
          return this.currentPoint.copy(h), this;
        }
        copy(t) {
          return super.copy(t), this.currentPoint.copy(t.currentPoint), this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.currentPoint = this.currentPoint.toArray(), t;
        }
        fromJSON(t) {
          return super.fromJSON(t), this.currentPoint.fromArray(t.currentPoint), this;
        }
      };
      Yi = class extends qi {
        constructor(t) {
          super(t), this.uuid = _n(), this.type = "Shape", this.holes = [];
        }
        getPointsHoles(t) {
          let e = [];
          for (let n = 0, i = this.holes.length; n < i; n++) e[n] = this.holes[n].getPoints(t);
          return e;
        }
        extractPoints(t) {
          return { shape: this.getPoints(t), holes: this.getPointsHoles(t) };
        }
        copy(t) {
          super.copy(t), this.holes = [];
          for (let e = 0, n = t.holes.length; e < n; e++) {
            let i = t.holes[e];
            this.holes.push(i.clone());
          }
          return this;
        }
        toJSON() {
          let t = super.toJSON();
          t.uuid = this.uuid, t.holes = [];
          for (let e = 0, n = this.holes.length; e < n; e++) {
            let i = this.holes[e];
            t.holes.push(i.toJSON());
          }
          return t;
        }
        fromJSON(t) {
          super.fromJSON(t), this.uuid = t.uuid, this.holes = [];
          for (let e = 0, n = t.holes.length; e < n; e++) {
            let i = t.holes[e];
            this.holes.push(new qi().fromJSON(i));
          }
          return this;
        }
      };
      Ih = class {
        static triangulate(t, e, n = 2) {
          return T_(t, e, n);
        }
      };
      En = class s14 {
        static area(t) {
          let e = t.length, n = 0;
          for (let i = e - 1, r = 0; r < e; i = r++) n += t[i].x * t[r].y - t[r].x * t[i].y;
          return n * 0.5;
        }
        static isClockWise(t) {
          return s14.area(t) < 0;
        }
        static triangulateShape(t, e) {
          let n = [], i = [], r = [];
          xf(t), vf(n, t);
          let a = t.length;
          e.forEach(xf);
          for (let l = 0; l < e.length; l++) i.push(a), a += e[l].length, vf(n, e[l]);
          let o = Ih.triangulate(n, i);
          for (let l = 0; l < o.length; l += 3) r.push(o.slice(l, l + 3));
          return r;
        }
      };
      Ho = class s15 extends Zt {
        constructor(t = new Yi([new tt(0.5, 0.5), new tt(-0.5, 0.5), new tt(-0.5, -0.5), new tt(0.5, -0.5)]), e = {}) {
          super(), this.type = "ExtrudeGeometry", this.parameters = { shapes: t, options: e }, t = Array.isArray(t) ? t : [t];
          let n = this, i = [], r = [];
          for (let o = 0, l = t.length; o < l; o++) {
            let c = t[o];
            a(c);
          }
          this.setAttribute("position", new At(i, 3)), this.setAttribute("uv", new At(r, 2)), this.computeVertexNormals();
          function a(o) {
            let l = [], c = e.curveSegments !== void 0 ? e.curveSegments : 12, h = e.steps !== void 0 ? e.steps : 1, d = e.depth !== void 0 ? e.depth : 1, u = e.bevelEnabled !== void 0 ? e.bevelEnabled : true, f = e.bevelThickness !== void 0 ? e.bevelThickness : 0.2, p = e.bevelSize !== void 0 ? e.bevelSize : f - 0.1, x = e.bevelOffset !== void 0 ? e.bevelOffset : 0, m = e.bevelSegments !== void 0 ? e.bevelSegments : 3, g = e.extrudePath, v = e.UVGenerator !== void 0 ? e.UVGenerator : V_, M, y = false, E, A, _, b;
            if (g) {
              M = g.getSpacedPoints(h), y = true, u = false;
              let K = g.isCatmullRomCurve3 ? g.closed : false;
              E = g.computeFrenetFrames(h, K), A = new C(), _ = new C(), b = new C();
            }
            u || (m = 0, f = 0, p = 0, x = 0);
            let I = o.extractPoints(c), w = I.shape, L = I.holes;
            !En.isClockWise(w) && (w = w.reverse());
            for (let K = 0, lt = L.length; K < lt; K++) {
              let rt = L[K];
              En.isClockWise(rt) && (L[K] = rt.reverse());
            }
            function U(K) {
              let rt = 10000000000000001e-36, Et = K[0];
              for (let pt = 1; pt <= K.length; pt++) {
                let Yt = pt % K.length, Nt = K[Yt], jt = Nt.x - Et.x, ie = Nt.y - Et.y, oe = jt * jt + ie * ie, N = Math.max(Math.abs(Nt.x), Math.abs(Nt.y), Math.abs(Et.x), Math.abs(Et.y)), we = rt * N * N;
                if (oe <= we) {
                  K.splice(Yt, 1), pt--;
                  continue;
                }
                Et = Nt;
              }
            }
            U(w), L.forEach(U);
            let O = L.length, G = w;
            for (let K = 0; K < O; K++) {
              let lt = L[K];
              w = w.concat(lt);
            }
            function q(K, lt, rt) {
              return lt || Lt("ExtrudeGeometry: vec does not exist"), K.clone().addScaledVector(lt, rt);
            }
            let V = w.length;
            function Q(K, lt, rt) {
              let Et, pt, Yt, Nt = K.x - lt.x, jt = K.y - lt.y, ie = rt.x - K.x, oe = rt.y - K.y, N = Nt * Nt + jt * jt, we = Nt * oe - jt * ie;
              if (Math.abs(we) > Number.EPSILON) {
                let te = Math.sqrt(N), fe = Math.sqrt(ie * ie + oe * oe), at = lt.x - jt / te, Se = lt.y + Nt / te, zt = rt.x - oe / fe, Ht = rt.y + ie / fe, R = ((zt - at) * oe - (Ht - Se) * ie) / (Nt * oe - jt * ie);
                Et = at + Nt * R - K.x, pt = Se + jt * R - K.y;
                let S = Et * Et + pt * pt;
                if (S <= 2) return new tt(Et, pt);
                Yt = Math.sqrt(S / 2);
              } else {
                let te = false;
                Nt > Number.EPSILON ? ie > Number.EPSILON && (te = true) : Nt < -Number.EPSILON ? ie < -Number.EPSILON && (te = true) : Math.sign(jt) === Math.sign(oe) && (te = true), te ? (Et = -jt, pt = Nt, Yt = Math.sqrt(N)) : (Et = Nt, pt = jt, Yt = Math.sqrt(N / 2));
              }
              return new tt(Et / Yt, pt / Yt);
            }
            let W = [];
            for (let K = 0, lt = G.length, rt = lt - 1, Et = K + 1; K < lt; K++, rt++, Et++) rt === lt && (rt = 0), Et === lt && (Et = 0), W[K] = Q(G[K], G[rt], G[Et]);
            let j = [], ht, Tt = W.concat();
            for (let K = 0, lt = O; K < lt; K++) {
              let rt = L[K];
              ht = [];
              for (let Et = 0, pt = rt.length, Yt = pt - 1, Nt = Et + 1; Et < pt; Et++, Yt++, Nt++) Yt === pt && (Yt = 0), Nt === pt && (Nt = 0), ht[Et] = Q(rt[Et], rt[Yt], rt[Nt]);
              j.push(ht), Tt = Tt.concat(ht);
            }
            let qt;
            if (m === 0) qt = En.triangulateShape(G, L);
            else {
              let K = [], lt = [];
              for (let rt = 0; rt < m; rt++) {
                let Et = rt / m, pt = f * Math.cos(Et * Math.PI / 2), Yt = p * Math.sin(Et * Math.PI / 2) + x;
                for (let Nt = 0, jt = G.length; Nt < jt; Nt++) {
                  let ie = q(G[Nt], W[Nt], Yt);
                  Ot(ie.x, ie.y, -pt), Et === 0 && K.push(ie);
                }
                for (let Nt = 0, jt = O; Nt < jt; Nt++) {
                  let ie = L[Nt];
                  ht = j[Nt];
                  let oe = [];
                  for (let N = 0, we = ie.length; N < we; N++) {
                    let te = q(ie[N], ht[N], Yt);
                    Ot(te.x, te.y, -pt), Et === 0 && oe.push(te);
                  }
                  Et === 0 && lt.push(oe);
                }
              }
              qt = En.triangulateShape(K, lt);
            }
            let Y = qt.length, _t = p + x;
            for (let K = 0; K < V; K++) {
              let lt = u ? q(w[K], Tt[K], _t) : w[K];
              y ? (_.copy(E.normals[0]).multiplyScalar(lt.x), A.copy(E.binormals[0]).multiplyScalar(lt.y), b.copy(M[0]).add(_).add(A), Ot(b.x, b.y, b.z)) : Ot(lt.x, lt.y, 0);
            }
            for (let K = 1; K <= h; K++) for (let lt = 0; lt < V; lt++) {
              let rt = u ? q(w[lt], Tt[lt], _t) : w[lt];
              y ? (_.copy(E.normals[K]).multiplyScalar(rt.x), A.copy(E.binormals[K]).multiplyScalar(rt.y), b.copy(M[K]).add(_).add(A), Ot(b.x, b.y, b.z)) : Ot(rt.x, rt.y, d / h * K);
            }
            for (let K = m - 1; K >= 0; K--) {
              let lt = K / m, rt = f * Math.cos(lt * Math.PI / 2), Et = p * Math.sin(lt * Math.PI / 2) + x;
              for (let pt = 0, Yt = G.length; pt < Yt; pt++) {
                let Nt = q(G[pt], W[pt], Et);
                Ot(Nt.x, Nt.y, d + rt);
              }
              for (let pt = 0, Yt = L.length; pt < Yt; pt++) {
                let Nt = L[pt];
                ht = j[pt];
                for (let jt = 0, ie = Nt.length; jt < ie; jt++) {
                  let oe = q(Nt[jt], ht[jt], Et);
                  y ? Ot(oe.x, oe.y + M[h - 1].y, M[h - 1].x + rt) : Ot(oe.x, oe.y, d + rt);
                }
              }
            }
            wt(), Ft();
            function wt() {
              let K = i.length / 3;
              if (u) {
                let lt = 0, rt = V * lt;
                for (let Et = 0; Et < Y; Et++) {
                  let pt = qt[Et];
                  xe(pt[2] + rt, pt[1] + rt, pt[0] + rt);
                }
                lt = h + m * 2, rt = V * lt;
                for (let Et = 0; Et < Y; Et++) {
                  let pt = qt[Et];
                  xe(pt[0] + rt, pt[1] + rt, pt[2] + rt);
                }
              } else {
                for (let lt = 0; lt < Y; lt++) {
                  let rt = qt[lt];
                  xe(rt[2], rt[1], rt[0]);
                }
                for (let lt = 0; lt < Y; lt++) {
                  let rt = qt[lt];
                  xe(rt[0] + V * h, rt[1] + V * h, rt[2] + V * h);
                }
              }
              n.addGroup(K, i.length / 3 - K, 0);
            }
            function Ft() {
              let K = i.length / 3, lt = 0;
              xt(G, lt), lt += G.length;
              for (let rt = 0, Et = L.length; rt < Et; rt++) {
                let pt = L[rt];
                xt(pt, lt), lt += pt.length;
              }
              n.addGroup(K, i.length / 3 - K, 1);
            }
            function xt(K, lt) {
              let rt = K.length;
              for (; --rt >= 0; ) {
                let Et = rt, pt = rt - 1;
                pt < 0 && (pt = K.length - 1);
                for (let Yt = 0, Nt = h + m * 2; Yt < Nt; Yt++) {
                  let jt = V * Yt, ie = V * (Yt + 1), oe = lt + Et + jt, N = lt + pt + jt, we = lt + pt + ie, te = lt + Et + ie;
                  Bt(oe, N, we, te);
                }
              }
            }
            function Ot(K, lt, rt) {
              l.push(K), l.push(lt), l.push(rt);
            }
            function xe(K, lt, rt) {
              Qt(K), Qt(lt), Qt(rt);
              let Et = i.length / 3, pt = v.generateTopUV(n, i, Et - 3, Et - 2, Et - 1);
              re(pt[0]), re(pt[1]), re(pt[2]);
            }
            function Bt(K, lt, rt, Et) {
              Qt(K), Qt(lt), Qt(Et), Qt(lt), Qt(rt), Qt(Et);
              let pt = i.length / 3, Yt = v.generateSideWallUV(n, i, pt - 6, pt - 3, pt - 2, pt - 1);
              re(Yt[0]), re(Yt[1]), re(Yt[3]), re(Yt[1]), re(Yt[2]), re(Yt[3]);
            }
            function Qt(K) {
              i.push(l[K * 3 + 0]), i.push(l[K * 3 + 1]), i.push(l[K * 3 + 2]);
            }
            function re(K) {
              r.push(K.x), r.push(K.y);
            }
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        toJSON() {
          let t = super.toJSON(), e = this.parameters.shapes, n = this.parameters.options;
          return G_(e, n, t);
        }
        static fromJSON(t, e) {
          let n = [];
          for (let r = 0, a = t.shapes.length; r < a; r++) {
            let o = e[t.shapes[r]];
            n.push(o);
          }
          let i = t.options.extrudePath;
          return i !== void 0 && (t.options.extrudePath = new Vo[i.type]().fromJSON(i)), new s15(n, t.options);
        }
      };
      V_ = { generateTopUV: function(s29, t, e, n, i) {
        let r = t[e * 3], a = t[e * 3 + 1], o = t[n * 3], l = t[n * 3 + 1], c = t[i * 3], h = t[i * 3 + 1];
        return [new tt(r, a), new tt(o, l), new tt(c, h)];
      }, generateSideWallUV: function(s29, t, e, n, i, r) {
        let a = t[e * 3], o = t[e * 3 + 1], l = t[e * 3 + 2], c = t[n * 3], h = t[n * 3 + 1], d = t[n * 3 + 2], u = t[i * 3], f = t[i * 3 + 1], p = t[i * 3 + 2], x = t[r * 3], m = t[r * 3 + 1], g = t[r * 3 + 2];
        return Math.abs(o - h) < Math.abs(a - c) ? [new tt(a, 1 - l), new tt(c, 1 - d), new tt(u, 1 - p), new tt(x, 1 - g)] : [new tt(o, 1 - l), new tt(h, 1 - d), new tt(f, 1 - p), new tt(m, 1 - g)];
      } };
      Wo = class s16 extends vi {
        constructor(t = 1, e = 0) {
          let n = (1 + Math.sqrt(5)) / 2, i = [-1, n, 0, 1, n, 0, -1, -n, 0, 1, -n, 0, 0, -1, n, 0, 1, n, 0, -1, -n, 0, 1, -n, n, 0, -1, n, 0, 1, -n, 0, -1, -n, 0, 1], r = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
          super(i, r, t, e), this.type = "IcosahedronGeometry", this.parameters = { radius: t, detail: e };
        }
        static fromJSON(t) {
          return new s16(t.radius, t.detail);
        }
      };
      Xo = class s17 extends Zt {
        constructor(t = [new tt(0, -0.5), new tt(0.5, 0), new tt(0, 0.5)], e = 12, n = 0, i = Math.PI * 2) {
          super(), this.type = "LatheGeometry", this.parameters = { points: t, segments: e, phiStart: n, phiLength: i }, e = Math.floor(e), i = kt(i, 0, Math.PI * 2);
          let r = [], a = [], o = [], l = [], c = [], h = 1 / e, d = new C(), u = new tt(), f = new C(), p = new C(), x = new C(), m = 0, g = 0;
          for (let v = 0; v <= t.length - 1; v++) switch (v) {
            case 0:
              m = t[v + 1].x - t[v].x, g = t[v + 1].y - t[v].y, f.x = g * 1, f.y = -m, f.z = g * 0, x.copy(f), f.normalize(), l.push(f.x, f.y, f.z);
              break;
            case t.length - 1:
              x.normalize(), l.push(x.x, x.y, x.z);
              break;
            default:
              m = t[v + 1].x - t[v].x, g = t[v + 1].y - t[v].y, f.x = g * 1, f.y = -m, f.z = g * 0, p.copy(f), f.x += x.x, f.y += x.y, f.z += x.z, f.normalize(), l.push(f.x, f.y, f.z), x.copy(p);
          }
          for (let v = 0; v <= e; v++) {
            let M = n + v * h * i, y = Math.sin(M), E = Math.cos(M);
            for (let A = 0; A <= t.length - 1; A++) {
              d.x = t[A].x * y, d.y = t[A].y, d.z = t[A].x * E, a.push(d.x, d.y, d.z), u.x = v / e, u.y = A / (t.length - 1), o.push(u.x, u.y);
              let _ = l[3 * A + 0] * y, b = l[3 * A + 1], I = l[3 * A + 0] * E;
              c.push(_, b, I);
            }
          }
          for (let v = 0; v < e; v++) for (let M = 0; M < t.length - 1; M++) {
            let y = M + v * t.length, E = y, A = y + t.length, _ = y + t.length + 1, b = y + 1;
            r.push(E, A, b), r.push(_, b, A);
          }
          this.setIndex(r), this.setAttribute("position", new At(a, 3)), this.setAttribute("uv", new At(o, 2)), this.setAttribute("normal", new At(c, 3));
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s17(t.points, t.segments, t.phiStart, t.phiLength);
        }
      };
      Br = class s18 extends vi {
        constructor(t = 1, e = 0) {
          let n = [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1], i = [0, 2, 4, 0, 4, 3, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 3, 1, 3, 4, 1, 4, 2];
          super(n, i, t, e), this.type = "OctahedronGeometry", this.parameters = { radius: t, detail: e };
        }
        static fromJSON(t) {
          return new s18(t.radius, t.detail);
        }
      };
      Ns = class s19 extends Zt {
        constructor(t = 1, e = 1, n = 1, i = 1) {
          super(), this.type = "PlaneGeometry", this.parameters = { width: t, height: e, widthSegments: n, heightSegments: i };
          let r = t / 2, a = e / 2, o = Math.floor(n), l = Math.floor(i), c = o + 1, h = l + 1, d = t / o, u = e / l, f = [], p = [], x = [], m = [];
          for (let g = 0; g < h; g++) {
            let v = g * u - a;
            for (let M = 0; M < c; M++) {
              let y = M * d - r;
              p.push(y, -v, 0), x.push(0, 0, 1), m.push(M / o), m.push(1 - g / l);
            }
          }
          for (let g = 0; g < l; g++) for (let v = 0; v < o; v++) {
            let M = v + c * g, y = v + c * (g + 1), E = v + 1 + c * (g + 1), A = v + 1 + c * g;
            f.push(M, y, A), f.push(y, E, A);
          }
          this.setIndex(f), this.setAttribute("position", new At(p, 3)), this.setAttribute("normal", new At(x, 3)), this.setAttribute("uv", new At(m, 2));
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s19(t.width, t.height, t.widthSegments, t.heightSegments);
        }
      };
      qo = class s20 extends Zt {
        constructor(t = 0.5, e = 1, n = 32, i = 1, r = 0, a = Math.PI * 2) {
          super(), this.type = "RingGeometry", this.parameters = { innerRadius: t, outerRadius: e, thetaSegments: n, phiSegments: i, thetaStart: r, thetaLength: a }, n = Math.max(3, n), i = Math.max(1, i);
          let o = [], l = [], c = [], h = [], d = t, u = (e - t) / i, f = new C(), p = new tt();
          for (let x = 0; x <= i; x++) {
            for (let m = 0; m <= n; m++) {
              let g = r + m / n * a;
              f.x = d * Math.cos(g), f.y = d * Math.sin(g), l.push(f.x, f.y, f.z), c.push(0, 0, 1), p.x = (f.x / e + 1) / 2, p.y = (f.y / e + 1) / 2, h.push(p.x, p.y);
            }
            d += u;
          }
          for (let x = 0; x < i; x++) {
            let m = x * (n + 1);
            for (let g = 0; g < n; g++) {
              let v = g + m, M = v, y = v + n + 1, E = v + n + 2, A = v + 1;
              o.push(M, y, A), o.push(y, E, A);
            }
          }
          this.setIndex(o), this.setAttribute("position", new At(l, 3)), this.setAttribute("normal", new At(c, 3)), this.setAttribute("uv", new At(h, 2));
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s20(t.innerRadius, t.outerRadius, t.thetaSegments, t.phiSegments, t.thetaStart, t.thetaLength);
        }
      };
      Yo = class s21 extends Zt {
        constructor(t = new Yi([new tt(0, 0.5), new tt(-0.5, -0.5), new tt(0.5, -0.5)]), e = 12) {
          super(), this.type = "ShapeGeometry", this.parameters = { shapes: t, curveSegments: e };
          let n = [], i = [], r = [], a = [], o = 0, l = 0;
          if (Array.isArray(t) === false) c(t);
          else for (let h = 0; h < t.length; h++) c(t[h]), this.addGroup(o, l, h), o += l, l = 0;
          this.setIndex(n), this.setAttribute("position", new At(i, 3)), this.setAttribute("normal", new At(r, 3)), this.setAttribute("uv", new At(a, 2));
          function c(h) {
            let d = i.length / 3, u = h.extractPoints(e), f = u.shape, p = u.holes;
            En.isClockWise(f) === false && (f = f.reverse());
            for (let m = 0, g = p.length; m < g; m++) {
              let v = p[m];
              En.isClockWise(v) === true && (p[m] = v.reverse());
            }
            let x = En.triangulateShape(f, p);
            for (let m = 0, g = p.length; m < g; m++) {
              let v = p[m];
              f = f.concat(v);
            }
            for (let m = 0, g = f.length; m < g; m++) {
              let v = f[m];
              i.push(v.x, v.y, 0), r.push(0, 0, 1), a.push(v.x, v.y);
            }
            for (let m = 0, g = x.length; m < g; m++) {
              let v = x[m], M = v[0] + d, y = v[1] + d, E = v[2] + d;
              n.push(M, y, E), l += 3;
            }
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        toJSON() {
          let t = super.toJSON(), e = this.parameters.shapes;
          return H_(e, t);
        }
        static fromJSON(t, e) {
          let n = [];
          for (let i = 0, r = t.shapes.length; i < r; i++) {
            let a = e[t.shapes[i]];
            n.push(a);
          }
          return new s21(n, t.curveSegments);
        }
      };
      zr = class s22 extends Zt {
        constructor(t = 1, e = 32, n = 16, i = 0, r = Math.PI * 2, a = 0, o = Math.PI) {
          super(), this.type = "SphereGeometry", this.parameters = { radius: t, widthSegments: e, heightSegments: n, phiStart: i, phiLength: r, thetaStart: a, thetaLength: o }, e = Math.max(3, Math.floor(e)), n = Math.max(2, Math.floor(n));
          let l = Math.min(a + o, Math.PI), c = 0, h = [], d = new C(), u = new C(), f = [], p = [], x = [], m = [];
          for (let g = 0; g <= n; g++) {
            let v = [], M = g / n, y = a + M * o, E = t * Math.cos(y), A = Math.sqrt(t * t - E * E), _ = 0;
            g === 0 && a === 0 ? _ = 0.5 / e : g === n && l === Math.PI && (_ = -0.5 / e);
            for (let b = 0; b <= e; b++) {
              let I = b / e, w = i + I * r;
              d.x = -A * Math.cos(w), d.y = E, d.z = A * Math.sin(w), p.push(d.x, d.y, d.z), u.copy(d).normalize(), x.push(u.x, u.y, u.z), m.push(I + _, 1 - M), v.push(c++);
            }
            h.push(v);
          }
          for (let g = 0; g < n; g++) for (let v = 0; v < e; v++) {
            let M = h[g][v + 1], y = h[g][v], E = h[g + 1][v], A = h[g + 1][v + 1];
            (g !== 0 || a > 0) && f.push(M, y, A), (g !== n - 1 || l < Math.PI) && f.push(y, E, A);
          }
          this.setIndex(f), this.setAttribute("position", new At(p, 3)), this.setAttribute("normal", new At(x, 3)), this.setAttribute("uv", new At(m, 2));
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s22(t.radius, t.widthSegments, t.heightSegments, t.phiStart, t.phiLength, t.thetaStart, t.thetaLength);
        }
      };
      Zo = class s23 extends vi {
        constructor(t = 1, e = 0) {
          let n = [1, 1, 1, -1, -1, 1, -1, 1, -1, 1, -1, -1], i = [2, 1, 0, 0, 3, 2, 1, 3, 0, 2, 3, 1];
          super(n, i, t, e), this.type = "TetrahedronGeometry", this.parameters = { radius: t, detail: e };
        }
        static fromJSON(t) {
          return new s23(t.radius, t.detail);
        }
      };
      Jo = class s24 extends Zt {
        constructor(t = 1, e = 0.4, n = 12, i = 48, r = Math.PI * 2, a = 0, o = Math.PI * 2) {
          super(), this.type = "TorusGeometry", this.parameters = { radius: t, tube: e, radialSegments: n, tubularSegments: i, arc: r, thetaStart: a, thetaLength: o }, n = Math.floor(n), i = Math.floor(i);
          let l = [], c = [], h = [], d = [], u = new C(), f = new C(), p = new C();
          for (let x = 0; x <= n; x++) {
            let m = a + x / n * o;
            for (let g = 0; g <= i; g++) {
              let v = g / i * r;
              f.x = (t + e * Math.cos(m)) * Math.cos(v), f.y = (t + e * Math.cos(m)) * Math.sin(v), f.z = e * Math.sin(m), c.push(f.x, f.y, f.z), u.x = t * Math.cos(v), u.y = t * Math.sin(v), p.subVectors(f, u).normalize(), h.push(p.x, p.y, p.z), d.push(g / i), d.push(x / n);
            }
          }
          for (let x = 1; x <= n; x++) for (let m = 1; m <= i; m++) {
            let g = (i + 1) * x + m - 1, v = (i + 1) * (x - 1) + m - 1, M = (i + 1) * (x - 1) + m, y = (i + 1) * x + m;
            l.push(g, v, y), l.push(v, M, y);
          }
          this.setIndex(l), this.setAttribute("position", new At(c, 3)), this.setAttribute("normal", new At(h, 3)), this.setAttribute("uv", new At(d, 2));
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s24(t.radius, t.tube, t.radialSegments, t.tubularSegments, t.arc, t.thetaStart, t.thetaLength);
        }
      };
      $o = class s25 extends Zt {
        constructor(t = 1, e = 0.4, n = 64, i = 8, r = 2, a = 3) {
          super(), this.type = "TorusKnotGeometry", this.parameters = { radius: t, tube: e, tubularSegments: n, radialSegments: i, p: r, q: a }, n = Math.floor(n), i = Math.floor(i);
          let o = [], l = [], c = [], h = [], d = new C(), u = new C(), f = new C(), p = new C(), x = new C(), m = new C(), g = new C();
          for (let M = 0; M <= n; ++M) {
            let y = M / n * r * Math.PI * 2;
            v(y, r, a, t, f), v(y + 0.01, r, a, t, p), m.subVectors(p, f), g.addVectors(p, f), x.crossVectors(m, g), g.crossVectors(x, m), x.normalize(), g.normalize();
            for (let E = 0; E <= i; ++E) {
              let A = E / i * Math.PI * 2, _ = -e * Math.cos(A), b = e * Math.sin(A);
              d.x = f.x + (_ * g.x + b * x.x), d.y = f.y + (_ * g.y + b * x.y), d.z = f.z + (_ * g.z + b * x.z), l.push(d.x, d.y, d.z), u.subVectors(d, f).normalize(), c.push(u.x, u.y, u.z), h.push(M / n), h.push(E / i);
            }
          }
          for (let M = 1; M <= n; M++) for (let y = 1; y <= i; y++) {
            let E = (i + 1) * (M - 1) + (y - 1), A = (i + 1) * M + (y - 1), _ = (i + 1) * M + y, b = (i + 1) * (M - 1) + y;
            o.push(E, A, b), o.push(A, _, b);
          }
          this.setIndex(o), this.setAttribute("position", new At(l, 3)), this.setAttribute("normal", new At(c, 3)), this.setAttribute("uv", new At(h, 2));
          function v(M, y, E, A, _) {
            let b = Math.cos(M), I = Math.sin(M), w = E / y * M, L = Math.cos(w);
            _.x = A * (2 + L) * 0.5 * b, _.y = A * (2 + L) * I * 0.5, _.z = A * Math.sin(w) * 0.5;
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new s25(t.radius, t.tube, t.tubularSegments, t.radialSegments, t.p, t.q);
        }
      };
      Ko = class s26 extends Zt {
        constructor(t = new Dr(new C(-1, -1, 0), new C(-1, 1, 0), new C(1, 1, 0)), e = 64, n = 1, i = 8, r = false) {
          super(), this.type = "TubeGeometry", this.parameters = { path: t, tubularSegments: e, radius: n, radialSegments: i, closed: r };
          let a = t.computeFrenetFrames(e, r);
          this.tangents = a.tangents, this.normals = a.normals, this.binormals = a.binormals;
          let o = new C(), l = new C(), c = new tt(), h = new C(), d = [], u = [], f = [], p = [];
          x(), this.setIndex(p), this.setAttribute("position", new At(d, 3)), this.setAttribute("normal", new At(u, 3)), this.setAttribute("uv", new At(f, 2));
          function x() {
            for (let M = 0; M < e; M++) m(M);
            m(r === false ? e : 0), v(), g();
          }
          function m(M) {
            h = t.getPointAt(M / e, h);
            let y = a.normals[M], E = a.binormals[M];
            for (let A = 0; A <= i; A++) {
              let _ = A / i * Math.PI * 2, b = Math.sin(_), I = -Math.cos(_);
              l.x = I * y.x + b * E.x, l.y = I * y.y + b * E.y, l.z = I * y.z + b * E.z, l.normalize(), u.push(l.x, l.y, l.z), o.x = h.x + n * l.x, o.y = h.y + n * l.y, o.z = h.z + n * l.z, d.push(o.x, o.y, o.z);
            }
          }
          function g() {
            for (let M = 1; M <= e; M++) for (let y = 1; y <= i; y++) {
              let E = (i + 1) * (M - 1) + (y - 1), A = (i + 1) * M + (y - 1), _ = (i + 1) * M + y, b = (i + 1) * (M - 1) + y;
              p.push(E, A, b), p.push(A, _, b);
            }
          }
          function v() {
            for (let M = 0; M <= e; M++) for (let y = 0; y <= i; y++) c.x = M / e, c.y = y / i, f.push(c.x, c.y);
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this.tangents = t.tangents, this.normals = t.normals, this.binormals = t.binormals, this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.path = this.parameters.path.toJSON(), t;
        }
        static fromJSON(t) {
          return new s26(new Vo[t.path.type]().fromJSON(t.path), t.tubularSegments, t.radius, t.radialSegments, t.closed);
        }
      };
      Qo = class extends Zt {
        constructor(t = null) {
          if (super(), this.type = "WireframeGeometry", this.parameters = { geometry: t }, t !== null) {
            let e = [], n = /* @__PURE__ */ new Set(), i = new C(), r = new C();
            if (t.index !== null) {
              let a = t.attributes.position, o = t.index, l = t.groups;
              l.length === 0 && (l = [{ start: 0, count: o.count, materialIndex: 0 }]);
              for (let c = 0, h = l.length; c < h; ++c) {
                let d = l[c], u = d.start, f = d.count;
                for (let p = u, x = Math.min(o.count, u + f); p < x; p += 3) for (let m = 0; m < 3; m++) {
                  let g = o.getX(p + m), v = o.getX(p + (m + 1) % 3);
                  i.fromBufferAttribute(a, g), r.fromBufferAttribute(a, v), yf(i, r, n) === true && (e.push(i.x, i.y, i.z), e.push(r.x, r.y, r.z));
                }
              }
            } else {
              let a = t.attributes.position;
              for (let o = 0, l = a.count / 3; o < l; o++) for (let c = 0; c < 3; c++) {
                let h = 3 * o + c, d = 3 * o + (c + 1) % 3;
                i.fromBufferAttribute(a, h), r.fromBufferAttribute(a, d), yf(i, r, n) === true && (e.push(i.x, i.y, i.z), e.push(r.x, r.y, r.z));
              }
            }
            this.setAttribute("position", new At(e, 3));
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
      };
      Mf = Object.freeze({ __proto__: null, BoxGeometry: Xi, CapsuleGeometry: Do, CircleGeometry: No, ConeGeometry: Cr, CylinderGeometry: Rr, DodecahedronGeometry: Uo, EdgesGeometry: Fo, ExtrudeGeometry: Ho, IcosahedronGeometry: Wo, LatheGeometry: Xo, OctahedronGeometry: Br, PlaneGeometry: Ns, PolyhedronGeometry: vi, RingGeometry: qo, ShapeGeometry: Yo, SphereGeometry: zr, TetrahedronGeometry: Zo, TorusGeometry: Jo, TorusKnotGeometry: $o, TubeGeometry: Ko, WireframeGeometry: Qo });
      kp = { clone: ts, merge: Je };
      X_ = `void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;
      q_ = `void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;
      Rn = class extends De {
        constructor(t) {
          super(), this.isShaderMaterial = true, this.type = "ShaderMaterial", this.defines = {}, this.uniforms = {}, this.uniformsGroups = [], this.vertexShader = X_, this.fragmentShader = q_, this.linewidth = 1, this.wireframe = false, this.wireframeLinewidth = 1, this.fog = false, this.lights = false, this.clipping = false, this.forceSinglePass = true, this.extensions = { clipCullDistance: false, multiDraw: false }, this.defaultAttributeValues = { color: [1, 1, 1], uv: [0, 0], uv1: [0, 0] }, this.index0AttributeName = void 0, this.uniformsNeedUpdate = false, this.glslVersion = null, t !== void 0 && this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.fragmentShader = t.fragmentShader, this.vertexShader = t.vertexShader, this.uniforms = ts(t.uniforms), this.uniformsGroups = W_(t.uniformsGroups), this.defines = Object.assign({}, t.defines), this.linewidth = t.linewidth, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.fog = t.fog, this.lights = t.lights, this.clipping = t.clipping, this.extensions = Object.assign({}, t.extensions), this.glslVersion = t.glslVersion, this.defaultAttributeValues = Object.assign({}, t.defaultAttributeValues), this.index0AttributeName = t.index0AttributeName, this.uniformsNeedUpdate = t.uniformsNeedUpdate, this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          e.glslVersion = this.glslVersion, e.uniforms = {};
          for (let i in this.uniforms) {
            let a = this.uniforms[i].value;
            a && a.isTexture ? e.uniforms[i] = { type: "t", value: a.toJSON(t).uuid } : a && a.isColor ? e.uniforms[i] = { type: "c", value: a.getHex() } : a && a.isVector2 ? e.uniforms[i] = { type: "v2", value: a.toArray() } : a && a.isVector3 ? e.uniforms[i] = { type: "v3", value: a.toArray() } : a && a.isVector4 ? e.uniforms[i] = { type: "v4", value: a.toArray() } : a && a.isMatrix3 ? e.uniforms[i] = { type: "m3", value: a.toArray() } : a && a.isMatrix4 ? e.uniforms[i] = { type: "m4", value: a.toArray() } : e.uniforms[i] = { value: a };
          }
          Object.keys(this.defines).length > 0 && (e.defines = this.defines), e.vertexShader = this.vertexShader, e.fragmentShader = this.fragmentShader, e.lights = this.lights, e.clipping = this.clipping;
          let n = {};
          for (let i in this.extensions) this.extensions[i] === true && (n[i] = true);
          return Object.keys(n).length > 0 && (e.extensions = n), e;
        }
        fromJSON(t, e) {
          if (super.fromJSON(t, e), t.uniforms !== void 0) for (let n in t.uniforms) {
            let i = t.uniforms[n];
            switch (this.uniforms[n] = {}, i.type) {
              case "t":
                this.uniforms[n].value = e[i.value] || null;
                break;
              case "c":
                this.uniforms[n].value = new bt().setHex(i.value);
                break;
              case "v2":
                this.uniforms[n].value = new tt().fromArray(i.value);
                break;
              case "v3":
                this.uniforms[n].value = new C().fromArray(i.value);
                break;
              case "v4":
                this.uniforms[n].value = new le().fromArray(i.value);
                break;
              case "m3":
                this.uniforms[n].value = new Xt().fromArray(i.value);
                break;
              case "m4":
                this.uniforms[n].value = new Wt().fromArray(i.value);
                break;
              default:
                this.uniforms[n].value = i.value;
            }
          }
          if (t.defines !== void 0 && (this.defines = t.defines), t.vertexShader !== void 0 && (this.vertexShader = t.vertexShader), t.fragmentShader !== void 0 && (this.fragmentShader = t.fragmentShader), t.glslVersion !== void 0 && (this.glslVersion = t.glslVersion), t.extensions !== void 0) for (let n in t.extensions) this.extensions[n] = t.extensions[n];
          return t.lights !== void 0 && (this.lights = t.lights), t.clipping !== void 0 && (this.clipping = t.clipping), this;
        }
      };
      kr = class extends Rn {
        constructor(t) {
          super(t), this.isRawShaderMaterial = true, this.type = "RawShaderMaterial";
        }
      };
      sl = class extends De {
        constructor(t) {
          super(), this.isMeshLambertMaterial = true, this.type = "MeshLambertMaterial", this.color = new bt(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.emissive = new bt(0), this.emissiveIntensity = 1, this.emissiveMap = null, this.bumpMap = null, this.bumpScale = 1, this.normalMap = null, this.normalMapType = oi, this.normalScale = new tt(1, 1), this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new wn(), this.combine = Qr, this.reflectivity = 1, this.envMapIntensity = 1, this.refractionRatio = 0.98, this.wireframe = false, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.flatShading = false, this.fog = true, this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.color.copy(t.color), this.map = t.map, this.lightMap = t.lightMap, this.lightMapIntensity = t.lightMapIntensity, this.aoMap = t.aoMap, this.aoMapIntensity = t.aoMapIntensity, this.emissive.copy(t.emissive), this.emissiveMap = t.emissiveMap, this.emissiveIntensity = t.emissiveIntensity, this.bumpMap = t.bumpMap, this.bumpScale = t.bumpScale, this.normalMap = t.normalMap, this.normalMapType = t.normalMapType, this.normalScale.copy(t.normalScale), this.displacementMap = t.displacementMap, this.displacementScale = t.displacementScale, this.displacementBias = t.displacementBias, this.specularMap = t.specularMap, this.alphaMap = t.alphaMap, this.envMap = t.envMap, this.envMapRotation.copy(t.envMapRotation), this.combine = t.combine, this.reflectivity = t.reflectivity, this.envMapIntensity = t.envMapIntensity, this.refractionRatio = t.refractionRatio, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.wireframeLinecap = t.wireframeLinecap, this.wireframeLinejoin = t.wireframeLinejoin, this.flatShading = t.flatShading, this.fog = t.fog, this;
        }
      };
      Gr = class extends De {
        constructor(t) {
          super(), this.isMeshDepthMaterial = true, this.type = "MeshDepthMaterial", this.depthPacking = yp, this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.wireframe = false, this.wireframeLinewidth = 1, this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.depthPacking = t.depthPacking, this.map = t.map, this.alphaMap = t.alphaMap, this.displacementMap = t.displacementMap, this.displacementScale = t.displacementScale, this.displacementBias = t.displacementBias, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this;
        }
      };
      Hr = class extends De {
        constructor(t) {
          super(), this.isMeshDistanceMaterial = true, this.type = "MeshDistanceMaterial", this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.map = t.map, this.alphaMap = t.alphaMap, this.displacementMap = t.displacementMap, this.displacementScale = t.displacementScale, this.displacementBias = t.displacementBias, this;
        }
      };
      yi = class {
        constructor(t, e, n, i) {
          this.parameterPositions = t, this._cachedIndex = 0, this.resultBuffer = i !== void 0 ? i : new e.constructor(n), this.sampleValues = e, this.valueSize = n, this.settings = null, this.DefaultSettings_ = {};
        }
        evaluate(t) {
          let e = this.parameterPositions, n = this._cachedIndex, i = e[n], r = e[n - 1];
          t: {
            e: {
              let a;
              n: {
                i: if (!(t < i)) {
                  for (let o = n + 2; ; ) {
                    if (i === void 0) {
                      if (t < r) break i;
                      return n = e.length, this._cachedIndex = n, this.copySampleValue_(n - 1);
                    }
                    if (n === o) break;
                    if (r = i, i = e[++n], t < i) break e;
                  }
                  a = e.length;
                  break n;
                }
                if (!(t >= r)) {
                  let o = e[1];
                  t < o && (n = 2, r = o);
                  for (let l = n - 2; ; ) {
                    if (r === void 0) return this._cachedIndex = 0, this.copySampleValue_(0);
                    if (n === l) break;
                    if (i = r, r = e[--n - 1], t >= r) break e;
                  }
                  a = n, n = 0;
                  break n;
                }
                break t;
              }
              for (; n < a; ) {
                let o = n + a >>> 1;
                t < e[o] ? a = o : n = o + 1;
              }
              if (i = e[n], r = e[n - 1], r === void 0) return this._cachedIndex = 0, this.copySampleValue_(0);
              if (i === void 0) return n = e.length, this._cachedIndex = n, this.copySampleValue_(n - 1);
            }
            this._cachedIndex = n, this.intervalChanged_(n, r, i);
          }
          return this.interpolate_(n, r, t, i);
        }
        getSettings_() {
          return this.settings || this.DefaultSettings_;
        }
        copySampleValue_(t) {
          let e = this.resultBuffer, n = this.sampleValues, i = this.valueSize, r = t * i;
          for (let a = 0; a !== i; ++a) e[a] = n[r + a];
          return e;
        }
        interpolate_() {
          throw new Error("THREE.Interpolant: Call to abstract method.");
        }
        intervalChanged_() {
        }
      };
      ol = class extends yi {
        constructor(t, e, n, i) {
          super(t, e, n, i), this._weightPrev = -0, this._offsetPrev = -0, this._weightNext = -0, this._offsetNext = -0, this.DefaultSettings_ = { endingStart: Oi, endingEnd: Oi };
        }
        intervalChanged_(t, e, n) {
          let i = this.parameterPositions, r = t - 2, a = t + 1, o = i[r], l = i[a];
          if (o === void 0) switch (this.getSettings_().endingStart) {
            case Bi:
              r = t, o = 2 * e - n;
              break;
            case mr:
              r = i.length - 2, o = e + i[r] - i[r + 1];
              break;
            default:
              r = t, o = n;
          }
          if (l === void 0) switch (this.getSettings_().endingEnd) {
            case Bi:
              a = t, l = 2 * n - e;
              break;
            case mr:
              a = 1, l = n + i[1] - i[0];
              break;
            default:
              a = t - 1, l = e;
          }
          let c = (n - e) * 0.5, h = this.valueSize;
          this._weightPrev = c / (e - o), this._weightNext = c / (l - n), this._offsetPrev = r * h, this._offsetNext = a * h;
        }
        interpolate_(t, e, n, i) {
          let r = this.resultBuffer, a = this.sampleValues, o = this.valueSize, l = t * o, c = l - o, h = this._offsetPrev, d = this._offsetNext, u = this._weightPrev, f = this._weightNext, p = (n - e) / (i - e), x = p * p, m = x * p, g = -u * m + 2 * u * x - u * p, v = (1 + u) * m + (-1.5 - 2 * u) * x + (-0.5 + u) * p + 1, M = (-1 - f) * m + (1.5 + f) * x + 0.5 * p, y = f * m - f * x;
          for (let E = 0; E !== o; ++E) r[E] = g * a[h + E] + v * a[c + E] + M * a[l + E] + y * a[d + E];
          return r;
        }
      };
      Wr = class extends yi {
        constructor(t, e, n, i) {
          super(t, e, n, i);
        }
        interpolate_(t, e, n, i) {
          let r = this.resultBuffer, a = this.sampleValues, o = this.valueSize, l = t * o, c = l - o, h = (n - e) / (i - e), d = 1 - h;
          for (let u = 0; u !== o; ++u) r[u] = a[c + u] * d + a[l + u] * h;
          return r;
        }
      };
      ll = class extends yi {
        constructor(t, e, n, i) {
          super(t, e, n, i);
        }
        interpolate_(t) {
          return this.copySampleValue_(t - 1);
        }
      };
      cl = class extends yi {
        interpolate_(t, e, n, i) {
          let r = this.resultBuffer, a = this.sampleValues, o = this.valueSize, l = t * o, c = l - o, h = this.inTangents, d = this.outTangents;
          if (!h || !d) {
            let p = (n - e) / (i - e), x = 1 - p;
            for (let m = 0; m !== o; ++m) r[m] = a[c + m] * x + a[l + m] * p;
            return r;
          }
          let u = o * 2, f = t - 1;
          for (let p = 0; p !== o; ++p) {
            let x = a[c + p], m = a[l + p], g = f * u + p * 2, v = d[g], M = d[g + 1], y = t * u + p * 2, E = h[y], A = h[y + 1], _ = $_(n, e, v, E, i);
            r[p] = Hp(_, x, M, A, m);
          }
          return r;
        }
      };
      an = class {
        constructor(t, e, n, i) {
          if (t === void 0) throw new Error("THREE.KeyframeTrack: track name is undefined");
          if (e === void 0 || e.length === 0) throw new Error("THREE.KeyframeTrack: no keyframes in track named " + t);
          this.name = t, this.times = An(e, this.TimeBufferType), this.values = An(n, this.ValueBufferType), this.setInterpolation(i || this.DefaultInterpolation);
        }
        static toJSON(t) {
          let e = t.constructor, n;
          if (e.toJSON !== this.toJSON) n = e.toJSON(t);
          else {
            n = { name: t.name, times: An(t.times, Array), values: An(t.values, Array) };
            let i = t.getInterpolation();
            i !== t.DefaultInterpolation && (n.interpolation = i), Ss(t.settings) && (n.settings = { inTangents: An(t.settings.inTangents, Array), outTangents: An(t.settings.outTangents, Array) });
          }
          return n.type = t.ValueTypeName, n;
        }
        InterpolantFactoryMethodDiscrete(t) {
          return new ll(this.times, this.values, this.getValueSize(), t);
        }
        InterpolantFactoryMethodLinear(t) {
          return new Wr(this.times, this.values, this.getValueSize(), t);
        }
        InterpolantFactoryMethodSmooth(t) {
          return new ol(this.times, this.values, this.getValueSize(), t);
        }
        InterpolantFactoryMethodBezier(t) {
          let e = new cl(this.times, this.values, this.getValueSize(), t);
          return this.settings && (e.inTangents = this.settings.inTangents, e.outTangents = this.settings.outTangents), e;
        }
        setInterpolation(t) {
          let e;
          switch (t) {
            case pr:
              e = this.InterpolantFactoryMethodDiscrete;
              break;
            case _o:
              e = this.InterpolantFactoryMethodLinear;
              break;
            case oo:
              e = this.InterpolantFactoryMethodSmooth;
              break;
            case hh:
              e = this.InterpolantFactoryMethodBezier;
              break;
          }
          if (e === void 0) {
            let n = "unsupported interpolation for " + this.ValueTypeName + " keyframe track named " + this.name;
            if (this.createInterpolant === void 0) if (t !== this.DefaultInterpolation) this.setInterpolation(this.DefaultInterpolation);
            else throw new Error(n);
            return gt("KeyframeTrack:", n), this;
          }
          return this.createInterpolant = e, this;
        }
        getInterpolation() {
          switch (this.createInterpolant) {
            case this.InterpolantFactoryMethodDiscrete:
              return pr;
            case this.InterpolantFactoryMethodLinear:
              return _o;
            case this.InterpolantFactoryMethodSmooth:
              return oo;
            case this.InterpolantFactoryMethodBezier:
              return hh;
          }
        }
        getValueSize() {
          return this.values.length / this.times.length;
        }
        shift(t) {
          if (t !== 0) {
            let e = this.times;
            for (let n = 0, i = e.length; n !== i; ++n) e[n] += t;
            Ss(this.settings) && (bf(this.settings.inTangents, t), bf(this.settings.outTangents, t));
          }
          return this;
        }
        scale(t) {
          if (t !== 1) {
            let e = this.times;
            for (let n = 0, i = e.length; n !== i; ++n) e[n] *= t;
            Ss(this.settings) && (Tf(this.settings.inTangents, t), Tf(this.settings.outTangents, t));
          }
          return this;
        }
        trim(t, e) {
          let n = this.times, i = n.length, r = 0, a = i - 1;
          for (; r !== i && n[r] < t; ) ++r;
          for (; a !== -1 && n[a] > e; ) --a;
          if (++a, r !== 0 || a !== i) {
            r >= a && (a = Math.max(a, 1), r = a - 1);
            let o = this.getValueSize();
            this.times = n.slice(r, a), this.values = this.values.slice(r * o, a * o);
          }
          return this;
        }
        validate() {
          let t = true, e = this.getValueSize();
          e - Math.floor(e) !== 0 && (Lt("KeyframeTrack: Invalid value size in track.", this), t = false);
          let n = this.times, i = this.values, r = n.length;
          r === 0 && (Lt("KeyframeTrack: Track is empty.", this), t = false);
          let a = null;
          for (let o = 0; o !== r; o++) {
            let l = n[o];
            if (typeof l == "number" && isNaN(l)) {
              Lt("KeyframeTrack: Time is not a valid number.", this, o, l), t = false;
              break;
            }
            if (a !== null && a > l) {
              Lt("KeyframeTrack: Out of order keys.", this, o, l, a), t = false;
              break;
            }
            a = l;
          }
          if (i !== void 0 && Cp(i)) for (let o = 0, l = i.length; o !== l; ++o) {
            let c = i[o];
            if (isNaN(c)) {
              Lt("KeyframeTrack: Value is not a valid number.", this, o, c), t = false;
              break;
            }
          }
          return t;
        }
        optimize() {
          let t = this.times.slice(), e = this.values.slice(), n = this.getValueSize(), i = this.getInterpolation() === oo, r = t.length - 1, a = 1;
          for (let o = 1; o < r; ++o) {
            let l = false, c = t[o], h = t[o + 1];
            if (c !== h && (o !== 1 || c !== t[0])) if (i) l = true;
            else {
              let d = o * n, u = d - n, f = d + n;
              for (let p = 0; p !== n; ++p) {
                let x = e[d + p];
                if (x !== e[u + p] || x !== e[f + p]) {
                  l = true;
                  break;
                }
              }
            }
            if (l) {
              if (o !== a) {
                t[a] = t[o];
                let d = o * n, u = a * n;
                for (let f = 0; f !== n; ++f) e[u + f] = e[d + f];
              }
              ++a;
            }
          }
          if (r > 0) {
            t[a] = t[r];
            for (let o = r * n, l = a * n, c = 0; c !== n; ++c) e[l + c] = e[o + c];
            ++a;
          }
          return a !== t.length ? (this.times = t.slice(0, a), this.values = e.slice(0, a * n)) : (this.times = t, this.values = e), this;
        }
        clone() {
          let t = this.times.slice(), e = this.values.slice(), n = this.constructor, i = new n(this.name, t, e);
          return i.createInterpolant = this.createInterpolant, Ss(this.settings) && (i.settings = { inTangents: this.settings.inTangents.slice(), outTangents: this.settings.outTangents.slice() }), i;
        }
      };
      an.prototype.ValueTypeName = "";
      an.prototype.TimeBufferType = Float32Array;
      an.prototype.ValueBufferType = Float32Array;
      an.prototype.DefaultInterpolation = _o;
      ii = class extends an {
        constructor(t, e, n) {
          super(t, e, n);
        }
      };
      ii.prototype.ValueTypeName = "bool";
      ii.prototype.ValueBufferType = Array;
      ii.prototype.DefaultInterpolation = pr;
      ii.prototype.InterpolantFactoryMethodLinear = void 0;
      ii.prototype.InterpolantFactoryMethodSmooth = void 0;
      Xr = class extends an {
        constructor(t, e, n, i) {
          super(t, e, n, i);
        }
      };
      Xr.prototype.ValueTypeName = "color";
      Us = class extends an {
        constructor(t, e, n, i) {
          super(t, e, n, i);
        }
      };
      Us.prototype.ValueTypeName = "number";
      hl = class extends yi {
        constructor(t, e, n, i) {
          super(t, e, n, i);
        }
        interpolate_(t, e, n, i) {
          let r = this.resultBuffer, a = this.sampleValues, o = this.valueSize, l = (n - e) / (i - e), c = t * o;
          for (let h = c + o; c !== h; c += 4) ze.slerpFlat(r, 0, a, c - o, a, c, l);
          return r;
        }
      };
      Fs = class extends an {
        constructor(t, e, n, i) {
          super(t, e, n, i);
        }
        InterpolantFactoryMethodLinear(t) {
          return new hl(this.times, this.values, this.getValueSize(), t);
        }
      };
      Fs.prototype.ValueTypeName = "quaternion";
      Fs.prototype.InterpolantFactoryMethodSmooth = void 0;
      si = class extends an {
        constructor(t, e, n) {
          super(t, e, n);
        }
      };
      si.prototype.ValueTypeName = "string";
      si.prototype.ValueBufferType = Array;
      si.prototype.DefaultInterpolation = pr;
      si.prototype.InterpolantFactoryMethodLinear = void 0;
      si.prototype.InterpolantFactoryMethodSmooth = void 0;
      qr = class extends an {
        constructor(t, e, n, i) {
          super(t, e, n, i);
        }
      };
      qr.prototype.ValueTypeName = "vector";
      Yr = class {
        constructor(t, e, n) {
          let i = this, r = false, a = 0, o = 0, l, c = [];
          this.onStart = void 0, this.onLoad = t, this.onProgress = e, this.onError = n, this._abortController = null, this.itemStart = function(h) {
            o++, r === false && i.onStart !== void 0 && i.onStart(h, a, o), r = true;
          }, this.itemEnd = function(h) {
            a++, i.onProgress !== void 0 && i.onProgress(h, a, o), a === o && (r = false, i.onLoad !== void 0 && i.onLoad());
          }, this.itemError = function(h) {
            i.onError !== void 0 && i.onError(h);
          }, this.resolveURL = function(h) {
            return h = h.normalize("NFC"), l ? l(h) : h;
          }, this.setURLModifier = function(h) {
            return l = h, this;
          }, this.addHandler = function(h, d) {
            return c.push(h, d), this;
          }, this.removeHandler = function(h) {
            let d = c.indexOf(h);
            return d !== -1 && c.splice(d, 2), this;
          }, this.getHandler = function(h) {
            for (let d = 0, u = c.length; d < u; d += 2) {
              let f = c[d], p = c[d + 1];
              if (f.global && (f.lastIndex = 0), f.test(h)) return p;
            }
            return null;
          }, this.abort = function() {
            return this.abortController.abort(), this._abortController = null, this;
          };
        }
        get abortController() {
          return this._abortController || (this._abortController = new AbortController()), this._abortController;
        }
      };
      Wp = new Yr();
      Ze = class {
        constructor(t) {
          this.manager = t !== void 0 ? t : Wp, this.crossOrigin = "anonymous", this.withCredentials = false, this.path = "", this.resourcePath = "", this.requestHeader = {}, this.priority = "auto", this.cache = "default", typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
        }
        load() {
        }
        loadAsync(t, e) {
          let n = this;
          return new Promise(function(i, r) {
            n.load(t, i, e, r);
          });
        }
        parse() {
        }
        setCrossOrigin(t) {
          return this.crossOrigin = t, this;
        }
        setWithCredentials(t) {
          return this.withCredentials = t, this;
        }
        setPath(t) {
          return this.path = t, this;
        }
        setResourcePath(t) {
          return this.resourcePath = t, this;
        }
        setRequestHeader(t) {
          return this.requestHeader = t, this;
        }
        setPriority(t) {
          return this.priority = t, this;
        }
        setCache(t) {
          return this.cache = t, this;
        }
        abort() {
          return this;
        }
      };
      Ze.DEFAULT_MATERIAL_NAME = "__DEFAULT";
      kn = class extends de {
        static registerNode(t) {
          this.prototype._lightNode = t;
        }
        constructor(t, e = 1) {
          super(), this.isLight = true, this.type = "Light", this.color = new bt(t), this.intensity = e;
        }
        copy(t, e) {
          return super.copy(t, e), this.color.copy(t.color), this.intensity = t.intensity, this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.color = this.color.getHex(), e.object.intensity = this.intensity, e;
        }
      };
      ul = class extends kn {
        constructor(t, e, n) {
          super(t, n), this.isHemisphereLight = true, this.type = "HemisphereLight", this.position.copy(de.DEFAULT_UP), this.updateMatrix(), this.groundColor = new bt(e);
        }
        copy(t, e) {
          return super.copy(t, e), this.groundColor.copy(t.groundColor), this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.groundColor = this.groundColor.getHex(), e;
        }
      };
      nh = new Wt();
      Ef = new C();
      wf = new C();
      Os = class {
        constructor(t) {
          this.camera = t, this.intensity = 1, this.bias = 0, this.biasNode = null, this.filterNode = null, this.shadowNode = null, this.normalBias = 0, this.radius = 1, this.blurSamples = 8, this.mapSize = new tt(512, 512), this.mapType = on, this.map = null, this.mapPass = null, this.matrix = new Wt(), this.autoUpdate = true, this.needsUpdate = false, this._frustum = new ei(), this._frameExtents = new tt(1, 1), this._viewportCount = 1, this._viewports = [new le(0, 0, 1, 1)];
        }
        getViewportCount() {
          return this._viewportCount;
        }
        getCamera() {
          return this.camera;
        }
        getFrustum() {
          return this._frustum;
        }
        updateMatrices(t) {
          let e = this.camera;
          Ef.setFromMatrixPosition(t.matrixWorld), e.position.copy(Ef), wf.setFromMatrixPosition(t.target.matrixWorld), e.lookAt(wf), e.updateMatrixWorld(), this._updateMatrix(e, this.matrix, this._frustum);
        }
        _updateMatrix(t, e, n, i) {
          nh.multiplyMatrices(t.projectionMatrix, t.matrixWorldInverse), n.setFromProjectionMatrix(nh, t.coordinateSystem, t.reversedDepth);
          let r = this._frameExtents, a = i ? i.z / r.x : 1, o = i ? i.w / r.y : 1, l = i ? i.x / r.x : 0, c = i ? i.y / r.y : 0;
          t.coordinateSystem === ki || t.reversedDepth ? e.set(0.5 * a, 0, 0, 0.5 * a + l, 0, 0.5 * o, 0, 0.5 * o + c, 0, 0, 1, 0, 0, 0, 0, 1) : e.set(0.5 * a, 0, 0, 0.5 * a + l, 0, 0.5 * o, 0, 0.5 * o + c, 0, 0, 0.5, 0.5, 0, 0, 0, 1), e.multiply(nh);
        }
        getViewport(t) {
          return this._viewports[t];
        }
        getFrameExtents() {
          return this._frameExtents;
        }
        dispose() {
          this.map && this.map.dispose(), this.mapPass && this.mapPass.dispose();
        }
        copy(t) {
          return this.camera = t.camera.clone(), this.intensity = t.intensity, this.bias = t.bias, this.radius = t.radius, this.autoUpdate = t.autoUpdate, this.needsUpdate = t.needsUpdate, this.normalBias = t.normalBias, this.blurSamples = t.blurSamples, this.mapSize.copy(t.mapSize), this.mapType = t.mapType, this.biasNode = t.biasNode, this.filterNode = t.filterNode, this;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        toJSON() {
          let t = {};
          return t.intensity = this.intensity, t.bias = this.bias, t.normalBias = this.normalBias, t.radius = this.radius, t.autoUpdate = this.autoUpdate, t.blurSamples = this.blurSamples, t.mapSize = this.mapSize.toArray(), t.mapType = this.mapType, t.camera = this.camera.toJSON(false).object, delete t.camera.matrix, t;
        }
      };
      Ka = new C();
      Qa = new ze();
      Fn = new C();
      Bs = class extends de {
        constructor() {
          super(), this.isCamera = true, this.type = "Camera", this.matrixWorldInverse = new Wt(), this.projectionMatrix = new Wt(), this.projectionMatrixInverse = new Wt(), this.coordinateSystem = hn, this._reversedDepth = false;
        }
        get reversedDepth() {
          return this._reversedDepth;
        }
        copy(t, e) {
          return super.copy(t, e), this.matrixWorldInverse.copy(t.matrixWorldInverse), this.projectionMatrix.copy(t.projectionMatrix), this.projectionMatrixInverse.copy(t.projectionMatrixInverse), this.coordinateSystem = t.coordinateSystem, this;
        }
        getWorldDirection(t) {
          return super.getWorldDirection(t).negate();
        }
        updateMatrixWorld(t) {
          super.updateMatrixWorld(t), this.matrixWorld.decompose(Ka, Qa, Fn), Fn.x === 1 && Fn.y === 1 && Fn.z === 1 ? this.matrixWorldInverse.copy(this.matrixWorld).invert() : this.matrixWorldInverse.compose(Ka, Qa, Fn.set(1, 1, 1)).invert();
        }
        updateWorldMatrix(t, e, n = false) {
          let i = super.updateWorldMatrix(t, e, n);
          return this.matrixWorld.decompose(Ka, Qa, Fn), Fn.x === 1 && Fn.y === 1 && Fn.z === 1 ? this.matrixWorldInverse.copy(this.matrixWorld).invert() : this.matrixWorldInverse.compose(Ka, Qa, Fn.set(1, 1, 1)).invert(), i;
        }
        clone() {
          return new this.constructor().copy(this);
        }
      };
      fi = new C();
      Rf = new tt();
      Cf = new tt();
      Oe = class extends Bs {
        constructor(t = 50, e = 1, n = 0.1, i = 2e3) {
          super(), this.isPerspectiveCamera = true, this.type = "PerspectiveCamera", this.fov = t, this.zoom = 1, this.near = n, this.far = i, this.focus = 10, this.aspect = e, this.view = null, this.filmGauge = 35, this.filmOffset = 0, this.updateProjectionMatrix();
        }
        copy(t, e) {
          return super.copy(t, e), this.fov = t.fov, this.zoom = t.zoom, this.near = t.near, this.far = t.far, this.focus = t.focus, this.aspect = t.aspect, this.view = t.view === null ? null : Object.assign({}, t.view), this.filmGauge = t.filmGauge, this.filmOffset = t.filmOffset, this;
        }
        setFocalLength(t) {
          let e = 0.5 * this.getFilmHeight() / t;
          this.fov = Vi * 2 * Math.atan(e), this.updateProjectionMatrix();
        }
        getFocalLength() {
          let t = Math.tan(zi * 0.5 * this.fov);
          return 0.5 * this.getFilmHeight() / t;
        }
        getEffectiveFOV() {
          return Vi * 2 * Math.atan(Math.tan(zi * 0.5 * this.fov) / this.zoom);
        }
        getFilmWidth() {
          return this.filmGauge * Math.min(this.aspect, 1);
        }
        getFilmHeight() {
          return this.filmGauge / Math.max(this.aspect, 1);
        }
        getViewBounds(t, e, n) {
          fi.set(-1, -1, 0.5).applyMatrix4(this.projectionMatrixInverse), e.set(fi.x, fi.y).multiplyScalar(-t / fi.z), fi.set(1, 1, 0.5).applyMatrix4(this.projectionMatrixInverse), n.set(fi.x, fi.y).multiplyScalar(-t / fi.z);
        }
        getViewSize(t, e) {
          return this.getViewBounds(t, Rf, Cf), e.subVectors(Cf, Rf);
        }
        setViewOffset(t, e, n, i, r, a) {
          this.aspect = t / e, this.view === null && (this.view = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 }), this.view.enabled = true, this.view.fullWidth = t, this.view.fullHeight = e, this.view.offsetX = n, this.view.offsetY = i, this.view.width = r, this.view.height = a, this.updateProjectionMatrix();
        }
        clearViewOffset() {
          this.view !== null && (this.view.enabled = false), this.updateProjectionMatrix();
        }
        updateProjectionMatrix() {
          let t = this.near, e = t * Math.tan(zi * 0.5 * this.fov) / this.zoom, n = 2 * e, i = this.aspect * n, r = -0.5 * i, a = this.view;
          if (this.view !== null && this.view.enabled) {
            let l = a.fullWidth, c = a.fullHeight;
            r += a.offsetX * i / l, e -= a.offsetY * n / c, i *= a.width / l, n *= a.height / c;
          }
          let o = this.filmOffset;
          o !== 0 && (r += t * o / this.getFilmWidth()), this.projectionMatrix.makePerspective(r, r + i, e, e - n, t, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.fov = this.fov, e.object.zoom = this.zoom, e.object.near = this.near, e.object.far = this.far, e.object.focus = this.focus, e.object.aspect = this.aspect, this.view !== null && (e.object.view = Object.assign({}, this.view)), e.object.filmGauge = this.filmGauge, e.object.filmOffset = this.filmOffset, e;
        }
      };
      zs = class extends Bs {
        constructor(t = -1, e = 1, n = 1, i = -1, r = 0.1, a = 2e3) {
          super(), this.isOrthographicCamera = true, this.type = "OrthographicCamera", this.zoom = 1, this.view = null, this.left = t, this.right = e, this.top = n, this.bottom = i, this.near = r, this.far = a, this.updateProjectionMatrix();
        }
        copy(t, e) {
          return super.copy(t, e), this.left = t.left, this.right = t.right, this.top = t.top, this.bottom = t.bottom, this.near = t.near, this.far = t.far, this.zoom = t.zoom, this.view = t.view === null ? null : Object.assign({}, t.view), this;
        }
        setViewOffset(t, e, n, i, r, a) {
          this.view === null && (this.view = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 }), this.view.enabled = true, this.view.fullWidth = t, this.view.fullHeight = e, this.view.offsetX = n, this.view.offsetY = i, this.view.width = r, this.view.height = a, this.updateProjectionMatrix();
        }
        clearViewOffset() {
          this.view !== null && (this.view.enabled = false), this.updateProjectionMatrix();
        }
        updateProjectionMatrix() {
          let t = (this.right - this.left) / (2 * this.zoom), e = (this.top - this.bottom) / (2 * this.zoom), n = (this.right + this.left) / 2, i = (this.top + this.bottom) / 2, r = n - t, a = n + t, o = i + e, l = i - e;
          if (this.view !== null && this.view.enabled) {
            let c = (this.right - this.left) / this.view.fullWidth / this.zoom, h = (this.top - this.bottom) / this.view.fullHeight / this.zoom;
            r += c * this.view.offsetX, a = r + c * this.view.width, o -= h * this.view.offsetY, l = o - h * this.view.height;
          }
          this.projectionMatrix.makeOrthographic(r, a, o, l, this.near, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.zoom = this.zoom, e.object.left = this.left, e.object.right = this.right, e.object.top = this.top, e.object.bottom = this.bottom, e.object.near = this.near, e.object.far = this.far, this.view !== null && (e.object.view = Object.assign({}, this.view)), e;
        }
      };
      Vh = class extends Os {
        constructor() {
          super(new zs(-5, 5, 5, -5, 0.5, 500)), this.isDirectionalLightShadow = true;
        }
      };
      pl = class extends kn {
        constructor(t, e) {
          super(t, e), this.isDirectionalLight = true, this.type = "DirectionalLight", this.position.copy(de.DEFAULT_UP), this.updateMatrix(), this.target = new de(), this.shadow = new Vh();
        }
        dispose() {
          super.dispose(), this.shadow.dispose();
        }
        copy(t, e) {
          return super.copy(t, e), this.target = t.target.clone(), this.shadow = t.shadow.clone(), this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.shadow = this.shadow.toJSON(), e.object.target = this.target.uuid, e;
        }
      };
      Df = new Wt();
      Nf = new Wt();
      Pi = new Wt();
      _s = -90;
      xs = 1;
      ks = class extends de {
        constructor(t, e, n) {
          super(), this.type = "CubeCamera", this.renderTarget = n, this.coordinateSystem = null, this.activeMipmapLevel = 0;
          let i = new Oe(_s, xs, t, e);
          i.layers = this.layers, this.add(i);
          let r = new Oe(_s, xs, t, e);
          r.layers = this.layers, this.add(r);
          let a = new Oe(_s, xs, t, e);
          a.layers = this.layers, this.add(a);
          let o = new Oe(_s, xs, t, e);
          o.layers = this.layers, this.add(o);
          let l = new Oe(_s, xs, t, e);
          l.layers = this.layers, this.add(l);
          let c = new Oe(_s, xs, t, e);
          c.layers = this.layers, this.add(c);
        }
        updateCoordinateSystem() {
          let t = this.coordinateSystem, e = this.children.concat(), [n, i, r, a, o, l] = e;
          for (let c of e) this.remove(c);
          if (t === hn) n.up.set(0, 1, 0), n.lookAt(1, 0, 0), i.up.set(0, 1, 0), i.lookAt(-1, 0, 0), r.up.set(0, 0, -1), r.lookAt(0, 1, 0), a.up.set(0, 0, 1), a.lookAt(0, -1, 0), o.up.set(0, 1, 0), o.lookAt(0, 0, 1), l.up.set(0, 1, 0), l.lookAt(0, 0, -1);
          else if (t === ki) n.up.set(0, -1, 0), n.lookAt(-1, 0, 0), i.up.set(0, -1, 0), i.lookAt(1, 0, 0), r.up.set(0, 0, 1), r.lookAt(0, 1, 0), a.up.set(0, 0, -1), a.lookAt(0, -1, 0), o.up.set(0, -1, 0), o.lookAt(0, 0, 1), l.up.set(0, -1, 0), l.lookAt(0, 0, -1);
          else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: " + t);
          for (let c of e) this.add(c), c.updateMatrixWorld();
        }
        update(t, e) {
          this.parent === null && this.updateMatrixWorld();
          let { renderTarget: n, activeMipmapLevel: i } = this;
          this.coordinateSystem !== t.coordinateSystem && (this.coordinateSystem = t.coordinateSystem, this.updateCoordinateSystem());
          let [r, a, o, l, c, h] = this.children, d = t.getRenderTarget(), u = t.getActiveCubeFace(), f = t.getActiveMipmapLevel(), p = t.xr.enabled;
          t.xr.enabled = false;
          let x = n.texture.mipmapsAutoUpdate;
          n.texture.mipmapsAutoUpdate = false;
          let m = false;
          t.isWebGLRenderer === true ? m = t.state.buffers.depth.getReversed() : m = t.reversedDepthBuffer, t.setRenderTarget(n, 0, i), m && t.autoClear === false && t.clearDepth(), t.render(e, r), t.setRenderTarget(n, 1, i), m && t.autoClear === false && t.clearDepth(), t.render(e, a), t.setRenderTarget(n, 2, i), m && t.autoClear === false && t.clearDepth(), t.render(e, o), t.setRenderTarget(n, 3, i), m && t.autoClear === false && t.clearDepth(), t.render(e, l), t.setRenderTarget(n, 4, i), m && t.autoClear === false && t.clearDepth(), t.render(e, c), n.texture.mipmapsAutoUpdate = x, t.setRenderTarget(n, 5, i), m && t.autoClear === false && t.clearDepth(), t.render(e, h), t.setRenderTarget(d, u, f), t.xr.enabled = p, n.texture.needsPMREMUpdate = true;
        }
      };
      Sl = class extends Oe {
        constructor(t = []) {
          super(), this.isArrayCamera = true, this.isMultiViewCamera = false, this.cameras = t, this.perCameraFrustumCulled = false;
        }
      };
      Li = new C();
      rh = new ze();
      e0 = new C();
      Di = new C();
      Ni = new C();
      Ui = new C();
      Uf = new ze();
      n0 = new C();
      Fi = new C();
      nd = "\\[\\]\\.:\\/";
      i0 = new RegExp("[" + nd + "]", "g");
      id = "[^" + nd + "]";
      s0 = "[^" + nd.replace("\\.", "") + "]";
      r0 = /((?:WC+[\/:])*)/.source.replace("WC", id);
      a0 = /(WCOD+)?/.source.replace("WCOD", s0);
      o0 = /(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC", id);
      l0 = /\.(WC+)(?:\[(.+)\])?/.source.replace("WC", id);
      c0 = new RegExp("^" + r0 + a0 + o0 + l0 + "$");
      h0 = ["material", "materials", "bones", "map"];
      to = ["__proto__", "constructor", "prototype"];
      Jh = class {
        constructor(t, e, n) {
          let i = n || ue.parseTrackName(e);
          this._targetGroup = t, this._bindings = t.subscribe_(e, i);
        }
        getValue(t, e) {
          this.bind();
          let n = this._targetGroup.nCachedObjects_, i = this._bindings[n];
          i !== void 0 && i.getValue(t, e);
        }
        setValue(t, e) {
          let n = this._bindings;
          for (let i = this._targetGroup.nCachedObjects_, r = n.length; i !== r; ++i) n[i].setValue(t, e);
        }
        bind() {
          let t = this._bindings;
          for (let e = this._targetGroup.nCachedObjects_, n = t.length; e !== n; ++e) t[e].bind();
        }
        unbind() {
          let t = this._bindings;
          for (let e = this._targetGroup.nCachedObjects_, n = t.length; e !== n; ++e) t[e].unbind();
        }
      };
      ue = class s27 {
        constructor(t, e, n) {
          this.path = e, this.parsedPath = n || s27.parseTrackName(e), this.node = s27.findNode(t, this.parsedPath.nodeName), this.rootNode = t, this.getValue = this._getValue_unbound, this.setValue = this._setValue_unbound;
        }
        static create(t, e, n) {
          return t && t.isAnimationObjectGroup ? new s27.Composite(t, e, n) : new s27(t, e, n);
        }
        static sanitizeNodeName(t) {
          return t.replace(/\s/g, "_").replace(i0, "");
        }
        static parseTrackName(t) {
          let e = c0.exec(t);
          if (e === null) throw new Error("THREE.PropertyBinding: Cannot parse trackName: " + t);
          let n = { nodeName: e[2], objectName: e[3], objectIndex: e[4], propertyName: e[5], propertyIndex: e[6] }, i = n.nodeName && n.nodeName.lastIndexOf(".");
          if (i !== void 0 && i !== -1) {
            let r = n.nodeName.substring(i + 1);
            h0.indexOf(r) !== -1 && (n.nodeName = n.nodeName.substring(0, i), n.objectName = r);
          }
          if (n.propertyName === null || n.propertyName.length === 0) throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: " + t);
          return n;
        }
        static findNode(t, e) {
          if (e === void 0 || e === "" || e === "." || e === -1 || e === t.name || e === t.uuid) return t;
          if (t.skeleton) {
            let n = t.skeleton.getBoneByName(e);
            if (n !== void 0) return n;
          }
          if (t.children) {
            let n = function(r) {
              for (let a = 0; a < r.length; a++) {
                let o = r[a];
                if (o.name === e || o.uuid === e) return o;
                let l = n(o.children);
                if (l) return l;
              }
              return null;
            }, i = n(t.children);
            if (i) return i;
          }
          return null;
        }
        _getValue_unavailable() {
        }
        _setValue_unavailable() {
        }
        _getValue_direct(t, e) {
          t[e] = this.targetObject[this.propertyName];
        }
        _getValue_array(t, e) {
          let n = this.resolvedProperty;
          for (let i = 0, r = n.length; i !== r; ++i) t[e++] = n[i];
        }
        _getValue_arrayElement(t, e) {
          t[e] = this.resolvedProperty[this.propertyIndex];
        }
        _getValue_toArray(t, e) {
          this.resolvedProperty.toArray(t, e);
        }
        _setValue_direct(t, e) {
          this.targetObject[this.propertyName] = t[e];
        }
        _setValue_direct_setNeedsUpdate(t, e) {
          this.targetObject[this.propertyName] = t[e], this.targetObject.needsUpdate = true;
        }
        _setValue_direct_setMatrixWorldNeedsUpdate(t, e) {
          this.targetObject[this.propertyName] = t[e], this.targetObject.matrixWorldNeedsUpdate = true;
        }
        _setValue_array(t, e) {
          let n = this.resolvedProperty;
          for (let i = 0, r = n.length; i !== r; ++i) n[i] = t[e++];
        }
        _setValue_array_setNeedsUpdate(t, e) {
          let n = this.resolvedProperty;
          for (let i = 0, r = n.length; i !== r; ++i) n[i] = t[e++];
          this.targetObject.needsUpdate = true;
        }
        _setValue_array_setMatrixWorldNeedsUpdate(t, e) {
          let n = this.resolvedProperty;
          for (let i = 0, r = n.length; i !== r; ++i) n[i] = t[e++];
          this.targetObject.matrixWorldNeedsUpdate = true;
        }
        _setValue_arrayElement(t, e) {
          this.resolvedProperty[this.propertyIndex] = t[e];
        }
        _setValue_arrayElement_setNeedsUpdate(t, e) {
          this.resolvedProperty[this.propertyIndex] = t[e], this.targetObject.needsUpdate = true;
        }
        _setValue_arrayElement_setMatrixWorldNeedsUpdate(t, e) {
          this.resolvedProperty[this.propertyIndex] = t[e], this.targetObject.matrixWorldNeedsUpdate = true;
        }
        _setValue_fromArray(t, e) {
          this.resolvedProperty.fromArray(t, e);
        }
        _setValue_fromArray_setNeedsUpdate(t, e) {
          this.resolvedProperty.fromArray(t, e), this.targetObject.needsUpdate = true;
        }
        _setValue_fromArray_setMatrixWorldNeedsUpdate(t, e) {
          this.resolvedProperty.fromArray(t, e), this.targetObject.matrixWorldNeedsUpdate = true;
        }
        _getValue_unbound(t, e) {
          this.bind(), this.getValue(t, e);
        }
        _setValue_unbound(t, e) {
          this.bind(), this.setValue(t, e);
        }
        bind() {
          let t = this.node, e = this.parsedPath, n = e.objectName, i = e.propertyName, r = e.propertyIndex;
          if (t || (t = s27.findNode(this.rootNode, e.nodeName), this.node = t), this.getValue = this._getValue_unavailable, this.setValue = this._setValue_unavailable, !t) {
            gt("PropertyBinding: No target node found for track: " + this.path + ".");
            return;
          }
          if (to.includes(n) || to.includes(e.objectIndex) || to.includes(i) || to.includes(r)) {
            Lt("PropertyBinding: Can not bind to unsafe property for track: " + this.path + ".");
            return;
          }
          if (n) {
            let c = e.objectIndex;
            switch (n) {
              case "materials":
                if (!t.material) {
                  Lt("PropertyBinding: Can not bind to material as node does not have a material.", this);
                  return;
                }
                if (!t.material.materials) {
                  Lt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.", this);
                  return;
                }
                t = t.material.materials;
                break;
              case "bones":
                if (!t.skeleton) {
                  Lt("PropertyBinding: Can not bind to bones as node does not have a skeleton.", this);
                  return;
                }
                t = t.skeleton.bones;
                for (let h = 0; h < t.length; h++) if (t[h].name === c) {
                  c = h;
                  break;
                }
                break;
              case "map":
                if ("map" in t) {
                  t = t.map;
                  break;
                }
                if (!t.material) {
                  Lt("PropertyBinding: Can not bind to material as node does not have a material.", this);
                  return;
                }
                if (!t.material.map) {
                  Lt("PropertyBinding: Can not bind to material.map as node.material does not have a map.", this);
                  return;
                }
                t = t.material.map;
                break;
              default:
                if (t[n] === void 0) {
                  Lt("PropertyBinding: Can not bind to objectName of node undefined.", this);
                  return;
                }
                t = t[n];
            }
            if (c !== void 0) {
              if (t[c] === void 0) {
                Lt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.", this, t);
                return;
              }
              t = t[c];
            }
          }
          let a = t[i];
          if (a === void 0) {
            let c = e.nodeName;
            Lt("PropertyBinding: Trying to update property for track: " + c + "." + i + " but it wasn't found.", t);
            return;
          }
          let o = this.Versioning.None;
          this.targetObject = t, t.isMaterial === true ? o = this.Versioning.NeedsUpdate : t.isObject3D === true && (o = this.Versioning.MatrixWorldNeedsUpdate);
          let l = this.BindingType.Direct;
          if (r !== void 0) {
            if (i === "morphTargetInfluences") {
              if (!t.geometry) {
                Lt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.", this);
                return;
              }
              if (!t.geometry.morphAttributes) {
                Lt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.", this);
                return;
              }
              t.morphTargetDictionary[r] !== void 0 && (r = t.morphTargetDictionary[r]);
            }
            if (a[r] === void 0) {
              Lt("PropertyBinding: Trying to update property index for track: " + this.path + " but it wasn't found.", t);
              return;
            }
            l = this.BindingType.ArrayElement, this.resolvedProperty = a, this.propertyIndex = r;
          } else a.fromArray !== void 0 && a.toArray !== void 0 ? (l = this.BindingType.HasFromToArray, this.resolvedProperty = a) : Array.isArray(a) ? (l = this.BindingType.EntireArray, this.resolvedProperty = a) : this.propertyName = i;
          this.getValue = this.GetterByBindingType[l], this.setValue = this.SetterByBindingTypeAndVersioning[l][o];
        }
        unbind() {
          this.node = null, this.getValue = this._getValue_unbound, this.setValue = this._setValue_unbound;
        }
      };
      ue.Composite = Jh;
      ue.prototype.BindingType = { Direct: 0, EntireArray: 1, ArrayElement: 2, HasFromToArray: 3 };
      ue.prototype.Versioning = { None: 0, NeedsUpdate: 1, MatrixWorldNeedsUpdate: 2 };
      ue.prototype.GetterByBindingType = [ue.prototype._getValue_direct, ue.prototype._getValue_array, ue.prototype._getValue_arrayElement, ue.prototype._getValue_toArray];
      ue.prototype.SetterByBindingTypeAndVersioning = [[ue.prototype._setValue_direct, ue.prototype._setValue_direct_setNeedsUpdate, ue.prototype._setValue_direct_setMatrixWorldNeedsUpdate], [ue.prototype._setValue_array, ue.prototype._setValue_array_setNeedsUpdate, ue.prototype._setValue_array_setMatrixWorldNeedsUpdate], [ue.prototype._setValue_arrayElement, ue.prototype._setValue_arrayElement_setNeedsUpdate, ue.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate], [ue.prototype._setValue_fromArray, ue.prototype._setValue_fromArray_setNeedsUpdate, ue.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];
      u0 = new Float32Array(1);
      Ff = new Wt();
      ou = (_a7 = class {
        constructor(t, e, n, i) {
          this.elements = [1, 0, 0, 1], t !== void 0 && this.set(t, e, n, i);
        }
        identity() {
          return this.set(1, 0, 0, 1), this;
        }
        fromArray(t, e = 0) {
          for (let n = 0; n < 4; n++) this.elements[n] = t[n + e];
          return this;
        }
        set(t, e, n, i) {
          let r = this.elements;
          return r[0] = t, r[2] = e, r[1] = n, r[3] = i, this;
        }
      }, _a7.prototype.isMatrix2 = true, _a7);
      Bf = new tt();
      zf = new C();
      eo = new C();
      vs = new C();
      ys = new C();
      ah = new C();
      f0 = new C();
      p0 = new C();
      kf = new C();
      pi = new C();
      no = new Wt();
      oh = new Wt();
      m0 = new C();
      Vf = new bt();
      Gf = new bt();
      Hf = new C();
      io = new C();
      Wf = new C();
      so = new C();
      Te = new Bs();
      ro = new Be();
      Xf = new C();
      Qn = g0();
      typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: { revision: "188" } }));
      typeof window < "u" && (window.__THREE__ ? gt("WARNING: Multiple instances of Three.js being imported.") : window.__THREE__ = "188");
      T0 = `#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`;
      A0 = `#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`;
      E0 = `#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`;
      w0 = `#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`;
      R0 = `#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`;
      C0 = `#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`;
      I0 = `#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`;
      P0 = `#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`;
      L0 = `#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`;
      D0 = `#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`;
      N0 = `vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`;
      U0 = `vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`;
      F0 = `float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`;
      O0 = `#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`;
      B0 = `#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`;
      z0 = `#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`;
      k0 = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`;
      V0 = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`;
      G0 = `#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`;
      H0 = `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`;
      W0 = `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`;
      X0 = `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`;
      q0 = `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`;
      Y0 = `#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`;
      Z0 = `vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`;
      J0 = `#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`;
      $0 = `#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`;
      K0 = `#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`;
      Q0 = `#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`;
      j0 = "gl_FragColor = linearToOutputTexel( gl_FragColor );";
      tx = `vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`;
      ex = `#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`;
      nx = `#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`;
      ix = `#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`;
      sx = `#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`;
      rx = `#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`;
      ax = `#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`;
      ox = `#ifdef USE_FOG
	varying float vFogDepth;
#endif`;
      lx = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
      cx = `#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`;
      hx = `#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`;
      ux = `#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`;
      dx = `LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`;
      fx = `varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`;
      px = `uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`;
      mx = `#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`;
      gx = `ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`;
      _x = `varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`;
      xx = `BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`;
      vx = `varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`;
      yx = `PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`;
      Mx = `uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`;
      Sx = `
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`;
      bx = `#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`;
      Tx = `#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`;
      Ax = `#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`;
      Ex = `#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`;
      wx = `#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`;
      Rx = `#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`;
      Cx = `#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`;
      Ix = `#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`;
      Px = `#ifdef USE_MAP
	uniform sampler2D map;
#endif`;
      Lx = `#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`;
      Dx = `#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`;
      Nx = `float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`;
      Ux = `#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`;
      Fx = `#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`;
      Ox = `#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`;
      Bx = `#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`;
      zx = `#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`;
      kx = `#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`;
      Vx = `float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`;
      Gx = `#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`;
      Hx = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`;
      Wx = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`;
      Xx = `#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`;
      qx = `#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`;
      Yx = `#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`;
      Zx = `#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`;
      Jx = `#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`;
      $x = `#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`;
      Kx = `#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`;
      Qx = `vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`;
      jx = `#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`;
      tv = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`;
      ev = `#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`;
      nv = `#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`;
      iv = `float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`;
      sv = `#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`;
      rv = `#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`;
      av = `#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`;
      ov = `#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`;
      lv = `float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`;
      cv = `#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`;
      hv = `#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`;
      uv2 = `#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`;
      dv = `#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`;
      fv = `float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`;
      pv = `#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`;
      mv = `#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`;
      gv = `#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`;
      _v = `#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`;
      xv = `#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`;
      vv = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`;
      yv = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`;
      Mv = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`;
      Sv = `#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;
      bv = `varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`;
      Tv = `uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
      Av = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`;
      Ev = `uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
      wv = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`;
      Rv = `uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
      Cv = `#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`;
      Iv = `#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`;
      Pv = `#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`;
      Lv = `#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`;
      Dv = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`;
      Nv = `uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
      Uv = `uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`;
      Fv = `uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`;
      Ov = `#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`;
      Bv = `uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      zv = `#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`;
      kv = `#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      Vv = `#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`;
      Gv = `#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      Hv = `#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`;
      Wv = `#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`;
      Xv = `#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`;
      qv = `#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      Yv = `#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`;
      Zv = `#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      Jv = `#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`;
      $v = `#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      Kv = `uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`;
      Qv = `uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`;
      jv = `#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`;
      ty = `uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`;
      ey = `uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`;
      ny = `uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`;
      Kt = { alphahash_fragment: T0, alphahash_pars_fragment: A0, alphamap_fragment: E0, alphamap_pars_fragment: w0, alphatest_fragment: R0, alphatest_pars_fragment: C0, aomap_fragment: I0, aomap_pars_fragment: P0, batching_pars_vertex: L0, batching_vertex: D0, begin_vertex: N0, beginnormal_vertex: U0, bsdfs: F0, iridescence_fragment: O0, bumpmap_pars_fragment: B0, clipping_planes_fragment: z0, clipping_planes_pars_fragment: k0, clipping_planes_pars_vertex: V0, clipping_planes_vertex: G0, color_fragment: H0, color_pars_fragment: W0, color_pars_vertex: X0, color_vertex: q0, common: Y0, defaultnormal_vertex: Z0, displacementmap_pars_vertex: J0, displacementmap_vertex: $0, emissivemap_fragment: K0, emissivemap_pars_fragment: Q0, colorspace_fragment: j0, colorspace_pars_fragment: tx, envmap_fragment: ex, envmap_common_pars_fragment: nx, envmap_pars_fragment: ix, envmap_pars_vertex: sx, envmap_physical_pars_fragment: mx, envmap_vertex: rx, fog_vertex: ax, fog_pars_vertex: ox, fog_fragment: lx, fog_pars_fragment: cx, gradientmap_pars_fragment: hx, lightmap_pars_fragment: ux, lights_lambert_fragment: dx, lights_lambert_pars_fragment: fx, lights_pars_begin: px, lights_toon_fragment: gx, lights_toon_pars_fragment: _x, lights_phong_fragment: xx, lights_phong_pars_fragment: vx, lights_physical_fragment: yx, lights_physical_pars_fragment: Mx, lights_fragment_begin: Sx, lights_fragment_maps: bx, lights_fragment_end: Tx, lightprobes_pars_fragment: Ax, logdepthbuf_fragment: Ex, logdepthbuf_pars_fragment: wx, logdepthbuf_pars_vertex: Rx, logdepthbuf_vertex: Cx, map_fragment: Ix, map_pars_fragment: Px, map_particle_fragment: Lx, map_particle_pars_fragment: Dx, metalnessmap_fragment: Nx, metalnessmap_pars_fragment: Ux, morphinstance_vertex: Fx, morphcolor_vertex: Ox, morphnormal_vertex: Bx, morphtarget_pars_vertex: zx, morphtarget_vertex: kx, normal_fragment_begin: Vx, normal_fragment_maps: Gx, normal_pars_fragment: Hx, normal_pars_vertex: Wx, normal_vertex: Xx, normalmap_pars_fragment: qx, clearcoat_normal_fragment_begin: Yx, clearcoat_normal_fragment_maps: Zx, clearcoat_pars_fragment: Jx, iridescence_pars_fragment: $x, opaque_fragment: Kx, packing: Qx, premultiplied_alpha_fragment: jx, project_vertex: tv, dithering_fragment: ev, dithering_pars_fragment: nv, roughnessmap_fragment: iv, roughnessmap_pars_fragment: sv, shadowmap_pars_fragment: rv, shadowmap_pars_vertex: av, shadowmap_vertex: ov, shadowmask_pars_fragment: lv, skinbase_vertex: cv, skinning_pars_vertex: hv, skinning_vertex: uv2, skinnormal_vertex: dv, specularmap_fragment: fv, specularmap_pars_fragment: pv, tonemapping_fragment: mv, tonemapping_pars_fragment: gv, transmission_fragment: _v, transmission_pars_fragment: xv, uv_pars_fragment: vv, uv_pars_vertex: yv, uv_vertex: Mv, worldpos_vertex: Sv, background_vert: bv, background_frag: Tv, backgroundCube_vert: Av, backgroundCube_frag: Ev, cube_vert: wv, cube_frag: Rv, depth_vert: Cv, depth_frag: Iv, distance_vert: Pv, distance_frag: Lv, equirect_vert: Dv, equirect_frag: Nv, linedashed_vert: Uv, linedashed_frag: Fv, meshbasic_vert: Ov, meshbasic_frag: Bv, meshlambert_vert: zv, meshlambert_frag: kv, meshmatcap_vert: Vv, meshmatcap_frag: Gv, meshnormal_vert: Hv, meshnormal_frag: Wv, meshphong_vert: Xv, meshphong_frag: qv, meshphysical_vert: Yv, meshphysical_frag: Zv, meshtoon_vert: Jv, meshtoon_frag: $v, points_vert: Kv, points_frag: Qv, shadow_vert: jv, shadow_frag: ty, sprite_vert: ey, sprite_frag: ny };
      ha = class extends Qe {
        constructor(t = 1, e = {}) {
          super(t, t, e), this.isWebGLCubeRenderTarget = true;
          let n = { width: t, height: t, depth: 1 }, i = [n, n, n, n, n, n];
          this.texture = new Wi(i), this._setTextureOptions(e), this.texture.isRenderTargetTexture = true;
        }
        fromEquirectangularTexture(t, e) {
          this.texture.type = e.type, this.texture.colorSpace = e.colorSpace, this.texture.generateMipmaps = e.generateMipmaps, this.texture.minFilter = e.minFilter, this.texture.magFilter = e.magFilter;
          let n = { uniforms: { tEquirect: { value: null } }, vertexShader: `

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`, fragmentShader: `

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			` }, i = new Xi(5, 5, 5), r = new Rn({ name: "CubemapFromEquirect", uniforms: ts(n.uniforms), vertexShader: n.vertexShader, fragmentShader: n.fragmentShader, side: je, blending: Ki });
          r.uniforms.tEquirect.value = e;
          let a = new Ie(i, r), o = e.minFilter;
          return e.minFilter === ai && (e.minFilter = Me), new ks(1, 10, this).update(t, a), e.minFilter = o, a.geometry.dispose(), a.material.dispose(), this;
        }
        clear(t, e = true, n = true, i = true) {
          let r = t.getRenderTarget();
          for (let a = 0; a < 6; a++) t.setRenderTarget(this, a), t.clear(e, n, i);
          t.setRenderTarget(r);
        }
      };
      xc = class {
        constructor(t, e) {
          this._renderer = t, this._name = e, this._cubeCamera = new ks(1, 10, null), this._boxMesh = new Ie(new Xi(5, 5, 5), null), this._cubemapMaterial = null, this._equirectMaterial = null;
        }
        fromTexture(t, e) {
          let n;
          return t.mapping === In || t.mapping === ri ? (this._cubemapMaterial === null && (this._cubemapMaterial = Yp(this._name)), n = this._cubemapMaterial, n.uniforms.flipEnvMap.value = t.isRenderTargetTexture === false ? -1 : 1) : (this._equirectMaterial === null && (this._equirectMaterial = qp(this._name)), n = this._equirectMaterial), n.uniforms.envMap.value = t, this.render(e, 0, n), e;
        }
        render(t, e, n) {
          let i = this._boxMesh, r = this._cubeCamera;
          i.material = n, r.renderTarget = t, r.activeMipmapLevel = e;
          let a = t.width >> e;
          t.viewport.set(0, 0, a, a), r.update(this._renderer, i), t.viewport.set(0, 0, t.width, t.height);
        }
        compileCubemapShader() {
          this._cubemapMaterial === null && (this._cubemapMaterial = Yp(this._name), this._compileMaterial(this._cubemapMaterial));
        }
        compileEquirectangularShader() {
          this._equirectMaterial === null && (this._equirectMaterial = qp(this._name), this._compileMaterial(this._equirectMaterial));
        }
        dispose() {
          this._cubemapMaterial !== null && this._cubemapMaterial.dispose(), this._equirectMaterial !== null && this._equirectMaterial.dispose(), this._boxMesh.geometry.dispose();
        }
        _compileMaterial(t) {
          this._boxMesh.material = t, this._renderer.compile(this._boxMesh, this._cubeCamera.children[0]);
        }
      };
      iy = 256;
      Zp = 256;
      sy = 512;
      ad = class {
        constructor(t) {
          this._cubeMapGenerator = new xc(t, "BackgroundBlur"), this._sourceTarget = null, this._blurMaterial = null;
        }
        fromTexture(t, e, n = null) {
          let i = e * 9 - 1, r = (i < 0 ? Math.max(i + 1, 0) : Math.pow(2, i)) / 64, a = Math.min(Math.max(oa(6 / r), 16), iy), o = Math.min(2 * a, Zp), l = 2 / o, c = 2 / a, h = Math.max(Math.sqrt(Math.max(r * r - c * c / 3 - l * l / 6, 0)), 0.25 * c);
          n !== null && n.width !== a && (n.dispose(), n = null), n === null && (n = vc(a, false, false), n.texture.minFilter = Me);
          let d = this._getSourceTarget(t);
          this._blurMaterial === null && (this._blurMaterial = ry());
          let u = this._blurMaterial.uniforms;
          return u.envMap.value = d.texture, u.falloff.value = -0.5 / (h * h), u.level.value = Math.log2(d.width / o), u.sourceSize.value = o, u.radius.value = a > 16 ? Math.ceil(4 * h / l) : 0, this._cubeMapGenerator.render(n, 0, this._blurMaterial), n;
        }
        dispose() {
          this._sourceTarget !== null && this._sourceTarget.dispose(), this._blurMaterial !== null && this._blurMaterial.dispose(), this._cubeMapGenerator.dispose();
        }
        _getSourceTarget(t) {
          let e = t.image, i = t.mapping === In || t.mapping === ri ? e[0].width || e[0].image.width : e.width / 8, r = Math.min(Math.max(oa(i), Zp), sy);
          return this._sourceTarget !== null && this._sourceTarget.width !== r && (this._sourceTarget.dispose(), this._sourceTarget = null), this._sourceTarget === null && (this._sourceTarget = vc(r, true, false)), this._cubeMapGenerator.fromTexture(t, this._sourceTarget), this._sourceTarget;
        }
      };
      Mt = { common: { diffuse: { value: new bt(16777215) }, opacity: { value: 1 }, map: { value: null }, mapTransform: { value: new Xt() }, alphaMap: { value: null }, alphaMapTransform: { value: new Xt() }, alphaTest: { value: 0 } }, specularmap: { specularMap: { value: null }, specularMapTransform: { value: new Xt() } }, envmap: { envMap: { value: null }, envMapRotation: { value: new Xt() }, reflectivity: { value: 1 }, ior: { value: 1.5 }, refractionRatio: { value: 0.98 }, dfgLUT: { value: null } }, aomap: { aoMap: { value: null }, aoMapIntensity: { value: 1 }, aoMapTransform: { value: new Xt() } }, lightmap: { lightMap: { value: null }, lightMapIntensity: { value: 1 }, lightMapTransform: { value: new Xt() } }, bumpmap: { bumpMap: { value: null }, bumpMapTransform: { value: new Xt() }, bumpScale: { value: 1 } }, normalmap: { normalMap: { value: null }, normalMapTransform: { value: new Xt() }, normalScale: { value: new tt(1, 1) } }, displacementmap: { displacementMap: { value: null }, displacementMapTransform: { value: new Xt() }, displacementScale: { value: 1 }, displacementBias: { value: 0 } }, emissivemap: { emissiveMap: { value: null }, emissiveMapTransform: { value: new Xt() } }, metalnessmap: { metalnessMap: { value: null }, metalnessMapTransform: { value: new Xt() } }, roughnessmap: { roughnessMap: { value: null }, roughnessMapTransform: { value: new Xt() } }, gradientmap: { gradientMap: { value: null } }, fog: { fogDensity: { value: 25e-5 }, fogNear: { value: 1 }, fogFar: { value: 2e3 }, fogColor: { value: new bt(16777215) } }, lights: { ambientLightColor: { value: [] }, sunLights: { value: [], properties: { direction: {}, color: {} } }, sunLightShadows: { value: [], properties: { shadowIntensity: 1, shadowBias: {}, shadowNormalBias: {}, shadowRadius: {}, shadowMapSize: {} } }, sunShadowMatrix: { value: [] }, sunShadowCascade: { value: [] }, directionalLights: { value: [], properties: { direction: {}, color: {} } }, directionalLightShadows: { value: [], properties: { shadowIntensity: 1, shadowBias: {}, shadowNormalBias: {}, shadowRadius: {}, shadowMapSize: {} } }, directionalShadowMatrix: { value: [] }, spotLights: { value: [], properties: { color: {}, position: {}, direction: {}, distance: {}, coneCos: {}, penumbraCos: {}, decay: {} } }, spotLightShadows: { value: [], properties: { shadowIntensity: 1, shadowBias: {}, shadowNormalBias: {}, shadowRadius: {}, shadowMapSize: {} } }, spotLightMap: { value: [] }, spotLightMatrix: { value: [] }, pointLights: { value: [], properties: { color: {}, position: {}, decay: {}, distance: {} } }, pointLightShadows: { value: [], properties: { shadowIntensity: 1, shadowBias: {}, shadowNormalBias: {}, shadowRadius: {}, shadowMapSize: {}, shadowCameraNear: {}, shadowCameraFar: {} } }, pointShadowMatrix: { value: [] }, hemisphereLights: { value: [], properties: { direction: {}, skyColor: {}, groundColor: {} } }, rectAreaLights: { value: [], properties: { color: {}, position: {}, width: {}, height: {} } }, ltc_1: { value: null }, ltc_2: { value: null }, probesSH: { value: [] }, probesMin: { value: [] }, probesMax: { value: [] }, probesResolution: { value: [] }, probesIntensity: { value: [] } }, points: { diffuse: { value: new bt(16777215) }, opacity: { value: 1 }, size: { value: 1 }, scale: { value: 1 }, map: { value: null }, alphaMap: { value: null }, alphaMapTransform: { value: new Xt() }, alphaTest: { value: 0 }, uvTransform: { value: new Xt() } }, sprite: { diffuse: { value: new bt(16777215) }, opacity: { value: 1 }, center: { value: new tt(0.5, 0.5) }, rotation: { value: 0 }, map: { value: null }, mapTransform: { value: new Xt() }, alphaMap: { value: null }, alphaMapTransform: { value: new Xt() }, alphaTest: { value: 0 } } };
      Xn = { basic: { uniforms: Je([Mt.common, Mt.specularmap, Mt.envmap, Mt.aomap, Mt.lightmap, Mt.fog]), vertexShader: Kt.meshbasic_vert, fragmentShader: Kt.meshbasic_frag }, lambert: { uniforms: Je([Mt.common, Mt.specularmap, Mt.envmap, Mt.aomap, Mt.lightmap, Mt.emissivemap, Mt.bumpmap, Mt.normalmap, Mt.displacementmap, Mt.fog, Mt.lights, { emissive: { value: new bt(0) }, envMapIntensity: { value: 1 } }]), vertexShader: Kt.meshlambert_vert, fragmentShader: Kt.meshlambert_frag }, phong: { uniforms: Je([Mt.common, Mt.specularmap, Mt.envmap, Mt.aomap, Mt.lightmap, Mt.emissivemap, Mt.bumpmap, Mt.normalmap, Mt.displacementmap, Mt.fog, Mt.lights, { emissive: { value: new bt(0) }, specular: { value: new bt(1118481) }, shininess: { value: 30 }, envMapIntensity: { value: 1 } }]), vertexShader: Kt.meshphong_vert, fragmentShader: Kt.meshphong_frag }, standard: { uniforms: Je([Mt.common, Mt.envmap, Mt.aomap, Mt.lightmap, Mt.emissivemap, Mt.bumpmap, Mt.normalmap, Mt.displacementmap, Mt.roughnessmap, Mt.metalnessmap, Mt.fog, Mt.lights, { emissive: { value: new bt(0) }, roughness: { value: 1 }, metalness: { value: 0 }, envMapIntensity: { value: 1 } }]), vertexShader: Kt.meshphysical_vert, fragmentShader: Kt.meshphysical_frag }, toon: { uniforms: Je([Mt.common, Mt.aomap, Mt.lightmap, Mt.emissivemap, Mt.bumpmap, Mt.normalmap, Mt.displacementmap, Mt.gradientmap, Mt.fog, Mt.lights, { emissive: { value: new bt(0) } }]), vertexShader: Kt.meshtoon_vert, fragmentShader: Kt.meshtoon_frag }, matcap: { uniforms: Je([Mt.common, Mt.bumpmap, Mt.normalmap, Mt.displacementmap, Mt.fog, { matcap: { value: null } }]), vertexShader: Kt.meshmatcap_vert, fragmentShader: Kt.meshmatcap_frag }, points: { uniforms: Je([Mt.points, Mt.fog]), vertexShader: Kt.points_vert, fragmentShader: Kt.points_frag }, dashed: { uniforms: Je([Mt.common, Mt.fog, { scale: { value: 1 }, dashSize: { value: 1 }, totalSize: { value: 2 } }]), vertexShader: Kt.linedashed_vert, fragmentShader: Kt.linedashed_frag }, depth: { uniforms: Je([Mt.common, Mt.displacementmap]), vertexShader: Kt.depth_vert, fragmentShader: Kt.depth_frag }, normal: { uniforms: Je([Mt.common, Mt.bumpmap, Mt.normalmap, Mt.displacementmap, { opacity: { value: 1 } }]), vertexShader: Kt.meshnormal_vert, fragmentShader: Kt.meshnormal_frag }, sprite: { uniforms: Je([Mt.sprite, Mt.fog]), vertexShader: Kt.sprite_vert, fragmentShader: Kt.sprite_frag }, background: { uniforms: { uvTransform: { value: new Xt() }, t2D: { value: null }, backgroundIntensity: { value: 1 } }, vertexShader: Kt.background_vert, fragmentShader: Kt.background_frag }, backgroundCube: { uniforms: { envMap: { value: null }, backgroundBlurriness: { value: 0 }, backgroundIntensity: { value: 1 }, backgroundRotation: { value: new Xt() } }, vertexShader: Kt.backgroundCube_vert, fragmentShader: Kt.backgroundCube_frag }, cube: { uniforms: { tCube: { value: null }, tFlip: { value: -1 }, opacity: { value: 1 } }, vertexShader: Kt.cube_vert, fragmentShader: Kt.cube_frag }, equirect: { uniforms: { tEquirect: { value: null } }, vertexShader: Kt.equirect_vert, fragmentShader: Kt.equirect_frag }, distance: { uniforms: Je([Mt.common, Mt.displacementmap, { referencePosition: { value: new C() }, nearDistance: { value: 1 }, farDistance: { value: 1e3 } }]), vertexShader: Kt.distance_vert, fragmentShader: Kt.distance_frag }, shadow: { uniforms: Je([Mt.lights, Mt.fog, { color: { value: new bt(0) }, opacity: { value: 1 } }]), vertexShader: Kt.shadow_vert, fragmentShader: Kt.shadow_frag } };
      Xn.physical = { uniforms: Je([Xn.standard.uniforms, { clearcoat: { value: 0 }, clearcoatMap: { value: null }, clearcoatMapTransform: { value: new Xt() }, clearcoatNormalMap: { value: null }, clearcoatNormalMapTransform: { value: new Xt() }, clearcoatNormalScale: { value: new tt(1, 1) }, clearcoatRoughness: { value: 0 }, clearcoatRoughnessMap: { value: null }, clearcoatRoughnessMapTransform: { value: new Xt() }, diffuseRoughness: { value: 0 }, diffuseRoughnessMap: { value: null }, diffuseRoughnessMapTransform: { value: new Xt() }, dispersion: { value: 0 }, retroreflectivity: { value: 0 }, iridescence: { value: 0 }, iridescenceMap: { value: null }, iridescenceMapTransform: { value: new Xt() }, iridescenceIOR: { value: 1.3 }, iridescenceThicknessMinimum: { value: 100 }, iridescenceThicknessMaximum: { value: 400 }, iridescenceThicknessMap: { value: null }, iridescenceThicknessMapTransform: { value: new Xt() }, sheen: { value: 0 }, sheenColor: { value: new bt(0) }, sheenColorMap: { value: null }, sheenColorMapTransform: { value: new Xt() }, sheenRoughness: { value: 1 }, sheenRoughnessMap: { value: null }, sheenRoughnessMapTransform: { value: new Xt() }, transmission: { value: 0 }, transmissionMap: { value: null }, transmissionMapTransform: { value: new Xt() }, transmissionSamplerSize: { value: new tt() }, transmissionSamplerMap: { value: null }, thickness: { value: 0 }, thicknessMap: { value: null }, thicknessMapTransform: { value: new Xt() }, attenuationDistance: { value: 0 }, attenuationColor: { value: new bt(0) }, specularColor: { value: new bt(1, 1, 1) }, specularColorMap: { value: null }, specularColorMapTransform: { value: new Xt() }, specularIntensity: { value: 1 }, specularIntensityMap: { value: null }, specularIntensityMapTransform: { value: new Xt() }, anisotropyVector: { value: new tt() }, anisotropyMap: { value: null }, anisotropyMapTransform: { value: new Xt() } }]), vertexShader: Kt.meshphysical_vert, fragmentShader: Kt.meshphysical_frag };
      gc = { r: 0, b: 0, g: 0 };
      ay = new Wt();
      mm = new Xt();
      mm.set(-1, 0, 0, 0, 1, 0, 0, 0, 1);
      Jp = 256;
      dy = 3;
      fy = 20;
      gm = 256;
      _m = 16;
      py = 3;
      my = new C();
      gy = new bt();
      yc = class s28 {
        constructor(t) {
          this._renderer = t, this._cubeSize = 0, this._sourceTarget = null, this._cubeMapGenerator = new xc(t, "PMREM"), this._blurMaterial = null, this._ggxMaterial = null, this._integrationMaterial = null;
        }
        fromScene(t, e = 0, n = 0.1, i = 100, r = {}) {
          let { size: a = 256, position: o = my } = r, l = this._renderer;
          this._setSize(a);
          let c = this._allocateTarget(), h = this._getSourceTarget(true);
          e > 0 && (h.texture.mipmapsAutoUpdate = false);
          let d = l.autoClear, u = l.autoClearColor, f = l.autoClearDepth, p = l.autoClearStencil, x = t.background;
          l.autoClear = true, l.autoClearColor = true, l.autoClearDepth = true, l.autoClearStencil = true, x === null && (t.background = l.getClearColor(gy));
          let m = new ks(n, i, h);
          return m.position.copy(o), m.update(l, t), l.autoClear = d, l.autoClearColor = u, l.autoClearDepth = f, l.autoClearStencil = p, t.background = x, e > 0 && (h.texture.mipmapsAutoUpdate = true, this._blur(c, e)), this._applyPMREM(c), c;
        }
        fromEquirectangular(t, e = null) {
          return this._fromTexture(t, e);
        }
        fromCubemap(t, e = null) {
          return this._fromTexture(t, e);
        }
        compileCubemapShader() {
          this._cubeMapGenerator.compileCubemapShader();
        }
        compileEquirectangularShader() {
          this._cubeMapGenerator.compileEquirectangularShader();
        }
        dispose() {
          this._sourceTarget !== null && this._sourceTarget.dispose(), this._blurMaterial !== null && this._blurMaterial.dispose(), this._ggxMaterial !== null && this._ggxMaterial.dispose(), this._integrationMaterial !== null && this._integrationMaterial.dispose(), this._cubeMapGenerator.dispose();
        }
        static lodToRoughness(t, e) {
          return e > 0 ? 1 - Math.sqrt(1 - t / e) : 0;
        }
        _setSize(t) {
          this._cubeSize = Math.max(Jp, oa(t));
        }
        _fromTexture(t, e) {
          t.mapping === In || t.mapping === ri ? this._setSize(t.image.length === 0 ? Jp : t.image[0].width || t.image[0].image.width) : this._setSize(t.image.width / 4);
          let n = e || this._allocateTarget();
          return this._cubeMapGenerator.fromTexture(t, this._getSourceTarget()), this._applyPMREM(n), n;
        }
        _allocateTarget() {
          let t = this._cubeSize, e = vc(t, false, false), n = Math.log2(t) - dy;
          for (let i = 0; i <= n; i++) e.texture.mipmaps.push({ width: t >> i, height: t >> i });
          return e.texture.name = "PMREM", e.texture.isPMREMTexture = true, e;
        }
        _getSourceTarget(t = false) {
          let e = this._cubeSize, n = this._sourceTarget;
          return (n === null || n.width !== e || t && n.depthBuffer === false) && (n !== null && n.dispose(), this._sourceTarget = vc(e, true, t)), this._sourceTarget;
        }
        _applyPMREM(t) {
          this._ggxMaterial === null && (this._ggxMaterial = _y(), this._integrationMaterial = xy());
          let e = this._cubeSize, n = t.texture.mipmaps.length - 1, i = this._ggxMaterial.uniforms;
          i.envMap.value = this._sourceTarget.texture;
          let r = this._integrationMaterial.uniforms;
          r.envMap.value = this._sourceTarget.texture, r.sourceLod.value = Math.log2(e / _m);
          for (let a = 0; a <= n; a++) {
            let o = s28.lodToRoughness(a, n);
            if (a > n - py) r.roughness.value = o, this._cubeMapGenerator.render(t, a, this._integrationMaterial);
            else {
              let l = o > 0 ? Math.log2(e) + 0.5 * Math.log2(6 / (gm * Math.pow(o, 4))) + 0.5 : 0;
              i.roughness.value = o, i.lodBias.value = l, this._cubeMapGenerator.render(t, a, this._ggxMaterial);
            }
          }
        }
        _blur(t, e) {
          this._blurMaterial === null && (this._blurMaterial = vy());
          let n = this._blurMaterial, i = n.uniforms, r = this._sourceTarget;
          i.sigma.value = Math.min(e, Math.PI) / Math.SQRT2, i.envMap.value = r.texture, this._cubeMapGenerator.render(t, 0, n), i.envMap.value = t.texture, this._cubeMapGenerator.render(r, 0, n);
        }
      };
      wy = { [Lu]: "LINEAR_TONE_MAPPING", [Du]: "REINHARD_TONE_MAPPING", [Nu]: "CINEON_TONE_MAPPING", [Uu]: "ACES_FILMIC_TONE_MAPPING", [Ou]: "AGX_TONE_MAPPING", [Bu]: "NEUTRAL_TONE_MAPPING", [Fu]: "CUSTOM_TONE_MAPPING" };
      xm = new Ee();
      vm = new ni(1, 1);
      ym = new Er(1);
      Mm = new Es();
      Sm = new ws();
      bm = new Wi();
      $p = [];
      Kp = [];
      Qp = new Float32Array(16);
      jp = new Float32Array(9);
      tm = new Float32Array(4);
      od = class {
        constructor(t, e, n) {
          this.id = t, this.addr = n, this.cache = [], this.type = e.type, this.setValue = Zy(e.type);
        }
      };
      ld = class {
        constructor(t, e, n) {
          this.id = t, this.addr = n, this.cache = [], this.type = e.type, this.size = e.size, this.setValue = pM(e.type);
        }
      };
      cd = class {
        constructor(t) {
          this.id = t, this.seq = [], this.map = {};
        }
        setValue(t, e, n) {
          let i = this.seq;
          for (let r = 0, a = i.length; r !== a; ++r) {
            let o = i[r];
            o.setValue(t, e[o.id], n);
          }
        }
      };
      sd = /(\w+)(\])?(\[|\.)?/g;
      qs = class {
        constructor(t, e) {
          this.seq = [], this.map = {};
          let n = t.getProgramParameter(e, t.ACTIVE_UNIFORMS);
          for (let a = 0; a < n; ++a) {
            let o = t.getActiveUniform(e, a), l = t.getUniformLocation(e, o.name);
            mM(o, l, this);
          }
          let i = [], r = [];
          for (let a of this.seq) a.type === t.SAMPLER_2D_SHADOW || a.type === t.SAMPLER_CUBE_SHADOW || a.type === t.SAMPLER_2D_ARRAY_SHADOW ? i.push(a) : r.push(a);
          i.length > 0 && (this.seq = i.concat(r));
        }
        setValue(t, e, n, i) {
          let r = this.map[e];
          r !== void 0 && r.setValue(t, n, i);
        }
        setOptional(t, e, n) {
          let i = e[n];
          i !== void 0 && this.setValue(t, n, i);
        }
        static upload(t, e, n, i) {
          for (let r = 0, a = e.length; r !== a; ++r) {
            let o = e[r], l = n[o.id];
            l.needsUpdate !== false && o.setValue(t, l.value, i);
          }
        }
        static seqWithValue(t, e) {
          let n = [];
          for (let i = 0, r = t.length; i !== r; ++i) {
            let a = t[i];
            a.id in e && n.push(a);
          }
          return n;
        }
      };
      gM = 37297;
      _M = 0;
      im = new Xt();
      MM = { [Lu]: "Linear", [Du]: "Reinhard", [Nu]: "Cineon", [Uu]: "ACESFilmic", [Ou]: "AgX", [Bu]: "Neutral", [Fu]: "Custom" };
      _c = new C();
      wM = /^[ \t]*#include +<([\w\d./]+)>/gm;
      CM = /#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;
      PM = { [Kr]: "SHADOWMAP_TYPE_PCF", [Vs]: "SHADOWMAP_TYPE_VSM" };
      DM = { [ri]: "ENVMAP_MODE_REFRACTION" };
      UM = { [Qr]: "ENVMAP_BLENDING_MULTIPLY", [pp]: "ENVMAP_BLENDING_MIX", [mp]: "ENVMAP_BLENDING_ADD" };
      BM = 0;
      ud = class {
        constructor() {
          this.shaderCache = /* @__PURE__ */ new Map(), this.materialCache = /* @__PURE__ */ new Map();
        }
        update(t, e, n) {
          let i = this._getShaderCacheForMaterial(t);
          return i.has(e) === false && (i.add(e), e.usedTimes++), i.has(n) === false && (i.add(n), n.usedTimes++), this;
        }
        remove(t) {
          let e = this.materialCache.get(t);
          for (let n of e) n.usedTimes--, n.usedTimes === 0 && this.shaderCache.delete(n.code);
          return this.materialCache.delete(t), this;
        }
        getVertexShaderStage(t) {
          return this._getShaderStage(t.vertexShader);
        }
        getFragmentShaderStage(t) {
          return this._getShaderStage(t.fragmentShader);
        }
        dispose() {
          this.shaderCache.clear(), this.materialCache.clear();
        }
        _getShaderCacheForMaterial(t) {
          let e = this.materialCache, n = e.get(t);
          return n === void 0 && (n = /* @__PURE__ */ new Set(), e.set(t, n)), n;
        }
        _getShaderStage(t) {
          let e = this.shaderCache, n = e.get(t);
          return n === void 0 && (n = new dd(t), e.set(t, n)), n;
        }
      };
      dd = class {
        constructor(t) {
          this.id = BM++, this.code = t, this.usedTimes = 0;
        }
      };
      qM = 0;
      $M = `void main() {
	gl_Position = vec4( position, 1.0 );
}`;
      KM = `uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`;
      QM = [new C(1, 0, 0), new C(-1, 0, 0), new C(0, 1, 0), new C(0, -1, 0), new C(0, 0, 1), new C(0, 0, -1)];
      jM = [new C(0, -1, 0), new C(0, -1, 0), new C(0, 0, 1), new C(0, 0, -1), new C(0, -1, 0), new C(0, -1, 0)];
      dm = new Wt();
      la = new C();
      rd = new C();
      sS = `
void main() {

	gl_Position = vec4( position, 1.0 );

}`;
      rS = `
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;
      fd = class {
        constructor() {
          this.texture = null, this.mesh = null, this.depthNear = 0, this.depthFar = 0;
        }
        init(t, e) {
          if (this.texture === null) {
            let n = new wr(t.texture);
            (t.depthNear !== e.depthNear || t.depthFar !== e.depthFar) && (this.depthNear = t.depthNear, this.depthFar = t.depthFar), this.texture = n;
          }
        }
        getMesh(t) {
          if (this.texture !== null && this.mesh === null) {
            let e = t.cameras[0].viewport, n = new Rn({ vertexShader: sS, fragmentShader: rS, uniforms: { depthColor: { value: this.texture }, depthWidth: { value: e.z }, depthHeight: { value: e.w } } });
            this.mesh = new Ie(new Ns(20, 20), n);
          }
          return this.mesh;
        }
        reset() {
          this.texture = null, this.mesh = null;
        }
        getDepthTexture() {
          return this.texture;
        }
      };
      pd = class extends un {
        constructor(t, e) {
          super();
          let n = this, i = null, r = 1, a = null, o = "local-floor", l = 1, c = null, h = null, d = null, u = null, f = null, p = null, x = typeof XRWebGLBinding < "u", m = new fd(), g = {}, v = e.getContextAttributes(), M = null, y = null, E = [], A = [], _ = new tt(), b = null, I = null, w = new Oe();
          w.viewport = new le();
          let L = new Oe();
          L.viewport = new le();
          let F = [w, L], U = new Sl(), O = null, G = null;
          this.cameraAutoUpdate = true, this.enabled = false, this.isPresenting = false, this.getController = function(Y) {
            let _t = E[Y];
            return _t === void 0 && (_t = new Cs(), E[Y] = _t), _t.getTargetRaySpace();
          }, this.getControllerGrip = function(Y) {
            let _t = E[Y];
            return _t === void 0 && (_t = new Cs(), E[Y] = _t), _t.getGripSpace();
          }, this.getHand = function(Y) {
            let _t = E[Y];
            return _t === void 0 && (_t = new Cs(), E[Y] = _t), _t.getHandSpace();
          };
          function q(Y) {
            let _t = A.indexOf(Y.inputSource);
            if (_t === -1) return;
            let wt = E[_t];
            wt !== void 0 && (wt.update(Y.inputSource, Y.frame, c || a), wt.dispatchEvent({ type: Y.type, data: Y.inputSource }));
          }
          function V() {
            i.removeEventListener("select", q), i.removeEventListener("selectstart", q), i.removeEventListener("selectend", q), i.removeEventListener("squeeze", q), i.removeEventListener("squeezestart", q), i.removeEventListener("squeezeend", q), i.removeEventListener("end", V), i.removeEventListener("inputsourceschange", Q);
            for (let Y = 0; Y < E.length; Y++) {
              let _t = A[Y];
              _t !== null && (A[Y] = null, E[Y].disconnect(_t));
            }
            O = null, G = null, m.reset();
            for (let Y in g) delete g[Y];
            if (t.setRenderTarget(M), f = null, u = null, d = null, i = null, y = null, qt.stop(), n.isPresenting = false, t.setPixelRatio(b), t.setSize(_.width, _.height, false), I !== null) {
              let Y = I.camera;
              Y.fov = I.fov, Y.zoom = I.zoom, Y.updateProjectionMatrix(), I = null;
            }
            n.dispatchEvent({ type: "sessionend" });
          }
          this.setFramebufferScaleFactor = function(Y) {
            r = Y, n.isPresenting === true && gt("WebXRManager: Cannot change framebuffer scale while presenting.");
          }, this.setReferenceSpaceType = function(Y) {
            o = Y, n.isPresenting === true && gt("WebXRManager: Cannot change reference space type while presenting.");
          }, this.getReferenceSpace = function() {
            return c || a;
          }, this.setReferenceSpace = function(Y) {
            c = Y;
          }, this.getBaseLayer = function() {
            return u !== null ? u : f;
          }, this.getBinding = function() {
            return d === null && x && (d = new XRWebGLBinding(i, e)), d;
          }, this.getFrame = function() {
            return p;
          }, this.getSession = function() {
            return i;
          }, this.setSession = async function(Y) {
            if (i = Y, i !== null) {
              if (M = t.getRenderTarget(), i.addEventListener("select", q), i.addEventListener("selectstart", q), i.addEventListener("selectend", q), i.addEventListener("squeeze", q), i.addEventListener("squeezestart", q), i.addEventListener("squeezeend", q), i.addEventListener("end", V), i.addEventListener("inputsourceschange", Q), v.xrCompatible !== true && await e.makeXRCompatible(), b = t.getPixelRatio(), t.getSize(_), x && "createProjectionLayer" in XRWebGLBinding.prototype) {
                let wt = null, Ft = null, xt = null;
                v.depth && (xt = v.stencil ? e.DEPTH24_STENCIL8 : e.DEPTH_COMPONENT24, wt = v.stencil ? Hn : Bn, Ft = v.stencil ? ji : gn);
                let Ot = { colorFormat: e.RGBA8, depthFormat: xt, scaleFactor: r };
                d = this.getBinding(), u = d.createProjectionLayer(Ot), i.updateRenderState({ layers: [u] }), t.setPixelRatio(1), t.setSize(u.textureWidth, u.textureHeight, false), y = new Qe(u.textureWidth, u.textureHeight, { format: rn, type: on, depthTexture: new ni(u.textureWidth, u.textureHeight, Ft, void 0, void 0, void 0, void 0, void 0, void 0, wt), stencilBuffer: v.stencil, colorSpace: t.outputColorSpace, samples: v.antialias ? 4 : 0, resolveDepthBuffer: u.ignoreDepthValues === false, resolveStencilBuffer: u.ignoreDepthValues === false, storeMultisampledDepthBuffer: u.ignoreDepthValues === false, storeMultisampledStencilBuffer: u.ignoreDepthValues === false });
              } else {
                let wt = { antialias: v.antialias, alpha: true, depth: v.depth, stencil: v.stencil, framebufferScaleFactor: r };
                f = new XRWebGLLayer(i, e, wt), i.updateRenderState({ baseLayer: f }), t.setPixelRatio(1), t.setSize(f.framebufferWidth, f.framebufferHeight, false), y = new Qe(f.framebufferWidth, f.framebufferHeight, { format: rn, type: on, colorSpace: t.outputColorSpace, stencilBuffer: v.stencil, resolveDepthBuffer: f.ignoreDepthValues === false, resolveStencilBuffer: f.ignoreDepthValues === false, storeMultisampledDepthBuffer: f.ignoreDepthValues === false, storeMultisampledStencilBuffer: f.ignoreDepthValues === false });
              }
              y.isXRRenderTarget = true, this.setFoveation(l), c = null, a = await i.requestReferenceSpace(o), qt.setContext(i), qt.start(), n.isPresenting = true, n.dispatchEvent({ type: "sessionstart" });
            }
          }, this.getEnvironmentBlendMode = function() {
            if (i !== null) return i.environmentBlendMode;
          }, this.getDepthTexture = function() {
            return m.getDepthTexture();
          };
          function Q(Y) {
            for (let _t = 0; _t < Y.removed.length; _t++) {
              let wt = Y.removed[_t], Ft = A.indexOf(wt);
              Ft >= 0 && (A[Ft] = null, E[Ft].disconnect(wt));
            }
            for (let _t = 0; _t < Y.added.length; _t++) {
              let wt = Y.added[_t], Ft = A.indexOf(wt);
              if (Ft === -1) {
                for (let Ot = 0; Ot < E.length; Ot++) if (Ot >= A.length) {
                  A.push(wt), Ft = Ot;
                  break;
                } else if (A[Ot] === null) {
                  A[Ot] = wt, Ft = Ot;
                  break;
                }
                if (Ft === -1) break;
              }
              let xt = E[Ft];
              xt && xt.connect(wt);
            }
          }
          function W(Y, _t) {
            _t === null ? Y.matrixWorld.copy(Y.matrix) : Y.matrixWorld.multiplyMatrices(_t.matrixWorld, Y.matrix), Y.matrixWorldInverse.copy(Y.matrixWorld).invert();
          }
          this.updateCamera = function(Y) {
            if (i === null) return;
            let _t = Y.near, wt = Y.far;
            m.texture !== null && (m.depthNear > 0 && (_t = m.depthNear), m.depthFar > 0 && (wt = m.depthFar)), U.near = L.near = w.near = _t, U.far = L.far = w.far = wt, (O !== U.near || G !== U.far) && (i.updateRenderState({ depthNear: U.near, depthFar: U.far }), O = U.near, G = U.far), U.layers.mask = Y.layers.mask | 6, w.layers.mask = U.layers.mask & -5, L.layers.mask = U.layers.mask & -3;
            let Ft = Y.parent, xt = U.cameras;
            W(U, Ft);
            for (let Ot = 0; Ot < xt.length; Ot++) W(xt[Ot], Ft);
            U.projectionMatrix.copy(w.projectionMatrix), U.projectionMatrixInverse.copy(w.projectionMatrixInverse), I === null && Y.isPerspectiveCamera && (I = { camera: Y, fov: Y.fov, zoom: Y.zoom }), j(Y, U, Ft);
          };
          function j(Y, _t, wt) {
            wt === null ? Y.matrix.copy(_t.matrixWorld) : (Y.matrix.copy(wt.matrixWorld), Y.matrix.invert(), Y.matrix.multiply(_t.matrixWorld)), Y.matrix.decompose(Y.position, Y.quaternion, Y.scale), Y.updateMatrixWorld(true), Y.projectionMatrix.copy(_t.projectionMatrix), Y.projectionMatrixInverse.copy(_t.projectionMatrixInverse), Y.isPerspectiveCamera && (Y.fov = Vi * 2 * Math.atan(1 / Y.projectionMatrix.elements[5]), Y.zoom = 1);
          }
          this.getCamera = function() {
            return U;
          }, this.getFoveation = function() {
            if (!(u === null && f === null)) return l;
          }, this.setFoveation = function(Y) {
            l = Y, u !== null && (u.fixedFoveation = Y), f !== null && f.fixedFoveation !== void 0 && (f.fixedFoveation = Y);
          }, this.hasDepthSensing = function() {
            return m.texture !== null;
          }, this.getDepthSensingMesh = function() {
            return m.getMesh(U);
          }, this.getCameraTexture = function(Y) {
            return g[Y];
          };
          let ht = null;
          function Tt(Y, _t) {
            if (h = _t.getViewerPose(c || a), p = _t, h !== null) {
              let wt = h.views;
              f !== null && (t.setRenderTargetFramebuffer(y, f.framebuffer), t.setRenderTarget(y));
              let Ft = false;
              wt.length !== U.cameras.length && (U.cameras.length = 0, Ft = true);
              for (let Bt = 0; Bt < wt.length; Bt++) {
                let Qt = wt[Bt], re = null;
                if (f !== null) re = f.getViewport(Qt);
                else {
                  let lt = d.getViewSubImage(u, Qt);
                  re = lt.viewport, Bt === 0 && (t.setRenderTargetTextures(y, lt.colorTexture, lt.depthStencilTexture), t.setRenderTarget(y));
                }
                let K = F[Bt];
                K === void 0 && (K = new Oe(), K.layers.enable(Bt), K.viewport = new le(), F[Bt] = K), K.matrix.fromArray(Qt.transform.matrix), K.matrix.decompose(K.position, K.quaternion, K.scale), K.projectionMatrix.fromArray(Qt.projectionMatrix), K.projectionMatrixInverse.copy(K.projectionMatrix).invert(), K.viewport.set(re.x, re.y, re.width, re.height), Bt === 0 && (U.matrix.copy(K.matrix), U.matrix.decompose(U.position, U.quaternion, U.scale)), Ft === true && U.cameras.push(K);
              }
              let xt = i.enabledFeatures;
              if (xt && xt.includes("depth-sensing") && i.depthUsage == "gpu-optimized" && x) {
                d = n.getBinding();
                let Bt = d.getDepthInformation(wt[0]);
                Bt && Bt.isValid && Bt.texture && m.init(Bt, i.renderState);
              }
              if (xt && xt.includes("camera-access") && x) {
                t.state.unbindTexture(), d = n.getBinding();
                for (let Bt = 0; Bt < wt.length; Bt++) {
                  let Qt = wt[Bt].camera;
                  if (Qt) {
                    let re = g[Qt];
                    re || (re = new wr(), g[Qt] = re);
                    let K = d.getCameraImage(Qt);
                    re.sourceTexture = K;
                  }
                }
              }
            }
            for (let wt = 0; wt < E.length; wt++) {
              let Ft = A[wt], xt = E[wt];
              Ft !== null && xt !== void 0 && xt.update(Ft, _t, c || a);
            }
            ht && ht(Y, _t), _t.detectedPlanes && n.dispatchEvent({ type: "planesdetected", data: _t }), p = null;
          }
          let qt = new pm();
          qt.setAnimationLoop(Tt), this.setAnimationLoop = function(Y) {
            ht = Y;
          }, this.dispose = function() {
          };
        }
      };
      aS = new Wt();
      Tm = new Xt();
      Tm.set(-1, 0, 0, 0, 1, 0, 0, 0, 1);
      cS = new Uint16Array([12469, 15057, 12620, 14925, 13266, 14620, 13807, 14376, 14323, 13990, 14545, 13625, 14713, 13328, 14840, 12882, 14931, 12528, 14996, 12233, 15039, 11829, 15066, 11525, 15080, 11295, 15085, 10976, 15082, 10705, 15073, 10495, 13880, 14564, 13898, 14542, 13977, 14430, 14158, 14124, 14393, 13732, 14556, 13410, 14702, 12996, 14814, 12596, 14891, 12291, 14937, 11834, 14957, 11489, 14958, 11194, 14943, 10803, 14921, 10506, 14893, 10278, 14858, 9960, 14484, 14039, 14487, 14025, 14499, 13941, 14524, 13740, 14574, 13468, 14654, 13106, 14743, 12678, 14818, 12344, 14867, 11893, 14889, 11509, 14893, 11180, 14881, 10751, 14852, 10428, 14812, 10128, 14765, 9754, 14712, 9466, 14764, 13480, 14764, 13475, 14766, 13440, 14766, 13347, 14769, 13070, 14786, 12713, 14816, 12387, 14844, 11957, 14860, 11549, 14868, 11215, 14855, 10751, 14825, 10403, 14782, 10044, 14729, 9651, 14666, 9352, 14599, 9029, 14967, 12835, 14966, 12831, 14963, 12804, 14954, 12723, 14936, 12564, 14917, 12347, 14900, 11958, 14886, 11569, 14878, 11247, 14859, 10765, 14828, 10401, 14784, 10011, 14727, 9600, 14660, 9289, 14586, 8893, 14508, 8533, 15111, 12234, 15110, 12234, 15104, 12216, 15092, 12156, 15067, 12010, 15028, 11776, 14981, 11500, 14942, 11205, 14902, 10752, 14861, 10393, 14812, 9991, 14752, 9570, 14682, 9252, 14603, 8808, 14519, 8445, 14431, 8145, 15209, 11449, 15208, 11451, 15202, 11451, 15190, 11438, 15163, 11384, 15117, 11274, 15055, 10979, 14994, 10648, 14932, 10343, 14871, 9936, 14803, 9532, 14729, 9218, 14645, 8742, 14556, 8381, 14461, 8020, 14365, 7603, 15273, 10603, 15272, 10607, 15267, 10619, 15256, 10631, 15231, 10614, 15182, 10535, 15118, 10389, 15042, 10167, 14963, 9787, 14883, 9447, 14800, 9115, 14710, 8665, 14615, 8318, 14514, 7911, 14411, 7507, 14279, 7198, 15314, 9675, 15313, 9683, 15309, 9712, 15298, 9759, 15277, 9797, 15229, 9773, 15166, 9668, 15084, 9487, 14995, 9274, 14898, 8910, 14800, 8539, 14697, 8234, 14590, 7790, 14479, 7409, 14367, 7067, 14178, 6621, 15337, 8619, 15337, 8631, 15333, 8677, 15325, 8769, 15305, 8871, 15264, 8940, 15202, 8909, 15119, 8775, 15022, 8565, 14916, 8328, 14804, 8009, 14688, 7614, 14569, 7287, 14448, 6888, 14321, 6483, 14088, 6171, 15350, 7402, 15350, 7419, 15347, 7480, 15340, 7613, 15322, 7804, 15287, 7973, 15229, 8057, 15148, 8012, 15046, 7846, 14933, 7611, 14810, 7357, 14682, 7069, 14552, 6656, 14421, 6316, 14251, 5948, 14007, 5528, 15356, 5942, 15356, 5977, 15353, 6119, 15348, 6294, 15332, 6551, 15302, 6824, 15249, 7044, 15171, 7122, 15070, 7050, 14949, 6861, 14818, 6611, 14679, 6349, 14538, 6067, 14398, 5651, 14189, 5311, 13935, 4958, 15359, 4123, 15359, 4153, 15356, 4296, 15353, 4646, 15338, 5160, 15311, 5508, 15263, 5829, 15188, 6042, 15088, 6094, 14966, 6001, 14826, 5796, 14678, 5543, 14527, 5287, 14377, 4985, 14133, 4586, 13869, 4257, 15360, 1563, 15360, 1642, 15358, 2076, 15354, 2636, 15341, 3350, 15317, 4019, 15273, 4429, 15203, 4732, 15105, 4911, 14981, 4932, 14836, 4818, 14679, 4621, 14517, 4386, 14359, 4156, 14083, 3795, 13808, 3437, 15360, 122, 15360, 137, 15358, 285, 15355, 636, 15344, 1274, 15322, 2177, 15281, 2765, 15215, 3223, 15120, 3451, 14995, 3569, 14846, 3567, 14681, 3466, 14511, 3305, 14344, 3121, 14037, 2800, 13753, 2467, 15360, 0, 15360, 1, 15359, 21, 15355, 89, 15346, 253, 15325, 479, 15287, 796, 15225, 1148, 15133, 1492, 15008, 1749, 14856, 1882, 14685, 1886, 14506, 1783, 14324, 1608, 13996, 1398, 13702, 1183]);
      Wn = null;
      fm = class {
        constructor(t = {}) {
          let { canvas: e = Ip(), context: n = null, depth: i = true, stencil: r = false, alpha: a = false, antialias: o = false, premultipliedAlpha: l = true, preserveDrawingBuffer: c = false, powerPreference: h = "default", failIfMajorPerformanceCaveat: d = false, reversedDepthBuffer: u = false, outputBufferType: f = on } = t;
          this.isWebGLRenderer = true;
          let p;
          if (n !== null) {
            if (typeof WebGLRenderingContext < "u" && n instanceof WebGLRenderingContext) throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");
            p = n.getContextAttributes().alpha;
          } else p = a;
          let x = f, m = /* @__PURE__ */ new Set([Ul, Nl, ta]), g = /* @__PURE__ */ new Set([on, gn, Xs, ji, Pl, Ll]), v = new Uint32Array(4), M = new Int32Array(4), y = { textures: [], min: [], max: [], resolution: [], intensity: [] }, E = null, A = null, _ = [], b = [], I = null;
          this.domElement = e, this.debug = { checkShaderErrors: true, diagnostics: { keywords: false }, onShaderError: null }, this.autoClear = true, this.autoClearColor = true, this.autoClearDepth = true, this.autoClearStencil = true, this.sortObjects = true, this.clippingPlanes = [], this.localClippingEnabled = false, this.toneMapping = Gn, this.toneMappingExposure = 1, this.transmissionResolutionScale = 1;
          let w = this, L = false, F = null, U = null, O = null, G = null;
          this._outputColorSpace = en;
          let q = 0, V = 0, Q = null, W = -1, j = null, ht = new le(), Tt = new le(), qt = null, Y = new bt(0), _t = 0, wt = e.width, Ft = e.height, xt = 1, Ot = null, xe = null, Bt = new le(0, 0, wt, Ft), Qt = new le(0, 0, wt, Ft), re = false, K = new ei(), lt = new Tr(), rt = false, Et = false, pt = new Wt(), Yt = new C(), Nt = new le(), jt = { background: null, fog: null, environment: null, overrideMaterial: null, isScene: true }, ie = false;
          function oe() {
            return Q === null ? xt : 1;
          }
          let N = n;
          function we(T, D) {
            return e.getContext(T, D);
          }
          let te, fe, at, Se, zt, Ht, R, S, B, et, $, ot, ut, Z, J, ct, Rt, P, X, nt, st, mt, vt;
          try {
            let T = { alpha: true, depth: i, stencil: r, antialias: o, premultipliedAlpha: l, preserveDrawingBuffer: c, powerPreference: h, failIfMajorPerformanceCaveat: d };
            if ("setAttribute" in e && e.setAttribute("data-engine", `three.js r${"188"}`), e.addEventListener("webglcontextlost", Jt, false), e.addEventListener("webglcontextrestored", Dt, false), e.addEventListener("webglcontextcreationerror", yt, false), N === null) {
              let D = "webgl2";
              if (N = we(D, T), N === null) throw we(D) ? new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.") : new Error("THREE.WebGLRenderer: Error creating WebGL context.");
            }
            Vt();
          } catch (T) {
            throw e.removeEventListener("webglcontextlost", Jt, false), e.removeEventListener("webglcontextrestored", Dt, false), e.removeEventListener("webglcontextcreationerror", yt, false), Lt("WebGLRenderer: " + T.message), T;
          }
          function Vt() {
            te = new My(N), te.init(), st = new iS(N, te), fe = new hy(N, te, t, st), at = new eS(N, te), fe.reversedDepthBuffer && u && at.buffers.depth.setReversed(true), U = N.createFramebuffer(), O = N.createFramebuffer(), G = N.createFramebuffer(), Se = new Ty(N), zt = new VM(), Ht = new nS(N, te, at, zt, fe, st, Se), R = new yy(w), S = new b0(N), mt = new ly(N, S), B = new Sy(N, S, Se, mt), et = new Ey(N, B, S, mt, Se), P = new Ay(N, fe, Ht), J = new uy(zt), $ = new kM(w, R, te, fe, mt, J), ot = new oS(w, zt), ut = new HM(), Z = new JM(te), Rt = new oy(w, R, at, et, p, l), ct = new tS(w, et, fe), vt = new lS(N, Se, fe, at), X = new cy(N, te, Se), nt = new by(N, te, Se), Se.programs = $.programs, w.capabilities = fe, w.extensions = te, w.properties = zt, w.renderLists = ut, w.shadowMap = ct, w.state = at, w.info = Se;
          }
          x !== on && (I = new Ry(x, e.width, e.height, o, i, r));
          let it = new pd(w, N);
          this.xr = it, this.getContext = function() {
            return N;
          }, this.getContextAttributes = function() {
            return N.getContextAttributes();
          }, this.forceContextLoss = function() {
            let T = te.get("WEBGL_lose_context");
            T && T.loseContext();
          }, this.forceContextRestore = function() {
            let T = te.get("WEBGL_lose_context");
            T && T.restoreContext();
          }, this.getPixelRatio = function() {
            return xt;
          }, this.setPixelRatio = function(T) {
            T === void 0 || T === xt || (xt = T, this.setSize(wt, Ft, false));
          }, this.getSize = function(T) {
            return T.set(wt, Ft);
          }, this.setSize = function(T, D, H = true) {
            if (it.isPresenting) {
              gt("WebGLRenderer: Can't change size while VR device is presenting.");
              return;
            }
            wt = T, Ft = D, e.width = Math.floor(T * xt), e.height = Math.floor(D * xt), H === true && (e.style.width = T + "px", e.style.height = D + "px"), I !== null && I.setSize(e.width, e.height), this.setViewport(0, 0, T, D);
          }, this.getDrawingBufferSize = function(T) {
            return T.set(wt * xt, Ft * xt).floor();
          }, this.setDrawingBufferSize = function(T, D, H) {
            wt = T, Ft = D, xt = H, e.width = Math.floor(T * H), e.height = Math.floor(D * H), I !== null && I.setSize(e.width, e.height), this.setViewport(0, 0, T, D);
          }, this.setEffects = function(T) {
            if (x === on) {
              Lt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");
              return;
            }
            if (T) {
              for (let D = 0; D < T.length; D++) if (T[D].isOutputPass === true) {
                gt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");
                break;
              }
            }
            I.setEffects(T || []);
          }, this.getCurrentViewport = function(T) {
            return T.copy(ht);
          }, this.getViewport = function(T) {
            return T.copy(Bt);
          }, this.setViewport = function(T, D, H, z) {
            T.isVector4 ? Bt.set(T.x, T.y, T.z, T.w) : Bt.set(T, D, H, z), at.viewport(ht.copy(Bt).multiplyScalar(oe()).round());
          }, this.getScissor = function(T) {
            return T.copy(Qt);
          }, this.setScissor = function(T, D, H, z) {
            T.isVector4 ? Qt.set(T.x, T.y, T.z, T.w) : Qt.set(T, D, H, z), at.scissor(Tt.copy(Qt).multiplyScalar(oe()).round());
          }, this.getScissorTest = function() {
            return re;
          }, this.setScissorTest = function(T) {
            at.setScissorTest(re = T);
          }, this.setOpaqueSort = function(T) {
            Ot = T;
          }, this.setTransparentSort = function(T) {
            xe = T;
          }, this.getClearColor = function(T) {
            return T.copy(Rt.getClearColor());
          }, this.setClearColor = function() {
            Rt.setClearColor(...arguments);
          }, this.getClearAlpha = function() {
            return Rt.getClearAlpha();
          }, this.setClearAlpha = function() {
            Rt.setClearAlpha(...arguments);
          }, this.clear = function(T = true, D = true, H = true) {
            let z = 0;
            if (T) {
              let k = false;
              if (Q !== null) {
                let dt = Q.texture.format;
                k = m.has(dt);
              }
              if (k) {
                let dt = Q.texture.type, Ct = g.has(dt), ft = Rt.getClearColor(), St = Rt.getClearAlpha(), Ut = ft.r, Gt = ft.g, se = ft.b;
                Ct ? (v[0] = Ut, v[1] = Gt, v[2] = se, v[3] = St, N.clearBufferuiv(N.COLOR, 0, v)) : (M[0] = Ut, M[1] = Gt, M[2] = se, M[3] = St, N.clearBufferiv(N.COLOR, 0, M));
              } else z |= N.COLOR_BUFFER_BIT;
            }
            D && (z |= N.DEPTH_BUFFER_BIT, this.state.buffers.depth.setMask(true)), H && (z |= N.STENCIL_BUFFER_BIT, this.state.buffers.stencil.setMask(4294967295)), z !== 0 && N.clear(z);
          }, this.clearColor = function() {
            this.clear(true, false, false);
          }, this.clearDepth = function() {
            this.clear(false, true, false);
          }, this.clearStencil = function() {
            this.clear(false, false, true);
          }, this.setNodesHandler = function(T) {
            T.setRenderer(this), F = T;
          }, this.dispose = function() {
            e.removeEventListener("webglcontextlost", Jt, false), e.removeEventListener("webglcontextrestored", Dt, false), e.removeEventListener("webglcontextcreationerror", yt, false), I !== null && I.dispose(), Rt.dispose(), ut.dispose(), Z.dispose(), Ht.dispose(), zt.dispose(), R.dispose(), et.dispose(), B.dispose(), mt.dispose(), vt.dispose(), $.dispose(), it.dispose(), it.removeEventListener("sessionstart", gd), it.removeEventListener("sessionend", _d), bi.stop();
          };
          function Jt(T) {
            T.preventDefault(), xr("WebGLRenderer: Context Lost."), L = true;
          }
          function Dt() {
            xr("WebGLRenderer: Context Restored."), L = false;
            let T = Se.autoReset, D = ct.enabled, H = ct.autoUpdate, z = ct.needsUpdate, k = ct.type;
            Vt(), Se.autoReset = T, ct.enabled = D, ct.autoUpdate = H, ct.needsUpdate = z, ct.type = k;
          }
          function yt(T) {
            Lt("WebGLRenderer: A WebGL context could not be created. Reason: ", T.statusMessage);
          }
          function $t(T) {
            let D = T.target;
            D.removeEventListener("dispose", $t), Re(D);
          }
          function Re(T) {
            xn(T), zt.remove(T);
          }
          function xn(T) {
            let D = zt.get(T).programs;
            D !== void 0 && (D.forEach(function(H) {
              $.releaseProgram(H);
            }), (T.isShaderMaterial || T.isNodeMaterial) && $.releaseShaderCache(T));
          }
          this.renderBufferDirect = function(T, D, H, z, k, dt) {
            D === null && (D = jt);
            let Ct = k.isMesh && k.matrixWorld.determinantAffine() < 0, ft = wm(T, D, H, z, k);
            at.setMaterial(z, Ct);
            let St = H.index, Ut = 1;
            if (z.wireframe === true) {
              if (St = B.getWireframeAttribute(H), St === void 0) return;
              Ut = 2;
            }
            let Gt = H.drawRange, se = H.attributes.position, Pt = Gt.start * Ut, ee = (Gt.start + Gt.count) * Ut;
            dt !== null && (Pt = Math.max(Pt, dt.start * Ut), ee = Math.min(ee, (dt.start + dt.count) * Ut)), St !== null ? (Pt = Math.max(Pt, 0), ee = Math.min(ee, St.count)) : se != null && (Pt = Math.max(Pt, 0), ee = Math.min(ee, se.count));
            let be = ee - Pt;
            if (be < 0 || be === 1 / 0) return;
            mt.setup(k, z, ft, H, St);
            let ge, pe = X;
            if (St !== null && (ge = S.get(St), pe = nt, pe.setIndex(ge)), k.isMesh) z.wireframe === true ? (at.setLineWidth(z.wireframeLinewidth * oe()), pe.setMode(N.LINES)) : pe.setMode(N.TRIANGLES);
            else if (k.isLine) {
              let Ve = z.linewidth;
              Ve === void 0 && (Ve = 1), at.setLineWidth(Ve * oe()), k.isLineSegments ? pe.setMode(N.LINES) : k.isLineLoop ? pe.setMode(N.LINE_LOOP) : pe.setMode(N.LINE_STRIP);
            } else k.isPoints ? pe.setMode(N.POINTS) : k.isSprite && pe.setMode(N.TRIANGLES);
            if (k.isBatchedMesh) if (te.get("WEBGL_multi_draw")) pe.renderMultiDraw(k._multiDrawStarts, k._multiDrawCounts, k._multiDrawCount);
            else {
              let Ve = k._multiDrawStarts, It = k._multiDrawCounts, $e = k._multiDrawCount, ce = St ? S.get(St).bytesPerElement : 1, Ti = zt.get(z).currentProgram.getUniforms();
              for (let Ge = 0; Ge < $e; Ge++) Ti.setValue(N, "_gl_DrawID", Ge), pe.render(Ve[Ge] / ce, It[Ge]);
            }
            else if (k.isInstancedMesh) pe.renderInstances(Pt, be, k.count);
            else if (H.isInstancedBufferGeometry) {
              let Ve = H._maxInstanceCount !== void 0 ? H._maxInstanceCount : 1 / 0, It = Math.min(H.instanceCount, Ve);
              pe.renderInstances(Pt, be, It);
            } else pe.render(Pt, be);
          };
          function md(T, D, H, z) {
            F !== null && T.isNodeMaterial && F.setObject(z, T), rt === true && J.setState(T, H, false), T.transparent === true && T.side === Vn && T.forceSinglePass === false ? (T.side = je, T.needsUpdate = true, Js(T, D, z), T.side = Mi, T.needsUpdate = true, Js(T, D, z), T.side = Vn) : Js(T, D, z);
          }
          this.compile = function(T, D, H = null) {
            H === null && (H = T), F !== null && F.renderStart(T, D, H), A = Z.get(H), A.init(D), b.push(A), H.traverseVisible(function(k) {
              k.isLight && k.layers.test(D.layers) && (A.pushLight(k), k.castShadow && A.pushShadow(k));
            }), T !== H && T.traverseVisible(function(k) {
              k.isLight && k.layers.test(D.layers) && (A.pushLight(k), k.castShadow && A.pushShadow(k));
            }), A.setupLights(), F !== null && F.updateLights(A.state.lightsArray), Et = this.localClippingEnabled, rt = J.init(this.clippingPlanes, Et), rt === true && J.setGlobalState(this.clippingPlanes, D), F !== null && ct.render(A.state.shadowsArray, H, D);
            let z = /* @__PURE__ */ new Set();
            return T.traverse(function(k) {
              if (!(k.isMesh || k.isPoints || k.isLine || k.isSprite)) return;
              let dt = k.material;
              if (dt) if (Array.isArray(dt)) for (let Ct = 0; Ct < dt.length; Ct++) {
                let ft = dt[Ct];
                md(ft, H, D, k), z.add(ft);
              }
              else md(dt, H, D, k), z.add(dt);
            }), A = b.pop(), F !== null && F.renderEnd(), z;
          }, this.compileAsync = function(T, D, H = null) {
            let z = this.compile(T, D, H);
            return new Promise((k) => {
              function dt() {
                if (z.forEach(function(Ct) {
                  let St = zt.get(Ct).currentProgram;
                  (St === void 0 || St.isReady()) && z.delete(Ct);
                }), z.size === 0) {
                  k(T);
                  return;
                }
                setTimeout(dt, 10);
              }
              te.get("KHR_parallel_shader_compile") !== null ? dt() : setTimeout(dt, 10);
            });
          };
          let bc = null;
          function Am(T) {
            bc && bc(T);
          }
          function gd() {
            bi.stop();
          }
          function _d() {
            bi.start();
          }
          let bi = new pm();
          bi.setAnimationLoop(Am), typeof self < "u" && bi.setContext(self), this.setAnimationLoop = function(T) {
            bc = T, it.setAnimationLoop(T), T === null ? bi.stop() : bi.start();
          }, it.addEventListener("sessionstart", gd), it.addEventListener("sessionend", _d), this.render = function(T, D) {
            if (D !== void 0 && D.isCamera !== true) {
              Lt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");
              return;
            }
            if (L === true) return;
            F !== null && F.renderStart(T, D);
            let H = it.enabled === true && it.isPresenting === true, z = I !== null && (Q === null || H) && I.begin(w, Q);
            if (T.matrixWorldAutoUpdate === true && T.updateMatrixWorld(), D.parent === null && D.matrixWorldAutoUpdate === true && D.updateMatrixWorld(), it.enabled === true && it.isPresenting === true && (I === null || I.isCompositing() === false) && (it.cameraAutoUpdate === true && it.updateCamera(D), D = it.getCamera()), T.isScene === true && T.onBeforeRender(w, T, D, Q), A = Z.get(T, b.length), A.init(D), A.state.textureUnits = Ht.getTextureUnits(), b.push(A), pt.multiplyMatrices(D.projectionMatrix, D.matrixWorldInverse), D.isArrayCamera ? lt.setFromArrayCamera(D) : K.setFromProjectionMatrix(pt, hn, D.reversedDepth), Et = this.localClippingEnabled, rt = J.init(this.clippingPlanes, Et), E = ut.get(T, _.length), E.init(), _.push(E), this.info.render.frame++, it.enabled === true && it.isPresenting === true) {
              let Ct = w.xr.getDepthSensingMesh();
              Ct !== null && Tc(Ct, D, -1 / 0, w.sortObjects);
            }
            Tc(T, D, 0, w.sortObjects), E.finish(), F !== null && F.updateLights(A.state.lightsArray), w.sortObjects === true && E.sort(Ot, xe), ie = it.enabled === false || it.isPresenting === false || it.hasDepthSensing() === false, ie && Rt.addToRenderList(E, T), this.info.autoReset === true && this.info.reset(), rt === true && J.beginShadows();
            let k = A.state.shadowsArray;
            if (ct.render(k, T, D), rt === true && J.endShadows(), (z && I.hasRenderPass()) === false) {
              let Ct = E.opaque, ft = E.transmissive;
              if (A.setupLights(), D.isArrayCamera) {
                let St = D.cameras;
                if (ft.length > 0) for (let Ut = 0, Gt = St.length; Ut < Gt; Ut++) {
                  let se = St[Ut];
                  vd(Ct, ft, T, se);
                }
                ie && Rt.render(T);
                for (let Ut = 0, Gt = St.length; Ut < Gt; Ut++) {
                  let se = St[Ut];
                  xd(E, T, se, se.viewport);
                }
              } else ft.length > 0 && vd(Ct, ft, T, D), ie && Rt.render(T), xd(E, T, D);
            }
            Q !== null && V === 0 && (Ht.updateMultisampleRenderTarget(Q), Ht.updateRenderTargetMipmap(Q)), z && I.end(w), T.isScene === true && T.onAfterRender(w, T, D), mt.resetDefaultState(), W = -1, j = null, b.pop(), b.length > 0 ? (A = b[b.length - 1], Ht.setTextureUnits(A.state.textureUnits), rt === true && J.setGlobalState(w.clippingPlanes, A.state.camera)) : A = null, _.pop(), _.length > 0 ? E = _[_.length - 1] : E = null, F !== null && F.renderEnd();
          };
          function Tc(T, D, H, z) {
            if (T.visible === false) return;
            if (T.layers.test(D.layers)) {
              if (T.isGroup) H = T.renderOrder;
              else if (T.isLOD) T.autoUpdate === true && T.update(D);
              else if (T.isLight) A.pushLight(T), T.castShadow && A.pushShadow(T);
              else if (T.isSprite) {
                let Ct = D.isArrayCamera ? lt : K;
                if (!T.frustumCulled || T.intersectsFrustum(Ct)) {
                  z && Nt.setFromMatrixPosition(T.matrixWorld).applyMatrix4(pt);
                  let ft = et.update(T), St = T.material;
                  St.visible && E.push(T, ft, St, H, Nt.z, null, D);
                }
              } else if (T.isMesh || T.isLine || T.isPoints) {
                let Ct = D.isArrayCamera ? lt : K;
                if (!T.frustumCulled || T.intersectsFrustum(Ct)) {
                  let ft = et.update(T), St = T.material;
                  if (z && (T.boundingSphere !== void 0 ? (T.boundingSphere === null && T.computeBoundingSphere(), Nt.copy(T.boundingSphere.center)) : (ft.boundingSphere === null && ft.computeBoundingSphere(), Nt.copy(ft.boundingSphere.center)), Nt.applyMatrix4(T.matrixWorld).applyMatrix4(pt)), Array.isArray(St)) {
                    let Ut = ft.groups;
                    for (let Gt = 0, se = Ut.length; Gt < se; Gt++) {
                      let Pt = Ut[Gt], ee = St[Pt.materialIndex];
                      ee && ee.visible && E.push(T, ft, ee, H, Nt.z, Pt, D);
                    }
                  } else St.visible && E.push(T, ft, St, H, Nt.z, null, D);
                }
              }
            }
            let dt = T.children;
            for (let Ct = 0, ft = dt.length; Ct < ft; Ct++) Tc(dt[Ct], D, H, z);
          }
          function xd(T, D, H, z) {
            let { opaque: k, transmissive: dt, transparent: Ct } = T;
            A.setupLightsView(H), rt === true && J.setGlobalState(w.clippingPlanes, H), z && at.viewport(ht.copy(z)), k.length > 0 && ua(k, D, H), dt.length > 0 && ua(dt, D, H), Ct.length > 0 && ua(Ct, D, H), at.buffers.depth.setTest(true), at.buffers.depth.setMask(true), at.buffers.color.setMask(true), at.setPolygonOffset(false);
          }
          function vd(T, D, H, z) {
            if ((H.isScene === true ? H.overrideMaterial : null) !== null) return;
            if (A.state.transmissionRenderTarget[z.id] === void 0) {
              let Pt = te.has("EXT_color_buffer_half_float") || te.has("EXT_color_buffer_float");
              A.state.transmissionRenderTarget[z.id] = new Qe(1, 1, { generateMipmaps: true, type: Pt ? Pn : on, minFilter: ai, samples: Math.max(4, fe.samples), stencilBuffer: r, resolveDepthBuffer: false, resolveStencilBuffer: false, storeMultisampledDepthBuffer: false, storeMultisampledStencilBuffer: false, colorSpace: ne.workingColorSpace });
            }
            let dt = A.state.transmissionRenderTarget[z.id], Ct = z.viewport || ht;
            dt.setSize(Ct.z * w.transmissionResolutionScale, Ct.w * w.transmissionResolutionScale);
            let ft = w.getRenderTarget(), St = w.getActiveCubeFace(), Ut = w.getActiveMipmapLevel();
            w.setRenderTarget(dt), w.getClearColor(Y), _t = w.getClearAlpha(), _t < 1 && w.setClearColor(16777215, 0.5), w.clear(), ie && Rt.render(H);
            let Gt = w.toneMapping;
            w.toneMapping = Gn;
            let se = z.viewport;
            if (z.viewport !== void 0 && (z.viewport = void 0), A.setupLightsView(z), rt === true && J.setGlobalState(w.clippingPlanes, z), ua(T, H, z), Ht.updateMultisampleRenderTarget(dt), Ht.updateRenderTargetMipmap(dt), te.has("WEBGL_multisampled_render_to_texture") === false) {
              let Pt = false;
              for (let ee = 0, be = D.length; ee < be; ee++) {
                let ge = D[ee], { object: pe, geometry: Ve, material: It, group: $e } = ge;
                if (It.side === Vn && pe.layers.test(z.layers)) {
                  let ce = It.side;
                  It.side = je, It.needsUpdate = true, yd(pe, H, z, Ve, It, $e), It.side = ce, It.needsUpdate = true, Pt = true;
                }
              }
              Pt === true && (Ht.updateMultisampleRenderTarget(dt), Ht.updateRenderTargetMipmap(dt));
            }
            w.setRenderTarget(ft, St, Ut), w.setClearColor(Y, _t), se !== void 0 && (z.viewport = se), w.toneMapping = Gt;
          }
          function ua(T, D, H) {
            let z = D.isScene === true ? D.overrideMaterial : null;
            for (let k = 0, dt = T.length; k < dt; k++) {
              let Ct = T[k], { object: ft, geometry: St, group: Ut } = Ct, Gt = Ct.material;
              Gt.allowOverride === true && z !== null && (Gt = z), ft.layers.test(H.layers) && yd(ft, D, H, St, Gt, Ut);
            }
          }
          function yd(T, D, H, z, k, dt) {
            F !== null && k.isNodeMaterial && F.setObject(T, k), T.onBeforeRender(w, D, H, z, k, dt), T.modelViewMatrix.multiplyMatrices(H.matrixWorldInverse, T.matrixWorld), T.normalMatrix.getNormalMatrix(T.modelViewMatrix), k.onBeforeRender(w, D, H, z, T, dt), k.transparent === true && k.side === Vn && k.forceSinglePass === false ? (k.side = je, k.needsUpdate = true, w.renderBufferDirect(H, D, z, k, T, dt), k.side = Mi, k.needsUpdate = true, w.renderBufferDirect(H, D, z, k, T, dt), k.side = Vn) : w.renderBufferDirect(H, D, z, k, T, dt), T.onAfterRender(w, D, H, z, k, dt);
          }
          function Md(T) {
            let D = 0;
            for (let H of T) H.texture !== null && D++;
            return D;
          }
          function Js(T, D, H) {
            D.isScene !== true && (D = jt);
            let z = zt.get(T), k = A.state.lights, dt = A.state.shadowsArray, Ct = k.state.version, ft = $.getParameters(T, k.state, dt, D, H, A.state.lightProbeGridArray), St = $.getProgramCacheKey(ft), Ut = z.programs;
            z.environment = T.isMeshStandardMaterial || T.isMeshLambertMaterial || T.isMeshPhongMaterial ? D.environment : null, z.fog = D.fog;
            let Gt = T.isMeshStandardMaterial || T.isMeshLambertMaterial && !T.envMap || T.isMeshPhongMaterial && !T.envMap;
            z.envMap = R.get(T.envMap || z.environment, Gt), z.envMapRotation = z.environment !== null && T.envMap === null ? D.environmentRotation : T.envMapRotation, Ut === void 0 && (T.addEventListener("dispose", $t), Ut = /* @__PURE__ */ new Map(), z.programs = Ut, z.programVariants = /* @__PURE__ */ new Map());
            let se = Ut.get(St);
            if (se !== void 0) {
              if (z.currentProgram === se && z.lightsStateVersion === Ct) return bd(T, ft), se;
            } else ft.uniforms = $.getUniforms(T), F !== null && T.isNodeMaterial && F.build(T, H, ft), T.onBeforeCompile(ft, w), se = $.acquireProgram(ft, St), Ut.set(St, se), z.uniforms = ft.uniforms;
            let Pt = z.uniforms;
            return (!T.isShaderMaterial && !T.isRawShaderMaterial || T.clipping === true) && (Pt.clippingPlanes = J.uniform), bd(T, ft), z.needsLights = Cm(T), z.lightsStateVersion = Ct, z.needsLights && (Pt.ambientLightColor.value = k.state.ambient, Pt.sunLights.value = k.state.sun, Pt.sunLightShadows.value = k.state.sunShadow, Pt.directionalLights.value = k.state.directional, Pt.directionalLightShadows.value = k.state.directionalShadow, Pt.spotLights.value = k.state.spot, Pt.spotLightShadows.value = k.state.spotShadow, Pt.rectAreaLights.value = k.state.rectArea, Pt.ltc_1.value = k.state.rectAreaLTC1, Pt.ltc_2.value = k.state.rectAreaLTC2, Pt.pointLights.value = k.state.point, Pt.pointLightShadows.value = k.state.pointShadow, Pt.hemisphereLights.value = k.state.hemi, Pt.sunShadowMatrix.value = k.state.sunShadowMatrix, Pt.sunShadowCascade.value = k.state.sunShadowCascade, Pt.directionalShadowMatrix.value = k.state.directionalShadowMatrix, Pt.spotLightMatrix.value = k.state.spotLightMatrix, Pt.spotLightMap.value = k.state.spotLightMap, Pt.pointShadowMatrix.value = k.state.pointShadowMatrix), z.numLightProbeGrids = Md(A.state.lightProbeGridArray), z.currentProgram = se, z.uniformsList = null, se;
          }
          function Em(T, D, H, z, k) {
            let dt = zt.get(T), Ct = dt.currentProgram.id + "," + z + "," + k, ft = dt.programVariants.get(Ct);
            return ft === void 0 ? (ft = Js(T, D, H), dt.programVariants.set(Ct, ft)) : (dt.currentProgram = ft, dt.uniformsList = null, dt.outputColorSpace = z, dt.toneMapping = k), ft;
          }
          function Sd(T) {
            if (T.uniformsList === null) {
              let D = T.currentProgram.getUniforms();
              T.uniformsList = qs.seqWithValue(D.seq, T.uniforms);
            }
            return T.uniformsList;
          }
          function bd(T, D) {
            let H = zt.get(T);
            H.outputColorSpace = D.outputColorSpace, H.batching = D.batching, H.batchingColor = D.batchingColor, H.instancing = D.instancing, H.instancingColor = D.instancingColor, H.instancingMorph = D.instancingMorph, H.skinning = D.skinning, H.morphTargets = D.morphTargets, H.morphNormals = D.morphNormals, H.morphColors = D.morphColors, H.morphTargetsCount = D.morphTargetsCount, H.numClippingPlanes = D.numClippingPlanes, H.numIntersection = D.numClipIntersection, H.vertexAlphas = D.vertexAlphas, H.vertexTangents = D.vertexTangents, H.toneMapping = D.toneMapping;
          }
          function wm(T, D, H, z, k) {
            D.isScene !== true && (D = jt), Ht.resetTextureUnits();
            let dt = D.fog, Ct = z.isMeshStandardMaterial || z.isMeshLambertMaterial || z.isMeshPhongMaterial ? D.environment : null, ft = Q === null ? w.outputColorSpace : Q.isXRRenderTarget === true ? Q.texture.colorSpace : ne.workingColorSpace, St = z.isMeshStandardMaterial || z.isMeshLambertMaterial && !z.envMap || z.isMeshPhongMaterial && !z.envMap, Ut = R.get(z.envMap || Ct, St), Gt = z.vertexColors === true && !!H.attributes.color && H.attributes.color.itemSize === 4, se = !!H.attributes.tangent && (!!z.normalMap || z.anisotropy > 0), Pt = !!H.morphAttributes.position, ee = !!H.morphAttributes.normal, be = !!H.morphAttributes.color, ge = Gn;
            z.toneMapped && (Q === null || Q.isXRRenderTarget === true) && (ge = w.toneMapping);
            let pe = H.morphAttributes.position || H.morphAttributes.normal || H.morphAttributes.color, Ve = pe !== void 0 ? pe.length : 0, It = zt.get(z), $e = A.state.lights;
            if (rt === true && (Et === true || T !== j)) {
              let ve = T === j && z.id === W;
              J.setState(z, T, ve);
            }
            let ce = false, Ti = false;
            z.version === It.__version ? It.needsLights && It.lightsStateVersion !== $e.state.version || k.isBatchedMesh && It.batching === false || !k.isBatchedMesh && It.batching === true || k.isBatchedMesh && It.batchingColor === true && k._colorsTexture === null || k.isBatchedMesh && It.batchingColor === false && k._colorsTexture !== null || k.isInstancedMesh && It.instancing === false || !k.isInstancedMesh && It.instancing === true || k.isSkinnedMesh && It.skinning === false || !k.isSkinnedMesh && It.skinning === true || k.isInstancedMesh && It.instancingColor === true && k.instanceColor === null || k.isInstancedMesh && It.instancingColor === false && k.instanceColor !== null || k.isInstancedMesh && It.instancingMorph === true && k.morphTexture === null || k.isInstancedMesh && It.instancingMorph === false && k.morphTexture !== null || It.envMap !== Ut || z.fog === true && It.fog !== dt || It.numClippingPlanes !== void 0 && (It.numClippingPlanes !== J.numPlanes || It.numIntersection !== J.numIntersection) || It.vertexAlphas !== Gt || It.vertexTangents !== se || It.morphTargets !== Pt || It.morphNormals !== ee || It.morphColors !== be || It.morphTargetsCount !== Ve || It.numLightProbeGrids !== Md(A.state.lightProbeGridArray) ? ce = true : (It.outputColorSpace !== ft || It.toneMapping !== ge) && (Ti = true) : (ce = true, It.__version = z.version);
            let Ge = It.currentProgram;
            (ce === true || Ti === true) && (Ge = Ti === true ? Em(z, D, k, ft, ge) : Js(z, D, k), F && z.isNodeMaterial && F.onUpdateProgram(z, Ge, It));
            let da = false, ci = false, Ai = false, ae = Ge.getUniforms(), Fe = It.uniforms;
            if (at.useProgram(Ge.program) && (da = true, ci = true, Ai = true), z.id !== W && (W = z.id, ci = true), da || j !== T) {
              at.buffers.depth.getReversed() && T.reversedDepth !== true && (T._reversedDepth = true, T.updateProjectionMatrix()), ae.setValue(N, "projectionMatrix", T.projectionMatrix), ae.setValue(N, "viewMatrix", T.matrixWorldInverse);
              let Pe = ae.map.cameraPosition;
              Pe !== void 0 && Pe.setValue(N, Yt.setFromMatrixPosition(T.matrixWorld)), fe.logarithmicDepthBuffer && ae.setValue(N, "logDepthBufFC", 2 / (Math.log(T.far + 1) / Math.LN2)), (z.isMeshPhongMaterial || z.isMeshToonMaterial || z.isMeshLambertMaterial || z.isMeshBasicMaterial || z.isMeshStandardMaterial || z.isShaderMaterial) && ae.setValue(N, "isOrthographic", T.isOrthographicCamera === true), j !== T && (j = T, ci = true, Ai = true);
            }
            if (It.needsLights && ($e.state.sunShadowMap.length > 0 && ae.setValue(N, "sunShadowMap", $e.state.sunShadowMap, Ht), $e.state.directionalShadowMap.length > 0 && ae.setValue(N, "directionalShadowMap", $e.state.directionalShadowMap, Ht), $e.state.spotShadowMap.length > 0 && ae.setValue(N, "spotShadowMap", $e.state.spotShadowMap, Ht), $e.state.pointShadowMap.length > 0 && ae.setValue(N, "pointShadowMap", $e.state.pointShadowMap, Ht)), k.isSkinnedMesh) {
              ae.setOptional(N, k, "bindMatrix"), ae.setOptional(N, k, "bindMatrixInverse");
              let ve = k.skeleton;
              ve && (ve.boneTexture === null && ve.computeBoneTexture(), ae.setValue(N, "boneTexture", ve.boneTexture, Ht));
            }
            k.isBatchedMesh && (ae.setOptional(N, k, "batchingTexture"), ae.setValue(N, "batchingTexture", k._matricesTexture, Ht), ae.setOptional(N, k, "batchingIdTexture"), ae.setValue(N, "batchingIdTexture", k._indirectTexture, Ht), ae.setOptional(N, k, "batchingColorTexture"), k._colorsTexture !== null && ae.setValue(N, "batchingColorTexture", k._colorsTexture, Ht));
            let vn = H.morphAttributes;
            if ((vn.position !== void 0 || vn.normal !== void 0 || vn.color !== void 0) && P.update(k, H, Ge), (ci || It.receiveShadow !== k.receiveShadow) && (It.receiveShadow = k.receiveShadow, ae.setValue(N, "receiveShadow", k.receiveShadow)), (z.isMeshStandardMaterial || z.isMeshLambertMaterial || z.isMeshPhongMaterial) && z.envMap === null && D.environment !== null && (Fe.envMapIntensity.value = D.environmentIntensity), Fe.dfgLUT !== void 0 && (Fe.dfgLUT.value = hS()), ci) {
              if (ae.setValue(N, "toneMappingExposure", w.toneMappingExposure), It.needsLights && Rm(Fe, Ai), dt && z.fog === true && ot.refreshFogUniforms(Fe, dt), ot.refreshMaterialUniforms(Fe, z, xt, Ft, A.state.transmissionRenderTarget[T.id]), It.needsLights && It.numLightProbeGrids > 0) {
                let ve = y, Pe = 0;
                for (let Ln of A.state.lightProbeGridArray) Ln.texture !== null && (ve.textures[Pe] = Ln.texture, ve.min[Pe] = Ln.boundingBox.min, ve.max[Pe] = Ln.boundingBox.max, ve.resolution[Pe] = Ln.resolution, ve.intensity[Pe] = Ln.intensity, Pe++);
                for (let Ln in ve) ve[Ln].length = Pe;
                Fe.probesSH.value = ve.textures, Fe.probesMin.value = ve.min, Fe.probesMax.value = ve.max, Fe.probesResolution.value = ve.resolution, Fe.probesIntensity.value = ve.intensity;
              }
              qs.upload(N, Sd(It), Fe, Ht);
            }
            if (z.isShaderMaterial && z.uniformsNeedUpdate === true && (qs.upload(N, Sd(It), Fe, Ht), z.uniformsNeedUpdate = false), z.isSpriteMaterial && ae.setValue(N, "center", k.center), ae.setValue(N, "modelViewMatrix", k.modelViewMatrix), ae.setValue(N, "normalMatrix", k.normalMatrix), ae.setValue(N, "modelMatrix", k.matrixWorld), z.uniformsGroups !== void 0) {
              let ve = z.uniformsGroups;
              for (let Pe = 0, Ln = ve.length; Pe < Ln; Pe++) {
                let Ad = ve[Pe];
                vt.update(Ad, Ge), vt.bind(Ad, Ge);
              }
            }
            return Ge;
          }
          function Rm(T, D) {
            T.ambientLightColor.needsUpdate = D, T.sunLights.needsUpdate = D, T.sunLightShadows.needsUpdate = D, T.directionalLights.needsUpdate = D, T.directionalLightShadows.needsUpdate = D, T.pointLights.needsUpdate = D, T.pointLightShadows.needsUpdate = D, T.spotLights.needsUpdate = D, T.spotLightShadows.needsUpdate = D, T.rectAreaLights.needsUpdate = D, T.hemisphereLights.needsUpdate = D;
          }
          function Cm(T) {
            return T.isMeshLambertMaterial || T.isMeshToonMaterial || T.isMeshPhongMaterial || T.isMeshStandardMaterial || T.isShadowMaterial || T.isShaderMaterial && T.lights === true;
          }
          this.getActiveCubeFace = function() {
            return q;
          }, this.getActiveMipmapLevel = function() {
            return V;
          }, this.getRenderTarget = function() {
            return Q;
          }, this.setRenderTargetTextures = function(T, D, H) {
            let z = zt.get(T);
            z.__autoAllocateDepthBuffer = T.resolveDepthBuffer === false, z.__autoAllocateDepthBuffer === false && (z.__useRenderToTexture = false), zt.get(T.texture).__webglTexture = D, zt.get(T.depthTexture).__webglTexture = z.__autoAllocateDepthBuffer ? void 0 : H, z.__hasExternalTextures = true;
          }, this.setRenderTargetFramebuffer = function(T, D) {
            let H = zt.get(T);
            H.__webglFramebuffer = D, H.__useDefaultFramebuffer = D === void 0;
          }, this.setRenderTarget = function(T, D = 0, H = 0) {
            Q = T, q = D, V = H;
            let z = null, k = false, dt = false;
            if (T) {
              let ft = zt.get(T);
              if (ft.__useDefaultFramebuffer !== void 0) {
                at.bindFramebuffer(N.FRAMEBUFFER, ft.__webglFramebuffer), ht.copy(T.viewport), Tt.copy(T.scissor), qt = T.scissorTest, at.viewport(ht), at.scissor(Tt), at.setScissorTest(qt), W = -1;
                return;
              } else if (ft.__webglFramebuffer === void 0) Ht.setupRenderTarget(T);
              else if (ft.__hasExternalTextures) Ht.rebindTextures(T, zt.get(T.texture).__webglTexture, zt.get(T.depthTexture).__webglTexture);
              else if (T.depthBuffer) {
                let Gt = T.depthTexture;
                if (ft.__boundDepthTexture !== Gt) {
                  if (Gt !== null && zt.has(Gt) && (T.width !== Gt.image.width || T.height !== Gt.image.height)) throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");
                  Ht.setupDepthRenderbuffer(T);
                }
              }
              let St = T.texture;
              (St.isData3DTexture || St.isDataArrayTexture || St.isCompressedArrayTexture) && (dt = true);
              let Ut = zt.get(T).__webglFramebuffer;
              T.isWebGLCubeRenderTarget ? (Array.isArray(Ut[D]) ? z = Ut[D][H] : z = Ut[D], k = true) : T.samples > 0 && Ht.useMultisampledRTT(T) === false ? z = zt.get(T).__webglMultisampledFramebuffer : Array.isArray(Ut) ? z = Ut[H] : z = Ut, ht.copy(T.viewport), Tt.copy(T.scissor), qt = T.scissorTest;
            } else ht.copy(Bt).multiplyScalar(xt).round(), Tt.copy(Qt).multiplyScalar(xt).round(), qt = re;
            if (H !== 0 && (z = U), at.bindFramebuffer(N.FRAMEBUFFER, z) && at.drawBuffers(T, z), at.viewport(ht), at.scissor(Tt), at.setScissorTest(qt), k) {
              let ft = zt.get(T.texture);
              N.framebufferTexture2D(N.FRAMEBUFFER, N.COLOR_ATTACHMENT0, N.TEXTURE_CUBE_MAP_POSITIVE_X + D, ft.__webglTexture, H);
            } else if (dt) {
              let ft = D;
              for (let St = 0; St < T.textures.length; St++) {
                let Ut = zt.get(T.textures[St]);
                N.framebufferTextureLayer(N.FRAMEBUFFER, N.COLOR_ATTACHMENT0 + St, Ut.__webglTexture, H, ft);
              }
            } else if (T !== null && H !== 0) {
              let ft = zt.get(T.texture);
              N.framebufferTexture2D(N.FRAMEBUFFER, N.COLOR_ATTACHMENT0, N.TEXTURE_2D, ft.__webglTexture, H);
            }
            W = -1;
          };
          function Td(T) {
            let D = zt.get(T);
            return (D.__readFormat !== T.format || D.__readType !== T.type) && (D.__readFormat = T.format, D.__readType = T.type, D.__formatReadable = fe.textureFormatReadable(T.format), D.__typeReadable = fe.textureTypeReadable(T.type)), D;
          }
          this.readRenderTargetPixels = function(T, D, H, z, k, dt, Ct, ft = 0) {
            if (!(T && T.isWebGLRenderTarget)) {
              Lt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
              return;
            }
            let St = zt.get(T).__webglFramebuffer;
            if (T.isWebGLCubeRenderTarget && Ct !== void 0 && (St = St[Ct]), Array.isArray(St) && (St = St[0]), St) {
              let Ut = at.getBoundFramebuffer(N.READ_FRAMEBUFFER);
              at.bindFramebuffer(N.READ_FRAMEBUFFER, St);
              try {
                let Gt = T.textures[ft], se = Gt.format, Pt = Gt.type;
                T.textures.length > 1 && N.readBuffer(N.COLOR_ATTACHMENT0 + ft);
                let ee = Td(Gt);
                if (ee.__formatReadable === false) {
                  Lt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");
                  return;
                }
                if (ee.__typeReadable === false) {
                  Lt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");
                  return;
                }
                D >= 0 && D <= T.width - z && H >= 0 && H <= T.height - k && N.readPixels(D, H, z, k, st.convert(se), st.convert(Pt), dt);
              } finally {
                at.bindFramebuffer(N.READ_FRAMEBUFFER, Ut);
              }
            }
          }, this.readRenderTargetPixelsAsync = async function(T, D, H, z, k, dt, Ct, ft = 0) {
            if (!(T && T.isWebGLRenderTarget)) throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
            let St = zt.get(T).__webglFramebuffer;
            if (T.isWebGLCubeRenderTarget && Ct !== void 0 && (St = St[Ct]), Array.isArray(St) && (St = St[0]), St) if (D >= 0 && D <= T.width - z && H >= 0 && H <= T.height - k) {
              let Ut = at.getBoundFramebuffer(N.READ_FRAMEBUFFER);
              at.bindFramebuffer(N.READ_FRAMEBUFFER, St);
              let Gt = T.textures[ft], se = Gt.format, Pt = Gt.type;
              T.textures.length > 1 && N.readBuffer(N.COLOR_ATTACHMENT0 + ft);
              let ee = Td(Gt);
              if (ee.__formatReadable === false) throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");
              if (ee.__typeReadable === false) throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");
              let be = N.createBuffer();
              N.bindBuffer(N.PIXEL_PACK_BUFFER, be), N.bufferData(N.PIXEL_PACK_BUFFER, dt.byteLength, N.STREAM_READ), N.readPixels(D, H, z, k, st.convert(se), st.convert(Pt), 0), N.bindBuffer(N.PIXEL_PACK_BUFFER, null), at.bindFramebuffer(N.READ_FRAMEBUFFER, Ut);
              let ge = N.fenceSync(N.SYNC_GPU_COMMANDS_COMPLETE, 0);
              return N.flush(), await Lp(N, ge, 4), N.bindBuffer(N.PIXEL_PACK_BUFFER, be), N.getBufferSubData(N.PIXEL_PACK_BUFFER, 0, dt), N.bindBuffer(N.PIXEL_PACK_BUFFER, null), N.deleteBuffer(be), N.deleteSync(ge), dt;
            } else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.");
          }, this.copyFramebufferToTexture = function(T, D = null, H = 0) {
            let z = Math.pow(2, -H), k = Math.floor(T.image.width * z), dt = Math.floor(T.image.height * z), Ct = D !== null ? D.x : 0, ft = D !== null ? D.y : 0;
            Ht.setTexture2D(T, 0), at.activeTexture(N.TEXTURE0), N.copyTexSubImage2D(N.TEXTURE_2D, H, 0, 0, Ct, ft, k, dt), at.unbindTexture();
          }, this.copyTextureToTexture = function(T, D, H = null, z = null, k = 0, dt = 0) {
            let Ct, ft, St, Ut, Gt, se, Pt, ee, be, ge = T.isCompressedTexture ? T.mipmaps[dt] : T.image;
            if (H !== null) Ct = H.max.x - H.min.x, ft = H.max.y - H.min.y, St = H.isBox3 ? H.max.z - H.min.z : 1, Ut = H.min.x, Gt = H.min.y, se = H.isBox3 ? H.min.z : 0;
            else {
              let ae = Math.pow(2, -k);
              Ct = Math.floor(T.width * ae), ft = Math.floor(T.height * ae), T.isDataArrayTexture ? St = ge.depth : T.isData3DTexture ? St = Math.floor(ge.depth * ae) : St = 1, Ut = 0, Gt = 0, se = 0;
            }
            z !== null ? (Pt = z.x, ee = z.y, be = z.z) : (Pt = 0, ee = 0, be = 0);
            let pe = st.convert(D.format), Ve = st.convert(D.type), It;
            D.isData3DTexture ? (Ht.setTexture3D(D, 0), It = N.TEXTURE_3D) : D.isDataArrayTexture || D.isCompressedArrayTexture ? (Ht.setTexture2DArray(D, 0), It = N.TEXTURE_2D_ARRAY) : (Ht.setTexture2D(D, 0), It = N.TEXTURE_2D), at.activeTexture(N.TEXTURE0), at.pixelStorei(N.UNPACK_FLIP_Y_WEBGL, D.flipY), at.pixelStorei(N.UNPACK_PREMULTIPLY_ALPHA_WEBGL, D.premultiplyAlpha), at.pixelStorei(N.UNPACK_ALIGNMENT, D.unpackAlignment);
            let $e = at.getParameter(N.UNPACK_ROW_LENGTH), ce = at.getParameter(N.UNPACK_IMAGE_HEIGHT), Ti = at.getParameter(N.UNPACK_SKIP_PIXELS), Ge = at.getParameter(N.UNPACK_SKIP_ROWS), da = at.getParameter(N.UNPACK_SKIP_IMAGES);
            at.pixelStorei(N.UNPACK_ROW_LENGTH, ge.width), at.pixelStorei(N.UNPACK_IMAGE_HEIGHT, ge.height), at.pixelStorei(N.UNPACK_SKIP_PIXELS, Ut), at.pixelStorei(N.UNPACK_SKIP_ROWS, Gt), at.pixelStorei(N.UNPACK_SKIP_IMAGES, se);
            let ci = T.isDataArrayTexture || T.isData3DTexture, Ai = D.isDataArrayTexture || D.isData3DTexture;
            if (T.isDepthTexture) {
              let ae = zt.get(T), Fe = zt.get(D), vn = zt.get(ae.__renderTarget), ve = zt.get(Fe.__renderTarget);
              at.bindFramebuffer(N.READ_FRAMEBUFFER, vn.__webglFramebuffer), at.bindFramebuffer(N.DRAW_FRAMEBUFFER, ve.__webglFramebuffer);
              for (let Pe = 0; Pe < St; Pe++) ci && (N.framebufferTextureLayer(N.READ_FRAMEBUFFER, N.COLOR_ATTACHMENT0, zt.get(T).__webglTexture, k, se + Pe), N.framebufferTextureLayer(N.DRAW_FRAMEBUFFER, N.COLOR_ATTACHMENT0, zt.get(D).__webglTexture, dt, be + Pe)), N.blitFramebuffer(Ut, Gt, Ut + Ct, Gt + ft, Pt, ee, Pt + Ct, ee + ft, N.DEPTH_BUFFER_BIT, N.NEAREST);
              at.bindFramebuffer(N.READ_FRAMEBUFFER, null), at.bindFramebuffer(N.DRAW_FRAMEBUFFER, null);
            } else if (k !== 0 || T.isRenderTargetTexture || zt.has(T)) {
              let ae = zt.get(T), Fe = zt.get(D);
              at.bindFramebuffer(N.READ_FRAMEBUFFER, O), at.bindFramebuffer(N.DRAW_FRAMEBUFFER, G);
              for (let vn = 0; vn < St; vn++) ci ? N.framebufferTextureLayer(N.READ_FRAMEBUFFER, N.COLOR_ATTACHMENT0, ae.__webglTexture, k, se + vn) : N.framebufferTexture2D(N.READ_FRAMEBUFFER, N.COLOR_ATTACHMENT0, N.TEXTURE_2D, ae.__webglTexture, k), Ai ? N.framebufferTextureLayer(N.DRAW_FRAMEBUFFER, N.COLOR_ATTACHMENT0, Fe.__webglTexture, dt, be + vn) : N.framebufferTexture2D(N.DRAW_FRAMEBUFFER, N.COLOR_ATTACHMENT0, N.TEXTURE_2D, Fe.__webglTexture, dt), k !== 0 ? N.blitFramebuffer(Ut, Gt, Ut + Ct, Gt + ft, Pt, ee, Pt + Ct, ee + ft, N.COLOR_BUFFER_BIT, N.NEAREST) : Ai ? N.copyTexSubImage3D(It, dt, Pt, ee, be + vn, Ut, Gt, Ct, ft) : N.copyTexSubImage2D(It, dt, Pt, ee, Ut, Gt, Ct, ft);
              at.bindFramebuffer(N.READ_FRAMEBUFFER, null), at.bindFramebuffer(N.DRAW_FRAMEBUFFER, null);
            } else Ai ? T.isDataTexture || T.isData3DTexture ? N.texSubImage3D(It, dt, Pt, ee, be, Ct, ft, St, pe, Ve, ge.data) : D.isCompressedArrayTexture ? N.compressedTexSubImage3D(It, dt, Pt, ee, be, ge.width, ge.height, St, pe, ge.data) : N.texSubImage3D(It, dt, Pt, ee, be, Ct, ft, St, pe, Ve, ge) : T.isDataTexture ? N.texSubImage2D(N.TEXTURE_2D, dt, Pt, ee, Ct, ft, pe, Ve, ge.data) : T.isCompressedTexture ? N.compressedTexSubImage2D(N.TEXTURE_2D, dt, Pt, ee, ge.width, ge.height, pe, ge.data) : N.texSubImage2D(N.TEXTURE_2D, dt, Pt, ee, Ct, ft, pe, Ve, ge);
            at.pixelStorei(N.UNPACK_ROW_LENGTH, $e), at.pixelStorei(N.UNPACK_IMAGE_HEIGHT, ce), at.pixelStorei(N.UNPACK_SKIP_PIXELS, Ti), at.pixelStorei(N.UNPACK_SKIP_ROWS, Ge), at.pixelStorei(N.UNPACK_SKIP_IMAGES, da), dt === 0 && D.generateMipmaps === true && D.mipmapsAutoUpdate === true && N.generateMipmap(It), at.unbindTexture();
          }, this.initRenderTarget = function(T) {
            zt.get(T).__webglFramebuffer === void 0 && Ht.setupRenderTarget(T);
          }, this.initTexture = function(T) {
            T.isCubeTexture ? Ht.setTextureCube(T, 0) : T.isData3DTexture ? Ht.setTexture3D(T, 0) : T.isDataArrayTexture || T.isCompressedArrayTexture ? Ht.setTexture2DArray(T, 0) : Ht.setTexture2D(T, 0), at.unbindTexture();
          }, this.resetState = function() {
            q = 0, V = 0, Q = null, at.reset(), mt.reset();
          }, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
        }
        get coordinateSystem() {
          return hn;
        }
        get outputColorSpace() {
          return this._outputColorSpace;
        }
        set outputColorSpace(t) {
          this._outputColorSpace = t;
          let e = this.getContext();
          e.drawingBufferColorSpace = ne._getDrawingBufferColorSpace(t), e.unpackColorSpace = ne._getUnpackColorSpace();
        }
      };
    }
  });

  // safety-dashboard/site-scene.js
  var site_scene_exports = {};
  __export(site_scene_exports, {
    createPark: () => createPark
  });
  function groundTexture() {
    const surface = document.createElement("canvas");
    surface.width = PLAN_WIDTH;
    surface.height = PLAN_HEIGHT;
    const ctx = surface.getContext("2d");
    const trace = (points) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    };
    const stroke = (width, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    ctx.lineJoin = "round";
    ctx.fillStyle = "#506676";
    ctx.fillRect(0, 0, PLAN_WIDTH, PLAN_HEIGHT);
    for (const area of LAWNS) {
      trace(area.map(pixels));
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#42785c";
      ctx.fillRect(0, 0, PLAN_WIDTH, PLAN_HEIGHT);
      ctx.fillStyle = "rgba(168,210,144,.08)";
      for (let x = 0; x < PLAN_WIDTH; x += 116) ctx.fillRect(x, 0, 58, PLAN_HEIGHT);
      ctx.restore();
      stroke(8, "#2b5f4c");
    }
    const roads = [
      NORTH_ROAD,
      SOUTH_ROAD,
      [[541, 1025], [541, 30], [1262, 31], [2255, 38], [2335, 334], [2409, 597], [2567, 595], [2618, 854], [2643, 1510], [2179, 1510]],
      [[541, 320], [541, 1025], SOUTH_ROAD[2]],
      [[752, 31], [752, 1025]],
      [[1262, 31], [1262, 324]],
      [[1262, 167], [1545, 167], [1545, 31]],
      [[1545, 167], [1545, 325]],
      [[1700, 31], [1700, 326]],
      [[1896, 36], [1896, 327], [2335, 334]],
      [[2109, 37], [2109, 329]],
      [[1896, 181], [2109, 182]],
      [[1895, 711], [1894, 1029]],
      [[752, 847], [1344, 848]],
      [[1569, 849], [1895, 851], [2618, 854]],
      [[2455, 596], [2455, 1511]],
      [[2127, 851], [2127, 1513], [1894, 1513], [1739, 1513]],
      [[752, 1558], [752, 1511], [1221, 1513]],
      [[1894, 1513], [1894, 1558]],
      [[983, 848], [969, 1512]],
      [[1222, 848], [1221, 1558]],
      [[1569, 849], [1569, 1558]],
      [[1764, 1029], [1764, 1396], [1894, 1396]],
      [[1221, 1155], [1764, 1155]],
      [[1221, 1273], [1569, 1273]],
      [[1221, 1420], [1569, 1420]],
      [[969, 1201], [1221, 1201]],
      [[969, 1312], [1221, 1312]],
      [[1894, 1215], [2055, 1215], [2055, 964], [1894, 964]],
      [[2179, 1510], [2179, 1195], [2637, 1195]],
      [[2455, 1044], [2628, 1044]],
      [[90, 327], [232, 289], [477, 287], [477, 34], [109, 31], [109, 287], [232, 289]],
      [[234, 33], [234, 289]],
      [[355, 34], [355, 288]],
      [[141, 623], [260, 623]],
      [[189, 842], [252, 835], [252, 695], [465, 695], [465, 1370], [373, 1370], [252, 835]],
      [[320, 1114], [465, 1114]],
      [[350, 1230], [465, 1230]]
    ];
    for (const [width, color] of [[29, "#a0b5ba"], [25, "#243746"], [1.8, "#dcc894"]]) {
      if (width < 2) ctx.setLineDash([13, 12]);
      for (const road of roads) {
        trace(road);
        stroke(width, color);
      }
    }
    ctx.setLineDash([]);
    ctx.fillStyle = "#c0d3d4";
    for (const [x, y] of [
      [541, 320],
      [752, 321],
      [1262, 324],
      [1896, 327],
      [752, 847],
      [752, 1025],
      [1222, 848],
      [1222, 1028],
      [1895, 851],
      [1894, 1029],
      [2455, 854]
    ]) {
      for (let i = -10; i <= 10; i += 5) {
        ctx.fillRect(x + i, y + 28, 3, 13);
        ctx.fillRect(x + 28, y + i, 13, 3);
      }
    }
    for (const [x, y, w, d, color] of [
      [439, 1400, 67, 116, "#407e9b"],
      [2473, 1397, 86, 90, "#42849a"],
      [2565, 1221, 56, 53, "#5e9c92"],
      [2565, 1290, 56, 177, "#c6a452"]
    ]) {
      ctx.fillStyle = "#b5ced1";
      ctx.fillRect(x - 4, y - 4, w + 8, d + 8);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, d);
    }
    ctx.fillStyle = "#bdcbd1";
    for (let i = 0; i < 16; i++) ctx.fillRect(276, 803 + 13 * i, 68, 3);
    trace(SITE_POLYGON.map(pixels));
    ctx.closePath();
    stroke(32, "#265c50");
    stroke(6, "#7ad2dc");
    const texture = new Eh(surface);
    texture.colorSpace = en;
    return texture;
  }
  function buildGround(scene) {
    const outline = new Yi();
    SITE_POLYGON.forEach(([u, v], i) => {
      const x = (u - 0.5) * 1e3, z = (v - 0.5) * DEPTH;
      if (i) outline.lineTo(x, -z);
      else outline.moveTo(x, -z);
    });
    outline.closePath();
    const base = new Ho(outline, { depth: 12, bevelEnabled: false });
    base.rotateX(-Math.PI / 2);
    const slab = new Ie(base, new sl({ color: 2711930 }));
    slab.position.y = -12.2;
    const surface = new Yo(outline);
    const { position, uv: uv3 } = surface.attributes;
    for (let i = 0; i < position.count; i++) {
      uv3.setXY(i, 0.5 + position.getX(i) / 1e3, 0.5 + position.getY(i) / DEPTH);
    }
    surface.rotateX(-Math.PI / 2);
    const map2 = groundTexture();
    const ground = new Ie(surface, new sl({ map: map2 }));
    ground.receiveShadow = true;
    scene.add(slab, ground);
    return () => {
      map2.dispose();
      for (const mesh of [ground, slab]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    };
  }
  function buildPark(scene) {
    const releaseGround = buildGround(scene);
    const blocks = [], drums = [], trees = [];
    function put(group, x, y, base, width, depth, h, color, angle = 0) {
      const matrix = new Wt().makeRotationY(-angle);
      matrix.scale({ x: width * PLAN_UNIT, y: h, z: depth * PLAN_UNIT });
      matrix.setPosition(toX(x), base + h / 2, toZ(y));
      group.push({ matrix, color });
    }
    const box = (...args) => put(blocks, ...args);
    const drum = (x, y, base, diameter, h, color) => put(drums, x, y, base, diameter, diameter, h, color);
    const steel = 9546170, dark = 2376537, silver = 13294047, gold = 15580007;
    for (const [u02, v0, u1, v1, h, color, style, name] of BUILDINGS) {
      const x = (u02 + u1) * PLAN_WIDTH / 2, y = (v0 + v1) * PLAN_HEIGHT / 2;
      const w = (u1 - u02) * PLAN_WIDTH, d = (v1 - v0) * PLAN_HEIGHT;
      box(x, y, 0, w + 5, d + 5, 1, dark);
      box(x, y, 1, w, d, h - 2, steel);
      for (let level = 5; level < h - 2; level += 7) {
        box(x, y, level, w + 1, d + 1, 1.9, dark);
      }
      box(x, y, h - 1, w + 3, d + 3, 0.8, silver);
      box(x, y, h - 0.2, w, d, 0.6, color);
      if (style === "process") {
        if (name === "\u5FAA\u73AF\u6C34\u7AD9") continue;
        for (let dx2 = -w / 2 + 15; dx2 < w / 2 - 9; dx2 += 36) {
          box(x + dx2, y, h + 0.4, 18, d * 0.78, 2, dark);
          for (let dy2 = -d / 2 + 18; dy2 < d / 2 - 6; dy2 += 32) {
            drum(x + dx2, y + dy2, h + 2.4, 13, 3.5, silver);
          }
        }
        box(x, y, h + 6, w * 0.95, 3, 1, steel);
      } else if (style === "flat") {
        box(x, y, h + 0.4, w - 6, d - 6, 0.5, 6586257);
        box(x - w / 4, y + d / 5, h + 0.9, Math.min(28, w / 3), 14, 1.8, silver);
      } else {
        const wide = w > d;
        const length = wide ? w : d;
        for (let n = -length / 2 + 10; n < length / 2; n += 16) {
          box(
            x + (wide ? n : 0),
            y + (wide ? 0 : n),
            h + 0.4,
            wide ? 1.8 : w - 3,
            wide ? d - 3 : 1.8,
            0.45,
            9812684
          );
        }
        if (style === "hall") {
          for (const side of [-1, 1]) {
            box(
              x + (wide ? 0 : side * w / 4),
              y + (wide ? side * d / 4 : 0),
              h + 0.85,
              wide ? w * 0.81 : 6,
              wide ? 6 : d * 0.81,
              0.8,
              11720674
            );
          }
        }
      }
    }
    for (const x of [815, 873, 909, 948, 985]) box(x, 166, 34, 15, 207, 4, silver);
    for (const y of [83, 127, 178, 232, 256]) {
      box(899, y, 38, 165, 6, 2, 11322839);
      box(1145, y, 34, 121, 9, 3, silver);
      box(1205, y + 10, 34, 9, 29, 3, silver);
    }
    function tank(x, y, size, h) {
      drum(x, y, 0, size + 4, 1.5, dark);
      drum(x, y, 1.5, size, h - 1.5, 11059150);
      drum(x, y, h * 0.68, size + 1, 1, 4355478);
      drum(x, y, h, size + 1, 0.8, silver);
      drum(x, y, h + 0.8, size * 0.36, 0.7, 7903147);
    }
    for (const [x, y, nx2, ny2, stepX, stepY, size, h] of [
      [1440, 72, 4, 3, 24, 23, 19, 17],
      [1356, 204, 6, 1, 24, 0, 20, 14],
      [1737, 175, 1, 4, 0, 30, 25, 17],
      [1730, 94, 2, 5, 16, 14, 11, 13],
      [2178, 247, 1, 1, 0, 0, 51, 20],
      [2401, 694, 1, 1, 0, 0, 60, 12],
      [1703, 918, 1, 4, 0, 19, 15, 13],
      [1645, 1084, 5, 2, 19, 34, 16, 12],
      [2532, 940, 2, 2, 34, 34, 29, 19],
      [2496, 1147, 1, 1, 0, 0, 30, 14],
      [2241, 1280, 1, 5, 0, 22, 18, 14],
      [2422, 1280, 1, 9, 0, 15, 12, 16]
    ]) {
      for (let i = 0; i < nx2; i++) {
        for (let j = 0; j < ny2; j++) tank(x + i * stepX, y + j * stepY, size, h);
      }
    }
    for (const [y, count] of [[890, 4], [952, 6]]) {
      for (let i = 0; i < count; i++) {
        const x = 1270 + 32 * i;
        drum(x, y, 9, 28, 6, steel);
        drum(x, y, 15, 23, 0.6, dark);
        for (const a of [0.4, 2]) box(x, y, 15.6, 20, 3, 0.5, silver, a);
      }
    }
    for (const [x, y, h] of [[680, 774, 57], [680, 818, 51], [680, 868, 40], [2523, 706, 54]]) {
      tank(x, y, 22, h);
      for (let level = 10; level < h - 2; level += 10) drum(x, y, level, 25, 1.4, gold);
    }
    for (const rack of PIPE_RACKS) {
      for (let i = 1; i < rack.length; i++) {
        const [x0, y0] = rack[i - 1], [x1, y1] = rack[i];
        const angle = Math.atan2(y1 - y0, x1 - x0);
        const length = Math.hypot(x1 - x0, y1 - y0);
        const count = Math.ceil(length / 80);
        for (let k = 0; k < count; k++) {
          const x = x0 + (x1 - x0) * k / count, y = y0 + (y1 - y0) * k / count;
          box(x, y, 0, 4, 5, RACK_HEIGHT - 2, dark, angle);
          box(x, y, RACK_HEIGHT - 2, 5, 18, 1, gold, angle);
        }
        for (const offset of [-4, 4]) {
          box(
            (x0 + x1) / 2 - offset * Math.sin(angle),
            (y0 + y1) / 2 + offset * Math.cos(angle),
            RACK_HEIGHT - 1,
            length + 6,
            4,
            1,
            silver,
            angle
          );
        }
      }
    }
    for (const [x0, y0, x1, y1] of [
      [42, 13, 2236, 14],
      [68, 69, 181, 559],
      [783, 348, 1861, 354],
      [779, 819, 1538, 820],
      [778, 376, 778, 798],
      [1870, 377, 1869, 671],
      [1920, 361, 2304, 361],
      [2156, 910, 2156, 1493],
      [215, 690, 229, 785],
      [635, 378, 718, 378],
      [473, 546, 236, 546]
    ]) {
      const count = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 20);
      for (let i = 0; i <= count; i++) {
        put(
          trees,
          x0 + (x1 - x0) * i / count,
          y0 + (y1 - y0) * i / count,
          0,
          15,
          15,
          5 + i % 4,
          [4757621, 3766620, 6199649][i % 3]
        );
      }
    }
    const material = new sl();
    const batches = [];
    function batch(geometry, items) {
      if (!items.length) return;
      const mesh = new Eo(geometry, material, items.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      items.forEach(({ matrix, color }, index) => {
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, new bt(color));
      });
      scene.add(mesh);
      batches.push(mesh);
    }
    batch(new Xi(), blocks);
    batch(new Rr(0.5, 0.5, 1, 20), drums);
    batch(new Rr(0.08, 0.5, 1, 6), trees);
    return () => {
      for (const mesh of batches) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
      releaseGround();
    };
  }
  function createPark(canvas, context) {
    const renderer = new fm({ canvas, context });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const camera = new zs(-1, 1, 1, -1, 1, 4200);
    function setCamera(yaw, elevation) {
      const horizontal = Math.cos(elevation) * 1400;
      camera.position.set(Math.sin(yaw) * horizontal, Math.sin(elevation) * 1400, Math.cos(yaw) * horizontal);
      camera.lookAt(0, 0, 0);
    }
    setCamera(YAW, ELEVATION);
    const scene = new Mo();
    const sun = new pl(16774364, 2.35);
    sun.position.set(-490, 830, 380);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -600, right: 600, top: 550, bottom: -550, far: 1800 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.45;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    const refreshShadow = () => {
      renderer.shadowMap.needsUpdate = true;
    };
    canvas.addEventListener("webglcontextrestored", refreshShadow);
    scene.add(new ul(14216959, 7836079, 1.75), sun);
    const release = buildPark(scene);
    return {
      render({ width, height, cx: cx2, cy: cy2, scale, yaw = YAW, elevation = ELEVATION }) {
        if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) || canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
          renderer.setSize(width, height);
        }
        setCamera(yaw, elevation);
        camera.left = -cx2 / scale;
        camera.right = (width - cx2) / scale;
        camera.top = cy2 / scale;
        camera.bottom = (cy2 - height) / scale;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      },
      dispose() {
        canvas.removeEventListener("webglcontextrestored", refreshShadow);
        release();
        sun.shadow.dispose();
        renderer.dispose();
      }
    };
  }
  var toX, toZ, pixels;
  var init_site_scene = __esm({
    "safety-dashboard/site-scene.js"() {
      init_three();
      init_site_model();
      toX = (x) => (x - PLAN_WIDTH / 2) * PLAN_UNIT;
      toZ = (y) => (y - PLAN_HEIGHT / 2) * PLAN_UNIT;
      pixels = ([u, v]) => [u * PLAN_WIDTH, v * PLAN_HEIGHT];
    }
  });

  // safety-dashboard/command-metrics.js
  init_site_model();
  function inspectionQuality(checks, asOf) {
    const summary = { valid: 0, missed: 0, blocked: 0, unknown: 0, due: [], rate: null };
    for (const check of checks) {
      if (!check.due || check.due > asOf) continue;
      const latest = check.attempts?.reduce((last, result) => {
        if (!result.time || result.time > asOf || last && last.time > result.time) return last;
        return result;
      }, null);
      let outcome = "unknown";
      if (latest?.outcome === "valid" && latest.evidence) outcome = "valid";
      else if (latest?.outcome === "blocked") outcome = "blocked";
      else if (latest?.outcome === "missed" || Array.isArray(check.attempts) && !latest) outcome = "missed";
      summary[outcome]++;
      summary.due.push({ ...check, latest, outcome });
    }
    if (summary.due.length) summary.rate = Math.round(1e3 * summary.valid / summary.due.length) / 10;
    return summary;
  }
  function robotState(robot) {
    if (robot.status === "danger" || robot.status === "fault") return "fault";
    if (robot.online === false) return "offline";
    if (robot.online !== true || !robot.status) return "unknown";
    if (robot.status === "charging") return "charging";
    if (robot.status === "returning" || robot.label === "\u8FD4\u822A\u4E2D") return "returning";
    if (robot.status !== "safe") return "unknown";
    if (robot.taskId) return "executing";
    return "standby";
  }
  function fleetSummary(robots, guards, patrols) {
    const occupied = new Set([
      ...guards.filter((g) => ["guarding", "paused"].includes(g.state)),
      ...patrols.filter((p) => p.state === "running")
    ].map((item) => item.robotId));
    const counts = { online: 0, ready: 0, executing: 0, charging: 0, fault: 0, returning: 0, standby: 0, offline: 0, unknown: 0 };
    for (const robot of robots) {
      const state2 = robotState(robot);
      counts[state2]++;
      if (robot.online === true) counts.online++;
      if (state2 === "standby" && robot.dispatchable === true && !occupied.has(robot.id)) counts.ready++;
    }
    return counts;
  }
  function guardSummary(guards) {
    const permits = /* @__PURE__ */ new Set();
    const executions = /* @__PURE__ */ new Set();
    const counts = { guarding: 0, pending: 0, completed: 0, paused: 0, terminated: 0, unknown: 0 };
    for (const guard of guards) {
      if (guard.ticketNo) permits.add(guard.ticketNo);
      for (const run of guard.executions || []) {
        if (run.id && run.startedAt) executions.add(run.id);
      }
      counts[Object.hasOwn(counts, guard.state) ? guard.state : "unknown"]++;
    }
    return { ...counts, permits: permits.size, tasks: guards.length, executions: executions.size };
  }
  function alertSummary(alerts) {
    const open = alerts.filter(isOpenAlert).sort((a, b) => b.time.localeCompare(a.time));
    const critical = open.filter((a) => a.level === "danger");
    const others = open.filter((a) => a.level !== "danger");
    const dispatched = open.filter((a) => a.state === "\u5DF2\u53D1\u5355\u5904\u7F6E").length;
    return { open: [...critical, ...others], critical, others, dispatched };
  }
  function compareSamples(item) {
    const { remote, robot } = item;
    if (!Number.isFinite(remote?.value) || !Number.isFinite(robot?.value)) return { reason: "\u7F3A\u6570\u636E" };
    if (remote.quality !== "valid" || robot.quality !== "valid") return { reason: "\u5F85\u590D\u6838" };
    if (!remote.time || remote.time !== robot.time) return { reason: "\u4E0D\u540C\u6B65" };
    if (!remote.unit || remote.unit !== robot.unit) return { reason: "\u5355\u4F4D\u4E0D\u7B26" };
    const delta = Number((robot.value - remote.value).toFixed(item.precision ?? 2));
    return { delta, unit: remote.unit === "%" ? "\u767E\u5206\u70B9" : remote.unit };
  }

  // safety-dashboard/site-map.js
  init_site_model();
  var MIN_TILT = 20 * Math.PI / 180;
  var MAX_TILT = 78 * Math.PI / 180;
  var iconPaths = {
    robot: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M12 3v3M8 11v2m8-2v2M1 10v4m22-4v4M7 18v2m10-2v2"/>',
    work: '<path d="M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6"/>',
    dock: '<path d="M14 2 4 14h7l-1 8 10-13h-7z" fill="currentColor"/>',
    alert: '<path d="M12 2 1 21h22Z" fill="currentColor"/><path stroke="var(--bg-deep)" stroke-width="2.8" d="M12 9v4m0 4v.1"/>',
    ap: '<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a5 5 0 0 1 6 0M12 20v.1"/>',
    point: '<circle cx="12" cy="12" r="7" fill="currentColor" stroke="white" stroke-width="3"/>'
  };
  var layerNames = { robot: "\u673A\u5668\u4EBA", dock: "\u5145\u7535\u623F", point: "\u5DE1\u68C0\u70B9", ap: "AP \u8BBE\u5907", work: "\u4F5C\u4E1A\u770B\u62A4", alert: "\u544A\u8B66" };
  var pinOrder = { point: 0, work: 1, robot: 2, alert: 3, dock: 4, ap: 5 };
  var labelOffsets = [
    [0, 0],
    [0, -16],
    [0, 16],
    [-18, 0],
    [18, 0],
    [-16, -16],
    [16, -16],
    [-16, 16],
    [16, 16],
    [0, -26],
    [0, 26],
    [-30, 10],
    [30, 10],
    [-30, -10],
    [30, -10],
    [-28, -22],
    [28, -22],
    [-28, 22],
    [28, 22],
    // Fill gaps between the existing candidates without extending the search radius.
    [-22, -16],
    [22, -16],
    [-22, 16],
    [22, 16],
    [-16, -20],
    [16, -20],
    [-16, 20],
    [16, 20],
    [0, -30],
    [0, 30]
  ];
  var byId = (id2) => document.getElementById(id2);
  var clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  function makePin(item, labels) {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = `site-pin pin-${item.kind}`;
    pin.dataset.feature = item.id;
    pin.dataset.status = item.state || item.status || "";
    const details = [layerNames[item.kind], item.id, item.name, item.label];
    if (item.kind === "work") details.push(item.status, item.method, item.robot, item.route);
    if (item.kind === "alert") {
      pin.dataset.level = item.level;
      details.push(item.level === "danger" ? "\u4E25\u91CD" : item.level === "warn" ? "\u8B66\u544A" : "", item.defect, item.state);
    }
    pin.title = details.filter(Boolean).join(" \xB7 ");
    pin.setAttribute("aria-label", pin.title);
    pin.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[item.kind]}</svg>`;
    const caption = item.kind === "robot" ? item.id : item.kind === "work" ? item.name : item.kind === "alert" && item.level === "danger" ? "\u4E25\u91CD" : "";
    if (labels && caption) {
      const name = document.createElement("span");
      name.textContent = caption;
      pin.append(name);
    }
    return pin;
  }
  function addShape(group, type, className, points, id2) {
    const shape = document.createElementNS("http://www.w3.org/2000/svg", type);
    shape.setAttribute("points", points.map((p) => `${p.x},${p.y}`).join(" "));
    shape.setAttribute("class", className);
    if (id2) shape.dataset.feature = id2;
    group.append(shape);
    return shape;
  }
  var intersects = ({ x, y, w, h }, b) => Math.abs(x - b.x) < (w + b.w) / 2 + 3 && Math.abs(y - b.y) < (h + b.h) / 2 + 3;
  var overlaps = (rect, boxes) => boxes.some((box) => intersects(rect, box));
  function coversRoute({ x, y, w, h }, segments) {
    const rx2 = w / 2 + 4, ry2 = h / 2 + 4;
    return segments.some(([a, b]) => {
      const dx2 = b.x - a.x, dy2 = b.y - a.y;
      return Math.abs(x - (a.x + b.x) / 2) <= rx2 + Math.abs(dx2) / 2 && Math.abs(y - (a.y + b.y) / 2) <= ry2 + Math.abs(dy2) / 2 && Math.abs((x - a.x) * dy2 - (y - a.y) * dx2) <= rx2 * Math.abs(dy2) + ry2 * Math.abs(dx2);
    });
  }
  function routePopupPosition(points, anchor, width, height, w, h) {
    const segments = points.slice(1).map((point, i) => [points[i], point]);
    const candidates = [];
    for (const left of [width - w - 56, 12]) {
      const low = height - h - (left < 250 ? 96 : 8);
      for (const top of [clamp(anchor.y - h / 2, 8, low), 8, low]) candidates.push({ left, top });
    }
    if (h + 8 <= height - 180) candidates.push({ left: width - w - 48, top: 8 });
    let best, score = Infinity;
    for (const { left, top } of candidates) {
      const box = { x: left + w / 2, y: top + h / 2, w, h };
      const hits = segments.filter((segment) => coversRoute(box, [segment])).length;
      const cost = hits + (intersects(box, { ...anchor, w: 160, h: 110 }) ? segments.length + 1 : 0);
      if (cost < score) {
        score = cost;
        best = { left, top };
      }
      if (!score) return best;
    }
    return best;
  }
  function placePins(pins, project, width, height, used, segments, popup, focusId) {
    const leaders = byId("map-leaders");
    leaders.replaceChildren();
    const anchors = pins.map(({ item, pin }) => {
      const anchor = project(item.coords);
      pin.hidden = !anchor || anchor.x < 0 || anchor.x > width || anchor.y < 0 || anchor.y > height;
      return pin.hidden ? null : { ...anchor, w: 8, h: 8 };
    });
    for (const [index, { pin, item, w, h }] of pins.entries()) {
      let consider = function(dx2, dy2) {
        const x2 = clamp(anchor.x + dx2, w / 2 + 3, width - w / 2 - 3);
        const y2 = clamp(anchor.y + dy2, h / 2 + 3, height - h / 2 - 3);
        const rect = { x: x2, y: y2, w, h };
        const distance = Math.hypot(x2 - anchor.x, y2 - anchor.y);
        if (distance >= score || overlaps(rect, used) || avoidPopup && intersects(rect, popup)) return;
        const displaced = distance > 0;
        if ((lifted || displaced) && intersects(rect, anchor)) return;
        const leader = [[anchor, rect]];
        const cost = distance + (overlaps(rect, otherAnchors) ? 110 : 0) + ((displaced || item.kind !== "point") && coversRoute(rect, segments) ? 96 : 0) + (displaced && obstacles.some((box) => coversRoute(box, leader)) ? 145 : 0);
        if (cost < score) {
          score = cost;
          best = rect;
        }
      };
      const anchor = anchors[index];
      if (!anchor) continue;
      const avoidPopup = popup && item.id === focusId;
      const lifted = item.kind === "work" || item.kind === "robot";
      const rise = h / 2 + 16;
      const side = w / 2 + 16;
      const otherAnchors = anchors.filter((other) => other && (other.x !== anchor.x || other.y !== anchor.y));
      const obstacles = used.filter((box) => !intersects(anchor, box));
      let best, score = Infinity;
      if (!lifted) consider(0, 0);
      if (score > 0) {
        const rows = [0, -rise, rise, -44, 44, -58, 58, -76, 76, -98, 98];
        for (const dx2 of [0, side / 2, -side / 2, side, -side, 1.5 * side, -1.5 * side, 2 * side, -2 * side]) {
          for (const dy2 of rows) {
            if (dx2 || dy2) consider(dx2, dy2);
          }
          if (score <= rise) break;
        }
      }
      if (!best && w && h) {
        for (let y2 = h / 2 + 3; y2 <= height - h / 2; y2 += h / 2) {
          for (let x2 = w / 2 + 3; x2 <= width - w / 2; x2 += w / 2) consider(x2 - anchor.x, y2 - anchor.y);
        }
      }
      if (!best) best = { x: anchor.x, y: anchor.y, w, h };
      const { x, y } = best;
      used.push(best);
      pin.style.left = x + "px";
      pin.style.top = y + "px";
      if (x !== anchor.x || y !== anchor.y) {
        segments.push([anchor, best]);
        const line = addShape(leaders, "polyline", "leader lead-" + item.kind, [anchor, best], item.id);
        const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        dot.setAttribute("class", "site-anchor anchor-" + item.kind);
        dot.setAttribute("cx", anchor.x);
        dot.setAttribute("cy", anchor.y);
        dot.setAttribute("r", item.kind === "robot" ? 4.5 : 3);
        dot.dataset.feature = item.id;
        if (item.kind === "alert") line.dataset.level = dot.dataset.level = item.level;
        if (item.kind === "work" || item.kind === "robot") line.dataset.status = dot.dataset.status = pin.dataset.status;
        if (item.kind === "robot") leaders.append(dot);
        else leaders.prepend(dot);
        used.push(anchor);
      }
    }
  }
  function placeBuildingLabels(labels, project, scale, orbit, show, used, segments, width, height) {
    const sideX = Math.abs(Math.cos(YAW + orbit.yaw)) * Math.cos(orbit.elevation);
    const sideZ = Math.abs(Math.sin(YAW + orbit.yaw)) * Math.cos(orbit.elevation);
    for (const { el, anchor, area, spanX, spanZ, w, h } of labels) {
      el.hidden = true;
      if (!show) continue;
      const footprint = spanX ? area * Math.sin(orbit.elevation) + (spanX * sideX + spanZ * sideZ) * anchor[2] : area;
      if (footprint * scale < Math.min(360, w * h / 4)) continue;
      const point = project(anchor);
      if (!point) continue;
      for (const [dx2, dy2] of labelOffsets) {
        const x = point.x + dx2, y = point.y + dy2;
        if (x < w / 2 || x > width - w / 2 || y < h / 2 || y > height - h / 2) continue;
        const rect = { x, y, w, h };
        if (overlaps(rect, used) || coversRoute(rect, segments)) continue;
        used.push(rect);
        el.style.left = x + "px";
        el.style.top = y + "px";
        el.hidden = false;
        break;
      }
    }
  }
  function renderBoard(items, layers) {
    const board = byId("task-board");
    if (!board) return;
    board.replaceChildren();
    for (const kind of ["route", "work"]) {
      const patrol = kind === "route";
      if (patrol ? !layers.route : !layers.work && !layers.zones) continue;
      const tasks = items.filter((i) => i.kind === kind);
      const row = document.createElement("div");
      row.className = `task-row row-${kind}`;
      const title = document.createElement("strong");
      title.textContent = patrol ? "\u5DE1\u68C0\u8DEF\u7EBF" : "\u4F5C\u4E1A\u770B\u62A4";
      row.append(title);
      if (!tasks.length) row.append("\u6682\u65E0\u7B26\u5408\u6761\u4EF6\u7684\u4EFB\u52A1");
      for (const task of tasks) {
        const button = document.createElement("button");
        button.dataset.feature = task.id;
        button.dataset.status = task.state;
        button.title = [task.id, task.name, task.status, task.robot || task.bot].join(" \xB7 ");
        const name = document.createElement("span");
        name.textContent = patrol ? `${task.bot} \xB7 ${task.name}` : task.name;
        const status = document.createElement("b");
        status.textContent = patrol ? task.prog : task.status;
        button.append(name, status);
        row.append(button);
      }
      board.append(row);
    }
  }
  function createSiteMap({ onSelect, onMove, onEmpty, onOrbit }) {
    const root = byId("map");
    const canvas = byId("site-scene");
    const aerial = byId("site-image");
    aerial.style.clipPath = "polygon(" + SITE_POLYGON.map(([u, v]) => u * 100 + "% " + v * 100 + "%").join(",") + ")";
    const plane = byId("btn-plane");
    const notice = byId("map-notice");
    const pinLayer = byId("site-pins");
    const labelLayer = byId("building-labels");
    const paths = byId("patrol-paths");
    const regions = byId("map-regions");
    const controls = document.querySelectorAll(".map-tools, .orbit-panel, .map-compass");
    const controller = new AbortController();
    const { signal } = controller;
    let park, frame, drag, layers, selected, waypoint;
    let width = root.clientWidth, height = root.clientHeight;
    let zoom = 1, center = siteCoord(0.5, 0.5);
    let fit = 1;
    let flat = false;
    let dirty = true;
    let pins = [], features = [];
    let orbit = { yaw: 0, elevation: ELEVATION };
    const labelSpecs = [
      ...BUILDINGS.filter((b) => b[7]).map(([u02, v0, u1, v1, height2, , , name]) => ({
        anchor: siteCoord((u02 + u1) / 2, (v0 + v1) / 2, height2),
        name,
        spanX: (u1 - u02) * 1e3,
        spanZ: (v1 - v0) * DEPTH,
        area: (u1 - u02) * 1e3 * (v1 - v0) * DEPTH
      })),
      ...LANDMARKS.map(([u, v, height2, name]) => ({ anchor: siteCoord(u, v, height2), area: 650, name }))
    ].sort((a, b) => b.area - a.area);
    const buildingLabels = labelSpecs.map((spec) => {
      const el = document.createElement("span");
      el.className = "building-label";
      el.textContent = spec.name;
      if (labelLayer) labelLayer.append(el);
      return { ...spec, el };
    });
    for (const label of buildingLabels) {
      label.w = label.el.offsetWidth;
      label.h = label.el.offsetHeight;
    }
    const outline = SITE_POLYGON.map(([u, v]) => siteCoord(u, v));
    function fitSite() {
      const corners = outline.map((coords) => projectSite(coords, flat, orbit));
      const halfW = Math.max(...corners.map((p) => Math.abs(p.x)));
      const halfH = Math.max(...corners.map((p) => Math.abs(p.y)));
      fit = Math.min((width - 32) / (2 * halfW), (height - 76) / (2 * halfH));
    }
    function scale() {
      return zoom * fit;
    }
    function project(coords) {
      const point = projectSite(coords, flat, orbit);
      if (!point) return null;
      const origin = projectSite(center, flat, orbit);
      const k = scale();
      return { x: width / 2 + (point.x - origin.x) * k, y: height / 2 + (point.y - origin.y) * k };
    }
    function compassAngle() {
      if (flat) return orbit.yaw;
      const angleOf = (yaw, elevation) => Math.atan2(Math.sin(yaw), Math.cos(yaw) * Math.sin(elevation));
      return angleOf(YAW + orbit.yaw, orbit.elevation);
    }
    function paintCompass() {
      const compass = document.querySelector(".map-compass");
      if (compass) compass.style.transform = `rotate(${compassAngle()}rad)`;
    }
    function paint() {
      frame = 0;
      if (document.hidden || !width || !height || !layers) return;
      if (dirty) {
        fitSite();
        const { x: cx2, y: cy2 } = project(siteCoord(0.5, 0.5));
        if (flat) {
          aerial.style.width = `${1e3 * scale()}px`;
          aerial.style.left = `${cx2}px`;
          aerial.style.top = `${cy2}px`;
          aerial.style.transform = `translate(-50%, -50%) rotate(${orbit.yaw}rad)`;
        } else if (park) {
          park.render({ width, height, cx: cx2, cy: cy2, scale: scale(), yaw: YAW + orbit.yaw, elevation: orbit.elevation });
        }
        paintCompass();
        dirty = false;
      }
      paths.replaceChildren();
      regions.replaceChildren();
      const activeRoute = features.find((item) => item.kind === "route" && item.id === selected);
      const segments = [];
      for (const item of features) {
        if (item.kind === "work" && layers.zones) {
          const polygon = item.guardZone.map(project);
          if (polygon.length < 3 || polygon.includes(null)) continue;
          addShape(regions, "polygon", `guard-zone ${item.state}`, polygon, item.id);
          addShape(regions, "polygon", "zone-hatch", polygon);
        }
        if (item.kind === "route") {
          const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
          if (activeRoute && item !== activeRoute) {
            group.setAttribute("class", "route-muted");
            paths.prepend(group);
          } else paths.append(group);
          for (const [part, coords] of [["past", item.path], ["next", item.futurePath]]) {
            const line = coords?.map(project);
            if (!line || line.length < 2 || line.includes(null)) continue;
            for (let i = 1; i < line.length; i++) segments.push([line[i - 1], line[i]]);
            const track = item.driveType === "\u6302\u8F68";
            if (track) addShape(group, "polyline", "route-rail", line, item.id);
            addShape(group, "polyline", "route-bed", line, item.id);
            addShape(group, "polyline", `route-line ${part}`, line, item.id);
          }
        }
      }
      const used = Array.from(controls, (el) => {
        const size = el.classList.contains("map-compass") ? Math.hypot(el.offsetWidth, el.offsetHeight) : 0;
        return {
          x: el.offsetLeft - root.offsetLeft + el.offsetWidth / 2,
          y: el.offsetTop - root.offsetTop + el.offsetHeight / 2,
          w: size || el.offsetWidth,
          h: size || el.offsetHeight
        };
      });
      const target = activeRoute && waypoint && project(waypoint);
      if (target) {
        const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        ring.setAttribute("class", "route-waypoint");
        ring.setAttribute("cx", target.x);
        ring.setAttribute("cy", target.y);
        ring.setAttribute("r", 10);
        paths.append(ring);
        used.push({ ...target, w: 22, h: 22 });
      }
      onMove();
      const card = selected && byId("map-popup-body");
      let popup;
      if (card && card.offsetWidth) {
        const rect = card.getBoundingClientRect();
        const mapRect = root.getBoundingClientRect();
        popup = {
          x: (rect.left + rect.width / 2 - mapRect.left) * width / mapRect.width,
          y: (rect.top + rect.height / 2 - mapRect.top) * height / mapRect.height,
          w: card.offsetWidth,
          h: card.offsetHeight
        };
      }
      placePins(pins, project, width, height, used, segments, popup, activeRoute?.bot || selected);
      placeBuildingLabels(buildingLabels, project, scale(), orbit, !flat && layers.labels, used, segments, width, height);
    }
    function invalidate(viewChanged = true) {
      if (viewChanged) dirty = true;
      if (!frame && !signal.aborted && !document.hidden) frame = requestAnimationFrame(paint);
    }
    function setView(value, location) {
      zoom = clamp(value, 0.7, 4);
      center = location;
      byId("zoom-in").disabled = zoom >= 4;
      byId("zoom-out").disabled = zoom <= 0.7;
      invalidate();
    }
    function changeZoom(factor, x = 0, y = 0) {
      const level = clamp(zoom * factor, 0.7, 4);
      const shift = (1 - zoom / level) / scale();
      setView(level, offsetSite(center, x * shift, y * shift, flat, orbit));
    }
    function focus(coords, level = 1.85) {
      if (projectSite(coords, flat, orbit)) setView(level, coords);
    }
    function rotateBy(delta) {
      orbit.yaw = ((orbit.yaw + delta + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      invalidate();
      onOrbit?.();
    }
    function tiltBy(delta) {
      if (flat) return;
      orbit.elevation = clamp(orbit.elevation + delta, MIN_TILT, MAX_TILT);
      invalidate();
      onOrbit?.();
    }
    function resetOrbit() {
      orbit = { yaw: 0, elevation: ELEVATION };
      dirty = true;
    }
    function getOrbit() {
      return {
        yaw: orbit.yaw,
        elevation: orbit.elevation,
        yawDeg: Math.round(orbit.yaw * 180 / Math.PI),
        elevationDeg: flat ? 90 : Math.round(orbit.elevation * 180 / Math.PI)
      };
    }
    function switchPlane(isFlat, message = "") {
      flat = isFlat;
      root.classList.toggle("is-flat", flat);
      notice.textContent = message;
      canvas.hidden = flat;
      aerial.hidden = !flat;
      if (flat && !aerial.src) aerial.src = "safety-dashboard/assets/site-map-2d.jpg";
      plane.textContent = flat ? "3D" : "2D";
      plane.title = flat ? "\u5207\u6362\u4E09\u7EF4\u573A\u7AD9" : "\u5207\u6362\u4FEF\u89C6\u5E73\u9762\u56FE";
      plane.setAttribute("aria-label", plane.title);
      byId("btn-orbit-up").disabled = flat;
      byId("btn-orbit-down").disabled = flat;
      invalidate();
      if (park) onOrbit?.();
    }
    async function initScene() {
      plane.disabled = true;
      try {
        const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
        if (!gl) throw new Error("WebGL2");
        const { createPark: createPark2 } = await Promise.resolve().then(() => (init_site_scene(), site_scene_exports));
        if (signal.aborted) return;
        park = createPark2(canvas, gl);
        plane.disabled = false;
        invalidate();
      } catch {
        switchPlane(true, "\u4E09\u7EF4\u573A\u666F\u4E0D\u53EF\u7528\uFF0C\u5DF2\u5207\u6362\u81F3\u5E73\u9762\u56FE");
      }
    }
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      plane.disabled = true;
      switchPlane(true, "\u4E09\u7EF4\u6E32\u67D3\u4E2D\u65AD\uFF0C\u5DF2\u5207\u6362\u81F3\u5E73\u9762\u56FE");
    }, { signal });
    canvas.addEventListener("webglcontextrestored", () => {
      plane.disabled = !park;
      notice.textContent = "\u4E09\u7EF4\u573A\u666F\u5DF2\u6062\u590D\uFF0C\u53EF\u5207\u6362\u81F3 3D";
    }, { signal });
    aerial.onerror = () => {
      notice.textContent = "\u5E73\u9762\u56FE\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u672C\u5730\u5E95\u56FE\u6587\u4EF6";
    };
    plane.addEventListener("click", () => switchPlane(!flat), { signal });
    byId("zoom-in").addEventListener("click", () => changeZoom(1.3), { signal });
    byId("zoom-out").addEventListener("click", () => changeZoom(1 / 1.3), { signal });
    root.addEventListener("wheel", (event) => {
      event.preventDefault();
      const bounds = root.getBoundingClientRect();
      const kx2 = bounds.width ? width / bounds.width : 1;
      const ky2 = bounds.height ? height / bounds.height : 1;
      changeZoom(event.deltaY > 0 ? 0.9 : 1.1, (event.clientX - bounds.left) * kx2 - width / 2, (event.clientY - bounds.top) * ky2 - height / 2);
    }, { signal, passive: false });
    root.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
    root.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.button !== 2 || !event.isPrimary) return;
      if (event.button === 2 || event.shiftKey) {
        drag = { orbit: true, left: event.clientX, top: event.clientY, yaw: orbit.yaw, elevation: orbit.elevation };
      } else {
        drag = { left: event.clientX, top: event.clientY, center };
      }
    }, { signal });
    root.addEventListener("pointermove", (event) => {
      if (!drag || !event.isPrimary || !event.buttons) return;
      const dx2 = event.clientX - drag.left;
      const dy2 = event.clientY - drag.top;
      const bounds = root.getBoundingClientRect();
      const kx2 = bounds.width ? width / bounds.width : 1;
      const ky2 = bounds.height ? height / bounds.height : 1;
      if (drag.orbit) {
        if (!drag.moved && Math.hypot(dx2, dy2) < 4) return;
        drag.moved = true;
        orbit.yaw = drag.yaw + dx2 * kx2 * 6e-3;
        if (!flat) orbit.elevation = clamp(drag.elevation - dy2 * ky2 * 3e-3, MIN_TILT, MAX_TILT);
        invalidate();
        onOrbit?.();
        return;
      }
      if (!drag.moved && Math.hypot(dx2, dy2) < 4) return;
      drag.moved = true;
      root.setPointerCapture(event.pointerId);
      setView(zoom, offsetSite(drag.center, -dx2 * kx2 / scale(), -dy2 * ky2 / scale(), flat, orbit));
    }, { signal });
    root.addEventListener("pointercancel", () => {
      drag = null;
    }, { signal });
    function select(event) {
      const target = event.target.closest("[data-feature]");
      if (target) onSelect(target.dataset.feature);
      else if (root.contains(event.target)) onEmpty();
    }
    root.addEventListener("click", (event) => {
      if (!drag?.moved || !event.detail) select(event);
      drag = null;
    }, { signal });
    const board = byId("task-board");
    if (board) board.addEventListener("click", select, { signal });
    const observer = new ResizeObserver(() => {
      width = root.clientWidth;
      height = root.clientHeight;
      invalidate();
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", () => invalidate(), { signal });
    window.addEventListener("pagehide", (event) => {
      if (event.persisted) return;
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      park?.dispose();
    }, { signal });
    initScene();
    return {
      project,
      focus,
      reset: () => {
        resetOrbit();
        setView(1, siteCoord(0.5, 0.5));
        onOrbit?.();
      },
      rotateBy,
      tiltBy,
      getOrbit,
      update(items, ui2, focusId, focusWaypoint) {
        layers = getLayers(ui2);
        features = visibleFeatures(items, ui2);
        selected = focusId;
        waypoint = focusWaypoint;
        renderBoard(features, layers);
        pins = features.filter((item) => item.kind !== "route" && (item.kind !== "work" || layers.work)).map((item) => ({ item, pin: makePin(item, layers.labels) }));
        pinLayer.replaceChildren(...pins.map(({ pin }) => pin));
        pins.sort((a, b) => pinOrder[a.item.kind] - pinOrder[b.item.kind]);
        for (const entry of pins) {
          entry.w = entry.pin.offsetWidth;
          entry.h = entry.pin.offsetHeight;
          entry.pin.classList.toggle("selected", entry.item.id === selected);
        }
        invalidate(false);
      }
    };
  }

  // safety-dashboard/app.js
  init_site_model();
  var defaultLayers = () => ({
    mode: "all",
    labels: true,
    robots: true,
    points: true,
    docks: true,
    route: true,
    work: true,
    zones: true,
    workStatus: "all",
    alerts: true,
    aps: false,
    pointAreas: { A: true, B: true, C: true, E: true }
  });
  var robotFilter = "all";
  window.robotFilter = robotFilter;
  var state = {
    currentRobotId: "R-07",
    currentTaskId: "T-01",
    viewMode: "global",
    selectedRobotIds: ["R-07", "R-12", "R-02", "R-11", "R-05"],
    currentAlertId: null,
    alertView: null,
    currentDockId: null,
    currentEvidenceMode: "normal",
    pointAlertDecision: {},
    autoplayEnabled: true,
    autoplayIndex: 0,
    lastClick: { type: null, id: null },
    taskFilter: "all",
    currentInspectionPointId: null,
    currentMonitorPointId: null,
    currentMetricKey: null,
    lastAlertAction: null,
    alertPanelVisible: false,
    envMetricPopupKey: "O2",
    envHistoryRange: 7,
    envFocusPointIndex: 0,
    currentControlRobotId: null,
    mapUi: defaultLayers(),
    autoRotate: false,
    alertCarouselPage: 0,
    alertCarouselPauseUntil: 0,
    alertCarouselPaused: false,
    alertCarouselHover: false
  };
  var envRealtimeTicker = null;
  var alertCarouselTimer = null;
  var ROBOT_MILEAGE_KM = {
    "R-07": 4820,
    "R-12": 3960,
    "R-02": 2740,
    "R-11": 3210,
    "R-05": 3920
  };
  var ENV_METRIC_DEFS = {
    O2: { label: "\u6C27\u6C14 O2", unit: "\u6B21" },
    CH4: { label: "\u53EF\u71C3\u6C14\u4F53 CH4", unit: "\u6B21" },
    CO: { label: "\u4E00\u6C27\u5316\u78B3 CO", unit: "\u6B21" },
    H2S: { label: "\u786B\u5316\u6C22 H2S", unit: "\u6B21" }
  };
  var ATTACHMENT_SUMMARY_BASE = {
    gasSensors: { total: 24, normal: 22, offline: 2 },
    gimbals: { total: 10, normal: 9, offline: 1 }
  };
  var popupAnchor = null;
  var getRobotBizStatus = (robot) => {
    if (!robot) return "standby";
    if (robot.status === "charging") return "charging";
    if ((robot.label || "").includes("\u8FD4\u822A")) return "returning";
    if (robot.status === "danger" || robot.status === "warn") return "returning";
    if (robot.taskId) return "executing";
    return "executing";
  };
  var setAlertPanelVisible = (visible) => {
    state.alertPanelVisible = visible;
    const panel = document.getElementById("alert-center");
    if (panel) panel.style.display = visible ? "flex" : "none";
  };
  var setTimelineVisible = (visible) => {
    const tl = document.getElementById("map-popup-timeline");
    if (!tl) return;
    if (visible) renderTimeline();
    tl.style.display = visible ? "flex" : "none";
  };
  var closeMapPopup = () => {
    const el = document.getElementById("map-popup-body");
    if (el) el.style.display = "none";
    popupAnchor = null;
    setTimelineVisible(false);
  };
  var checksAtPoint = (pointId) => inspectionQuality(DATA.inspectionChecks, DATA.snapshot.time).due.filter((check) => (check.pointId || check.target) === pointId);
  var getDockQueueStats = (dock) => {
    const charging = dock.status === "charging" ? 1 : 0;
    const parked = dock.status === "safe" ? 1 : 0;
    const fullNotLeave = dock.fullNotLeave ?? (dock.status === "safe" ? 1 : 0);
    const queue = dock.queueCount ?? (dock.status === "charging" ? 1 : 0);
    return { charging, parked, fullNotLeave, queue };
  };
  var openEvidenceModal = ({
    image,
    device = "\u5DE1\u68C0\u5F71\u50CF",
    meta = "",
    title = "",
    thumbs = []
  } = {}) => {
    const modal = document.getElementById("evi-modal");
    const content = document.getElementById("evi-modal-content");
    if (!modal || !content) return;
    modal.style.display = "flex";
    content.style.backgroundImage = `url('${image || ""}')`;
    document.getElementById("modal-device").innerText = device;
    document.getElementById("modal-meta").innerText = meta;
    const titleEl = document.getElementById("evi-modal-title");
    if (titleEl) titleEl.innerText = title || `${device}${meta ? ` | ${meta}` : ""}`;
    const thumbsEl = document.getElementById("evi-modal-thumbs");
    if (thumbsEl) {
      thumbsEl.innerHTML = (thumbs || []).map((t, idx) => `
          <button class="evi-thumb ${idx === 0 ? "active" : ""}" data-img="${t.img}" data-label="${t.label || ""}">
            <span class="evi-thumb-img" style="background-image:url('${t.img}')"></span>
            <span class="evi-thumb-label">${t.label || "\u68C0\u6D4B\u9879"}</span>
          </button>
        `).join("");
      thumbsEl.querySelectorAll(".evi-thumb").forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          thumbsEl.querySelectorAll(".evi-thumb").forEach((x) => x.classList.remove("active"));
          btn.classList.add("active");
          content.style.backgroundImage = `url('${btn.dataset.img}')`;
        };
      });
    }
  };
  var positionPopupAtFeature = (coords) => {
    popupAnchor = coords;
    const el = document.getElementById("map-popup-body");
    const point = map.project(coords);
    if (!point || !el) return;
    const screen = document.getElementById("screen");
    const screenRect = screen.getBoundingClientRect();
    const scale = screenRect.width / screen.clientWidth || 1;
    const rect = document.getElementById("map").getBoundingClientRect();
    const mapLeft = (rect.left - screenRect.left) / scale;
    const mapTop = (rect.top - screenRect.top) / scale;
    const width = rect.width / scale;
    const height = rect.height / scale;
    const w = el.offsetWidth;
    if (state.lastClick.type === "route") {
      const task = DATA.tasks[state.lastClick.id];
      const points = [...task.path, ...task.futurePath.slice(1)].map(map.project);
      if (points.every(Boolean)) {
        const pos = routePopupPosition(points, point, width, height, w, el.offsetHeight);
        el.style.left = mapLeft + pos.left + "px";
        el.style.top = mapTop + pos.top + "px";
        return;
      }
    }
    const right = point.x + w + 100 <= width - 56;
    const left = right ? point.x + 100 : point.x - w - 100;
    const bottom = height - (left < 250 ? 96 : 8);
    el.style.setProperty("--popup-height", bottom - 8 + "px");
    const top = Math.min(point.y - el.offsetHeight / 2, bottom - el.offsetHeight);
    el.style.left = mapLeft + Math.max(8, Math.min(left, width - w - 56)) + "px";
    el.style.top = mapTop + Math.max(8, top) + "px";
  };
  var showRobotPopup = (robotId) => {
    try {
      closeMapPopup();
      const r = DATA.robots.find((x) => x.id === robotId);
      if (!r) {
        console.warn("[Popup] Robot not found:", robotId);
        return;
      }
      const t = DATA.tasks[r.taskId] || {};
      const activeNode = t.timeline?.nodes?.find((n) => n.status === "active") || t.timeline?.nodes?.[0];
      const taskPoints = (DATA.taskHierarchy[r.taskId]?.inspectionPoints || []).filter((point) => point.status !== "pending");
      const selectedPoint = taskPoints.find((point) => point.id === state.currentInspectionPointId) || taskPoints.at(-1);
      const metrics = selectedPoint?.monitorPoints?.[0]?.metrics;
      const formatKm = (n) => Number.isFinite(n) ? `${n.toLocaleString("en-US")} km` : "\u2014";
      const fields = [
        ["\u5F53\u524D\u4EFB\u52A1", t.taskName || "\u65E0\u6267\u884C\u4EFB\u52A1"],
        ["\u5F53\u524D\u76EE\u6807", activeNode?.name || "\u2014"],
        ["\u8FDE\u63A5\u72B6\u6001", r.online === true ? "\u5728\u7EBF" : r.online === false ? "\u79BB\u7EBF" : "\u672A\u4E0A\u62A5"],
        ["\u5269\u4F59\u7535\u91CF", Number.isFinite(r.battery) ? r.battery + "%" : "\u2014"],
        ["\u5F53\u65E5\u91CC\u7A0B", formatKm(r.dayKm)],
        ["\u7D2F\u8BA1\u91CC\u7A0B", formatKm(ROBOT_MILEAGE_KM[r.id])]
      ];
      const html = `
        <div class="map-popup fleet-popup">
            <div class="popup-header">
                <span class="popup-title">${r.id} \xB7 ${r.robotType}</span>
                <span class="tag gold">${ROBOT_BODY_STATE[robotState(r)]}</span>
                <button class="popup-close-btn" aria-label="\u5173\u95ED\u8BE6\u60C5" onclick="closeMapPopup()">\xD7</button>
            </div>
            <div class="popup-body">
                ${!r.taskId && r.task ? `<p class="robot-note">${r.task}</p>` : ""}
                <div class="popup-stats">
                  ${fields.map(([name, value]) => `<div class="popup-stat"><span class="popup-stat-label">${name}</span><span class="popup-stat-value">${value}</span></div>`).join("")}
                </div>
                <div class="popup-metrics-section">
                    <div class="popup-metrics-title">${metrics ? selectedPoint.name + " \xB7 \u91C7\u96C6\u8BB0\u5F55" : "\u6682\u65E0\u5173\u8054\u68C0\u6D4B\u8BB0\u5F55"}</div>
                    ${metrics ? buildAttachmentRealtimeCardsHtml(metrics) : ""}
                </div>
                <div class="popup-ptz">
                    <div class="ptz-header"><span>\u4E91\u53F0\u89C6\u89D2</span><span>\u6F14\u793A\u753B\u9762 \xB7 ${DATA.snapshot.time}</span></div>
                    <div class="ptz-view" style="background-image:url('${t.bgImg || makeMockImg("Demo", "#152338", "#2f4866")}')">
                        <div class="ptz-crosshair"></div><div class="ptz-overlay-text">${r.id} \xB7 CAM-01</div>
                    </div>
                </div>
            </div>
        </div>`;
      const el = document.getElementById("map-popup-body");
      if (el) {
        el.innerHTML = html;
        el.style.display = "block";
        el.style.transform = "";
      }
      positionPopupAtFeature(r.coords);
      console.log("[Popup] Robot popup shown for:", robotId);
    } catch (err) {
      console.error("[Popup] Error showing robot popup:", err);
    }
  };
  window.showRobotPopup = showRobotPopup;
  var openControlModal = (robotId) => {
    state.currentControlRobotId = robotId || state.currentRobotId || "--";
    const idEl = document.getElementById("control-robot-id");
    if (idEl) idEl.innerText = state.currentControlRobotId;
    const feedback2 = document.getElementById("control-feedback");
    if (feedback2) feedback2.innerText = "\u5C31\u7EEA\uFF0C\u7B49\u5F85\u63A7\u5236\u6307\u4EE4\u3002";
    const selectedRobot = DATA.robots.find((r) => r.id === state.currentControlRobotId);
    const taskData = selectedRobot?.taskId ? DATA.tasks[selectedRobot.taskId] : null;
    const viewScreen = document.getElementById("control-view-screen");
    if (viewScreen) {
      viewScreen.style.backgroundImage = `url('${taskData?.bgImg || makeMockImg("Control", "#152338", "#2f4866")}')`;
      viewScreen.style.filter = "grayscale(10%)";
    }
    state.currentEvidenceMode = "normal";
    document.querySelectorAll(".control-view-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.view === "optical");
    });
    const meta = document.getElementById("control-view-meta");
    if (meta) meta.innerText = `${state.currentControlRobotId} | CAM-01 | OPTICAL`;
    const modal = document.getElementById("control-modal");
    if (modal) modal.style.display = "flex";
  };
  window.openControlModal = openControlModal;
  var goDispatchCenter = (robotId = "") => {
    const ctx = robotId ? `\u8C03\u5EA6\u5165\u53E3: ${robotId}` : "\u8C03\u5EA6\u5165\u53E3";
    document.getElementById("top-context").innerText = `${ctx}\uFF08\u9996\u9875\u4EC5\u8DF3\u8F6C\uFF0C\u4E0D\u6267\u884C\uFF09`;
  };
  var goCockpit = () => {
    document.getElementById("top-context").innerText = "\u9A7E\u9A76\u8231\u5165\u53E3\uFF08\u9996\u9875\u4EC5\u8DF3\u8F6C\uFF09";
  };
  window.goDispatchCenter = goDispatchCenter;
  window.goCockpit = goCockpit;
  var showInspectionPointPopup = (pointId) => {
    try {
      closeMapPopup();
      let point = null, taskId = null, taskData = null;
      for (const tk of Object.keys(DATA.taskHierarchy)) {
        const found = DATA.taskHierarchy[tk].inspectionPoints?.find((p) => p.id === pointId);
        if (found) {
          point = found;
          taskId = tk;
          taskData = DATA.tasks[tk];
          break;
        }
      }
      if (!point) {
        console.warn("[Popup] Inspection point not found:", pointId);
        return;
      }
      const coords = INSPECTION_POINT_COORDS[pointId];
      if (!coords) {
        console.warn("[Popup] No coords for:", pointId);
        return;
      }
      const stMap = { running: "\u5DE1\u68C0\u4E2D", pending: "\u5F85\u5DE1\u68C0", completed: "\u5DF2\u5B8C\u6210", warn: "\u6709\u544A\u8B66", danger: "\u4E25\u91CD\u544A\u8B66" };
      const stTag = { running: "gold", pending: "smog", completed: "safe", warn: "warn" };
      const monitor = point.monitorPoints?.[0];
      const metrics = monitor?.metrics || {};
      const timelineNodes = taskData?.timeline?.nodes || [];
      const matchIdx = timelineNodes.findIndex((n) => {
        if (!Array.isArray(n.coords)) return false;
        return Math.abs(n.coords[0] - coords[0]) < 2e-4 && Math.abs(n.coords[1] - coords[1]) < 2e-4;
      });
      let inspectTimeText = "\u5F85\u5DE1\u68C0";
      if (point.status !== "pending" && matchIdx >= 0) {
        const endTime = timelineNodes[matchIdx]?.time || "--";
        const startTime = timelineNodes[Math.max(0, matchIdx - 1)]?.time || endTime;
        inspectTimeText = `${startTime} - ${endTime}`;
      } else if (point.status !== "pending" && point.progress) {
        inspectTimeText = `\u6700\u8FD1\u4E00\u6B21\u5DE1\u68C0\uFF08\u8FDB\u5EA6 ${point.progress}\uFF09`;
      }
      const checks = checksAtPoint(pointId);
      const gaps = checks.filter((check) => check.outcome !== "valid");
      const pointImgs = {
        optical: [
          taskData?.bgImg || makeMockImg(`${point.name} \u5149\u5B66\u603B\u89C8`, "#1f3047", "#3d5e7f"),
          makeMockImg(`${point.name} \u9600\u4F53`, "#1e2f42", "#44638b"),
          makeMockImg(`${point.name} \u63A5\u7EBF\u7AEF\u5B50`, "#20344f", "#3f5c7f"),
          makeMockImg(`${point.name} \u5916\u89C2\u9762\u677F`, "#273e55", "#476784")
        ],
        thermal: [
          makeMockImg(`${point.name} \u70ED\u6210\u50CF\u603B\u89C8`, "#3a1f1f", "#5f382a"),
          makeMockImg(`${point.name} \u6CD5\u5170\u70ED\u6591`, "#4b241f", "#743b2a"),
          makeMockImg(`${point.name} \u8F74\u627F\u6E29\u5347`, "#442121", "#63392d"),
          makeMockImg(`${point.name} \u7535\u7F06\u6E29\u5DEE`, "#3a1c23", "#5f2d36")
        ]
      };
      const pointAlert = DATA.alerts.find((a) => {
        if (!isOpenAlert(a) || !Array.isArray(a.coords)) return false;
        return Math.abs(a.coords[0] - coords[0]) < 2e-4 && Math.abs(a.coords[1] - coords[1]) < 2e-4;
      });
      const envOverviewHtml = Object.keys(metrics).slice(0, 6).map((k) => {
        const m = metrics[k];
        return `<div class="point-env-card">
                <span class="pev-name">${m.icon} ${m.label}</span>
                <span class="pev-val">${m.value}</span>
            </div>`;
      }).join("");
      const alertTab = pointAlert ? `<button class="point-photo-tab active" data-view="alert">\u5DE1\u68C0\u544A\u8B66</button>` : `<button class="point-photo-tab disabled" data-view="alert" disabled>\u5DE1\u68C0\u544A\u8B66</button>`;
      const alertImgs = {
        optical: [
          pointAlert?.bgImg || pointImgs.optical[0],
          makeMockImg(`${point.name} \u544A\u8B66-\u9600\u4F53`, "#4e1d1d", "#6d3434"),
          makeMockImg(`${point.name} \u544A\u8B66-\u63A5\u7EBF`, "#491f2a", "#6c2f41"),
          makeMockImg(`${point.name} \u544A\u8B66-\u673A\u58F3`, "#50282a", "#723f36")
        ],
        thermal: [
          makeMockImg(`${point.name} \u544A\u8B66\u70ED\u6210\u50CF1`, "#431c1c", "#6e3b2b"),
          makeMockImg(`${point.name} \u544A\u8B66\u70ED\u6210\u50CF2`, "#4e2017", "#7a4329"),
          makeMockImg(`${point.name} \u544A\u8B66\u70ED\u6210\u50CF3`, "#55241a", "#7b472d"),
          makeMockImg(`${point.name} \u544A\u8B66\u70ED\u6210\u50CF4`, "#44211f", "#6b3e33")
        ]
      };
      const alertPanelHtml = pointAlert ? `<div class="point-alert-card">
                <div class="point-photo-tabs" style="margin-bottom:8px;">
                    <button class="point-photo-tab active" data-alert-mode="optical">\u5149\u5B66\u89C6\u89D2</button>
                    <button class="point-photo-tab" data-alert-mode="thermal">\u70ED\u6210\u50CF\u89C6\u89D2</button>
                </div>
                <div class="point-photo-frame" id="point-alert-frame">
                    <div class="point-photo-grid" id="point-alert-grid"></div>
                </div>
                <div style="margin-top:8px; color:var(--text-main);">${pointAlert.time} ${pointAlert.state}</div>
                <div style="margin-top:4px">${pointAlert.defect}</div>
                <div style="margin-top:6px;color:var(--text-sub)">\u8BBE\u5907\uFF1A${pointAlert.device}</div>
                <div class="point-alert-actions">
                    <button class="point-alert-btn active" data-alert-action="detail">\u67E5\u770B\u544A\u8B66\u8BE6\u60C5</button>
                </div>
                <div class="point-alert-decision" id="point-alert-decision">${pointAlert.owner} \xB7 ${pointAlert.next}</div>
            </div>` : `<div class="point-alert-card dim">\u5F53\u524D\u70B9\u4F4D\u6682\u65E0\u544A\u8B66</div>`;
      const defaultMediaActive = pointAlert ? "" : " active";
      const defaultMediaDisplay = pointAlert ? "none" : "block";
      const defaultAlertDisplay = pointAlert ? "block" : "none";
      const html = `
        <div class="map-popup">
            <div class="popup-header">
                <span class="popup-title">${point.name}</span>
                <span class="tag ${stTag[point.status] || "smog"}">${gaps.length ? "\u5F85\u8865\u68C0" : stMap[point.status] || point.status}</span>
                <span class="popup-close-btn" onclick="closeMapPopup()">\u2715</span>
            </div>
            <div class="popup-body">
                ${gaps.map((check) => `<p class="point-gap">${check.name} \xB7 ${check.due} \u5230\u671F<br>${CHECK_LABEL[check.outcome]} \xB7 ${check.latest?.reason || "\u65E0\u6709\u6548\u8BB0\u5F55\uFF0C\u9700\u8865\u68C0"}</p>`).join("")}
                <div class="popup-stats">
                    <div class="popup-stat"><span class="popup-stat-label">\u5173\u8054\u5DE1\u68C0</span><span class="popup-stat-value">${taskData.bot} \xB7 ${taskId}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u5230\u671F\u68C0\u67E5\u9879</span><span class="popup-stat-value">${checks.length ? `\u6709\u6548 ${checks.length - gaps.length} / ${checks.length} \u9879` : "\u5C1A\u672A\u5230\u671F"}</span></div>
                </div>
                <div class="point-photo-section" ${point.status === "pending" ? "hidden" : ""}>
                    <div class="popup-metrics-title">\u5DE1\u68C0\u4FE1\u606F \xB7 \u6F14\u793A\u5F71\u50CF</div>
                    <div class="point-photo-tabs">
                        <button class="point-photo-tab${defaultMediaActive}" data-view="media">\u6700\u65B0\u5F71\u50CF</button>
                        ${alertTab}
                    </div>
                    <div id="point-media-panel" style="display:${defaultMediaDisplay};">
                        <div class="point-photo-tabs" style="margin-top:8px">
                            <button class="point-photo-tab active" data-mode="optical">\u5149\u5B66\u89C6\u89D2</button>
                            <button class="point-photo-tab" data-mode="thermal">\u70ED\u6210\u50CF\u89C6\u89D2</button>
                        </div>
                        <div class="point-photo-frame" id="point-media-frame">
                            <div class="point-photo-grid" id="point-media-grid"></div>
                        </div>
                    </div>
                    <div id="point-alert-panel" style="display:${defaultAlertDisplay}; margin-top:8px;">
                        ${alertPanelHtml}
                    </div>
                </div>
                <div class="popup-metrics-section">
                    <div class="popup-metrics-title">${point.status === "pending" ? "\u5F85\u5DE1\u68C0\uFF0C\u6682\u65E0\u672C\u6B21\u91C7\u96C6\u8BB0\u5F55" : "\u73AF\u5883\u91C7\u96C6\u8BB0\u5F55"}</div>
                    <div class="point-env-grid">${point.status === "pending" ? "" : envOverviewHtml}</div>
                </div>
            </div>
        </div>`;
      const el = document.getElementById("map-popup-body");
      if (el) {
        el.innerHTML = html;
        el.style.display = "block";
        el.style.transform = "";
        const modeTabs = el.querySelectorAll(".point-photo-tab[data-mode]");
        const alertModeTabs = el.querySelectorAll(".point-photo-tab[data-alert-mode]");
        const viewTabs = el.querySelectorAll(".point-photo-tab[data-view]");
        const mediaPanel = el.querySelector("#point-media-panel");
        const alertPanel = el.querySelector("#point-alert-panel");
        const mediaFrame = el.querySelector("#point-media-frame");
        const alertFrame = el.querySelector("#point-alert-frame");
        const mediaGrid = el.querySelector("#point-media-grid");
        const alertGrid = el.querySelector("#point-alert-grid");
        const modeFilter = {
          optical: "grayscale(10%) contrast(1.05)",
          thermal: "saturate(4) hue-rotate(120deg) contrast(1.7)"
        };
        let currentMediaMode = "optical";
        let currentAlertMode = "optical";
        const paintGrid = (targetEl, images, mode, labelsPrefix) => {
          if (!targetEl) return;
          targetEl.innerHTML = images.map((img, idx) => `
                  <button class="point-photo-cell" data-img="${img}" data-label="${labelsPrefix}${idx + 1}">
                    <span class="point-photo-cell-img" style="background-image:url('${img}'); filter:${modeFilter[mode] || "none"}"></span>
                    <span class="point-photo-cell-label">${labelsPrefix}${idx + 1}</span>
                  </button>
                `).join("");
          targetEl.querySelectorAll(".point-photo-cell").forEach((cell) => {
            cell.onclick = (ev2) => {
              ev2.stopPropagation();
              const img = cell.dataset.img;
              openEvidenceModal({
                image: img,
                title: `${point.name} | ${taskData?.bot || "--"} | ${inspectTimeText}`,
                device: point.name,
                meta: `${cell.dataset.label} | ${point.status === "pending" ? "\u5F85\u5DE1\u68C0" : "\u5DF2\u91C7\u96C6"}`,
                thumbs: images.map((t, tIdx) => ({ img: t, label: `${labelsPrefix}${tIdx + 1}` }))
              });
            };
          });
        };
        paintGrid(mediaGrid, pointImgs.optical, "optical", "\u5149\u5B66\u9879");
        if (pointAlert) paintGrid(alertGrid, alertImgs.optical, "optical", "\u544A\u8B66\u9879");
        viewTabs.forEach((tab) => {
          tab.onclick = (e) => {
            e.stopPropagation();
            if (tab.disabled) return;
            viewTabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            const isMedia = tab.dataset.view === "media";
            if (mediaPanel) mediaPanel.style.display = isMedia ? "block" : "none";
            if (alertPanel) alertPanel.style.display = isMedia ? "none" : "block";
          };
        });
        modeTabs.forEach((tab) => {
          tab.onclick = (e) => {
            e.stopPropagation();
            modeTabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            const mode = tab.dataset.mode;
            currentMediaMode = mode;
            paintGrid(mediaGrid, pointImgs[mode] || pointImgs.optical, mode, mode === "optical" ? "\u5149\u5B66\u9879" : "\u70ED\u6210\u50CF\u9879");
          };
        });
        alertModeTabs.forEach((tab) => {
          tab.onclick = (e) => {
            e.stopPropagation();
            alertModeTabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            const mode = tab.dataset.alertMode;
            currentAlertMode = mode;
            paintGrid(alertGrid, alertImgs[mode] || alertImgs.optical, mode, mode === "optical" ? "\u544A\u8B66\u9879" : "\u70ED\u6210\u50CF\u9879");
          };
        });
        if (mediaFrame) {
          mediaFrame.onclick = (e) => {
            e.stopPropagation();
            openEvidenceModal({
              image: (pointImgs[currentMediaMode] || pointImgs.optical)[0],
              title: `${point.name} | ${taskData?.bot || "--"} | ${inspectTimeText}`,
              device: point.name,
              meta: `${taskData?.bot || "--"} | ${inspectTimeText}`,
              thumbs: (pointImgs[currentMediaMode] || pointImgs.optical).map((img, idx) => ({ img, label: `${currentMediaMode === "optical" ? "\u5149\u5B66\u9879" : "\u70ED\u6210\u50CF\u9879"}${idx + 1}` }))
            });
          };
        }
        if (alertFrame && pointAlert) {
          alertFrame.onclick = (e) => {
            e.stopPropagation();
            openEvidenceModal({
              image: (alertImgs[currentAlertMode] || alertImgs.optical)[0],
              title: `${pointAlert.device} ${taskData?.bot || ""} | ${pointAlert.time}`,
              device: pointAlert.device,
              meta: `${pointAlert.time} | ${pointAlert.state}`,
              thumbs: (alertImgs[currentAlertMode] || alertImgs.optical).map((img, idx) => ({ img, label: `\u544A\u8B66\u9879${idx + 1}` }))
            });
          };
        }
        const actionBtns = el.querySelectorAll("[data-alert-action]");
        actionBtns.forEach((btn) => {
          btn.onclick = (e) => {
            e.stopPropagation();
            if (!pointAlert) return;
            locateFeature(pointAlert.id);
          };
        });
      }
      positionPopupAtFeature(coords);
      console.log("[Popup] Inspection point popup shown for:", pointId);
    } catch (err) {
      console.error("[Popup] Error showing inspection point popup:", err);
    }
  };
  window.showInspectionPointPopup = showInspectionPointPopup;
  window.closeMapPopup = closeMapPopup;
  var showDockPopup = (dockId) => {
    try {
      closeMapPopup();
      const dock = DATA.docks.find((d) => d.id === dockId);
      if (!dock) return;
      const dockStats = getDockQueueStats(dock);
      const statusText = dock.status === "charging" ? "\u670D\u52A1\u4E2D" : "\u5F85\u547D";
      const statusClass = dock.status === "charging" ? "highlight" : "safe-txt";
      const currentRobot = dock.status === "charging" ? dock.bot : "\u6682\u65E0";
      const html = `
        <div class="map-popup">
            <div class="popup-header">
                <span class="popup-title">${dock.name}</span>
                <span class="tag ${dock.status === "charging" ? "gold" : "smog"}">${statusText}</span>
                <span class="popup-close-btn" onclick="closeMapPopup()">\u2715</span>
            </div>
            <div class="popup-body">
                <div class="popup-stats">
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u72B6\u6001</span>
                        <span class="popup-stat-value ${statusClass}">${statusText}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u5145\u7535\u53F0\u6570</span>
                        <span class="popup-stat-value">${dockStats.charging}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u505C\u653E\u53F0\u6570</span>
                        <span class="popup-stat-value">${dockStats.parked}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u670D\u52A1\u673A\u5668\u4EBA</span>
                        <span class="popup-stat-value">${currentRobot}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u4E0A\u4E00\u6B21\u5145\u7535\u673A\u5668\u4EBA</span>
                        <span class="popup-stat-value">${dock.lastRobot || "--"}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u8282\u70B9\u7535\u538B</span>
                        <span class="popup-stat-value">${dock.voltage || "--"}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u7D2F\u8BA1\u5145\u7535\u6B21\u6570</span>
                        <span class="popup-stat-value">${dock.totalCharges || 0}\u6B21</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u7AD9\u70B9\u7F16\u53F7</span>
                        <span class="popup-stat-value">${dock.id}</span>
                    </div>
                </div>
                <div class="popup-metrics-section">
                    <div class="popup-metrics-title">\u7AD9\u70B9\u95E8\u9762</div>
                    <div class="point-photo-frame">
                        <div class="point-photo-image" style="background-image:url('${dock.facadeImg || makeMockImg(`${dock.name}\u95E8\u9762`, "#233043", "#4b6a8f")}')"></div>
                    </div>
                </div>
            </div>
        </div>`;
      const el = document.getElementById("map-popup-body");
      if (el) {
        el.innerHTML = html;
        el.style.display = "block";
        el.style.transform = "";
      }
      positionPopupAtFeature(dock.coords);
    } catch (err) {
      console.error("[Popup] Error showing dock popup:", err);
    }
  };
  window.showDockPopup = showDockPopup;
  var showApPopup = (apId) => {
    try {
      closeMapPopup();
      const ap2 = DATA.apDevices.find((x) => x.id === apId);
      if (!ap2) return;
      const statusText = ap2.status === "safe" ? "\u6B63\u5E38" : "\u5F02\u5E38";
      const statusClass = ap2.status === "safe" ? "safe-txt" : "danger-txt";
      const html = `
        <div class="map-popup">
            <div class="popup-header">
                <span class="popup-title">${ap2.name}</span>
                <span class="tag ${ap2.status === "safe" ? "gold" : "warn"}">${statusText}</span>
                <span class="popup-close-btn" onclick="closeMapPopup()">\u2715</span>
            </div>
            <div class="popup-body">
                <div class="popup-stats">
                    <div class="popup-stat"><span class="popup-stat-label">AP \u7F16\u53F7</span><span class="popup-stat-value">${ap2.id}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u533A\u57DF</span><span class="popup-stat-value">${ap2.area} \u533A\u57DF</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u8FD0\u884C\u72B6\u6001</span><span class="popup-stat-value ${statusClass}">${statusText}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u4FE1\u53F7\u5F3A\u5EA6</span><span class="popup-stat-value">${ap2.signal}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u9891\u6BB5/\u4FE1\u9053</span><span class="popup-stat-value">${ap2.band} / ${ap2.channel}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u5F53\u524D\u63A5\u5165\u7EC8\u7AEF</span><span class="popup-stat-value">${ap2.users}</span></div>
                    <div class="popup-stat" style="grid-column:span 2"><span class="popup-stat-label">\u6700\u8FD1\u72B6\u6001</span><span class="popup-stat-value">${ap2.uptime}</span></div>
                </div>
            </div>
        </div>`;
      const el = document.getElementById("map-popup-body");
      if (el) {
        el.innerHTML = html;
        el.style.display = "block";
        el.style.transform = "";
      }
      setTimelineVisible(false);
      positionPopupAtFeature(ap2.coords);
    } catch (err) {
      console.error("[Popup] Error showing AP popup:", err);
    }
  };
  window.showApPopup = showApPopup;
  var makeMockImg = (title, c1, c2) => {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 360'>
      <defs>
        <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stop-color='${c1}'/><stop offset='100%' stop-color='${c2}'/>
        </linearGradient>
      </defs>
      <rect width='600' height='360' fill='url(#g)'/>
      <g opacity='0.25' fill='#fff'>
        <circle cx='90' cy='70' r='50'/><circle cx='510' cy='290' r='70'/><rect x='170' y='80' width='260' height='190' rx='14'/>
      </g>
      <text x='50%' y='52%' font-size='32' text-anchor='middle' fill='#d9e3f0' font-family='Arial, sans-serif'>${title}</text>
    </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg).replaceAll("'", "%27")}`;
  };
  var north = NORTH_ROAD.map(([x, y]) => planCoord(x, y));
  var south = SOUTH_ROAD.map(([x, y]) => planCoord(x, y));
  var rail = EAST_RACK.map(([x, y]) => planCoord(x, y, RACK_HEIGHT));
  var INSPECTION_POINT_COORDS = {
    "IP-E3": north[2],
    // 合成车间南侧
    "IP-E5": north[11],
    // 循环水站北侧
    "IP-B1": south[0],
    // 2 号门
    "IP-B3": south[5]
    // 氧化一线北侧阀门
  };
  var stationA = planCoord(541, 628);
  var southDock = planCoord(1204, 1293, RACK_HEIGHT);
  var patrolPath = (route, current) => ({
    robotCoords: route[current],
    path: route.slice(0, current + 1),
    futurePath: route.slice(current)
  });
  var northPatrol = patrolPath(north, 3);
  var southPatrol = patrolPath(south, 6);
  var rackPatrol = patrolPath(rail, 2);
  var guardArea = (x0, y0, x1, y1) => [
    planCoord(x0, y0),
    planCoord(x1, y0),
    planCoord(x1, y1),
    planCoord(x0, y1)
  ];
  var sample = (value, unit, time, quality = "valid") => ({ value, unit, time, quality });
  var DATA = {
    snapshot: { date: "2026-06-24", time: "10:40" },
    // An item belongs to one scheduled run. Retries append attempts to that item.
    inspectionChecks: [
      { id: "C-01", scheduleId: "P-01", name: "\u5145\u7535\u7AD9\u5916\u89C2", target: "D-01", due: "07:15", attempts: [{ time: "07:14", outcome: "valid", evidence: "EV-01" }] },
      { id: "C-02", scheduleId: "P-01", name: "\u5145\u7535\u7AD9\u7535\u538B", target: "D-01", due: "07:30", attempts: [{ time: "07:28", outcome: "valid", evidence: "EV-02" }] },
      { id: "C-03", scheduleId: "P-05", name: "\u7BA1\u5ECA\u5165\u53E3\u5916\u89C2", target: "T-03", due: "08:35", attempts: [{ time: "08:30", outcome: "valid", evidence: "EV-03" }] },
      { id: "C-04", scheduleId: "P-05", name: "\u7BA1\u5ECA\u6CD5\u5170\u6C14\u4F53\u68C0\u6D4B", target: "A-05", due: "08:40", attempts: [{ time: "08:32", outcome: "valid", evidence: "EV-04" }] },
      { id: "C-05", scheduleId: "P-05", name: "\u4E2D\u6BB5\u7ACB\u67F1\u5916\u89C2", target: "T-03", due: "08:50", attempts: [{ time: "08:48", outcome: "valid", evidence: "EV-05" }] },
      { id: "C-06", scheduleId: "P-03", name: "\u4E3B\u95E8\u4EBA\u5458\u9632\u62A4", pointId: "IP-B1", target: "A-06", due: "09:05", attempts: [{ time: "09:03", outcome: "valid", evidence: "EV-06" }] },
      { id: "C-07", scheduleId: "P-03", name: "\u4E3B\u95E8\u901A\u9053\u5360\u7528", target: "IP-B1", due: "09:10", attempts: [] },
      { id: "C-08", scheduleId: "P-03", name: "\u6362\u70ED\u9600\u6CD5\u5170\u6D4B\u6E29", pointId: "IP-B3", target: "A-02", due: "09:20", attempts: [{ time: "09:15", outcome: "valid", evidence: "EV-08" }] },
      { id: "C-09", scheduleId: "P-02", name: "\u52A8\u529B\u7AD9\u95E8\u7981", target: "T-01", due: "09:55", attempts: [{ time: "09:50", outcome: "valid", evidence: "EV-09" }] },
      { id: "C-10", scheduleId: "P-02", name: "\u914D\u7535\u67DC\u63A5\u5934\u6D4B\u6E29", target: "A-04", due: "10:20", attempts: [{ time: "10:15", outcome: "valid", evidence: "EV-10" }] },
      { id: "C-11", scheduleId: "P-05", name: "\u51B7\u5A92\u7BA1\u7EBF\u538B\u529B\u8868", target: "A-03", due: "10:30", attempts: [{ time: "10:25", outcome: "blocked", reason: "\u955C\u5934\u5931\u7126\uFF0C\u65E0\u6CD5\u8BFB\u6570" }] },
      { id: "C-12", scheduleId: "P-02", name: "\u51B7\u51DD\u673A\u7EC4\u8F74\u627F\u542C\u8BCA", pointId: "IP-E3", target: "A-01", due: "10:35", attempts: [{ time: "10:32", outcome: "valid", evidence: "EV-12" }] },
      { id: "C-13", scheduleId: "P-02", name: "\u51B7\u51DD\u5854\u5916\u89C2", target: "IP-E5", due: "10:55", attempts: [] }
    ],
    taskHierarchy: {
      "T-01": {
        inspectionPoints: [
          {
            id: "IP-E3",
            name: "E \u533A 3 \u53F7\u673A\u7EC4",
            status: "danger",
            progress: "68%",
            monitorPoints: [
              {
                id: "MP-E3-ENV",
                name: "\u73AF\u5883\u76D1\u6D4B",
                progress: "68%",
                metrics: {
                  O2: { icon: "O\u2082", label: "\u6C27\u6C14\u6D53\u5EA6", value: "20.5%", history: ["20.4%", "20.3%", "20.2%"] },
                  CH4: { icon: "CH\u2084", label: "\u7532\u70F7\u6CC4\u6F0F", value: "1%LEL", history: ["0.8%LEL", "0.5%LEL", "0.3%LEL"] },
                  CO: { icon: "CO", label: "\u4E00\u6C27\u5316\u78B3", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  H2S: { icon: "H\u2082S", label: "\u786B\u5316\u6C22", value: "1ppm", history: ["1ppm", "0ppm", "0ppm"] },
                  TVOC: { icon: "VOC", label: "VOC\u6709\u673A\u7269", value: "0.2ppm", history: ["0.2ppm", "0.1ppm", "0.1ppm"] },
                  Noise: { icon: "\u{1F50A}", label: "\u566A\u58F0\u7B49\u7EA7", value: "85dB", history: ["83dB", "82dB", "80dB"] }
                }
              }
            ]
          },
          {
            id: "IP-E5",
            name: "E \u533A 5 \u53F7\u51B7\u51DD\u5854",
            status: "pending",
            progress: "0%",
            monitorPoints: [
              {
                id: "MP-E5-ENV",
                name: "\u73AF\u5883\u76D1\u6D4B",
                progress: "10%",
                metrics: {
                  O2: { icon: "O\u2082", label: "\u6C27\u6C14\u6D53\u5EA6", value: "20.9%", history: ["20.8%", "20.8%", "20.7%"] },
                  CH4: { icon: "CH\u2084", label: "\u7532\u70F7\u6CC4\u6F0F", value: "0%LEL", history: ["0%LEL", "0%LEL", "0%LEL"] },
                  CO: { icon: "CO", label: "\u4E00\u6C27\u5316\u78B3", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  H2S: { icon: "H\u2082S", label: "\u786B\u5316\u6C22", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  TVOC: { icon: "VOC", label: "VOC\u6709\u673A\u7269", value: "0.1ppm", history: ["0.1ppm", "0.1ppm", "0.1ppm"] },
                  Noise: { icon: "\u{1F50A}", label: "\u566A\u58F0\u7B49\u7EA7", value: "79dB", history: ["78dB", "77dB", "76dB"] }
                }
              }
            ]
          }
        ]
      },
      "T-02": {
        inspectionPoints: [
          {
            id: "IP-B1",
            name: "B \u533A\u4E3B\u95E8\u5165\u95F8\u70B9",
            status: "warn",
            progress: "60%",
            monitorPoints: [
              {
                id: "MP-B1-ENV",
                name: "\u73AF\u5883\u76D1\u6D4B",
                progress: "60%",
                metrics: {
                  O2: { icon: "O\u2082", label: "\u6C27\u6C14\u6D53\u5EA6", value: "20.6%", history: ["20.5%", "20.5%", "20.4%"] },
                  CH4: { icon: "CH\u2084", label: "\u7532\u70F7\u6CC4\u6F0F", value: "1%LEL", history: ["1%LEL", "1%LEL", "0.8%LEL"] },
                  CO: { icon: "CO", label: "\u4E00\u6C27\u5316\u78B3", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  H2S: { icon: "H\u2082S", label: "\u786B\u5316\u6C22", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  TVOC: { icon: "VOC", label: "VOC\u6709\u673A\u7269", value: "0.2ppm", history: ["0.2ppm", "0.2ppm", "0.1ppm"] },
                  Noise: { icon: "\u{1F50A}", label: "\u566A\u58F0\u7B49\u7EA7", value: "60dB", history: ["59dB", "58dB", "58dB"] }
                }
              }
            ]
          },
          {
            id: "IP-B3",
            name: "B \u533A\u6362\u70ED\u9600",
            status: "warn",
            progress: "55%",
            monitorPoints: [
              {
                id: "MP-B3-ENV",
                name: "\u73AF\u5883\u76D1\u6D4B",
                progress: "55%",
                metrics: {
                  O2: { icon: "O\u2082", label: "\u6C27\u6C14\u6D53\u5EA6", value: "20.4%", history: ["20.5%", "20.4%", "20.4%"] },
                  CH4: { icon: "CH\u2084", label: "\u7532\u70F7\u6CC4\u6F0F", value: "0%LEL", history: ["0%LEL", "0%LEL", "0%LEL"] },
                  CO: { icon: "CO", label: "\u4E00\u6C27\u5316\u78B3", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  H2S: { icon: "H\u2082S", label: "\u786B\u5316\u6C22", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  TVOC: { icon: "VOC", label: "VOC\u6709\u673A\u7269", value: "0.3ppm", history: ["0.2ppm", "0.2ppm", "0.2ppm"] },
                  Noise: { icon: "\u{1F50A}", label: "\u566A\u58F0\u7B49\u7EA7", value: "63dB", history: ["62dB", "60dB", "60dB"] }
                }
              }
            ]
          }
        ]
      },
      "T-03": {
        inspectionPoints: []
      }
    },
    workTickets: [
      {
        id: "W-01",
        ticketNo: "WT-2026-0624-001",
        name: "\u9600\u95E8\u68C0\u4FEE",
        areaName: "B \u533A\u7BA1\u5ECA",
        method: "daily",
        linkedTaskId: "T-02",
        executions: [{ id: "G-01", startedAt: "09:00", verification: "\u53CC\u4EBA\u5DF2\u6838\u9A8C", evidence: "09:15 \u5DF2\u7559\u5B58" }],
        pointId: "IP-B3",
        state: "guarding",
        robotId: "R-12",
        window: "09:00\u201311:30",
        scheduled: true,
        guardZone: guardArea(1250, 1018, 1518, 1142)
      },
      {
        id: "W-02",
        ticketNo: "WT-2026-0624-002",
        name: "\u9AD8\u5904\u4F5C\u4E1A",
        areaName: "E \u533A\u51B7\u51DD\u5854",
        method: "assigned",
        executions: [],
        pointId: "IP-E5",
        state: "pending",
        robotId: "R-11",
        window: "14:00\u201316:00",
        scheduled: true,
        guardZone: guardArea(1242, 834, 1465, 1010)
      },
      {
        id: "W-03",
        ticketNo: "WT-2026-0624-003",
        name: "\u540A\u88C5\u4F5C\u4E1A",
        areaName: "B \u533A\u4E3B\u95E8",
        method: "assigned",
        executions: [{ id: "G-02", startedAt: "08:00", endedAt: "08:40", verification: "\u53CC\u4EBA\u5DF2\u6838\u9A8C", evidence: "08:40 \u5DF2\u5F52\u6863" }],
        pointId: "IP-B1",
        state: "completed",
        robotId: "R-07",
        window: "08:00\u201308:40",
        scheduled: true,
        guardZone: guardArea(680, 1450, 796, 1551)
      }
    ],
    patrolSchedules: [
      { id: "P-01", type: "\u56DB\u8F6E", state: "completed", name: "A\u533A\u6668\u95F4\u4F8B\u884C\u5DE1\u68C0", robotId: "R-11", window: "07:00\u201307:40" },
      { id: "P-02", type: "\u56DB\u8F6E", state: "running", name: "\u52A8\u529B\u7AD9\u623F\u7EFC\u5408\u7279\u5DE1", robotId: "R-07", taskId: "T-01", window: "09:10\u201311:00" },
      { id: "P-03", type: "\u56DB\u8F6E", state: "running", name: "\u4E3B\u5E72\u9053\u4F8B\u884C\u5B89\u9632\u62A4\u536B", robotId: "R-12", taskId: "T-02", window: "09:00\u201311:30" },
      { id: "P-04", type: "\u56DB\u8F6E", state: "pending", name: "C\u533A\u4ED3\u50A8\u4F8B\u884C\u5DE1\u68C0", robotId: "R-11", window: "12:00\u201313:30" },
      { id: "P-05", type: "\u6302\u8F68", state: "running", name: "B\u533A\u7BA1\u5ECA\u6302\u8F68\u5DE1\u68C0", robotId: "R-02", taskId: "T-03", window: "08:30\u201311:00" },
      { id: "P-06", type: "\u6302\u8F68", state: "pending", name: "\u6DB2\u6C28\u7F50\u533A\u6302\u8F68\u5DE1\u68C0", robotId: null, window: "15:30\u201317:00" }
    ],
    robots: [
      { id: "R-07", online: true, dispatchable: false, dayKm: 37, status: "safe", label: "\u6267\u884C\u4E2D", task: "E\u533A|\u52A8\u529B\u7AD9\u623F\u7279\u5DE1", battery: 82, coords: northPatrol.robotCoords, taskId: "T-01", robotType: "\u56DB\u8F6E", model: "\u8F6E\u5F0F\u9632\u7206\u5DE1\u68C0\u673A\u5668\u4EBA" },
      { id: "R-12", online: true, dispatchable: false, dayKm: 31, status: "safe", label: "\u6267\u884C\u4E2D", task: "B\u533A|\u4F8B\u884C\u5B89\u9632", battery: 65, coords: southPatrol.robotCoords, taskId: "T-02", robotType: "\u56DB\u8F6E", model: "\u8F6E\u5F0F\u5B89\u9632\u5DE1\u68C0\u673A\u5668\u4EBA" },
      { id: "R-02", online: true, dispatchable: false, dayKm: 24, status: "safe", label: "\u6267\u884C\u4E2D", task: "B\u533A|\u7BA1\u5ECA\u6302\u8F68\u5DE1\u68C0", battery: 63, coords: rackPatrol.robotCoords, taskId: "T-03", robotType: "\u6302\u8F68", model: "\u8F68\u884C\u5F0F\u5DE1\u68C0\u673A\u5668\u4EBA" },
      { id: "R-11", online: true, dispatchable: false, dayKm: 12, status: "charging", label: "\u5145\u7535\u4E2D", task: "A \u533A\u5145\u6362\u7AD9\u8865\u80FD", battery: 78, coords: stationA, taskId: null, robotType: "\u56DB\u8F6E", model: "\u8F6E\u5F0F\u9632\u7206\u5DE1\u68C0\u673A\u5668\u4EBA" },
      { id: "R-05", online: true, dispatchable: false, dayKm: 0, status: "danger", label: "\u6545\u969C", task: "\u5E95\u76D8\u9A71\u52A8\u8131\u673A", battery: 45, coords: southDock, taskId: null, robotType: "\u6302\u8F68", model: "\u8F68\u884C\u5F0F\u5DE1\u68C0\u673A\u5668\u4EBA" }
    ],
    tasks: {
      "T-01": {
        bot: "R-07",
        bgImg: makeMockImg("Task T-01", "#16212f", "#274764"),
        taskName: "\u52A8\u529B\u7AD9\u623F\u7EFC\u5408\u7279\u5DE1",
        state: "running",
        driveType: "\u56DB\u8F6E",
        type: "\u4F8B\u884C\u9632\u7206",
        region: "E\u533A",
        stage: "\u524D\u5F80\u53D8\u538B\u5668",
        cov: "85%",
        inspected: 142,
        anomaly: 1,
        highRisk: 0,
        review: 2,
        prog: "33%",
        eta: "14m",
        bar: "33%",
        ...northPatrol,
        aimSafe: true,
        targetLabel: "2#\u9AD8\u538B\u673A\u7EC4",
        eviResult: "\u81EA\u52A8\u8BC6\u522B: \u672A\u89C1\u8868\u9762\u88C2\u7EB9\u53CA\u53D1\u70ED",
        eviClass: "safe-txt",
        timeline: {
          title: "\u5F53\u524D\u6267\u884C\uFF1A\u52A8\u529B\u7AD9\u623F\u5168\u57DF\u9632\u7206\u5DE1\u68C0 (R-07)",
          nodes: [
            { time: "09:50", name: "\u95E8\u7981", res: "\u2713", status: "safe", pos: "15%", coords: north[0] },
            { time: "10:15", name: "\u914D\u7535", res: "\u63A5\u5934\u6E29\u5347", alertId: "A-04", status: "warn", pos: "35%", coords: north[1] },
            { time: "10:32", name: "\u673A\u7EC4", res: "\u2716 \u5F02\u54CD", status: "danger", pop: true, pos: "55%", coords: INSPECTION_POINT_COORDS["IP-E3"], alertId: "A-01" },
            { time: "\u524D\u5F80\u4E2D(ETA 2m)", name: "\u53D8\u538B\u5668", res: "\u5F53\u524D\u76EE\u6807", status: "active", pos: "75%", coords: north[4] },
            { time: "\u5F85\u5B9A", name: "\u51B7\u51DD\u5854", res: "", status: "future", pos: "95%", coords: INSPECTION_POINT_COORDS["IP-E5"] }
          ]
        }
      },
      "T-02": {
        bot: "R-12",
        bgImg: makeMockImg("Task T-02", "#17271d", "#3a5c44"),
        taskName: "\u4E3B\u5E72\u9053\u4F8B\u884C\u5B89\u9632\u62A4\u536B",
        state: "running",
        driveType: "\u56DB\u8F6E",
        type: "\u81EA\u4E3B\u5B89\u4FDD",
        region: "B\u533A",
        stage: "\u5DE1\u822A\u626B\u63CF",
        cov: "42%",
        inspected: 64,
        anomaly: 1,
        highRisk: 1,
        review: 5,
        prog: "60%",
        eta: "7m",
        bar: "60%",
        ...southPatrol,
        aimSafe: false,
        targetLabel: "\u76EE\u6807\u4E22\u5931",
        eviResult: "\u81EA\u52A8\u8BC6\u522B: \u65E0\u5339\u914D\u4EF6 (\u9700\u4EBA\u4E3A\u4FEE\u6B63)",
        eviClass: "dim",
        timeline: {
          title: "\u5F53\u524D\u6267\u884C\uFF1A\u4E3B\u5E72\u9053\u4F8B\u884C\u5B89\u9632\u62A4\u536B (R-12)",
          nodes: [
            { time: "09:00", name: "\u5165\u53E3", res: "\u6F0F\u68C0 1 \u9879", status: "warn", pos: "25%", coords: INSPECTION_POINT_COORDS["IP-B1"] },
            { time: "09:15", name: "\u6362\u70ED\u9600", res: "\u9AD8\u6E29\u8B66\u793A", status: "warn", pos: "55%", coords: INSPECTION_POINT_COORDS["IP-B3"], alertId: "A-02" },
            { time: "\u5DE1\u822A\u626B\u63CF", name: "\u51FA\u5165\u53E3", res: "\u524D\u5F80", status: "active", pos: "85%", coords: south[12] }
          ]
        }
      },
      "T-03": {
        bot: "R-02",
        bgImg: makeMockImg("Task T-03", "#16222f", "#2b4e5f"),
        taskName: "B\u533A\u7BA1\u5ECA\u6302\u8F68\u5DE1\u68C0",
        state: "running",
        driveType: "\u6302\u8F68",
        type: "\u6302\u8F68\u5DE1\u7EBF",
        region: "B\u533A",
        stage: "\u7BA1\u5ECA\u5DE1\u7EBF\u4E2D",
        cov: "42%",
        inspected: 24,
        anomaly: 0,
        highRisk: 0,
        review: 0,
        prog: "42%",
        eta: "9m",
        bar: "42%",
        ...rackPatrol,
        aimSafe: true,
        targetLabel: "\u7BA1\u5ECA\u4E1C\u6BB5\u914D\u7535\u7BB1",
        eviResult: "\u81EA\u52A8\u8BC6\u522B: \u672A\u89C1\u5F02\u5E38",
        eviClass: "safe-txt",
        timeline: {
          title: "\u5F53\u524D\u6267\u884C\uFF1AB\u533A\u7BA1\u5ECA\u6302\u8F68\u5DE1\u68C0 (R-02)",
          nodes: [
            { time: "08:30", name: "\u7BA1\u5ECA\u5165\u53E3", res: "\u2713", status: "safe", pos: "15%", coords: rail[0] },
            { time: "08:48", name: "\u4E2D\u6BB5\u7ACB\u67F1", res: "\u2713", status: "safe", pos: "40%", coords: rail[1] },
            { time: "\u8FDB\u884C\u4E2D", name: "\u7BA1\u5ECA\u51FA\u53E3", res: "\u5F53\u524D\u76EE\u6807", status: "active", pos: "66%", coords: rail[3] },
            { time: "\u5F85\u5B9A", name: "\u4E1C\u4FA7\u5E73\u53F0", res: "", status: "future", pos: "92%", coords: rail[8] }
          ]
        }
      }
    },
    alerts: [
      {
        id: "A-01",
        time: "10:32",
        level: "danger",
        state: "\u672A\u786E\u8BA4",
        category: "device",
        taskId: "T-01",
        device: "2 \u53F7\u51B7\u51DD\u673A\u7EC4",
        loc: "E \u533A 3 \u53F7\u70B9",
        defect: "\u51B7\u51DD\u673A\u7EC4\u8F74\u627F\u5F02\u54CD",
        coords: INSPECTION_POINT_COORDS["IP-E3"],
        owner: "\u8BBE\u5907\u503C\u73ED\u7EC4",
        next: "\u73B0\u573A\u6838\u5B9E\u8F74\u627F\u5F02\u54CD",
        eviResult: "\u58F0\u8C31\u51FA\u73B0 800 Hz \u5CF0\u503C",
        lastTime: "\u6628\u65E5 15:00",
        lastResult: "\u672A\u89C1\u5F02\u54CD",
        bgImg: "safety-dashboard/assets/inspection-plant.png"
      },
      {
        id: "A-02",
        time: "09:15",
        level: "warn",
        state: "\u5DF2\u53D1\u5355\u5904\u7F6E",
        category: "infrared",
        taskId: "T-02",
        device: "B \u533A\u6362\u70ED\u9600",
        loc: "\u4E3B\u7BA1\u5ECA\u524D\u7AEF",
        defect: "\u6CD5\u5170\u9762\u6E29\u5EA6\u5347\u81F3 85 \u2103",
        coords: INSPECTION_POINT_COORDS["IP-B3"],
        owner: "\u68C0\u4FEE\u73ED",
        next: "\u590D\u6D4B\u5E76\u56DE\u4F20\u7ED3\u679C",
        eviResult: "\u6CD5\u5170\u9762\u6E29\u5EA6\u6BD4\u4E0A\u6B21\u5347\u9AD8 7 \u2103",
        lastTime: "\u672C\u5468\u4E00",
        lastResult: "78 \u2103",
        bgImg: "safety-dashboard/assets/inspection-pipe.png",
        thermalImg: "safety-dashboard/assets/inspection-thermal.png"
      },
      {
        id: "A-03",
        time: "10:25",
        level: "warn",
        state: "\u5F85\u590D\u6838",
        category: "capture",
        taskId: "T-03",
        device: "B \u533A\u51B7\u5A92\u7BA1\u7EBF",
        loc: "\u7BA1\u5ECA\u538B\u529B\u8868",
        defect: "\u538B\u529B\u8868\u8BFB\u6570\u5931\u8D25",
        coords: rail[2],
        owner: "\u5DE1\u68C0\u73ED",
        next: "\u91CD\u65B0\u5BF9\u7126\u5E76\u8865\u68C0",
        eviResult: "\u955C\u5934\u5931\u7126\uFF0C\u65E0\u6CD5\u8BFB\u6570\uFF0C\u538B\u529B\u53D8\u5316\u672A\u77E5",
        lastTime: "\u4E24\u5929\u524D",
        lastResult: "\u53EF\u8BFB"
      },
      {
        id: "A-04",
        time: "10:15",
        level: "warn",
        state: "\u5F85\u590D\u6838",
        category: "infrared",
        taskId: "T-01",
        device: "E \u533A\u914D\u7535\u67DC",
        loc: "2 \u53F7\u67DC",
        defect: "A \u76F8\u63A5\u5934\u6E29\u5EA6\u5347\u81F3 76 \u2103",
        coords: north[1],
        owner: "\u7535\u6C14\u73ED",
        next: "\u590D\u6D4B\u63A5\u5934\u6E29\u5EA6",
        eviResult: "\u7EA2\u5916\u6D4B\u6E29\u6BD4\u4E0A\u6B21\u5347\u9AD8 8 \u2103",
        lastTime: "\u6628\u65E5 09:10",
        lastResult: "68 \u2103",
        bgImg: "safety-dashboard/assets/inspection-plant.png",
        thermalImg: "safety-dashboard/assets/inspection-thermal.png"
      },
      {
        id: "A-05",
        time: "08:32",
        level: "warn",
        state: "\u672A\u786E\u8BA4",
        category: "gas",
        taskId: "T-03",
        device: "B \u533A\u7BA1\u5ECA",
        loc: "1 \u53F7\u6CD5\u5170",
        defect: "\u7532\u70F7\u6D53\u5EA6 18% LEL",
        coords: planCoord(1595, 378, RACK_HEIGHT),
        owner: "\u5B89\u5168\u503C\u73ED\u7EC4",
        next: "\u6838\u5BF9\u6C14\u4F53\u76D1\u6D4B\u8BB0\u5F55",
        eviResult: "\u7532\u70F7\u68C0\u6D4B\u8BB0\u5F55\u4E3A 18% LEL",
        lastTime: "\u6628\u65E5 08:20",
        lastResult: "0% LEL",
        bgImg: "safety-dashboard/assets/inspection-pipe.png"
      },
      {
        id: "A-06",
        time: "09:03",
        level: "warn",
        state: "\u5F85\u590D\u6838",
        category: "safeBehavior",
        taskId: "T-02",
        device: "B \u533A\u4E3B\u95E8",
        loc: "2 \u53F7\u95E8\u7981",
        defect: "\u672A\u8BC6\u522B\u5230\u5B89\u5168\u5E3D",
        coords: INSPECTION_POINT_COORDS["IP-B1"],
        owner: "\u5B89\u4FDD\u73ED",
        next: "\u6838\u5BF9\u5165\u573A\u5F71\u50CF",
        eviResult: "\u753B\u9762\u4E2D\u672A\u8BC6\u522B\u5230\u5B89\u5168\u5E3D",
        lastTime: "\u6628\u65E5 08:00",
        lastResult: "\u4F69\u6234\u6B63\u5E38",
        bgImg: "safety-dashboard/assets/inspection-road.png"
      }
    ],
    docks: [
      { id: "D-01", name: "A\u533A-\u4E3B\u5E72\u9053\u5145\u7535\u7AD9", status: "charging", bot: "R-11", lastRobot: "R-07", voltage: "398V", totalCharges: 18, fullNotLeave: 1, queueCount: 2, facadeImg: makeMockImg("A\u533A\u4E3B\u5E72\u9053\u5145\u7535\u7AD9\u95E8\u9762", "#112437", "#294c73"), coords: stationA },
      { id: "D-02", name: "C\u533A-\u4ED3\u5E93\u5907\u7528\u7AD9", status: "safe", bot: "\u7A7A\u95F2", lastRobot: "R-02", voltage: "401V", totalCharges: 12, fullNotLeave: 2, queueCount: 0, facadeImg: makeMockImg("C\u533A\u4ED3\u5E93\u5907\u7528\u7AD9\u95E8\u9762", "#1a2b2c", "#2f6164"), coords: planCoord(752, 186) },
      { id: "D-03", name: "B\u533A-\u5DE1\u68C0\u5165\u53E3\u5145\u7535\u7AD9", status: "safe", bot: "\u7A7A\u95F2", lastRobot: "R-12", voltage: "396V", totalCharges: 16, fullNotLeave: 1, queueCount: 1, facadeImg: makeMockImg("B\u533A\u5165\u53E3\u5145\u7535\u7AD9\u95E8\u9762", "#2c1d1d", "#654037"), coords: planCoord(752, 848) },
      { id: "D-04", name: "E\u533A-\u52A8\u529B\u7AD9\u623F\u5145\u7535\u7AD9", status: "safe", bot: "\u7A7A\u95F2", lastRobot: "R-11", voltage: "400V", totalCharges: 21, fullNotLeave: 3, queueCount: 0, facadeImg: makeMockImg("E\u533A\u52A8\u529B\u7AD9\u623F\u5145\u7535\u7AD9\u95E8\u9762", "#241f33", "#4a3f71"), coords: planCoord(1222, 933) },
      { id: "D-05", name: "\u5317\u4FA7-\u4E34\u505C\u8865\u80FD\u7AD9", status: "safe", bot: "\u7A7A\u95F2", lastRobot: "R-05", voltage: "399V", totalCharges: 9, fullNotLeave: 1, queueCount: 1, facadeImg: makeMockImg("\u5317\u4FA7\u4E34\u505C\u8865\u80FD\u7AD9\u95E8\u9762", "#233021", "#496b44"), coords: planCoord(2109, 182) },
      { id: "D-06", name: "\u5357\u4FA7-\u5907\u7528\u5145\u7535\u7AD9", status: "charging", bot: "R-05", lastRobot: "R-03", voltage: "397V", totalCharges: 14, fullNotLeave: 2, queueCount: 2, facadeImg: makeMockImg("\u5357\u4FA7\u5907\u7528\u5145\u7535\u7AD9\u95E8\u9762", "#2c2222", "#634646"), coords: southDock }
    ],
    apDevices: [
      { id: "AP-A1", name: "A\u533A-\u5165\u53E3AP", area: "A", status: "safe", signal: "-51dBm", channel: "CH-6", band: "2.4GHz", users: 8, uptime: "17\u5929", coords: planCoord(252, 835) },
      { id: "AP-B2", name: "B\u533A-\u5ECA\u9053AP", area: "B", status: "safe", signal: "-58dBm", channel: "CH-40", band: "5GHz", users: 5, uptime: "31\u5929", coords: planCoord(560, 907, RACK_HEIGHT) },
      { id: "AP-C3", name: "C\u533A-\u4ED3\u50A8AP", area: "C", status: "danger", signal: "-87dBm", channel: "CH-149", band: "5GHz", users: 1, uptime: "\u79BB\u7EBF 18m", coords: planCoord(2127, 1233) }
    ],
    businessOntology: {
      // 默认工厂：大为制氨（不在界面显示厂名）；以下为演示配置。
      units: [
        {
          id: "BU-ASU",
          name: "\u7A7A\u5206\u88C5\u7F6E",
          code: "ASU",
          state: "\u8FD0\u884C",
          objects: [{ name: "\u7A7A\u538B\u673A\u7EC4", count: 3 }, { name: "\u7CBE\u998F\u5854", count: 1 }, { name: "\u6C27\u538B\u673A", count: 2 }],
          comparisons: [
            { system: "GDS", metric: "\u6C27\u7EAF\u5EA6", precision: 1, remote: sample(99.6, "%", "10:38"), robot: sample(99.4, "%", "10:38") },
            { system: "SIS", metric: "\u4E3B\u51B7\u6DB2\u4F4D", precision: 1, remote: sample(82, "%", "10:38"), robot: sample(81.5, "%", "10:38") },
            { system: "CDS", metric: "\u7A7A\u5206\u8D1F\u8377", precision: 1, remote: sample(78.5, "%", "10:38"), robot: sample(78.1, "%", "10:38") }
          ]
        },
        {
          id: "BU-AMM",
          name: "\u5408\u6210\u88C5\u7F6E",
          code: "AMM",
          state: "\u8FD0\u884C",
          objects: [{ name: "\u5408\u6210\u5854", count: 2 }, { name: "\u5FAA\u73AF\u6C14\u538B\u7F29\u673A", count: 2 }, { name: "\u6C28\u5206\u79BB\u5668", count: 1 }],
          comparisons: [
            { system: "GDS", metric: "\u6C28\u6C14\u6D53\u5EA6", precision: 0, remote: sample(12, "ppm", "10:39"), robot: sample(14, "ppm", "10:39") },
            { system: "SIS", metric: "\u5408\u6210\u5854\u538B\u529B", precision: 2, remote: sample(14.2, "MPa", "10:39"), robot: sample(14.18, "MPa", "10:39") },
            { system: "CDS", metric: "\u5FAA\u73AF\u6C14\u6D41\u91CF", precision: 0, remote: sample(156e3, "Nm\xB3/h", "10:39"), robot: sample(155200, "Nm\xB3/h", "10:39") }
          ]
        }
      ]
    }
  };
  var getInspectionPointIdByCoords = (coords) => {
    if (!Array.isArray(coords) || coords.length < 2) return null;
    const [lng, lat] = coords.map(Number);
    const EPS = 2e-4;
    for (const [id2, c] of Object.entries(INSPECTION_POINT_COORDS)) {
      if (Math.abs(c[0] - lng) < EPS && Math.abs(c[1] - lat) < EPS) return id2;
    }
    return null;
  };
  var getTaskPool = () => [
    ...Object.keys(DATA.tasks).map((tk) => ({
      tk,
      name: DATA.tasks[tk].taskName,
      bot: DATA.tasks[tk].bot,
      state: DATA.tasks[tk].state || "running",
      prog: DATA.tasks[tk].prog
    })),
    { tk: "T-03", name: "A\u533A\u6668\u68C0", bot: "R-03", state: "completed", prog: "100%" },
    { tk: "T-04", name: "C\u533A\u591C\u95F4\u8986\u76D6", bot: "\u5F85\u8C03\u62E8", state: "pending", prog: "0%" }
  ];
  var ensureHierarchySelection = () => {
    const hierarchy = DATA.taskHierarchy[state.currentTaskId];
    if (!hierarchy || !hierarchy.inspectionPoints || hierarchy.inspectionPoints.length === 0) {
      state.currentInspectionPointId = null;
      state.currentMonitorPointId = null;
      state.currentMetricKey = null;
      return;
    }
    const hasPoint = hierarchy.inspectionPoints.some((p) => p.id === state.currentInspectionPointId);
    if (!hasPoint) state.currentInspectionPointId = hierarchy.inspectionPoints[0].id;
    const selectedPoint = hierarchy.inspectionPoints.find((p) => p.id === state.currentInspectionPointId);
    const monitorPoints = selectedPoint?.monitorPoints || [];
    if (monitorPoints.length === 0) {
      state.currentMonitorPointId = null;
      state.currentMetricKey = null;
      return;
    }
    const hasMonitor = monitorPoints.some((m) => m.id === state.currentMonitorPointId);
    if (!hasMonitor) state.currentMonitorPointId = monitorPoints[0].id;
    const selectedMonitor = monitorPoints.find((m) => m.id === state.currentMonitorPointId);
    const metricKeys = Object.keys(selectedMonitor?.metrics || {});
    if (!metricKeys.length) {
      state.currentMetricKey = null;
      return;
    }
    if (!metricKeys.includes(state.currentMetricKey)) state.currentMetricKey = metricKeys[0];
  };
  var withTaskSelection = (taskId, botId) => {
    state.currentTaskId = taskId;
    if (botId) state.currentRobotId = botId;
    ensureHierarchySelection();
  };
  var pad2 = (n) => String(n).padStart(2, "0");
  var formatDateTime = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  var toMetricHistoryRecords = (metric) => {
    const values = Array.isArray(metric?.history) ? metric.history : [];
    const base = /* @__PURE__ */ new Date(`${DATA.snapshot.date}T${DATA.snapshot.time}:00`);
    return values.map((value, idx) => {
      const dt = new Date(base.getTime() - idx * 24 * 60 * 60 * 1e3);
      return { time: formatDateTime(dt), value };
    });
  };
  function showTaskPopup(item) {
    const work = item.kind === "work";
    const execution = item.executions?.at(-1);
    const details = work ? [
      { label: "\u4F5C\u4E1A\u7968\u53F7", value: item.ticketNo },
      { label: "\u4F5C\u4E1A\u533A\u57DF", value: item.areaName },
      { label: "\u770B\u62A4\u65F6\u6BB5", value: item.window || "\u672A\u6392\u671F", accent: true },
      { label: "\u770B\u62A4\u65B9\u5F0F", value: item.method },
      { label: "\u4F5C\u4E1A\u6838\u9A8C", value: execution?.verification || "\u5F85\u6838\u9A8C" },
      { label: "\u6700\u8FD1\u7559\u8BC1", value: execution?.evidence || "\u6682\u65E0\u8BB0\u5F55" },
      { label: "\u5173\u8054\u5DE1\u68C0\u70B9", value: item.point?.name, target: item.pointId },
      { label: "\u6267\u884C\u673A\u5668\u4EBA", value: item.robot || "\u5F85\u5206\u914D", target: item.robot },
      ...item.route ? [{ label: "\u8DDF\u968F\u8DEF\u7EBF", value: item.route, target: item.linkedTaskId, wide: true }] : []
    ] : [
      { label: "\u4EFB\u52A1\u7F16\u53F7", value: item.id },
      { label: "\u5F53\u524D\u8FDB\u5EA6", value: item.prog || "--", accent: true },
      { label: "\u6267\u884C\u9636\u6BB5", value: item.stage },
      { label: "\u6267\u884C\u673A\u5668\u4EBA", value: item.bot, target: item.bot },
      ...(DATA.taskHierarchy[item.id]?.inspectionPoints || []).map((p) => ({ label: "\u5DE1\u68C0\u70B9", value: p.name, target: p.id }))
    ];
    const el = document.getElementById("map-popup-body");
    if (!el) return;
    const stateLabel = item.status || (work ? WORK_STATUS[item.state] : "") || item.state || "--";
    el.innerHTML = `
      <div class="map-popup task-popup ${work ? "is-work" : "is-patrol"}">
        <div class="tp-head">
          <div class="tp-head-main">
            <span class="tp-kicker">${work ? "\u4F5C\u4E1A\u770B\u62A4" : "\u5DE1\u68C0\u4EFB\u52A1"} \xB7 ${item.id}</span>
            <strong class="tp-title">${item.name}</strong>
          </div>
          <span class="tp-state is-${item.state || "running"}">${stateLabel}</span>
          <button type="button" class="popup-close-btn" aria-label="\u5173\u95ED\u8BE6\u60C5">\xD7</button>
        </div>
        <div class="tp-body">
          <div class="tp-grid">
            ${details.map((detail) => `
              <div class="tp-kv${detail.wide ? " is-wide" : ""}${detail.accent ? " is-accent" : ""}">
                <span class="tp-kv-label">${detail.label}</span>
                ${detail.target && detail.value ? `<button type="button" class="tp-link" data-target="${detail.target}">${detail.value}<i>\u203A</i></button>` : `<b class="tp-kv-value">${detail.value || "\u672A\u5173\u8054"}</b>`}
              </div>`).join("")}
          </div>
          <div class="tp-foot"><span>\u70B9\u51FB\u5E26 \u203A \u7684\u5B57\u6BB5\u53EF\u5B9A\u4F4D</span><span class="tp-foot-id">${item.id}</span></div>
        </div>
      </div>`;
    el.querySelector(".popup-close-btn").onclick = closeMapPopup;
    el.querySelectorAll(".tp-link[data-target]").forEach((btn) => {
      btn.onclick = () => locateFeature(btn.dataset.target);
    });
    el.style.display = "block";
    positionPopupAtFeature(item.coords);
  }
  var setFocus = (type, id2) => {
    state.autoplayEnabled = false;
    closeMapPopup();
    const context = document.getElementById("top-context");
    state.currentAlertId = null;
    state.currentDockId = null;
    state.viewMode = "focus";
    state.lastClick = { type, id: id2 };
    setAlertPanelVisible(type === "alert");
    if (type === "all") {
      state.autoRotate = false;
      state.lastClick = { type: null, id: null };
      state.viewMode = "global";
      context.innerText = "\u5168\u5C40\u573A\u7AD9";
      map.reset();
    } else if (type === "node") {
      const task = DATA.tasks[state.currentTaskId];
      const node = task?.timeline.nodes.find((entry) => entry.coords.join(",") === id2);
      if (!node) return;
      const point = getInspectionPointIdByCoords(node.coords);
      if (point) return locateFeature(point);
      state.lastClick = { type, id: state.currentTaskId, waypoint: node.coords };
      revealFeature({ kind: "route" });
      context.innerText = task.bot + " \xB7 " + node.name;
      map.focus(node.coords);
      setTimelineVisible(true);
    } else {
      const item = siteFeatures().find((feature) => feature.id === id2);
      if (!item || !projectSite(item.coords, false)) return;
      revealFeature(item);
      map.focus(item.coords, type === "route" ? 1.25 : 1.85);
      switch (type) {
        case "robot":
          state.currentRobotId = id2;
          if (item.taskId) withTaskSelection(item.taskId, id2);
          context.innerText = `\u5DE1\u68C0\u8FFD\u8E2A \xB7 ${id2}`;
          showRobotPopup(id2);
          setTimelineVisible(Boolean(item.taskId));
          break;
        case "inspectionPoint":
          state.currentInspectionPointId = id2;
          state.currentMonitorPointId = null;
          state.currentMetricKey = null;
          withTaskSelection(item.taskId, DATA.tasks[item.taskId].bot);
          context.innerText = `\u5DE1\u68C0\u70B9 \xB7 ${item.name}`;
          showInspectionPointPopup(id2);
          setTimelineVisible(true);
          break;
        case "alert":
          state.currentAlertId = id2;
          if (DATA.tasks[item.taskId]) withTaskSelection(item.taskId, DATA.tasks[item.taskId].bot);
          context.innerText = `\u544A\u8B66 \xB7 ${item.device}`;
          showAlertModal(item);
          break;
        case "dock":
          state.currentDockId = id2;
          context.innerText = `\u5145\u7535\u623F \xB7 ${item.name}`;
          showDockPopup(id2);
          break;
        case "ap":
          context.innerText = item.name;
          showApPopup(id2);
          break;
        case "work":
        case "route":
          if (type === "route") withTaskSelection(id2, item.bot);
          context.innerText = `${item.name} \xB7 ${item.status}`;
          showTaskPopup(item);
          setTimelineVisible(type === "route");
          break;
      }
    }
    renderAll();
  };
  window.setFocus = setFocus;
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.taskFilter = btn.dataset.filter;
      renderTaskCard();
    };
  });
  var confirmAlertBtn = document.getElementById("btn-confirm-alert");
  if (confirmAlertBtn) confirmAlertBtn.onclick = () => {
    if (!state.currentAlertId) return;
    const alt = DATA.alerts.find((a) => a.id === state.currentAlertId);
    if (alt) {
      state.lastAlertAction = {
        alertId: alt.id,
        prevState: alt.state,
        prevLevel: alt.level
      };
      alt.state = "\u5DF2\u53D1\u5355\u5904\u7F6E";
      renderAll();
    }
  };
  var clearAlertBtn = document.getElementById("btn-clear-alert");
  if (clearAlertBtn) clearAlertBtn.onclick = () => {
    if (!state.currentAlertId) return;
    const alt = DATA.alerts.find((a) => a.id === state.currentAlertId);
    if (alt) {
      state.lastAlertAction = {
        alertId: alt.id,
        prevState: alt.state,
        prevLevel: alt.level
      };
      alt.state = "\u73B0\u573A\u5DF2\u67E5\u65E0\u5F02\u5E38";
      alt.level = "safe";
      renderAll();
    }
  };
  var undoAlertBtn = document.getElementById("btn-undo-alert");
  if (undoAlertBtn) undoAlertBtn.onclick = () => {
    if (!state.lastAlertAction) return;
    const alt = DATA.alerts.find((a) => a.id === state.lastAlertAction.alertId);
    if (!alt) return;
    alt.state = state.lastAlertAction.prevState;
    alt.level = state.lastAlertAction.prevLevel;
    state.currentAlertId = alt.id;
    state.lastAlertAction = null;
    renderAll();
  };
  var setRobotFilter = (f) => {
    window.robotFilter = f;
    const filtered = f === "all" ? DATA.robots : DATA.robots.filter((r) => r.status === f);
    if (filtered.length > 0 && filtered[0].taskId) {
      withTaskSelection(filtered[0].taskId, filtered[0].id);
    }
    renderAll();
  };
  window.setRobotFilter = setRobotFilter;
  var renderAlerts = () => {
    if (!state.alertPanelVisible) return;
    const ul2 = document.getElementById("alert-list-container");
    if (!ul2) return;
    ul2.innerHTML = "";
    if (!state.currentAlertId) {
      const defaultDanger = DATA.alerts.find((a) => a.level === "danger" && (a.state === "\u672A\u786E\u8BA4" || a.state === "\u5F85\u590D\u6838"));
      const fallback = DATA.alerts[0];
      if (defaultDanger || fallback) state.currentAlertId = (defaultDanger || fallback).id;
    }
    let unack = 0;
    let ack = 0;
    const alertsToShow = state.currentAlertId ? DATA.alerts.filter((a) => a.id === state.currentAlertId) : DATA.alerts.slice(0, 1);
    alertsToShow.forEach((a) => {
      if (a.state === "\u672A\u786E\u8BA4" || a.state === "\u5F85\u590D\u6838") unack++;
      else ack++;
      const li2 = document.createElement("li");
      li2.className = `alert-row ${a.level}`;
      if (a.id === state.currentAlertId) {
        li2.style.background = "rgba(255,255,255,0.08)";
        li2.style.borderColor = "var(--text-main)";
      }
      li2.onclick = (e) => {
        e.stopPropagation();
        setFocus("alert", a.id);
      };
      let lvlLabel = a.level === "danger" ? "\u4E25\u91CD" : a.level === "warn" ? "\u8B66\u544A" : "\u63D0\u793A";
      const taskName = DATA.tasks[a.taskId] ? DATA.tasks[a.taskId].taskName : a.taskId;
      const botId = DATA.tasks[a.taskId] ? DATA.tasks[a.taskId].bot : "";
      li2.innerHTML = `
            <div class="a-ctx"><span class="a-time">${a.time}</span> <span class="a-level ${a.level}">${lvlLabel}</span><span class="a-state">${a.state}</span></div>
            <div class="a-desc">
                <strong><span class="danger-txt">[${a.defect.split("(")[0]}]</span> \u4EFB\u52A1:</strong> ${taskName}<br>
                <strong>\u673A\u4F53:</strong> ${botId} | <strong>\u70B9\u4F4D:</strong> ${a.loc} (${a.device})<br>
                <strong style="color:var(--status-${a.level});">\u7F3A\u9677\u8BE6\u60C5:</strong> ${a.defect}<br>
                <div style="font-size:10px; margin-top:4px; padding-top:4px; border-top:1px dashed rgba(255,255,255,0.1);">
                  \u4E0A\u6B21(${a.lastTime}): ${a.lastResult} <span style="margin-left:8px;color:var(--text-sub);">\u5BF9\u6BD4\u5DEE\u5F02: ${a.comp}</span>
                </div>
            </div>
        `;
      if (a.id === state.currentAlertId) {
        const eviDiv = document.createElement("div");
        eviDiv.className = "alert-evi-inline";
        eviDiv.style.cssText = "margin-top: 8px; padding: 8px; background: rgba(0,0,0,0.3); border-radius: 2px;";
        eviDiv.innerHTML = `
                <div class="evi-tabs" style="margin-bottom: 6px;">
                   <button class="e-tab ${state.currentEvidenceMode === "normal" ? "active" : ""}" data-mode="normal">\u53EF\u89C1\u5149\u8FFD\u8E2A</button>
                   <button class="e-tab ${state.currentEvidenceMode === "thermal" ? "active" : ""}" data-mode="thermal">\u70ED\u7EA2\u5916\u8FFD\u8E2A</button>
                   <button class="e-tab ${state.currentEvidenceMode === "video" ? "active" : ""}" data-mode="video">\u5DE1\u68C0\u5F02\u72B6\u7247\u6BB5</button>
                </div>
                <div class="evi-frame" style="height: 160px; cursor: pointer;" id="alert-evi-frame">
                    <div class="evi-mock" id="alert-evi-mock" style="background-image: url('${a.bgImg}');"></div>
                    <div class="target-box" style="top:30%; left:40%;">
                      <span class="target-lbl">${a.targetLabel}</span>
                    </div>
                </div>
                <div style="font-size: 10px; margin-top: 4px; display: flex; justify-content: space-between;">
                    <span class="${a.eviClass}">${a.eviResult}</span>
                    <span style="color: var(--accent-titan);">\u70B9\u51FB\u56FE\u7247\u653E\u5927\u67E5\u770B</span>
                </div>
            `;
        li2.appendChild(eviDiv);
        eviDiv.querySelectorAll(".e-tab").forEach((tab) => {
          tab.onclick = (e) => {
            e.stopPropagation();
            state.currentEvidenceMode = tab.dataset.mode;
            renderEvidence();
            renderAlerts();
          };
        });
        const eviFrame = eviDiv.querySelector("#alert-evi-frame");
        eviFrame.onclick = (e) => {
          e.stopPropagation();
          const mock = document.getElementById("alert-evi-mock");
          const img = mock?.style.backgroundImage?.replace(/^url\(["']?/, "").replace(/["']?\)$/, "") || a.bgImg;
          openEvidenceModal({
            image: img,
            title: `${a.device} ${botId} | ${a.time}`,
            device: a.device,
            meta: `${botId} | ${a.time}`,
            thumbs: [
              { img: a.bgImg, label: "\u544A\u8B66\u4E3B\u89C6\u89D2" },
              { img: makeMockImg(`${a.device} \u70ED\u5F02\u5E38`, "#4b1f1f", "#7a3f2f"), label: "\u70ED\u5F02\u5E38" },
              { img: makeMockImg(`${a.device} \u63A5\u7EBF\u7AEF\u5B50`, "#213045", "#3d6288"), label: "\u63A5\u7EBF\u7AEF\u5B50" },
              { img: makeMockImg(`${a.device} \u4EEA\u8868\u533A`, "#2b3341", "#4d6076"), label: "\u4EEA\u8868\u533A" }
            ]
          });
        };
      }
      ul2.appendChild(li2);
    });
    document.getElementById("alert-unack").innerText = unack;
    document.getElementById("alert-ack").innerText = ack;
    document.getElementById("alert-distribution").innerHTML = `
        <div class="sb-fill gold" style="width:50%" title="\u4E00\u822C\u5F02\u5E38: 50%"></div>
        <div class="sb-fill warn-txt" style="width:30%; background:#F59E0B" title="\u4E25\u91CD\u5F02\u5E38: 30%"></div>
        <div class="sb-fill danger" style="width:20%; background:#EF4444" title="\u505C\u673A\u98CE\u9669: 20%"></div>
    `;
    const actionBox = document.getElementById("alert-actions");
    const btnConfirm = document.getElementById("btn-confirm-alert");
    const btnClear = document.getElementById("btn-clear-alert");
    const btnUndo = document.getElementById("btn-undo-alert");
    const hasUndo = !!state.lastAlertAction;
    actionBox.style.display = state.currentAlertId ? "flex" : "none";
    if (!state.currentAlertId) return;
    if (hasUndo) {
      btnConfirm.style.display = "none";
      btnClear.style.display = "none";
      btnUndo.style.display = "block";
    } else {
      btnConfirm.style.display = "block";
      btnClear.style.display = "block";
      btnUndo.style.display = "none";
    }
  };
  var getFilterStyle = (mode) => {
    if (mode === "normal") return "grayscale(15%) hue-rotate(0deg)";
    if (mode === "thermal") return "saturate(4) hue-rotate(120deg) contrast(1.7)";
    return "sepia(0.3) blur(1px)";
  };
  var renderTaskCard = () => {
    const cont = document.getElementById("task-info-container");
    if (!cont) return;
    ensureHierarchySelection();
    const t = DATA.tasks[state.currentTaskId];
    const hierarchy = DATA.taskHierarchy[state.currentTaskId];
    if (!t) {
      cont.innerHTML = '<div style="color:var(--text-sub); margin-bottom:8px;">\u9009\u4E2D\u7684\u7EC8\u7AEF\u5F53\u524D\u4E0D\u5728\u5DE1\u68C0\u6D41\u5185...</div>';
      return;
    }
    const selectedPoint = hierarchy?.inspectionPoints?.find((p) => p.id === state.currentInspectionPointId);
    const selectedMonitor = selectedPoint?.monitorPoints?.find((m) => m.id === state.currentMonitorPointId);
    const selectedMetrics = selectedMonitor?.metrics || {};
    const selectedMetric = selectedMetrics[state.currentMetricKey];
    const metricDeviceMap = {
      O2: "\u50A8\u6C27\u7F50",
      CH4: "\u7532\u70F7\u7BA1\u5ECA",
      CO: "\u71C3\u70E7\u5BA4",
      H2S: "\u786B\u5316\u533A",
      TVOC: "\u6709\u673A\u6EB6\u5242\u533A",
      Noise: "\u538B\u7F29\u673A\u7EC4"
    };
    const genTasks = getTaskPool();
    const filteredTasks = state.taskFilter === "all" ? genTasks : genTasks.filter((k) => k.state === state.taskFilter);
    cont.innerHTML = `
        <div class="task-layout">
            <section class="task-section">
                <div class="section-title">\u5DE1\u68C0\u4EFB\u52A1\u5217\u8868</div>
                <div id="inspection-task-list" class="task-scroll task-scroll-lg">
                    ${filteredTasks.map((ot) => `
                        <div class="task-mini-row ${ot.tk === state.currentTaskId ? "active" : ""}" data-task-id="${ot.tk}" data-task-bot="${ot.bot}">
                            <span><b>${ot.name}</b></span><span class="task-mini-meta">${ot.prog}</span>
                        </div>
                    `).join("")}
                </div>
            </section>

            <section class="task-section task-summary">
                <h4 class="epic-name">${t.taskName}</h4>
                <div class="epic-grid">
                    <div class="eg-item"><span class="eg-lbl">\u4EFB\u52A1\u7ED3\u6784</span><span class="eg-val">${t.type}</span></div>
                    <div class="eg-item"><span class="eg-lbl">\u8D23\u4EFB\u5206\u533A</span><span class="eg-val">${t.region}</span></div>
                    <div class="eg-item"><span class="eg-lbl">\u4F5C\u4E1A\u7EC8\u7AEF</span><span class="eg-val">${t.bot}</span></div>
                    <div class="eg-item"><span class="eg-lbl">\u5F53\u524D\u9636\u6BB5</span><span class="eg-val highlight">${t.stage}</span></div>
                </div>
            </section>

            <section class="task-section">
                <div class="section-title">\u5DE1\u68C0\u70B9\u5217\u8868\uFF08\u968F\u4EFB\u52A1\u8054\u52A8\uFF09</div>
                <div id="inspection-point-list" class="task-scroll">
                    ${(hierarchy?.inspectionPoints || []).map((p) => `
                        <div class="task-mini-row ${p.id === state.currentInspectionPointId ? "active" : ""}" data-point-id="${p.id}">
                            <span><b>${p.name}</b></span><span class="task-mini-meta">${p.progress}</span>
                        </div>
                    `).join("")}
                </div>
            </section>

            <section class="task-section">
                <div class="section-title">\u76D1\u63A7\u6307\u6807</div>
                <div id="task-metric-list" class="task-metric-grid">
                    ${Object.keys(selectedMetrics).map((k) => `
                        <div class="metric-tile ${k === state.currentMetricKey ? "active" : ""}" data-metric-key="${k}">
                            <div class="metric-tile-head">
                                <span class="metric-device">${metricDeviceMap[k] || (selectedMonitor?.name || "\u8BBE\u5907")}</span>
                                <span class="metric-icon">${selectedMetrics[k].icon}</span>
                            </div>
                            <div class="metric-indicator">${selectedMetrics[k].label}</div>
                            <div class="metric-value">${selectedMetrics[k].value}</div>
                        </div>
                    `).join("")}
                </div>
                ${selectedMetric ? `
                    <div class="metric-history">
                        <div class="metric-history-title">${selectedMetric.icon} ${selectedMetric.label} \u5386\u53F2\u5217\u8868</div>
                        <div class="metric-history-grid">
                            ${toMetricHistoryRecords(selectedMetric).map((h) => `
                                <span class="metric-history-row"><span class="metric-history-time">${h.time}</span><b class="safe-txt">${h.value}</b></span>
                            `).join("")}
                        </div>
                    </div>
                ` : ""}
            </section>
        </div>
    `;
    const taskProg = document.getElementById("task-prog");
    const taskEta = document.getElementById("task-eta");
    const taskBar = document.getElementById("task-bar");
    if (taskProg) taskProg.innerText = t.prog;
    if (taskEta) taskEta.innerText = t.eta;
    if (taskBar) taskBar.style.width = t.bar;
    cont.querySelectorAll("[data-task-id]").forEach((el) => {
      el.onclick = () => {
        const taskId = el.dataset.taskId;
        if (!taskId || !DATA.tasks[taskId]) return;
        withTaskSelection(taskId, el.dataset.taskBot);
        state.autoplayEnabled = false;
        renderAll();
      };
    });
    cont.querySelectorAll("[data-point-id]").forEach((el) => {
      el.onclick = () => {
        state.currentInspectionPointId = el.dataset.pointId;
        state.currentMonitorPointId = null;
        state.currentMetricKey = null;
        ensureHierarchySelection();
        renderTaskCard();
      };
    });
    cont.querySelectorAll("[data-metric-key]").forEach((el) => {
      el.onclick = () => {
        state.currentMetricKey = el.dataset.metricKey;
        renderTaskCard();
      };
    });
  };
  var renderEvidence = () => {
    let aimSafe, targetLabel, eviResult, eviClass, bgImg;
    let titleBadge = `\u5B9E\u5F55\u8DDF\u62CD`;
    const mock = document.getElementById("evidence-mock");
    const eviRobotEl = document.getElementById("evi-robot");
    const eviDeviceEl = document.getElementById("evi-device");
    const liveTagEl = document.getElementById("live-camera-tag");
    const aimBox = document.getElementById("aim-box");
    const aimStatus = document.getElementById("aim-status");
    const eviResultEl = document.getElementById("evi-result");
    const modalContent = document.getElementById("evi-modal-content");
    const hasMainEvidence = !!(mock && eviRobotEl && eviDeviceEl && liveTagEl && aimBox && aimStatus && eviResultEl);
    if (!hasMainEvidence) {
      if (modalContent) modalContent.style.filter = getFilterStyle(state.currentEvidenceMode);
      document.querySelectorAll("#modal-evi-tabs .e-tab").forEach((tab) => {
        if (tab.dataset.mode === state.currentEvidenceMode) tab.classList.add("active");
        else tab.classList.remove("active");
      });
      return;
    }
    if (state.currentAlertId) {
      const a = DATA.alerts.find((x) => x.id === state.currentAlertId);
      aimSafe = a.aimSafe;
      targetLabel = a.targetLabel;
      eviResult = a.eviResult;
      eviClass = a.eviClass;
      bgImg = a.bgImg;
      eviRobotEl.innerText = `${DATA.tasks[a.taskId] ? DATA.tasks[a.taskId].bot : ""} | ${a.time} (\u5386\u53F2\u5F02\u5E38\u5FEB\u7167)`;
      titleBadge = "\u8BC1\u636E\u56DE\u67E5";
    } else {
      const t = DATA.tasks[state.currentTaskId];
      if (!t) return;
      aimSafe = t.aimSafe;
      targetLabel = t.targetLabel;
      eviResult = t.eviResult;
      eviClass = t.eviClass;
      bgImg = t.bgImg || makeMockImg("Live View", "#152338", "#2f4866");
      eviRobotEl.innerText = `${t.bot} | \u540C\u6B65\u5F71\u50CF`;
      targetLabel = t.targetLabel || "\u5E7F\u89D2\u5DE1\u89C6";
    }
    eviDeviceEl.innerText = state.currentAlertId ? DATA.alerts.find((a) => a.id === state.currentAlertId).device : targetLabel;
    liveTagEl.innerText = titleBadge;
    if (aimSafe) {
      aimBox.style.borderColor = "#EF4444";
      aimBox.querySelector(".target-lbl").innerText = `${targetLabel} [\u89C6\u89C9\u5224\u5B9A\u9501\u5165]`;
      aimStatus.innerHTML = '<span class="dot safe"></span> \u4E91\u53F0\u5BF9\u4F4D\u7CBE\u51C6';
      aimStatus.className = "aim-status safe-txt";
      eviResultEl.innerText = eviResult;
      eviResultEl.className = eviClass;
    } else {
      aimBox.style.borderColor = "#F59E0B";
      aimBox.querySelector(".target-lbl").innerText = `${targetLabel} [\u5C1D\u8BD5\u81EA\u52A8\u5BFB\u8FF9]`;
      aimStatus.innerHTML = '<span class="dot danger"></span> \u955C\u5934\u504F\u79BB\u5DE1\u68C0\u9762';
      aimStatus.className = "aim-status danger-txt";
      eviResultEl.innerText = eviResult;
      eviResultEl.className = eviClass;
    }
    if (bgImg) mock.style.backgroundImage = `url('${bgImg}')`;
    mock.style.filter = getFilterStyle(state.currentEvidenceMode);
    if (modalContent) {
      modalContent.style.backgroundImage = mock.style.backgroundImage;
      modalContent.style.filter = mock.style.filter;
      document.getElementById("modal-device").innerText = eviDeviceEl.innerText;
      document.getElementById("modal-meta").innerText = eviRobotEl.innerText;
      const titleEl = document.getElementById("evi-modal-title");
      if (titleEl) titleEl.innerText = `${eviDeviceEl.innerText} | ${eviRobotEl.innerText}`;
      const thumbsEl = document.getElementById("evi-modal-thumbs");
      if (thumbsEl && bgImg) {
        thumbsEl.innerHTML = `<button class="evi-thumb active"><span class="evi-thumb-img" style="background-image:url('${bgImg}')"></span><span class="evi-thumb-label">\u4E3B\u89C6\u89D2</span></button>`;
      }
    }
    document.querySelectorAll(".e-tab").forEach((tab) => {
      if (tab.dataset.mode === state.currentEvidenceMode) tab.classList.add("active");
      else tab.classList.remove("active");
    });
  };
  var renderTimeline = () => {
    const t = DATA.tasks[state.currentTaskId];
    if (!t) return;
    const headerEl = document.getElementById("tl-header");
    const track = document.getElementById("tl-track");
    if (!headerEl || !track) return;
    const bot = DATA.robots.find((r) => r.id === t.bot);
    const botStatus = bot && ROBOT_BODY_STATE[robotState(bot)];
    const botStatusColor = { safe: "safe-txt", warn: "warn-txt", danger: "danger-txt", charging: "dim" };
    const activeNode = t.timeline.nodes.find((n) => n.status === "active") || t.timeline.nodes[0];
    const unresolved = DATA.alerts.filter((alert) => alert.taskId === state.currentTaskId && isOpenAlert(alert));
    const postActionText = `<span class="${unresolved.length ? "warn-txt" : "dim"}">\u672A\u95ED\u73AF\u544A\u8B66 ${unresolved.length} \u8D77</span>`;
    headerEl.innerHTML = `
        <div id="tl-focus-pivot" style="display:flex; justify-content:space-between; width:100%; cursor:pointer; align-items:center;" data-coords="${activeNode.coords.join(",")}">
            <div style="display:flex; align-items:center; gap:16px;">
                <div style="display:flex; flex-direction:column;">
                    <span style="font-weight:bold;">${t.timeline.title}</span>
                    ${bot ? `<span style="font-size:11px; color:var(--text-sub); margin-top:2px;">
                        <span class="${botStatusColor[bot.status]}">${bot.id}</span>
                        <span style="margin:0 8px;">\u2022</span>
                        <span style="color:var(--text-sub);">${botStatus}</span>
                        <span style="margin:0 8px;">\u2022</span>
                        <span style="color:var(--text-sub);">\u7535\u91CF: ${bot.battery}%</span>
                    </span>` : ""}
                </div>
            </div>
            <div style="display:flex; align-items:center; gap:20px; font-size:11px;">
                <span>\u76EE\u6807\uFF1A<span style="color:var(--accent-titan)">${activeNode.name}</span></span>
                ${postActionText}
            </div>
        </div>
    `;
    const pivotEl = document.getElementById("tl-focus-pivot");
    if (pivotEl && bot) {
      pivotEl.onclick = (e) => {
        e.stopPropagation();
        setFocus("robot", bot.id);
      };
    }
    let html = '<div class="f-line"></div>';
    const nodes = t.timeline.nodes.map((n, idx, arr) => ({
      ...n,
      _idx: idx,
      _posValue: n.pos ? Number(String(n.pos).replace("%", "")) : arr.length <= 1 ? 50 : idx / (arr.length - 1) * 100
    }));
    const activeIdx = Math.max(0, nodes.findIndex((n) => n.status === "active"));
    const keyIdxSet = /* @__PURE__ */ new Set([0, nodes.length - 1, Math.max(0, activeIdx - 1), activeIdx, Math.min(nodes.length - 1, activeIdx + 1)]);
    nodes.forEach((node) => {
      let pExtra = node.pop ? "pop-pulse" : "";
      const resClass = { safe: "safe-txt", danger: "danger-txt", warn: "warn-txt" }[node.status] || "dim";
      let timeClass = node.status === "active" ? "highlight" : node.status === "future" ? "dim" : "";
      let nameClass = node.status === "active" ? "highlight" : node.status === "future" ? "dim" : "";
      let hasRobot = bot && node.status === "active";
      const isKeyNode = nodes.length <= 5 || keyIdxSet.has(node._idx);
      const isAlertMini = !isKeyNode && (node.status === "warn" || node.status === "danger" || !!node.alertId);
      const extraClass = `${hasRobot ? "has-robot" : ""} ${isKeyNode ? "key-node" : "mini-node"} ${isAlertMini ? "mini-alert" : ""}`;
      html += `
            <div class="f-node ${node.status} ${extraClass}" style="left: ${node._posValue}%; cursor: pointer;" data-coords="${node.coords.join(",")}">
                <div class="f-point ${pExtra}"></div>
                <div class="f-info">
                    <span class="time ${timeClass}">${node.time}</span>
                    <span class="name ${nameClass}">${node.name}</span>
                    <span class="res ${resClass}">${node.res}</span>
                    ${hasRobot ? `<span class="bot-tag" style="font-size:10px; margin-top:2px; padding:2px 6px; border-radius:2px; background:rgba(197,168,123,0.15); color:var(--accent-titan);">${bot.id}</span>` : ""}
                </div>
            </div>
        `;
    });
    track.innerHTML = html;
    if (bot && activeNode?.pos) {
      const robotPosHtml = `
            <div class="tl-robot-pos" style="left:${activeNode.pos}" data-bot-id="${bot.id}" title="\u70B9\u51FB\u67E5\u770B ${bot.id} \u72B6\u6001">
                <span class="tl-robot-icon">\u{1F916}</span>
                <span class="tl-robot-id">${bot.id}</span>
            </div>
        `;
      track.insertAdjacentHTML("beforeend", robotPosHtml);
      const robotPosEl = track.querySelector(".tl-robot-pos");
      if (robotPosEl) {
        robotPosEl.onclick = (e) => {
          e.stopPropagation();
          setFocus("robot", bot.id, { instantPopup: true });
        };
      }
    }
    track.querySelectorAll(".f-node").forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation();
        const coordsStr = el.dataset.coords;
        setFocus("node", coordsStr);
      };
    });
  };
  var siteFeatures = () => getSiteFeatures(DATA, INSPECTION_POINT_COORDS);
  var updateMapLayers = () => map.update(siteFeatures(), state.mapUi, state.lastClick.id, state.lastClick.waypoint);
  var classifyRiskCategory = (alert) => {
    if (alert.category) return alert.category;
    const text = `${alert?.defect || ""}${alert?.loc || ""}${alert?.device || ""}`;
    if (/红外|热|温|测温/.test(text)) return "infrared";
    if (/气|甲烷|硫化氢|co|voc|压力/.test(text.toLowerCase())) return "gas";
    if (/行为|闯入|门禁/.test(text)) return "safeBehavior";
    return "device";
  };
  var getAllInspectionPoints = () => {
    const all = [];
    Object.keys(DATA.taskHierarchy).forEach((tk) => {
      const points = DATA.taskHierarchy[tk].inspectionPoints || [];
      points.forEach((p) => all.push({ ...p, taskId: tk }));
    });
    return all;
  };
  var parseMetricValueParts = (raw) => {
    const val = String(raw || "");
    const num = parseFloat(val.replace(/[^\d.]/g, ""));
    const unit = (val.match(/[^\d.\s]+$/) || [""])[0];
    return { num: Number.isNaN(num) ? 0 : num, unit };
  };
  var buildAttachmentRealtimeCardsHtml = (metrics = {}) => {
    return `<div class="sample-row"><span>\u68C0\u6D4B\u9879</span><span>\u91C7\u96C6\u503C</span><span>\u524D 3 \u6B21\u6700\u9AD8</span></div>` + Object.entries(ENV_METRIC_DEFS).map(([key, def]) => {
      const metric = metrics[key];
      const values = (metric?.history || []).filter(Boolean).map(parseMetricValueParts);
      const maximum = values.length ? Math.max(...values.map((value) => value.num)) + values[0].unit : "\u2014";
      return `<div class="sample-row"><span>${def.label}</span><b>${metric?.value || "\u2014"}</b><span>${maximum}</span></div>`;
    }).join("");
  };
  var computeEnvMetrics = () => {
    const thresholds = {
      O2: { min: 19.5, max: 23.5 },
      CH4: { max: 2 },
      CO: { max: 10 },
      H2S: { max: 5 }
    };
    const points = getAllInspectionPoints();
    const agg = { O2: 0, CH4: 0, CO: 0, H2S: 0 };
    points.forEach((p) => {
      const monitor = p.monitorPoints?.[0];
      const metrics = monitor?.metrics || {};
      Object.keys(agg).forEach((k) => {
        const v = metrics[k]?.value;
        if (!v) return;
        const num = parseFloat(String(v).replace(/[^\d.]/g, ""));
        if (Number.isNaN(num)) return;
        if (k === "O2") {
          if (num < thresholds.O2.min || num > thresholds.O2.max) agg[k] += 1;
        } else {
          if (num > thresholds[k].max) agg[k] += 1;
        }
      });
    });
    const exceedTotal = Object.values(agg).reduce((s29, n) => s29 + n, 0);
    const score = Math.max(40, 100 - exceedTotal * 8);
    return { agg, score, exceedTotal };
  };
  var renderLeadershipPanels = () => {
    const points = getAllInspectionPoints();
    const pointTotal = points.length;
    const inspectedPoints = points.filter((p) => p.status !== "pending").length;
    const pointCoverage = pointTotal ? Math.round(inspectedPoints / pointTotal * 100) : 0;
    const totalRobots = DATA.robots.length;
    const robotBiz = DATA.robots.reduce((acc, r) => {
      const k = getRobotBizStatus(r);
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, { executing: 0, returning: 0, charging: 0, standby: 0, warning: 0 });
    const returningCount = robotBiz.returning;
    const onTaskCount = robotBiz.executing;
    const totalMileage = 18650;
    const todayMileage = 286;
    const inspectionTotalMileage = 326;
    const tempTaskCount = 3;
    const inspectionPointTimes = inspectedPoints * 3 + 8;
    const env = computeEnvMetrics();
    const planSummary = document.getElementById("plan-summary-cards");
    if (planSummary) {
      const taskCount = inspectionPointTimes;
      const facilities = DATA.docks.length + points.length + 8;
      const anomalies = DATA.alerts.length;
      const detectionItemCount = points.reduce((total, point) => {
        const monitorPoints = point.monitorPoints || [];
        return total + monitorPoints.reduce((sum, monitorPoint) => {
          const metrics = monitorPoint.metrics || {};
          return sum + Object.keys(metrics).length;
        }, 0);
      }, 0);
      planSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">\u5DE1\u68C0\u70B9\u6B21</span><span class="s-val">${taskCount}</span><span class="s-meta">\u4ECA\u65E5\u7D2F\u8BA1</span></div>
          <div class="summary-item"><span class="s-label">\u5DF2\u5DE1\u68C0\u91CC\u7A0B</span><span class="s-val">${inspectionTotalMileage}km</span><span class="s-meta">\u5DE1\u68C0\u91CC\u7A0B</span></div>
          <div class="summary-item"><span class="s-label">\u8986\u76D6\u7387</span><span class="s-val">${pointCoverage}%</span><span class="s-meta">\u5F53\u65E5\u8986\u76D6</span></div>
          <div class="summary-item"><span class="s-label">\u68C0\u6D4B\u9879</span><span class="s-val">${detectionItemCount}</span><span class="s-meta">\u68C0\u6D4B\u9879\u6570\u91CF</span></div>
          <div class="summary-item"><span class="s-label">\u8BBE\u65BD\u8BBE\u5907\u6570</span><span class="s-val">${facilities}</span><span class="s-meta">\u7EB3\u7BA1\u8BBE\u5907</span></div>
          <div class="summary-item"><span class="s-label">\u5F02\u5E38\u6570</span><span class="s-val">${anomalies}</span><span class="s-meta">\u5F85\u8DDF\u8E2A\u9879</span></div>
        `;
    }
    const robotSummary = document.getElementById("robot-summary-cards");
    if (robotSummary) {
      const avgSpeed = Math.max(6, robotBiz.executing * 2 + robotBiz.returning);
      robotSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">\u6267\u884C\u4E2D / \u8FD4\u822A\u4E2D</span><span class="s-val">${onTaskCount}/${returningCount}</span><span class="s-meta">\u5F53\u524D\u72B6\u6001</span></div>
          <div class="summary-item"><span class="s-label">\u5145\u7535\u4E2D</span><span class="s-val">${robotBiz.charging}</span><span class="s-meta">\u5145\u7535\u72B6\u6001</span></div>
          <div class="summary-item"><span class="s-label">\u4E34\u65F6\u4EFB\u52A1</span><span class="s-val">${tempTaskCount}</span><span class="s-meta">\u4E34\u65F6\u63D2\u5355</span></div>
          <div class="summary-item"><span class="s-label">\u673A\u5668\u4EBA\u603B\u6570</span><span class="s-val">${totalRobots}</span><span class="s-meta">\u5728\u518C\u673A\u5668\u4EBA</span></div>
          <div class="summary-item"><span class="s-label">\u4ECA\u65E5\u91CC\u7A0B</span><span class="s-val">${todayMileage}km</span><span class="s-meta">\u603B\u91CC\u7A0B ${totalMileage} km</span></div>
          <div class="summary-item"><span class="s-label">\u5E73\u5747\u65F6\u901F</span><span class="s-val">${avgSpeed}km/h</span><span class="s-meta">\u5F53\u65E5\u5747\u503C</span></div>
        `;
    }
    const attachmentGasSummary = document.getElementById("attachment-gas-cards");
    if (attachmentGasSummary) {
      const gas = ATTACHMENT_SUMMARY_BASE.gasSensors;
      attachmentGasSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">\u6C14\u4F53\u4F20\u611F\u5668\u603B\u6570</span><span class="s-val">${gas.total}</span><span class="s-meta">\u603B\u6570</span></div>
          <div class="summary-item"><span class="s-label">\u4F20\u611F\u5668\u6B63\u5E38</span><span class="s-val">${gas.normal}</span><span class="s-meta">\u6B63\u5E38</span></div>
          <div class="summary-item"><span class="s-label">\u4F20\u611F\u5668\u5F02\u5E38</span><span class="s-val">${gas.offline}</span><span class="s-meta">\u5DF2\u6389\u7EBF</span></div>
        `;
    }
    const attachmentGimbalSummary = document.getElementById("attachment-gimbal-cards");
    if (attachmentGimbalSummary) {
      const gimbal = ATTACHMENT_SUMMARY_BASE.gimbals;
      attachmentGimbalSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">\u4E91\u53F0\u603B\u6570</span><span class="s-val">${gimbal.total}</span><span class="s-meta">\u603B\u6570</span></div>
          <div class="summary-item"><span class="s-label">\u4E91\u53F0\u6B63\u5E38</span><span class="s-val">${gimbal.normal}</span><span class="s-meta">\u6B63\u5E38</span></div>
          <div class="summary-item"><span class="s-label">\u4E91\u53F0\u5F02\u5E38</span><span class="s-val">${gimbal.offline}</span><span class="s-meta">\u5DF2\u6389\u7EBF</span></div>
        `;
    }
    const facilitySummary = document.getElementById("facility-summary-cards");
    if (facilitySummary) {
      const typed = [
        { name: "\u6E29\u5EA6\u8BA1", count: 12, risk: 0 },
        { name: "\u76F4\u6D41\u9600", count: 28, risk: 0 },
        { name: "\u4EA4\u6D41\u67DC", count: 16, risk: 0 },
        { name: "AP\u8BBE\u5907", count: 9, risk: 0 }
      ];
      const total = typed.reduce((s29, t) => s29 + t.count, 0);
      const totalEl = document.getElementById("facility-total");
      if (totalEl) totalEl.innerText = total;
      facilitySummary.innerHTML = typed.map((it) => `
         <div class="summary-item"><span class="s-label">${it.name}</span><span class="s-val">${it.count}</span><span class="s-meta">\u5F02\u5E38 ${it.risk} </span></div>
        `).join("");
    }
    const envSummary = document.getElementById("env-summary-cards");
    if (envSummary) {
      if (!state.envRealtimePointList?.length) {
        state.envRealtimePointList = points;
      }
      const focusPoint = state.envRealtimePointList[state.envFocusPointIndex % state.envRealtimePointList.length] || points[0];
      const focusMetrics = focusPoint?.monitorPoints?.[0]?.metrics || {};
      const metricKeys = Object.keys(ENV_METRIC_DEFS);
      const parseNum = (raw) => {
        const num = parseFloat(String(raw || "").replace(/[^\d.]/g, ""));
        return Number.isNaN(num) ? 0 : num;
      };
      envSummary.innerHTML = metricKeys.map((key) => {
        const machine = Math.max(0, (env.agg[key] || 0) + (key === "CO" ? 1 : 0));
        const remote = Math.max(0, (env.agg[key] || 0) + 2);
        const maxVal = parseNum(focusMetrics[key]?.value || 0);
        return `
          <div class="env-rt-card clickable" data-env-metric="${key}">
            <div class="env-rt-title">${ENV_METRIC_DEFS[key].label}</div>
            <div class="env-rt-minis">
              <div class="env-rt-mini"><span>\u673A\u5668</span><b>${machine}</b></div>
              <div class="env-rt-mini"><span>\u8FDC\u7AEF</span><b>${remote}</b></div>
            </div>
            <div class="env-rt-max"><span>\u6700\u5927\u503C</span><b>${maxVal}</b></div>
          </div>`;
      }).join("");
      envSummary.classList.remove("slide-in");
      void envSummary.offsetWidth;
      envSummary.classList.add("slide-in");
      envSummary.querySelectorAll("[data-env-metric]").forEach((item) => {
        item.onclick = (e) => {
          e.stopPropagation();
          openEnvMetricModal(item.dataset.envMetric);
        };
      });
      const focusPointEl = document.getElementById("env-focus-point");
      if (focusPointEl) {
        focusPointEl.innerText = focusPoint?.name || "--";
      }
      if (!envRealtimeTicker) {
        envRealtimeTicker = setInterval(() => {
          if (document.hidden || !state.envRealtimePointList?.length) return;
          state.envFocusPointIndex = (state.envFocusPointIndex + 1) % state.envRealtimePointList.length;
          renderLeadershipPanels();
        }, 4200);
      }
    }
  };
  var detailOverlay = document.getElementById("alert-modal");
  var detailBody = document.getElementById("alert-modal-body");
  var detailClose = document.getElementById("alert-modal-close");
  var previousFocus = null;
  var closeDetail = () => {
    detailOverlay.style.display = "none";
    document.getElementById("app").inert = false;
    document.getElementById("map-info-popup").inert = false;
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  };
  var showDetail = (title, description, content, kind = "metric") => {
    detailOverlay.dataset.kind = kind;
    if (detailOverlay.style.display !== "flex") previousFocus = document.activeElement;
    document.getElementById("detail-title").textContent = title;
    detailBody.innerHTML = `<p class="detail-description">${description}</p>${content || '<div class="empty-message">\u6682\u65E0\u8BB0\u5F55</div>'}`;
    detailBody.scrollTop = 0;
    document.getElementById("app").inert = true;
    document.getElementById("map-info-popup").inert = true;
    detailOverlay.style.display = "flex";
    detailClose.focus({ preventScroll: true });
  };
  var detailRow = (label, meta, stateLabel, target) => `
    <button type="button" class="detail-row" data-locate="${target || ""}" ${target ? "" : "disabled"}>
      <span><strong>${label}</strong><span>${meta}</span></span><b>${stateLabel} ${target ? "\u203A" : ""}</b>
    </button>`;
  var detailFields = (fields) => `<dl class="detail-fields">${fields.map(([name, value]) => `<div><dt>${name}</dt><dd>${value || "\u6682\u65E0\u8BB0\u5F55"}</dd></div>`).join("")}</dl>`;
  var renderAlertPreview = (views) => {
    const frame = detailBody.querySelector(".alert-frame");
    const caption = detailBody.querySelector(".alert-preview figcaption");
    const selectView = (view) => {
      state.alertView = view.mode;
      caption.querySelectorAll("button").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.alertView === state.alertView));
      });
      const loading = document.createTextNode("\u5F71\u50CF\u52A0\u8F7D\u4E2D\u2026");
      const image = new Image();
      image.onload = () => loading.remove();
      image.alt = `${state.currentAlertId} \xB7 ${view.label}\u6F14\u793A\u5F71\u50CF`;
      image.dataset.mode = view.mode;
      image.onerror = () => {
        if (image.parentNode !== frame) return;
        const retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = "\u91CD\u65B0\u52A0\u8F7D";
        retry.onclick = () => selectView(view);
        frame.replaceChildren("\u6F14\u793A\u5F71\u50CF\u52A0\u8F7D\u5931\u8D25", retry);
      };
      frame.replaceChildren(loading, image);
      image.src = view.src;
    };
    if (views.length > 1) {
      const controls = document.createElement("div");
      controls.setAttribute("role", "group");
      controls.setAttribute("aria-label", "\u5F71\u50CF\u7C7B\u578B");
      views.forEach((view) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.alertView = view.mode;
        button.textContent = view.label;
        button.onclick = () => selectView(view);
        controls.append(button);
      });
      caption.append(controls);
    } else {
      caption.append(views[0].label);
    }
    selectView(views[0]);
  };
  var showAlertModal = (alert) => {
    const task = DATA.tasks[alert.taskId];
    const check = getMetrics().quality.due.find((check2) => check2.target === alert.id);
    const evidenceState = check?.outcome === "valid" ? `\u5DF2\u7559\u5B58 \xB7 ${check.latest.evidence}\uFF08\u6F14\u793A\uFF09` : check?.outcome === "blocked" ? "\u65E0\u6709\u6548\u8BFB\u6570\uFF0C\u5F85\u8865\u68C0" : "\u8BC1\u636E\u5F85\u6838\u9A8C";
    const views = check?.outcome === "valid" ? [
      { mode: "thermal", label: "\u70ED\u6210\u50CF", src: alert.thermalImg },
      { mode: "optical", label: "\u53EF\u89C1\u5149", src: alert.bgImg }
    ].filter((view) => view.src) : [];
    const reason = check?.outcome === "blocked" ? check.latest.reason || "\u91C7\u96C6\u5931\u8D25\uFF0C\u5F85\u8865\u68C0" : check?.outcome === "valid" ? "\u672C\u6B21\u8BB0\u5F55\u672A\u9644\u5F71\u50CF" : "\u8BC1\u636E\u5F85\u6838\u9A8C";
    const preview = views.length ? `
        <figure class="alert-preview">
          <div class="alert-frame" aria-live="polite"></div>
          <figcaption><span>\u6F14\u793A\u5F71\u50CF \xB7 \u4EC5\u4F5C\u793A\u610F</span></figcaption>
        </figure>` : `<p class="alert-missing">\u6682\u65E0\u6709\u6548\u5F71\u50CF\u3000\xB7\u3000${reason}</p>`;
    const status = `<strong class="alert-severity ${alert.level}">${ALARM_LEVEL_LABEL[alert.level] || "\u5F85\u6838"}</strong>
        <span>${alert.state}</span><span>${alert.id}</span><time>${DATA.snapshot.date} ${alert.time}</time>`;
    showDetail(alert.defect, status, `
        <div class="alert-detail">
          ${preview}
          <div class="alert-record">
            ${detailFields([
      ["\u8BBE\u5907\u4E0E\u4F4D\u7F6E", `${alert.device} \xB7 ${alert.loc}`],
      ["\u5DE1\u68C0\u4EFB\u52A1", task ? `${task.bot} \xB7 ${task.taskName}` : "\u672A\u5173\u8054"],
      ["\u68C0\u67E5\u9879", check?.name],
      ["\u672C\u6B21\u8BB0\u5F55", alert.eviResult],
      ["\u4E0A\u6B21\u8BB0\u5F55", `${alert.lastTime} \xB7 ${alert.lastResult}`],
      ["\u8BC1\u636E\u72B6\u6001", evidenceState]
    ])}
            <div class="alert-assignment">${detailFields([
      ["\u8D23\u4EFB\u73ED\u7EC4", alert.owner || "\u5F85\u5206\u6D3E"],
      ["\u4E0B\u4E00\u6B65", alert.next]
    ])}</div>
          </div>
        </div>
        <div class="detail-actions">
          <button type="button" data-location-only>\u67E5\u770B\u544A\u8B66\u4F4D\u7F6E</button>
          ${task ? `<button type="button" data-locate="${alert.taskId}">\u67E5\u770B\u5DE1\u68C0\u8DEF\u7EBF</button>` : ""}
        </div>`, views.length ? "alert" : "alert-empty");
    state.alertView = null;
    if (views.length) renderAlertPreview(views);
  };
  var showAlertList = (category) => {
    const { open, critical } = getMetrics().alerts;
    const alerts = category === "critical" ? critical : open.filter((alert) => !category || classifyRiskCategory(alert) === category);
    const title = category === "critical" ? "\u672A\u95ED\u73AF\u4E25\u91CD\u544A\u8B66" : RISK_CATEGORY_LABEL[category] || "\u672A\u95ED\u73AF\u544A\u8B66";
    showDetail(
      title,
      `\u5171 ${alerts.length} \u8D77\uFF0C\u5305\u542B\u5DF2\u53D1\u5355\u4F46\u5C1A\u672A\u5173\u95ED\u7684\u544A\u8B66\u3002`,
      alerts.map((alert) => detailRow(
        `${alert.time}\u3000${alert.defect}`,
        `${alert.device} \xB7 ${alert.owner || "\u5F85\u5206\u6D3E"} \xB7 ${alert.next}`,
        `${ALARM_LEVEL_LABEL[alert.level]} \xB7 ${alert.state}`,
        alert.id
      )).join("")
    );
  };
  var showSampleDetail = (id2, system) => {
    const unit = DATA.businessOntology.units.find((unit2) => unit2.id === id2);
    const item = unit.comparisons.find((item2) => item2.system === system);
    const result = compareSamples(item);
    const reading = (sample2) => sample2 && Number.isFinite(sample2.value) ? `${formatNumber(sample2.value, item.precision)} ${sample2.unit || "\u5355\u4F4D\u5F85\u6838"} \xB7 ${sample2.time || "\u65F6\u95F4\u672A\u77E5"} \xB7 ${sample2.quality === "valid" ? "\u6709\u6548" : "\u5F85\u590D\u6838"}` : "\u6682\u65E0\u6570\u636E";
    showDetail(`${unit.name} \xB7 ${item.metric}`, "\u6F14\u793A\u6570\u636E\uFF0C\u73B0\u573A\u7CFB\u7EDF\u6620\u5C04\u548C\u62A5\u8B66\u9608\u503C\u5C1A\u672A\u786E\u8BA4\u3002\u504F\u5DEE\u4EC5\u4F9B\u5BF9\u7167\u3002", detailFields([
      [`\u8FDC\u7AEF \xB7 ${system}`, reading(item.remote)],
      ["\u673A\u5668\u4EBA\u91C7\u96C6", reading(item.robot)],
      ["\u504F\u5DEE\uFF08\u673A\u5668\u4EBA\u51CF\u8FDC\u7AEF\uFF09", result.reason || `${formatDelta(item)} ${result.unit}`],
      ["\u88C5\u7F6E\u8BBE\u5907", unit.objects.map((o) => `${o.name} ${o.count} \u53F0`).join(" \xB7 ")]
    ]));
  };
  var showMetricDetail = (key) => {
    const { quality, guards, fleet } = getMetrics();
    if (key === "alerts") return showAlertList();
    if (key === "critical") return showAlertList("critical");
    if (key === "quality" || key === "gaps") {
      const checks = quality.due.filter((check) => key === "quality" || check.outcome !== "valid");
      const summary = `\u622A\u81F3 ${DATA.snapshot.time}\uFF0C\u5E94\u68C0 ${quality.due.length} \u9879\uFF0C\u6709\u6548 ${quality.valid} \u9879\u3002\u68C0\u51FA\u5F02\u5E38\u4E14\u8BC1\u636E\u6709\u6548\u7684\u68C0\u67E5\u4E5F\u8BA1\u5165\u6709\u6548\u5DE1\u68C0\u3002`;
      showDetail(
        key === "quality" ? "\u6709\u6548\u5DE1\u68C0\u7387 \xB7 \u5230\u671F\u660E\u7EC6" : "\u5DE1\u68C0\u7F3A\u53E3 \xB7 \u5F85\u6838\u4E0E\u8865\u68C0",
        summary,
        checks.map((check) => {
          const schedule = DATA.patrolSchedules.find((item) => item.id === check.scheduleId);
          const outcome = check.outcome;
          const note = { missed: "\u5230\u671F\u65E0\u6267\u884C\u8BB0\u5F55\uFF0C\u9700\u8865\u68C0", blocked: check.latest?.reason, valid: check.latest?.evidence, unknown: "\u8BB0\u5F55\u4E0D\u5B8C\u6574\uFF0C\u5F85\u6838\u9A8C" }[outcome];
          return detailRow(`${check.name} \xB7 ${check.due} \u5230\u671F`, `${schedule?.robotId || "\u5F85\u5206\u914D"} \xB7 ${note}`, CHECK_LABEL[outcome], check.target);
        }).join("")
      );
    } else if (key === "patrols") {
      const schedules = DATA.patrolSchedules;
      const unassigned = schedules.filter((item) => item.state === "pending" && !item.robotId).length;
      showDetail(
        "\u5DE1\u68C0\u4EFB\u52A1 \xB7 \u5F53\u65E5\u6392\u671F",
        `\u5171 ${schedules.length} \u9879\uFF0C\u5F85\u6267\u884C\u4EFB\u52A1\u4E2D\u6709 ${unassigned} \u9879\u5C1A\u672A\u5206\u914D\u673A\u5668\u4EBA\u3002\u70B9\u51FB\u6267\u884C\u4E2D\u7684\u4EFB\u52A1\u67E5\u770B\u8DEF\u7EBF\u3002`,
        schedules.map((item) => detailRow(
          `${item.id} \xB7 ${item.name}`,
          `${item.type} \xB7 ${item.window} \xB7 ${item.robotId || "\u5F85\u5206\u914D"}`,
          PATROL_STATUS[item.state] || "\u5F85\u6838",
          item.taskId
        )).join("")
      );
    } else if (key === "guards") {
      showDetail(
        "\u4F5C\u4E1A\u770B\u62A4 \xB7 \u5F53\u65E5\u6392\u671F",
        `${guards.permits} \u5F20\u4F5C\u4E1A\u7968\uFF0C${guards.tasks} \u9879\u4EFB\u52A1\uFF0C\u5DF2\u542F\u52A8 ${guards.executions} \u6B21\u6267\u884C\u3002\u8DDF\u968F\u5DE1\u68C0\u5171\u7528\u6267\u884C\u8F66\u8F86\u3002`,
        DATA.workTickets.map((task) => detailRow(
          `${task.name} \xB7 ${task.areaName}`,
          `${task.ticketNo} \xB7 ${task.window} \xB7 ${task.robotId || "\u5F85\u5206\u914D"}`,
          WORK_STATUS[task.state] || "\u5F85\u6838",
          task.id
        )).join("")
      );
    } else if (key === "fleet") {
      showDetail(
        "\u673A\u5668\u4EBA \xB7 \u8C03\u5EA6\u72B6\u6001",
        `\u53EF\u7ACB\u5373\u8C03\u5EA6 ${fleet.ready} \u53F0\u3002\u4EC5\u7EDF\u8BA1\u5728\u7EBF\u5F85\u673A\u3001\u65E0\u4EFB\u52A1\u5360\u7528\u4E14\u5DF2\u786E\u8BA4\u53EF\u8C03\u5EA6\u7684\u673A\u5668\u4EBA\u3002`,
        DATA.robots.map((robot) => detailRow(
          `${robot.id} \xB7 ${robot.robotType}`,
          `${robot.online === true ? "\u5728\u7EBF" : robot.online === false ? "\u79BB\u7EBF" : "\u672A\u4E0A\u62A5"} \xB7 ${DATA.tasks[robot.taskId]?.taskName || robot.task || "\u6682\u65E0\u4EFB\u52A1"}`,
          ROBOT_BODY_STATE[robotState(robot)],
          robot.id
        )).join("")
      );
    }
  };
  document.getElementById("app").addEventListener("click", (event) => {
    const button = event.target.closest("[data-detail], .side-alert[data-alert]");
    if (button?.dataset.detail) showMetricDetail(button.dataset.detail);
    if (button?.dataset.alert) locateFeature(button.dataset.alert);
  });
  detailBody.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-location-only")) closeDetail();
    if (button.dataset.locate) {
      closeDetail();
      locateFeature(button.dataset.locate);
    }
  });
  detailClose.onclick = closeDetail;
  detailOverlay.onclick = (event) => {
    if (event.target === detailOverlay) closeDetail();
  };
  var showAlertDetailOnly = (alertId) => {
    const alt = DATA.alerts.find((a) => a.id === alertId);
    if (!alt) return;
    state.currentAlertId = alertId;
    document.getElementById("top-context").innerText = `\u544A\u8B66\u8BE6\u60C5\u67E5\u770B: ${alertId}`;
  };
  window.showAlertDetailOnly = showAlertDetailOnly;
  var formatShortDate = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
  var initLeadershipDateFilter = () => {
    const startEl = document.getElementById("leadership-start-date");
    const endEl = document.getElementById("leadership-end-date");
    if (!startEl || !endEl) return;
    const today = formatShortDate(/* @__PURE__ */ new Date());
    startEl.value = today;
    endEl.value = today;
    startEl.max = today;
    endEl.max = today;
    startEl.addEventListener("change", () => {
      if (startEl.value && endEl.value && startEl.value > endEl.value) {
        endEl.value = startEl.value;
      }
      renderLeadershipPanels();
    });
    endEl.addEventListener("change", () => {
      if (startEl.value && endEl.value && endEl.value < startEl.value) {
        startEl.value = endEl.value;
      }
      renderLeadershipPanels();
    });
  };
  var generateEnvMetricHistory = (metricKey, days) => {
    const env = computeEnvMetrics();
    const base = env.agg[metricKey] || 0;
    const code = metricKey.split("").reduce((s29, c) => s29 + c.charCodeAt(0), 0);
    const rows = [];
    for (let i = 0; i < days; i++) {
      const dt = /* @__PURE__ */ new Date();
      dt.setDate(dt.getDate() - i);
      const delta = (i + code) % 5 - 2;
      const periodicBump = days === 30 && i % 9 === 0 ? 1 : 0;
      const value = Math.max(0, base + delta + periodicBump);
      rows.push({ date: formatShortDate(dt), value });
    }
    return rows;
  };
  var renderEnvMetricHistory = () => {
    const metricKey = state.envMetricPopupKey;
    const days = state.envHistoryRange;
    const metricDef = ENV_METRIC_DEFS[metricKey];
    const modalTitle = document.getElementById("env-modal-title");
    const valueLabel = document.getElementById("env-modal-value-label");
    const listEl = document.getElementById("env-modal-history");
    if (!modalTitle || !valueLabel || !listEl || !metricDef) return;
    modalTitle.innerText = `${metricDef.label} \u5386\u53F2\u6570\u636E\uFF08\u8FD1${days}\u5929\uFF09`;
    valueLabel.innerText = `\u8D85\u9608\u70B9\u4F4D(${metricDef.unit})`;
    const rows = generateEnvMetricHistory(metricKey, days);
    listEl.innerHTML = rows.map((row) => `
      <div class="env-history-row">
        <span class="date">${row.date}</span>
        <span class="value">${row.value}</span>
      </div>
    `).join("");
    document.querySelectorAll(".env-range-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.range) === days);
    });
  };
  var openEnvMetricModal = (metricKey) => {
    if (!ENV_METRIC_DEFS[metricKey]) return;
    state.envMetricPopupKey = metricKey;
    state.envHistoryRange = state.envHistoryRange || 7;
    renderEnvMetricHistory();
    const modal = document.getElementById("env-metric-modal");
    if (modal) modal.style.display = "flex";
  };
  var ROBOT_BODY_STATE = {
    executing: "\u6267\u884C\u4E2D",
    returning: "\u8FD4\u822A\u4E2D",
    charging: "\u5145\u7535\u4E2D",
    fault: "\u6545\u969C",
    standby: "\u5F85\u673A",
    offline: "\u79BB\u7EBF",
    unknown: "\u672A\u4E0A\u62A5"
  };
  var RISK_CATEGORY_LABEL = { device: "\u8BBE\u5907\u5F02\u5E38", infrared: "\u70ED\u6210\u50CF", gas: "\u6C14\u4F53\u5F02\u5E38", safeBehavior: "\u5B89\u5168\u884C\u4E3A", capture: "\u91C7\u96C6\u5931\u8D25" };
  var ALARM_LEVEL_LABEL = { danger: "\u4E25\u91CD", warn: "\u8B66\u544A", info: "\u63D0\u793A" };
  var CHECK_LABEL = { valid: "\u6709\u6548", missed: "\u6F0F\u68C0", blocked: "\u4E0D\u53EF\u68C0", unknown: "\u5F85\u6838" };
  var getMetrics = () => ({
    alerts: alertSummary(DATA.alerts),
    quality: inspectionQuality(DATA.inspectionChecks, DATA.snapshot.time),
    guards: guardSummary(DATA.workTickets),
    fleet: fleetSummary(DATA.robots, DATA.workTickets, DATA.patrolSchedules)
  });
  var renderCommandSummary = ({ alerts, quality, guards, fleet }) => {
    document.getElementById("snapshot-time").textContent = `\u5FEB\u7167 ${DATA.snapshot.date} ${DATA.snapshot.time}`;
    const gaps = quality.missed + quality.blocked + quality.unknown;
    const stats = [
      ["alerts", "\u672A\u95ED\u73AF\u4E25\u91CD\u544A\u8B66", alerts.critical.length, "\u8D77", `\u5168\u90E8\u672A\u95ED\u73AF ${alerts.open.length} \u8D77 \xB7 \u5DF2\u53D1\u5355 ${alerts.dispatched} \u8D77`, alerts.critical.length ? "danger" : "neutral"],
      ["quality", "\u6709\u6548\u5DE1\u68C0\u7387", quality.rate ?? "\u2014", quality.rate === null ? "" : "%", `\u5DF2\u5230\u671F ${quality.due.length} \u9879 \xB7 \u6709\u6548 ${quality.valid} \u9879`, "cyan"],
      ["gaps", "\u5F85\u8865\u68C0\u4E0E\u6838\u9A8C", gaps, "\u9879", `\u6F0F\u68C0 ${quality.missed} \xB7 \u4E0D\u53EF\u68C0 ${quality.blocked}${quality.unknown ? ` \xB7 \u5F85\u6838 ${quality.unknown}` : ""}`, gaps ? "warn" : "neutral"],
      ["guards", "\u6B63\u5728\u770B\u62A4", guards.guarding, "\u9879", `\u5F85\u6267\u884C ${guards.pending} \xB7 \u6302\u8D77 ${guards.paused} \xB7 \u7EC8\u6B62 ${guards.terminated}`, guards.paused || guards.terminated ? "warn" : "green"],
      ["fleet", "\u53EF\u8C03\u5EA6\u673A\u5668\u4EBA", fleet.ready, "\u53F0", `\u6267\u884C\u4E2D ${fleet.executing} \xB7 \u5145\u7535 ${fleet.charging} \xB7 \u6545\u969C ${fleet.fault}`, fleet.ready ? "cyan" : "warn"]
    ];
    document.getElementById("command-summary").innerHTML = stats.map(([key, label, value, unit, meta, tone]) => `
        <button type="button" class="command-stat tone-${tone}" data-detail="${key}">
          <span class="cs-text"><strong>${label}</strong><span>${meta}</span></span>
          <span class="cs-value"><b>${value}</b>${unit}</span>
        </button>`).join("");
  };
  var renderRobotBody = ({ fleet }) => {
    const robots = DATA.robots;
    document.getElementById("fleet-total").textContent = `\u5728\u7EBF ${fleet.online} / \u5728\u518C ${robots.length} \u53F0`;
    const kpis = document.getElementById("robot-body-kpis");
    const counts = ["executing", "charging", "fault", "standby", "returning", "offline", "unknown"];
    const activeStates = counts.filter((key) => fleet[key] || key === "standby" && !fleet.unknown && !fleet.offline);
    kpis.innerHTML = activeStates.map((key) => `
        <span class="rb-kpi is-${key}">${ROBOT_BODY_STATE[key]}<b>${fleet[key]}</b></span>`).join("");
    const list = document.getElementById("robot-body-list");
    list.innerHTML = robots.map((robot) => {
      const status = robotState(robot);
      const mile = ROBOT_MILEAGE_KM[robot.id];
      const battery = Number.isFinite(robot.battery) ? robot.battery : null;
      return `
          <button type="button" class="rb-row rb-robot is-${status}" data-robot="${robot.id}" title="${robot.model || robot.robotType}">
            <span class="rb-id"><b>${robot.id}</b><i class="rb-type">${robot.robotType}</i></span>
            <span class="rb-state"><i class="rb-dot"></i>${ROBOT_BODY_STATE[status]}</span>
            <span class="rb-batt"><span class="rb-batt-track"><span class="rb-batt-fill" style="width:${battery ?? 0}%"></span></span><b>${battery === null ? "\u2014" : battery + "%"}</b></span>
            <span class="rb-mile">${mile == null ? "\u2014" : mile.toLocaleString("en-US") + " km"}</span>
          </button>`;
    }).join("") || '<div class="empty-message">\u6682\u65E0\u673A\u5668\u4EBA\u8BB0\u5F55</div>';
    list.querySelectorAll("[data-robot]").forEach((btn) => {
      btn.onclick = () => setFocus("robot", btn.dataset.robot);
    });
    const sumKm = (read) => robots.length && robots.every((robot) => Number.isFinite(read(robot))) ? robots.reduce((sum, robot) => sum + read(robot), 0).toLocaleString("en-US") + " km" : "\u2014";
    document.getElementById("robot-vars").innerHTML = `
        <span>\u5F53\u65E5\u91CC\u7A0B <b>${sumKm((robot) => robot.dayKm)}</b></span>
        <span>\u7D2F\u8BA1\u91CC\u7A0B <b>${sumKm((robot) => ROBOT_MILEAGE_KM[robot.id])}</b></span>`;
    const { gasSensors, gimbals } = ATTACHMENT_SUMMARY_BASE;
    document.getElementById("robot-payload").innerHTML = [[gasSensors, "\u6C14\u4F53\u63A2\u5934"], [gimbals, "\u4E91\u53F0"]].map(([item, name]) => `<span>${name} ${item.total} <b>\u79BB\u7EBF ${item.offline}</b></span>`).join("");
  };
  var toMinuteRange = (text) => {
    const match = String(text || "").match(/(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})/);
    if (!match) return null;
    return [Number(match[1]) * 60 + Number(match[2]), Number(match[3]) * 60 + Number(match[4])];
  };
  var toClockLabel = (minutes) => `${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`;
  var renderGuardCalendar = (tickets) => {
    const host = document.getElementById("guard-calendar");
    if (!host) return;
    const ranged = tickets.map((ticket) => ({ ticket, range: toMinuteRange(ticket.window) })).filter((item) => item.range);
    if (!ranged.length) {
      host.innerHTML = '<div class="gc-empty">\u5F53\u65E5\u6682\u65E0\u770B\u62A4\u6392\u671F</div>';
      return;
    }
    const start = Math.min(...ranged.map((item) => item.range[0]));
    const end = Math.max(...ranged.map((item) => item.range[1]));
    const hourStart = Math.floor(start / 60) * 60;
    const hourEnd = Math.ceil(end / 60) * 60;
    const span = Math.max(60, hourEnd - hourStart);
    const tickStep = Math.max(60, Math.ceil(span / 360) * 60);
    const ticks = [];
    for (let minute2 = hourStart; minute2 <= hourEnd; minute2 += tickStep) ticks.push(minute2);
    if (ticks[ticks.length - 1] !== hourEnd) ticks.push(hourEnd);
    const [hour, minute] = DATA.snapshot.time.split(":").map(Number);
    const now = hour * 60 + minute;
    const marker = now >= hourStart && now <= hourEnd ? `<i class="gc-now" style="left:${(now - hourStart) / span * 100}%"></i>` : "";
    const legend = Object.keys(WORK_STATUS).filter((key) => tickets.some((ticket) => ticket.state === key));
    const rows = DATA.robots.map((robot) => {
      const assigned = ranged.filter(({ ticket }) => ticket.robotId === robot.id);
      const blocks = assigned.map(({ ticket, range }) => {
        const left = (range[0] - hourStart) / span * 100;
        const width = (range[1] - range[0]) / span * 100;
        const narrow = width < 13;
        const label = narrow ? ticket.name.slice(0, 2) : ticket.name;
        return `<button type="button" class="gc-task is-${ticket.state}${narrow ? " is-narrow" : ""}" data-work="${ticket.id}" style="left:${left}%;width:${width}%" title="${ticket.name} \xB7 ${ticket.window} \xB7 ${WORK_STATUS[ticket.state] || ticket.state}"><b>${label}</b></button>`;
      }).join("");
      return `<div class="gc-row${assigned.length ? "" : " is-idle"}">
            <div class="gc-res"><b>${robot.id}</b><span>${robot.robotType}</span></div>
            <div class="gc-track">${blocks || '<span class="gc-idle">\u65E0\u770B\u62A4\u6392\u671F</span>'}${marker}</div>
          </div>`;
    }).join("");
    host.innerHTML = `
      <div class="gc-head">
        <span class="gc-title">\u5F53\u65E5\u770B\u62A4\u6392\u671F</span>
        <span class="gc-legend">${legend.map((key) => `<i class="is-${key}"></i>${WORK_STATUS[key]}`).join("")}</span>
      </div>
      <div class="gc-axis"><span class="gc-res-label">\u8F66\u8F86</span><div class="gc-ticks">${ticks.map((minute2) => `<span style="left:${(minute2 - hourStart) / span * 100}%">${toClockLabel(minute2)}</span>`).join("")}</div></div>
      <div class="gc-rows" style="--gc-hours:${Math.max(1, Math.round(span / 60))}">${rows}</div>`;
    host.querySelectorAll("[data-work]").forEach((btn) => {
      btn.onclick = () => setFocus("work", btn.dataset.work);
    });
  };
  var renderGuardTasks = ({ guards }) => {
    const tickets = DATA.workTickets;
    document.getElementById("guard-permits").textContent = `${guards.permits} \u5F20\u4F5C\u4E1A\u7968 \xB7 ${guards.executions} \u6B21\u6267\u884C`;
    const summary = [["\u4EFB\u52A1", guards.tasks], ["\u770B\u62A4\u4E2D", guards.guarding], ["\u5F85\u6267\u884C", guards.pending], ["\u5DF2\u5B8C\u6210", guards.completed]];
    document.getElementById("guard-summary").innerHTML = summary.map(([label, value]) => `<div class="guard-stat"><span>${label}</span><b>${value}</b></div>`).join("");
    const activeEl = document.getElementById("guard-active");
    const active = tickets.find((ticket) => ticket.state === "paused") || tickets.find((ticket) => ticket.state === "guarding");
    if (active) {
      const method = active.method === "daily" ? `\u8DDF\u968F ${active.linkedTaskId || "\u5F85\u5173\u8054\u5DE1\u68C0"}` : "\u6307\u5B9A\u770B\u62A4";
      activeEl.innerHTML = `
          <button type="button" class="guard-active-card is-${active.state}" data-work="${active.id}">
            <span class="gac-main"><b>${active.areaName} \xB7 ${active.name}</b><span>${active.robotId || "\u5F85\u5206\u914D"} \xB7 ${method}</span></span>
            <span class="gac-time"><b>${WORK_STATUS[active.state]}</b>${active.window || "\u672A\u6392\u671F"}</span>
          </button>`;
      activeEl.querySelector("[data-work]").onclick = () => setFocus("work", active.id);
    } else {
      activeEl.innerHTML = '<div class="empty-message">\u5F53\u524D\u6CA1\u6709\u8FDB\u884C\u4E2D\u7684\u4F5C\u4E1A\u770B\u62A4</div>';
    }
    renderGuardCalendar(tickets.filter((ticket) => ticket.scheduled === true));
  };
  var renderPatrolDeck = () => {
    const totalsEl = document.getElementById("patrol-totals");
    const colsEl = document.getElementById("patrol-cols");
    if (!totalsEl || !colsEl) return;
    const schedules = DATA.patrolSchedules || [];
    const totals = { running: 0, pending: 0, completed: 0 };
    schedules.forEach((item) => {
      if (totals[item.state] !== void 0) totals[item.state] += 1;
    });
    totalsEl.innerHTML = `
      <button type="button" class="detail-link" data-detail="patrols">\u5F53\u65E5\u6392\u671F <b>${schedules.length}</b> \u203A</button>
      <span class="pt-running">\u6267\u884C\u4E2D <b>${totals.running}</b></span>
      <span class="pt-pending">\u5F85\u6267\u884C <b>${totals.pending}</b>\uFF08\u5F85\u5206\u914D ${schedules.filter((schedule) => schedule.state === "pending" && !schedule.robotId).length}\uFF09</span>
      <span class="pt-completed">\u5DF2\u5B8C\u6210 <b>${totals.completed}</b></span>`;
    colsEl.innerHTML = ["\u56DB\u8F6E", "\u6302\u8F68"].map((type) => {
      const list = schedules.filter((item) => item.type === type);
      const typeCounts = { running: 0, pending: 0, completed: 0 };
      list.forEach((item) => {
        if (typeCounts[item.state] !== void 0) typeCounts[item.state] += 1;
      });
      const rows = list.filter((item) => item.state !== "completed").sort((a, b) => a.state === b.state ? 0 : a.state === "running" ? -1 : 1).slice(0, 3).map((item) => {
        const running = item.state === "running";
        const task = item.taskId ? DATA.tasks[item.taskId] : null;
        const tag = running ? `\u6267\u884C\u4E2D ${task?.prog || ""}` : "\u5F85\u6267\u884C";
        const meta = `${item.robotId || "\u5F85\u5206\u914D"} \xB7 ${item.window || "--"}`;
        return running && item.taskId ? `<button type="button" class="pd-row is-running" data-patrol-task="${item.taskId}"><i class="pd-dot"></i><span class="pd-name">${item.name}</span><span class="pd-meta">${meta}</span><span class="pd-state">${tag}</span></button>` : `<div class="pd-row is-${item.state}"><i class="pd-dot"></i><span class="pd-name">${item.name}</span><span class="pd-meta">${meta}</span><span class="pd-state">${tag}</span></div>`;
      }).join("");
      return `
          <section class="pd-type is-${type === "\u56DB\u8F6E" ? "wheel" : "rail"}">
            <header class="pd-type-head">
              <span class="pd-type-name"><i class="pd-type-icon"></i>${type}</span>
              <span class="pd-type-stats"><span>\u6392\u671F <b>${list.length}</b></span><span class="is-running">\u6267\u884C\u4E2D <b>${typeCounts.running}</b></span><span class="is-pending">\u5F85\u6267\u884C <b>${typeCounts.pending}</b></span><span class="is-completed">\u5DF2\u5B8C\u6210 <b>${typeCounts.completed}</b></span></span>
            </header>
            <div class="pd-rows">${rows || '<span class="pd-empty">\u6682\u65E0\u5F85\u6267\u884C\u6216\u8FDB\u884C\u4E2D\u7684\u4EFB\u52A1</span>'}</div>
          </section>`;
    }).join("");
    colsEl.querySelectorAll("[data-patrol-task]").forEach((btn) => {
      btn.onclick = () => setFocus("route", btn.dataset.patrolTask);
    });
  };
  var ALERT_PAGE_SIZE = 3;
  var getAlertPageCount = () => Math.max(1, document.querySelectorAll("#side-inspect-list .alert-page").length);
  var syncAlertCarouselUi = () => {
    const pager = document.getElementById("side-inspect-pager");
    if (!pager) return;
    const count = getAlertPageCount();
    const page = Math.min(Math.max(state.alertCarouselPage, 0), count - 1);
    state.alertCarouselPage = page;
    pager.querySelectorAll("[data-alert-page]").forEach((dot, index) => {
      dot.classList.toggle("is-active", index === page);
      dot.setAttribute("aria-current", index === page ? "true" : "false");
    });
    const label = pager.querySelector(".sap-count");
    if (label) label.textContent = `${page + 1} / ${count}`;
  };
  var goAlertPage = (page, { smooth = true } = {}) => {
    const listEl = document.getElementById("side-inspect-list");
    if (!listEl) return;
    const items = listEl.querySelectorAll(".alert-page");
    const count = getAlertPageCount();
    if (!items.length) return;
    const next = (page % count + count) % count;
    const target = items[next];
    const top = Math.max(0, target.offsetTop - items[0].offsetTop);
    state.alertCarouselPage = next;
    listEl.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
    syncAlertCarouselUi();
  };
  var initAlertCarousel = () => {
    const listEl = document.getElementById("side-inspect-list");
    if (!listEl) return;
    let scrollFrame = 0;
    listEl.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const step = Math.max(1, listEl.clientHeight);
        const page = Math.min(getAlertPageCount() - 1, Math.max(0, Math.round(listEl.scrollTop / step)));
        if (page !== state.alertCarouselPage) {
          state.alertCarouselPage = page;
          syncAlertCarouselUi();
        }
      });
    }, { passive: true });
    const markInteraction = () => {
      state.alertCarouselPauseUntil = Date.now() + 8e3;
    };
    listEl.addEventListener("wheel", markInteraction, { passive: true });
    listEl.addEventListener("touchstart", markInteraction, { passive: true });
    listEl.addEventListener("pointerdown", markInteraction, { passive: true });
    const panel = listEl.closest(".side-alerts-panel");
    panel.addEventListener("pointerdown", markInteraction, { passive: true });
    panel.addEventListener("pointerenter", () => {
      state.alertCarouselHover = true;
    });
    panel.addEventListener("pointerleave", () => {
      state.alertCarouselHover = false;
      state.alertCarouselPauseUntil = Math.max(state.alertCarouselPauseUntil, Date.now() + 2500);
    });
    listEl.addEventListener("focus", markInteraction);
    listEl.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        goAlertPage(state.alertCarouselPage + 1);
        markInteraction();
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        goAlertPage(state.alertCarouselPage - 1);
        markInteraction();
      }
    });
    if (alertCarouselTimer) clearInterval(alertCarouselTimer);
    alertCarouselTimer = setInterval(() => {
      if (document.hidden || state.alertCarouselPaused || state.alertCarouselHover || Date.now() < state.alertCarouselPauseUntil) return;
      if (listEl.contains(document.activeElement) || detailOverlay.style.display === "flex") return;
      if (getAlertPageCount() <= 1) return;
      goAlertPage(state.alertCarouselPage + 1);
    }, 5e3);
  };
  var alertRow = (alert) => {
    const critical = alert.level === "danger";
    return `
      <button type="button" class="side-alert is-${alert.level}${state.currentAlertId === alert.id ? " selected" : ""}" data-alert="${alert.id}">
        <span class="sa-top"><span class="sa-level">${ALARM_LEVEL_LABEL[alert.level] || "\u5F85\u6838"}</span><strong>${alert.defect}</strong><time>${alert.time}</time></span>
        <span class="sa-meta"><span>${alert.device} \xB7 ${alert.owner || "\u5F85\u5206\u6D3E"}</span><b>${alert.state || "\u72B6\u6001\u5F85\u6838"}</b></span>
        ${critical ? `<span class="sa-next">${alert.loc || "\u4F4D\u7F6E\u5F85\u6838"} \xB7 ${alert.next || "\u5F85\u660E\u786E\u4E0B\u4E00\u6B65"}</span>` : ""}
      </button>`;
  };
  var renderEdgeInspection = ({ alerts }) => {
    const listEl = document.getElementById("side-inspect-list");
    const pager = document.getElementById("side-inspect-pager");
    const pinned = document.getElementById("critical-alerts");
    const { critical, others, open } = alerts;
    document.getElementById("side-inspect-summary").textContent = `\u672A\u95ED\u73AF ${open.length} \u8D77  \u203A`;
    pinned.classList.toggle("is-group", critical.length > 1);
    pinned.classList.toggle("is-compact", critical.length > 2);
    pinned.setAttribute("aria-label", `\u4E25\u91CD\u672A\u95ED\u73AF ${critical.length} \u8D77`);
    pinned.innerHTML = critical.slice(0, 3).map(alertRow).join("");
    pinned.hidden = !critical.length;
    if (critical.length > 3) {
      pinned.insertAdjacentHTML("beforeend", `<button type="button" class="detail-link more-critical" data-detail="critical">\u53E6\u6709 ${critical.length - 3} \u8D77\u4E25\u91CD\u544A\u8B66\uFF0C\u67E5\u770B\u5168\u90E8 \u203A</button>`);
    }
    const pages = [];
    for (let i = 0; i < others.length; i += ALERT_PAGE_SIZE) {
      pages.push(`<div class="alert-page">${others.slice(i, i + ALERT_PAGE_SIZE).map(alertRow).join("")}</div>`);
    }
    listEl.innerHTML = pages.join("") || `<div class="empty-message">${critical.length ? "\u6682\u65E0\u5176\u4ED6\u544A\u8B66" : "\u6682\u65E0\u672A\u95ED\u73AF\u544A\u8B66"}</div>`;
    const pageCount = getAlertPageCount();
    const selectedIndex = others.findIndex((alert) => alert.id === state.currentAlertId);
    if (selectedIndex >= 0) state.alertCarouselPage = Math.floor(selectedIndex / ALERT_PAGE_SIZE);
    state.alertCarouselPage = Math.min(state.alertCarouselPage, pageCount - 1);
    listEl.setAttribute("aria-label", `\u5176\u4ED6\u672A\u95ED\u73AF\u544A\u8B66\uFF0C\u5171 ${others.length} \u6761\uFF0C\u6BCF\u9875 ${ALERT_PAGE_SIZE} \u6761`);
    pager.innerHTML = pageCount > 1 ? `
      <button type="button" class="sap-pause" aria-pressed="${state.alertCarouselPaused}">${state.alertCarouselPaused ? "\u7EE7\u7EED\u8F6E\u64AD" : "\u6682\u505C\u8F6E\u64AD"}</button>
      <span class="sap-controls">
        <button type="button" class="sap-btn" id="side-inspect-prev" aria-label="\u4E0A\u4E00\u9875">\u25B2</button>
        <span class="sap-dots">${pages.map((_, index) => `<button type="button" class="sap-dot" data-alert-page="${index}" aria-label="\u7B2C ${index + 1} \u9875"></button>`).join("")}</span>
        <span class="sap-count"></span>
        <button type="button" class="sap-btn" id="side-inspect-next" aria-label="\u4E0B\u4E00\u9875">\u25BC</button>
      </span>` : "";
    if (pageCount > 1) {
      pager.querySelector(".sap-pause").onclick = (event) => {
        state.alertCarouselPaused = !state.alertCarouselPaused;
        event.currentTarget.setAttribute("aria-pressed", String(state.alertCarouselPaused));
        event.currentTarget.textContent = state.alertCarouselPaused ? "\u7EE7\u7EED\u8F6E\u64AD" : "\u6682\u505C\u8F6E\u64AD";
      };
      pager.querySelector("#side-inspect-prev").onclick = () => goAlertPage(state.alertCarouselPage - 1);
      pager.querySelector("#side-inspect-next").onclick = () => goAlertPage(state.alertCarouselPage + 1);
      pager.querySelectorAll("[data-alert-page]").forEach((dot) => {
        dot.onclick = () => goAlertPage(Number(dot.dataset.alertPage));
      });
    }
    goAlertPage(state.alertCarouselPage, { smooth: false });
  };
  var formatNumber = (value, precision) => Number.isFinite(value) ? value.toLocaleString("en-US", { minimumFractionDigits: precision, maximumFractionDigits: precision }) : "\u2014";
  var formatDelta = (item) => {
    const { delta, reason } = compareSamples(item);
    return reason || `${delta > 0 ? "+" : ""}${formatNumber(delta, item.precision)}`;
  };
  var renderDeviceSituation = ({ alerts }) => {
    const el = document.getElementById("device-situation");
    const categories = Object.entries(RISK_CATEGORY_LABEL).map(([key, label]) => {
      const count = alerts.open.filter((alert) => classifyRiskCategory(alert) === key).length;
      return `<button type="button" class="ds-ov-bar" data-overview-cat="${key}" ${count ? "" : "disabled"}>${label}<b>${count}</b></button>`;
    });
    el.innerHTML = `
      <section class="ds-overview" aria-label="\u672A\u95ED\u73AF\u62A5\u8B66\u6982\u89C8">
        <div class="ds-ov-bars">${categories.join("")}</div>
      </section>
      <div class="ds-units">
        ${DATA.businessOntology.units.map((unit) => {
      const objectCount = unit.objects.reduce((sum, item) => sum + item.count, 0);
      const times = new Set(unit.comparisons.flatMap((item) => [item.remote?.time, item.robot?.time]));
      const sampledAt = times.size === 1 ? [...times][0] || "\u2014" : "\u5206\u65F6\u91C7\u6837";
      return `
              <article class="ds-unit">
                <header class="ds-unit-head"><strong>${unit.name}</strong><span>${objectCount} \u53F0\u8BBE\u5907</span><span>${sampledAt === "\u5206\u65F6\u91C7\u6837" ? sampledAt : "\u91C7\u6837 " + sampledAt}</span><span class="${unit.state === "\u8FD0\u884C" ? "is-running" : ""}">${unit.state || "\u72B6\u6001\u5F85\u6838"}</span></header>
                <div class="ds-cmp-head"><span>\u7CFB\u7EDF</span><span>\u6307\u6807\u4E0E\u5355\u4F4D</span><span>\u8FDC\u7AEF</span><span>\u673A\u5668\u4EBA</span><span>\u504F\u5DEE</span></div>
                ${unit.comparisons.map((item) => `
                  <button type="button" class="ds-cmp-row" data-unit="${unit.id}" data-system="${item.system}">
                    <span class="ds-sys">${item.system}</span>
                    <span class="ds-metric">${item.metric} <small>${item.remote?.unit || "\u2014"}</small></span>
                    <span class="ds-remote">${formatNumber(item.remote?.value, item.precision)}</span>
                    <span class="ds-robot">${formatNumber(item.robot?.value, item.precision)}</span>
                    <span class="ds-delta">${formatDelta(item)}</span>
                  </button>`).join("")}
              </article>`;
    }).join("") || '<div class="empty-message">\u6682\u65E0\u88C5\u7F6E\u6570\u636E</div>'}
      </div>
      <p class="ds-note">\u504F\u5DEE\uFF1D\u673A\u5668\u4EBA\u91C7\u96C6\u503C \u2212 \u8FDC\u7AEF\u503C\uFF0C\u767E\u5206\u6570\u4E4B\u5DEE\u7528\u767E\u5206\u70B9\u8868\u793A\u3002</p>`;
    el.querySelectorAll("[data-overview-cat]").forEach((btn) => {
      btn.onclick = () => showAlertList(btn.dataset.overviewCat);
    });
    el.querySelectorAll("[data-unit]").forEach((btn) => {
      btn.onclick = () => showSampleDetail(btn.dataset.unit, btn.dataset.system);
    });
  };
  var renderCommandCenter = () => {
    const metrics = getMetrics();
    renderCommandSummary(metrics);
    renderRobotBody(metrics);
    renderPatrolDeck();
    renderGuardTasks(metrics);
    renderEdgeInspection(metrics);
    renderDeviceSituation(metrics);
  };
  var renderAll = () => {
    renderCommandCenter();
    updateMapLayers();
    updateOrbitUi();
  };
  document.querySelectorAll(".e-tab").forEach((tab) => {
    tab.onclick = () => {
      state.currentEvidenceMode = tab.dataset.mode;
      renderEvidence();
      renderAlerts();
    };
  });
  document.querySelectorAll("#modal-evi-tabs .e-tab").forEach((tab) => {
    tab.onclick = () => {
      state.currentEvidenceMode = tab.dataset.mode;
      renderEvidence();
      renderAlerts();
      document.querySelectorAll("#modal-evi-tabs .e-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById("evi-modal-content").style.filter = getFilterStyle(state.currentEvidenceMode);
    };
  });
  var modalCloseBtn = document.getElementById("evi-modal-close");
  if (modalCloseBtn) {
    modalCloseBtn.onclick = () => {
      document.getElementById("evi-modal").style.display = "none";
    };
  }
  var controlModal = document.getElementById("control-modal");
  var controlModalCloseBtn = document.getElementById("control-modal-close");
  if (controlModalCloseBtn) {
    controlModalCloseBtn.onclick = () => {
      if (controlModal) controlModal.style.display = "none";
    };
  }
  if (controlModal) {
    controlModal.onclick = (e) => {
      if (e.target === controlModal) controlModal.style.display = "none";
    };
  }
  document.querySelectorAll(".control-view-tab").forEach((tab) => {
    tab.onclick = () => {
      const view = tab.dataset.view;
      document.querySelectorAll(".control-view-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const viewScreen = document.getElementById("control-view-screen");
      const meta = document.getElementById("control-view-meta");
      if (viewScreen) {
        viewScreen.style.filter = view === "thermal" ? "saturate(4) hue-rotate(120deg) contrast(1.7)" : "grayscale(10%)";
      }
      if (meta) {
        meta.innerText = `${state.currentControlRobotId || "--"} | CAM-01 | ${view === "thermal" ? "THERMAL" : "OPTICAL"}`;
      }
    };
  });
  document.querySelectorAll(".game-pad-btn").forEach((btn) => {
    btn.onclick = () => {
      const feedback2 = document.getElementById("control-feedback");
      const robotId = state.currentControlRobotId || state.currentRobotId || "--";
      const labels = {
        "ptz-up": "\u4E91\u53F0\u4E0A\u4EF0",
        "ptz-down": "\u4E91\u53F0\u4E0B\u4FEF",
        "ptz-left": "\u4E91\u53F0\u5DE6\u8F6C",
        "ptz-right": "\u4E91\u53F0\u53F3\u8F6C",
        "ptz-home": "\u4E91\u53F0\u5F52\u4E2D",
        "bot-forward": "\u673A\u5668\u4EBA\u524D\u8FDB",
        "bot-backward": "\u673A\u5668\u4EBA\u540E\u9000",
        "bot-left": "\u673A\u5668\u4EBA\u5DE6\u8F6C",
        "bot-right": "\u673A\u5668\u4EBA\u53F3\u8F6C",
        "bot-stop": "\u673A\u5668\u4EBA\u7D27\u6025\u505C\u6B62"
      };
      if (feedback2) {
        feedback2.innerText = `\u5DF2\u4E0B\u53D1\u63A7\u5236\u6307\u4EE4\uFF1A${labels[btn.dataset.ctrl] || btn.dataset.ctrl}\uFF08\u76EE\u6807 ${robotId}\uFF09`;
      }
    };
  });
  var envMetricModal = document.getElementById("env-metric-modal");
  var envModalCloseBtn = document.getElementById("env-modal-close");
  if (envModalCloseBtn) {
    envModalCloseBtn.onclick = () => {
      if (envMetricModal) envMetricModal.style.display = "none";
    };
  }
  if (envMetricModal) {
    envMetricModal.onclick = (e) => {
      if (e.target === envMetricModal) envMetricModal.style.display = "none";
    };
  }
  document.querySelectorAll(".env-range-btn").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      state.envHistoryRange = Number(btn.dataset.range) || 7;
      renderEnvMetricHistory();
    };
  });
  var cockpitEntryBtn = document.getElementById("btn-entry-cockpit");
  if (cockpitEntryBtn) cockpitEntryBtn.onclick = () => goCockpit();
  var tempDispatchBtn = document.getElementById("btn-temp-dispatch");
  if (tempDispatchBtn) tempDispatchBtn.onclick = () => goDispatchCenter(state.currentRobotId || "");
  var map = createSiteMap({
    onSelect: locateFeature,
    onEmpty: () => {
      if (state.viewMode === "focus") setFocus("all", "global");
    },
    onMove: () => {
      if (popupAnchor) positionPopupAtFeature(popupAnchor);
    },
    onOrbit: () => updateOrbitUi()
  });
  function updateOrbitUi() {
    const orbit = map.getOrbit();
    const yawOut = document.getElementById("orbit-readout");
    if (yawOut) yawOut.textContent = `${orbit.yawDeg}\xB0`;
    const tiltOut = document.getElementById("tilt-readout");
    if (tiltOut) tiltOut.textContent = `${orbit.elevationDeg}\xB0`;
    const autoBtn = document.getElementById("btn-orbit-auto");
    if (autoBtn) autoBtn.setAttribute("aria-pressed", state.autoRotate ? "true" : "false");
  }
  var initOrbitControls = () => {
    const rotateStep = Math.PI / 12;
    const tiltStep = 4 * Math.PI / 180;
    document.getElementById("btn-orbit-left").addEventListener("click", () => {
      map.rotateBy(-rotateStep);
      updateOrbitUi();
    });
    document.getElementById("btn-orbit-right").addEventListener("click", () => {
      map.rotateBy(rotateStep);
      updateOrbitUi();
    });
    document.getElementById("btn-orbit-up").addEventListener("click", () => {
      map.tiltBy(tiltStep);
      updateOrbitUi();
    });
    document.getElementById("btn-orbit-down").addEventListener("click", () => {
      map.tiltBy(-tiltStep);
      updateOrbitUi();
    });
    document.getElementById("btn-orbit-auto").addEventListener("click", () => {
      state.autoRotate = !state.autoRotate;
      updateOrbitUi();
    });
    window.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || detailOverlay.style.display === "flex") return;
      const tag = document.activeElement?.tagName;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(tag)) return;
      if (event.key === "ArrowLeft") {
        map.rotateBy(-rotateStep);
        updateOrbitUi();
      } else if (event.key === "ArrowRight") {
        map.rotateBy(rotateStep);
        updateOrbitUi();
      } else if (event.key === "ArrowUp") {
        map.tiltBy(tiltStep);
        updateOrbitUi();
      } else if (event.key === "ArrowDown") {
        map.tiltBy(-tiltStep);
        updateOrbitUi();
      }
    });
    setInterval(() => {
      if (document.hidden || !state.autoRotate) return;
      map.rotateBy(3e-3);
      updateOrbitUi();
    }, 50);
  };
  var toolbar = document.getElementById("map-toolbar");
  var workStatus = document.getElementById("work-status");
  var search = document.getElementById("map-search-popover");
  var query = document.getElementById("map-search-input");
  var feedback = document.getElementById("search-feedback");
  function syncMapToolbarState() {
    const layers = getLayers(state.mapUi);
    for (const button of toolbar.querySelectorAll("[data-map-mode]")) {
      button.setAttribute("aria-pressed", button.dataset.mapMode === layers.mode);
    }
    for (const input of toolbar.querySelectorAll("[data-map-toggle-check]")) {
      input.checked = layers[input.dataset.mapToggleCheck];
    }
    for (const input of toolbar.querySelectorAll("[data-map-point-area]")) {
      input.checked = layers.pointAreas[input.dataset.mapPointArea];
    }
    workStatus.value = layers.workStatus;
  }
  function revealFeature(item) {
    const ui2 = state.mapUi;
    const key = { point: "points", ap: "aps", work: "work", route: "route", robot: "robots", dock: "docks", alert: "alerts" }[item.kind];
    if (item.area) ui2.pointAreas[item.area] = true;
    if (item.kind === "work" && ui2.workStatus !== item.state) ui2.workStatus = "all";
    ui2[key] = true;
    if (!getLayers(ui2)[key]) ui2.mode = "all";
    syncMapToolbarState();
  }
  function locateFeature(id2) {
    const item = siteFeatures().find((feature) => feature.id === id2);
    if (!item || !projectSite(item.coords, false)) return false;
    setFocus(item.kind === "point" ? "inspectionPoint" : item.kind, item.id);
    return true;
  }
  function refreshFilters() {
    syncMapToolbarState();
    if (state.viewMode === "focus" && !visibleFeatures(siteFeatures(), state.mapUi).some((item) => item.id === state.lastClick.id)) {
      setFocus("all", "global");
    } else updateMapLayers();
  }
  for (const button of toolbar.querySelectorAll("[data-map-mode]")) {
    button.onclick = () => {
      const ui2 = state.mapUi;
      ui2.mode = button.dataset.mapMode;
      if (ui2.mode !== "work") ui2.route = ui2.points = true;
      if (ui2.mode !== "patrol") ui2.work = ui2.zones = true;
      syncMapToolbarState();
      setFocus("all", "global");
      openPopover();
    };
  }
  toolbar.addEventListener("change", (event) => {
    const input = event.target;
    const { mapToggleCheck: key, mapPointArea: area } = input.dataset;
    const ui2 = state.mapUi;
    if (key) {
      const effective = getLayers(ui2);
      effective[key] = input.checked;
      if (input.checked && !getLayers(effective)[key]) effective.mode = "all";
      state.mapUi = effective;
    } else if (area) ui2.pointAreas[area] = input.checked;
    else if (input === workStatus) {
      ui2.workStatus = input.value;
      if (ui2.mode === "patrol") ui2.mode = "all";
      if (!ui2.work && !ui2.zones) ui2.work = ui2.zones = true;
    } else return;
    refreshFilters();
  });
  document.getElementById("layers-default").onclick = () => {
    state.mapUi = defaultLayers();
    refreshFilters();
  };
  document.getElementById("btn-reset-view").onclick = () => setFocus("all", "global");
  function openPopover(target) {
    for (const button of toolbar.querySelectorAll("[aria-controls]")) {
      const popover = document.getElementById(button.getAttribute("aria-controls"));
      const show = button === target && !popover.classList.contains("open");
      button.setAttribute("aria-expanded", show);
      popover.classList.toggle("open", show);
      if (show) {
        closeMapPopup();
        feedback.textContent = "";
        if (popover === search) query.focus();
      }
    }
  }
  for (const button of toolbar.querySelectorAll("[aria-controls]")) button.onclick = () => openPopover(button);
  function handleMapSearch(event) {
    event.preventDefault();
    const hit = searchSite(siteFeatures(), document.getElementById("map-search-type").value, query.value);
    if (!hit) {
      feedback.textContent = query.value.trim() ? "\u672A\u627E\u5230\u5339\u914D\u7684\u5730\u56FE\u5BF9\u8C61" : "\u8BF7\u8F93\u5165\u540D\u79F0\u3001\u7F16\u53F7\u6216\u4F5C\u4E1A\u7968\u53F7";
      return;
    }
    if (!locateFeature(hit.id)) {
      feedback.textContent = "\u8BE5\u5BF9\u8C61\u6682\u65E0\u6709\u6548\u4F4D\u7F6E";
      return;
    }
    openPopover();
  }
  search.onsubmit = handleMapSearch;
  query.oninput = () => {
    feedback.textContent = "";
  };
  document.addEventListener("click", (event) => {
    if (!toolbar.contains(event.target)) openPopover();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (document.getElementById("evi-modal").style.display === "flex") {
      document.getElementById("evi-modal").style.display = "none";
      return;
    }
    if (detailOverlay.style.display === "flex") return closeDetail();
    openPopover();
    closeMapPopup();
  });
  initLeadershipDateFilter();
  syncMapToolbarState();
  initOrbitControls();
  function initEvidence() {
    const zoomBtn = document.getElementById("btn-zoom-evi");
    if (zoomBtn) {
      zoomBtn.onclick = () => {
        const mock = document.getElementById("evidence-mock");
        const img = mock?.style.backgroundImage?.replace(/^url\(["']?/, "").replace(/["']?\)$/, "");
        const titleMeta = document.getElementById("evi-robot")?.innerText || "";
        const device = document.getElementById("evi-device")?.innerText || "\u5DE1\u68C0\u5F71\u50CF";
        openEvidenceModal({
          image: img,
          title: `${device} | ${titleMeta}`,
          device,
          meta: titleMeta,
          thumbs: img ? [{ img, label: "\u4E3B\u89C6\u89D2" }] : []
        });
      };
    }
    document.getElementById("main-evi-frame") && (document.getElementById("main-evi-frame").onclick = () => {
      const mock = document.getElementById("evidence-mock");
      const img = mock?.style.backgroundImage?.replace(/^url\(["']?/, "").replace(/["']?\)$/, "");
      const titleMeta = document.getElementById("evi-robot")?.innerText || "";
      const device = document.getElementById("evi-device")?.innerText || "\u5DE1\u68C0\u5F71\u50CF";
      openEvidenceModal({
        image: img,
        title: `${device} | ${titleMeta}`,
        device,
        meta: titleMeta,
        thumbs: img ? [{ img, label: "\u4E3B\u89C6\u89D2" }] : []
      });
    });
  }
  initEvidence();
  var DESIGN_WIDTH = 1920;
  var DESIGN_HEIGHT = 1080;
  var fitScreen = () => {
    const screen = document.getElementById("screen");
    if (!screen) return;
    const scale = Math.min(window.innerWidth / DESIGN_WIDTH, window.innerHeight / DESIGN_HEIGHT);
    screen.style.width = `${window.innerWidth / scale}px`;
    screen.style.height = `${window.innerHeight / scale}px`;
    screen.style.transform = `scale(${scale})`;
  };
  window.addEventListener("resize", fitScreen);
  fitScreen();
  renderAll();
  initAlertCarousel();
  var tickClock = () => {
    const now = /* @__PURE__ */ new Date();
    document.getElementById("clock").innerText = now.toTimeString().split(" ")[0];
    const dateEl = document.getElementById("clock-date");
    if (dateEl) {
      const week = "\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D"[now.getDay()];
      dateEl.innerText = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} \u5468${week}`;
    }
  };
  tickClock();
  setInterval(tickClock, 1e3);
})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
