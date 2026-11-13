/** Observed contacts and stable slots produce fleet intent; the host retains movement, shots and resource authority. */
import type { FleetStance, FleetRole, Weapon, Ship, Available, SensorRange, PlannerOptions, PlanState, Cohort, Goal, PlannerSnapshot } from './fleet-tactics-types';
export function createFleetTacticsApi() {
    const VERSION = 'fleet-ai-v2', STANCES = Object.freeze(['balanced', 'aggressive', 'defensive']), ROLES = Object.freeze(['line', 'screen', 'flank', 'artillery', 'carrier', 'interceptor', 'strike']);
    const policy = Object.freeze({ balanced: { retreat: 0.32, commit: 3, range: 1 }, aggressive: { retreat: 0.18, commit: 2, range: 0.88 }, defensive: { retreat: 0.5, commit: 4, range: 1.12 } });
    const equipmentCache = new WeakMap<object, {
        index: number;
        kit: Weapon;
    }[]>();
    function role(s: Ship, weapons: Record<string, Weapon> = {}, available: Available = () => true, rate?: PlannerOptions['weapon']): FleetRole {
        if (s.type === 'fighter')
            return 'interceptor';
        if (s.type === 'bomber')
            return 'strike';
        const parts = s.model?.blueprint?.parts;
        let battery = equipmentCache.get(s.model || s);
        if (!battery && parts) {
            battery = parts.flatMap((p, i) => weapons[p.kind] ? [{ index: i, kit: rate ? rate(s, weapons[p.kind]!) : weapons[p.kind]! }] : []);
            equipmentCache.set(s.model!, battery);
        }
        if (s.type === 'carrier' || s.droneTender || s.biterBroodship || parts && !(battery!).length && (s.componentState?.output.hangar)! > 0)
            return 'carrier';
        let total = 0, long = 0;
        for (const { index, kit } of battery || []) {
            const health = s.componentState?.health[index] ?? 1;
            if (health < 0.25 || !available(s, index))
                continue;
            const weight = (kit.damage || 1) / Math.max(0.1, kit.batteryPeriod || kit.cd || 1) * health;
            total += weight;
            if (kit.range >= 1600 && (kit.arc ?? Math.PI) <= 1.6 || /rail|siege|converg/.test(kit.kind || ''))
                long += weight;
        }
        if (s.type === 'spear' || total && long / total >= 0.6)
            return 'artillery';
        return s.type === 'frigate' || s.type === 'destroyer' ? ['nomad', 'reavers', 'pirates', 'loom'].includes(s.factionKey) ? 'flank' : 'screen' : 'line';
    }
    function engagementRange(s: Ship, available: Available = () => true) {
        const battery = (equipmentCache.get(s.model || s) || []).filter(({ index, kit }) => (s.componentState?.health[index] ?? 1) >= 0.25 && kit.range > 0 && available(s, index)), usable = battery.filter(({ kit }) => !kit.pd && !/^(pd|screen|flak)$/.test(kit.kind || '')), rows = (usable.length ? usable : battery).map(({ index, kit }) => ({ range: kit.range, weight: (kit.damage || 1) / Math.max(0.1, kit.batteryPeriod || kit.cd || 1) * (s.componentState?.health[index] ?? 1) })).sort((a, b) => a.range - b.range);
        if (!rows.length)
            return s.d.range || 1000;
        const total = rows.reduce((n, r) => n + r.weight, 0);
        let sum = 0;
        for (const r of rows) {
            sum += r.weight;
            if (sum >= total * 0.3)
                return r.range;
        }
        return (rows.at(-1)!).range;
    }
    function create(options: PlannerOptions = {}) {
        let stances: FleetStance[] = ['balanced', 'balanced'], frame = 0, states = new Map<number, PlanState>(), cohorts = new Map<string, Cohort>(), contacts: number[][] = [[], []], clock = 0;
        function reset() { stances = ['balanced', 'balanced']; frame = 0; states.clear(); cohorts.clear(); contacts = [[], []]; clock = 0; }
        function setStance(team: number, value: string) { if (![0, 1].includes(team) || !STANCES.includes(value))
            throw Error('Invalid fleet stance.'); stances[team] = value as FleetStance; }
        function update(ships: Ship[], tick: number, time: number, sensorRange: SensorRange, weapons: Record<string, Weapon>, available: Available) {
            if (tick % 12 && tick !== 1)
                return;
            frame = Math.floor(tick / 12);
            clock = time;
            const live = ships.filter(s => s.alive && !s.transit && s.warp <= 0).sort((a, b) => a.id - b.id), byId = new Map(live.map(s => [s.id, s])), observed = [new Set<number>(), new Set<number>()];
            for (const s of live) {
                const t = s.target;
                if (t?.alive && t.team !== s.team && !t.transit && t.warp <= 0 && t.systemId === s.systemId && Math.hypot(t.x - s.x, t.y - s.y) <= sensorRange(s))
                    (observed[s.team]!).add(t.id);
            }
            for (const id of states.keys())
                if (!byId.has(id))
                    states.delete(id);
            contacts = observed.map(ids => [...ids].sort((a, b) => a - b));
            // Keep task forces together across class-specific launch groups. Existing
            // assignments survive movement; isolated arrivals join a nearby anchor.
            for (const [key, cohort] of cohorts)
                if (!byId.has(cohort.leader)) {
                    const survivors = live.filter(s => states.get(s.id)?.cohort === key);
                    if (survivors.length)
                        cohort.leader = survivors.reduce((a, b) => b.r > a.r ? b : a).id;
                }
            const buckets = new Map<string, Ship[]>(), assignment = live.slice().sort((a, b) => b.r - a.r || a.id - b.id);
            for (const s of assignment) {
                const prefix = s.team + ':' + s.systemId + ':', previous = states.get(s.id);
                let key: string | null | undefined = previous?.cohort, cohort = cohorts.get(key!), leader = byId.get((cohort?.leader)!);
                if (!key?.startsWith(prefix) || !leader || Math.hypot(s.x - leader.x, s.y - leader.y) > 6000) {
                    let best = Infinity;
                    key = null;
                    for (const [candidate, c] of cohorts) {
                        const anchor = byId.get(c.leader);
                        if (!candidate.startsWith(prefix) || !anchor)
                            continue;
                        const distance = Math.hypot(s.x - anchor.x, s.y - anchor.y);
                        if (distance <= Math.max(2000, sensorRange(s) * 1.2) && distance < best) {
                            best = distance;
                            key = candidate;
                        }
                    }
                    if (!key) {
                        key = prefix + s.id;
                        cohorts.set(key, { leader: s.id, nextSlot: 0 });
                    }
                }
                if (!buckets.has(key!))
                    buckets.set(key!, []);
                (buckets.get(key!)!).push(s);
            }
            for (const [key, members] of buckets) {
                let cohort = cohorts.get(key);
                if (!cohort) {
                    cohort = { leader: 0, nextSlot: 0 };
                    cohorts.set(key, cohort);
                }
                let leader = byId.get(cohort.leader);
                if (!leader || !members.includes(leader)) {
                    leader = members.reduce((a, b) => (b.r > a.r ? b : a));
                    cohort.leader = leader.id;
                }
                const enemies = (contacts[leader.team]!).map(id => byId.get(id)!).filter(t => t && t.systemId === leader.systemId), large = enemies.filter(t => !['fighter', 'bomber'].includes(t.type));
                let focus: Ship | null = null, best = Infinity, air: Ship | null = null, airDistance = Infinity;
                // Line batteries keep pressure on observed fleet assets. Screens and
                // interceptors handle the nearby craft instead of pulling every capital
                // battery onto a single passing fighter.
                for (const t of leader.r >= 20 && large.length ? large : enemies) {
                    const score = Math.hypot(t.x - leader.x, t.y - leader.y) / (1 + t.r / 80) * (1 + (t.systems?.weapons || 0) * -0.25) * (t.structure! < 0.45 ? 0.8 : 1);
                    if (score < best) {
                        best = score;
                        focus = t;
                    }
                }
                for (const t of enemies)
                    if (['fighter', 'bomber'].includes(t.type)) {
                        const distance = Math.hypot(t.x - leader.x, t.y - leader.y);
                        if (distance < airDistance) {
                            airDistance = distance;
                            air = t;
                        }
                    }
                const occupied = new Set(members.map(s => states.get(s.id)).filter(s => s?.cohort === key).map(s => (s!).slot));
                function allocate() { let n = 0; while (occupied.has(n))
                    n++; occupied.add(n); (cohort!).nextSlot = Math.max((cohort!).nextSlot, n + 1); return n; }
                for (const s of members) {
                    let state = states.get(s.id);
                    if (!state) {
                        state = { role: role(s, weapons, available, options.weapon), cohort: key, slot: allocate(), anchor: leader.id, focus: 0, commitUntil: 0, withdrawUntil: 0, nextWithdraw: 0, phase: 'formation' };
                        states.set(s.id, state);
                    }
                    else if (state.cohort !== key) {
                        state.cohort = key;
                        state.slot = allocate();
                    }
                    state.anchor = leader.id;
                    state.role = role(s, weapons, available, options.weapon);
                    const desired = air && airDistance < 800 && (state.role === 'interceptor' || state.role === 'screen') ? air : focus;
                    if ((!byId.get(state.focus)?.alive || time >= state.commitUntil) && desired) {
                        if (state.focus !== desired.id || !Number.isFinite(state.approachBearing))
                            state.approachBearing = Math.atan2(desired.y - leader.y, desired.x - leader.x);
                        state.focus = desired.id;
                        state.commitUntil = time + (policy[stances[s.team]!]!).commit;
                    }
                    if (!Number.isFinite(state.approachBearing)) {
                        const focus = byId.get(state.focus);
                        state.approachBearing = focus ? Math.atan2(focus.y - leader.y, focus.x - leader.x) : s.angle || 0;
                    }
                    state.range = engagementRange(s, available);
                    const health = s.structure ?? s.hp / Math.max(1, s.d.hp), disabled = s.fleetCondition?.condition === 'disabled' || (s.systems?.weapons ?? 1) < 0.2 || (s.systems?.core ?? 1) < 0.2, p = policy[stances[s.team]!]!;
                    if (!s.order && time >= state.nextWithdraw && (health < p.retreat || disabled)) {
                        state.phase = 'withdraw';
                        state.withdrawUntil = time + 6;
                        state.nextWithdraw = time + 18;
                        const target = byId.get(state.focus) || s.target, dx = (target?.x ?? s.x + 1) - leader.x, dy = (target?.y ?? s.y) - leader.y, length = Math.hypot(dx, dy) || 1, back = Math.max(220, leader.r + s.r + 120);
                        state.withdrawX = leader.x - dx / length * back;
                        state.withdrawY = leader.y - dy / length * back;
                    }
                    if (state.phase === 'withdraw' && time >= state.withdrawUntil)
                        state.phase = 'rear guard';
                    if (state.phase === 'rear guard' && time >= state.withdrawUntil + 6)
                        state.phase = 'formation';
                }
            }
            for (const key of cohorts.keys())
                if (!buckets.has(key))
                    cohorts.delete(key);
        }
        function target(s: Ship, byId: Map<number, Ship>, time: number, sensorRange: SensorRange) { const state = states.get(s.id); if (s.order || !state)
            return null; const t = byId.get(state.focus); return t?.alive && !t.transit && t.warp <= 0 && t.team !== s.team && t.systemId === s.systemId && Math.hypot(t.x - s.x, t.y - s.y) <= sensorRange(s) ? t : null; }
        function goal(s: Ship, t: Ship | null, base: Goal | null, byId: Map<number, Ship>, time: number) {
            const state = states.get(s.id);
            if (!state || s.order || !base || !t?.alive || s.transit || s.warp > 0)
                return base;
            const leader = byId.get(state.anchor), anchor = leader?.alive ? leader : s, dx = t.x - anchor.x, dy = t.y - anchor.y, distance = Math.hypot(dx, dy) || 1, bearing = state.approachBearing ?? Math.atan2(dy, dx), ux = Math.cos(bearing), uy = Math.sin(bearing), p = policy[stances[s.team]!]!, range = Math.max(t.r + s.r + 80, (state.range || s.d.range || 1000) * p.range), side = state.slot % 2 ? 1 : -1, rank = 1 + Math.floor(state.slot / 2) % 8, row = Math.floor(state.slot / 16), spacing = Math.min(180, s.r * 1.4 + 35), lane = anchor === s ? 0 : side * rank * spacing;
            let result = base, reason = 'Holding a stable position in the fleet.';
            if (state.phase === 'withdraw' || state.phase === 'rear guard') {
                const back = Math.max(220, anchor.r + s.r + 120);
                result = { x: (state.withdrawX ?? anchor.x - ux * back) - uy * side * spacing, y: (state.withdrawY ?? anchor.y - uy * back) + ux * side * spacing, stop: true };
                reason = 'Falling behind the line while damaged systems recover; weapons remain autonomous.';
            }
            else if (/charge|channel|anchor|reclaim|capture|warp|jump/i.test(s.pilot?.phase || ''))
                return base;
            else if (state.role === 'interceptor' || state.role === 'strike')
                return base;
            else if (state.role === 'artillery' || state.role === 'carrier') {
                const r = range * (state.role === 'artillery' ? 0.96 : 0.9);
                result = { x: t.x - ux * (r + row * spacing * 1.4) - uy * lane, y: t.y - uy * (r + row * spacing * 1.4) + ux * lane, stop: true };
                reason = state.role === 'artillery' ? 'Keeping the long-range battery behind friendly screens.' : 'Keeping the carrier behind the fighting line.';
            }
            else if (state.role === 'flank') {
                result = { x: t.x - ux * (range * 0.68 + row * spacing * 0.4) - uy * side * (range * 0.48 + (rank - 1) * spacing * 0.35), y: t.y - uy * (range * 0.68 + row * spacing * 0.4) + ux * side * (range * 0.48 + (rank - 1) * spacing * 0.35), stop: true };
                reason = 'Approaching a committed target from the formation flank.';
            }
            else if (state.role === 'screen' && anchor !== s) {
                result = { x: anchor.x + ux * (anchor.r + s.r + 120 - row * spacing * 1.4) - uy * side * rank * spacing, y: anchor.y + uy * (anchor.r + s.r + 120 - row * spacing * 1.4) + ux * side * rank * spacing, stop: true };
                reason = 'Screening the line without occupying its main firing lane.';
            }
            else {
                result = { x: t.x - ux * (range * 0.9 + row * spacing * 1.4) - uy * lane * 0.5, y: t.y - uy * (range * 0.9 + row * spacing * 1.4) + ux * lane * 0.5, stop: true };
                reason = 'Holding a committed firing station; maneuvering thrusters arrest the approach.';
            }
            if (s.pilot) {
                s.pilot.fleetRole = state.role;
                s.pilot.fleetPhase = state.phase;
                s.pilot.fleetReason = reason;
                s.pilot.reason = reason;
            }
            return result;
        }
        function prune(ships: Ship[]) { const known = new Set(ships.map(s => s.id)); for (const id of states.keys())
            if (!known.has(id))
                states.delete(id); for (const s of states.values()) {
            if (!known.has(s.focus))
                s.focus = 0;
            if (!known.has(s.anchor))
                s.anchor = 0;
        } for (const c of cohorts.values())
            if (!known.has(c.leader))
                c.leader = 0; }
        function capture(): PlannerSnapshot { return { version: VERSION, stances: stances.slice(), frame, clock, contacts: contacts.map(a => a.slice()), states: [...states].map(([id, s]) => [id, { ...s }] as [
                number,
                PlanState
            ]), cohorts: [...cohorts].map(([key, c]) => [key, { ...c }] as [
                string,
                Cohort
            ]) }; }
        function validate(data: PlannerSnapshot, tick = Infinity) {
            if (!data || data.version !== VERSION || !Array.isArray(data.stances) || data.stances.length !== 2 || data.stances.some(s => !STANCES.includes(s)) || !Number.isInteger(data.frame) || data.frame < 0 || data.frame > Math.floor(tick / 12) || !Number.isFinite(data.clock) || data.clock < 0 || data.clock > tick / 60 + 0.000001 || !Array.isArray(data.states) || !Array.isArray(data.cohorts) || !Array.isArray(data.contacts) || data.contacts.length !== 2)
                return false;
            const ids = new Set();
            for (const row of data.states) {
                if (!Array.isArray(row) || row.length !== 2 || !Number.isSafeInteger(row[0]) || row[0] <= 0 || ids.has(row[0]))
                    return false;
                ids.add(row[0]);
                const s = row[1];
                if (!s || s.range !== undefined && (!Number.isFinite(s.range) || s.range <= 0) || ['withdrawX', 'withdrawY', 'approachBearing'].some(k => s[k as 'withdrawX' | 'withdrawY' | 'approachBearing'] !== undefined && !Number.isFinite(s[k as 'withdrawX' | 'withdrawY' | 'approachBearing'])) || !ROLES.includes(s.role) || typeof s.cohort !== 'string' || s.cohort.length > 120 || !['formation', 'withdraw', 'rear guard'].includes(s.phase) || !['slot', 'anchor', 'focus'].every(k => Number.isSafeInteger(s[k as 'slot' | 'anchor' | 'focus']) && s[k as 'slot' | 'anchor' | 'focus'] >= 0) || !['commitUntil', 'withdrawUntil', 'nextWithdraw'].every(k => Number.isFinite(s[k as 'commitUntil' | 'withdrawUntil' | 'nextWithdraw']) && s[k as 'commitUntil' | 'withdrawUntil' | 'nextWithdraw'] >= 0))
                    return false;
            }
            const groups = new Set();
            for (const row of data.cohorts) {
                if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || groups.has(row[0]) || !Number.isSafeInteger(row[1]?.leader) || row[1].leader < 0 || !Number.isSafeInteger(row[1].nextSlot) || row[1].nextSlot < 0)
                    return false;
                groups.add(row[0]);
            }
            const occupied = new Map(), byGroup = new Map(data.cohorts);
            for (const [, s] of data.states) {
                const group = byGroup.get(s.cohort);
                if (!group || s.slot >= group.nextSlot || s.anchor && group.leader && s.anchor !== group.leader)
                    return false;
                let slots = occupied.get(s.cohort);
                if (!slots) {
                    slots = new Set();
                    occupied.set(s.cohort, slots);
                }
                if (slots.has(s.slot))
                    return false;
                slots.add(s.slot);
            }
            return data.contacts.every(a => Array.isArray(a) && a.every((id, i) => Number.isSafeInteger(id) && id > 0 && (!i || id > a[i - 1]!)));
        }
        function restore(data: PlannerSnapshot, tick: number) { if (!validate(data, tick))
            throw Error('Invalid fleet planner state.'); stances = data.stances.slice(); frame = data.frame; clock = data.clock; contacts = data.contacts.map(a => a.slice()); states = new Map(data.states.map(([id, s]) => [id, { ...s }])); cohorts = new Map(data.cohorts.map(([key, c]) => [key, { ...c }])); }
        return { reset, setStance, update, target, goal, prune, capture, restore, validate, stances: () => stances.slice(), inspect: (id: number) => states.get(id) ? { ...states.get(id) } : null };
    }
    return { VERSION, STANCES, ROLES, role, engagementRange, create };
}
