import { alertSummary, compareSamples, fleetSummary, groupRobotSchedule, guardSummary, inspectionQuality, nearbySchedule, robotState } from './command-data.js';
import { createSiteMap, routePopupPosition } from './site-map.js';
import {
    EAST_RACK, NORTH_ROAD, RACK_HEIGHT, SOUTH_ROAD, getLayers, getSiteFeatures,
    PATROL_STATUS, WORK_STATUS, isOpenAlert, planCoord, projectSite, routeStops, searchSite, visibleFeatures
} from './site-model.js';

const defaultLayers = () => ({
    mode: 'all', labels: true, robots: true, points: true, docks: true, route: true,
    work: true, zones: true, workStatus: 'all', alerts: true, aps: false,
    pointAreas: { A: true, B: true, C: true, E: true }
});

// ==== 1. State Model ====
let robotFilter = 'all';
window.robotFilter = robotFilter;

const state = {
    currentRobotId: 'R-07',
    currentTaskId: 'T-01',
    viewMode: 'global',
    selectedRobotIds: ['R-07', 'R-12'],
    currentAlertId: null,
    alertView: null,
    currentDockId: null,
    currentEvidenceMode: 'normal',
    pointAlertDecision: {},
    autoplayEnabled: true,
    autoplayIndex: 0,
    lastClick: { type: null, id: null },
    taskFilter: 'all',
    currentInspectionPointId: null,
    currentMonitorPointId: null,
    currentMetricKey: null,
    lastAlertAction: null,
    alertPanelVisible: false,
    envMetricPopupKey: 'O2',
    envHistoryRange: 7,
    envFocusPointIndex: 0,
    currentControlRobotId: null,
    mapUi: defaultLayers(),
    autoRotate: false,
    panels: { operations: true, resources: true },
    trayOpen: false,
    alertCarouselPage: 0,
    alertCarouselPauseUntil: 0,
    alertCarouselPaused: false,
    alertCarouselHover: false
};
let envRealtimeTicker = null;
let alertCarouselTimer = null;

const ROBOT_MILEAGE_KM = {
    'R-07': 4820,
    'R-12': 3960
};

const ENV_METRIC_DEFS = {
    O2: { label: '氧气 O2', unit: '次' },
    CH4: { label: '可燃气体 CH4', unit: '次' },
    CO: { label: '一氧化碳 CO', unit: '次' },
    H2S: { label: '硫化氢 H2S', unit: '次' }
};
const ATTACHMENT_SUMMARY_BASE = {
    gasSensors: { total: 24, normal: 22, offline: 2 },
    gimbals: { total: 10, normal: 9, offline: 1 }
};
const ROBOT_BIZ_STATUS_LABEL = {
    executing: '执行中',
    returning: '返航中',
    charging: '充电中',
    standby: '待机',
    warning: '异常'
};
let broadcastTickerTimer = null;
let broadcastTickerIndex = 0;

let popupAnchor = null;
const getRobotBizStatus = (robot) => {
    if (!robot) return 'standby';
    if (robot.status === 'charging') return 'charging';
    if ((robot.label || '').includes('返航')) return 'returning';
    if (robot.status === 'danger' || robot.status === 'warn') return 'returning';
    if (robot.taskId) return 'executing';
    return 'executing';
};
const setAlertPanelVisible = (visible) => {
    state.alertPanelVisible = visible;
    const panel = document.getElementById('alert-center');
    if (panel) panel.style.display = visible ? 'flex' : 'none';
};
const setTimelineVisible = (visible) => {
    const tl = document.getElementById('map-popup-timeline');
    if (!tl) return;
    if (visible) renderTimeline();
    tl.style.display = visible ? 'flex' : 'none';
};
const closeMapPopup = () => {
    const el = document.getElementById('map-popup-body');
    if (el) el.style.display = 'none';
    popupAnchor = null;
    setTimelineVisible(false);
};

const getRobotSpeedKmh = (robot) => {
    const biz = getRobotBizStatus(robot);
    if (biz === 'executing') return 6 + ((robot?.battery || 0) % 4);
    if (biz === 'returning') return 4 + ((robot?.battery || 0) % 3);
    return 0;
};

const toTaskShortName = (name = '') => {
    const simple = String(name).replace(/例行|巡检|任务|主干道|动力站房|安防护卫/g, '').trim();
    return (simple || name || '--').slice(0, 8);
};

const checksAtPoint = pointId => inspectionQuality(DATA.inspectionChecks, DATA.snapshot.time).due
    .filter(check => (check.pointId || check.target) === pointId);

const getDockQueueStats = (dock) => {
    const charging = dock.status === 'charging' ? 1 : 0;
    const parked = dock.status === 'safe' && dock.bot && dock.bot !== '空闲' ? 1 : 0;
    const fullNotLeave = dock.fullNotLeave ?? (dock.status === 'safe' ? 1 : 0);
    const queue = dock.queueCount ?? (dock.status === 'charging' ? 1 : 0);
    return { charging, parked, fullNotLeave, queue };
};

const openEvidenceModal = ({
    image,
    device = '巡检影像',
    meta = '',
    title = '',
    thumbs = []
} = {}) => {
    const modal = document.getElementById('evi-modal');
    const content = document.getElementById('evi-modal-content');
    if (!modal || !content) return;
    modal.style.display = 'flex';
    content.style.backgroundImage = `url('${image || ''}')`;
    document.getElementById('modal-device').innerText = device;
    document.getElementById('modal-meta').innerText = meta;
    const titleEl = document.getElementById('evi-modal-title');
    if (titleEl) titleEl.innerText = title || `${device}${meta ? ` | ${meta}` : ''}`;
    const thumbsEl = document.getElementById('evi-modal-thumbs');
    if (thumbsEl) {
        thumbsEl.innerHTML = (thumbs || []).map((t, idx) => `
          <button class="evi-thumb ${idx === 0 ? 'active' : ''}" data-img="${t.img}" data-label="${t.label || ''}">
            <span class="evi-thumb-img" style="background-image:url('${t.img}')"></span>
            <span class="evi-thumb-label">${t.label || '检测项'}</span>
          </button>
        `).join('');
        thumbsEl.querySelectorAll('.evi-thumb').forEach((btn) => {
            btn.onclick = (e) => {
                e.stopPropagation();
                thumbsEl.querySelectorAll('.evi-thumb').forEach((x) => x.classList.remove('active'));
                btn.classList.add('active');
                content.style.backgroundImage = `url('${btn.dataset.img}')`;
            };
        });
    }
};

const positionPopupAtFeature = (coords) => {
    popupAnchor = coords;
    const el = document.getElementById('map-popup-body');
    const point = map.project(coords);
    if (!point || !el) return;
    // The map and popups share screen coordinates. Keep details in the
    // unobstructed area even when the background extends behind both panels.
    const frame = map.getFrame();
    const width = frame.right - frame.left;
    const height = document.getElementById('map').clientHeight;
    const w = el.offsetWidth;
    const timeline = document.getElementById('map-popup-timeline');
    timeline.style.left = (frame.left + width / 2) + 'px';
    const bottom = height - (timeline.offsetHeight ? timeline.offsetHeight + 104 : 84);
    const topInset = 136;
    el.style.setProperty('--popup-height', (bottom - topInset) + 'px');
    if (state.lastClick.type === 'route') {
        const task = DATA.tasks[state.lastClick.id];
        const points = [...task.path, ...task.futurePath.slice(1)].map(map.project);
        if (points.every(Boolean)) {
            const local = p => ({ x: p.x - frame.left, y: p.y - topInset });
            const pos = routePopupPosition(points.map(local), local(point), width + 36, bottom - topInset, w, el.offsetHeight);
            el.style.left = (frame.left + pos.left) + 'px';
            el.style.top = (topInset + pos.top) + 'px';
            return;
        }
    }
    const right = point.x + w + 100 <= frame.right;
    const left = right ? point.x + 100 : point.x - w - 100;
    const top = Math.min(point.y - el.offsetHeight / 2, bottom - el.offsetHeight);
    el.style.left = Math.max(frame.left, Math.min(left, frame.right - w)) + 'px';
    el.style.top = Math.max(topInset, top) + 'px';
};

const batteryPercent = value => Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;

const showRobotPopup = (robotId) => {
    try {
        closeMapPopup();
        const r = DATA.robots.find(x => x.id === robotId);
        if (!r) { console.warn('[Popup] Robot not found:', robotId); return; }
        const t = DATA.tasks[r.taskId] || {};
        const activeNode = t.timeline?.nodes?.find((n) => n.status === 'active') || t.timeline?.nodes?.[0];
        const taskPoints = (DATA.taskHierarchy[r.taskId]?.inspectionPoints || []).filter(point => point.reached && point.monitorPoints.length);
        const selectedPoint = taskPoints.find(point => point.id === state.currentInspectionPointId) || taskPoints.at(-1);
        const metrics = selectedPoint?.monitorPoints?.[0]?.metrics;
        const formatKm = n => Number.isFinite(n) ? `${n.toLocaleString('en-US')} km` : '—';
        const fields = [
            ['当前任务', t.taskName || '无执行任务'], ['当前目标', activeNode?.name || '—'],
            ['连接状态', r.online === true ? '在线' : r.online === false ? '离线' : '未上报'],
            ['剩余电量', batteryPercent(r.battery) === null ? '—' : r.battery + '%'],
            ['当日里程', formatKm(r.dayKm)], ['累计里程', formatKm(ROBOT_MILEAGE_KM[r.id])]
        ];
        const html = `
        <div class="map-popup fleet-popup">
            <div class="popup-header">
                <span class="popup-title">${r.id} · ${r.robotType}</span>
                <span class="tag gold">${ROBOT_BODY_STATE[robotState(r)]}</span>
                <button class="popup-close-btn" aria-label="关闭详情" onclick="closeMapPopup()">×</button>
            </div>
            <div class="popup-body">
                ${!r.taskId && r.task ? `<p class="robot-note">${r.task}</p>` : ''}
                <div class="popup-stats">
                  ${fields.map(([name, value]) => `<div class="popup-stat"><span class="popup-stat-label">${name}</span><span class="popup-stat-value">${value}</span></div>`).join('')}
                </div>
                <div class="popup-metrics-section">
                    <div class="popup-metrics-title">${metrics ? selectedPoint.name + ' · 采集记录' : '暂无关联检测记录'}</div>
                    ${metrics ? buildAttachmentRealtimeCardsHtml(metrics) : ''}
                </div>
                <div class="popup-ptz">
                    <div class="ptz-header"><span>云台视角</span><span>演示画面 · ${DATA.snapshot.time}</span></div>
                    <div class="ptz-view" style="background-image:url('${t.bgImg || makeMockImg('Demo', '#152338', '#2f4866')}')">
                        <div class="ptz-crosshair"></div><div class="ptz-overlay-text">${r.id} · CAM-01</div>
                    </div>
                </div>
            </div>
        </div>`;

        const el = document.getElementById('map-popup-body');
        if (el) {
            el.innerHTML = html;
            el.style.display = 'block';
            el.style.transform = '';
        }
        positionPopupAtFeature(r.coords);
        console.log('[Popup] Robot popup shown for:', robotId);
    } catch (err) {
        console.error('[Popup] Error showing robot popup:', err);
    }
};
window.showRobotPopup = showRobotPopup;

const openControlModal = (robotId) => {
    state.currentControlRobotId = robotId || state.currentRobotId || '--';
    const idEl = document.getElementById('control-robot-id');
    if (idEl) idEl.innerText = state.currentControlRobotId;
    const feedback = document.getElementById('control-feedback');
    if (feedback) feedback.innerText = '就绪，等待控制指令。';
    const selectedRobot = DATA.robots.find(r => r.id === state.currentControlRobotId);
    const taskData = selectedRobot?.taskId ? DATA.tasks[selectedRobot.taskId] : null;
    const viewScreen = document.getElementById('control-view-screen');
    if (viewScreen) {
        viewScreen.style.backgroundImage = `url('${taskData?.bgImg || makeMockImg('Control', '#152338', '#2f4866')}')`;
        viewScreen.style.filter = 'grayscale(10%)';
    }
    state.currentEvidenceMode = 'normal';
    document.querySelectorAll('.control-view-tab').forEach((tab) => {
        tab.classList.toggle('active', tab.dataset.view === 'optical');
    });
    const meta = document.getElementById('control-view-meta');
    if (meta) meta.innerText = `${state.currentControlRobotId} | CAM-01 | OPTICAL`;
    const modal = document.getElementById('control-modal');
    if (modal) modal.style.display = 'flex';
};
window.openControlModal = openControlModal;
const goDispatchCenter = (robotId = '') => {
    const ctx = robotId ? `调度入口: ${robotId}` : '调度入口';
    document.getElementById('top-context').innerText = `${ctx}（首页仅跳转，不执行）`;
};
const goCockpit = () => {
    document.getElementById('top-context').innerText = '驾驶舱入口（首页仅跳转）';
};
window.goDispatchCenter = goDispatchCenter;
window.goCockpit = goCockpit;

const showInspectionPointPopup = (pointId) => {
    try {
        closeMapPopup();
        let point = null, taskId = null, taskData = null;
        for (const tk of Object.keys(DATA.taskHierarchy)) {
            const found = DATA.taskHierarchy[tk].inspectionPoints?.find(p => p.id === pointId);
            if (found) { point = found; taskId = tk; taskData = DATA.tasks[tk]; break; }
        }
        if (!point) { console.warn('[Popup] Inspection point not found:', pointId); return; }
        const coords = INSPECTION_POINT_COORDS[pointId];
        if (!coords) { console.warn('[Popup] No coords for:', pointId); return; }
        const stMap = { arrived: '已到点', running: '巡检中', pending: '待巡检', completed: '已完成', warn: '有告警', danger: '严重告警' };
        const stTag = { danger: 'danger', running: 'gold', pending: 'smog', completed: 'safe', warn: 'warn' };
        const monitor = point.monitorPoints?.[0];
        const metrics = monitor?.metrics || {};
        const timelineNodes = taskData?.timeline?.nodes || [];
        const matchIdx = timelineNodes.findIndex(n => getInspectionPointIdByCoords(n.coords) === pointId);
        let inspectTimeText = '待巡检';
        if (point.status !== 'pending' && matchIdx >= 0) {
            const endTime = timelineNodes[matchIdx]?.time || '--';
            const startTime = timelineNodes[Math.max(0, matchIdx - 1)]?.time || endTime;
            inspectTimeText = `${startTime} - ${endTime}`;
        }
        const checks = checksAtPoint(pointId);
        const gaps = checks.filter(check => check.outcome !== 'valid');
        const pointImgs = {
            optical: [
                taskData?.bgImg || makeMockImg(`${point.name} 光学总览`, '#1f3047', '#3d5e7f'),
                makeMockImg(`${point.name} 阀体`, '#1e2f42', '#44638b'),
                makeMockImg(`${point.name} 接线端子`, '#20344f', '#3f5c7f'),
                makeMockImg(`${point.name} 外观面板`, '#273e55', '#476784')
            ],
            thermal: [
                makeMockImg(`${point.name} 热成像总览`, '#3a1f1f', '#5f382a'),
                makeMockImg(`${point.name} 法兰热斑`, '#4b241f', '#743b2a'),
                makeMockImg(`${point.name} 轴承温升`, '#442121', '#63392d'),
                makeMockImg(`${point.name} 电缆温差`, '#3a1c23', '#5f2d36')
            ]
        };
        const pointAlert = DATA.alerts.find(a => isOpenAlert(a) && a.pointId === pointId);
        const hasMedia = point.reached && Boolean(monitor) && pointAlert?.category !== 'capture';
        const envOverviewHtml = Object.keys(metrics).slice(0, 6).map((k) => {
            const m = metrics[k];
            return `<div class="point-env-card">
                <span class="pev-name">${m.icon} ${m.label}</span>
                <span class="pev-val">${m.value}</span>
            </div>`;
        }).join('');
        const alertTab = pointAlert
            ? `<button class="point-photo-tab active" data-view="alert">巡检告警</button>`
            : `<button class="point-photo-tab disabled" data-view="alert" disabled>巡检告警</button>`;
        const alertImgs = {
            optical: [
                pointAlert?.bgImg || pointImgs.optical[0],
                makeMockImg(`${point.name} 告警-阀体`, '#4e1d1d', '#6d3434'),
                makeMockImg(`${point.name} 告警-接线`, '#491f2a', '#6c2f41'),
                makeMockImg(`${point.name} 告警-机壳`, '#50282a', '#723f36')
            ],
            thermal: [
                makeMockImg(`${point.name} 告警热成像1`, '#431c1c', '#6e3b2b'),
                makeMockImg(`${point.name} 告警热成像2`, '#4e2017', '#7a4329'),
                makeMockImg(`${point.name} 告警热成像3`, '#55241a', '#7b472d'),
                makeMockImg(`${point.name} 告警热成像4`, '#44211f', '#6b3e33')
            ]
        };
        const alertPanelHtml = pointAlert
            ? `<div class="point-alert-card">
                <div class="point-photo-tabs" style="margin-bottom:8px;">
                    <button class="point-photo-tab active" data-alert-mode="optical">光学视角</button>
                    <button class="point-photo-tab" data-alert-mode="thermal">热成像视角</button>
                </div>
                <div class="point-photo-frame" id="point-alert-frame">
                    <div class="point-photo-grid" id="point-alert-grid"></div>
                </div>
                <div style="margin-top:8px; color:var(--text-main);">${pointAlert.time} ${pointAlert.state}</div>
                <div style="margin-top:4px">${pointAlert.defect}</div>
                <div style="margin-top:6px;color:var(--text-sub)">设备：${pointAlert.device}</div>
                <div class="point-alert-actions">
                    <button class="point-alert-btn active" data-alert-action="detail">查看告警详情</button>
                </div>
                <div class="point-alert-decision" id="point-alert-decision">${pointAlert.owner} · ${pointAlert.next}</div>
            </div>`
            : `<div class="point-alert-card dim">当前点位暂无告警</div>`;
        const defaultMediaActive = pointAlert ? '' : ' active';
        const defaultMediaDisplay = pointAlert ? 'none' : 'block';
        const defaultAlertDisplay = pointAlert ? 'block' : 'none';

        const html = `
        <div class="map-popup stop-popup">
            <div class="popup-header">
                <span class="popup-title">${point.name}</span>
                <span class="tag ${stTag[point.status] || 'smog'}">${gaps.length ? '待补检' : stMap[point.status] || point.status}</span>
                <button class="popup-close-btn" aria-label="关闭详情" onclick="closeMapPopup()">×</button>
            </div>
            <div class="popup-body">
                <div class="stop-info">巡检点 ${point.id} · 停车点 ${point.parkingId}</div>
                <div class="stop-objects">
                  <strong>巡检对象（${point.objects.length}）</strong>
                  ${point.objects.map(obj => `<div><code>${obj.id}</code><span>${obj.name}</span><b>${obj.method}</b></div>`).join('')}
                </div>
                ${pointAlert && !hasMedia ? `<button class="point-alert-btn" data-alert-action="detail">${pointAlert.defect} · 查看告警 ›</button>` : ''}
                ${gaps.map(check => `<p class="point-gap">${check.name} · ${check.due} 到期<br>${CHECK_LABEL[check.outcome]} · ${check.latest?.reason || '无有效记录，需补检'}</p>`).join('')}
                <div class="popup-stats">
                    <div class="popup-stat"><span class="popup-stat-label">关联巡检</span><span class="popup-stat-value">${taskData.bot} · ${taskId}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">到期检查项</span><span class="popup-stat-value">${checks.length ? `有效 ${checks.length - gaps.length} / ${checks.length} 项` : '暂无到期记录'}</span></div>
                </div>
                <div class="point-photo-section" ${hasMedia ? '' : 'hidden'}>
                    <div class="popup-metrics-title">巡检信息 · 演示影像</div>
                    <div class="point-photo-tabs">
                        <button class="point-photo-tab${defaultMediaActive}" data-view="media">最新影像</button>
                        ${alertTab}
                    </div>
                    <div id="point-media-panel" style="display:${defaultMediaDisplay};">
                        <div class="point-photo-tabs" style="margin-top:8px">
                            <button class="point-photo-tab active" data-mode="optical">光学视角</button>
                            <button class="point-photo-tab" data-mode="thermal">热成像视角</button>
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
                    <div class="popup-metrics-title">${!point.reached ? '待巡检，暂无本次采集记录' : monitor ? '环境采集记录' : '暂无环境采集记录'}</div>
                    <div class="point-env-grid">${point.status === 'pending' ? '' : envOverviewHtml}</div>
                </div>
            </div>
        </div>`;

        const el = document.getElementById('map-popup-body');
        if (el) {
            el.innerHTML = html;
            el.style.display = 'block';
            el.style.transform = '';
            const modeTabs = el.querySelectorAll('.point-photo-tab[data-mode]');
            const alertModeTabs = el.querySelectorAll('.point-photo-tab[data-alert-mode]');
            const viewTabs = el.querySelectorAll('.point-photo-tab[data-view]');
            const mediaPanel = el.querySelector('#point-media-panel');
            const alertPanel = el.querySelector('#point-alert-panel');
            const mediaFrame = el.querySelector('#point-media-frame');
            const alertFrame = el.querySelector('#point-alert-frame');
            const mediaGrid = el.querySelector('#point-media-grid');
            const alertGrid = el.querySelector('#point-alert-grid');
            const modeFilter = {
                optical: 'grayscale(10%) contrast(1.05)',
                thermal: 'saturate(4) hue-rotate(120deg) contrast(1.7)'
            };
            let currentMediaMode = 'optical';
            let currentAlertMode = 'optical';
            const paintGrid = (targetEl, images, mode, labelsPrefix) => {
                if (!targetEl) return;
                targetEl.innerHTML = images.map((img, idx) => `
                  <button class="point-photo-cell" data-img="${img}" data-label="${labelsPrefix}${idx + 1}">
                    <span class="point-photo-cell-img" style="background-image:url('${img}'); filter:${modeFilter[mode] || 'none'}"></span>
                    <span class="point-photo-cell-label">${labelsPrefix}${idx + 1}</span>
                  </button>
                `).join('');
                targetEl.querySelectorAll('.point-photo-cell').forEach((cell) => {
                    cell.onclick = (ev) => {
                        ev.stopPropagation();
                        const img = cell.dataset.img;
                        openEvidenceModal({
                            image: img,
                            title: `${point.name} | ${taskData?.bot || '--'} | ${inspectTimeText}`,
                            device: point.name,
                            meta: `${cell.dataset.label} | ${point.status === 'pending' ? '待巡检' : '已采集'}`,
                            thumbs: images.map((t, tIdx) => ({ img: t, label: `${labelsPrefix}${tIdx + 1}` }))
                        });
                    };
                });
            };
            paintGrid(mediaGrid, pointImgs.optical, 'optical', '光学项');
            if (pointAlert) paintGrid(alertGrid, alertImgs.optical, 'optical', '告警项');
            viewTabs.forEach((tab) => {
                tab.onclick = (e) => {
                    e.stopPropagation();
                    if (tab.disabled) return;
                    viewTabs.forEach((t) => t.classList.remove('active'));
                    tab.classList.add('active');
                    const isMedia = tab.dataset.view === 'media';
                    if (mediaPanel) mediaPanel.style.display = isMedia ? 'block' : 'none';
                    if (alertPanel) alertPanel.style.display = isMedia ? 'none' : 'block';
                };
            });
            modeTabs.forEach((tab) => {
                tab.onclick = (e) => {
                    e.stopPropagation();
                    modeTabs.forEach((t) => t.classList.remove('active'));
                    tab.classList.add('active');
                    const mode = tab.dataset.mode;
                    currentMediaMode = mode;
                    paintGrid(mediaGrid, pointImgs[mode] || pointImgs.optical, mode, mode === 'optical' ? '光学项' : '热成像项');
                };
            });
            alertModeTabs.forEach((tab) => {
                tab.onclick = (e) => {
                    e.stopPropagation();
                    alertModeTabs.forEach((t) => t.classList.remove('active'));
                    tab.classList.add('active');
                    const mode = tab.dataset.alertMode;
                    currentAlertMode = mode;
                    paintGrid(alertGrid, alertImgs[mode] || alertImgs.optical, mode, mode === 'optical' ? '告警项' : '热成像项');
                };
            });
            if (mediaFrame) {
                mediaFrame.onclick = (e) => {
                    e.stopPropagation();
                    openEvidenceModal({
                        image: (pointImgs[currentMediaMode] || pointImgs.optical)[0],
                        title: `${point.name} | ${taskData?.bot || '--'} | ${inspectTimeText}`,
                        device: point.name,
                        meta: `${taskData?.bot || '--'} | ${inspectTimeText}`,
                        thumbs: (pointImgs[currentMediaMode] || pointImgs.optical).map((img, idx) => ({ img, label: `${currentMediaMode === 'optical' ? '光学项' : '热成像项'}${idx + 1}` }))
                    });
                };
            }
            if (alertFrame && pointAlert) {
                alertFrame.onclick = (e) => {
                    e.stopPropagation();
                    openEvidenceModal({
                        image: (alertImgs[currentAlertMode] || alertImgs.optical)[0],
                        title: `${pointAlert.device} ${taskData?.bot || ''} | ${pointAlert.time}`,
                        device: pointAlert.device,
                        meta: `${pointAlert.time} | ${pointAlert.state}`,
                        thumbs: (alertImgs[currentAlertMode] || alertImgs.optical).map((img, idx) => ({ img, label: `告警项${idx + 1}` }))
                    });
                };
            }
            const actionBtns = el.querySelectorAll('[data-alert-action]');
            actionBtns.forEach((btn) => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    if (!pointAlert) return;
                    locateFeature(pointAlert.id);
                };
            });
        }
        positionPopupAtFeature(coords);
    } catch (err) {
        console.error('[Popup] Error showing inspection point popup:', err);
    }
};
window.showInspectionPointPopup = showInspectionPointPopup;
window.closeMapPopup = closeMapPopup;

