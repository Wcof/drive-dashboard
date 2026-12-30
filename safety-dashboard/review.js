import { compareSamples, fleetSummary, groupRobotSchedule, inspectionQuality, nearbySchedule, robotState, alertSummary } from './command-data.js';
import { PATROL_STATUS, WORK_STATUS } from './site-model.js';

const outcomes = { valid: '有效', missed: '漏检', blocked: '不可检', unknown: '待核', pending: '待检' };
const outcomeColors = { valid: '#4ade80', missed: '#fbbf24', blocked: '#f87171', unknown: '#94a3b8', pending: '#475569' };
const fleetLabels = { online: '在线', executing: '执行中', ready: '可调度' };
const planLabels = { all: '全部', unassigned: '待分配', ...PATROL_STATUS };
const levelLabels = { danger: '严重', warn: '警告', info: '提示' };
const eventTypeLabels = { alarm: '告警', warning: '预警' };
const all = 'all';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const link = (path, label, active = false) => `<button type="button" class="rv-link" data-review="${esc(path)}"${active ? ' aria-current="true"' : ''}>${label}</button>`;
const cell = (label, value) => `<div><dt>${label}</dt><dd>${value ?? '—'}</dd></div>`;
const fields = pairs => `<dl class="rv-fields">${pairs.map(pair => cell(...pair)).join('')}</dl>`;
const table = (headers, rows, empty = '当前条件下暂无记录') => rows.length
    ? `<table class="rv-table"><thead><tr>${headers.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(value => `<td>${value ?? '—'}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    : `<p class="rv-empty">${empty}</p>`;
const section = (title, content, extra = '') => `<section class="rv-section"><div class="rv-sec-head"><h4>${title}</h4>${extra}</div>${content}</section>`;
const tabs = (labels, value, href) => `<div class="rv-tabs" role="tablist">${Object.entries(labels).map(([id, label]) => link(href(id), label, value === id)).join('')}</div>`;
const percent = (num, den) => den ? (Math.round(num / den * 1000) / 10) + '%' : '—';
const dateMinutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const clock = min => [Math.floor(min / 60), min % 60].map(n => String(n).padStart(2, '0')).join(':');
const badge = (text, tone = 'neutral') => `<span class="rv-badge is-${tone}">${esc(text)}</span>`;
const eventTypeOf = a => a.eventType === 'warning' ? 'warning' : 'alarm';

// Unified business system jump payload encoded on the single primary footer button.
function bizAction(label, system, targetPath, params = {}, secondary = []) {
    const cleanParams = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
    const payload = esc(JSON.stringify({ label, system, targetPath, params: cleanParams }));
    const secHtml = secondary.filter(Boolean).join('');
    return `<footer class="rv-footer">
        <div class="rv-footer-sec">${secHtml}</div>
        <button type="button" class="rv-biz-btn" data-biz-jump="${payload}" title="前往 ${esc(system)}">
            <span>${esc(label)}</span><small>${esc(system)}</small><i>↗</i>
        </button>
    </footer>`;
}

const locateBtn = (targetId, label = '地图定位', hasCoords = true) => targetId && hasCoords
    ? `<button type="button" class="rv-sec-btn" data-map-locate="${esc(targetId)}">${esc(label)}</button>`
    : '';

function videoKind(a) {
    if (a.video?.status === 'ready') return a.video.demo ? 'demo' : 'real';
    if (a.video?.status === 'missing') return 'missing';
    return 'none';
}

function videoBadge(a) {
    const k = videoKind(a);
    if (k === 'real') return badge('🎥 实录视频', 'safe');
    if (k === 'demo') return badge('🎬 演示回放', 'info');
    if (k === 'missing') return badge('缺视频', 'warn');
    return badge('无视频', 'muted');
}

function dispatchBadge(r, data) {
    const st = robotState(r);
    if (st === 'offline') return badge('离线不可调度', 'danger');
    if (st === 'fault') return badge('故障不可调度', 'danger');
    if (st === 'charging') return badge('充电中', 'info');
    if (st === 'unknown') return badge('状态待核', 'muted');
    if (fleetSummary([r], data.workTickets, data.patrolSchedules).ready) return badge('可调度', 'safe');
    if (st === 'executing') return badge('执行占用中', 'warn');
    return badge('暂不可调度', 'muted');
}

// ---- SVG Chart Helpers (Text < Table < Chart) ----

function stackedBarChart(rows, { empty = '暂无统计数据' } = {}) {
    if (!rows.length) return `<p class="rv-empty">${empty}</p>`;
    const maxTotal = Math.max(1, ...rows.map(r => r.total));
    const legend = ['valid', 'missed', 'blocked', 'unknown', 'pending']
        .filter(k => rows.some(r => r.counts[k] > 0))
        .map(k => `<span><i style="background:${outcomeColors[k]}"></i>${outcomes[k]}</span>`).join('');
    return `<div class="rv-chart-box">
        <div class="rv-chart-legend">${legend}</div>
        <div class="rv-hbar-list">
            ${rows.map(r => {
                const segs = ['valid', 'missed', 'blocked', 'unknown', 'pending'].map(k => {
                    const n = r.counts[k] || 0;
                    if (!n) return '';
                    const w = (n / maxTotal * 100).toFixed(2);
                    return `<span class="rv-hbar-seg" style="width:${w}%;background:${outcomeColors[k]}" title="${outcomes[k]} ${n} 项"></span>`;
                }).join('');
                const actionAttr = r.review ? ` data-review="${esc(r.review)}"` : '';
                const tag = r.review ? 'button' : 'div';
                return `<${tag}${r.review ? ' type="button"' : ''} class="rv-hbar-row${r.active ? ' is-active' : ''}"${actionAttr}>
                    <span class="rv-hbar-label" title="${esc(r.label)}">${esc(r.label)}</span>
                    <span class="rv-hbar-track">${segs || '<span class="rv-hbar-empty">清单未提供</span>'}</span>
                    <span class="rv-hbar-val">${esc(r.rightText)}</span>
                </${tag}>`;
            }).join('')}
        </div>
    </div>`;
}

function hourlyHistogram(items, selectedHour, hrefFn) {
    const hourSet = new Set(items.map(a => a.time?.slice(0, 2)).filter(Boolean));
    const hours = hourSet.size ? [...hourSet].sort() : ['08', '09', '10'];
    const buckets = hours.map(h => {
        const matched = items.filter(a => a.time?.startsWith(h + ':'));
        return {
            hour: h,
            alarms: matched.filter(a => eventTypeOf(a) === 'alarm').length,
            warnings: matched.filter(a => eventTypeOf(a) === 'warning').length,
            total: matched.length
        };
    });
    const maxVal = Math.max(1, ...buckets.map(b => b.total));
    return `<div class="rv-chart-box rv-hist-box">
        <div class="rv-chart-head">
            <span>按小时事件分布（当前筛选范围，点击柱体筛选时段）</span>
            <div class="rv-chart-legend">
                <span><i style="background:#ff6b6b"></i>告警</span>
                <span><i style="background:#fbbf24"></i>预警</span>
            </div>
        </div>
        <div class="rv-hist-bars" style="grid-template-columns:repeat(${buckets.length}, 1fr)">
            ${buckets.map(b => {
                const active = selectedHour === b.hour;
                const aH = Math.round((b.alarms / maxVal) * 76);
                const wH = Math.round((b.warnings / maxVal) * 76);
                return `<button type="button" class="rv-hist-col${active ? ' is-active' : ''}" data-review="${esc(hrefFn(active ? all : b.hour))}" title="${b.hour}:00 共 ${b.total} 起（告警 ${b.alarms} · 预警 ${b.warnings}）">
                    <span class="rv-hist-count">${b.total || ''}</span>
                    <span class="rv-hist-stack">
                        ${b.warnings ? `<i style="height:${wH}px;background:#fbbf24"></i>` : ''}
                        ${b.alarms ? `<i style="height:${aH}px;background:#ff6b6b"></i>` : ''}
                    </span>
                    <span class="rv-hist-axis">${b.hour}:00</span>
                </button>`;
            }).join('')}
        </div>
    </div>`;
}

