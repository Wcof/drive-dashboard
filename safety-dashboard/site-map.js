import {
    BUILDINGS, LANDMARKS, getLayers, offsetSite, projectSite, siteCoord,
    visibleFeatures, YAW, ELEVATION, DEPTH, PLAN_UNIT, SITE_POLYGON
} from './site-model.js';

const MIN_TILT = 20 * Math.PI / 180;
const MAX_TILT = 78 * Math.PI / 180;

const iconPaths = {
    work: '<path d="M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6"/>',
    dock: '<path d="M14 2 4 14h7l-1 8 10-13h-7z" fill="currentColor"/>',
    alert: '<path d="M12 2 1 21h22Z" fill="currentColor"/><path stroke="var(--bg-deep)" stroke-width="2.8" d="M12 9v4m0 4v.1"/>',
    ap: '<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a5 5 0 0 1 6 0M12 20v.1"/>',
    point: '<circle cx="12" cy="12" r="7" fill="currentColor" stroke="white" stroke-width="3"/>'
};
const layerNames = { robot: '机器人', dock: '充电房', point: '巡检点', ap: 'AP 设备', work: '作业看护', alert: '告警' };
const pinOrder = { point: 0, work: 1, robot: 2, alert: 3, dock: 4, ap: 5 };
const labelOffsets = [
    [0, 0], [0, -16], [0, 16], [-18, 0], [18, 0], [-16, -16], [16, -16], [-16, 16], [16, 16],
    [0, -26], [0, 26], [-30, 10], [30, 10], [-30, -10], [30, -10], [-28, -22], [28, -22], [-28, 22], [28, 22],
    // Fill gaps between the existing candidates without extending the search radius.
    [-22, -16], [22, -16], [-22, 16], [22, 16], [-16, -20], [16, -20], [-16, 20], [16, 20], [0, -30], [0, 30]
];
const byId = id => document.getElementById(id);
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function makePin(item, labels) {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = `site-pin pin-${item.kind}`;
    pin.dataset.feature = item.id;
    pin.dataset.status = item.state || item.status || '';
    const details = [];
    if (item.kind === 'point') {
        const content = (item.objects || []).map(o => `${o.name}（${o.method}）`).join('、');
        const timeText = item.plannedTime ? `${item.plannedLabel || '计划检查'} ${item.plannedTime}` : null;
        const resultText = item.status === 'danger' ? '存在严重告警' : item.status === 'warn' ? '存在警告' : item.reached ? '已到点' : '待巡检';
        details.push(item.name, content || '常规巡检', timeText, resultText);
    } else if (item.kind === 'work') {
        details.push(item.name, item.workLevel || item.workType, item.status, item.method, item.robot);
    } else if (item.kind === 'alert') {
        pin.dataset.level = item.level;
        const evType = item.eventType === 'warning' ? '预警' : '告警';
        const lvl = item.level === 'danger' ? '严重' : item.level === 'warn' ? '警告' : '提示';
        details.push(`${evType} · ${lvl}`, item.defect, item.loc || item.device, item.state);
    } else {
        details.push(layerNames[item.kind], item.id, item.name, item.label);
    }
    pin.title = details.filter(Boolean).join(' · ');
    pin.setAttribute('aria-label', pin.title);
    pin.innerHTML = item.kind === 'robot'
        ? '<img src="safety-dashboard/assets/patrol-car.svg" width="52" height="48" alt="" draggable="false">'
        : `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[item.kind]}</svg>`;
    const caption = item.kind === 'robot' ? item.id : item.kind === 'work' ? item.name :
        item.kind === 'alert' && item.level === 'danger' ? '严重' : '';
    if (labels && caption) {
        const name = document.createElement('span');
        name.textContent = caption;
        pin.append(name);
    }
    return pin;
}

