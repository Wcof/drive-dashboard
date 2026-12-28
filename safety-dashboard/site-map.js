import {
    BUILDINGS, LANDMARKS, getLayers, offsetSite, projectSite, siteCoord,
    visibleFeatures, YAW, ELEVATION, DEPTH, SITE_POLYGON
} from './site-model.js';

const MIN_TILT = 20 * Math.PI / 180;
const MAX_TILT = 78 * Math.PI / 180;

const iconPaths = {
    robot: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M12 3v3M8 11v2m8-2v2M1 10v4m22-4v4M7 18v2m10-2v2"/>',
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
    const details = [layerNames[item.kind], item.id, item.name, item.label];
    if (item.kind === 'work') details.push(item.status, item.method, item.robot, item.route);
    if (item.kind === 'alert') {
        pin.dataset.level = item.level;
        details.push(item.level === 'danger' ? '严重' : item.level === 'warn' ? '警告' : '', item.defect, item.state);
    }
    pin.title = details.filter(Boolean).join(' · ');
    pin.setAttribute('aria-label', pin.title);
    pin.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[item.kind]}</svg>`;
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
function placePins(pins, project, width, height, used, segments, popup, focusId) {
    const leaders = byId('map-leaders');
    leaders.replaceChildren();
    const anchors = pins.map(({ item, pin }) => {
        const anchor = project(item.coords);
        pin.hidden = !anchor || anchor.x < 0 || anchor.x > width || anchor.y < 0 || anchor.y > height;
        return pin.hidden ? null : { ...anchor, w: 8, h: 8 };
    });
    for (const [index, { pin, item, w, h }] of pins.entries()) {
        const anchor = anchors[index];
        if (!anchor) continue;
        const avoidPopup = popup && item.id === focusId;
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
            if (distance >= score || overlaps(rect, used) || (avoidPopup && intersects(rect, popup))) return;
            const displaced = distance > 0;
            if ((lifted || displaced) && intersects(rect, anchor)) return;
            const leader = [[anchor, rect]];
            const cost = distance + (overlaps(rect, otherAnchors) ? 110 : 0) +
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
        if (footprint * scale < Math.min(360, w * h / 4)) continue;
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

export function createSiteMap({ onSelect, onMove, onEmpty, onOrbit }) {
    const root = byId('map');
    const canvas = byId('site-scene');
    const aerial = byId('site-image');
    aerial.style.clipPath = 'polygon(' + SITE_POLYGON.map(([u, v]) => (u * 100) + '% ' + (v * 100) + '%').join(',') + ')';
    const plane = byId('btn-plane');
    const notice = byId('map-notice');
    const pinLayer = byId('site-pins');
    const labelLayer = byId('building-labels');
    const paths = byId('patrol-paths');
    const regions = byId('map-regions');
    const controls = document.querySelectorAll('.map-tools, .orbit-panel, .map-compass');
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
    function fitSite() {
        const corners = outline.map(coords => projectSite(coords, flat, orbit));
        const halfW = Math.max(...corners.map(p => Math.abs(p.x)));
        const halfH = Math.max(...corners.map(p => Math.abs(p.y)));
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
        const compass = document.querySelector('.map-compass');
        if (compass) compass.style.transform = `rotate(${compassAngle()}rad)`;
    }
    function paint() {
        frame = 0;
        if (document.hidden || !width || !height || !layers) return;
        if (dirty) {
            fitSite();
            const { x: cx, y: cy } = project(siteCoord(0.5, 0.5));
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
        const used = Array.from(controls, el => {
            const size = el.classList.contains('map-compass') ? Math.hypot(el.offsetWidth, el.offsetHeight) : 0;
            return {
                x: el.offsetLeft - root.offsetLeft + el.offsetWidth / 2,
                y: el.offsetTop - root.offsetTop + el.offsetHeight / 2,
                w: size || el.offsetWidth, h: size || el.offsetHeight
            };
        });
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
        // Popups live outside the scaled map. Reserve their actual bounds only
        // for the selected badge, so unrelated pins stay near their anchors.
        const card = selected && byId('map-popup-body');
        let popup;
        if (card && card.offsetWidth) {
            const rect = card.getBoundingClientRect();
            const mapRect = root.getBoundingClientRect();
            popup = {
                x: (rect.left + rect.width / 2 - mapRect.left) * width / mapRect.width,
                y: (rect.top + rect.height / 2 - mapRect.top) * height / mapRect.height,
                w: card.offsetWidth, h: card.offsetHeight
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
        changeZoom(event.deltaY > 0 ? 0.9 : 1.1, (event.clientX - bounds.left) * kx - width / 2, (event.clientY - bounds.top) * ky - height / 2);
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
    function select(event) {
        const target = event.target.closest('[data-feature]');
        if (target) onSelect(target.dataset.feature);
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
        invalidate();
    });
    observer.observe(root);
    document.addEventListener('visibilitychange', () => invalidate(), { signal });
    window.addEventListener('pagehide', event => {
        if (event.persisted) return;
        controller.abort();
        observer.disconnect();
        cancelAnimationFrame(frame);
        park?.dispose();
    }, { signal });
    initScene();
    return {
        project, focus,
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
            for (const entry of pins) {
                entry.w = entry.pin.offsetWidth;
                entry.h = entry.pin.offsetHeight;
                entry.pin.classList.toggle('selected', entry.item.id === selected);
            }
            invalidate(false);
        }
    };
}
