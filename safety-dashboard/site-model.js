// The image, the factory model and business overlays share the original four site bounds.
const WEST = 121.4688;
const EAST = 121.4794;
const NORTH = 31.2356;
const SOUTH = 31.2264;
// 2D background is the uploaded 2690×1558 site photo; 3D shares the same
// ground-plane proportions so buildings, routes and markers align.
export const PLAN_WIDTH = 2690;
export const PLAN_HEIGHT = 1558;
export const PLAN_UNIT = 1000 / PLAN_WIDTH;
export const FLAT_DEPTH = PLAN_HEIGHT * PLAN_UNIT;
export const DEPTH = FLAT_DEPTH;
export const YAW = 18 * Math.PI / 180;
export const ELEVATION = 48 * Math.PI / 180;

export function siteCoord(u, v, height = 0) {
    const coords = [WEST + (EAST - WEST) * u, NORTH + (SOUTH - NORTH) * v];
    if (height !== 0) coords.push(height);
    return coords;
}

// Trace the supplied plan in source pixels. Only the optional third coordinate
// is a model height. Ground points and existing longitude/latitude pairs stay 2D.
export const planCoord = (x, y, height = 0) => siteCoord(x / PLAN_WIDTH, y / PLAN_HEIGHT, height);
const uv = ([x, y]) => [x / PLAN_WIDTH, y / PLAN_HEIGHT];

// orbit: { yaw: radians offset from the default camera, elevation: radians }.
// The same projection feeds the Three.js canvas and the HTML markers.
export function projectSite(coords, flat, orbit) {
    if (!Array.isArray(coords) || (coords.length !== 2 && coords.length !== 3) ||
        !Number.isFinite(coords[0]) || !Number.isFinite(coords[1]) ||
        (coords.length === 3 && !Number.isFinite(coords[2]))) return null;
    const u = (coords[0] - WEST) / (EAST - WEST);
    const v = (coords[1] - NORTH) / (SOUTH - NORTH);
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    const x = (u - 0.5) * 1000;
    const yawOffset = orbit?.yaw ?? 0;
    const elevation = orbit?.elevation ?? ELEVATION;
    if (flat) {
        const y = (v - 0.5) * FLAT_DEPTH;
        const c = Math.cos(yawOffset), s = Math.sin(yawOffset);
        return { x: x * c - y * s, y: x * s + y * c };
    }
    const z = (v - 0.5) * DEPTH;
    const yaw = YAW + yawOffset;
    return {
        x: x * Math.cos(yaw) - z * Math.sin(yaw),
        y: (x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.sin(elevation) - (coords[2] ?? 0) * Math.cos(elevation)
    };
}

// Invert a screen displacement on the current horizontal plane. Storing the
// view centre on the site keeps it fixed through a tilt, rotation or 2D switch.
export function offsetSite(center, dx, dy, flat, orbit) {
    const yaw = orbit.yaw + (flat ? 0 : YAW);
    const depth = flat ? dy : dy / Math.sin(orbit.elevation);
    const x = dx * Math.cos(yaw) + depth * Math.sin(yaw);
    const z = depth * Math.cos(yaw) - dx * Math.sin(yaw);
    const u = (center[0] - WEST) / (EAST - WEST) + x / 1000;
    const v = (center[1] - NORTH) / (SOUTH - NORTH) + z / DEPTH;
    return siteCoord(Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)), center[2]);
}

// A count samples a straight segment up to its endpoint. Explicit fractions
// keep stops apart where the ground road and elevated rack cross in projection.
export function routeStops(path, intervals) {
    if (!path.length || intervals.length !== path.length - 1) throw new RangeError('路线与分段数不匹配');
    const stops = [path[0]];
    intervals.forEach((interval, i) => {
        const start = path[i], end = path[i + 1];
        if (!Array.isArray(interval) && (!Number.isInteger(interval) || interval <= 0)) {
            throw new RangeError('每段停车点数必须为正整数');
        }
        const fractions = Array.isArray(interval) ? interval : Array.from({ length: interval }, (_, j) => (j + 1) / interval);
        fractions.forEach((fraction, j) => {
            if (!Number.isFinite(fraction) || !(fraction > (fractions[j - 1] ?? 0) && fraction <= 1)) throw new RangeError('停车位置应按路线顺序排列');
            stops.push(fraction === 1 ? end : start.map((value, axis) => value + (end[axis] - value) * fraction));
        });
    });
    return stops;
}