function numericCriteriaChart(criteria) {
    const {
        measured, threshold, warnThreshold, alarmThreshold,
        baseline, min = 0, max = 100, unit = '', comparator = '≤'
    } = criteria;
    const isRange = Array.isArray(threshold) && threshold.length === 2;
    const hasTiers = Number.isFinite(warnThreshold) && Number.isFinite(alarmThreshold);
    const span = Math.max(1, max - min);
    const pct = v => Math.max(0, Math.min(100, ((v - min) / span) * 100)).toFixed(1);

    let standardLabel = '未提供';
    let tone = 'safe';
    let trackZones = '';
    let limitLines = '';

    if (isRange) {
        const [lo, hi] = threshold;
        standardLabel = `${lo}–${hi} ${esc(unit)}`;
        tone = (measured < lo || measured > hi) ? 'danger' : 'safe';
        trackZones = `<div class="rv-gauge-safe" style="left:${pct(lo)}%;width:${(Number(pct(hi)) - Number(pct(lo))).toFixed(1)}%"></div>`;
        limitLines = `<div class="rv-gauge-limit" style="left:${pct(lo)}%"><span>下限 ${lo}</span></div>
            <div class="rv-gauge-limit" style="left:${pct(hi)}%"><span>上限 ${hi}</span></div>`;
    } else if (hasTiers) {
        standardLabel = `预警 ≥ ${warnThreshold} · 告警 ≥ ${alarmThreshold} ${esc(unit)}`;
        tone = measured >= alarmThreshold ? 'danger' : measured >= warnThreshold ? 'warn' : 'safe';
        trackZones = `<div class="rv-gauge-safe" style="left:0;width:${pct(warnThreshold)}%"></div>
            <div class="rv-gauge-warn-band" style="left:${pct(warnThreshold)}%;width:${(Number(pct(alarmThreshold)) - Number(pct(warnThreshold))).toFixed(1)}%"></div>`;
        limitLines = `<div class="rv-gauge-limit" style="left:${pct(warnThreshold)}%"><span>预警 ${warnThreshold}</span></div>
            <div class="rv-gauge-limit is-alarm" style="left:${pct(alarmThreshold)}%"><span>告警 ${alarmThreshold}</span></div>`;
    } else if (Number.isFinite(threshold)) {
        const strictLess = comparator === '<';
        standardLabel = `${strictLess ? '<' : '≤'} ${threshold} ${esc(unit)}`;
        const triggered = strictLess ? measured >= threshold : measured > threshold;
        tone = triggered ? 'danger' : 'safe';
        trackZones = `<div class="rv-gauge-safe" style="left:0;width:${pct(threshold)}%"></div>`;
        limitLines = `<div class="rv-gauge-limit" style="left:${pct(threshold)}%"><span>阈值 ${threshold}</span></div>`;
    }

    return `<div class="rv-gauge">
        <div class="rv-gauge-nums">
            <div><span>实测值</span><strong class="is-${tone}">${measured} ${esc(unit)}</strong></div>
            <div><span>判定标准</span><b>${standardLabel}</b></div>
            ${Number.isFinite(baseline) ? `<div><span>上次基准</span><b>${baseline} ${esc(unit)}</b></div>` : ''}
        </div>
        <div class="rv-gauge-track">
            ${trackZones}
            ${limitLines}
            ${Number.isFinite(baseline) ? `<div class="rv-gauge-base" style="left:${pct(baseline)}%" title="上次 ${baseline} ${esc(unit)}"></div>` : ''}
            <div class="rv-gauge-fill is-${tone}" style="width:${pct(measured)}%"></div>
            <div class="rv-gauge-pin is-${tone}" style="left:${pct(measured)}%"></div>
        </div>
        <div class="rv-gauge-scale"><span>${min} ${esc(unit)}</span><span>${max} ${esc(unit)}</span></div>
    </div>`;
}

function spectrumChart(criteria) {
    const points = criteria.spectrum || [];
    const maxV = Math.max(100, ...points.map(p => Math.max(p.base, p.cur)));
    return `<div class="rv-spectrum">
        <div class="rv-chart-head">
            <span>声谱能量对比（本次 vs 昨日基线）</span>
            <div class="rv-chart-legend">
                <span><i style="background:#57c7e8"></i>昨日基线</span>
                <span><i style="background:#ff6b6b"></i>本次峰值</span>
            </div>
        </div>
        <div class="rv-spec-bars">
            ${points.map(p => `
                <div class="rv-spec-col${p.peak ? ' is-peak' : ''}">
                    <div class="rv-spec-pair">
                        <i class="is-base" style="height:${Math.round(p.base / maxV * 88)}px" title="基线 ${p.base} dB"></i>
                        <i class="is-cur" style="height:${Math.round(p.cur / maxV * 88)}px" title="本次 ${p.cur} dB"></i>
                    </div>
                    <span>${esc(p.freq)}</span>
                </div>`).join('')}
        </div>
        ${criteria.criteriaMissing ? `<p class="rv-gap-note">⚠ 判定依据待补充：当前已检出 800 Hz 异常峰值特征，暂未配置该机组正式声纹阈值，请结合现场听诊与历史基线复核。</p>` : ''}
    </div>`;
}