function addShape(group, type, className, points, id) {
    const shape = document.createElementNS('http://www.w3.org/2000/svg', type);
    shape.setAttribute('points', points.map(p => `${p.x},${p.y}`).join(' '));
    shape.setAttribute('class', className);
    if (id) shape.dataset.feature = id;
    group.append(shape);
    return shape;
}

const intersects = ({ x, y, w, h }, b) =>
    Math.abs(x - b.x) < (w + b.w) / 2 + 3 && Math.abs(y - b.y) < (h + b.h) / 2 + 3;
const overlaps = (rect, boxes) => boxes.some(box => intersects(rect, box));

// Test a label against the x/y extents and the normal of each route segment.
function coversRoute({ x, y, w, h }, segments) {
    const rx = w / 2 + 4, ry = h / 2 + 4;
    return segments.some(([a, b]) => {
        const dx = b.x - a.x, dy = b.y - a.y;
        return Math.abs(x - (a.x + b.x) / 2) <= rx + Math.abs(dx) / 2 &&
            Math.abs(y - (a.y + b.y) / 2) <= ry + Math.abs(dy) / 2 &&
            Math.abs((x - a.x) * dy - (y - a.y) * dx) <= rx * Math.abs(dy) + ry * Math.abs(dx);
    });
}

// Try both sides at the current height, then the corners. Reserve space for
// the robot badge and the orbit/zoom controls when the view rotates.
export function routePopupPosition(points, anchor, width, height, w, h) {
    const segments = points.slice(1).map((point, i) => [points[i], point]);
    const candidates = [];
    for (const left of [width - w - 56, 12]) {
        const low = height - h - (left < 250 ? 96 : 8);
        for (const top of [clamp(anchor.y - h / 2, 8, low), 8, low]) candidates.push({ left, top });
    }
    // Above the zoom controls only the compass occupies the right edge.
    // Use this extra space if both normal positions would hide the patrol.
    if (h + 8 <= height - 180) candidates.push({ left: width - w - 48, top: 8 });
    let best, score = Infinity;
    for (const { left, top } of candidates) {
        const box = { x: left + w / 2, y: top + h / 2, w, h };
        const hits = segments.filter(segment => coversRoute(box, [segment])).length;
        const cost = hits + (intersects(box, { ...anchor, w: 160, h: 110 }) ? segments.length + 1 : 0);
        if (cost < score) { score = cost; best = { left, top }; }
        if (!score) return best;
    }
    return best;
}