const showDockPopup = (dockId) => {
    try {
        closeMapPopup();
        const dock = DATA.docks.find(d => d.id === dockId);
        if (!dock) return;
        const dockStats = getDockQueueStats(dock);
        const statusText = dock.status === 'charging' ? '服务中' : '待命';
        const statusClass = dock.status === 'charging' ? 'highlight' : 'safe-txt';
        const currentRobot = dock.status === 'charging' ? dock.bot : '暂无';
        const charges = DATA.chargingSchedules.filter(entry => entry.dockId === dock.id);
        const html = `
        <div class="map-popup">
            <div class="popup-header">
                <span class="popup-title">${dock.name}</span>
                <span class="tag ${dock.status === 'charging' ? 'gold' : 'smog'}">${statusText}</span>
                <span class="popup-close-btn" onclick="closeMapPopup()">✕</span>
            </div>
            <div class="popup-body">
                ${charges.length ? `<div class="stop-objects"><strong>当日充电排期</strong>
                    ${charges.map(c => `<span>${c.robotId} · ${c.window}</span>`).join('')}</div>` : ''}
                <div class="popup-stats">
                    <div class="popup-stat">
                        <span class="popup-stat-label">当前状态</span>
                        <span class="popup-stat-value ${statusClass}">${statusText}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">当前充电台数</span>
                        <span class="popup-stat-value">${dockStats.charging}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">当前停放台数</span>
                        <span class="popup-stat-value">${dockStats.parked}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">当前服务机器人</span>
                        <span class="popup-stat-value">${currentRobot}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">上一次充电机器人</span>
                        <span class="popup-stat-value">${dock.lastRobot || '--'}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">当前节点电压</span>
                        <span class="popup-stat-value">${dock.voltage || '--'}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">累计充电次数</span>
                        <span class="popup-stat-value">${dock.totalCharges || 0}次</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">站点编号</span>
                        <span class="popup-stat-value">${dock.id}</span>
                    </div>
                </div>
                <div class="popup-metrics-section">
                    <div class="popup-metrics-title">站点门面</div>
                    <div class="point-photo-frame">
                        <div class="point-photo-image" style="background-image:url('${dock.facadeImg || makeMockImg(`${dock.name}门面`, '#233043', '#4b6a8f')}')"></div>
                    </div>
                </div>
            </div>
        </div>`;

        const el = document.getElementById('map-popup-body');
        if (el) {
            el.innerHTML = html;
            el.style.display = 'block';
            el.style.transform = '';
        }
        positionPopupAtFeature(dock.coords);
    } catch (err) {
        console.error('[Popup] Error showing dock popup:', err);
    }
};
window.showDockPopup = showDockPopup;

const showApPopup = (apId) => {
    try {
        closeMapPopup();
        const ap = DATA.apDevices.find((x) => x.id === apId);
        if (!ap) return;
        const statusText = ap.status === 'safe' ? '正常' : '异常';
        const statusClass = ap.status === 'safe' ? 'safe-txt' : 'danger-txt';
        const html = `
        <div class="map-popup">
            <div class="popup-header">
                <span class="popup-title">${ap.name}</span>
                <span class="tag ${ap.status === 'safe' ? 'gold' : 'warn'}">${statusText}</span>
                <span class="popup-close-btn" onclick="closeMapPopup()">✕</span>
            </div>
            <div class="popup-body">
                <div class="popup-stats">
                    <div class="popup-stat"><span class="popup-stat-label">AP 编号</span><span class="popup-stat-value">${ap.id}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">区域</span><span class="popup-stat-value">${ap.area} 区域</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">运行状态</span><span class="popup-stat-value ${statusClass}">${statusText}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">信号强度</span><span class="popup-stat-value">${ap.signal}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">频段/信道</span><span class="popup-stat-value">${ap.band} / ${ap.channel}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">当前接入终端</span><span class="popup-stat-value">${ap.users}</span></div>
                    <div class="popup-stat" style="grid-column:span 2"><span class="popup-stat-label">最近状态</span><span class="popup-stat-value">${ap.uptime}</span></div>
                </div>
            </div>
        </div>`;
        const el = document.getElementById('map-popup-body');
        if (el) {
            el.innerHTML = html;
            el.style.display = 'block';
            el.style.transform = '';
        }
        setTimelineVisible(false);
        positionPopupAtFeature(ap.coords);
    } catch (err) {
        console.error('[Popup] Error showing AP popup:', err);
    }
};
window.showApPopup = showApPopup;