function sensorLineChartSvg(series, { title = '传感器实时曲线', unit = '', threshold = null, warnThreshold = null, alarmThreshold = null } = {}) {
    if (!series?.length) return '';
    const W = 440, H = 152, padL = 42, padR = 28, padT = 18, padB = 26;
    const vals = series.map(s => s.value);
    const lines = [];
    if (Number.isFinite(warnThreshold)) lines.push({ value: warnThreshold, label: `预警 ${warnThreshold}${unit}`, color: '#fbbf24' });
    if (Number.isFinite(alarmThreshold)) lines.push({ value: alarmThreshold, label: `告警 ${alarmThreshold}${unit}`, color: '#ff6b6b' });
    if (!lines.length && Number.isFinite(threshold)) lines.push({ value: threshold, label: `阈值 ${threshold}${unit}`, color: '#ff6b6b' });
    const allVals = [...vals, ...lines.map(l => l.value)];
    const minV = Math.min(0, ...allVals);
    const maxV = Math.max(...allVals);
    const span = Math.max(1, maxV - minV);
    const yMin = Math.max(0, minV - span * 0.1);
    const yMax = maxV + span * 0.22;
    const xAt = i => series.length === 1 ? padL + (W - padL - padR) / 2 : padL + (i / (series.length - 1)) * (W - padL - padR);
    const yAt = v => padT + (1 - (v - yMin) / (yMax - yMin)) * (H - padT - padB);
    const pts = series.map((s, i) => `${xAt(i).toFixed(1)},${yAt(s.value).toFixed(1)}`).join(' ');
    const areaPts = `${xAt(0).toFixed(1)},${(H - padB).toFixed(1)} ${pts} ${xAt(series.length - 1).toFixed(1)},${(H - padB).toFixed(1)}`;
    const headRight = lines.map(l => l.label).join(' · ');
    return `<div class="rv-svg-box">
        <div class="rv-chart-head"><span>${esc(title)}</span><b>${esc(headRight)}</b></div>
        <svg viewBox="0 0 ${W} ${H}" class="rv-trend-svg" role="img" aria-label="${esc(title)}">
            <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="rgba(167,205,227,.25)"/>
            <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="rgba(167,205,227,.25)"/>
            <text x="${padL - 6}" y="${padT + 8}" text-anchor="end" fill="#8ea8bc" font-size="10">${Math.round(yMax)}</text>
            <text x="${padL - 6}" y="${H - padB}" text-anchor="end" fill="#8ea8bc" font-size="10">${Math.round(yMin)}</text>
            ${lines.map(l => {
                const y = yAt(l.value).toFixed(1);
                return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${l.color}" stroke-dasharray="4 3" stroke-width="1.3"/>
                    <text x="${W - padR - 2}" y="${Number(y) - 4}" text-anchor="end" fill="${l.color}" font-size="10">${esc(l.label)}</text>`;
            }).join('')}
            <polygon fill="rgba(87,199,232,.14)" points="${areaPts}"/>
            <polyline fill="none" stroke="#57c7e8" stroke-width="2.2" points="${pts}"/>
            ${series.map((s, i) => {
                const x = xAt(i), y = yAt(s.value);
                const fill = s.status === 'danger' ? '#ff6b6b' : s.status === 'warn' ? '#fbbf24' : '#4ade80';
                return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${fill}" stroke="#0d1928" stroke-width="1.5"/>
                    <text x="${x.toFixed(1)}" y="${(y - 8).toFixed(1)}" text-anchor="middle" fill="#e2f2ff" font-size="10">${s.value}</text>
                    <text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#8ea8bc" font-size="9.5">${esc(s.time)}</text>`;
            }).join('')}
        </svg>
    </div>`;
}

function trendChartSvg(history, { unit = '', threshold = null } = {}) {
    if (!history?.length) return '<p class="rv-empty">暂无同对象历史采样记录</p>';
    const numeric = history.every(h => Number.isFinite(h.value));
    if (!numeric) {
        // Discrete recognition result ribbon.
        return `<div class="rv-ribbon-box">
            <div class="rv-chart-head"><span>同对象离散识别结果时间带</span></div>
            <div class="rv-ribbon">
                ${history.map(h => `<div class="rv-ribbon-item is-${h.status || 'normal'}">
                    <b>${esc(h.value)}</b><small>${esc(h.date)} ${esc(h.time)}</small>
                </div>`).join('')}
            </div>
        </div>`;
    }
    const W = 440, H = 156, padL = 42, padR = 16, padT = 18, padB = 28;
    const vals = history.map(h => h.value);
    const thresholds = Array.isArray(threshold) ? threshold : Number.isFinite(threshold) ? [threshold] : [];
    const allVals = [...vals, ...thresholds];
    const minV = Math.min(...allVals);
    const maxV = Math.max(...allVals);
    const range = Math.max(0.5, maxV - minV);
    const yMin = minV - range * 0.2;
    const yMax = maxV + range * 0.25;
    const xAt = i => history.length === 1 ? padL + (W - padL - padR) / 2 : padL + (i / (history.length - 1)) * (W - padL - padR);
    const yAt = v => padT + (1 - (v - yMin) / (yMax - yMin)) * (H - padT - padB);
    const pts = history.map((h, i) => `${xAt(i).toFixed(1)},${yAt(h.value).toFixed(1)}`).join(' ');
    const thLines = thresholds.map(th => {
        const y = yAt(th).toFixed(1);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#fbbf24" stroke-dasharray="4 3" stroke-width="1.2"/>
            <text x="${W - padR - 2}" y="${Number(y) - 4}" text-anchor="end" fill="#fbbf24" font-size="10">阈值 ${th}${esc(unit)}</text>`;
    }).join('');
    return `<div class="rv-svg-box">
        <div class="rv-chart-head"><span>同对象同检查项历史趋势（${esc(unit || '数值')}）</span>${history.length === 1 ? '<small>当前仅 1 条历史样本</small>' : ''}</div>
        <svg viewBox="0 0 ${W} ${H}" class="rv-trend-svg" role="img" aria-label="历史趋势图">
            <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="rgba(167,205,227,.25)"/>
            <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="rgba(167,205,227,.25)"/>
            <text x="${padL - 6}" y="${padT + 8}" text-anchor="end" fill="#8ea8bc" font-size="10">${yMax.toFixed(1)}</text>
            <text x="${padL - 6}" y="${H - padB}" text-anchor="end" fill="#8ea8bc" font-size="10">${yMin.toFixed(1)}</text>
            ${thLines}
            ${history.length > 1 ? `<polyline fill="none" stroke="#57c7e8" stroke-width="2.2" points="${pts}"/>` : ''}
            ${history.map((h, i) => {
                const x = xAt(i), y = yAt(h.value);
                const fill = h.status === 'danger' ? '#ff6b6b' : h.status === 'warn' ? '#fbbf24' : '#4ade80';
                return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${fill}" stroke="#0d1928" stroke-width="1.5"/>
                    <text x="${x.toFixed(1)}" y="${(y - 8).toFixed(1)}" text-anchor="middle" fill="#e2f2ff" font-size="10">${h.value}</text>
                    <text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#8ea8bc" font-size="10">${esc(h.date)}</text>`;
            }).join('')}
        </svg>
    </div>`;
}

function dualTrendSvg(history, precision, unit) {
    if (!history?.length) return '';
    const W = 440, H = 152, padL = 48, padR = 16, padT = 18, padB = 26;
    const allVals = history.flatMap(h => [h.remote, h.robot]).filter(Number.isFinite);
    const minV = Math.min(...allVals), maxV = Math.max(...allVals);
    const span = Math.max(0.2, maxV - minV);
    const yMin = minV - span * 0.3, yMax = maxV + span * 0.3;
    const xAt = i => history.length === 1 ? padL + (W - padL - padR) / 2 : padL + (i / (history.length - 1)) * (W - padL - padR);
    const yAt = v => padT + (1 - (v - yMin) / (yMax - yMin)) * (H - padT - padB);
    const rPts = history.map((h, i) => `${xAt(i).toFixed(1)},${yAt(h.remote).toFixed(1)}`).join(' ');
    const bPts = history.map((h, i) => `${xAt(i).toFixed(1)},${yAt(h.robot).toFixed(1)}`).join(' ');
    return `<div class="rv-svg-box">
        <div class="rv-chart-head">
            <span>同指标双源历史趋势（${esc(unit)}）</span>
            <div class="rv-chart-legend"><span><i style="background:#7dd3fc"></i>远端</span><span><i style="background:#f5c26b"></i>机器人</span></div>
        </div>
        <svg viewBox="0 0 ${W} ${H}" class="rv-trend-svg">
            <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="rgba(167,205,227,.25)"/>
            <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="rgba(167,205,227,.25)"/>
            <text x="${padL - 6}" y="${padT + 8}" text-anchor="end" fill="#8ea8bc" font-size="10">${yMax.toFixed(precision)}</text>
            <text x="${padL - 6}" y="${H - padB}" text-anchor="end" fill="#8ea8bc" font-size="10">${yMin.toFixed(precision)}</text>
            <polyline fill="none" stroke="#7dd3fc" stroke-width="2" points="${rPts}"/>
            <polyline fill="none" stroke="#f5c26b" stroke-width="2" stroke-dasharray="4 2" points="${bPts}"/>
            ${history.map((h, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(h.remote).toFixed(1)}" r="3.5" fill="#7dd3fc"/>
                <circle cx="${xAt(i).toFixed(1)}" cy="${yAt(h.robot).toFixed(1)}" r="3.5" fill="#f5c26b"/>
                <text x="${xAt(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#8ea8bc" font-size="10">${esc(h.time)}</text>`).join('')}
        </svg>
    </div>`;
}

function scheduleGantt(robots, data) {
    const dockName = id => data.docks?.find(d => d.id === id)?.name || id;
    const sched = nearbySchedule(data.snapshot.time, [
        ...data.patrolSchedules.map(p => ({ ...p, kind: 'patrol', label: `巡检任务：${p.name}` })),
        ...data.workTickets.filter(w => w.scheduled).map(w => ({ ...w, kind: 'guard', label: `看护任务：${w.name}`, shared: w.method === 'daily' })),
        ...data.chargingSchedules.map(c => ({ ...c, kind: 'charge', label: `充电：${dockName(c.dockId)}` }))
    ]);
    if (!sched) return '';
    const { now, first, last, entries } = sched;
    const pct = m => (m - first) / (last - first) * 100;
    const ticks = [];
    for (let t = first; t <= last; t += 60) {
        ticks.push(`<span style="left:${pct(t).toFixed(2)}%">${String(t / 60).padStart(2, '0')} 时</span>`);
    }
    return `<div class="rv-chart-box rv-gantt">
        <div class="rv-chart-head">
            <span>近期占用日程（${clock(first)}–${clock(last)}）</span>
            <div class="rv-chart-legend">
                <span><i style="background:var(--command-cyan)"></i>巡检</span>
                <span><i style="background:var(--accent-titan)"></i>看护</span>
                <span><i style="background:var(--command-green)"></i>充电</span>
            </div>
        </div>
        <div class="rv-gc">
            <div class="gc-axis"><span aria-hidden="true"></span><div class="gc-ticks">${ticks.join('')}</div></div>
            <div class="gc-rows">
                ${robots.map(r => {
                    const charge = Number.isFinite(r.battery) ? r.battery : null;
                    const events = groupRobotSchedule(entries, r.id);
                    const blocks = events.map(e => {
                        const left = pct(e.start).toFixed(2);
                        const width = Math.max(4, pct(e.end) - pct(e.start)).toFixed(2);
                        const active = e.start <= now && now < e.end;
                        const insets = (e.guards || []).map(g => {
                            const gActive = g.start <= now && now < g.end;
                            return `<span class="gc-inset" aria-current="${gActive ? 'time' : 'false'}" title="${esc(g.window)} · 跟随巡检看护 · ${esc(g.label)}">看护</span>`;
                        }).join('');
                        return `<div class="gc-block${insets ? ' has-guard' : ''}" style="left:${left}%;width:${width}%">
                            <span class="gc-task gc-${e.kind}" aria-current="${active ? 'time' : 'false'}" title="${esc(e.window)} · ${esc(e.label)}">${esc(e.label)}</span>
                            ${insets ? `<span class="gc-insets">${insets}</span>` : ''}
                        </div>`;
                    }).join('');
                    return `<div class="gc-row">
                        <div class="gc-robot" style="--charge:${charge ?? 0}%">
                            <b>${esc(r.id)}</b><span>${charge === null ? '—' : charge + '%'}</span>
                        </div>
                        <div class="gc-track">${blocks || '<span class="rv-gc-empty">当前时段无排期</span>'}</div>
                    </div>`;
                }).join('')}
                <div class="gc-grid" aria-hidden="true">${ticks.join('')}<i class="gc-now" style="left:${pct(now).toFixed(2)}%" title="当前时间"></i></div>
            </div>
        </div>
    </div>`;
}

// ---- Main V2 Review Screen Router ----
export function reviewScreen(path, data, features) {
    const parts = path.split('/');
    const [view, id = all, filter = all, range = 'day', hour = all] = parts;
    const { date, time } = data.snapshot;
    const plans = data.patrolSchedules;
    const due = inspectionQuality(data.inspectionChecks, time).due;
    const checks = data.inspectionChecks.map(c => due.find(d => d.id === c.id) || { ...c, outcome: 'pending' });
    const alertInfo = alertSummary(data.alerts);
    const open = alertInfo.open;
    const taskName = tid => plans.find(p => p.id === tid || p.taskId === tid)?.name || data.tasks[tid]?.taskName || tid;
    const status = c => outcomes[c.outcome] || '待核';
    const pointId = c => c.pointId || (c.target?.startsWith('IP-') ? c.target : null);
    const gap = c => ['missed', 'blocked', 'unknown'].includes(c.outcome);
    const from = range === 'recent' ? clock(Math.max(0, dateMinutes(time) - 240)) : '00:00';
    const inScope = c => c.due >= from && (hour === all || c.due.startsWith(hour + ':'));
    const inDueScope = c => inScope(c) && c.due <= time;
    const outcomeMatch = c => filter === all || (filter === 'gaps' ? gap(c) : c.outcome === filter);
    const ref = (p, f = all, h = hour) => ['checks', p, f, range, h].join('/');
    const taskChecks = p => checks.filter(c => c.scheduleId === p.id);

    const screen = (title, desc, html, target, kind = 'report') => ({ title, desc, html, target, kind, side: kind === 'inspector' });
    const report = (title, desc, html) => screen(title, desc, html, null, 'report');
    const card = (title, desc, html, target) => screen(title, desc, html, target, 'inspector');
    const evidence = (title, desc, html, target) => screen(title, desc, html, target, 'evidence');

    const measuredLabel = c => {
        if (c.measured === null || c.measured === undefined) return c.latest?.reason || '无读数';
        return `${c.measured}${c.unit ? ' ' + c.unit : ''}`;
    };

    const checkTable = rows => table(
        ['检查项', '方法', '应检', '实测', '判定标准', '结论'],
        rows.map(c => [
            link('check/' + c.id, esc(c.name)),
            esc(c.method || '—'),
            esc(c.due),
            esc(measuredLabel(c)),
            esc(c.standard || '标准待补'),
            badge(c.conclusion || status(c), c.outcome === 'valid' ? (c.conclusion?.includes('异常') ? 'warn' : 'safe') : gap(c) ? 'danger' : 'neutral')
        ])
    );

    const eventRowTable = rows => table(
        ['时间', '类型 / 级别', '事件 / 位置', '实测与判据摘要', '处置状态', '视频依据'],
        rows.map(a => {
            const eType = eventTypeOf(a);
            return [
                esc(a.time),
                `${badge(eventTypeLabels[eType], eType === 'warning' ? 'warn' : 'danger')} ${badge(levelLabels[a.level] || '待核', a.level === 'danger' ? 'danger' : a.level === 'warn' ? 'warn' : 'info')}`,
                `${link('item/' + a.id, esc(a.defect))}<small>${esc(a.source || '边巡边检')} · ${esc(a.loc || a.device)}</small>`,
                esc(a.criteria?.measuredText || a.eviResult),
                badge(a.state || '状态待核', a.state === '已发单处置' ? 'info' : 'warn'),
                videoBadge(a)
            ];
        })
    );

    // ==== 1. 统计分析窗：有效巡检率（画面 A） ====
    if (view === 'quality') {
        const rows = due.filter(inDueScope);
        const groupHour = id === 'hour';
        const groups = new Map();
        for (const c of rows) {
            const key = groupHour ? c.due.slice(0, 2) : c.scheduleId;
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(c);
        }
        const sorted = [...groups].sort((a, b) => b[1].filter(gap).length - a[1].filter(gap).length);
        const valid = rows.filter(c => c.outcome === 'valid').length;
        const gapCount = rows.filter(gap).length;
        const chartRows = sorted.map(([key, items]) => {
            const counts = { valid: 0, missed: 0, blocked: 0, unknown: 0, pending: 0 };
            for (const c of items) counts[c.outcome] = (counts[c.outcome] || 0) + 1;
            // Keep drill-down denominator identical to due items (<= snapshot time).
            const dest = ref(groupHour ? all : key, 'due', groupHour ? key : all);
            return {
                label: groupHour ? key + ':00 时段' : taskName(key),
                total: items.length,
                counts,
                rightText: `${percent(counts.valid, items.length)}（${counts.valid}/${items.length}）`,
                review: dest
            };
        });
        return report(
            '有效巡检率分析',
            `${range === 'recent' ? '最近 4 小时' : '今日'}　·　按应检时间归组（缺口优先）`,
            `<div class="rv-kpi-strip">
                <div class="rv-kpi is-primary"><strong>${percent(valid, rows.length)}</strong><span>有效巡检率（有效 ${valid} / 到期 ${rows.length}）</span></div>
                <div class="rv-kpi is-warn"><strong>${rows.filter(c => c.outcome === 'missed').length}</strong><span>漏检（无执行）</span></div>
                <div class="rv-kpi is-danger"><strong>${rows.filter(c => c.outcome === 'blocked').length}</strong><span>不可检（采集失败）</span></div>
                <div class="rv-kpi"><strong>${gapCount}</strong><span>${link(ref(all, 'gaps'), '查看全部缺口 ›')}</span></div>
            </div>
            <div class="rv-toolbar">
                ${tabs({ task: '按任务分布', hour: '按小时分布' }, groupHour ? 'hour' : 'task', k => `quality/${k}/all/${range}`)}
                ${tabs({ day: '当天', recent: '最近 4 小时' }, range, k => `quality/${id}/all/${k}`)}
            </div>
            ${stackedBarChart(chartRows)}
            ${section('支撑统计明细', table(
                [groupHour ? '时段' : '任务', '到期', '有效', '漏检', '不可检', '待核', '有效率', '缺口检查项'],
                sorted.map(([key, items]) => {
                    const dest = f => ref(groupHour ? all : key, f, groupHour ? key : all);
                    return [
                        groupHour ? key + ':00' : link('item/' + key, esc(taskName(key))),
                        link(dest('due'), items.length),
                        ...['valid', 'missed', 'blocked', 'unknown'].map(f => {
                            const n = items.filter(c => c.outcome === f).length;
                            return n ? link(dest(f), n) : '0';
                        }),
                        percent(items.filter(c => c.outcome === 'valid').length, items.length),
                        items.filter(gap).map(c => link('check/' + c.id, esc(c.name))).join('、') || '—'
                    ];
                })
            ))}
            ${bizAction('进入巡检统计', '巡检统计报表', '/inspection/statistics', { date, range, groupBy: groupHour ? 'hour' : 'task' })}`
        );
    }

    // ==== 2. 统计分析窗：检查记录 / 待补检与核验 ====
    if (view === 'checks') {
        const onlyDue = !['all', 'pending'].includes(filter);
        const scopeFn = onlyDue ? inDueScope : inScope;
        const rows = checks.filter(c => (id === all || c.scheduleId === id) && scopeFn(c) && (filter === 'due' ? c.outcome !== 'pending' : outcomeMatch(c)));
        const baseRows = checks.filter(c => (id === all || c.scheduleId === id) && scopeFn(c));
        const counts = { valid: 0, missed: 0, blocked: 0, unknown: 0, pending: 0 };
        for (const c of baseRows) counts[c.outcome] = (counts[c.outcome] || 0) + 1;
        const isGapView = filter === 'gaps' || filter === 'missed' || filter === 'blocked';
        const chartRows = isGapView
            ? [...new Set(rows.map(c => c.scheduleId))].map(sid => {
                const sub = rows.filter(c => c.scheduleId === sid);
                const cMap = { valid: 0, missed: 0, blocked: 0, unknown: 0, pending: 0 };
                for (const c of sub) cMap[c.outcome]++;
                return { label: taskName(sid), total: sub.length, counts: cMap, rightText: `${sub.length} 项缺口` };
            })
            : [{ label: id === all ? '当前范围结果分布' : taskName(id), total: baseRows.length, counts, rightText: `${baseRows.length} 项` }];
        return report(
            isGapView ? '待补检与核验' : (id === all ? '巡检检查记录' : taskName(id) + ' · 检查记录'),
            `${range === 'recent' ? '最近 4 小时' : '今日'}　·　共 ${rows.length} 项`,
            `${tabs({ all: '全部', due: '已到期', gaps: '有缺口', missed: '漏检', blocked: '不可检', pending: '待检' }, filter, f => ref(id, f))}
            ${stackedBarChart(chartRows, { empty: '当前范围暂无缺口项' })}
            ${checkTable(rows)}
            ${bizAction(isGapView ? '进入补检处理' : '进入巡检检查', isGapView ? '补检工单处理' : '巡检检查台账', isGapView ? '/inspection/recheck' : '/inspection/checks', { date, scheduleId: id === all ? undefined : id, filter })}`
        );
    }

    // ==== 3. 统计分析窗：当日巡检任务 ====
    if (view === 'plans') {
        const rows = plans.filter(p => id === all || (id === 'unassigned' ? p.state === 'pending' && !p.robotId : p.state === id));
        const chartRows = rows.map(p => {
            const cs = taskChecks(p);
            const counts = { valid: 0, missed: 0, blocked: 0, unknown: 0, pending: 0 };
            for (const c of cs) counts[c.outcome]++;
            return {
                label: p.name,
                total: cs.length || 1,
                counts: cs.length ? counts : { valid: 0, missed: 0, blocked: 0, unknown: 0, pending: 0 },
                rightText: cs.length ? `${counts.valid}/${cs.length} 有效` : '清单未提供',
                review: 'item/' + p.id
            };
        });
        return report(
            '当日巡检任务',
            `${planLabels[id] || id}　·　${rows.length} 项`,
            `${tabs(planLabels, id, k => 'plans/' + k)}
            ${stackedBarChart(chartRows)}
            ${table(
                ['任务名称', '计划时段', '类型 / 车辆', '执行状态', '总项', '有效', '漏检', '不可检', '待检'],
                rows.map(p => {
                    const cs = taskChecks(p);
                    return [
                        `${link('item/' + p.id, esc(p.name))}<small>${esc(p.id)}</small>`,
                        esc(p.window),
                        `${esc(p.type)} · ${esc(p.robotId || '待分配')}`,
                        badge(PATROL_STATUS[p.state], p.state === 'running' ? 'info' : p.state === 'completed' ? 'safe' : 'warn'),
                        cs.length ? link(ref(p.id), cs.length) : '未提供',
                        cs.length ? link(ref(p.id, 'valid'), cs.filter(c => c.outcome === 'valid').length) : '—',
                        cs.length ? link(ref(p.id, 'missed'), cs.filter(c => c.outcome === 'missed').length) : '—',
                        cs.length ? link(ref(p.id, 'blocked'), cs.filter(c => c.outcome === 'blocked').length) : '—',
                        cs.length ? link(ref(p.id, 'pending'), cs.filter(c => c.outcome === 'pending').length) : '—'
                    ];
                })
            )}
            ${bizAction(id === 'unassigned' ? '进入调度台' : '进入巡检管理', id === 'unassigned' ? '机器人调度台' : '巡检任务管理', id === 'unassigned' ? '/dispatch/unassigned' : '/inspection/plans', { date, status: id })}`
        );
    }

    // ==== 4. 统计分析窗：机器人车队 ====
    if (view === 'fleet') {
        const summaryData = fleetSummary(data.robots, data.workTickets, plans);
        const rows = data.robots.filter(r =>
            id === 'ready' ? fleetSummary([r], data.workTickets, plans).ready
                : id === 'executing' ? robotState(r) === 'executing'
                    : r.online === true
        );
        const roster = rs => table(
            ['车辆', '车型', '状态', '电量', '当前任务', '调度判断'],
            rs.map(r => {
                const occ = [
                    r.taskId && data.tasks[r.taskId]?.taskName,
                    ...data.workTickets.filter(w => w.robotId === r.id && w.state === 'guarding').map(w => '看护：' + w.name)
                ].filter(Boolean).join(' ＋ ') || '空闲';
                return [
                    link('item/' + r.id, esc(r.id)),
                    esc(r.robotType),
                    badge(r.online === true ? (r.label || '在线') : r.online === false ? '离线' : '待核', r.online === true ? 'safe' : 'danger'),
                    `<span class="rv-bat"><i style="width:${r.battery ?? 0}%"></i><b>${r.battery ?? '—'}%</b></span>`,
                    esc(occ),
                    dispatchBadge(r, data)
                ];
            }),
            `当前无${id === 'ready' ? '可立即调度' : fleetLabels[id] || ''}车辆`
        );
        return report(
            `${fleetLabels[id] || '全部'}机器人`,
            `在册 ${data.robots.length} 台　·　在线 ${summaryData.online}　·　执行中 ${summaryData.executing}　·　可调度 ${summaryData.ready}`,
            `${tabs(fleetLabels, id, k => 'fleet/' + k)}
            ${rows.length ? scheduleGantt(rows, data) : ''}
            ${roster(rows)}
            ${id === 'ready' && !rows.length ? `<details class="rv-details"><summary>查看全车占用日程与原因</summary>${scheduleGantt(data.robots, data)}${roster(data.robots)}</details>` : ''}
            ${bizAction('进入调度台', '机器人调度台', '/dispatch/fleet', { date, filter: id })}`
        );
    }

    // ==== 5. 统计分析窗：作业看护 ====
    if (view === 'guards') {
        const isExec = id === 'executions';
        const jobs = data.workTickets.filter(w => [all, 'executions'].includes(id) || w.state === id);
        const timelineHtml = `<div class="rv-chart-box">
            <div class="rv-chart-head"><span>作业时段与核验状态分布（当前筛选 ${jobs.length} 张）</span></div>
            <div class="rv-guard-bars">
                ${jobs.length ? jobs.map(w => {
                    const [s, e] = (w.window || '08:00–10:00').split('–').map(dateMinutes);
                    const left = Math.max(0, (s - 420) / 600 * 100).toFixed(1);
                    const width = Math.max(8, (e - s) / 600 * 100).toFixed(1);
                    const ver = w.executions?.at(-1)?.verification || '待核验';
                    return `<button type="button" class="rv-guard-row" data-review="item/${esc(w.id)}">
                        <span class="rv-guard-name">${esc(w.name)}<small>${esc(w.workLevel || w.workType || '')}</small></span>
                        <span class="rv-guard-track"><i class="is-${w.state}" style="left:${left}%;width:${width}%">${esc(w.window)}</i></span>
                        <span class="rv-guard-ver">${badge(ver, ver.includes('已核验') ? 'safe' : 'warn')}</span>
                    </button>`;
                }).join('') : '<p class="rv-empty">当前筛选下暂无作业排期</p>'}
            </div>
        </div>`;
        const rows = isExec
            ? jobs.flatMap(w => w.executions.map(e => [
                link('execution/' + e.id, esc(e.id)),
                esc(w.name),
                esc(w.workLevel || w.workType || '—'),
                `${esc(e.startedAt)}–${esc(e.endedAt || '进行中')}`,
                esc(w.robotId || '—'),
                badge(e.verification, 'safe'),
                esc(e.evidence)
            ]))
            : jobs.map(w => [
                `${link('item/' + w.id, esc(w.name))}<small>${esc(w.ticketNo)}</small>`,
                badge(w.workLevel || w.workType || '一般作业', w.workLevel?.includes('一级') ? 'danger' : 'warn'),
                esc(w.areaName),
                esc(w.window),
                esc(w.robotId || '待分配'),
                badge(WORK_STATUS[w.state], w.state === 'guarding' ? 'info' : w.state === 'completed' ? 'safe' : 'warn'),
                esc(w.executions?.at(-1)?.verification || '待核验')
            ]);
        return report(
            '作业看护总览',
            `${rows.length} ${isExec ? '次执行' : '张作业票'}`,
            `${tabs({ all: '全部作业票', executions: '执行记录', ...WORK_STATUS }, id, k => 'guards/' + k)}
            ${timelineHtml}
            ${table(
                isExec ? ['执行编号', '作业名称', '作业级别', '执行时段', '车辆', '核验结果', '留证'] : ['作业 / 票号', '类型 / 级别', '作业区域', '看护时段', '车辆', '看护状态', '核验'],
                rows
            )}
            ${bizAction('进入作业管理', '作业票与看护管理', '/work-permit/list', { date, status: id })}`
        );
    }

    // ==== 6. 统计分析窗：全量告警与预警事件 ====
    if (view === 'alerts') {
        const scoped = open.filter(a => id === all || a.taskId === id);
        // filter = all | alarm | warning | danger | warn
        const typeFilter = ['alarm', 'warning'].includes(filter) ? filter : all;
        const levelFilter = ['danger', 'warn', 'info'].includes(filter) ? filter : all;
        const baseFiltered = scoped.filter(a =>
            (typeFilter === all || eventTypeOf(a) === typeFilter) &&
            (levelFilter === all || a.level === levelFilter) &&
            (range === 'day' || a.state === range)
        );
        const matches = baseFiltered.filter(a => hour === all || a.time?.startsWith(hour + ':'));
        const alarmCount = matches.filter(a => eventTypeOf(a) === 'alarm').length;
        const warningCount = matches.filter(a => eventTypeOf(a) === 'warning').length;
        const critCount = matches.filter(a => a.level === 'danger').length;
        const realVid = matches.filter(a => videoKind(a) === 'real').length;
        const demoVid = matches.filter(a => videoKind(a) === 'demo').length;
        const noVid = matches.length - realVid - demoVid;
        const states = [...new Set(scoped.map(a => a.state).filter(Boolean))];
        const isWarnOnly = filter === 'warning';
        return report(
            id === all ? '全站告警与预警事件' : `${taskName(id)} · 告警与预警`,
            `当前筛选 ${matches.length} 起（共 ${scoped.length} 起 · 告警 ${alarmCount} · 预警 ${warningCount} · 严重 ${critCount}）`,
            `<div class="rv-kpi-strip">
                <div class="rv-kpi is-danger"><strong>${alarmCount}</strong><span>当前告警</span></div>
                <div class="rv-kpi is-warn"><strong>${warningCount}</strong><span>当前预警</span></div>
                <div class="rv-kpi is-primary"><strong>${critCount}</strong><span>严重未闭环</span></div>
                <div class="rv-kpi"><strong>${realVid} 实录</strong><span>演示 ${demoVid} · 无视频 ${noVid}</span></div>
            </div>
            <div class="rv-toolbar">
                ${tabs({ all: '全部', alarm: '仅告警', warning: '仅预警', danger: '严重', warn: '警告' }, filter, k => ['alerts', id, k, range, all].join('/'))}
                ${tabs({ day: '全部状态', ...Object.fromEntries(states.map(s => [s, s])) }, range, k => ['alerts', id, filter, k, all].join('/'))}
            </div>
            ${hourlyHistogram(baseFiltered, hour, h => ['alerts', id, filter, range, h].join('/'))}
            ${eventRowTable(matches)}
            ${bizAction(
                isWarnOnly ? '进入预警核查' : '进入告警处置',
                isWarnOnly ? '预警核查工作台' : '安全告警与预警处置中心',
                isWarnOnly ? '/warnings/center' : '/alerts/center',
                { date, scope: id, filter, state: range === 'day' ? undefined : range, hour: hour === all ? undefined : hour },
                [
                    id !== all ? link('alerts/all', '查看全站事件') : '<button type="button" class="rv-sec-btn" data-carousel>返回悬浮轮播</button>'
                ]
            )}`
        );
    }

    // ==== 7. 统计分析窗：沿线点位目录 ====
    if (view === 'points') {
        const rows = features.filter(f => f.kind === 'point' && (id === all || f.taskId === id));
        const reachedCount = rows.filter(p => p.reached).length;
        return report(
            '沿线巡检点目录',
            `${rows.length} 个停车位置（已到 ${reachedCount} · 待到 ${rows.length - reachedCount}）`,
            `<div class="rv-progress-strip">
                <span>到点进度 <b>${reachedCount} / ${rows.length}</b>（${percent(reachedCount, rows.length)}）</span>
                <div class="rv-pbar"><i style="width:${percent(reachedCount, rows.length)}"></i></div>
            </div>
            ${table(
                ['业务点名', '检查内容', '状态', '检查缺口', '事件'],
                rows.map(p => [
                    link('item/' + p.id, esc(p.name)),
                    esc(p.objects.map(o => `${o.name}（${o.method}）`).join('、')),
                    badge(p.reached ? '已到点' : '待巡检', p.reached ? 'safe' : 'neutral'),
                    checks.filter(c => pointId(c) === p.id && gap(c)).map(c => link('check/' + c.id, esc(c.name))).join('、') || '—',
                    open.filter(a => a.pointId === p.id).map(a => link('item/' + a.id, esc(a.defect))).join('、') || '—'
                ])
            )}
            ${bizAction('进入巡检管理', '巡检路线与点位管理', '/inspection/points', { taskId: id === all ? undefined : id })}`
        );
    }

    // ==== 8. 对象详情卡：单次检查（同窗切换 本次结果 / 历史趋势） ====
    if (view === 'check') {
        const c = checks.find(x => x.id === id);
        if (!c) return;
        const p = plans.find(x => x.id === c.scheduleId);
        const tab = filter === 'history' ? 'history' : 'result';
        const hasNum = Number.isFinite(c.measured) && (Number.isFinite(c.threshold) || Array.isArray(c.threshold));
        const thMax = Array.isArray(c.threshold) ? c.threshold[1] : c.threshold;
        const body = tab === 'history'
            ? `${trendChartSvg(c.history, { unit: c.unit, threshold: c.threshold })}
               ${section('同对象历史采样表', table(['日期', '时间', '采样结果', '状态'], (c.history || []).map(h => [
                   esc(h.date), esc(h.time), esc(String(h.value) + (Number.isFinite(h.value) && c.unit ? ' ' + c.unit : '')),
                   badge(h.status === 'normal' ? '正常' : '异常', h.status === 'normal' ? 'safe' : 'danger')
               ])))}`
            : `${hasNum ? numericCriteriaChart({
                    measured: c.measured, threshold: c.threshold,
                    min: Array.isArray(c.threshold) ? Math.floor(c.threshold[0] * 0.85) : 0,
                    max: Math.ceil(Math.max(c.measured, thMax) * 1.25), unit: c.unit
                }) : `<div class="rv-conclusion-card"><span>本次结论</span><strong>${esc(c.conclusion || status(c))}</strong><small>实测：${esc(measuredLabel(c))} · 标准：${esc(c.standard || '待补充')}</small></div>`}
               ${fields([
                   ['检查方法', esc(c.method || '—')],
                   ['判定标准', esc(c.standard || '待补充')],
                   ['应检时间', esc(c.due)],
                   ['实际采集', esc(c.latest?.time || '暂无执行记录')],
                   ['所属任务', esc(p?.name || c.scheduleId)],
                   ['执行车辆', esc(p?.robotId || '待分配')],
                   ['本次证据', esc(c.latest?.evidence || (c.outcome === 'missed' ? '漏检无本次影像' : '无有效取证'))],
                   ['缺失/失败原因', esc(c.latest?.reason || (c.outcome === 'missed' ? '未到达或未执行检查' : '—'))]
               ])}`;
        return card(
            c.name,
            `${c.id}　·　${status(c)}`,
            `${tabs({ result: '本次结果', history: '历史趋势' }, tab, k => `check/${c.id}/${k}`)}
            ${body}
            ${bizAction('进入巡检检查', '巡检检查详情', '/inspection/check-detail', { checkId: c.id, scheduleId: c.scheduleId, date }, [locateBtn(pointId(c))])}`,
            pointId(c)
        );
    }

    // ==== 9. 对象详情卡：看护执行 ====
    if (view === 'execution') {
        const w = data.workTickets.find(x => x.executions.some(e => e.id === id));
        if (!w) return;
        const e = w.executions.find(x => x.id === id);
        return card(
            `${w.name} · 看护执行`,
            `${id}　·　${w.ticketNo}`,
            `<div class="rv-work-hero">${badge(w.workType || '作业看护', 'info')} ${w.workLevel ? badge(w.workLevel, w.workLevel.includes('一级') ? 'danger' : 'warn') : ''} ${badge(e.verification, 'safe')}</div>
            ${fields([
                ['作业区域', esc(w.areaName)], ['执行车辆', esc(w.robotId || '—')],
                ['计划时段', esc(w.window)], ['实际执行', `${esc(e.startedAt)} – ${esc(e.endedAt || '进行中')}`],
                ['核验状态', esc(e.verification)], ['留证记录', esc(e.evidence)]
            ])}
            ${bizAction('进入作业票', '作业票与看护详情', '/work-permit/detail', { ticketNo: w.ticketNo, executionId: e.id }, [locateBtn(w.id)])}`,
            w.id
        );
    }

    // ==== 10. 对象详情卡：装置指标双值对比 ====
    if (view === 'sample') {
        const unit = data.businessOntology.units.find(u => u.id === id);
        const item = unit?.comparisons.find(c => c.system === filter);
        if (!item) return;
        const diff = compareSamples(item);
        const rVal = item.remote?.value, bVal = item.robot?.value;
        const maxV = Math.max(1, Math.abs(rVal || 0), Math.abs(bVal || 0)) * 1.15;
        const row = (name, s) => [name, s?.time || '时间待核', Number.isFinite(s?.value) ? `${s.value.toFixed(item.precision)} ${s.unit}` : '缺数据', badge(s?.quality === 'valid' ? '有效' : '待核', s?.quality === 'valid' ? 'safe' : 'warn')];
        return card(
            `${unit.name} · ${item.metric}`,
            `${filter} 双源对比`,
            `<div class="rv-chart-box">
                <div class="rv-chart-head"><span>远端 vs 机器人双值对比</span><b>偏差 ${esc(diff.reason || `${diff.delta > 0 ? '+' : ''}${diff.delta} ${diff.unit}`)}</b></div>
                <div class="rv-dual-bars">
                    <div class="rv-dual-row"><span>远端 · ${esc(filter)}</span><div><i style="width:${Math.min(100, (rVal / maxV * 100)).toFixed(1)}%;background:#7dd3fc"></i></div><b>${rVal?.toFixed(item.precision)} ${esc(item.remote?.unit || '')}</b></div>
                    <div class="rv-dual-row"><span>机器人采集</span><div><i style="width:${Math.min(100, (bVal / maxV * 100)).toFixed(1)}%;background:#f5c26b"></i></div><b>${bVal?.toFixed(item.precision)} ${esc(item.robot?.unit || '')}</b></div>
                </div>
            </div>
            ${dualTrendSvg(item.history, item.precision, item.remote?.unit || '')}
            ${table(['来源', '采样时间', '采样值', '质量'], [row('远端 · ' + filter, item.remote), row('机器人', item.robot)])}
            ${fields([['偏差（机器人减远端）', esc(diff.reason || `${diff.delta > 0 ? '+' : ''}${diff.delta} ${diff.unit}`)], ['判定阈值', '暂未配置阈值（当前仅作双源偏差比对）']])}
            ${bizAction('进入装置监测', '装置监测与比对', '/process/monitor', { unitId: unit.id, system: filter, metric: item.metric, date })}`
        );
    }

    // ==== 11. 对象详情卡：充电时段 ====
    if (view === 'charge') {
        const s = data.chargingSchedules[Number(id)];
        if (!s) return;
        const planState = time < s.window.slice(0, 5) ? '待执行' : time >= s.window.slice(-5) ? '时段已结束' : '充电时段内';
        return card(
            `充电安排 · ${s.robotId}`,
            `今日　·　${s.window}`,
            `${scheduleGantt(data.robots.filter(r => r.id === s.robotId), data)}
            ${fields([['车辆', esc(s.robotId)], ['充电站点', esc(s.dockId)], ['计划时段', esc(s.window)], ['当前状态', badge(planState, planState === '充电时段内' ? 'safe' : 'info')], ['充电功率', '暂无实时功率数据']])}
            ${bizAction('进入充电管理', '充电站与补能管理', '/charging/schedule', { robotId: s.robotId, dockId: s.dockId, window: s.window, date }, [locateBtn(s.dockId)])}`,
            s.dockId
        );
    }

    if (view !== 'item') return;

    // ==== 12. 证据详情窗：告警 / 预警单条详情（画面 B） ====
    const alertItem = data.alerts.find(a => a.id === id);
    if (alertItem) {
        const eType = eventTypeOf(alertItem);
        const typeLabel = eventTypeLabels[eType];
        const lvlLabel = levelLabels[alertItem.level] || '待核';
        const vid = alertItem.video || { status: 'missing', reason: '当前事件未关联视频片段' };
        const crit = alertItem.criteria || {};
        const criteriaVisual = (crit.kind === 'spectrum'
            ? spectrumChart(crit)
            : crit.kind === 'numeric'
                ? numericCriteriaChart(crit)
                : `<div class="rv-conclusion-card is-rec">
                    <span>识别与判定依据</span>
                    <strong>${esc(crit.measuredText || alertItem.eviResult)}</strong>
                    <small>标准：${esc(crit.standardText || '待补充')}</small>
                </div>`) + (crit.sensorSeries?.length
            ? sensorLineChartSvg(crit.sensorSeries, {
                title: crit.sensorTitle || '传感器实时曲线',
                unit: crit.unit || '',
                threshold: crit.threshold,
                warnThreshold: crit.warnThreshold,
                alarmThreshold: crit.alarmThreshold
            })
            : '');

        const videoPane = vid.status === 'ready'
            ? `<div class="rv-video-shell" data-video-player="${esc(alertItem.id)}">
                <div class="rv-video-stage">
                    <canvas class="rv-video-canvas" width="640" height="360"></canvas>
                    <span class="rv-video-demo-tag">演示视频</span>
                    <button type="button" class="rv-video-bigplay" data-v-play aria-label="播放事件视频">▶</button>
                </div>
                <div class="rv-video-controls">
                    <button type="button" class="rv-v-btn" data-v-play aria-label="播放或暂停">▶</button>
                    <span class="rv-v-time" data-v-time>00:${String(vid.eventOffset || 0).padStart(2, '0')} / 00:${String(vid.duration || 30).padStart(2, '0')}</span>
                    <div class="rv-v-scrubber" data-v-scrub role="slider" aria-label="视频进度" tabindex="0">
                        <div class="rv-v-prog" data-v-prog style="width:${Math.round((vid.eventOffset || 0) / (vid.duration || 30) * 100)}%"></div>
                        <i class="rv-v-marker" style="left:${Math.round((vid.eventOffset || 0) / (vid.duration || 30) * 100)}%" title="事件发生时刻 ${esc(alertItem.time)}"></i>
                    </div>
                    <button type="button" class="rv-v-btn" data-v-full title="全画面查看">⛶</button>
                </div>
                <div class="rv-video-meta">
                    <span>机位：${esc(vid.camera)}</span>
                    <span>覆盖时段：${esc(vid.coverage)}</span>
                    ${(vid.channels?.length || 0) > 1 ? `<span class="rv-v-channels">${vid.channels.map((ch, idx) => `<button type="button" class="rv-v-ch${idx === 0 ? ' is-active' : ''}" data-v-ch="${esc(ch.id)}">${esc(ch.label)}</button>`).join('')}</span>` : ''}
                </div>
            </div>`
            : `<div class="rv-video-gap">
                <div class="rv-video-gap-icon">🎬</div>
                <strong>${vid.status === 'none' ? '无相关现场视频' : '视频证据缺口（未生成有效录像）'}</strong>
                <p>${esc(vid.reason || '当前事件未关联现场录像片段，请结合右侧实测数据与判定依据核查。')}</p>
                <div class="rv-video-gap-meta"><span>来源机位：${esc(vid.camera || '—')}</span><span>采集时间：${esc(vid.capturedAt || alertItem.time)}</span></div>
                ${vid.status === 'missing' ? `<button type="button" class="rv-sec-btn" data-v-retry>重试拉取录像</button>` : ''}
            </div>`;

        const timelineHtml = (alertItem.timeline || []).length
            ? `<div class="rv-ev-timeline">
                ${alertItem.timeline.map(step => `<div class="rv-tl-node is-${step.status || 'info'}"><time>${esc(step.time)}</time><span>${esc(step.label)}</span></div>`).join('')}
            </div>`
            : '';

        const locateTarget = alertItem.pointId || alertItem.apId || (alertItem.coords ? alertItem.id : null);
        const canLocate = Boolean(locateTarget && (alertItem.coords || features.some(f => f.id === locateTarget && f.coords)));
        return evidence(
            alertItem.defect,
            `${badge(typeLabel, eType === 'warning' ? 'warn' : 'danger')} ${badge(lvlLabel, alertItem.level === 'danger' ? 'danger' : alertItem.level === 'warn' ? 'warn' : 'info')} ${badge(alertItem.state || '状态待核', 'neutral')} <span>${esc(alertItem.id)}</span> <time>今日 ${esc(alertItem.time)}</time>`,
            `<div class="rv-evidence-grid">
                <div class="rv-evidence-left">${videoPane}</div>
                <div class="rv-evidence-right">
                    <div class="rv-conclusion-box">
                        <span class="rv-kicker">AI结论摘要</span>
                        <p>${esc(crit.conclusion || alertItem.eviResult)}</p>
                    </div>
                    ${criteriaVisual}
                    ${fields([
                        ['设备与位置', `${esc(alertItem.device)} · ${esc(alertItem.loc)}`],
                        ['事件来源', esc(alertItem.source || '边巡边检')],
                        ['规则 / 模型', esc(crit.ruleSource || '规则来源待接入')],
                        ['上次记录', `${esc(alertItem.lastTime)} · ${esc(alertItem.lastResult)}`],
                        ['当前处置状态', badge(alertItem.state || '待核', alertItem.state === '已发单处置' ? 'info' : 'warn')],
                        ['建议动作', esc(alertItem.next || '进入业务系统核查')]
                    ])}
                </div>
            </div>
            ${timelineHtml ? section('本次事件状态时间轴', timelineHtml) : ''}
            ${bizAction(
                eType === 'warning' ? '进入预警核查' : '进入告警处置',
                eType === 'warning' ? '预警核查工作台' : '告警处置工作台',
                eType === 'warning' ? '/warnings/verify' : '/alerts/handle',
                { eventId: alertItem.id, eventType: eType, date },
                [
                    canLocate ? locateBtn(locateTarget) : '<span class="rv-loc-none">无地图坐标（装置趋势）</span>',
                    vid.status === 'ready' ? '<button type="button" class="rv-sec-btn" data-v-full>全画面视频</button>' : ''
                ]
            )}`,
            canLocate ? locateTarget : null
        );
    }

    // ==== 13. 对象详情卡：单任务 / 计划（同窗切换 检查结果 / 本任务事件 / 执行过程） ====
    const p = plans.find(x => x.id === id || x.taskId === id);
    if (p) {
        const task = data.tasks[p.taskId];
        const pts = features.filter(f => f.kind === 'point' && f.taskId === p.taskId);
        const cs = taskChecks(p);
        const as = p.taskId ? open.filter(a => a.taskId === p.taskId) : [];
        const reached = pts.filter(x => x.reached).length;
        const tab = ['results', 'events', 'process'].includes(filter) ? filter : 'results';
        const counts = { valid: 0, missed: 0, blocked: 0, unknown: 0, pending: 0 };
        for (const c of cs) counts[c.outcome]++;
        const future = cs.filter(c => c.outcome === 'pending').sort((a, b) => a.due.localeCompare(b.due))[0];
        const tabBody = tab === 'events'
            ? (as.length ? eventRowTable(as) : '<p class="rv-empty">本任务当前无未闭环告警或预警</p>')
            : tab === 'process'
                ? (task?.timeline?.nodes?.length
                    ? `<div class="rv-proc-rule">取证逻辑：<b>定点巡检</b>（停靠云台锁定，输出稳定录像／声纹／热成像／表计数据） · <b>边巡边检</b>（行进中广角连续扫视，截取事件片段）</div>
                       <div class="rv-ev-timeline is-vertical">${task.timeline.nodes.map(n => `<div class="rv-tl-node is-${n.status === 'danger' ? 'danger' : n.status === 'warn' ? 'warn' : 'info'}">
                           <div class="rv-tl-head"><time>${esc(n.time)}</time>${n.captureMode ? badge(n.captureMode, n.captureMode === '定点巡检' ? 'info' : 'warn') : ''}</div>
                           <span><b>${esc(n.name)}</b> ${esc(n.res || '')}</span>
                           ${n.captureDesc ? `<small class="rv-tl-cap">${esc(n.captureDesc)}</small>` : ''}
                       </div>`).join('')}</div>`
                    : '<p class="rv-empty">暂无执行过程记录</p>')
                : (cs.length ? checkTable(cs) : '<p class="rv-empty">计划检查清单尚未提供</p>');
        const isUnassigned = p.state === 'pending' && !p.robotId;
        return card(
            p.name,
            `${p.id}${p.taskId ? ' · ' + p.taskId : ''}　·　${PATROL_STATUS[p.state]}`,
            `<div class="rv-dual-progress">
                ${task ? `<div class="rv-prog-item">
                    <div><span>到点进度</span><b>已到 ${reached} / ${pts.length} 点（${task.prog || '—'}）</b></div>
                    <div class="rv-pbar"><i style="width:${task.prog || '0%'}"></i></div>
                </div>` : ''}
                <div class="rv-prog-item">
                    <div><span>检查结果（${cs.length ? `有效 ${counts.valid} / 共 ${cs.length}` : '清单未提供'}）</span><b>${cs.length ? `缺口 ${counts.missed + counts.blocked} 项` : '缺口：清单未提供'}</b></div>
                    ${stackedBarChart(cs.length ? [{ label: '本任务', total: cs.length, counts, rightText: percent(counts.valid, cs.length) }] : [], { empty: '计划检查清单尚未提供' })}
                </div>
            </div>
            ${fields([
                ['计划时段', esc(p.window)],
                ['执行车辆', `${esc(p.type)} · ${esc(p.robotId || '待分配')}`],
                ['当前阶段', esc(task?.stage || PATROL_STATUS[p.state])],
                ['下一检查项', !cs.length ? '清单未提供' : future ? `${esc(future.due)} · ${esc(future.name)}` : '无待检项']
            ])}
            ${tabs({ results: `检查结果 (${cs.length})`, events: `本任务事件 (${as.length})`, process: '执行过程' }, tab, k => `item/${p.id}/${k}`)}
            ${tabBody}
            ${bizAction(
                isUnassigned ? '进入调度台' : '进入巡检管理',
                isUnassigned ? '机器人调度台' : '巡检任务管理',
                isUnassigned ? '/dispatch/assign' : '/inspection/task-detail',
                { planId: p.id, taskId: p.taskId, date },
                [locateBtn(p.taskId)]
            )}`,
            p.taskId
        );
    }

    // ==== 14. 对象详情卡：单个巡检对象（聚焦该对象，同窗切换 本次结果 / 历史趋势） ====
    const item = features.find(f => f.id === id);
    const objPoint = !item && features.find(f => f.objects?.some(o => o.id === id));
    if (objPoint) {
        const o = objPoint.objects.find(x => x.id === id);
        const objChecks = checks.filter(c => c.objectId === id);
        const primaryCheck = objChecks[0];
        const tab = filter === 'history' ? 'history' : 'result';
        return card(
            `${o.name} · ${o.method}`,
            `${objPoint.name}　·　${o.id}`,
            `${tabs({ result: '本次结果', history: '历史趋势' }, tab, k => `item/${o.id}/${k}`)}
            ${tab === 'history'
                ? trendChartSvg(primaryCheck?.history, { unit: primaryCheck?.unit, threshold: primaryCheck?.threshold })
                : (primaryCheck
                    ? `${Number.isFinite(primaryCheck.measured) && Number.isFinite(primaryCheck.threshold)
                        ? numericCriteriaChart({ measured: primaryCheck.measured, threshold: primaryCheck.threshold, min: 0, max: Math.ceil(Math.max(primaryCheck.measured, primaryCheck.threshold) * 1.25), unit: primaryCheck.unit })
                        : `<div class="rv-conclusion-card"><span>本次结论</span><strong>${esc(primaryCheck.conclusion || status(primaryCheck))}</strong><small>实测：${esc(measuredLabel(primaryCheck))} · 标准：${esc(primaryCheck.standard || '待补充')}</small></div>`}
                       ${fields([['所在点位', esc(objPoint.name)], ['检查方法', esc(o.method)], ['应检时间', esc(primaryCheck.due)], ['实际采集', esc(primaryCheck.latest?.time || '暂无执行')]])}`
                    : '<p class="rv-empty">当前对象尚无本次检查记录</p>')}
            ${bizAction('进入巡检检查', '对象巡检检查', '/inspection/object-check', { pointId: objPoint.id, objectId: o.id, date }, [locateBtn(objPoint.id)])}`,
            objPoint.id
        );
    }
    if (!item) return;

    // ==== 15. 对象详情卡：巡检点位（画面 C，同窗切换 本次结果 / 历史趋势） ====
    if (item.kind === 'point') {
        const ptChecks = checks.filter(c => pointId(c) === id);
        // Put abnormal/gap checks first for default object selection only.
        const sortedChecks = [...ptChecks].sort((a, b) => {
            const rank = c => (c.conclusion?.includes('异常') || gap(c)) ? 0 : 1;
            return rank(a) - rank(b);
        });
        const tab = filter === 'history' ? 'history' : 'result';
        const selectedObjId = range !== 'day' && item.objects.some(o => o.id === range)
            ? range
            : (sortedChecks[0]?.objectId || item.objects[0]?.id);
        const selectedObj = item.objects.find(o => o.id === selectedObjId);
        // Strict match by objectId: NEVER fall back to another object's check!
        const activeCheck = ptChecks.find(c => c.objectId === selectedObjId) || null;
        const objTabs = item.objects.length > 1
            ? `<div class="rv-obj-pills">${item.objects.map(o =>
                `<button type="button" class="rv-pill${o.id === selectedObjId ? ' is-active' : ''}" data-review="item/${esc(id)}/${tab}/${esc(o.id)}">${esc(o.name)} · ${esc(o.method)}</button>`
            ).join('')}</div>`
            : '';
        const matrixRows = item.objects.map(o => {
            const c = ptChecks.find(x => x.objectId === o.id);
            return [
                esc(o.name),
                esc(o.method),
                c ? esc(measuredLabel(c)) : '暂无记录',
                c ? esc(c.standard || '待补充') : '—',
                c ? badge(c.conclusion || status(c), c.conclusion?.includes('异常') || gap(c) ? 'danger' : c.outcome === 'valid' ? 'safe' : 'neutral') : badge('无记录', 'muted'),
                c ? esc(c.latest?.time || c.due) : '—'
            ];
        });
        const timeDesc = activeCheck?.due
            ? `应检 ${activeCheck.due}`
            : (item.plannedTime ? `计划检查 ${item.plannedTime}` : '当前对象无应检时间');
        const body = tab === 'history'
            ? `${objTabs}
               ${activeCheck
                    ? `${trendChartSvg(activeCheck.history, { unit: activeCheck.unit, threshold: activeCheck.threshold })}
                       ${activeCheck.history?.length ? section('采样明细核对', table(['日期', '时间', '数值 / 结果', '状态'], activeCheck.history.map(h => [
                           esc(h.date), esc(h.time), esc(String(h.value) + (Number.isFinite(h.value) && activeCheck.unit ? ' ' + activeCheck.unit : '')),
                           badge(h.status === 'normal' ? '正常' : '异常', h.status === 'normal' ? 'safe' : 'danger')
                       ]))) : ''}`
                    : `<p class="rv-empty">当前所选对象（${esc(selectedObj?.name || selectedObjId || '未指定')}）暂无历史采样记录</p>`}`
            : `${objTabs}
               ${activeCheck ? (Number.isFinite(activeCheck.measured) && (Number.isFinite(activeCheck.threshold) || Array.isArray(activeCheck.threshold))
                    ? numericCriteriaChart({
                        measured: activeCheck.measured,
                        threshold: activeCheck.threshold,
                        min: Array.isArray(activeCheck.threshold) ? Math.floor(activeCheck.threshold[0] * 0.85) : 0,
                        max: Math.ceil(Math.max(activeCheck.measured, Array.isArray(activeCheck.threshold) ? activeCheck.threshold[1] : activeCheck.threshold) * 1.25),
                        unit: activeCheck.unit
                    })
                    : `<div class="rv-conclusion-card"><span>${esc(activeCheck.name)} · 本次结论</span><strong>${esc(activeCheck.conclusion || status(activeCheck))}</strong><small>实测：${esc(measuredLabel(activeCheck))} · 标准：${esc(activeCheck.standard || '待补充')}</small></div>`)
                : `<p class="rv-empty">当前所选对象（${esc(selectedObj?.name || selectedObjId || '未指定')}）暂无本次检查记录</p>`}
               ${section('该点对象检查结果矩阵', table(['对象', '方法', '实测', '判定标准', '结论', '时间'], matrixRows))}`;
        return card(
            item.name,
            `${item.reached ? '已到点' : '待到点'}　·　${timeDesc}　·　${item.id}`,
            `${tabs({ result: '本次结果', history: '历史趋势' }, tab, k => `item/${id}/${k}/${selectedObjId || 'day'}`)}
            ${body}
            ${bizAction('进入巡检检查', '点位巡检检查', '/inspection/point-check', { pointId: id, objectId: selectedObjId, date }, [locateBtn(id)])}`,
            id
        );
    }

    // ==== 16. 对象详情卡：单车详情 ====
    if (item.kind === 'robot') {
        const task = item.taskId ? data.tasks[item.taskId] : null;
        const guards = data.workTickets.filter(w => w.robotId === id && w.state === 'guarding');
        return card(
            `${id} · ${item.robotType}`,
            `${item.model}　·　${item.online === true ? '在线' : item.online === false ? '离线' : '待核'}　·　${item.label}`,
            `<div class="rv-robot-hero">
                <div class="rv-robot-bat"><span>剩余电量</span><div class="rv-bat is-lg"><i style="width:${item.battery ?? 0}%"></i><b>${item.battery ?? '—'}%</b></div></div>
                <div><span>调度判断</span>${dispatchBadge(item, data)}</div>
            </div>
            ${scheduleGantt([item], data)}
            ${fields([
                ['当前巡检', esc(task ? `${task.taskName}（${task.prog || '进行中'}）` : '无执行巡检')],
                ['当前阶段', esc(task?.stage || item.label)],
                ['并行看护', esc(guards.map(w => `${w.name}（${w.workLevel || w.window}）`).join('、') || '无')],
                ['里程统计', `今日 ${item.dayKm ?? '—'} km · 累计 ${item.totalKm?.toLocaleString('en-US') || '待核'} km`]
            ])}
            <p class="rv-hint">远程驾驶与云台控制请通过下方入口前往远程控制台操作。</p>
            ${bizAction('进入调度台', '机器人调度台', '/dispatch/robot', { robotId: id, date }, [
                locateBtn(id),
                `<button type="button" class="rv-sec-btn" data-biz-jump="${esc(JSON.stringify({ label: '进入远程控制', system: '机器人远程控制台', targetPath: '/remote-control', params: { robotId: id } }))}">进入远程控制 ↗</button>`
            ])}`,
            id
        );
    }

    // ==== 17. 对象详情卡：单张作业票 / 看护 ====
    if (item.kind === 'work') {
        const exec = item.executions?.at(-1);
        const [ps, pe] = (item.window || '09:00–11:30').split('–');
        const pStart = dateMinutes(ps), pEnd = dateMinutes(pe);
        const span = Math.max(1, pEnd - pStart);
        let actualLeft = 0, actualWidth = 0, actualLabel = '尚未开始';
        if (exec?.startedAt) {
            const aStart = dateMinutes(exec.startedAt);
            const aEnd = exec.endedAt ? dateMinutes(exec.endedAt) : dateMinutes(time);
            actualLeft = Math.max(0, Math.min(100, (aStart - pStart) / span * 100));
            actualWidth = Math.max(0, Math.min(100 - actualLeft, (aEnd - aStart) / span * 100));
            const pctText = `${Math.round(actualWidth * 10) / 10}%`;
            actualLabel = `${exec.startedAt}–${exec.endedAt || '进行中'}（${pctText}）`;
        }
        return card(
            item.name,
            `${WORK_STATUS[item.state]}　·　${item.ticketNo}`,
            `<div class="rv-work-hero">
                ${badge(item.workType || '特殊作业', 'info')}
                ${item.workLevel ? badge(item.workLevel, item.workLevel.includes('一级') ? 'danger' : 'warn') : badge('作业级别未提供', 'muted')}
                ${badge(exec?.verification || '待核验', exec?.verification?.includes('已核验') ? 'safe' : 'warn')}
            </div>
            <div class="rv-chart-box">
                <div class="rv-chart-head"><span>计划 vs 实际看护时间轴</span></div>
                <div class="rv-work-tl">
                    <div><span>计划时段</span><div class="rv-pbar"><i style="width:100%;background:#38bdf8"></i></div><b>${esc(ps)}–${esc(pe)}</b></div>
                    <div><span>实际看护</span><div class="rv-pbar"><i style="margin-left:${actualLeft.toFixed(1)}%;width:${actualWidth.toFixed(1)}%;background:#f59e0b"></i></div><b>${esc(actualLabel)}</b></div>
                </div>
            </div>
            ${fields([
                ...(item.keyAttrs || []),
                ['作业区域', esc(item.areaName)],
                ['看护方式', esc(item.method)],
                ['执行车辆', esc(item.robotId || '待分配')],
                ['核验与留证', exec ? `${esc(exec.verification)} · ${esc(exec.evidence)}` : '尚未执行']
            ])}
            ${bizAction('进入作业票', '作业票与看护管理', '/work-permit/detail', { ticketNo: item.ticketNo, workId: item.id, date }, [locateBtn(id)])}`,
            id
        );
    }

    // ==== 18. 对象详情卡：AP 设备 ====
    if (item.kind === 'ap') {
        const incident = open.find(a => a.apId === id);
        const isOffline = item.online === false || item.status === 'danger';
        const statusBand = item.statusHistory?.length
            ? `<div class="rv-ribbon-box">
                <div class="rv-chart-head"><span>在线状态采样时间带</span></div>
                <div class="rv-ribbon">
                    ${item.statusHistory.map(h => `<div class="rv-ribbon-item is-${h.online ? 'normal' : 'danger'}"><b>${h.online ? '在线' : '离线'}</b><small>${esc(h.time)}</small></div>`).join('')}
                </div>
            </div>`
            : `<p class="rv-empty">暂无该设备近期在线历史采样记录，以下展示最近一次上报状态。</p>`;
        return card(
            item.name,
            `${id}　·　${isOffline ? '离线' : '在线'}`,
            `${statusBand}
            ${fields([
                ['所在区域', `${esc(item.area)} 区`],
                ['信号强度（上次采样）', esc(item.signal)],
                ['接入终端（上次采样）', esc(item.users)],
                ['采样时间', esc(item.sampledAt || '未提供')],
                ['最后在线 / 状态', isOffline ? `${esc(incident?.lastTime || '待核')}（离线时长待核）` : esc(item.uptime)]
            ])}
            ${incident ? section('当前设备事件', eventRowTable([incident])) : ''}
            ${bizAction('进入设备监测', '通信与网络设备监测', '/devices/ap-detail', { apId: id, date }, [locateBtn(id)])}`,
            id
        );
    }

    // ==== 19. 对象详情卡：充电站 ====
    if (item.kind === 'dock') {
        const dockScheds = data.chargingSchedules.filter(s => s.dockId === id);
        return card(
            item.name,
            `${id}　·　充电站`,
            `${fields([
                ['当前占用', esc(item.bot || '待核')],
                ['排队车辆', esc(item.queueCount ?? '待核')],
                ['站点电压', esc(item.voltage || '待核')],
                ['上次服务车辆', esc(item.lastRobot || '—')]
            ])}
            ${section('当日充电排期', dockScheds.length
                ? table(['车辆', '计划时段', '状态'], dockScheds.map(s => [
                    esc(s.robotId), esc(s.window),
                    badge(time < s.window.slice(0, 5) ? '待执行' : time >= s.window.slice(-5) ? '已结束' : '时段内', 'info')
                ]))
                : '<p class="rv-empty">当日暂无充电排期</p>')}
            ${bizAction('进入充电管理', '充电站运维管理', '/charging/dock', { dockId: id, date }, [locateBtn(id)])}`,
            id
        );
    }
}