// Only the badge moves. Leave a dot on the exact projected position when a
// robot, ticket, alarm or shared location needs a leader to keep it readable.
function placePins(pins, project, width, height, used, segments, overlays, focusId) {
    const leaders = byId('map-leaders');
    leaders.replaceChildren();
    const controls = used.slice();
    const anchors = pins.map(({ item, pin }) => {
        const anchor = project(item.coords);
        pin.hidden = !anchor || anchor.x < 0 || anchor.x > width || anchor.y < 0 || anchor.y > height;
        return pin.hidden ? null : { ...anchor, w: 8, h: 8 };
    });
    for (const [index, { pin, item, w, h }] of pins.entries()) {
        const anchor = anchors[index];
        if (!anchor) continue;
        const avoidOverlays = item.kind === 'robot' || item.id === focusId;
        const lifted = item.kind === 'work' || item.kind === 'robot';
        const rise = h / 2 + 16;
        const side = w / 2 + 16;
        // An alarm and a ticket may share a patrol point. Their leaders may
        // start there, but should steer clear of unrelated badges and dots.
        const otherAnchors = anchors.filter(other => other && (other.x !== anchor.x || other.y !== anchor.y));
        const obstacles = used.filter(box => !intersects(anchor, box));
        let best, score = Infinity;
        function consider(dx, dy) {
            const x = clamp(anchor.x + dx, w / 2 + 3, width - w / 2 - 3);
            const y = clamp(anchor.y + dy, h / 2 + 3, height - h / 2 - 3);
            const rect = { x, y, w, h };
            const distance = Math.hypot(x - anchor.x, y - anchor.y);
            if (distance >= score || overlaps(rect, used) || (avoidOverlays && overlaps(rect, overlays))) return;
            const displaced = distance > 0;
            if ((lifted || displaced) && intersects(rect, anchor)) return;
            const leader = [[anchor, rect]];
            const cost = distance + (overlaps(rect, otherAnchors) && (displaced || item.kind !== 'point') ? 110 : 0) +
                ((displaced || item.kind !== 'point') && coversRoute(rect, segments) ? 96 : 0) +
                (displaced && obstacles.some(box => coversRoute(box, leader)) ? 145 : 0);
            if (cost < score) { score = cost; best = rect; }
        }
        if (!lifted) consider(0, 0);
        if (score > 0) {
            const rows = [0, -rise, rise, -44, 44, -58, 58, -76, 76, -98, 98];
            for (const dx of [0, side / 2, -side / 2, side, -side, 1.5 * side, -1.5 * side, 2 * side, -2 * side]) {
                for (const dy of rows) {
                    if (dx || dy) consider(dx, dy);
                }
                if (score <= rise) break;
            }
        }
        // A stop behind a floating panel can be far from its edge. Start
        // at the panel boundary before falling back to a viewport search.
        if (!best) {
            for (const box of avoidOverlays ? controls.concat(overlays) : controls) {
                if (!intersects(anchor, box)) continue;
                const edgeX = (box.w + w) / 2 + 5, edgeY = (box.h + h) / 2 + 5;
                for (const sign of [-1, 1]) {
                    for (const n of [0, 1, -1, 2, -2, 3, -3]) {
                        consider(box.x + sign * edgeX - anchor.x, n * (h + 4));
                        consider(n * (w + 4), box.y + sign * edgeY - anchor.y);
                    }
                }
            }
        }
        // A tight cluster at low tilt can exhaust the nearby positions.
        if (!best && w && h) {
            for (let y = h / 2 + 3; y <= height - h / 2; y += h / 2) {
                for (let x = w / 2 + 3; x <= width - w / 2; x += w / 2) consider(x - anchor.x, y - anchor.y);
            }
        }
        if (!best) best = { x: anchor.x, y: anchor.y, w, h };
        const { x, y } = best;
        used.push(best);
        pin.style.left = x + 'px';
        pin.style.top = y + 'px';
        if (x !== anchor.x || y !== anchor.y) {
            segments.push([anchor, best]);
            const line = addShape(leaders, 'polyline', 'leader lead-' + item.kind, [anchor, best], item.id);
            const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            dot.setAttribute('class', 'site-anchor anchor-' + item.kind);
            dot.setAttribute('cx', anchor.x);
            dot.setAttribute('cy', anchor.y);
            dot.setAttribute('r', item.kind === 'robot' ? 4.5 : 3);
            dot.dataset.feature = item.id;
            if (item.kind === 'alert') line.dataset.level = dot.dataset.level = item.level;
            if (item.kind === 'work' || item.kind === 'robot') line.dataset.status = dot.dataset.status = pin.dataset.status;
            if (item.kind === 'robot') leaders.append(dot);
            else leaders.prepend(dot);
            used.push(anchor);
        }
    }
}