export const WORK_STATUS = {
    guarding: '看护中', pending: '待执行', completed: '已完成', paused: '已挂起', terminated: '已终止'
};
export const PATROL_STATUS = { running: '执行中', pending: '待执行', completed: '已完成' };
const CLOSED_ALERT_STATES = new Set(['已关闭', '关闭', '已闭环', '现场已查无异常', '已查无异常', '查无异常']);

// Dispatch changes ownership, not whether the alert is resolved.
export function isOpenAlert(alert) {
    return !CLOSED_ALERT_STATES.has(alert.state);
}

export function getLayers(ui) {
    const patrol = ui.mode !== 'work';
    const work = ui.mode !== 'patrol';
    return {
        ...ui,
        points: patrol && ui.points,
        route: patrol && ui.route,
        work: work && ui.work,
        zones: work && ui.zones
    };
}

export function getSiteFeatures(data, coords) {
    const routes = Object.entries(data.tasks).map(([id, task]) => ({
        ...task, id, kind: 'route', name: task.taskName, status: PATROL_STATUS[task.state],
        coords: task.robotCoords || task.path?.[0] || task.futurePath?.[0]
    }));
    const points = Object.entries(data.taskHierarchy).flatMap(([taskId, task]) =>
        task.inspectionPoints.map(point => ({
            ...point, kind: 'point', coords: coords[point.id], taskId, area: point.area ?? point.id.slice(3, 4)
        }))
    );
    const work = data.workTickets.map(ticket => {
        const point = points.find(p => p.id === ticket.pointId);
        // A daily patrol also has a robot. Infer the method only for legacy tickets.
        const method = ticket.method ?? (ticket.robotId ? 'assigned' : 'daily');
        const linkedTaskId = method === 'daily' ? ticket.linkedTaskId ?? point?.taskId : null;
        const task = linkedTaskId && data.tasks[linkedTaskId];
        return {
            ...ticket, kind: 'work', point, coords: point?.coords, status: WORK_STATUS[ticket.state],
            method: method === 'daily' ? '跟随日常巡检' : method === 'assigned' ? '指定机器人巡检' : '方式待确认',
            robot: ticket.robotId || task?.bot, linkedTaskId, route: task?.taskName ?? null
        };
    });
    const robots = data.robots.map(r => ({ ...r, kind: 'robot', name: r.task }));
    const docks = data.docks.map(d => ({ ...d, kind: 'dock' }));
    const aps = data.apDevices.map(ap => ({ ...ap, kind: 'ap' }));
    const alerts = data.alerts.filter(isOpenAlert)
        .map(a => ({ ...a, kind: 'alert', name: a.device }));
    return [...robots, ...docks, ...points, ...aps, ...alerts, ...routes, ...work];
}

export function visibleFeatures(features, ui) {
    const layers = getLayers(ui);
    return features.filter(feature => {
        switch (feature.kind) {
            case 'work': return (layers.work || layers.zones) &&
                (layers.workStatus === 'all' || feature.state === layers.workStatus);
            case 'route': {
                if (!layers.route) return false;
                if (layers.routeRail === false && feature.driveType === '挂轨') return false;
                return true;
            }
            case 'robot': return layers.robots;
            case 'dock': return layers.docks;
            case 'alert': {
                if (!layers.alerts) return false;
                if (layers.alertLevels && feature.level && layers.alertLevels[feature.level] === false) return false;
                return true;
            }
            case 'ap': return layers.aps && layers.pointAreas[feature.area];
            case 'point': {
                if (!layers.points || !layers.pointAreas[feature.area]) return false;
                if (layers.routePast === false && feature.reached) return false;
                if (layers.routeNext === false && !feature.reached) return false;
                return true;
            }
            default: return false;
        }
    });
}

export function searchSite(features, type, text) {
    const query = text.trim().toLowerCase();
    if (!query) return null;
    const candidates = features.filter(item => type === 'all' || item.kind === type);
    return candidates.find(item => item.id.toLowerCase() === query) || candidates.find(item =>
        [item.id, item.name, item.defect, item.ticketNo, item.workType, item.workLevel, item.point?.name, item.pointId,
            item.robot, item.bot, item.areaName, item.loc, item.parkingId,
            ...(item.objects || []).flatMap(object => [object.id, object.name, object.method])]
            .some(field => field?.toLowerCase().includes(query))
    );
}

