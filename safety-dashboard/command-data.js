import { isOpenAlert } from './site-model.js';

// All times refer to the same day in the snapshot, independent of the browser clock.
export function inspectionQuality(checks, asOf) {
    const summary = { valid: 0, missed: 0, blocked: 0, unknown: 0, due: [], rate: null };
    for (const check of checks) {
        if (!check.due || check.due > asOf) continue;
        const latest = check.attempts?.reduce((last, result) => {
            if (!result.time || result.time > asOf || (last && last.time > result.time)) return last;
            return result;
        }, null);
        let outcome = 'unknown';
        if (latest?.outcome === 'valid' && latest.evidence) outcome = 'valid';
        else if (latest?.outcome === 'blocked') outcome = 'blocked';
        else if (latest?.outcome === 'missed' || (Array.isArray(check.attempts) && !latest)) outcome = 'missed';
        summary[outcome]++;
        summary.due.push({ ...check, latest, outcome });
    }
    if (summary.due.length) summary.rate = Math.round(1000 * summary.valid / summary.due.length) / 10;
    return summary;
}

export function robotState(robot) {
    if (robot.status === 'danger' || robot.status === 'fault') return 'fault';
    if (robot.online === false) return 'offline';
    if (robot.online !== true || !robot.status) return 'unknown';
    if (robot.status === 'charging') return 'charging';
    if (robot.status === 'returning' || robot.label === '返航中') return 'returning';
    if (robot.status !== 'safe') return 'unknown';
    if (robot.taskId) return 'executing';
    return 'standby';
}

export function fleetSummary(robots, guards, patrols) {
    const occupied = new Set([
        ...guards.filter(g => ['guarding', 'paused'].includes(g.state)),
        ...patrols.filter(p => p.state === 'running')
    ].map(item => item.robotId));
    const counts = { online: 0, ready: 0, executing: 0, charging: 0, fault: 0, returning: 0, standby: 0, offline: 0, unknown: 0 };
    for (const robot of robots) {
        const state = robotState(robot);
        counts[state]++;
        if (robot.online === true) counts.online++;
        if (state === 'standby' && robot.dispatchable === true && !occupied.has(robot.id)) counts.ready++;
    }
    return counts;
}

function clockMinutes(text) {
    if (text === '24:00') return 1440;
    if (typeof text !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) return NaN;
    const [hour, minute] = text.split(':').map(Number);
    return hour * 60 + minute;
}

// Keep one full hour before the snapshot hour where possible. Clip the drawing,
// preserving the original interval for labels and detail views.
export function nearbySchedule(asOf, items) {
    const now = clockMinutes(asOf);
    if (!Number.isFinite(now) || now >= 1440) return null;
    const span = 5 * 60;
    const first = Math.max(0, Math.min(1440 - span, Math.floor(now / 60) * 60 - 60));
    const last = first + span;
    const entries = [];
    for (const item of items) {
        if (!item.robotId || typeof item.window !== 'string') continue;
        const bounds = item.window.split('–');
        if (bounds.length !== 2) continue;
        const start = Math.max(first, clockMinutes(bounds[0]));
        const end = Math.min(last, clockMinutes(bounds[1]));
        if (start < end) entries.push({ ...item, start, end });
    }
    return { now, first, last, entries: entries.sort((a, b) => a.start - b.start) };
}

// A linked guard fully within a patrol uses the same interval. Other work
// keeps its own entry, including work outside the patrol's displayed range.
export function groupRobotSchedule(entries, robotId) {
    const events = entries.filter(entry => entry.robotId === robotId);
    const groups = new Map(events.map(entry => [entry, []]));
    const embedded = new Set();
    for (const guard of events) {
        if (guard.kind !== 'guard' || !guard.shared || !guard.linkedTaskId) continue;
        const patrol = events.find(entry => entry.kind === 'patrol' && entry.taskId === guard.linkedTaskId
            && entry.start <= guard.start && entry.end >= guard.end);
        if (!patrol) continue;
        groups.get(patrol).push(guard);
        embedded.add(guard);
    }
    return events.filter(entry => !embedded.has(entry)).map(entry => ({ ...entry, guards: groups.get(entry) }));
}

export function guardSummary(guards) {
    const permits = new Set();
    const executions = new Set();
    const counts = { guarding: 0, pending: 0, completed: 0, paused: 0, terminated: 0, unknown: 0 };
    for (const guard of guards) {
        if (guard.ticketNo) permits.add(guard.ticketNo);
        for (const run of guard.executions || []) {
            if (run.id && run.startedAt) executions.add(run.id);
        }
        counts[Object.hasOwn(counts, guard.state) ? guard.state : 'unknown']++;
    }
    return { ...counts, permits: permits.size, tasks: guards.length, executions: executions.size };
}

export function alertSummary(alerts) {
    const open = alerts.filter(isOpenAlert).sort((a, b) => b.time.localeCompare(a.time));
    const critical = open.filter(a => a.level === 'danger');
    const others = open.filter(a => a.level !== 'danger');
    const dispatched = open.filter(a => a.state === '已发单处置').length;
    const ordered = [...critical, ...others];
    const alarms = ordered.filter(a => (a.eventType || 'alarm') === 'alarm');
    const warnings = ordered.filter(a => a.eventType === 'warning');
    return { open: ordered, critical, others, dispatched, alarms, warnings };
}

export function compareSamples(item) {
    const { remote, robot } = item;
    if (!Number.isFinite(remote?.value) || !Number.isFinite(robot?.value)) return { reason: '缺数据' };
    if (remote.quality !== 'valid' || robot.quality !== 'valid') return { reason: '待复核' };
    if (!remote.time || remote.time !== robot.time) return { reason: '不同步' };
    if (!remote.unit || remote.unit !== robot.unit) return { reason: '单位不符' };
    const delta = Number((robot.value - remote.value).toFixed(item.precision ?? 2));
    return { delta, unit: remote.unit === '%' ? '百分点' : remote.unit };
}