// Prioritize large roofs in the overview. Reveal smaller names at closer zoom,
// without moving a caption onto a distant building or across a patrol line.
function placeBuildingLabels(labels, project, scale, orbit, show, used, segments, width, height) {
    const sideX = Math.abs(Math.cos(YAW + orbit.yaw)) * Math.cos(orbit.elevation);
    const sideZ = Math.abs(Math.sin(YAW + orbit.yaw)) * Math.cos(orbit.elevation);
    for (const { el, anchor, area, spanX, spanZ, w, h } of labels) {
        el.hidden = true;
        if (!show) continue;
        // Project the roof and visible walls of each block. A short name
        // needs less room than a long equipment label at the same zoom.
        const footprint = spanX ? area * Math.sin(orbit.elevation) +
            (spanX * sideX + spanZ * sideZ) * anchor[2] : area;
        // Soften the cutoff when fitting a rotated site into the shorter side
        // of the map. Collision checks still use the full, unscaled caption.
        if (footprint * scale < Math.min(1250, w * h * 0.8)) continue;
        const point = project(anchor);
        if (!point) continue;
        for (const [dx, dy] of labelOffsets) {
            const x = point.x + dx, y = point.y + dy;
            if (x < w / 2 || x > width - w / 2 || y < h / 2 || y > height - h / 2) continue;
            const rect = { x, y, w, h };
            if (overlaps(rect, used) || coversRoute(rect, segments)) continue;
            used.push(rect);
            el.style.left = x + 'px';
            el.style.top = y + 'px';
            el.hidden = false;
            break;
        }
    }
}

function renderBoard(items, layers) {
    const board = byId('task-board');
    if (!board) return;
    board.replaceChildren();
    for (const kind of ['route', 'work']) {
        const patrol = kind === 'route';
        if (patrol ? !layers.route : !layers.work && !layers.zones) continue;
        const tasks = items.filter(i => i.kind === kind);
        const row = document.createElement('div');
        row.className = `task-row row-${kind}`;
        const title = document.createElement('strong');
        title.textContent = patrol ? '巡检路线' : '作业看护';
        row.append(title);
        if (!tasks.length) row.append('暂无符合条件的任务');
        for (const task of tasks) {
            const button = document.createElement('button');
            button.dataset.feature = task.id;
            button.dataset.status = task.state;
            button.title = [task.id, task.name, task.status, task.robot || task.bot].join(' · ');
            const name = document.createElement('span');
            name.textContent = patrol ? `${task.bot} · ${task.name}` : task.name;
            const status = document.createElement('b');
            status.textContent = patrol ? task.prog : task.status;
            button.append(name, status);
            row.append(button);
        }
        board.append(row);
    }
}