// Traced on the 2690 × 1558 plan from its top left corner, including the
// step beside the eastern treatment works. Normalize only at the model boundary.
export const SITE_POLYGON = [
    [0, 0], [2278, 0], [2443, 568], [2607, 568], [2690, 1558], [367, 1558], [137, 605]
].map(uv);

// These road and pipe centre lines are also the patrol waypoints. The central
// lawn has no through road. The thin line running across it is a pipe rack.
export const NORTH_ROAD = [
    [541, 320], [752, 321], [1004, 323], [1154, 324], [1262, 324], [1545, 325],
    [1700, 326], [1896, 327], [1895, 711], [1569, 710], [1569, 849], [1344, 848]
];
export const SOUTH_ROAD = [
    [752, 1511], [752, 1320], [752, 1025], [983, 1027], [1222, 1028],
    [1364, 1029], [1486, 1029], [1569, 1029], [1764, 1029], [1894, 1029],
    [1894, 1215], [1894, 1396], [1894, 1513]
];
export const RACK_HEIGHT = 12;
export const EAST_RACK = [
    [1595, 296], [1595, 473], [1594, 602], [1593, 889], [1895, 890],
    [2128, 890], [2358, 891], [2559, 891], [2559, 694]
];
export const PIPE_RACKS = [
    EAST_RACK,
    [[566, 233], [561, 1056], [1204, 1057], [1538, 1058], [1538, 889], EAST_RACK[3]],
    [[792, 290], EAST_RACK[0], [2347, 303]],
    [[1204, 1057], [1204, 1293], [1538, 1293]],
    [[1538, 1058], [1538, 1504], [1736, 1504]],
    [[2358, 891], [2358, 645], [2423, 645]]
];

// Open land, courtyards and green belts between the roads.
export const LAWNS = [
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
].map(polygon => polygon.map(uv));

