// The image, the factory model and business overlays share the original four site bounds.
const WEST = 121.4688;
const EAST = 121.4794;
const NORTH = 31.2356;
const SOUTH = 31.2264;
export const DEPTH = 800;
// 2D background is the uploaded 2690×1558 site photo; keep its aspect ratio in flat projection.
export const FLAT_DEPTH = 1000 * 1558 / 2690;
export const YAW = 23 * Math.PI / 180;
export const ELEVATION = 41 * Math.PI / 180;

export const siteCoord = (x, y) => [
    +(WEST + (EAST - WEST) * x).toFixed(6),
    +(NORTH + (SOUTH - NORTH) * y).toFixed(6)
];

// orbit: { yaw: radians offset from the default camera, elevation: radians }.
// The same projection feeds the Three.js canvas and the HTML markers.
export function projectSite(coords, flat, orbit) {
    if (!Array.isArray(coords) || coords.length !== 2 || !coords.every(Number.isFinite)) return null;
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
        y: (x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.sin(elevation)
    };
}

export const WORK_STATUS = { guarding: '看护中', pending: '待执行', completed: '已完成' };
export const PATROL_STATUS = { running: '执行中', pending: '待执行', completed: '已完成' };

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
            ...point, kind: 'point', coords: coords[point.id], taskId, area: point.id.slice(3, 4)
        }))
    );
    const work = data.workTickets.map(ticket => {
        const point = points.find(p => p.id === ticket.pointId);
        const task = data.tasks[point?.taskId];
        return {
            ...ticket, kind: 'work', point, coords: point?.coords, status: WORK_STATUS[ticket.state],
            robot: ticket.robotId || task?.bot, method: ticket.robotId ? '指定机器人巡检' : '跟随日常巡检',
            route: ticket.robotId ? null : task?.taskName
        };
    });
    const robots = data.robots.map(r => ({ ...r, kind: 'robot', name: r.task }));
    const docks = data.docks.map(d => ({ ...d, kind: 'dock' }));
    const aps = data.apDevices.map(ap => ({ ...ap, kind: 'ap' }));
    const alerts = data.alerts.filter(a => ['未确认', '待复核'].includes(a.state))
        .map(a => ({ ...a, kind: 'alert', name: a.device }));
    return [...robots, ...docks, ...points, ...aps, ...alerts, ...routes, ...work];
}

export function visibleFeatures(features, ui) {
    const layers = getLayers(ui);
    return features.filter(feature => {
        switch (feature.kind) {
            case 'work': return (layers.work || layers.zones) &&
                (layers.workStatus === 'all' || feature.state === layers.workStatus);
            case 'route': return layers.route;
            case 'robot': return layers.robots;
            case 'dock': return layers.docks;
            case 'alert': return layers.alerts;
            case 'ap': return layers.aps && layers.pointAreas[feature.area];
            case 'point': return layers.points && layers.pointAreas[feature.area];
            default: return false;
        }
    });
}

export function searchSite(features, type, text) {
    const query = text.trim().toLowerCase();
    if (!query) return null;
    const candidates = features.filter(item => type === 'all' || item.kind === type);
    return candidates.find(item => item.id.toLowerCase() === query) || candidates.find(item =>
        [item.id, item.name, item.ticketNo, item.point?.name, item.pointId, item.robot, item.bot, item.areaName]
            .some(field => field?.toLowerCase().includes(query))
    );
}
