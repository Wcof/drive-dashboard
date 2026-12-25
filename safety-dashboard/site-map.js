import { getLayers, projectSite, visibleFeatures, YAW, ELEVATION, FLAT_DEPTH } from './site-model.js';

const MIN_TILT = 20 * Math.PI / 180;
const MAX_TILT = 78 * Math.PI / 180;

const iconPaths = {
    robot: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M12 3v3M8 11v2m8-2v2M1 10v4m22-4v4M7 18v2m10-2v2"/>',
    work: '<path d="M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6"/>',
    dock: '<path d="M14 2 4 14h7l-1 8 10-13h-7z" fill="currentColor"/>',
    alert: '<path d="M12 2 1 21h22Z" fill="currentColor"/><path stroke="#35161a" d="M12 9v4m0 4v.1"/>',
    ap: '<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a5 5 0 0 1 6 0M12 20v.1"/>',
    point: '<circle cx="12" cy="12" r="7" fill="currentColor" stroke="white" stroke-width="3"/>'
};
const layerNames = { robot: '机器人', dock: '充电房', point: '巡检点', ap: 'AP 设备', work: '作业看护', alert: '告警' };
const byId = id => document.getElementById(id);
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function makePin(item, labels) {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = `site-pin pin-${item.kind}`;
    pin.dataset.feature = item.id;
    pin.dataset.status = item.state || item.status;
    pin.title = [layerNames[item.kind], item.id, item.name, item.label, item.kind === 'work' && item.status]
        .filter(Boolean).join(' · ');
    pin.setAttribute('aria-label', pin.title);
    pin.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[item.kind]}</svg>`;
    if (labels && ['robot', 'work'].includes(item.kind)) {
        const name = document.createElement('span');
        name.textContent = item.kind === 'work' ? item.name : item.id;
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
}

// Shared locations (dock + robot or alert + point) keep their ground anchor.
// Move only the clickable labels, and draw a leader back to the anchor.
function placePins(pins, project, width, height) {
    const leaders = byId('map-leaders');
    leaders.replaceChildren();
    const used = [];
    for (const { pin, item, w, h } of pins) {
        const anchor = project(item.coords);
        pin.hidden = !anchor || anchor.x < 0 || anchor.x > width || anchor.y < 0 || anchor.y > height;
        if (pin.hidden) continue;
        const above = item.kind === 'work' ? 64 : item.kind === 'robot' ? 30 : 0;
        let x, y;
        const offsets = [[0, 0], [0, -30], [0, 30], [32, 0], [-32, 0], [40, -34], [-40, -34], [0, -60], [0, 60], [72, 0], [-72, 0]];
        for (const [dx, dy] of offsets) {
            x = clamp(anchor.x + dx, w / 2 + 3, width - w / 2 - 3);
            y = clamp(anchor.y - above + dy, h / 2 + 3, height - h / 2 - 3);
            if (!used.some(b => Math.abs(x - b.x) < (w + b.w) / 2 + 3 && Math.abs(y - b.y) < (h + b.h) / 2 + 3)) break;
        }
        used.push({ x, y, w, h });
        pin.style.left = `${x}px`;
        pin.style.top = `${y}px`;
        if (Math.hypot(anchor.x - x, anchor.y - y) > 10) {
            addShape(leaders, 'polyline', `leader lead-${item.kind}`, [anchor, { x, y }]);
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
    const plane = byId('btn-plane');
    const notice = byId('map-notice');
    const pinLayer = byId('site-pins');
    const paths = byId('patrol-paths');
    const regions = byId('map-regions');
    const controller = new AbortController();
    const { signal } = controller;
    let park, frame, drag, layers, selected;
    let width = root.clientWidth, height = root.clientHeight;
    let zoom = 1, panX = 0, panY = 0;
    let flat = false;
    let dirty = true;
    let pins = [], features = [];
    let orbit = { yaw: 0, elevation: ELEVATION };

    function scale() {
        // Fit the rotated footprint: the same factors reproduce the original
        // z 0 view exactly, and keep the whole site in frame while orbiting.
        const y = flat ? orbit.yaw : YAW + orbit.yaw;
        const c = Math.abs(Math.cos(y)), s = Math.abs(Math.sin(y));
        const depth = flat ? FLAT_DEPTH : 800;
        const e = flat ? 1 : Math.sin(orbit.elevation);
        const refY = flat ? 0 : YAW;
        const refE = flat ? 1 : Math.sin(ELEVATION);
        const refC = Math.abs(Math.cos(refY)), refS = Math.abs(Math.sin(refY));
        const w = 1000 * c + depth * s;
        const h = (1000 * s + depth * c) * e;
        const refW = 1000 * refC + depth * refS;
        const refH = (1000 * refS + depth * refC) * refE;
        const fitW = (flat ? 1010 : 1140) * w / refW;
        const fitH = (flat ? 590 : 705) * h / refH;
        return zoom * Math.min(width / fitW, height / fitH);
    }
    function project(coords) {
        const point = projectSite(coords, flat, orbit);
        if (!point) return null;
        return { x: width / 2 + panX + point.x * scale(), y: height / 2 + panY + point.y * scale() };
    }
    function compassAngle() {
        if (flat) return orbit.yaw;
        const angleOf = (yaw, elevation) => Math.atan2(Math.sin(yaw), Math.cos(yaw) * Math.sin(elevation));
        return angleOf(YAW + orbit.yaw, orbit.elevation) - angleOf(YAW, ELEVATION);
    }
    function paintCompass() {
        const compass = document.querySelector('.map-compass');
        if (compass) compass.style.transform = `rotate(${compassAngle()}rad)`;
    }
    function paint() {
        frame = 0;
        if (document.hidden || !width || !height) return;
        if (dirty) {
            const cx = width / 2 + panX;
            const cy = height / 2 + panY;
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
        for (const item of features) {
            if (item.kind === 'work' && layers.zones) {
                const polygon = item.guardZone.map(project);
                if (polygon.length < 3 || polygon.includes(null)) continue;
                addShape(regions, 'polygon', `guard-zone ${item.state}`, polygon, item.id);
                addShape(regions, 'polygon', 'zone-hatch', polygon);
            }
            if (item.kind === 'route') {
                for (const [part, coords] of [['past', item.path], ['next', item.futurePath]]) {
                    const line = coords?.map(project);
                    if (!line || line.length < 2 || line.includes(null)) continue;
                    addShape(paths, 'polyline', 'route-bed', line, item.id);
                    addShape(paths, 'polyline', `route-line ${part}`, line, item.id);
                }
            }
        }
        placePins(pins, project, width, height);
        onMove();
    }
    function invalidate(viewChanged = true) {
        if (viewChanged) dirty = true;
        if (!frame && !signal.aborted && !document.hidden) frame = requestAnimationFrame(paint);
    }
    function setView(value, x, y) {
        zoom = clamp(value, 0.7, 4);
        panX = clamp(x, -500 * scale(), 500 * scale());
        panY = clamp(y, -350 * scale(), 350 * scale());
        byId('zoom-in').disabled = zoom >= 4;
        byId('zoom-out').disabled = zoom <= 0.7;
        invalidate();
    }
    function changeZoom(factor, x = 0, y = 0) {
        const ratio = clamp(zoom * factor, 0.7, 4) / zoom;
        setView(zoom * ratio, x + (panX - x) * ratio, y + (panY - y) * ratio);
    }
    function focus(coords, level = 1.85) {
        const point = projectSite(coords, flat, orbit);
        if (!point) return;
        const nextScale = scale() * level / zoom;
        setView(level, -point.x * nextScale, -point.y * nextScale);
    }
    function rotateBy(delta) {
        orbit.yaw = ((orbit.yaw + delta + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        invalidate();
        onOrbit?.();
    }
    function tiltBy(delta) {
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
            elevationDeg: Math.round(orbit.elevation * 180 / Math.PI)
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
        setView(1, 0, 0);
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
            drag = { left: event.clientX, top: event.clientY, panX, panY };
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
        setView(zoom, drag.panX + dx * kx, drag.panY + dy * ky);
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
        const before = scale();
        width = root.clientWidth;
        height = root.clientHeight;
        const ratio = before ? scale() / before : 1;
        setView(zoom, panX * ratio, panY * ratio);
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
        reset: () => { resetOrbit(); setView(1, 0, 0); onOrbit?.(); },
        rotateBy, tiltBy, getOrbit,
        update(items, ui, focusId) {
            layers = getLayers(ui);
            features = visibleFeatures(items, ui);
            selected = focusId;
            renderBoard(features, layers);
            pins = features.filter(item => item.kind !== 'route' && (item.kind !== 'work' || layers.work))
                .map(item => ({ item, pin: makePin(item, layers.labels) }));
            pinLayer.replaceChildren(...pins.map(({ pin }) => pin));
            for (const entry of pins) {
                entry.w = entry.pin.offsetWidth;
                entry.h = entry.pin.offsetHeight;
                entry.pin.classList.toggle('selected', entry.item.id === selected);
            }
            invalidate(false);
        }
    };
}