// Roof outlines in source pixels, illustrative heights in model units,
// color, construction type, optional caption. Unnamed annexes have no label.
export const BUILDINGS = [
    [128, 80, 196, 235, 13, 0x617a90, 'flat'],
    [258, 127, 338, 230, 12, 0x7191ae, 'shed'],
    [401, 81, 461, 239, 17, 0x477db2, 'shed'],
    [567, 53, 729, 234, 24, 0x89b9d8, 'hall', '成品库'],
    [779, 54, 1238, 279, 32, 0x446fa9, 'hall', '磷酸铁合成车间'],
    [1281, 58, 1306, 148, 10, 0x9cb4c4, 'flat', '仪表机柜间'],
    [1335, 58, 1420, 114, 15, 0x80b2cd, 'shed', '压滤'],
    [1329, 220, 1506, 281, 21, 0x68a7cd, 'hall', '溶铁车间'],
    [1567, 58, 1626, 281, 22, 0x8fbad6, 'hall', '原料仓库'],
    [1766, 58, 1826, 279, 14, 0x84acca, 'process', '废水处理'],
    [1851, 60, 1877, 270, 12, 0x9baeba, 'flat', '区域配电站'],
    [1957, 102, 2010, 161, 12, 0xa0bfd0, 'flat', '磷酸罐区'],
    [1955, 205, 2044, 261, 18, 0x5695bd, 'process', '制酸车间'],
    [186, 571, 476, 670, 10, 0x7391a7, 'process', '总变电站'],
    [275, 726, 429, 791, 13, 0xb1c6cf, 'flat', '员工餐厅'],
    [370, 796, 432, 1087, 27, 0x88aec5, 'flat', '办公楼'],
    [585, 492, 650, 972, 23, 0x347fb6, 'hall', '空分装置'],
    [1671, 746, 1803, 814, 17, 0x6ca2c9, 'shed', '双氧水罐区'],
    [2247, 659, 2293, 740, 18, 0x6aa2c6, 'shed'],
    [2293, 659, 2347, 822, 18, 0x6aa2c6, 'shed', '压滤'],
    [2380, 783, 2431, 823, 15, 0x8eafbd, 'flat', 'MVR'],
    [2503, 663, 2542, 805, 12, 0x819cae, 'process', '尾气处理系统'],
    [825, 902, 962, 983, 14, 0x8ca6bb, 'flat', '区域变配电室'],
    [1006, 902, 1048, 983, 12, 0x9baeba, 'flat', '仪表机柜间'],
    [1049, 902, 1189, 983, 18, 0x76aacb, 'shed', '辅料库'],
    [1251, 869, 1450, 1009, 9, 0x6198b0, 'process', '循环水站'],
    [1482, 899, 1525, 983, 12, 0x8ea9be, 'flat', '冷冻站'],
    [1597, 930, 1656, 985, 15, 0x79a6c0, 'shed', '铝粒库'],
    [1714, 902, 1747, 996, 15, 0x7badc8, 'shed', '四氯化钛罐区'],
    [1784, 905, 1827, 964, 9, 0x839db1, 'flat', '甲类罐区'],
    [1936, 915, 1989, 954, 10, 0x8cb3c9, 'flat', '危废库'],
    [1936, 1002, 1989, 1194, 19, 0x76abca, 'hall', '五金维修车间'],
    [2257, 926, 2316, 1061, 17, 0x719ebd, 'shed', '堆渣库房'],
    [2266, 1094, 2316, 1171, 16, 0x7ea6c4, 'shed', '压滤'],
    [2345, 1006, 2430, 1086, 13, 0x739dbc, 'flat', '盐水精制'],
    [549, 1073, 591, 1221, 16, 0x99afc0, 'flat', '质检楼'],
    [592, 1073, 709, 1130, 21, 0x80a2b8, 'flat', '中控楼'],
    [549, 1317, 710, 1434, 18, 0x8eb3c7, 'shed', '辅料库'],
    [795, 1073, 950, 1438, 26, 0x317cbe, 'hall', '成品库'],
    [890, 1438, 950, 1480, 24, 0x317cbe, 'shed'],
    [991, 1076, 1188, 1185, 17, 0x5188b8, 'process', '后处理一线'],
    [988, 1219, 1188, 1297, 16, 0x4978a2, 'shed', '试剂配制'],
    [1008, 1323, 1200, 1467, 20, 0x3981bf, 'process', '后处理二线'],
    [1233, 1073, 1522, 1134, 12, 0x408ab7, 'process', '氧化一线'],
    [1306, 1177, 1524, 1240, 13, 0x6a9ebc, 'process', '氯化一线'],
    [1243, 1310, 1375, 1404, 14, 0x6489a8, 'process', '氯化二线'],
    [1384, 1310, 1522, 1404, 14, 0x5489ac, 'process', '氯化三线'],
    [1243, 1451, 1522, 1532, 12, 0x408ab7, 'process', '氧化二线'],
    [1595, 1164, 1733, 1476, 24, 0x7cb3d2, 'hall', '富钛料库'],
    [1794, 1073, 1844, 1339, 21, 0x77a6ca, 'shed', '石油焦库'],
    [1934, 1234, 1997, 1469, 21, 0x75a8c9, 'hall', '备品备件库一'],
    [2033, 1234, 2097, 1469, 21, 0x75a8c9, 'hall', '备品备件库二'],
    [2200, 1421, 2266, 1480, 12, 0x7a9eb9, 'flat', '一般固废暂存间'],
    [2286, 1267, 2314, 1397, 15, 0x4888b7, 'process', '氯化渣压滤水处理'],
    [2352, 1229, 2423, 1262, 13, 0x8eacbe, 'flat', '配电室'],
    [2352, 1263, 2407, 1416, 16, 0x357eb8, 'process', '改性富产盐水膜集成系统'],
    [2520, 1084, 2617, 1171, 12, 0x79a5c2, 'flat', '化水站'],
    [2479, 1249, 2545, 1339, 15, 0x317bbc, 'shed', '化水站']
].map(([x0, y0, x1, y1, ...rest]) => [...uv([x0, y0]), ...uv([x1, y1]), ...rest]);

export const LANDMARKS = [
    [1476, 93, 17, '综合罐区'], [2178, 247, 20, '黄磷贮槽'],
    [2401, 694, 12, '中和反应池'], [2552, 956, 19, '综合罐区'],
    [1684, 1101, 12, '废液处置区'], [2587, 1374, 1, '初期雨水池及事故水池']
].map(([x, y, ...rest]) => [...uv([x, y]), ...rest]);