// ==== 2. Mock Data ====
const makeMockImg = (title, c1, c2) => {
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
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg).replaceAll("'", '%27')}`;
};

// A patrol stops at the same physical anchor as its robot. Keep the past and
// remaining segments joined even when an intermediate bend is edited.
const north = NORTH_ROAD.map(([x, y]) => planCoord(x, y));
const south = SOUTH_ROAD.map(([x, y]) => planCoord(x, y));
const rail = EAST_RACK.map(([x, y]) => planCoord(x, y, RACK_HEIGHT));
const stationA = planCoord(541, 628);
const southDock = planCoord(1204, 1293, RACK_HEIGHT);
const patrolPath = (route, current) => ({
    robotCoords: route[current],
    path: route.slice(0, current + 1), futurePath: route.slice(current)
});
const northPatrol = patrolPath(north, 3);
const southPatrol = patrolPath(south, 6);
const rackPatrol = patrolPath(rail, rail.length - 1);
const guardArea = (x0, y0, x1, y1) => [
    planCoord(x0, y0), planCoord(x1, y0), planCoord(x1, y1), planCoord(x0, y1)
];

const sample = (value, unit, time, quality = 'valid') => ({ value, unit, time, quality });

const DATA = {
    snapshot: { date: '2026-06-24', time: '10:40' },
    // An item belongs to one scheduled run. Retries append attempts to that item.
    inspectionChecks: [
        { id: 'C-01', scheduleId: 'P-01', name: '充电站外观', target: 'D-01', due: '07:15', attempts: [{ time: '07:14', outcome: 'valid', evidence: 'EV-01' }] },
        { id: 'C-02', scheduleId: 'P-01', name: '充电站电压', target: 'D-01', due: '07:30', attempts: [{ time: '07:28', outcome: 'valid', evidence: 'EV-02' }] },
        { id: 'C-03', pointId: 'IP-074', scheduleId: 'P-05', name: '管廊入口外观', target: 'T-03', due: '08:35', attempts: [{ time: '08:30', outcome: 'valid', evidence: 'EV-03' }] },
        { id: 'C-04', pointId: 'IP-075', scheduleId: 'P-05', name: '管廊法兰气体检测', target: 'A-05', due: '08:40', attempts: [{ time: '08:32', outcome: 'valid', evidence: 'EV-04' }] },
        { id: 'C-05', pointId: 'IP-076', scheduleId: 'P-05', name: '中段立柱外观', target: 'T-03', due: '08:50', attempts: [{ time: '08:48', outcome: 'valid', evidence: 'EV-05' }] },
        { id: 'C-06', scheduleId: 'P-03', name: '主门人员防护', pointId: 'IP-B1', target: 'A-06', due: '09:05', attempts: [{ time: '09:03', outcome: 'valid', evidence: 'EV-06' }] },
        { id: 'C-07', scheduleId: 'P-03', name: '主门通道占用', target: 'IP-B1', due: '09:10', attempts: [] },
        { id: 'C-08', scheduleId: 'P-03', name: '换热阀法兰测温', pointId: 'IP-B3', target: 'A-02', due: '09:20', attempts: [{ time: '09:15', outcome: 'valid', evidence: 'EV-08' }] },
        { id: 'C-09', pointId: 'IP-001', scheduleId: 'P-02', name: '动力站门禁', target: 'T-01', due: '09:55', attempts: [{ time: '09:50', outcome: 'valid', evidence: 'EV-09' }] },
        { id: 'C-10', pointId: 'IP-004', scheduleId: 'P-02', name: '配电柜接头测温', target: 'A-04', due: '10:20', attempts: [{ time: '10:15', outcome: 'valid', evidence: 'EV-10' }] },
        { id: 'C-11', pointId: 'IP-078', scheduleId: 'P-05', name: '冷媒管线压力表', target: 'A-03', due: '10:30', attempts: [{ time: '10:25', outcome: 'blocked', reason: '镜头失焦，无法读数' }] },
        { id: 'C-12', scheduleId: 'P-02', name: '冷凝机组轴承听诊', pointId: 'IP-E3', target: 'A-01', due: '10:35', attempts: [{ time: '10:32', outcome: 'valid', evidence: 'EV-12' }] },
        { id: 'C-13', scheduleId: 'P-02', name: '冷凝塔外观', target: 'IP-E5', due: '10:55', attempts: [] }
    ],
    // Each entry describes the route, the subdivisions between successive bends,
    // and the objects specific to known stops. The hanging rail retains its height.
    stopPlans: {
        'T-01': {
            line: north, intervals: [3, 4, 2, 2, [0.2, 0.4, 0.6, 0.8], 1, 4, 6, 6, [0.45], 4], area: 'E', name: '北线',
            objects: [['配电柜接头', '测温'], ['电机轴承', '听诊'], ['出口压力表', '读数']],
            anchors: {
                1: ['IP-001', '动力站门禁', [['门禁', '状态识别']]],
                4: ['IP-004', 'E 区配电柜', [['A 相接头', '测温'], ['开关指示灯', '状态识别']]],
                8: ['IP-E3', 'E 区 3 号机组', [['冷凝机组轴承', '听诊'], ['冷媒出口压力表', '读数'], ['电机外壳', '测温']]],
                12: ['IP-012', '变压器', [['套管接头', '测温'], ['油位计', '读数']]],
                38: ['IP-E5', 'E 区 5 号冷凝塔', [['冷凝塔塔体', '外观检查'], ['风机轴承', '听诊']]]
            }
        },
        'T-02': {
            line: south, intervals: [3, 5, 4, 4, 2, 2, 1, 3, 2, 3, 3, 2], area: 'B', name: '南线',
            objects: [['消防通道', '占用识别'], ['阀门法兰', '测温'], ['围栏', '外观检查']],
            anchors: {
                1: ['IP-B1', 'B 区主门入闸点', [['入场人员', '安全帽识别'], ['主门通道', '占用识别']]],
                19: ['IP-B3', 'B 区换热阀', [['换热阀法兰', '测温'], ['阀位指示器', '读数']]],
                35: ['IP-073', '南线出入口', [['出口通道', '占用识别']]]
            }
        },
        'T-03': {
            line: [rail[0], planCoord(1595, 378, RACK_HEIGHT), ...rail.slice(1)],
            intervals: [1, 1, 2, [0.21, 1], 5, 4, 4, 4, 3], area: 'B', name: '管廊',
            objects: [['管道支架', '外观检查'], ['法兰密封面', '气体检测'], ['管线温度计', '读数']],
            anchors: {
                1: ['IP-074', '管廊入口', [['入口管架', '外观检查']]],
                2: ['IP-075', '管廊 1 号法兰', [['1 号法兰', '气体检测'], ['连接螺栓', '外观检查']]],
                3: ['IP-076', '中段立柱', [['立柱', '外观检查']]],
                5: ['IP-078', '管廊冷媒管线', [['冷媒管线压力表', '读数'], ['冷媒阀体', '测温']]],
                7: ['IP-080', '管廊出口', [['管廊支架', '外观检查']]],
                27: ['IP-100', '东侧平台', [['平台护栏', '外观检查'], ['东段配电箱', '测温']]]
            }
        }
    },
    taskHierarchy: {
        'T-01': {
            inspectionPoints: [
                {
                    id: 'IP-E3',
                    monitorPoints: [
                        {
                            id: 'MP-E3-ENV',
                            name: '环境监测',
                            progress: '68%',
                            metrics: {
                                O2: { icon: 'O₂', label: '氧气浓度', value: '20.5%', history: ['20.4%', '20.3%', '20.2%'] },
                                CH4: { icon: 'CH₄', label: '甲烷泄漏', value: '1%LEL', history: ['0.8%LEL', '0.5%LEL', '0.3%LEL'] },
                                CO: { icon: 'CO', label: '一氧化碳', value: '0ppm', history: ['0ppm', '0ppm', '0ppm'] },
                                H2S: { icon: 'H₂S', label: '硫化氢', value: '1ppm', history: ['1ppm', '0ppm', '0ppm'] },
                                TVOC: { icon: 'VOC', label: 'VOC有机物', value: '0.2ppm', history: ['0.2ppm', '0.1ppm', '0.1ppm'] },
                                Noise: { icon: '🔊', label: '噪声等级', value: '85dB', history: ['83dB', '82dB', '80dB'] }
                            }
                        }
                    ]
                },
                {
                    id: 'IP-E5',
                    monitorPoints: [
                        {
                            id: 'MP-E5-ENV',
                            name: '环境监测',
                            progress: '10%',
                            metrics: {
                                O2: { icon: 'O₂', label: '氧气浓度', value: '20.9%', history: ['20.8%', '20.8%', '20.7%'] },
                                CH4: { icon: 'CH₄', label: '甲烷泄漏', value: '0%LEL', history: ['0%LEL', '0%LEL', '0%LEL'] },
                                CO: { icon: 'CO', label: '一氧化碳', value: '0ppm', history: ['0ppm', '0ppm', '0ppm'] },
                                H2S: { icon: 'H₂S', label: '硫化氢', value: '0ppm', history: ['0ppm', '0ppm', '0ppm'] },
                                TVOC: { icon: 'VOC', label: 'VOC有机物', value: '0.1ppm', history: ['0.1ppm', '0.1ppm', '0.1ppm'] },
                                Noise: { icon: '🔊', label: '噪声等级', value: '79dB', history: ['78dB', '77dB', '76dB'] }
                            }
                        }
                    ]
                }
            ]
        },
        'T-02': {
            inspectionPoints: [
                {
                    id: 'IP-B1',
                    monitorPoints: [
                        {
                            id: 'MP-B1-ENV',
                            name: '环境监测',
                            progress: '60%',
                            metrics: {
                                O2: { icon: 'O₂', label: '氧气浓度', value: '20.6%', history: ['20.5%', '20.5%', '20.4%'] },
                                CH4: { icon: 'CH₄', label: '甲烷泄漏', value: '1%LEL', history: ['1%LEL', '1%LEL', '0.8%LEL'] },
                                CO: { icon: 'CO', label: '一氧化碳', value: '0ppm', history: ['0ppm', '0ppm', '0ppm'] },
                                H2S: { icon: 'H₂S', label: '硫化氢', value: '0ppm', history: ['0ppm', '0ppm', '0ppm'] },
                                TVOC: { icon: 'VOC', label: 'VOC有机物', value: '0.2ppm', history: ['0.2ppm', '0.2ppm', '0.1ppm'] },
                                Noise: { icon: '🔊', label: '噪声等级', value: '60dB', history: ['59dB', '58dB', '58dB'] }
                            }
                        }
                    ]
                },
                {
                    id: 'IP-B3',
                    monitorPoints: [
                        {
                            id: 'MP-B3-ENV',
                            name: '环境监测',
                            progress: '55%',
                            metrics: {
                                O2: { icon: 'O₂', label: '氧气浓度', value: '20.4%', history: ['20.5%', '20.4%', '20.4%'] },
                                CH4: { icon: 'CH₄', label: '甲烷泄漏', value: '0%LEL', history: ['0%LEL', '0%LEL', '0%LEL'] },
                                CO: { icon: 'CO', label: '一氧化碳', value: '0ppm', history: ['0ppm', '0ppm', '0ppm'] },
                                H2S: { icon: 'H₂S', label: '硫化氢', value: '0ppm', history: ['0ppm', '0ppm', '0ppm'] },
                                TVOC: { icon: 'VOC', label: 'VOC有机物', value: '0.3ppm', history: ['0.2ppm', '0.2ppm', '0.2ppm'] },
                                Noise: { icon: '🔊', label: '噪声等级', value: '63dB', history: ['62dB', '60dB', '60dB'] }
                            }
                        }
                    ]
                }
            ]
        },
        'T-03': {
            inspectionPoints: []
        }
    },
    workTickets: [
        {
            id: 'W-01', ticketNo: 'WT-2026-0624-001', name: '阀门检修', areaName: 'B 区管廊',
            method: 'daily', linkedTaskId: 'T-02', executions: [{ id: 'G-01', startedAt: '09:00', verification: '双人已核验', evidence: '09:15 已留存' }],
            pointId: 'IP-B3', state: 'guarding', robotId: 'R-12', window: '09:00–11:30', scheduled: true,
            guardZone: guardArea(1250, 1018, 1518, 1142)
        },
        {
            id: 'W-02', ticketNo: 'WT-2026-0624-002', name: '高处作业', areaName: 'E 区冷凝塔',
            method: 'assigned', executions: [],
            pointId: 'IP-E5', state: 'pending', robotId: 'R-07', window: '14:00–16:00', scheduled: true,
            guardZone: guardArea(1242, 834, 1465, 1010)
        },
        {
            id: 'W-03', ticketNo: 'WT-2026-0624-003', name: '吊装作业', areaName: 'B 区主门',
            method: 'assigned', executions: [{ id: 'G-02', startedAt: '08:00', endedAt: '08:40', verification: '双人已核验', evidence: '08:40 已归档' }],
            pointId: 'IP-B1', state: 'completed', robotId: 'R-07', window: '08:00–08:40', scheduled: true,
            guardZone: guardArea(680, 1450, 796, 1551)
        }
    ],
    chargingSchedules: [
        { robotId: 'R-07', dockId: 'D-01', window: '11:15–12:45' },
        { robotId: 'R-12', dockId: 'D-03', window: '07:00–08:30' },
        { robotId: 'R-12', dockId: 'D-03', window: '14:00–15:30' }
    ],
    patrolSchedules: [
        { id: 'P-01', type: '四轮', state: 'completed', name: 'A 区晨间例行巡检', robotId: 'R-07', window: '07:00–07:40' },
        { id: 'P-02', type: '四轮', state: 'running', name: '动力站房综合特巡', robotId: 'R-07', taskId: 'T-01', window: '09:10–11:00' },
        { id: 'P-03', type: '四轮', state: 'running', name: '主干道例行安防护卫', robotId: 'R-12', taskId: 'T-02', window: '09:00–11:30' },
        { id: 'P-04', type: '四轮', state: 'pending', name: 'C 区仓储例行巡检', robotId: 'R-12', window: '12:00–13:30' },
        { id: 'P-05', type: '挂轨', state: 'completed', name: 'B 区管廊挂轨巡检', robotId: 'R-02', taskId: 'T-03', window: '08:30–10:35' },
        { id: 'P-06', type: '挂轨', state: 'pending', name: '液氨罐区挂轨巡检', robotId: null, window: '15:30–17:00' }
    ],
    robots: [
        { id: 'R-07', online: true, dispatchable: false, dayKm: 37, status: 'safe', label: '执行中', task: 'E 区|动力站房特巡', battery: 82, coords: northPatrol.robotCoords, taskId: 'T-01', robotType: '四轮', model: '轮式防爆巡检机器人' },
        { id: 'R-12', online: true, dispatchable: false, dayKm: 31, status: 'safe', label: '执行中', task: 'B 区|例行安防', battery: 65, coords: southPatrol.robotCoords, taskId: 'T-02', robotType: '四轮', model: '轮式安防巡检机器人' }
    ],
    tasks: {
        'T-01': {
            bot: 'R-07',
            bgImg: makeMockImg('Task T-01', '#16212f', '#274764'),
            taskName: '动力站房综合特巡',
            state: 'running',
            driveType: '四轮', type: "例行防爆", region: "E 区", stage: "前往变压器",
            cov: "85%", inspected: 142, anomaly: 1, highRisk: 0, review: 2, eta: "14m",
            ...northPatrol,
            aimSafe: true, targetLabel: "2#高压机组", eviResult: "自动识别: 未见表面裂纹及发热", eviClass: "safe-txt",
            timeline: {
                title: "当前执行：动力站房全域防爆巡检 (R-07)",
                nodes: [
                    { time: '09:50', name: '门禁', res: '✓', status: 'safe', pos: '15%', coords: north[0] },
                    { time: '10:15', name: '配电', res: '接头温升', alertId: 'A-04', status: 'warn', pos: '35%', coords: north[1] },
                    { time: '10:32', name: '机组', res: '✖ 异响', status: 'danger', pop: true, pos: '55%', coords: north[2], alertId: 'A-01' },
                    { time: '前往中(ETA 2m)', name: '变压器', res: '当前目标', status: 'active', pos: '75%', coords: north[4] },
                    { time: '待定', name: '冷凝塔', res: '', status: 'future', pos: '95%', coords: north[11] }
                ]
            }
        },
        'T-02': {
            bot: 'R-12',
            bgImg: makeMockImg('Task T-02', '#17271d', '#3a5c44'),
            taskName: '主干道例行安防护卫',
            state: 'running',
            driveType: '四轮', type: "自主安保", region: "B 区", stage: "巡航扫描",
            cov: "42%", inspected: 64, anomaly: 1, highRisk: 1, review: 5, eta: "7m",
            ...southPatrol,
            aimSafe: false, targetLabel: "目标丢失", eviResult: "自动识别: 无匹配件 (需人为修正)", eviClass: "dim",
            timeline: {
                title: "当前执行：主干道例行安防护卫 (R-12)",
                nodes: [
                    { time: '09:00', name: '入口', res: '漏检 1 项', status: 'warn', pos: '25%', coords: south[0] },
                    { time: '09:15', name: '换热阀', res: '高温警示', status: 'warn', pos: '55%', coords: south[5], alertId: 'A-02' },
                    { time: '巡航扫描', name: '出入口', res: '前往', status: 'active', pos: '85%', coords: south[12] }
                ]
            }
        },
        'T-03': {
            bot: 'R-02',
            bgImg: makeMockImg('Task T-03', '#16222f', '#2b4e5f'),
            taskName: 'B 区管廊挂轨巡检',
            state: 'completed',
            driveType: '挂轨', type: '挂轨巡线', region: 'B 区', stage: '巡线结束，待复核',
            cov: '100%', inspected: 27, anomaly: 1, highRisk: 0, review: 1, eta: '已结束',
            ...rackPatrol,
            aimSafe: true, targetLabel: '管廊东段配电箱', eviResult: '自动识别: 未见异常', eviClass: 'safe-txt',
            timeline: {
                title: '已完成：B 区管廊挂轨巡检（R-02）',
                nodes: [
                    { time: '08:30', name: '管廊入口', res: '✓', status: 'safe', pos: '15%', coords: rail[0] },
                    { time: '08:48', name: '中段立柱', res: '✓', status: 'safe', pos: '40%', coords: rail[1] },
                    { time: '10:25', name: '冷媒压力表', res: '失焦待复核', status: 'warn', pos: '66%', coords: rail[2], alertId: 'A-03' },
                    { time: '10:35', name: '东侧平台', res: '已到达', status: 'safe', pos: '92%', coords: rail[8] }
                ]
            }
        }
    },
    alerts: [
        { id: 'A-01', time: '10:32', level: 'danger', state: '未确认', category: 'device', taskId: 'T-01',
            device: '2 号冷凝机组', loc: 'E 区 3 号点', defect: '冷凝机组轴承异响', pointId: 'IP-E3',
            owner: '设备值班组', next: '现场核实轴承异响', eviResult: '声谱出现 800 Hz 峰值', lastTime: '昨日 15:00', lastResult: '未见异响',
            bgImg: 'safety-dashboard/assets/inspection-plant.png' },
        { id: 'A-02', time: '09:15', level: 'warn', state: '已发单处置', category: 'infrared', taskId: 'T-02',
            device: 'B 区换热阀', loc: '主管廊前端', defect: '法兰面温度升至 85 ℃', pointId: 'IP-B3',
            owner: '检修班', next: '复测并回传结果', eviResult: '法兰面温度比上次升高 7 ℃', lastTime: '本周一', lastResult: '78 ℃',
            bgImg: 'safety-dashboard/assets/inspection-pipe.png', thermalImg: 'safety-dashboard/assets/inspection-thermal.png' },
        { id: 'A-03', time: '10:25', level: 'warn', state: '待复核', category: 'capture', taskId: 'T-03',
            device: 'B 区冷媒管线', loc: '管廊压力表', defect: '压力表读数失败', pointId: 'IP-078',
            owner: '巡检班', next: '重新对焦并补检', eviResult: '镜头失焦，无法读数，压力变化未知', lastTime: '两天前', lastResult: '可读' },
        { id: 'A-04', time: '10:15', level: 'warn', state: '待复核', category: 'infrared', taskId: 'T-01',
            device: 'E 区配电柜', loc: '2 号柜', defect: 'A 相接头温度升至 76 ℃', pointId: 'IP-004',
            owner: '电气班', next: '复测接头温度', eviResult: '红外测温比上次升高 8 ℃', lastTime: '昨日 09:10', lastResult: '68 ℃',
            bgImg: 'safety-dashboard/assets/inspection-plant.png', thermalImg: 'safety-dashboard/assets/inspection-thermal.png' },
        { id: 'A-05', time: '08:32', level: 'warn', state: '未确认', category: 'gas', taskId: 'T-03',
            device: 'B 区管廊', loc: '1 号法兰', defect: '甲烷浓度 18% LEL', pointId: 'IP-075',
            owner: '安全值班组', next: '核对气体监测记录', eviResult: '甲烷检测记录为 18% LEL', lastTime: '昨日 08:20', lastResult: '0% LEL',
            bgImg: 'safety-dashboard/assets/inspection-pipe.png' },
        { id: 'A-06', time: '09:03', level: 'warn', state: '待复核', category: 'safeBehavior', taskId: 'T-02',
            device: 'B 区主门', loc: '2 号门禁', defect: '未识别到安全帽', pointId: 'IP-B1',
            owner: '安保班', next: '核对入场影像', eviResult: '画面中未识别到安全帽', lastTime: '昨日 08:00', lastResult: '佩戴正常',
            bgImg: 'safety-dashboard/assets/inspection-road.png' },
        { id: 'A-07', time: '10:37', level: 'warn', state: '待复核', source: '设备监测', apId: 'AP-C3',
            device: '仓储 AP', loc: 'C 区', defect: '仓储 AP 离线', owner: '网络值班组', next: '检查供电与通信链路',
            eviResult: '设备离线，未收到心跳', lastTime: '10:36', lastResult: '在线' }
    ],
    docks: [
        { id: 'D-01', name: 'A 区-主干道充电站', status: 'safe', bot: '空闲', lastRobot: 'R-07', voltage: '398V', totalCharges: 18, fullNotLeave: 0, queueCount: 0, facadeImg: makeMockImg('A 区主干道充电站门面', '#112437', '#294c73'), coords: stationA },
        { id: 'D-02', name: 'C 区-仓库备用站', status: 'safe', bot: '空闲', lastRobot: 'R-02', voltage: '401V', totalCharges: 12, fullNotLeave: 0, queueCount: 0, facadeImg: makeMockImg('C 区仓库备用站门面', '#1a2b2c', '#2f6164'), coords: planCoord(752, 186) },
        { id: 'D-03', name: 'B 区-巡检入口充电站', status: 'safe', bot: '空闲', lastRobot: 'R-12', voltage: '396V', totalCharges: 16, fullNotLeave: 0, queueCount: 0, facadeImg: makeMockImg('B 区入口充电站门面', '#2c1d1d', '#654037'), coords: planCoord(752, 848) },
        { id: 'D-04', name: 'E 区-动力站房充电站', status: 'safe', bot: '空闲', lastRobot: 'R-07', voltage: '400V', totalCharges: 21, fullNotLeave: 0, queueCount: 0, facadeImg: makeMockImg('E 区动力站房充电站门面', '#241f33', '#4a3f71'), coords: planCoord(1222, 933) },
        { id: 'D-05', name: '北侧-临停补能站', status: 'safe', bot: '空闲', lastRobot: 'R-12', voltage: '399V', totalCharges: 9, fullNotLeave: 0, queueCount: 0, facadeImg: makeMockImg('北侧临停补能站门面', '#233021', '#496b44'), coords: planCoord(2109, 182) },
        { id: 'D-06', name: '南侧-备用充电站', status: 'safe', bot: '空闲', lastRobot: 'R-02', voltage: '397V', totalCharges: 14, fullNotLeave: 0, queueCount: 0, facadeImg: makeMockImg('南侧备用充电站门面', '#2c2222', '#634646'), coords: southDock }
    ],
    apDevices: [
        { id: 'AP-A1', name: 'A 区-入口AP', area: 'A', status: 'safe', signal: '-51dBm', channel: 'CH-6', band: '2.4GHz', users: 8, uptime: '17天', coords: planCoord(252, 835) },
        { id: 'AP-B2', name: 'B 区-廊道AP', area: 'B', status: 'safe', signal: '-58dBm', channel: 'CH-40', band: '5GHz', users: 5, uptime: '31天', coords: planCoord(560, 907, RACK_HEIGHT) },
        { id: 'AP-C3', name: 'C 区-仓储AP', area: 'C', status: 'danger', signal: '-87dBm', channel: 'CH-149', band: '5GHz', users: 1, uptime: '离线 18m', coords: planCoord(2127, 1233) }
    ],
    businessOntology: {
        // 默认工厂：大为制氨（不在界面显示厂名）；以下为演示配置。
        units: [
            {
                id: 'BU-ASU', name: '空分装置', code: 'ASU', state: '运行',
                objects: [{ name: '空压机组', count: 3 }, { name: '精馏塔', count: 1 }, { name: '氧压机', count: 2 }],
                comparisons: [
                    { system: 'GDS', metric: '氧纯度', precision: 1, remote: sample(99.6, '%', '10:38'), robot: sample(99.4, '%', '10:38') },
                    { system: 'SIS', metric: '主冷液位', precision: 1, remote: sample(82.0, '%', '10:38'), robot: sample(81.5, '%', '10:38') },
                    { system: 'CDS', metric: '空分负荷', precision: 1, remote: sample(78.5, '%', '10:38'), robot: sample(78.1, '%', '10:38') }
                ]
            },
            {
                id: 'BU-AMM', name: '合成装置', code: 'AMM', state: '运行',
                objects: [{ name: '合成塔', count: 2 }, { name: '循环气压缩机', count: 2 }, { name: '氨分离器', count: 1 }],
                comparisons: [
                    { system: 'GDS', metric: '氨气浓度', precision: 0, remote: sample(12, 'ppm', '10:39'), robot: sample(14, 'ppm', '10:39') },
                    { system: 'SIS', metric: '合成塔压力', precision: 2, remote: sample(14.2, 'MPa', '10:39'), robot: sample(14.18, 'MPa', '10:39') },
                    { system: 'CDS', metric: '循环气流量', precision: 0, remote: sample(156000, 'Nm³/h', '10:39'), robot: sample(155200, 'Nm³/h', '10:39') }
                ]
            }
        ]
    }
};

// A demo parking position is an execution location, not an inspection result.
function buildInspectionPoints(data) {
    let serial = 0;
    const coordsById = {};
    for (const [taskId, plan] of Object.entries(data.stopPlans)) {
        const task = data.tasks[taskId];
        const hierarchy = data.taskHierarchy[taskId];
        const measurements = hierarchy.inspectionPoints;
        const stops = routeStops(plan.line, plan.intervals);
        const current = stops.findIndex(coords => coords.join(',') === task.robotCoords.join(','));
        hierarchy.inspectionPoints = stops.map((coords, index) => {
            const number = String(++serial).padStart(3, '0');
            const order = index + 1;
            const [id, name, objects] = plan.anchors[order] || [
                `IP-${number}`, `${plan.name} ${order} 号点`,
                plan.objects.slice(0, 1 + index % plan.objects.length)
            ];
            coordsById[id] = coords;
            const alert = data.alerts.find(a => a.pointId === id && isOpenAlert(a));
            const reached = current >= index;
            return {
                id, name, order, area: plan.area, parkingId: `PS-${number}`, reached,
                status: alert?.level || (reached ? 'arrived' : 'pending'),
                monitorPoints: measurements.find(item => item.id === id)?.monitorPoints || [],
                objects: objects.map(([name, method], i) => ({ id: `OBJ-${number}-${i + 1}`, name, method }))
            };
        });
        task.prog = current < 0 ? null : `${Math.round((current + 1) / stops.length * 100)}%`;
        task.bar = task.prog;
    }
    return coordsById;
}
const INSPECTION_POINT_COORDS = buildInspectionPoints(DATA);
for (const alert of DATA.alerts) {
    if (alert.pointId) alert.coords = INSPECTION_POINT_COORDS[alert.pointId];
    else if (alert.apId) alert.coords = DATA.apDevices.find(ap => ap.id === alert.apId)?.coords;
}

const getInspectionPointIdByCoords = coords => Object.keys(INSPECTION_POINT_COORDS)
    .find(id => INSPECTION_POINT_COORDS[id].join(',') === coords?.join(','));

const focusAlertPoint = (alertId) => {
    const alert = DATA.alerts.find(a => a.id === alertId);
    if (!alert?.coords) return false;
    const pointId = alert.pointId;
    if (!pointId) return false;
    state.currentAlertId = alertId;
    setFocus('inspectionPoint', pointId, { instantPopup: true });
    return true;
};

const getTaskPool = () => ([
    ...Object.keys(DATA.tasks).map(tk => ({
        tk,
        name: DATA.tasks[tk].taskName,
        bot: DATA.tasks[tk].bot,
        state: DATA.tasks[tk].state || 'running',
        prog: DATA.tasks[tk].prog
    })),
    { tk: 'P-01', name: 'A 区晨检', bot: 'R-07', state: 'completed', prog: '100%' },
    { tk: 'T-04', name: 'C 区夜间覆盖', bot: '待调拨', state: 'pending', prog: '0%' }
]);

const ensureHierarchySelection = () => {
    const hierarchy = DATA.taskHierarchy[state.currentTaskId];
    if (!hierarchy || !hierarchy.inspectionPoints || hierarchy.inspectionPoints.length === 0) {
        state.currentInspectionPointId = null;
        state.currentMonitorPointId = null;
        state.currentMetricKey = null;
        return;
    }

    const hasPoint = hierarchy.inspectionPoints.some(p => p.id === state.currentInspectionPointId);
    if (!hasPoint) state.currentInspectionPointId = hierarchy.inspectionPoints[0].id;
    const selectedPoint = hierarchy.inspectionPoints.find(p => p.id === state.currentInspectionPointId);
    const monitorPoints = selectedPoint?.monitorPoints || [];
    if (monitorPoints.length === 0) {
        state.currentMonitorPointId = null;
        state.currentMetricKey = null;
        return;
    }
    const hasMonitor = monitorPoints.some(m => m.id === state.currentMonitorPointId);
    if (!hasMonitor) state.currentMonitorPointId = monitorPoints[0].id;

    const selectedMonitor = monitorPoints.find(m => m.id === state.currentMonitorPointId);
    const metricKeys = Object.keys(selectedMonitor?.metrics || {});
    if (!metricKeys.length) {
        state.currentMetricKey = null;
        return;
    }
    if (!metricKeys.includes(state.currentMetricKey)) state.currentMetricKey = metricKeys[0];
};

const withTaskSelection = (taskId, botId) => {
    state.currentTaskId = taskId;
    state.currentRobotId = DATA.robots.find(robot => robot.id === botId)?.id ?? null;
    ensureHierarchySelection();
};

const pad2 = (n) => String(n).padStart(2, '0');
const formatDateTime = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
const toMetricHistoryRecords = (metric) => {
    const values = Array.isArray(metric?.history) ? metric.history : [];
    const base = new Date(`${DATA.snapshot.date}T${DATA.snapshot.time}:00`);
    return values.map((value, idx) => {
        const dt = new Date(base.getTime() - idx * 24 * 60 * 60 * 1000);
        return { time: formatDateTime(dt), value };
    });
};

// UI Triggers
function showTaskPopup(item) {
    const work = item.kind === 'work';
    const execution = item.executions?.at(-1);
    const itemPoints = DATA.taskHierarchy[item.id]?.inspectionPoints || [];
    const schedule = !work && DATA.patrolSchedules.find(p => p.taskId === item.id);
    const details = work ? [
        { label: '作业票号', value: item.ticketNo },
        { label: '作业区域', value: item.areaName },
        { label: '看护时段', value: item.window || '未排期', accent: true },
        { label: '看护方式', value: item.method },
        { label: '作业核验', value: execution?.verification || '待核验' },
        { label: '最近留证', value: execution?.evidence || '暂无记录' },
        { label: '关联巡检点', value: item.point?.name, target: item.pointId },
        { label: '执行机器人', value: item.robot || '待分配', target: item.robot },
        ...(item.route ? [{ label: '跟随路线', value: item.route, target: item.linkedTaskId, wide: true }] : [])
    ] : [
        { label: '巡检时段', value: schedule?.window || '未排期' },
        { label: '到点进度', value: item.prog || '--', accent: true },
        { label: '执行阶段', value: item.stage },
        { label: '执行机器人', value: item.bot, target: item.state === 'running' && DATA.robots.find(robot => robot.id === item.bot)?.id },
        { label: '停车巡检', value: `${itemPoints.length} 个巡检点`, directory: true },
        { label: '巡检对象', value: `${itemPoints.reduce((sum, p) => sum + p.objects.length, 0)} 个` }
    ];
    const el = document.getElementById('map-popup-body');
    if (!el) return;
    const stateLabel = item.status || (work ? WORK_STATUS[item.state] : '') || item.state || '--';
    el.innerHTML = `
      <div class="map-popup task-popup ${work ? 'is-work' : 'is-patrol'}">
        <div class="tp-head">
          <div class="tp-head-main">
            <span class="tp-kicker">${work ? '作业看护' : '巡检任务'} · ${item.id}</span>
            <strong class="tp-title">${item.name}</strong>
          </div>
          <span class="tp-state is-${item.state || 'running'}">${stateLabel}</span>
          <button type="button" class="popup-close-btn" aria-label="关闭详情">×</button>
        </div>
        <div class="tp-body">
          <div class="tp-grid">
            ${details.map((detail) => `
              <div class="tp-kv${detail.wide ? ' is-wide' : ''}${detail.accent ? ' is-accent' : ''}">
                <span class="tp-kv-label">${detail.label}</span>
                ${detail.directory ? `<button type="button" class="tp-link" data-directory>${detail.value}<i>›</i></button>`
                    : detail.target && detail.value
                    ? `<button type="button" class="tp-link" data-target="${detail.target}">${detail.value}<i>›</i></button>`
                    : `<b class="tp-kv-value">${detail.value || '未关联'}</b>`}
              </div>`).join('')}
          </div>
          <div class="tp-foot"><span>点击带 › 的字段可定位</span><span class="tp-foot-id">${item.id}</span></div>
        </div>
      </div>`;
    el.querySelector('.popup-close-btn').onclick = closeMapPopup;
    el.querySelector('[data-directory]')?.addEventListener('click', () => {
        showDetail(`${item.name} · 巡检点`, '按路线顺序列出停车位置，点击定位并查看关联对象。到点与有效巡检分别统计。',
            itemPoints.map(point => detailRow(`${point.id} · ${point.name}`,
                `${point.parkingId} · ${point.objects.map(obj => obj.name).join('、')}`,
                point.reached ? '已到点' : '待巡检', point.id)).join(''));
    });
    el.querySelectorAll('.tp-link[data-target]').forEach((btn) => {
        btn.onclick = () => locateFeature(btn.dataset.target);
    });
    el.style.display = 'block';
    positionPopupAtFeature(item.coords);
}

const setFocus = (type, id) => {
    if (state.trayOpen) toggleAlerts(false);
    state.autoplayEnabled = false;
    closeMapPopup();
    const context = document.getElementById('top-context');
    state.currentAlertId = null;
    state.currentDockId = null;
    state.viewMode = 'focus';
    state.lastClick = { type, id };
    setAlertPanelVisible(type === 'alert');
    if (type === 'all') {
        state.autoRotate = false;
        state.lastClick = { type: null, id: null };
        state.viewMode = 'global';
        context.innerText = toolbar.querySelector('[data-map-mode][aria-pressed=true]').title;
        map.reset();
    } else if (type === 'node') {
        const task = DATA.tasks[state.currentTaskId];
        const node = task?.timeline.nodes.find(entry => entry.coords.join(',') === id);
        if (!node) return;
        const point = getInspectionPointIdByCoords(node.coords);
        if (point) return locateFeature(point);
        state.lastClick = { type, id: state.currentTaskId, waypoint: node.coords };
        revealFeature({ kind: 'route' });
        context.innerText = task.bot + ' · ' + node.name;
        map.focus(node.coords);
        setTimelineVisible(true);
    } else {
        const item = siteFeatures().find(feature => feature.id === id);
        if (!item || !projectSite(item.coords, false)) return;
        revealFeature(item);
        if (type === 'route') map.focusRoute(item);
        else map.focus(item.coords);
        switch (type) {
            case 'robot':
                state.currentRobotId = id;
                if (item.taskId) withTaskSelection(item.taskId, id);
                context.innerText = `巡检追踪 · ${id}`;
                showRobotPopup(id);
                setTimelineVisible(Boolean(item.taskId));
                break;
            case 'inspectionPoint':
                state.currentInspectionPointId = id;
                state.currentMonitorPointId = null;
                state.currentMetricKey = null;
                withTaskSelection(item.taskId, DATA.tasks[item.taskId].bot);
                context.innerText = `巡检点 · ${item.name}`;
                showInspectionPointPopup(id);
                setTimelineVisible(true);
                break;
            case 'alert':
                state.currentAlertId = id;
                if (DATA.tasks[item.taskId]) withTaskSelection(item.taskId, DATA.tasks[item.taskId].bot);
                context.innerText = `告警 · ${item.device}`;
                showAlertModal(item);
                break;
            case 'dock':
                state.currentDockId = id;
                context.innerText = `充电房 · ${item.name}`;
                showDockPopup(id);
                break;
            case 'ap':
                context.innerText = item.name;
                showApPopup(id);
                break;
            case 'work':
            case 'route':
                if (type === 'route') withTaskSelection(id, item.bot);
                context.innerText = `${item.name} · ${item.status}`;
                showTaskPopup(item);
                setTimelineVisible(type === 'route');
                break;
        }
    }
    renderAll();
};
window.setFocus = setFocus;

const tickAutoplay = () => {
    if (document.hidden || !state.autoplayEnabled) return;
    const taskKeys = Object.keys(DATA.tasks).filter(k => DATA.tasks[k].state !== 'completed');
    if (!taskKeys.length) return;
    state.autoplayIndex = (state.autoplayIndex + 1) % taskKeys.length;
    withTaskSelection(taskKeys[state.autoplayIndex], DATA.tasks[taskKeys[state.autoplayIndex]].bot);
    state.currentAlertId = null;
    document.getElementById('top-context').innerText = `全局场站 · ${state.currentRobotId} 巡检中`;
    renderTimeline();
};

// The previous auto-cycling context line was for the old single-panel layout.
// The new command screen keeps a stable context label.

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.taskFilter = btn.dataset.filter;
        renderTaskCard();
    };
});

// Alert Actions
const confirmAlertBtn = document.getElementById('btn-confirm-alert');
if (confirmAlertBtn) confirmAlertBtn.onclick = () => {
    if (!state.currentAlertId) return;
    const alt = DATA.alerts.find(a => a.id === state.currentAlertId);
    if (alt) {
        state.lastAlertAction = {
            alertId: alt.id,
            prevState: alt.state,
            prevLevel: alt.level
        };
        alt.state = '已发单处置';
        renderAll();
    }
};
const clearAlertBtn = document.getElementById('btn-clear-alert');
if (clearAlertBtn) clearAlertBtn.onclick = () => {
    if (!state.currentAlertId) return;
    const alt = DATA.alerts.find(a => a.id === state.currentAlertId);
    if (alt) {
        state.lastAlertAction = {
            alertId: alt.id,
            prevState: alt.state,
            prevLevel: alt.level
        };
        alt.state = '现场已查无异常';
        alt.level = 'safe';
        renderAll();
    }
};
const undoAlertBtn = document.getElementById('btn-undo-alert');
if (undoAlertBtn) undoAlertBtn.onclick = () => {
    if (!state.lastAlertAction) return;
    const alt = DATA.alerts.find(a => a.id === state.lastAlertAction.alertId);
    if (!alt) return;
    alt.state = state.lastAlertAction.prevState;
    alt.level = state.lastAlertAction.prevLevel;
    state.currentAlertId = alt.id;
    state.lastAlertAction = null;
    renderAll();
};

// ==== 3. Renders ====

const setRobotFilter = (f) => {
    window.robotFilter = f;
    const filtered = f === 'all' ? DATA.robots : DATA.robots.filter(r => r.status === f);
    if (filtered.length > 0 && filtered[0].taskId) {
        withTaskSelection(filtered[0].taskId, filtered[0].id);
    }
    renderAll();
}
window.setRobotFilter = setRobotFilter;

const renderRobots = () => {
    const robotTotalMileage = DATA.robots.reduce((sum, r) => sum + (ROBOT_MILEAGE_KM[r.id] || 0), 0);
    const robotTotalMileageEl = document.getElementById('robot-total-mileage');
    if (robotTotalMileageEl) robotTotalMileageEl.innerText = `${robotTotalMileage} km`;

    const tbody = document.getElementById('robot-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    const filtered = window.robotFilter === 'all' ? DATA.robots : DATA.robots.filter(r => r.status === window.robotFilter);
    filtered.forEach(r => {
        const bizStatus = getRobotBizStatus(r);
        const tr = document.createElement('tr');
        tr.style.cursor = 'pointer';
        if (r.id === state.currentRobotId) tr.style.background = 'rgba(197, 168, 123, 0.1)';
        tr.onclick = () => setFocus('robot', r.id);
        const battClass = r.battery <= 20 ? 'warn-txt' : '';
        const tClass = bizStatus === 'warning' ? 'danger-txt' : '';
        const statusTagClass = bizStatus === 'warning' ? 'danger' : (bizStatus === 'charging' ? 'charging' : (bizStatus === 'returning' ? 'warn' : 'safe'));
        tr.innerHTML = `
            <td class="r-name">${r.id}</td>
            <td><span class="r-tag ${statusTagClass}">${ROBOT_BIZ_STATUS_LABEL[bizStatus]}</span></td>
            <td class="${battClass}">${r.battery}%</td>
            <td>${ROBOT_MILEAGE_KM[r.id] || 0}km</td>
            <td class="r-task ${tClass}">${r.task}</td>
        `;
        tbody.appendChild(tr);
    });
};

const renderAlerts = () => {
    if (!state.alertPanelVisible) return;
    const ul = document.getElementById('alert-list-container');
    if (!ul) return;
    ul.innerHTML = '';

    if (!state.currentAlertId) {
        const defaultDanger = DATA.alerts.find(a => a.level === 'danger' && (a.state === '未确认' || a.state === '待复核'));
        const fallback = DATA.alerts[0];
        if (defaultDanger || fallback) state.currentAlertId = (defaultDanger || fallback).id;
    }

    let unack = 0; let ack = 0;
    const alertsToShow = state.currentAlertId
        ? DATA.alerts.filter(a => a.id === state.currentAlertId)
        : DATA.alerts.slice(0, 1);
    alertsToShow.forEach(a => {
        if (a.state === '未确认' || a.state === '待复核') unack++; else ack++;
        const li = document.createElement('li');
        li.className = `alert-row ${a.level}`;
        if (a.id === state.currentAlertId) { li.style.background = 'rgba(255,255,255,0.08)'; li.style.borderColor = 'var(--text-main)'; }
        li.onclick = (e) => {
            e.stopPropagation();
            setFocus('alert', a.id);
        };

        let lvlLabel = a.level === 'danger' ? '严重' : (a.level === 'warn' ? '警告' : '提示');
        const taskName = DATA.tasks[a.taskId] ? DATA.tasks[a.taskId].taskName : a.taskId;
        const botId = DATA.tasks[a.taskId] ? DATA.tasks[a.taskId].bot : '';
        li.innerHTML = `
            <div class="a-ctx"><span class="a-time">${a.time}</span> <span class="a-level ${a.level}">${lvlLabel}</span><span class="a-state">${a.state}</span></div>
            <div class="a-desc">
                <strong><span class="danger-txt">[${a.defect.split('(')[0]}]</span> 任务:</strong> ${taskName}<br>
                <strong>机体:</strong> ${botId} | <strong>点位:</strong> ${a.loc} (${a.device})<br>
                <strong style="color:var(--status-${a.level});">缺陷详情:</strong> ${a.defect}<br>
                <div style="font-size:10px; margin-top:4px; padding-top:4px; border-top:1px dashed rgba(255,255,255,0.1);">
                  上次(${a.lastTime}): ${a.lastResult} <span style="margin-left:8px;color:var(--text-sub);">对比差异: ${a.comp}</span>
                </div>
            </div>
        `;

        if (a.id === state.currentAlertId) {
            const eviDiv = document.createElement('div');
            eviDiv.className = 'alert-evi-inline';
            eviDiv.style.cssText = 'margin-top: 8px; padding: 8px; background: rgba(0,0,0,0.3); border-radius: 2px;';
            eviDiv.innerHTML = `
                <div class="evi-tabs" style="margin-bottom: 6px;">
                   <button class="e-tab ${state.currentEvidenceMode === 'normal' ? 'active' : ''}" data-mode="normal">可见光追踪</button>
                   <button class="e-tab ${state.currentEvidenceMode === 'thermal' ? 'active' : ''}" data-mode="thermal">热红外追踪</button>
                   <button class="e-tab ${state.currentEvidenceMode === 'video' ? 'active' : ''}" data-mode="video">巡检异状片段</button>
                </div>
                <div class="evi-frame" style="height: 160px; cursor: pointer;" id="alert-evi-frame">
                    <div class="evi-mock" id="alert-evi-mock" style="background-image: url('${a.bgImg}');"></div>
                    <div class="target-box" style="top:30%; left:40%;">
                      <span class="target-lbl">${a.targetLabel}</span>
                    </div>
                </div>
                <div style="font-size: 10px; margin-top: 4px; display: flex; justify-content: space-between;">
                    <span class="${a.eviClass}">${a.eviResult}</span>
                    <span style="color: var(--accent-titan);">点击图片放大查看</span>
                </div>
            `;
            li.appendChild(eviDiv);

            eviDiv.querySelectorAll('.e-tab').forEach(tab => {
                tab.onclick = (e) => {
                    e.stopPropagation();
                    state.currentEvidenceMode = tab.dataset.mode;
                    renderEvidence();
                    renderAlerts();
                };
            });

            const eviFrame = eviDiv.querySelector('#alert-evi-frame');
            eviFrame.onclick = (e) => {
                e.stopPropagation();
                const mock = document.getElementById('alert-evi-mock');
                const img = mock?.style.backgroundImage?.replace(/^url\(["']?/, '').replace(/["']?\)$/, '') || a.bgImg;
                openEvidenceModal({
                    image: img,
                    title: `${a.device} ${botId} | ${a.time}`,
                    device: a.device,
                    meta: `${botId} | ${a.time}`,
                    thumbs: [
                        { img: a.bgImg, label: '告警主视角' },
                        { img: makeMockImg(`${a.device} 热异常`, '#4b1f1f', '#7a3f2f'), label: '热异常' },
                        { img: makeMockImg(`${a.device} 接线端子`, '#213045', '#3d6288'), label: '接线端子' },
                        { img: makeMockImg(`${a.device} 仪表区`, '#2b3341', '#4d6076'), label: '仪表区' }
                    ]
                });
            };
        }

        ul.appendChild(li);
    });

    document.getElementById('alert-unack').innerText = unack;
    document.getElementById('alert-ack').innerText = ack;

    document.getElementById('alert-distribution').innerHTML = `
        <div class="sb-fill gold" style="width:50%" title="一般异常: 50%"></div>
        <div class="sb-fill warn-txt" style="width:30%; background:#F59E0B" title="严重异常: 30%"></div>
        <div class="sb-fill danger" style="width:20%; background:#EF4444" title="停机风险: 20%"></div>
    `;

    const actionBox = document.getElementById('alert-actions');
    const btnConfirm = document.getElementById('btn-confirm-alert');
    const btnClear = document.getElementById('btn-clear-alert');
    const btnUndo = document.getElementById('btn-undo-alert');
    const hasUndo = !!state.lastAlertAction;

    actionBox.style.display = state.currentAlertId ? 'flex' : 'none';
    if (!state.currentAlertId) return;

    if (hasUndo) {
        btnConfirm.style.display = 'none';
        btnClear.style.display = 'none';
        btnUndo.style.display = 'block';
    } else {
        btnConfirm.style.display = 'block';
        btnClear.style.display = 'block';
        btnUndo.style.display = 'none';
    }
};

const getFilterStyle = (mode) => {
    if (mode === 'normal') return 'grayscale(15%) hue-rotate(0deg)';
    if (mode === 'thermal') return 'saturate(4) hue-rotate(120deg) contrast(1.7)';
    return 'sepia(0.3) blur(1px)';
};

const renderDocks = () => {
    const totalStations = DATA.docks.length;
    const chargingStations = DATA.docks.reduce((sum, d) => sum + getDockQueueStats(d).charging, 0);
    const fullNotLeave = DATA.docks.reduce((sum, d) => sum + getDockQueueStats(d).fullNotLeave, 0);
    const queueStations = DATA.docks.reduce((sum, d) => sum + getDockQueueStats(d).queue, 0);
    const grid = document.getElementById('dock-grid-container');
    if (!grid) return;
    const metrics = [
        { value: totalStations, label: '充电站数量', tone: 'base' },
        { value: chargingStations, label: '当前充电台数', tone: 'active' },
        { value: fullNotLeave, label: '已充满未离站台数', tone: 'safe' },
        { value: queueStations, label: '排队台数', tone: 'warn' }
    ];
    grid.innerHTML = metrics.map((m, idx) => `
      <button class="dock-item clickable" data-dock-metric-index="${idx}">
        <div class="di-val tone-${m.tone}">${m.value}</div>
        <div class="di-lbl">${m.label}</div>
      </button>
    `).join('');
    const preferredDock = DATA.docks.find((d) => d.status === 'charging') || DATA.docks[0];
    grid.querySelectorAll('.dock-item.clickable').forEach((el) => {
        el.onclick = () => {
            if (preferredDock) setFocus('dock', preferredDock.id);
        };
    });
};

const renderTaskCard = () => {
    // 检查元素是否存在
    const cont = document.getElementById('task-info-container');
    if (!cont) return;

    ensureHierarchySelection();
    const t = DATA.tasks[state.currentTaskId];
    const hierarchy = DATA.taskHierarchy[state.currentTaskId];
    if (!t) {
        cont.innerHTML = '<div style="color:var(--text-sub); margin-bottom:8px;">选中的终端当前不在巡检流内...</div>';
        return;
    }

    const selectedPoint = hierarchy?.inspectionPoints?.find(p => p.id === state.currentInspectionPointId);
    const selectedMonitor = selectedPoint?.monitorPoints?.find(m => m.id === state.currentMonitorPointId);
    const selectedMetrics = selectedMonitor?.metrics || {};
    const selectedMetric = selectedMetrics[state.currentMetricKey];
    const metricDeviceMap = {
        O2: '储氧罐',
        CH4: '甲烷管廊',
        CO: '燃烧室',
        H2S: '硫化区',
        TVOC: '有机溶剂区',
        Noise: '压缩机组'
    };

    const genTasks = getTaskPool();
    const filteredTasks = state.taskFilter === 'all'
        ? genTasks
        : genTasks.filter(k => k.state === state.taskFilter);

    cont.innerHTML = `
        <div class="task-layout">
            <section class="task-section">
                <div class="section-title">巡检任务列表</div>
                <div id="inspection-task-list" class="task-scroll task-scroll-lg">
                    ${filteredTasks.map((ot) => `
                        <div class="task-mini-row ${ot.tk === state.currentTaskId ? 'active' : ''}" data-task-id="${ot.tk}" data-task-bot="${ot.bot}">
                            <span><b>${ot.name}</b></span><span class="task-mini-meta">${ot.prog}</span>
                        </div>
                    `).join('')}
                </div>
            </section>

            <section class="task-section task-summary">
                <h4 class="epic-name">${t.taskName}</h4>
                <div class="epic-grid">
                    <div class="eg-item"><span class="eg-lbl">任务结构</span><span class="eg-val">${t.type}</span></div>
                    <div class="eg-item"><span class="eg-lbl">责任分区</span><span class="eg-val">${t.region}</span></div>
                    <div class="eg-item"><span class="eg-lbl">作业终端</span><span class="eg-val">${t.bot}</span></div>
                    <div class="eg-item"><span class="eg-lbl">当前阶段</span><span class="eg-val highlight">${t.stage}</span></div>
                </div>
            </section>

            <section class="task-section">
                <div class="section-title">巡检点列表（随任务联动）</div>
                <div id="inspection-point-list" class="task-scroll">
                    ${(hierarchy?.inspectionPoints || []).map((p) => `
                        <div class="task-mini-row ${p.id === state.currentInspectionPointId ? 'active' : ''}" data-point-id="${p.id}">
                            <span><b>${p.name}</b></span><span class="task-mini-meta">${p.progress}</span>
                        </div>
                    `).join('')}
                </div>
            </section>

            <section class="task-section">
                <div class="section-title">监控指标</div>
                <div id="task-metric-list" class="task-metric-grid">
                    ${Object.keys(selectedMetrics).map((k) => `
                        <div class="metric-tile ${k === state.currentMetricKey ? 'active' : ''}" data-metric-key="${k}">
                            <div class="metric-tile-head">
                                <span class="metric-device">${metricDeviceMap[k] || (selectedMonitor?.name || '设备')}</span>
                                <span class="metric-icon">${selectedMetrics[k].icon}</span>
                            </div>
                            <div class="metric-indicator">${selectedMetrics[k].label}</div>
                            <div class="metric-value">${selectedMetrics[k].value}</div>
                        </div>
                    `).join('')}
                </div>
                ${selectedMetric ? `
                    <div class="metric-history">
                        <div class="metric-history-title">${selectedMetric.icon} ${selectedMetric.label} 历史列表</div>
                        <div class="metric-history-grid">
                            ${toMetricHistoryRecords(selectedMetric).map((h) => `
                                <span class="metric-history-row"><span class="metric-history-time">${h.time}</span><b class="safe-txt">${h.value}</b></span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </section>
        </div>
    `;

    // 检查元素是否存在
    const taskProg = document.getElementById('task-prog');
    const taskEta = document.getElementById('task-eta');
    const taskBar = document.getElementById('task-bar');

    if (taskProg) taskProg.innerText = t.prog;
    if (taskEta) taskEta.innerText = t.eta;
    if (taskBar) taskBar.style.width = t.bar;

    cont.querySelectorAll('[data-task-id]').forEach((el) => {
        el.onclick = () => {
            const taskId = el.dataset.taskId;
            if (!taskId || !DATA.tasks[taskId]) return;
            withTaskSelection(taskId, el.dataset.taskBot);
            state.autoplayEnabled = false;
            renderAll();
        };
    });

    cont.querySelectorAll('[data-point-id]').forEach((el) => {
        el.onclick = () => {
            state.currentInspectionPointId = el.dataset.pointId;
            state.currentMonitorPointId = null;
            state.currentMetricKey = null;
            ensureHierarchySelection();
            renderTaskCard();
        };
    });
    cont.querySelectorAll('[data-metric-key]').forEach((el) => {
        el.onclick = () => {
            state.currentMetricKey = el.dataset.metricKey;
            renderTaskCard();
        };
    });
};

const renderEvidence = () => {
    let aimSafe, targetLabel, eviResult, eviClass, bgImg;
    let titleBadge = `实录跟拍`;
    const mock = document.getElementById('evidence-mock');
    const eviRobotEl = document.getElementById('evi-robot');
    const eviDeviceEl = document.getElementById('evi-device');
    const liveTagEl = document.getElementById('live-camera-tag');
    const aimBox = document.getElementById('aim-box');
    const aimStatus = document.getElementById('aim-status');
    const eviResultEl = document.getElementById('evi-result');
    const modalContent = document.getElementById('evi-modal-content');
    const hasMainEvidence = !!(mock && eviRobotEl && eviDeviceEl && liveTagEl && aimBox && aimStatus && eviResultEl);

    if (!hasMainEvidence) {
        if (modalContent) modalContent.style.filter = getFilterStyle(state.currentEvidenceMode);
        document.querySelectorAll('#modal-evi-tabs .e-tab').forEach(tab => {
            if (tab.dataset.mode === state.currentEvidenceMode) tab.classList.add('active');
            else tab.classList.remove('active');
        });
        return;
    }

    if (state.currentAlertId) {
        const a = DATA.alerts.find(x => x.id === state.currentAlertId);
        aimSafe = a.aimSafe; targetLabel = a.targetLabel; eviResult = a.eviResult; eviClass = a.eviClass; bgImg = a.bgImg;
        eviRobotEl.innerText = `${DATA.tasks[a.taskId] ? DATA.tasks[a.taskId].bot : ''} | ${a.time} (历史异常快照)`;
        titleBadge = '证据回查';
    } else {
        const t = DATA.tasks[state.currentTaskId];
        if (!t) return;
        aimSafe = t.aimSafe; targetLabel = t.targetLabel; eviResult = t.eviResult; eviClass = t.eviClass; bgImg = t.bgImg || makeMockImg('Live View', '#152338', '#2f4866');
        eviRobotEl.innerText = `${t.bot} | 同步影像`;
        // if no explicit alert, just show task's nominal target
        targetLabel = t.targetLabel || '广角巡视';
    }

    eviDeviceEl.innerText = state.currentAlertId ? DATA.alerts.find(a => a.id === state.currentAlertId).device : (targetLabel);
    liveTagEl.innerText = titleBadge;

    if (aimSafe) {
        aimBox.style.borderColor = '#EF4444';
        aimBox.querySelector('.target-lbl').innerText = `${targetLabel} [视觉判定锁入]`;
        aimStatus.innerHTML = '<span class="dot safe"></span> 云台对位精准';
        aimStatus.className = 'aim-status safe-txt';
        eviResultEl.innerText = eviResult;
        eviResultEl.className = eviClass;
    } else {
        aimBox.style.borderColor = '#F59E0B';
        aimBox.querySelector('.target-lbl').innerText = `${targetLabel} [尝试自动寻迹]`;
        aimStatus.innerHTML = '<span class="dot danger"></span> 镜头偏离巡检面';
        aimStatus.className = 'aim-status danger-txt';
        eviResultEl.innerText = eviResult;
        eviResultEl.className = eviClass;
    }

    if (bgImg) mock.style.backgroundImage = `url('${bgImg}')`;

    mock.style.filter = getFilterStyle(state.currentEvidenceMode);

    if (modalContent) {
        modalContent.style.backgroundImage = mock.style.backgroundImage;
        modalContent.style.filter = mock.style.filter;
        document.getElementById('modal-device').innerText = eviDeviceEl.innerText;
        document.getElementById('modal-meta').innerText = eviRobotEl.innerText;
        const titleEl = document.getElementById('evi-modal-title');
        if (titleEl) titleEl.innerText = `${eviDeviceEl.innerText} | ${eviRobotEl.innerText}`;
        const thumbsEl = document.getElementById('evi-modal-thumbs');
        if (thumbsEl && bgImg) {
            thumbsEl.innerHTML = `<button class="evi-thumb active"><span class="evi-thumb-img" style="background-image:url('${bgImg}')"></span><span class="evi-thumb-label">主视角</span></button>`;
        }
    }

    document.querySelectorAll('.e-tab').forEach(tab => {
        if (tab.dataset.mode === state.currentEvidenceMode) tab.classList.add('active');
        else tab.classList.remove('active');
    });
};

const renderTimeline = () => {
    const t = DATA.tasks[state.currentTaskId];
    if (!t) return;
    const headerEl = document.getElementById('tl-header');
    const track = document.getElementById('tl-track');
    if (!headerEl || !track) return;

    const bot = t.state === 'running' && DATA.robots.find(r => r.id === t.bot);
    const botStatus = bot && ROBOT_BODY_STATE[robotState(bot)];
    const botStatusColor = { safe: 'safe-txt', warn: 'warn-txt', danger: 'danger-txt', charging: 'dim' };

    const completed = t.state === 'completed';
    const activeNode = completed ? t.timeline.nodes.at(-1) : t.timeline.nodes.find(n => n.status === 'active') || t.timeline.nodes[0];
    const unresolved = DATA.alerts.filter(alert => alert.taskId === state.currentTaskId && isOpenAlert(alert));
    const postActionText = `<span class="${unresolved.length ? 'warn-txt' : 'dim'}">未闭环告警 ${unresolved.length} 起</span>`;

    headerEl.innerHTML = `
        <div id="tl-focus-pivot" style="display:flex; justify-content:space-between; width:100%; cursor:${bot ? 'pointer' : 'default'}; align-items:center;" data-coords="${activeNode.coords.join(',')}">
            <div style="display:flex; align-items:center; gap:16px;">
                <div style="display:flex; flex-direction:column;">
                    <span style="font-weight:bold;">${t.timeline.title}</span>
                    ${bot ? `<span style="font-size:11px; color:var(--text-sub); margin-top:2px;">
                        <span class="${botStatusColor[bot.status]}">${bot.id}</span>
                        <span style="margin:0 8px;">•</span>
                        <span style="color:var(--text-sub);">${botStatus}</span>
                        <span style="margin:0 8px;">•</span>
                        <span style="color:var(--text-sub);">电量: ${bot.battery}%</span>
                    </span>` : ''}
                </div>
            </div>
            <div style="display:flex; align-items:center; gap:20px; font-size:11px;">
                <span>${completed ? '终点' : '目标'}：<span style="color:var(--accent-titan)">${activeNode.name}</span></span>
                ${postActionText}
            </div>
        </div>
    `;

    const pivotEl = document.getElementById('tl-focus-pivot');
    if (pivotEl && bot) {
        pivotEl.onclick = (e) => {
            e.stopPropagation();
            setFocus('robot', bot.id);
        };
    }

    let html = '<div class="f-line"></div>';
    const nodes = t.timeline.nodes.map((n, idx, arr) => ({
        ...n,
        _idx: idx,
        _posValue: n.pos ? Number(String(n.pos).replace('%', '')) : (arr.length <= 1 ? 50 : (idx / (arr.length - 1)) * 100)
    }));
    const activeIdx = Math.max(0, nodes.findIndex((n) => n.status === 'active'));
    const keyIdxSet = new Set([0, nodes.length - 1, Math.max(0, activeIdx - 1), activeIdx, Math.min(nodes.length - 1, activeIdx + 1)]);

    nodes.forEach(node => {
        let pExtra = node.pop ? 'pop-pulse' : '';
        const resClass = { safe: 'safe-txt', danger: 'danger-txt', warn: 'warn-txt' }[node.status] || 'dim';
        let timeClass = (node.status === 'active') ? 'highlight' : (node.status === 'future' ? 'dim' : '');
        let nameClass = (node.status === 'active') ? 'highlight' : (node.status === 'future' ? 'dim' : '');
        let hasRobot = bot && node.status === 'active';
        const isKeyNode = nodes.length <= 5 || keyIdxSet.has(node._idx);
        const isAlertMini = !isKeyNode && (node.status === 'warn' || node.status === 'danger' || !!node.alertId);
        const extraClass = `${hasRobot ? 'has-robot' : ''} ${isKeyNode ? 'key-node' : 'mini-node'} ${isAlertMini ? 'mini-alert' : ''}`;

        html += `
            <div class="f-node ${node.status} ${extraClass}" style="left: ${node._posValue}%; cursor: pointer;" data-coords="${node.coords.join(',')}">
                <div class="f-point ${pExtra}"></div>
                <div class="f-info">
                    <span class="time ${timeClass}">${node.time}</span>
                    <span class="name ${nameClass}">${node.name}</span>
                    <span class="res ${resClass}">${node.res}</span>
                    ${hasRobot ? `<span class="bot-tag" style="font-size:10px; margin-top:2px; padding:2px 6px; border-radius:2px; background:rgba(197,168,123,0.15); color:var(--accent-titan);">${bot.id}</span>` : ''}
                </div>
            </div>
        `;
    });
    track.innerHTML = html;
    if (bot && activeNode?.pos) {
        const robotPosHtml = `
            <div class="tl-robot-pos" style="left:${activeNode.pos}" data-bot-id="${bot.id}" title="点击查看 ${bot.id} 状态">
                <img class="tl-robot-icon" src="safety-dashboard/assets/patrol-car.svg" width="19" height="17" alt="">
                <span class="tl-robot-id">${bot.id}</span>
            </div>
        `;
        track.insertAdjacentHTML('beforeend', robotPosHtml);
        const robotPosEl = track.querySelector('.tl-robot-pos');
        if (robotPosEl) {
            robotPosEl.onclick = (e) => {
                e.stopPropagation();
                setFocus('robot', bot.id, { instantPopup: true });
            };
        }
    }

    track.querySelectorAll('.f-node').forEach(el => {
        el.onclick = (e) => {
            e.stopPropagation();
            const coordsStr = el.dataset.coords;
            setFocus('node', coordsStr);
        };
    });
};

const siteFeatures = () => getSiteFeatures(DATA, INSPECTION_POINT_COORDS);
const updateMapLayers = () => {
    const features = siteFeatures();
    const visible = visibleFeatures(features, state.mapUi);
    const route = state.lastClick.type === 'route' && state.lastClick.id;
    const points = visible.filter(item => item.kind === 'point' && (!route || item.taskId === route));
    const count = document.getElementById('map-counts');
    count.textContent = getLayers(state.mapUi).points
        ? `${points.length} 个巡检点 · ${points.reduce((sum, p) => sum + p.objects.length, 0)} 个巡检对象`
        : state.mapUi.mode === 'work' ? `${visible.filter(f => f.kind === 'work').length} 项作业看护` : '';
    map.update(features, state.mapUi, state.lastClick.id, state.lastClick.waypoint);
};

const classifyRiskCategory = (alert) => {
    if (alert.category) return alert.category;
    const text = `${alert?.defect || ''}${alert?.loc || ''}${alert?.device || ''}`;
    if (/红外|热|温|测温/.test(text)) return 'infrared';
    if (/气|甲烷|硫化氢|co|voc|压力/.test(text.toLowerCase())) return 'gas';
    if (/行为|闯入|门禁/.test(text)) return 'safeBehavior';
    return 'device';
};

const buildBroadcastMessages = () => {
    const msgs = [];
    Object.values(DATA.tasks).forEach((t) => {
        if (t.state !== 'running') return;
        const done = t.timeline?.nodes?.filter((n) => n.status !== 'future').length || 0;
        const total = t.timeline?.nodes?.length || 0;
        msgs.push({ type: 'normal', text: `${t.bot} 正在执行 ${t.taskName}，已完成 ${done}/${total} 点` });
    });
    DATA.alerts.slice(0, 2).forEach((a) => {
        msgs.push({ type: 'alert', alertId: a.id, text: `${a.loc} 发现异常：${a.defect.split('(')[0]}，已置顶风险` });
    });
    return msgs.length ? msgs : [{ type: 'normal', text: '系统运行中，等待巡检任务更新' }];
};

const renderBroadcastPanel = (items) => {
    const pinEl = document.getElementById('broadcast-pin');
    const listEl = document.getElementById('broadcast-list');
    if (!pinEl || !listEl) return;
    const alerts = items.filter((i) => i.type === 'alert');
    const normals = items.filter((i) => i.type !== 'alert');
    pinEl.innerText = alerts[0]?.text || '暂无置顶告警';
    pinEl.style.cursor = alerts[0]?.alertId ? 'pointer' : 'default';
    pinEl.onclick = () => {
        const alertId = alerts[0]?.alertId;
        if (!alertId) return;
        focusAlertPoint(alertId);
    };

    const rolling = normals.length ? normals : [{ type: 'normal', text: '暂无普通播报消息' }];
    const draw = () => {
        const rows = [];
        for (let i = 0; i < 3; i += 1) {
            const cur = rolling[(broadcastTickerIndex + i) % rolling.length];
            rows.push(`<div class="broadcast-row ${cur.type === 'alert' ? 'alert' : ''}">${cur.text}</div>`);
        }
        listEl.innerHTML = rows.join('');
        listEl.classList.remove('slide-up');
        void listEl.offsetWidth;
        listEl.classList.add('slide-up');
    };

    if (broadcastTickerTimer) clearInterval(broadcastTickerTimer);
    broadcastTickerIndex = 0;
    draw();
    broadcastTickerTimer = setInterval(() => {
        if (document.hidden) return;
        broadcastTickerIndex = (broadcastTickerIndex + 1) % rolling.length;
        draw();
    }, 2600);
};

const renderStats = () => {
    const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.innerText = val;
    };
    const totalRobots = DATA.robots.length;
    const totalAlerts = DATA.alerts.length;
    const robotBiz = DATA.robots.reduce((acc, r) => {
        const k = getRobotBizStatus(r);
        acc[k] = (acc[k] || 0) + 1;
        return acc;
    }, { executing: 0, returning: 0, charging: 0, standby: 0, warning: 0 });

    const todayTaskTotal = 26;
    const executedTaskTotal = 184;
    const totalRuntimeHours = 1258;
    setText('total-robots', totalRobots);
    setText('executing-robots', robotBiz.executing);
    setText('charging-robots', robotBiz.charging);
    setText('today-tasks', todayTaskTotal);
    setText('executed-task-total', executedTaskTotal);
    setText('total-alerts', totalAlerts);
    setText('total-runtime', totalRuntimeHours);
    setText('robot-runtime', `${totalRuntimeHours}h`);

    const riskCats = DATA.alerts.reduce((acc, a) => {
        const cat = classifyRiskCategory(a);
        acc[cat] = (acc[cat] || 0) + 1;
        return acc;
    }, { safeBehavior: 0, infrared: 0, gas: 0, device: 0 });
    setText('risk-safe-behavior', riskCats.safeBehavior);
    setText('risk-infrared', riskCats.infrared);
    setText('risk-gas', riskCats.gas);
    setText('risk-device', riskCats.device);

    document.querySelectorAll('[data-risk-cat]').forEach((item) => {
        const cat = item.dataset.riskCat;
        const count = riskCats[cat] || 0;
        item.classList.toggle('has-alert', count > 0);
        item.onclick = (e) => {
            e.stopPropagation();
            const target = DATA.alerts.find((a) => classifyRiskCategory(a) === cat);
            if (target) focusAlertPoint(target.id);
        };
    });

    const msgs = buildBroadcastMessages();
    const topMsgs = [
        msgs.find((m) => m.type === 'normal') || msgs[0],
        msgs.find((m) => m.type === 'alert') || msgs[1] || msgs[0]
    ];
    const topTrack = document.getElementById('message-marquee-track');
    if (topTrack) {
        const htmlMsgs = topMsgs.map((m) => m.type === 'alert' ? `<span class="msg-alert">${m.text}</span>` : `<span>${m.text}</span>`).join('   ｜   ');
        topTrack.innerHTML = `${htmlMsgs}   ｜   ${htmlMsgs}`;
    }
    renderBroadcastPanel(msgs);
};

const getAllInspectionPoints = () => {
    const all = [];
    Object.keys(DATA.taskHierarchy).forEach(tk => {
        const points = DATA.taskHierarchy[tk].inspectionPoints || [];
        points.forEach(p => all.push({ ...p, taskId: tk }));
    });
    return all;
};

const parseMetricValueParts = (raw) => {
    const val = String(raw || '');
    const num = parseFloat(val.replace(/[^\d.]/g, ''));
    const unit = (val.match(/[^\d.\s]+$/) || [''])[0];
    return { num: Number.isNaN(num) ? 0 : num, unit };
};

const buildAttachmentRealtimeCardsHtml = (metrics = {}) => {
    return `<div class="sample-row"><span>检测项</span><span>采集值</span><span>前 3 次最高</span></div>` +
        Object.entries(ENV_METRIC_DEFS).map(([key, def]) => {
            const metric = metrics[key];
            const values = (metric?.history || []).filter(Boolean).map(parseMetricValueParts);
            const maximum = values.length ? Math.max(...values.map(value => value.num)) + values[0].unit : '—';
            return `<div class="sample-row"><span>${def.label}</span><b>${metric?.value || '—'}</b><span>${maximum}</span></div>`;
        }).join('');
};

const computeEnvMetrics = () => {
    const thresholds = {
        O2: { min: 19.5, max: 23.5 },
        CH4: { max: 2.0 },
        CO: { max: 10 },
        H2S: { max: 5 }
    };
    const points = getAllInspectionPoints();
    const agg = { O2: 0, CH4: 0, CO: 0, H2S: 0 };
    points.forEach(p => {
        const monitor = p.monitorPoints?.[0];
        const metrics = monitor?.metrics || {};
        Object.keys(agg).forEach(k => {
            const v = metrics[k]?.value;
            if (!v) return;
            const num = parseFloat(String(v).replace(/[^\d.]/g, ''));
            if (Number.isNaN(num)) return;
            if (k === 'O2') {
                if (num < thresholds.O2.min || num > thresholds.O2.max) agg[k] += 1;
            } else {
                if (num > thresholds[k].max) agg[k] += 1;
            }
        });
    });
    const exceedTotal = Object.values(agg).reduce((s, n) => s + n, 0);
    const score = Math.max(40, 100 - exceedTotal * 8);
    return { agg, score, exceedTotal };
};

const renderLeadershipPanels = () => {
    const points = getAllInspectionPoints();
    const pointTotal = points.length;
    const inspectedPoints = points.filter(p => p.status !== 'pending').length;
    const pointCoverage = pointTotal ? Math.round(inspectedPoints / pointTotal * 100) : 0;

    const totalRobots = DATA.robots.length;
    const robotBiz = DATA.robots.reduce((acc, r) => {
        const k = getRobotBizStatus(r);
        acc[k] = (acc[k] || 0) + 1;
        return acc;
    }, { executing: 0, returning: 0, charging: 0, standby: 0, warning: 0 });
    const returningCount = robotBiz.returning;
    const onTaskCount = robotBiz.executing;
    const totalMileage = 18650; // POC: 累计行驶里程（km）
    const todayMileage = 286;   // POC: 今日行驶里程（km）
    const inspectionTotalMileage = 326; // POC: 已巡检里程（km）
    const tempTaskCount = 3;
    const inspectionPointTimes = inspectedPoints * 3 + 8;

    const env = computeEnvMetrics();

    const planSummary = document.getElementById('plan-summary-cards');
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
          <div class="summary-item"><span class="s-label">巡检点次</span><span class="s-val">${taskCount}</span><span class="s-meta">今日累计</span></div>
          <div class="summary-item"><span class="s-label">已巡检里程</span><span class="s-val">${inspectionTotalMileage}km</span><span class="s-meta">巡检里程</span></div>
          <div class="summary-item"><span class="s-label">覆盖率</span><span class="s-val">${pointCoverage}%</span><span class="s-meta">当日覆盖</span></div>
          <div class="summary-item"><span class="s-label">检测项</span><span class="s-val">${detectionItemCount}</span><span class="s-meta">检测项数量</span></div>
          <div class="summary-item"><span class="s-label">设施设备数</span><span class="s-val">${facilities}</span><span class="s-meta">纳管设备</span></div>
          <div class="summary-item"><span class="s-label">异常数</span><span class="s-val">${anomalies}</span><span class="s-meta">待跟踪项</span></div>
        `;
    }

    const robotSummary = document.getElementById('robot-summary-cards');
    if (robotSummary) {
        const avgSpeed = Math.max(6, robotBiz.executing * 2 + robotBiz.returning);
        robotSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">执行中 / 返航中</span><span class="s-val">${onTaskCount}/${returningCount}</span><span class="s-meta">当前状态</span></div>
          <div class="summary-item"><span class="s-label">充电中</span><span class="s-val">${robotBiz.charging}</span><span class="s-meta">充电状态</span></div>
          <div class="summary-item"><span class="s-label">临时任务</span><span class="s-val">${tempTaskCount}</span><span class="s-meta">临时插单</span></div>
          <div class="summary-item"><span class="s-label">机器人总数</span><span class="s-val">${totalRobots}</span><span class="s-meta">在册机器人</span></div>
          <div class="summary-item"><span class="s-label">今日里程</span><span class="s-val">${todayMileage}km</span><span class="s-meta">总里程 ${totalMileage} km</span></div>
          <div class="summary-item"><span class="s-label">平均时速</span><span class="s-val">${avgSpeed}km/h</span><span class="s-meta">当日均值</span></div>
        `;
    }
    const attachmentGasSummary = document.getElementById('attachment-gas-cards');
    if (attachmentGasSummary) {
        const gas = ATTACHMENT_SUMMARY_BASE.gasSensors;
        attachmentGasSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">气体传感器总数</span><span class="s-val">${gas.total}</span><span class="s-meta">总数</span></div>
          <div class="summary-item"><span class="s-label">传感器正常</span><span class="s-val">${gas.normal}</span><span class="s-meta">正常</span></div>
          <div class="summary-item"><span class="s-label">传感器异常</span><span class="s-val">${gas.offline}</span><span class="s-meta">已掉线</span></div>
        `;
    }
    const attachmentGimbalSummary = document.getElementById('attachment-gimbal-cards');
    if (attachmentGimbalSummary) {
        const gimbal = ATTACHMENT_SUMMARY_BASE.gimbals;
        attachmentGimbalSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">云台总数</span><span class="s-val">${gimbal.total}</span><span class="s-meta">总数</span></div>
          <div class="summary-item"><span class="s-label">云台正常</span><span class="s-val">${gimbal.normal}</span><span class="s-meta">正常</span></div>
          <div class="summary-item"><span class="s-label">云台异常</span><span class="s-val">${gimbal.offline}</span><span class="s-meta">已掉线</span></div>
        `;
    }
    const facilitySummary = document.getElementById('facility-summary-cards');
    if (facilitySummary) {
        const typed = [
            { name: '温度计', count: 12, risk: 0 },
            { name: '直流阀', count: 28, risk: 0 },
            { name: '交流柜', count: 16, risk: 0 },
            { name: 'AP设备', count: 9, risk: 0 }
        ];
        const total = typed.reduce((s, t) => s + t.count, 0);
        const totalEl = document.getElementById('facility-total');
        if (totalEl) totalEl.innerText = total;
        facilitySummary.innerHTML = typed.map((it) => `
         <div class="summary-item"><span class="s-label">${it.name}</span><span class="s-val">${it.count}</span><span class="s-meta">异常 ${it.risk} </span></div>
        `).join('');
    }

    const envSummary = document.getElementById('env-summary-cards');
    if (envSummary) {
        if (!state.envRealtimePointList?.length) {
            state.envRealtimePointList = points;
        }
        const focusPoint = state.envRealtimePointList[state.envFocusPointIndex % state.envRealtimePointList.length] || points[0];
        const focusMetrics = focusPoint?.monitorPoints?.[0]?.metrics || {};
        const metricKeys = Object.keys(ENV_METRIC_DEFS);
        const parseNum = (raw) => {
            const num = parseFloat(String(raw || '').replace(/[^\d.]/g, ''));
            return Number.isNaN(num) ? 0 : num;
        };
        envSummary.innerHTML = metricKeys.map((key) => {
            const machine = Math.max(0, (env.agg[key] || 0) + (key === 'CO' ? 1 : 0));
            const remote = Math.max(0, (env.agg[key] || 0) + 2);
            const maxVal = parseNum(focusMetrics[key]?.value || 0);
            return `
          <div class="env-rt-card clickable" data-env-metric="${key}">
            <div class="env-rt-title">${ENV_METRIC_DEFS[key].label}</div>
            <div class="env-rt-minis">
              <div class="env-rt-mini"><span>机器</span><b>${machine}</b></div>
              <div class="env-rt-mini"><span>远端</span><b>${remote}</b></div>
            </div>
            <div class="env-rt-max"><span>最大值</span><b>${maxVal}</b></div>
          </div>`;
        }).join('');
        envSummary.classList.remove('slide-in');
        void envSummary.offsetWidth;
        envSummary.classList.add('slide-in');
        envSummary.querySelectorAll('[data-env-metric]').forEach((item) => {
            item.onclick = (e) => {
                e.stopPropagation();
                openEnvMetricModal(item.dataset.envMetric);
            };
        });
        const focusPointEl = document.getElementById('env-focus-point');
        if (focusPointEl) {
            focusPointEl.innerText = focusPoint?.name || '--';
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

const detailOverlay = document.getElementById('alert-modal');
const detailBody = document.getElementById('alert-modal-body');
const detailClose = document.getElementById('alert-modal-close');
let previousFocus = null;

const closeDetail = () => {
    detailOverlay.style.display = 'none';
    document.getElementById('app').inert = false;
    document.getElementById('map-info-popup').inert = false;
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    previousFocus = null;
};

const showDetail = (title, description, content, kind = 'metric') => {
    detailOverlay.dataset.kind = kind;
    if (detailOverlay.style.display !== 'flex') previousFocus = document.activeElement;
    document.getElementById('detail-title').textContent = title;
    detailBody.innerHTML = `<p class="detail-description">${description}</p>${content || '<div class="empty-message">暂无记录</div>'}`;
    detailBody.scrollTop = 0;
    document.getElementById('app').inert = true;
    document.getElementById('map-info-popup').inert = true;
    detailOverlay.style.display = 'flex';
    detailClose.focus({ preventScroll: true });
};

const detailRow = (label, meta, stateLabel, target) => `
    <button type="button" class="detail-row" data-locate="${target || ''}" ${target ? '' : 'disabled'}>
      <span><strong>${label}</strong><span>${meta}</span></span><b>${stateLabel} ${target ? '›' : ''}</b>
    </button>`;
const detailFields = fields => `<dl class="detail-fields">${fields.map(([name, value]) =>
    `<div><dt>${name}</dt><dd>${value || '暂无记录'}</dd></div>`).join('')}</dl>`;

const renderAlertPreview = views => {
    const frame = detailBody.querySelector('.alert-frame');
    const caption = detailBody.querySelector('.alert-preview figcaption');
    const selectView = view => {
        state.alertView = view.mode;
        caption.querySelectorAll('button').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.alertView === state.alertView));
        });
        const loading = document.createTextNode('影像加载中…');
        const image = new Image();
        image.onload = () => loading.remove();
        image.alt = `${state.currentAlertId} · ${view.label}演示影像`;
        image.dataset.mode = view.mode;
        image.onerror = () => {
            if (image.parentNode !== frame) return;
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.textContent = '重新加载';
            retry.onclick = () => selectView(view);
            frame.replaceChildren('演示影像加载失败', retry);
        };
        frame.replaceChildren(loading, image);
        image.src = view.src;
    };
    if (views.length > 1) {
        const controls = document.createElement('div');
        controls.setAttribute('role', 'group');
        controls.setAttribute('aria-label', '影像类型');
        views.forEach(view => {
            const button = document.createElement('button');
            button.type = 'button';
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

const alertSource = alert => alert.source || (alert.taskId ? '边巡边检' : '其他');

const showAlertModal = alert => {
    const task = DATA.tasks[alert.taskId];
    const check = getMetrics().quality.due.find(check => check.target === alert.id);
    const evidenceState = check?.outcome === 'valid' ? `已留存 · ${check.latest.evidence}（演示）`
        : check?.outcome === 'blocked' ? '无有效读数，待补检' : '证据待核验';
    const views = check?.outcome === 'valid' ? [
        { mode: 'thermal', label: '热成像', src: alert.thermalImg },
        { mode: 'optical', label: '可见光', src: alert.bgImg }
    ].filter(view => view.src) : [];
    const reason = check?.outcome === 'blocked' ? check.latest.reason || '采集失败，待补检'
        : check?.outcome === 'valid' ? '本次记录未附影像' : '证据待核验';
    const preview = !task ? '' : views.length ? `
        <figure class="alert-preview">
          <div class="alert-frame" aria-live="polite"></div>
          <figcaption><span>演示影像 · 仅作示意</span></figcaption>
        </figure>` : `<p class="alert-missing">暂无有效影像　·　${reason}</p>`;
    const status = `<strong class="alert-severity ${alert.level}">${ALARM_LEVEL_LABEL[alert.level] || '待核'}</strong>
        <span>${alert.state}</span><span>${alert.id}</span><time>${DATA.snapshot.date} ${alert.time}</time>`;
    showDetail(alert.defect, status, `
        <div class="alert-detail">
          ${preview}
          <div class="alert-record">
            ${detailFields([
                ['设备与位置', `${alert.device} · ${alert.loc}`],
                ['告警来源', alertSource(alert)],
                ...(task ? [['巡检任务', `${task.bot} · ${task.taskName}`], ['检查项', check?.name]] : []),
                ['本次记录', alert.eviResult],
                ['上次记录', `${alert.lastTime} · ${alert.lastResult}`],
                ...(task ? [['证据状态', evidenceState]] : [])
            ])}
            <div class="alert-assignment">${detailFields([
                ['责任班组', alert.owner || '待分派'], ['下一步', alert.next]
            ])}</div>
          </div>
        </div>
        <div class="detail-actions">
          ${projectSite(alert.coords, false) ? '<button type="button" data-location-only>查看告警位置</button>' : ''}
          ${task ? `<button type="button" data-locate="${alert.taskId}">查看巡检路线</button>` : ''}
        </div>`, views.length ? 'alert' : 'alert-empty');
    state.alertView = null;
    if (views.length) renderAlertPreview(views);
};

const showAlertList = category => {
    const { open, critical } = getMetrics().alerts;
    const alerts = category === 'critical' ? critical : open;
    const title = category === 'critical' ? '未闭环严重告警' : '全部未闭环告警';
    showDetail(title, `共 ${alerts.length} 起，包含已发单但尚未关闭的告警。`,
        alerts.map(alert => detailRow(`${alert.time}　${alert.defect}`,
            `${alertSource(alert)} · ${alert.device} · ${alert.owner || '待分派'}`, `${ALARM_LEVEL_LABEL[alert.level]} · ${alert.state}`, alert.id)).join(''));
};

const showSampleDetail = (id, system) => {
    const unit = DATA.businessOntology.units.find(unit => unit.id === id);
    const item = unit.comparisons.find(item => item.system === system);
    const result = compareSamples(item);
    const reading = sample => sample && Number.isFinite(sample.value)
        ? `${formatNumber(sample.value, item.precision)} ${sample.unit || '单位待核'} · ${sample.time || '时间未知'} · ${sample.quality === 'valid' ? '有效' : '待复核'}` : '暂无数据';
    showDetail(`${unit.name} · ${item.metric}`, '演示数据，现场系统映射和报警阈值尚未确认。偏差仅供对照。', detailFields([
        [`远端 · ${system}`, reading(item.remote)], ['机器人采集', reading(item.robot)],
        ['偏差（机器人减远端）', result.reason || `${formatDelta(item)} ${result.unit}`],
        ['装置设备', unit.objects.map(o => `${o.name} ${o.count} 台`).join(' · ')]
    ]));
};

const showMetricDetail = key => {
    const { quality, guards, fleet } = getMetrics();
    if (key === 'alerts') return showAlertList();
    if (key === 'critical') return showAlertList('critical');
    if (key === 'quality' || key === 'gaps') {
        const checks = quality.due.filter(check => key === 'quality' || check.outcome !== 'valid');
        const summary = `截至 ${DATA.snapshot.time}，应检 ${quality.due.length} 项，有效 ${quality.valid} 项。检出异常且证据有效的检查也计入有效巡检。`;
        showDetail(key === 'quality' ? '有效巡检率 · 到期明细' : '巡检缺口 · 待核与补检', summary,
            checks.map(check => {
                const schedule = DATA.patrolSchedules.find(item => item.id === check.scheduleId);
                const outcome = check.outcome;
                const note = { missed: '到期无执行记录，需补检', blocked: check.latest?.reason, valid: check.latest?.evidence, unknown: '记录不完整，待核验' }[outcome];
                return detailRow(`${check.name} · ${check.due} 到期`, `${schedule?.robotId || '待分配'} · ${note}`, CHECK_LABEL[outcome], check.target);
            }).join(''));
    } else if (key === 'patrols') {
        const schedules = DATA.patrolSchedules;
        const unassigned = schedules.filter(item => item.state === 'pending' && !item.robotId).length;
        const byType = ['四轮', '挂轨'].map(type => {
            const group = schedules.filter(item => item.type === type);
            const counts = Object.entries(PATROL_STATUS).map(([state, label]) =>
                `${label} ${group.filter(item => item.state === state).length}`);
            return `${type} ${group.length} 项（${counts.join('、')}）`;
        });
        showDetail('巡检任务 · 当日排期', `${byType.join('，')}。待分配 ${unassigned} 项。点击带有箭头的任务查看路线。`,
            schedules.map(item => detailRow(`${item.id} · ${item.name}`, `${item.type} · ${item.window} · ${item.robotId || '待分配'}`,
                PATROL_STATUS[item.state] || '待核', item.taskId)).join(''));
    } else if (key === 'guards') {
        showDetail('作业看护 · 当日排期', `${guards.permits} 张作业票，${guards.tasks} 项任务，已启动 ${guards.executions} 次执行。跟随巡检共用执行车辆。`,
            DATA.workTickets.map(task => detailRow(`${task.name} · ${task.areaName}`,
                `${task.ticketNo} · ${task.window} · ${task.robotId || '待分配'}`, WORK_STATUS[task.state] || '待核', task.id)).join(''));
    } else if (key === 'fleet') {
        showDetail('可调度机器人 · 调度状态', `可立即调度 ${fleet.ready} 台。仅统计在线待机、无任务占用且已确认可调度的机器人。`,
            DATA.robots.map(robot => detailRow(`${robot.id} · ${robot.robotType}`,
                `${robot.online === true ? '在线' : robot.online === false ? '离线' : '未上报'} · ${DATA.tasks[robot.taskId]?.taskName || robot.task || '暂无任务'}`,
                ROBOT_BODY_STATE[robotState(robot)], robot.id)).join(''));
    }
};

// Detail views are read-only. The selected row leads back to the corresponding map feature.
document.getElementById('app').addEventListener('click', event => {
    const button = event.target.closest('[data-detail], .side-alert[data-alert]');
    if (button?.dataset.detail) showMetricDetail(button.dataset.detail);
    if (button?.dataset.alert) locateFeature(button.dataset.alert);
});
detailBody.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-location-only')) closeDetail();
    if (button.dataset.locate) {
        closeDetail();
        locateFeature(button.dataset.locate);
    }
});
detailClose.onclick = closeDetail;
detailOverlay.onclick = event => { if (event.target === detailOverlay) closeDetail(); };

const confirmAlert = (alertId) => {
    const alt = DATA.alerts.find(a => a.id === alertId);
    if (alt) {
        state.lastAlertAction = {
            alertId: alt.id,
            prevState: alt.state,
            prevLevel: alt.level
        };
        alt.state = '已发单处置';
        renderAll();
        document.getElementById('alert-modal').style.display = 'none';
    }
};
const showAlertDetailOnly = (alertId) => {
    const alt = DATA.alerts.find(a => a.id === alertId);
    if (!alt) return;
    state.currentAlertId = alertId;
    document.getElementById('top-context').innerText = `告警详情查看: ${alertId}`;
};
window.showAlertDetailOnly = showAlertDetailOnly;

const clearAlert = (alertId) => {
    const alt = DATA.alerts.find(a => a.id === alertId);
    if (alt) {
        state.lastAlertAction = {
            alertId: alt.id,
            prevState: alt.state,
            prevLevel: alt.level
        };
        alt.state = '现场已查无异常';
        alt.level = 'safe';
        renderAll();
        document.getElementById('alert-modal').style.display = 'none';
    }
};

const formatShortDate = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const initLeadershipDateFilter = () => {
    const startEl = document.getElementById('leadership-start-date');
    const endEl = document.getElementById('leadership-end-date');
    if (!startEl || !endEl) return;

    const today = formatShortDate(new Date());
    startEl.value = today;
    endEl.value = today;
    startEl.max = today;
    endEl.max = today;

    startEl.addEventListener('change', () => {
        if (startEl.value && endEl.value && startEl.value > endEl.value) {
            endEl.value = startEl.value;
        }
        renderLeadershipPanels();
    });

    endEl.addEventListener('change', () => {
        if (startEl.value && endEl.value && endEl.value < startEl.value) {
            startEl.value = endEl.value;
        }
        renderLeadershipPanels();
    });
};

const generateEnvMetricHistory = (metricKey, days) => {
    const env = computeEnvMetrics();
    const base = env.agg[metricKey] || 0;
    const code = metricKey.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
    const rows = [];
    for (let i = 0; i < days; i++) {
        const dt = new Date();
        dt.setDate(dt.getDate() - i);
        const delta = ((i + code) % 5) - 2;
        const periodicBump = days === 30 && i % 9 === 0 ? 1 : 0;
        const value = Math.max(0, base + delta + periodicBump);
        rows.push({ date: formatShortDate(dt), value });
    }
    return rows;
};

const renderEnvMetricHistory = () => {
    const metricKey = state.envMetricPopupKey;
    const days = state.envHistoryRange;
    const metricDef = ENV_METRIC_DEFS[metricKey];
    const modalTitle = document.getElementById('env-modal-title');
    const valueLabel = document.getElementById('env-modal-value-label');
    const listEl = document.getElementById('env-modal-history');
    if (!modalTitle || !valueLabel || !listEl || !metricDef) return;

    modalTitle.innerText = `${metricDef.label} 历史数据（近${days}天）`;
    valueLabel.innerText = `超阈点位(${metricDef.unit})`;
    const rows = generateEnvMetricHistory(metricKey, days);
    listEl.innerHTML = rows.map((row) => `
      <div class="env-history-row">
        <span class="date">${row.date}</span>
        <span class="value">${row.value}</span>
      </div>
    `).join('');

    document.querySelectorAll('.env-range-btn').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.range) === days);
    });
};

const openEnvMetricModal = (metricKey) => {
    if (!ENV_METRIC_DEFS[metricKey]) return;
    state.envMetricPopupKey = metricKey;
    state.envHistoryRange = state.envHistoryRange || 7;
    renderEnvMetricHistory();
    const modal = document.getElementById('env-metric-modal');
    if (modal) modal.style.display = 'flex';
};

// ==== Command-center panels ====
// Follows docs/dashboard-direction.md: 01 机器人 / 02 巡检任务（四轮·挂轨） /
// 03 作业看护 / 04 装置情况。全站告警统一进入悬浮窗。
const ROBOT_BODY_STATE = {
    executing: '执行中', returning: '返航中', charging: '充电中', fault: '故障',
    standby: '待机', offline: '离线', unknown: '未上报'
};
const ALARM_LEVEL_LABEL = { danger: '严重', warn: '警告', info: '提示' };
const CHECK_LABEL = { valid: '有效', missed: '漏检', blocked: '不可检', unknown: '待核' };

const getMetrics = () => ({
    alerts: alertSummary(DATA.alerts),
    quality: inspectionQuality(DATA.inspectionChecks, DATA.snapshot.time),
    guards: guardSummary(DATA.workTickets),
    fleet: fleetSummary(DATA.robots, DATA.workTickets, DATA.patrolSchedules)
});

const renderRobotStatus = ({ fleet }) => {
    const robots = DATA.robots;
    const distance = read => robots.length && robots.every(robot => Number.isFinite(read(robot)))
        ? robots.reduce((sum, robot) => sum + read(robot), 0).toLocaleString('en-US') + ' km' : '—';
    document.getElementById('fleet-total').innerHTML = `
      <span>在线 <b>${fleet.online} / ${robots.length}</b></span>
      <span>执行中 <b>${fleet.executing}</b></span>
      <span>可调度 <b>${fleet.ready}</b> ›</span>`;
    document.getElementById('robot-stats').innerHTML = `
        <span>今日里程 <b>${distance(r => r.dayKm)}</b></span>
        <span>累计 <b>${distance(r => ROBOT_MILEAGE_KM[r.id])}</b></span>`;
};

const renderGuardCalendar = () => {
    const schedule = nearbySchedule(DATA.snapshot.time, [
        ...DATA.patrolSchedules.map(p => ({ ...p, kind: 'patrol', label: '巡检', target: p.taskId })),
        ...DATA.workTickets.filter(w => w.scheduled).map(w => ({
            ...w, kind: 'guard', label: '看护', target: w.id, shared: w.method === 'daily'
        })),
        ...DATA.chargingSchedules.map(c => ({ ...c, kind: 'charge', label: '充电', target: c.dockId, name: c.dockId }))
    ]);
    const host = document.getElementById('guard-calendar');
    if (!schedule || !DATA.robots.length) {
        host.innerHTML = `<div class="empty-message">${schedule ? '暂无机器人' : '快照时间无效'}</div>`;
        return;
    }
    const { now, first, last, entries } = schedule;
    const percent = minutes => (minutes - first) / (last - first) * 100;
    const ticks = [];
    for (let time = first; time <= last; time += 60) {
        ticks.push(`<span style="left:${percent(time)}%">${pad2(time / 60)} 时</span>`);
    }
    host.innerHTML = `
      <div class="gc-axis"><span>车号</span><div class="gc-ticks">${ticks.join('')}</div></div>
      <div class="gc-rows">${DATA.robots.map(robot => {
        const charge = batteryPercent(robot.battery);
        const status = ROBOT_BODY_STATE[robotState(robot)];
        const battery = charge === null ? '电量未上报' : `电量 ${charge}%`;
        const events = groupRobotSchedule(entries, robot.id);
        const blocks = events.map(entry => {
            const label = `${robot.id} · ${entry.window} · ${entry.shared ? '跟随巡检看护' : entry.label} · ${entry.name}`;
            const width = percent(entry.end) - percent(entry.start);
            const active = entry.start <= now && now < entry.end;
            const shortLabel = entry.kind === 'guard' ? '护' : entry.label[0];
            const action = entry.target ? `data-feature-id="${entry.target}"` : 'data-detail="patrols"';
            const insets = entry.guards.map(guard => {
                const description = `${robot.id} · ${guard.window} · 跟随巡检看护 · ${guard.name}`;
                const current = guard.start <= now && now < guard.end;
                return `<button class="gc-inset" data-feature-id="${guard.target}" aria-current="${current ? 'time' : 'false'}"
                    title="${description}" aria-label="${description}">看护</button>`;
            }).join('');
            return `<div class="gc-block${insets ? ' has-guard' : ''}" style="left:${percent(entry.start)}%;width:${width}%">
                <button class="gc-task gc-${entry.kind}" aria-current="${active ? 'time' : 'false'}" ${action} title="${label}" aria-label="${label}">
                    ${width < 8 ? '' : width < 13 ? shortLabel : entry.label}</button>
                ${insets ? `<span class="gc-insets" role="group" aria-label="随行任务">${insets}</span>` : ''}
            </div>`;
        });
        return `<div class="gc-row">
          <button class="gc-robot" style="--charge:${charge ?? 0}%" data-feature-id="${robot.id}" title="${robot.robotType} · ${status} · ${battery}" aria-label="${robot.id} · ${status} · ${battery}">
            <b>${robot.id}</b><span>${charge === null ? '—' : charge + '%'}</span>
          </button>
          <div class="gc-track">${blocks.join('') || '<span>暂无排期</span>'}</div>
        </div>`;
    }).join('')}
        <div class="gc-grid" aria-hidden="true">${ticks.join('')}<i class="gc-now" style="left:${percent(now)}%" title="快照 ${DATA.snapshot.time}"></i></div>
      </div>`;
};

// One arc per outcome. Only due checks contribute to the denominator.
const renderQuality = quality => {
    const due = quality.due.length;
    let offset = 0;
    const arcs = [];
    const labels = [];
    for (const [key, label] of Object.entries(CHECK_LABEL)) {
        const count = quality[key];
        if (key === 'unknown' && !count) continue;
        if (count && due) {
            const share = count / due * 100;
            arcs.push(`<circle class="quality-${key}" cx="60" cy="60" r="52" pathLength="100"
                stroke-dasharray="${share} 100" stroke-dashoffset="-${offset}"/>`);
            offset += share;
        }
        labels.push(`<span class="quality-${key}">${label}<b>${count}</b></span>`);
    }
    document.getElementById('inspection-summary').innerHTML = `
      <button class="quality-ring" data-detail="quality" title="查看到期检查项">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/>${arcs.join('')}</svg>
        <b>${quality.rate === null ? '—' : quality.rate + '%'}</b>有效巡检率
      </button>
      <div class="quality-labels">
        <div>到期 <b>${due}</b> 项</div>
        <div class="quality-breakdown">${labels.join('')}</div>
        <button class="detail-link" data-detail="gaps">待补检与核验 ${due - quality.valid} 项 ›</button>
      </div>`;
};

const renderPatrolDeck = ({ quality }) => {
    renderQuality(quality);
    const schedules = DATA.patrolSchedules;
    const running = schedules.filter(p => p.state === 'running');
    const pending = schedules.filter(p => p.state === 'pending');
    const completed = schedules.filter(p => p.state === 'completed');
    const unassigned = pending.filter(p => !p.robotId).length;
    document.getElementById('patrol-totals').textContent = `当日 ${schedules.length} 项${unassigned ? ` · 待分配 ${unassigned}` : ''} ›`;
    document.getElementById('patrol-status').innerHTML = `
      <span>执行中 <b>${running.length}</b></span><span>待执行 <b>${pending.length}</b></span><span>已完成 <b>${completed.length}</b></span>`;
    const routes = [...running, ...completed].filter(p => DATA.tasks[p.taskId]);
    document.getElementById('patrol-cols').innerHTML = routes.map(p => {
        const points = DATA.taskHierarchy[p.taskId]?.inspectionPoints || [];
        const progress = DATA.tasks[p.taskId]?.prog;
        const reached = points.filter(point => point.reached).length;
        const value = progress ? `${reached} / ${points.length} 点` : '进度待核';
        return `<button class="pd-row" data-state="${p.state}" data-feature-id="${p.taskId}" data-patrol-task="${p.taskId}" title="${p.name} · 已到 ${value}">
            <span class="pd-type">${p.type}</span><strong>${p.name}</strong><span class="pd-count">${p.state === 'completed' ? '已完成' : value}</span>
            <span class="pd-progress"><i style="width:${progress || '0%'}"></i></span>
        </button>`;
    }).join('') || '<div class="empty-message">暂无巡检路线</div>';
};

const renderGuardTasks = ({ guards }) => {
    const tickets = DATA.workTickets;
    const active = tickets.find(t => t.state === 'paused') || tickets.find(t => t.state === 'guarding');
    document.getElementById('guard-total').textContent = `${guards.permits} 张票 · ${guards.executions} 次执行 ›`;
    const states = { ...WORK_STATUS, unknown: '待核' };
    document.getElementById('guard-summary').innerHTML = Object.entries(states)
        .filter(([key]) => guards[key] || ['guarding', 'pending', 'completed'].includes(key))
        .map(([key, label]) => `<button data-detail="guards" class="guard-${key}">${label}<b>${guards[key]}</b></button>`).join('');
    const host = document.getElementById('guard-active');
    if (!active) {
        host.innerHTML = '<div class="empty-message">当前没有进行中的看护</div>';
        return;
    }
    const execution = active.executions?.at(-1);
    const method = active.method === 'daily' ? `跟随 ${active.linkedTaskId || '待关联巡检'}` : '指定看护';
    host.innerHTML = `<button data-feature-id="${active.id}" class="guard-job guard-${active.state}">
      <span><strong>${active.name}</strong>${active.areaName}<b>${active.state === 'guarding' ? '正在看护' : WORK_STATUS[active.state]} ›</b></span>
      <span>${active.robotId || '待分配'} · ${method}<time>${active.window || '未排期'}</time></span>
      <span class="guard-record">${execution?.verification || '待核验'}<i></i>${execution?.evidence || '暂无留证'}</span>
    </button>`;
};

document.getElementById('operations').addEventListener('click', event => {
    const button = event.target.closest('[data-feature-id]');
    if (button) locateFeature(button.dataset.featureId);
});

const ALERT_PAGE_SIZE = 3;
const getAlertPageCount = () => Math.max(1, document.querySelectorAll('#side-inspect-list .alert-page').length);

const syncAlertCarouselUi = () => {
    const pager = document.getElementById('side-inspect-pager');
    if (!pager) return;
    const count = getAlertPageCount();
    const page = Math.min(Math.max(state.alertCarouselPage, 0), count - 1);
    state.alertCarouselPage = page;
    pager.querySelectorAll('[data-alert-page]').forEach((dot, index) => {
        dot.classList.toggle('is-active', index === page);
        dot.setAttribute('aria-current', index === page ? 'true' : 'false');
    });
    const label = pager.querySelector('.sap-count');
    if (label) label.textContent = `${page + 1} / ${count}`;
};

const goAlertPage = (page, { smooth = true } = {}) => {
    const listEl = document.getElementById('side-inspect-list');
    if (!listEl) return;
    const items = listEl.querySelectorAll('.alert-page');
    const count = getAlertPageCount();
    if (!items.length) return;
    const next = ((page % count) + count) % count;
    const target = items[next];
    const top = Math.max(0, target.offsetTop - items[0].offsetTop);
    state.alertCarouselPage = next;
    listEl.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    syncAlertCarouselUi();
};

const initAlertCarousel = () => {
    const listEl = document.getElementById('side-inspect-list');
    if (!listEl) return;
    let scrollFrame = 0;
    listEl.addEventListener('scroll', () => {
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
    const markInteraction = () => { state.alertCarouselPauseUntil = Date.now() + 8000; };
    listEl.addEventListener('wheel', markInteraction, { passive: true });
    listEl.addEventListener('touchstart', markInteraction, { passive: true });
    listEl.addEventListener('pointerdown', markInteraction, { passive: true });
    const panel = listEl.closest('.side-alerts-panel');
    panel.addEventListener('pointerdown', markInteraction, { passive: true });
    panel.addEventListener('pointerenter', () => { state.alertCarouselHover = true; });
    panel.addEventListener('pointerleave', () => {
        state.alertCarouselHover = false;
        state.alertCarouselPauseUntil = Math.max(state.alertCarouselPauseUntil, Date.now() + 2500);
    });
    listEl.addEventListener('focus', markInteraction);
    listEl.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown' || event.key === 'PageDown') {
            event.preventDefault();
            goAlertPage(state.alertCarouselPage + 1);
            markInteraction();
        } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
            event.preventDefault();
            goAlertPage(state.alertCarouselPage - 1);
            markInteraction();
        }
    });
    if (alertCarouselTimer) clearInterval(alertCarouselTimer);
    alertCarouselTimer = setInterval(() => {
        if (alertTray.hidden || document.hidden || state.alertCarouselPaused || state.alertCarouselHover || Date.now() < state.alertCarouselPauseUntil) return;
        if (listEl.contains(document.activeElement) || detailOverlay.style.display === 'flex') return;
        if (getAlertPageCount() <= 1) return;
        goAlertPage(state.alertCarouselPage + 1);
    }, 5000);
};

const alertTray = document.getElementById('alert-tray');
const alertToggle = document.getElementById('alert-toggle');
function toggleAlerts(open) {
    state.trayOpen = open;
    alertTray.hidden = !open;
    alertToggle.setAttribute('aria-expanded', String(open));
    alertToggle.setAttribute('aria-label', open ? '收起全部告警' : '展开全部告警');
    state.alertCarouselHover = false;
    if (open) {
        openPopover();
        closeMapPopup();
        goAlertPage(state.alertCarouselPage, { smooth: false });
        document.getElementById('close-tray').focus({ preventScroll: true });
    } else if (alertTray.contains(document.activeElement)) alertToggle.focus({ preventScroll: true });
}
alertToggle.onclick = () => toggleAlerts(!state.trayOpen);
document.getElementById('close-tray').onclick = () => toggleAlerts(false);
const alertRow = alert => {
    const critical = alert.level === 'danger';
    return `
      <button type="button" class="side-alert is-${alert.level}${state.currentAlertId === alert.id ? ' selected' : ''}" data-alert="${alert.id}" title="${alert.device} · ${alert.owner || '待分派'} · ${alert.state || '状态待核'}">
        <span class="sa-top"><span class="sa-level">${ALARM_LEVEL_LABEL[alert.level] || '待核'}</span><strong>${alert.defect}</strong><time>${alert.time}</time></span>
        ${critical ? `<span class="sa-meta"><span>${alertSource(alert)} · ${alert.loc || alert.device} · ${alert.owner || '待分派'}</span><b>${alert.state || '状态待核'}</b></span>
        <span class="sa-next">${alert.next || '待明确下一步'}</span>` : `<span class="sa-source">${alertSource(alert)} · ${alert.loc || alert.device}</span>`}
      </button>`;
};

const renderAlertBubble = ({ alerts }) => {
    const listEl = document.getElementById('side-inspect-list');
    const pager = document.getElementById('side-inspect-pager');
    const pinned = document.getElementById('critical-alerts');
    const { critical, others, open } = alerts;
    const lead = document.getElementById('alert-lead');
    const first = open[0];
    lead.disabled = !first;
    lead.dataset.alert = first?.id || '';
    lead.dataset.level = first?.level || 'empty';
    lead.innerHTML = first ? `<span>${critical.length ? `严重 ${critical.length} 起` : ALARM_LEVEL_LABEL[first.level]}</span>
        <strong>${first.defect}</strong><time>${first.time}</time>` : '暂无未闭环告警';
    alertToggle.innerHTML = `全部告警 <b>${open.length}</b><i></i>`;
    document.getElementById('side-inspect-summary').textContent = `严重 ${critical.length} · 未闭环 ${open.length} ›`;
    pinned.classList.toggle('is-group', critical.length > 1);
    pinned.classList.toggle('is-compact', critical.length > 2);
    pinned.setAttribute('aria-label', `严重未闭环 ${critical.length} 起`);
    pinned.innerHTML = critical.slice(0, 3).map(alertRow).join('');
    pinned.hidden = !critical.length;
    if (critical.length > 3) {
        pinned.insertAdjacentHTML('beforeend', `<button type="button" class="detail-link more-critical" data-detail="critical">另有 ${critical.length - 3} 起严重告警，查看全部 ›</button>`);
    }
    const pages = [];
    for (let i = 0; i < others.length; i += ALERT_PAGE_SIZE) {
        pages.push(`<div class="alert-page">${others.slice(i, i + ALERT_PAGE_SIZE).map(alertRow).join('')}</div>`);
    }
    listEl.innerHTML = pages.join('') || `<div class="empty-message">${critical.length ? '暂无其他告警' : '暂无未闭环告警'}</div>`;
    const pageCount = getAlertPageCount();
    const selectedIndex = others.findIndex(alert => alert.id === state.currentAlertId);
    if (selectedIndex >= 0) state.alertCarouselPage = Math.floor(selectedIndex / ALERT_PAGE_SIZE);
    state.alertCarouselPage = Math.min(state.alertCarouselPage, pageCount - 1);
    listEl.setAttribute('aria-label', `其他未闭环告警，共 ${others.length} 条，每页 ${ALERT_PAGE_SIZE} 条`);
    pager.innerHTML = pageCount > 1 ? `
      <button type="button" class="sap-pause" aria-pressed="${state.alertCarouselPaused}">${state.alertCarouselPaused ? '继续轮播' : '暂停轮播'}</button>
      <span class="sap-controls">
        <button type="button" class="sap-btn" id="side-inspect-prev" aria-label="上一页">▲</button>
        <span class="sap-dots">${pages.map((_, index) => `<button type="button" class="sap-dot" data-alert-page="${index}" aria-label="第 ${index + 1} 页"></button>`).join('')}</span>
        <span class="sap-count"></span>
        <button type="button" class="sap-btn" id="side-inspect-next" aria-label="下一页">▼</button>
      </span>` : '';
    if (pageCount > 1) {
        pager.querySelector('.sap-pause').onclick = event => {
            state.alertCarouselPaused = !state.alertCarouselPaused;
            event.currentTarget.setAttribute('aria-pressed', String(state.alertCarouselPaused));
            event.currentTarget.textContent = state.alertCarouselPaused ? '继续轮播' : '暂停轮播';
        };
        pager.querySelector('#side-inspect-prev').onclick = () => goAlertPage(state.alertCarouselPage - 1);
        pager.querySelector('#side-inspect-next').onclick = () => goAlertPage(state.alertCarouselPage + 1);
        pager.querySelectorAll('[data-alert-page]').forEach(dot => {
            dot.onclick = () => goAlertPage(Number(dot.dataset.alertPage));
        });
    }
    goAlertPage(state.alertCarouselPage, { smooth: false });
};

const formatNumber = (value, precision) => Number.isFinite(value)
    ? value.toLocaleString('en-US', { minimumFractionDigits: precision, maximumFractionDigits: precision }) : '—';
const formatDelta = item => {
    const { delta, reason } = compareSamples(item);
    return reason || `${delta > 0 ? '+' : ''}${formatNumber(delta, item.precision)}`;
};

const renderDeviceSituation = () => {
    const el = document.getElementById('device-situation');
    el.innerHTML = `
      <div class="ds-units">
        ${DATA.businessOntology.units.map(unit => {
            const objectCount = unit.objects.reduce((sum, item) => sum + item.count, 0);
            const times = new Set(unit.comparisons.flatMap(item => [item.remote?.time, item.robot?.time]));
            const sampledAt = times.size === 1 ? [...times][0] || '—' : '分时采样';
            return `
              <article class="ds-unit">
                <header class="ds-unit-head"><strong>${unit.name}</strong><span>${objectCount} 台设备</span><span>${sampledAt === '分时采样' ? sampledAt : '采样 ' + sampledAt}</span><span class="${unit.state === '运行' ? 'is-running' : ''}">${unit.state || '状态待核'}</span></header>
                <div class="ds-cmp-head"><span>系统</span><span>指标与单位</span><span>远端</span><span>机器人</span><span>偏差</span></div>
                ${unit.comparisons.map(item => `
                  <button type="button" class="ds-cmp-row" data-unit="${unit.id}" data-system="${item.system}">
                    <span class="ds-sys">${item.system}</span>
                    <span class="ds-metric">${item.metric} <small>${item.remote?.unit || '—'}</small></span>
                    <span class="ds-remote">${formatNumber(item.remote?.value, item.precision)}</span>
                    <span class="ds-robot">${formatNumber(item.robot?.value, item.precision)}</span>
                    <span class="ds-delta">${formatDelta(item)}</span>
                  </button>`).join('')}
              </article>`;
        }).join('') || '<div class="empty-message">暂无装置数据</div>'}
      </div>
      <p class="ds-note">偏差＝机器人采集值 − 远端值，百分数之差用百分点表示。</p>`;
    el.querySelectorAll('[data-unit]').forEach(btn => {
        btn.onclick = () => showSampleDetail(btn.dataset.unit, btn.dataset.system);
    });
};

const renderCommandCenter = () => {
    const metrics = getMetrics();
    renderRobotStatus(metrics);
    renderGuardCalendar();
    renderGuardTasks(metrics);
    renderPatrolDeck(metrics);
    renderAlertBubble(metrics);
    renderDeviceSituation();
};

const renderAll = () => {
    renderCommandCenter();
    updateMapLayers();
    updateOrbitUi();
};

document.querySelectorAll('.e-tab').forEach(tab => {
    tab.onclick = () => { state.currentEvidenceMode = tab.dataset.mode; renderEvidence(); renderAlerts(); };
});

document.querySelectorAll('#modal-evi-tabs .e-tab').forEach(tab => {
    tab.onclick = () => {
        state.currentEvidenceMode = tab.dataset.mode;
        renderEvidence();
        renderAlerts();
        document.querySelectorAll('#modal-evi-tabs .e-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('evi-modal-content').style.filter = getFilterStyle(state.currentEvidenceMode);
    };
});

const modalCloseBtn = document.getElementById('evi-modal-close');
if (modalCloseBtn) {
    modalCloseBtn.onclick = () => {
        document.getElementById('evi-modal').style.display = 'none';
    };
}

const controlModal = document.getElementById('control-modal');
const controlModalCloseBtn = document.getElementById('control-modal-close');
if (controlModalCloseBtn) {
    controlModalCloseBtn.onclick = () => {
        if (controlModal) controlModal.style.display = 'none';
    };
}
if (controlModal) {
    controlModal.onclick = (e) => {
        if (e.target === controlModal) controlModal.style.display = 'none';
    };
}
document.querySelectorAll('.control-view-tab').forEach((tab) => {
    tab.onclick = () => {
        const view = tab.dataset.view;
        document.querySelectorAll('.control-view-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const viewScreen = document.getElementById('control-view-screen');
        const meta = document.getElementById('control-view-meta');
        if (viewScreen) {
            viewScreen.style.filter = view === 'thermal'
                ? 'saturate(4) hue-rotate(120deg) contrast(1.7)'
                : 'grayscale(10%)';
        }
        if (meta) {
            meta.innerText = `${state.currentControlRobotId || '--'} | CAM-01 | ${view === 'thermal' ? 'THERMAL' : 'OPTICAL'}`;
        }
    };
});

document.querySelectorAll('.game-pad-btn').forEach((btn) => {
    btn.onclick = () => {
        const feedback = document.getElementById('control-feedback');
        const robotId = state.currentControlRobotId || state.currentRobotId || '--';
        const labels = {
            'ptz-up': '云台上仰',
            'ptz-down': '云台下俯',
            'ptz-left': '云台左转',
            'ptz-right': '云台右转',
            'ptz-home': '云台归中',
            'bot-forward': '机器人前进',
            'bot-backward': '机器人后退',
            'bot-left': '机器人左转',
            'bot-right': '机器人右转',
            'bot-stop': '机器人紧急停止'
        };
        if (feedback) {
            feedback.innerText = `已下发控制指令：${labels[btn.dataset.ctrl] || btn.dataset.ctrl}（目标 ${robotId}）`;
        }
    };
});

const envMetricModal = document.getElementById('env-metric-modal');
const envModalCloseBtn = document.getElementById('env-modal-close');
if (envModalCloseBtn) {
    envModalCloseBtn.onclick = () => {
        if (envMetricModal) envMetricModal.style.display = 'none';
    };
}
if (envMetricModal) {
    envMetricModal.onclick = (e) => {
        if (e.target === envMetricModal) envMetricModal.style.display = 'none';
    };
}
document.querySelectorAll('.env-range-btn').forEach((btn) => {
    btn.onclick = (e) => {
        e.stopPropagation();
        state.envHistoryRange = Number(btn.dataset.range) || 7;
        renderEnvMetricHistory();
    };
});

const cockpitEntryBtn = document.getElementById('btn-entry-cockpit');
if (cockpitEntryBtn) cockpitEntryBtn.onclick = () => goCockpit();
const tempDispatchBtn = document.getElementById('btn-temp-dispatch');
if (tempDispatchBtn) tempDispatchBtn.onclick = () => goDispatchCenter(state.currentRobotId || '');
const map = createSiteMap({
    onSelect: locateFeature,
    onEmpty: () => { if (state.viewMode === 'focus') setFocus('all', 'global'); },
    onMove: () => { if (popupAnchor) positionPopupAtFeature(popupAnchor); },
    onOrbit: () => updateOrbitUi()
});

function updateOrbitUi() {
    const orbit = map.getOrbit();
    const yawOut = document.getElementById('orbit-readout');
    if (yawOut) yawOut.textContent = `${orbit.yawDeg}°`;
    const tiltOut = document.getElementById('tilt-readout');
    if (tiltOut) tiltOut.textContent = `${orbit.elevationDeg}°`;
    const autoBtn = document.getElementById('btn-orbit-auto');
    if (autoBtn) autoBtn.setAttribute('aria-pressed', state.autoRotate ? 'true' : 'false');
}

const initOrbitControls = () => {
    const rotateStep = Math.PI / 12; // 15°
    const tiltStep = 4 * Math.PI / 180;
    document.getElementById('btn-orbit-left').addEventListener('click', () => {
        map.rotateBy(-rotateStep);
        updateOrbitUi();
    });
    document.getElementById('btn-orbit-right').addEventListener('click', () => {
        map.rotateBy(rotateStep);
        updateOrbitUi();
    });
    document.getElementById('btn-orbit-up').addEventListener('click', () => {
        map.tiltBy(tiltStep);
        updateOrbitUi();
    });
    document.getElementById('btn-orbit-down').addEventListener('click', () => {
        map.tiltBy(-tiltStep);
        updateOrbitUi();
    });
    document.getElementById('btn-orbit-auto').addEventListener('click', () => {
        state.autoRotate = !state.autoRotate;
        updateOrbitUi();
    });
    window.addEventListener('keydown', (event) => {
        if (event.defaultPrevented || detailOverlay.style.display === 'flex') return;
        const tag = document.activeElement?.tagName;
        if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;
        if (event.key === 'ArrowLeft') { map.rotateBy(-rotateStep); updateOrbitUi(); }
        else if (event.key === 'ArrowRight') { map.rotateBy(rotateStep); updateOrbitUi(); }
        else if (event.key === 'ArrowUp') { map.tiltBy(tiltStep); updateOrbitUi(); }
        else if (event.key === 'ArrowDown') { map.tiltBy(-tiltStep); updateOrbitUi(); }
    });
    setInterval(() => {
        if (document.hidden || !state.autoRotate) return;
        map.rotateBy(0.003);
        updateOrbitUi();
    }, 50);
};

const toolbar = document.getElementById('map-toolbar');
const popoverButtons = toolbar.querySelectorAll('[data-popover]');
for (const button of toolbar.querySelectorAll('.panel-toggle')) {
    const id = button.getAttribute('aria-controls');
    const panel = document.getElementById(id);
    button.onclick = () => {
        openPopover();
        const visible = !state.panels[id];
        state.panels[id] = visible;
        panel.hidden = !visible;
        button.setAttribute('aria-expanded', String(visible));
        button.title = (visible ? '收起' : '展开') + (id === 'operations' ? '左栏' : '右栏');
        button.setAttribute('aria-label', button.title);
    };
}
const workStatus = document.getElementById('work-status');
const search = document.getElementById('map-search-popover');
const query = document.getElementById('map-search-input');
const feedback = document.getElementById('search-feedback');

function syncMapToolbarState() {
    const layers = getLayers(state.mapUi);
    for (const button of toolbar.querySelectorAll('[data-map-mode]')) {
        button.setAttribute('aria-pressed', button.dataset.mapMode === layers.mode);
    }
    for (const input of toolbar.querySelectorAll('[data-map-toggle-check]')) {
        input.checked = layers[input.dataset.mapToggleCheck];
    }
    for (const input of toolbar.querySelectorAll('[data-map-point-area]')) {
        input.checked = layers.pointAreas[input.dataset.mapPointArea];
    }
    workStatus.value = layers.workStatus;
    if (state.viewMode === 'global') {
        document.getElementById('top-context').textContent = toolbar.querySelector('[data-map-mode][aria-pressed=true]').title;
    }
}

function revealFeature(item) {
    const ui = state.mapUi;
    const key = { point: 'points', ap: 'aps', work: 'work', route: 'route', robot: 'robots', dock: 'docks', alert: 'alerts' }[item.kind];
    if (item.area) ui.pointAreas[item.area] = true;
    if (item.kind === 'work' && ui.workStatus !== item.state) ui.workStatus = 'all';
    // A visible guard zone alone does not reveal the ticket's pin.
    ui[key] = true;
    if (!getLayers(ui)[key]) ui.mode = 'all';
    syncMapToolbarState();
}

function locateFeature(id) {
    const item = siteFeatures().find(feature => feature.id === id);
    if (!item) return false;
    if (!projectSite(item.coords, false)) {
        if (item.kind !== 'alert') return false;
        // A station-wide alert may have no coordinates or patrol assignment.
        if (state.trayOpen) toggleAlerts(false);
        showAlertModal(item);
        return true;
    }
    setFocus(item.kind === 'point' ? 'inspectionPoint' : item.kind, item.id);
    return true;
}

function refreshFilters() {
    syncMapToolbarState();
    if (state.viewMode === 'focus' && !visibleFeatures(siteFeatures(), state.mapUi).some(item => item.id === state.lastClick.id)) {
        setFocus('all', 'global');
    } else updateMapLayers();
}

for (const button of toolbar.querySelectorAll('[data-map-mode]')) {
    button.onclick = () => {
        const ui = state.mapUi;
        ui.mode = button.dataset.mapMode;
        if (ui.mode !== 'work') ui.route = ui.points = true;
        if (ui.mode !== 'patrol') ui.work = ui.zones = true;
        syncMapToolbarState();
        setFocus('all', 'global');
        openPopover();
    };
}
toolbar.addEventListener('change', event => {
    const input = event.target;
    const { mapToggleCheck: key, mapPointArea: area } = input.dataset;
    const ui = state.mapUi;
    if (key) {
        const effective = getLayers(ui);
        effective[key] = input.checked;
        if (input.checked && !getLayers(effective)[key]) effective.mode = 'all';
        state.mapUi = effective;
    } else if (area) ui.pointAreas[area] = input.checked;
    else if (input === workStatus) {
        ui.workStatus = input.value;
        if (ui.mode === 'patrol') ui.mode = 'all';
        if (!ui.work && !ui.zones) ui.work = ui.zones = true;
    } else return;
    refreshFilters();
});
document.getElementById('layers-default').onclick = () => {
    state.mapUi = defaultLayers();
    refreshFilters();
};
document.getElementById('btn-reset-view').onclick = () => setFocus('all', 'global');

function openPopover(target) {
    for (const button of popoverButtons) {
        const popover = document.getElementById(button.getAttribute('aria-controls'));
        const show = button === target && !popover.classList.contains('open');
        button.setAttribute('aria-expanded', show);
        popover.classList.toggle('open', show);
        if (show) {
            closeMapPopup();
            feedback.textContent = '';
            if (popover === search) query.focus();
        }
    }
}
for (const button of popoverButtons) button.onclick = () => openPopover(button);
function handleMapSearch(event) {
    event.preventDefault();
    const hit = searchSite(siteFeatures(), document.getElementById('map-search-type').value, query.value);
    if (!hit) {
        feedback.textContent = query.value.trim() ? '未找到匹配的地图对象' : '请输入名称、编号或作业票号';
        return;
    }
    if (!locateFeature(hit.id)) {
        feedback.textContent = '该对象暂无有效位置';
        return;
    }
    openPopover();
}
search.onsubmit = handleMapSearch;
query.oninput = () => { feedback.textContent = ''; };
document.addEventListener('click', event => {
    if (!toolbar.contains(event.target)) openPopover();
    if (state.trayOpen && !alertTray.contains(event.target) && !alertToggle.contains(event.target) &&
        !detailOverlay.contains(event.target)) toggleAlerts(false);
});
document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (document.getElementById('evi-modal').style.display === 'flex') {
        document.getElementById('evi-modal').style.display = 'none';
        return;
    }
    if (detailOverlay.style.display === 'flex') return closeDetail();
    if (state.trayOpen) return toggleAlerts(false);
    openPopover();
    closeMapPopup();
});
initLeadershipDateFilter();
syncMapToolbarState();
initOrbitControls();

function initEvidence() {
    // Zoom UI
    const zoomBtn = document.getElementById('btn-zoom-evi');
    if (zoomBtn) {
        zoomBtn.onclick = () => {
            const mock = document.getElementById('evidence-mock');
            const img = mock?.style.backgroundImage?.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
            const titleMeta = document.getElementById('evi-robot')?.innerText || '';
            const device = document.getElementById('evi-device')?.innerText || '巡检影像';
            openEvidenceModal({
                image: img,
                title: `${device} | ${titleMeta}`,
                device,
                meta: titleMeta,
                thumbs: img ? [{ img, label: '主视角' }] : []
            });
        };
    }

    document.getElementById('main-evi-frame') && (document.getElementById('main-evi-frame').onclick = () => {
        const mock = document.getElementById('evidence-mock');
        const img = mock?.style.backgroundImage?.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
        const titleMeta = document.getElementById('evi-robot')?.innerText || '';
        const device = document.getElementById('evi-device')?.innerText || '巡检影像';
        openEvidenceModal({
            image: img,
            title: `${device} | ${titleMeta}`,
            device,
            meta: titleMeta,
            thumbs: img ? [{ img, label: '主视角' }] : []
        });
    });

}
initEvidence();

const DESIGN_WIDTH = 1920;
const DESIGN_HEIGHT = 1080;
const fitScreen = () => {
    const screen = document.getElementById('screen');
    if (!screen) return;
    // Keep the 1920×1080 (16:9) design proportions: scale uniformly. The canvas
    // then grows on the leftover axis (flex-panels absorb it) so it still
    // fills the window edge-to-edge without letterbox bars.
    const scale = Math.min(window.innerWidth / DESIGN_WIDTH, window.innerHeight / DESIGN_HEIGHT);
    screen.style.width = `${window.innerWidth / scale}px`;
    screen.style.height = `${window.innerHeight / scale}px`;
    screen.style.transform = `scale(${scale})`;
};
window.addEventListener('resize', fitScreen);
fitScreen();

renderAll();
initAlertCarousel();

const tickClock = () => {
    const now = new Date();
    document.getElementById('clock').innerText = now.toTimeString().split(' ')[0];
    const dateEl = document.getElementById('clock-date');
    if (dateEl) {
        const week = '日一二三四五六'[now.getDay()];
        dateEl.innerText = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} 周${week}`;
    }
};
tickClock();
setInterval(tickClock, 1000);