export function createSiteMap({ onSelect, onMove, onEmpty, onOrbit, robotRoute }) {
    const root = byId('map');
    const canvas = byId('site-scene');
    const surroundings = byId('site-surroundings');
    const context = surroundings.getContext('2d');
    const district = new Image();
    let texture;
    district.onload = () => {
        texture = context.createPattern(district, 'repeat');
        invalidate();
    };
    district.src = 'safety-dashboard/assets/site-surroundings.jpg';
    const aerial = byId('site-image');
    aerial.style.clipPath = 'polygon(' + SITE_POLYGON.map(([u, v]) => (u * 100) + '% ' + (v * 100) + '%').join(',') + ')';
    const plane = byId('btn-plane');
    const notice = byId('map-notice');
    const pinLayer = byId('site-pins');
    const labelLayer = byId('building-labels');
    const paths = byId('patrol-paths');
    const regions = byId('map-regions');
    const leftPanel = byId('operations');
    const rightPanel = byId('resources');
    const controls = document.querySelectorAll('.cmd-header, .cmd-col, .map-tools, .map-caption, .map-key, .alert-bubble');
    const details = [byId('map-popup-body'), byId('map-popup-timeline')];
    const controller = new AbortController();
    const { signal } = controller;
    let park, animationFrame, drag, layers, selected, waypoint;
    let width = root.clientWidth, height = root.clientHeight;
    let frame = measureFrame();
    let zoom = 1, center = siteCoord(0.5, 0.5);
    let fit = 1;
    let flat = false;
    let dirty = true;
    let pins = [], features = [];
    let orbit = { yaw: 0, elevation: ELEVATION };
    const labelSpecs = [
        ...BUILDINGS.filter(b => b[7]).map(([u0, v0, u1, v1, height, , , name]) => ({
            anchor: siteCoord((u0 + u1) / 2, (v0 + v1) / 2, height), name,
            spanX: (u1 - u0) * 1000, spanZ: (v1 - v0) * DEPTH,
            area: (u1 - u0) * 1000 * (v1 - v0) * DEPTH
        })),
        ...LANDMARKS.map(([u, v, height, name]) => ({ anchor: siteCoord(u, v, height), area: 650, name }))
    ].sort((a, b) => b.area - a.area);
    const buildingLabels = labelSpecs.map(spec => {
        const el = document.createElement('span');
        el.className = 'building-label';
        el.textContent = spec.name;
        if (labelLayer) labelLayer.append(el);
        return { ...spec, el };
    });
    for (const label of buildingLabels) {
        label.w = label.el.offsetWidth;
        label.h = label.el.offsetHeight;
    }

    const outline = SITE_POLYGON.map(([u, v]) => siteCoord(u, v));
    // The scene spans the entire page. Cards need a clear rectangle, while
    // the site also extends into the open space below the device comparison.
    function measureFrame() {
        const left = leftPanel.hidden ? 18 : leftPanel.offsetLeft + leftPanel.offsetWidth + 12;
        const right = rightPanel.hidden ? width - 86 : rightPanel.offsetLeft - 12;
        const cx = (left + right) / 2 + (width - 86 - right) / 4;
        return { left, right, cx, cy: height / 2 + 12 };
    }
    function fitSite() {
        const corners = outline.map(coords => projectSite(coords, flat, orbit));
        const halfW = Math.max(...corners.map(p => Math.abs(p.x)));
        const halfH = Math.max(...corners.map(p => Math.abs(p.y)));
        fit = Math.min((Math.min(frame.cx, width - frame.cx) - 32) / halfW,
            (height - (flat ? 200 : 132)) / (2 * halfH));
    }
    function scale() {
        return zoom * fit;
    }
    function project(coords) {
        const point = projectSite(coords, flat, orbit);
        if (!point) return null;
        const origin = projectSite(center, flat, orbit);
        const k = scale();
        return { x: frame.cx + (point.x - origin.x) * k, y: frame.cy + (point.y - origin.y) * k };
    }
    // Illustrative terrain outside the surveyed outline. Each texture pixel
    // spans two plan pixels. Project its axes using the same view as the site.
    function paintSurroundings(cx, cy) {
        if (!texture) return;
        if (surroundings.width !== width) surroundings.width = width;
        if (surroundings.height !== height) surroundings.height = height;
        const east = project(siteCoord(1, 0.5));
        const south = project(siteCoord(0.5, 1));
        const unit = 2 * PLAN_UNIT;
        const transform = new DOMMatrix([
            (east.x - cx) * unit / 500, (east.y - cy) * unit / 500,
            (south.x - cx) * unit / (DEPTH / 2), (south.y - cy) * unit / (DEPTH / 2), cx, cy
        ]);
        texture.setTransform(transform.translate(-district.width / 2, -district.height / 2));
        context.fillStyle = texture;
        context.fillRect(0, 0, width, height);
    }
    function compassAngle() {
        if (flat) return orbit.yaw;
        const angleOf = (yaw, elevation) => Math.atan2(Math.sin(yaw), Math.cos(yaw) * Math.sin(elevation));
        return angleOf(YAW + orbit.yaw, orbit.elevation);
    }
    function paintCompass() {
        const compass = document.querySelector('.map-compass');
        if (compass) compass.style.transform = `rotate(${compassAngle()}rad)`;
    }
    function paint() {
        animationFrame = 0;
        if (document.hidden || !width || !height || !layers) return;
        if (dirty) {
            fitSite();
            const { x: cx, y: cy } = project(siteCoord(0.5, 0.5));
            paintSurroundings(cx, cy);
            if (flat) {
                aerial.style.width = `${1000 * scale()}px`;
                aerial.style.left = `${cx}px`;
                aerial.style.top = `${cy}px`;
                aerial.style.transform = `translate(-50%, -50%) rotate(${orbit.yaw}rad)`;
            } else if (park) {
                park.render({ width, height, cx, cy, scale: scale(), yaw: YAW + orbit.yaw, elevation: orbit.elevation });
            }
            paintCompass();
            dirty = false;
        }
        paths.replaceChildren();
        regions.replaceChildren();
        const activeRoute = features.find(item => item.kind === 'route' && item.id === selected);
        const segments = [];
        for (const item of features) {
            if (item.kind === 'work' && layers.zones) {
                const polygon = item.guardZone.map(project);
                if (polygon.length < 3 || polygon.includes(null)) continue;
                addShape(regions, 'polygon', `guard-zone ${item.state}`, polygon, item.id);
                addShape(regions, 'polygon', 'zone-hatch', polygon);
            }
            if (item.kind === 'route') {
                const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                if (activeRoute && item !== activeRoute) {
                    group.setAttribute('class', 'route-muted');
                    paths.prepend(group);
                } else paths.append(group);
                for (const [part, coords] of [['past', item.path], ['next', item.futurePath]]) {
                    if (part === 'past' && layers.routePast === false) continue;
                    if (part === 'next' && layers.routeNext === false) continue;
                    const line = coords?.map(project);
                    if (!line || line.length < 2 || line.includes(null)) continue;
                    for (let i = 1; i < line.length; i++) segments.push([line[i - 1], line[i]]);
                    const track = item.driveType === '挂轨';
                    if (track) addShape(group, 'polyline', 'route-rail', line, item.id);
                    addShape(group, 'polyline', 'route-bed', line, item.id);
                    addShape(group, 'polyline', `route-line ${part}`, line, item.id);
                }
            }
        }
        const used = Array.from(controls, el => ({
            x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2,
            w: el.offsetWidth, h: el.offsetHeight
        })).filter(box => box.w && box.h);
        const target = activeRoute && waypoint && project(waypoint);
        if (target) {
            const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            ring.setAttribute('class', 'route-waypoint');
            ring.setAttribute('cx', target.x);
            ring.setAttribute('cy', target.y);
            ring.setAttribute('r', 10);
            paths.append(ring);
            used.push({ ...target, w: 22, h: 22 });
        }
        onMove();
        // Keep vehicles and the selected badge clear of both detail overlays.
        // The timeline is translated, so measure its on-screen position.
        const mapRect = selected && root.getBoundingClientRect();
        const overlays = selected ? details.filter(el => el.offsetWidth).map(el => {
            const rect = el.getBoundingClientRect();
            return {
                x: (rect.left + rect.width / 2 - mapRect.left) * width / mapRect.width,
                y: (rect.top + rect.height / 2 - mapRect.top) * height / mapRect.height,
                w: el.offsetWidth, h: el.offsetHeight
            };
        }) : [];
        placePins(pins, project, width, height, used, segments, overlays, activeRoute?.bot || selected);
        placeBuildingLabels(buildingLabels, project, scale(), orbit, !flat && layers.labels, used, segments, width, height);
    }
    function invalidate(viewChanged = true) {
        if (viewChanged) dirty = true;
        if (!animationFrame && !signal.aborted && !document.hidden) animationFrame = requestAnimationFrame(paint);
    }
    function setView(value, location) {
        zoom = clamp(value, 0.7, 4);
        center = location;
        byId('zoom-in').disabled = zoom >= 4;
        byId('zoom-out').disabled = zoom <= 0.7;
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
    // Leave space on the right for the task card and below for the timeline.
    // Use the projected route bounds, including the elevated rail, on both maps.
    function focusRoute(route) {
        const points = [...route.path, ...route.futurePath.slice(1)].map(coords => projectSite(coords, flat, orbit));
        if (!points.length || points.includes(null)) return;
        const origin = projectSite(route.coords, flat, orbit);
        const xs = points.map(p => p.x), ys = points.map(p => p.y);
        const left = Math.min(...xs), right = Math.max(...xs);
        const top = Math.min(...ys), bottom = Math.max(...ys);
        const space = { left: frame.left + 70, right: width - frame.right + 440, top: 200, bottom: 350 };
        const level = clamp(Math.min(
            (width - space.left - space.right) / (right - left),
            (height - space.top - space.bottom) / (bottom - top)
        ) / fit, 0.7, 2);
        const targetX = (width + space.left - space.right) / 2;
        const targetY = (height + space.top - space.bottom) / 2;
        const dx = (left + right) / 2 - origin.x + (frame.cx - targetX) / (fit * level);
        const dy = (top + bottom) / 2 - origin.y + (frame.cy - targetY) / (fit * level);
        setView(level, offsetSite(route.coords, dx, dy, flat, orbit));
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
    function switchPlane(isFlat, message = '') {
        flat = isFlat;
        root.classList.toggle('is-flat', flat);
        notice.textContent = message;
        canvas.hidden = flat;
        aerial.hidden = !flat;
        if (flat && !aerial.src) aerial.src = 'safety-dashboard/assets/site-map-2d.jpg';
        plane.textContent = flat ? '3D' : '2D';
        plane.title = flat ? '切换三维场站' : '切换俯视平面图';
        plane.setAttribute('aria-label', plane.title);
        byId('btn-orbit-up').disabled = flat;
        byId('btn-orbit-down').disabled = flat;
        invalidate();
        if (park) onOrbit?.();
    }
    async function initScene() {
        plane.disabled = true;
        try {
            const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
            if (!gl) throw new Error('WebGL2');
            const { createPark } = await import('./site-scene.js');
            if (signal.aborted) return;
            park = createPark(canvas, gl);
            plane.disabled = false;
            invalidate();
        } catch {
            switchPlane(true, '三维场景不可用，已切换至平面图');
        }
    }
    canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        plane.disabled = true;
        switchPlane(true, '三维渲染中断，已切换至平面图');
    }, { signal });
    canvas.addEventListener('webglcontextrestored', () => {
        plane.disabled = !park;
        notice.textContent = '三维场景已恢复，可切换至 3D';
    }, { signal });
    aerial.onerror = () => { notice.textContent = '平面图加载失败，请检查本地底图文件'; };
    plane.addEventListener('click', () => switchPlane(!flat), { signal });
    byId('zoom-in').addEventListener('click', () => changeZoom(1.3), { signal });
    byId('zoom-out').addEventListener('click', () => changeZoom(1 / 1.3), { signal });
    root.addEventListener('wheel', event => {
        event.preventDefault();
        const bounds = root.getBoundingClientRect();
        const kx = bounds.width ? width / bounds.width : 1;
        const ky = bounds.height ? height / bounds.height : 1;
        changeZoom(event.deltaY > 0 ? 0.9 : 1.1, (event.clientX - bounds.left) * kx - frame.cx, (event.clientY - bounds.top) * ky - frame.cy);
    }, { signal, passive: false });
    root.addEventListener('contextmenu', event => event.preventDefault(), { signal });
    root.addEventListener('pointerdown', event => {
        if ((event.button !== 0 && event.button !== 2) || !event.isPrimary) return;
        if (event.button === 2 || event.shiftKey) {
            drag = { orbit: true, left: event.clientX, top: event.clientY, yaw: orbit.yaw, elevation: orbit.elevation };
        } else {
            drag = { left: event.clientX, top: event.clientY, center };
        }
    }, { signal });
    root.addEventListener('pointermove', event => {
        if (!drag || !event.isPrimary || !event.buttons) return;
        const dx = event.clientX - drag.left;
        const dy = event.clientY - drag.top;
        const bounds = root.getBoundingClientRect();
        const kx = bounds.width ? width / bounds.width : 1;
        const ky = bounds.height ? height / bounds.height : 1;
        if (drag.orbit) {
            if (!drag.moved && Math.hypot(dx, dy) < 4) return;
            drag.moved = true;
            orbit.yaw = drag.yaw + dx * kx * 0.006;
            if (!flat) orbit.elevation = clamp(drag.elevation - dy * ky * 0.003, MIN_TILT, MAX_TILT);
            invalidate();
            onOrbit?.();
            return;
        }
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        root.setPointerCapture(event.pointerId);
        setView(zoom, offsetSite(drag.center, -dx * kx / scale(), -dy * ky / scale(), flat, orbit));
    }, { signal });
    root.addEventListener('pointercancel', () => { drag = null; }, { signal });
    let pendingRobotClick;
    function select(event) {
        const target = event.target.closest('[data-feature]');
        clearTimeout(pendingRobotClick);
        const id = target?.dataset.feature;
        const route = id && robotRoute?.(id);
        if (route && event.detail === 1) pendingRobotClick = setTimeout(() => onSelect(id), 280);
        else if (route && event.detail === 2) onSelect(route);
        else if (target) onSelect(id);
        else if (root.contains(event.target)) onEmpty();
    }
    root.addEventListener('click', event => {
        if (!drag?.moved || !event.detail) select(event);
        drag = null;
    }, { signal });
    const board = byId('task-board');
    if (board) board.addEventListener('click', select, { signal });
    const observer = new ResizeObserver(() => {
        width = root.clientWidth;
        height = root.clientHeight;
        frame = measureFrame();
        const route = features.find(item => item.kind === 'route' && item.id === selected);
        if (route && byId('map-popup-body').offsetWidth) {
            fitSite();
            focusRoute(route);
        } else invalidate();
    });
    observer.observe(root);
    observer.observe(leftPanel);
    observer.observe(rightPanel);
    document.addEventListener('visibilitychange', () => invalidate(), { signal });
    window.addEventListener('pagehide', event => {
        if (event.persisted) return;
        controller.abort();
        observer.disconnect();
        cancelAnimationFrame(animationFrame);
        park?.dispose();
    }, { signal });
    initScene();
    return {
        project, focus, focusRoute, getFrame: () => frame,
        captureView: () => ({ zoom, center: [...center], orbit: { ...orbit } }),
        restoreView(view) { orbit = { ...view.orbit }; setView(view.zoom, view.center); onOrbit?.(); },
        reset: () => { resetOrbit(); setView(1, siteCoord(0.5, 0.5)); onOrbit?.(); },
        rotateBy, tiltBy, getOrbit,
        update(items, ui, focusId, focusWaypoint) {
            layers = getLayers(ui);
            features = visibleFeatures(items, ui);
            selected = focusId;
            waypoint = focusWaypoint;
            renderBoard(features, layers);
            pins = features.filter(item => item.kind !== 'route' && (item.kind !== 'work' || layers.work))
                .map(item => ({ item, pin: makePin(item, layers.labels) }));
            pinLayer.replaceChildren(...pins.map(({ pin }) => pin));
            // Keep keyboard traversal in source order. Small route points keep their
            // locations, then place wide badges before the more flexible icons.
            pins.sort((a, b) => pinOrder[a.item.kind] - pinOrder[b.item.kind]);
            const routeSelected = features.some(item => item.kind === 'route' && item.id === selected);
            for (const entry of pins) {
                const otherRoute = routeSelected && entry.item.kind === 'point' && entry.item.taskId !== selected;
                entry.pin.classList.toggle('off-route', otherRoute);
                entry.w = entry.pin.offsetWidth;
                entry.h = entry.pin.offsetHeight;
                entry.pin.classList.toggle('selected', entry.item.id === selected);
            }
            invalidate(false);
        }
    };
}
