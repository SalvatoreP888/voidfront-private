'use strict';
import type { Part, Blueprint, HullGrid, HullModel, ComponentApi, BlueprintPlan, Network, NetworkOutput, Topology, Routes, ComponentState, Magazine, Ship, Host, StateRow, Drive } from './routed-types';
const VERSION = 'routed-v1', cache = new WeakMap<HullGrid, Topology>(), plans = new WeakMap<HullModel, BlueprintPlan>();
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
function blueprintPlan(model: HullModel, C: ComponentApi): BlueprintPlan {
    let p = plans.get(model) as BlueprintPlan;
    if (p)
        return p;
    const parts = model.blueprint.parts;
    p = {
        parts: parts.map(part => {
            const c = C.catalog[part.kind]!, d = C.size(part);
            return {
                kind: part.kind,
                x: part.x + d.w / 2,
                y: part.y + d.h / 2,
                demand: c.power || 0,
                generation: c.generation || 0,
                capacity: part.kind === 'battery' ? 120 : 0,
                storage: part.kind === 'battery' || part.kind === 'reactor'
            };
        }),
        reactors: parts.filter(p => p.kind === 'reactor').length
    } as BlueprintPlan;
    p.storage = [];
    p.equipment = [];
    p.byKind = {};
    for (let i = 0; i < p.parts.length; i++) {
        const part = p.parts[i]!;
        (p.byKind[part.kind]! ??= []).push(i);
        if (part.storage)
            p.storage.push(i);
        if (part.generation || part.demand || part.storage)
            p.equipment.push(i);
    }
    plans.set(model, p);
    return p;
}
function topology(model: HullModel, v: HullGrid, C: ComponentApi): Topology {
    let old = cache.get(v) as Topology, revision = v.version ?? -1;
    if (old && old.revision === revision && old.model === model)
        return old;
    const plan = blueprintPlan(model, C), walk = new Uint8Array(v.plane);
    let same = !!old && old.model === model;
    for (let i = 0; i < v.plane; i++) {
        const k = model.partAt[i]!, kind = k >= 0 ? (plan.parts[k]!).kind : '';
        walk[i]! = v.top[i]! >= 0 && k >= 0 && kind !== 'armor' && kind !== 'heavyArmor' ? 1 : 0;
        if (same && walk[i]! !== old.walk[i]!)
            same = false;
    }
    if (same) {
        old.revision = revision;
        return old;
    }
    const labels = new Int32Array(v.plane);
    labels.fill(-1);
    const queue = new Int32Array(v.plane), networks: Network[] = [];
    for (let i = 0; i < walk.length; i++)
        if (walk[i]! && labels[i]! < 0) {
            const id: number = networks.length;
            let head = 0, tail = 0;
            queue[tail++]! = i;
            labels[i]! = id;
            while (head < tail) {
                const p = queue[head++]!, x = p % v.nx, y = (p / v.nx) | 0;
                for (const q of [x > 0 ? p - 1 : -1, x < v.nx - 1 ? p + 1 : -1, y > 0 ? p - v.nx : -1, y < v.ny - 1 ? p + v.nx : -1])
                    if (q >= 0 && walk[q]! && labels[q]! < 0) {
                        labels[q]! = id;
                        queue[tail++]! = q;
                    }
            }
            networks.push({
                id,
                cells: tail
            });
        }
    const partNet = new Int32Array(plan.parts.length), distance = new Float64Array(plan.parts.length);
    partNet.fill(-1);
    distance.fill(Infinity);
    for (let i = 0; i < labels.length; i++)
        if (labels[i]! >= 0) {
            const k = model.partAt[i]!, p = plan.parts[k]!, d = (i % v.nx + 0.5 - p.x) ** 2 + (((i / v.nx) | 0) + 0.5 - p.y) ** 2;
            if (d < distance[k]!) {
                distance[k]! = d;
                partNet[k]! = labels[i]!;
            }
        }
    const firstPart = new Int32Array(networks.length), storageByNet: number[][] = networks.map(() => []);
    firstPart.fill(-1);
    for (let i = 0; i < partNet.length; i++)
        if (partNet[i]! >= 0 && firstPart[partNet[i]!]! < 0)
            firstPart[partNet[i]!]! = i;
    for (const i of plan.storage)
        if (partNet[i]! >= 0)
            (storageByNet[partNet[i]!]!).push(i);
    old = {
        model,
        revision,
        walk,
        labels,
        partNet,
        networks,
        plan,
        firstPart,
        storageByNet
    };
    cache.set(v, old);
    return old;
}
function inspectPublished(b: Ship, C: ComponentApi, powers: Float64Array) {
    const v = b.vox || b.model!, g = topology(b.model!, v, C), health = (b.componentState!).health, energy = ((b.componentState!).routes!).energy, networks = g.networks.map(n => ({
        ...n,
        power: powers[n.id]! || 0,
        energy: 0,
        ammo: 0
    }));
    for (const i of g.plan.storage)
        if (networks[g.partNet[i]!]!)
            (networks[g.partNet[i]!]!).energy += energy[i]!;
    for (const store of b.catastrophe?.magazines || [])
        if (!['spent', 'failing'].includes(store.status) && (health[store.part]! || 0) >= 0.25 && networks[g.partNet[store.part]!]!)
            (networks[g.partNet[store.part]!]!).ammo += store.reserve || 0;
    return {
        version: VERSION,
        networks,
        energy: energy.slice(),
        parts: g.plan.parts.map((p, i) => {
            const n = networks[g.partNet[i]!]!, power = n?.power || 0;
            return {
                index: i,
                kind: p.kind,
                network: g.partNet[i]!,
                health: health[i]!,
                power,
                ammo: n?.ammo || 0,
                energy: n?.energy || 0,
                isolated: g.partNet[i]! < 0 || power <= 0
            };
        }),
        partNet: g.partNet,
        labels: g.labels
    };
}
function create(C: ComponentApi, host: Host = {}) {
    let states = new WeakMap<Ship, StateRow>(), contexts = new WeakMap<Ship, number>();
    const publications = new WeakMap<Ship, [
        Ship,
        Float64Array
    ]>();
    const stats = {
        topologyBuilds: 0,
        ticks: 0,
        drawQueries: 0
    };
    const stores = (b: Ship) => host.ammoStores?.(b) || b.catastrophe?.magazines || [];
    // A single synchronous status pass reads one topology and power snapshot.
    // Ship status and shield charge may change during this pass. Its readers
    // leave reactor state, routed stores, component health and topology intact.
    let reading: Ship | undefined, powerRow: StateRow | null = null;
    function withPowerRead(b: Ship, read: (b: Ship) => void) {
        const previousBody = reading, previousRow = powerRow, row = state(b);
        reading = b;
        powerRow = row;
        try { read(b); }
        finally { reading = previousBody; powerRow = previousRow; }
    }
    function state(b: Ship): StateRow | null {
        if (b === reading) return powerRow;
        const component = b.componentState!;
        if (!component || !b.model?.blueprint)
            return null;
        const v = host.hull ? host.hull(b) : b.vox || b.model!, g = topology(b.model!, v, C);
        let row = states.get(b) as StateRow;
        if (!row || row.component !== component) {
            const initial = Math.max(0, Number(component.energy) || 0), plan = g.plan;
            if (!component.routes!) {
                const energy = plan.parts.map(p => p.storage ? p.capacity + (p.kind === 'reactor' ? 40 / Math.max(1, plan.reactors) : 0) : 0), sum = energy.reduce((a, n) => a + n, 0);
                component.routes! = {
                    version: VERSION,
                    energy: energy.map(n => sum ? initial * n / sum : 0),
                    lastTick: -1
                };
            }
            if ((component.routes!).version !== VERSION || (component.routes!).energy.length !== plan.parts.length)
                throw Error('Invalid routed energy state.');
            row = {
                component,
                graph: g,
                networks: [],
                out: null,
                energyDirty: false,
                scales: [],
                checking: false
            };
            states.set(b, row);
            Object.defineProperty(component, 'energy', {
                enumerable: true,
                configurable: true,
                get() {
                    const i = contexts.get(b);
                    return energyAvailable(b, row, i);
                },
                set(value) {
                    const i = contexts.get(b), old = energyAvailable(b, row, i);
                    adjustEnergy(b, row, i, Number(value) - old);
                }
            });
        }
        const changed = row.graph !== g || row.networks.length !== g.networks.length;
        if (changed) {
            row.graph = g;
            stats.topologyBuilds++;
        }
        const changedOutput = row.out !== component.output;
        if (changedOutput) {
            const base = {
                ...component.output
            };
            row.base = base;
            row.out = {
                ...base
            };
            component.output = row.out;
            for (const key of ['power', 'core', 'ammo'])
                Object.defineProperty(row.out, key, {
                    enumerable: true,
                    configurable: true,
                    get() {
                        ensurePower(b, row);
                        const i = contexts.get(b);
                        if (i !== undefined) {
                            const n = row.networks[row.graph.partNet[i]!]!;
                            return key === 'power' ? n?.power || 0 : key === 'ammo' ? ammoAvailable(b, i) : n && (n.generation > 0 || n.energy > 0) ? Math.max(0.01, base.core) : 0;
                        }
                        return key === 'power' ? row.overall ?? base.power : key === 'ammo' ? base.ammo : base.core;
                    }
                });
            if (host.livePower?.(b))
                Object.defineProperty(row.out, 'bridge', {
                    enumerable: true,
                    configurable: true,
                    get() {
                        if (!host.livePower?.(b))
                            return base.bridge;
                        ensurePower(b, row);
                        let command = 0;
                        for (const i of row.graph.plan.byKind.bridge || []) {
                            const health = row.component.health[i]!;
                            if (health >= 0.25)
                                command += health * ((row.networks[row.graph.partNet[i]!]!)?.power || 0);
                        }
                        return command;
                    }
                });
        }
        if (changed || changedOutput && host.refreshPowerOnDamage?.(b))
            hydrate(b, row);
        ensurePower(b, row);
        return row;
    }
    // Rebuild display/eligibility data after restore or a route cut without
    // advancing the resource clock or charging/draining persistent stores.
    function hydrate(b: Ship, row: StateRow) {
        const wasChecking = row.checking;
        row.checking = true;
        try {
            const g = row.graph, health = row.component.health, energy = (row.component.routes!).energy, nets = networkScratch(row);
            for (const i of g.plan.equipment) {
                const p = g.plan.parts[i]!, scale = p.kind === 'reactor' ? (host.reactorScale?.(b, i) ?? 1) : 1;
                if (p.kind === 'reactor')
                    row.scales[i]! = scale;
                const h = health[i]! >= 0.25 ? health[i]! : 0, n = nets[g.partNet[i]!]!;
                if (!h || !n)
                    continue;
                n.generation += p.generation * h * scale;
                n.demand += p.demand * h;
                n.energy += energy[i]!;
            }
            for (const n of nets)
                n.power = n.demand > 0 ? clamp((n.generation + n.energy * 60) / n.demand, 0, 1) : n.generation > 0 || n.energy > 0 ? 1 : 0;
            row.networks = nets;
            row.energyDirty = false;
            if (host.refreshPowerOnDamage?.(b)) {
                let demand = 0, served = 0;
                for (const n of nets) {
                    demand += n.demand;
                    served += n.demand * n.power;
                }
                row.overall = demand ? served / demand : 0;
            }
        }
        finally {
            row.checking = wasChecking;
        }
    }
    // Reuse only derived records. Every accumulation still starts at zero and
    // visits the same equipment/storage indices in the same arithmetic order.
    function networkScratch(row: StateRow): NetworkOutput[] {
        const source = row.graph.networks;
        let nets = row.scratchNetworks;
        if (!nets || nets.length !== source.length)
            row.scratchNetworks = nets = source.map(n => ({
                ...n,
                generation: 0,
                demand: 0,
                energy: 0,
                power: 0,
                stores: 0
            }));
        for (let i = 0; i < nets.length; i++) {
            const n = nets[i]!;
            n.id = (source[i]!).id;
            n.cells = (source[i]!).cells;
            n.generation = 0;
            n.demand = 0;
            n.energy = 0;
            n.power = 0;
            n.stores = 0;
        }
        return nets;
    }
    // Available output is derived from current stores and reactor state. A
    // snapshot or restore must not revive the preceding tick's spent charge.
    function ensurePower(b: Ship, row: StateRow) {
        if (b === reading && row === powerRow || !host.livePower?.(b) || row.checking)
            return;
        let dirty = row.energyDirty;
        if (!dirty) {
            for (const i of row.graph.plan.byKind.reactor || []) {
                if (row.scales[i] === (host.reactorScale?.(b, i) ?? 1)) continue;
                dirty = true;
                break;
            }
        }
        if (!dirty)
            return;
        row.checking = true;
        try {
            hydrate(b, row);
        }
        finally {
            row.checking = false;
        }
    }
    function energyAvailable(b: Ship, row: StateRow, index?: number) {
        const values = (row.component.routes!).energy, net = index === undefined ? null : row.graph.partNet[index]!;
        if (net !== null && net < 0)
            return 0;
        let sum = 0;
        for (const i of net === null ? row.graph.plan.storage : row.graph.storageByNet[net]! || [])
            sum += values[i]!;
        return sum;
    }
    function adjustEnergy(b: Ship, row: StateRow, index: number | undefined, delta: number) {
        if (!Number.isFinite(delta))
            throw Error('Invalid routed energy adjustment.');
        const values = (row.component.routes!).energy, net = index === undefined ? null : row.graph.partNet[index]!, health = row.component.health;
        for (const i of net === null ? row.graph.plan.storage : row.graph.storageByNet[net]! || []) {
            if (Math.abs(delta) <= 1e-10)
                break;
            if (net !== null && row.graph.partNet[i]! !== net)
                continue;
            const p = row.graph.plan.parts[i]!;
            if (!p.storage)
                continue;
            if (delta < 0) {
                const amount = Math.min(values[i]!, -delta);
                values[i]! -= amount;
                delta += amount;
                if (amount > 0)
                    row.energyDirty = true;
            }
            else {
                if ((health[i]! || 0) < 0.25)
                    continue;
                const cap = (p.capacity + (p.kind === 'reactor' ? 40 / Math.max(1, row.graph.plan.reactors) : 0)) * health[i]! * (host.capacityScale?.(b) ?? 1), amount = Math.min(Math.max(0, cap - values[i]!), delta);
                values[i]! += amount;
                delta -= amount;
                if (amount > 0)
                    row.energyDirty = true;
            }
        }
    }
    function tick(b: Ship, dt: number, tickNumber: number) {
        const row = state(b);
        if (!row || (row.component.routes!).lastTick === tickNumber)
            return;
        const g = row.graph, health = row.component.health, energy = (row.component.routes!).energy;
        const nets = networkScratch(row);
        for (const i of g.plan.equipment) {
            const p = g.plan.parts[i]!, h = health[i]! >= 0.25 ? health[i]! : 0, net = nets[g.partNet[i]!]!;
            const before = energy[i]!;
            if (!h || !net) {
                if (energy[i]! !== 0)
                    row.energyDirty = true;
                energy[i]! = 0;
                continue;
            }
            if (!p.storage)
                energy[i]! = 0;
            if (energy[i]! < 1e-9)
                energy[i]! = 0;
            if (p.storage)
                energy[i]! = Math.min(energy[i]!, (p.capacity + (p.kind === 'reactor' ? 40 / Math.max(1, g.plan.reactors) : 0)) * h * (host.capacityScale?.(b) ?? 1));
            if (energy[i]! !== before)
                row.energyDirty = true;
            const scale = p.kind === 'reactor' ? (host.reactorScale?.(b, i) ?? 1) : 1;
            net.generation += p.generation * h * scale;
            net.demand += p.demand * h;
            net.energy += energy[i]!;
        }
        row.networks = nets;
        let totalDemand = 0, served = 0;
        for (const n of nets) {
            n.power = n.demand > 0 ? clamp((n.generation + n.energy / dt) / n.demand, 0, 1) : n.generation > 0 || n.energy > 0 ? 1 : 0;
            const delta = (n.generation - n.demand * n.power) * dt, index = g.firstPart[n.id]!;
            if (index >= 0)
                adjustEnergy(b, row, index, delta);
            totalDemand += n.demand;
            served += n.demand * n.power;
        }
        row.overall = totalDemand ? served / totalDemand : 0;
        for (const n of nets)
            n.energy = 0;
        for (const i of g.plan.storage)
            if (nets[g.partNet[i]!]!)
                (nets[g.partNet[i]!]!).energy += energy[i]!;
        (row.component.routes!).lastTick = tickNumber;
        stats.ticks++;
    }
    function powerFor(b: Ship, index: number) {
        const published = host.published?.(b);
        if (published) {
            const g = topology(b.model!, host.hull?.(b) || b.vox || b.model!, C);
            return published[g.partNet[index]!]! || 0;
        }
        const row = state(b);
        return row?.networks[row.graph.partNet[index]!] ?.power || 0;
    }
    function canFeed(b: Ship, store: number, index = contexts.get(b)) {
        const row = state(b);
        return !!row && (index === undefined || row.graph.partNet[index]! >= 0 && row.graph.partNet[store]! === row.graph.partNet[index]!);
    }
    function ammoAvailable(b: Ship, index = contexts.get(b)) {
        const published = host.published?.(b);
        if (published) {
            const g = topology(b.model!, host.hull?.(b) || b.vox || b.model!, C), net = index === undefined ? null : g.partNet[index]!;
            let sum = 0;
            for (const r of stores(b))
                if (r.status !== 'spent' && r.status !== 'failing' && ((b.componentState!).health[r.part]! || 0) >= 0.25 && (net === null || net >= 0 && g.partNet[r.part]! === net))
                    sum += r.reserve || 0;
            return sum;
        }
        const row = state(b);
        if (!row)
            return 0;
        let sum = 0;
        const net = index === undefined ? null : row.graph.partNet[index]!;
        for (const r of stores(b))
            if (r.status !== 'spent' && r.status !== 'failing' && (row.component.health[r.part]! || 0) >= 0.25 && (net === null || net >= 0 && row.graph.partNet[r.part]! === net))
                sum += r.reserve || 0;
        return sum;
    }
    function withMount<T>(b: Ship, index: number, fn: () => T, cost = 0): T | false {
        const row = state(b);
        if (!row)
            return fn();
        const before = contexts.get(b);
        contexts.set(b, index);
        try {
            if (cost && (powerFor(b, index) <= 0 || row.component.energy + 1e-9 < cost))
                return false;
            const out = fn();
            if (cost && out !== false)
                row.component.energy -= cost;
            return out;
        }
        finally {
            if (before === undefined)
                contexts.delete(b);
            else
                contexts.set(b, before);
        }
    }
    function systemPower(b: Ship, kind: string) {
        const published = host.published?.(b);
        if (published) {
            const g = topology(b.model!, host.hull?.(b) || b.vox || b.model!, C);
            let total = 0, count = 0;
            for (const i of g.plan.byKind[kind]! || []) {
                total += ((b.componentState!).health[i]! || 0) * (published[g.partNet[i]!]! || 0);
                count++;
            }
            return count ? total / count : 0;
        }
        const row = state(b);
        if (!row)
            return 0;
        let sum = 0, count = 0;
        for (const i of row.graph.plan.byKind[kind]! || []) {
            sum += (row.component.health[i]! || 0) * ((row.networks[row.graph.partNet[i]!]!)?.power || 0);
            count++;
        }
        return count ? sum / count : 0;
    }
    function inspect(b: Ship) {
        const published = host.published?.(b);
        if (published)
            return inspectPublished(b, C, published);
        const row = states.get(b) as StateRow;
        if (!row)
            return null;
        stats.drawQueries++;
        return {
            version: VERSION,
            networks: row.networks.map(n => ({
                ...n
            })),
            energy: (row.component.routes!).energy.slice(),
            parts: row.graph.plan.parts.map((p, i) => ({
                index: i,
                kind: p.kind,
                network: row.graph.partNet[i]!,
                health: row.component.health[i]!,
                power: powerFor(b, i),
                ammo: ammoAvailable(b, i),
                energy: energyAvailable(b, row, i),
                isolated: row.graph.partNet[i]! < 0 || powerFor(b, i) <= 0
            })),
            partNet: row.graph.partNet,
            labels: row.graph.labels
        };
    }
    function solveDrive(b: Ship, drive: Drive, x: number, y: number, torque: number) {
        const row = state(b)!, { axes, inverse: g, throttles: u } = drive, out = drive.result;
        u.fill(0);
        let fx = 0, fy = 0, ft = 0;
        const dx = x / drive.forceScale, dy = y / drive.forceScale, dt = torque / drive.torqueScale, bridge = row.component.output.bridge > 0;
        let limits = row.axisPower;
        if (!limits || limits.length !== axes.length)
            row.axisPower = limits = new Float64Array(axes.length);
        for (let i = 0; i < axes.length; i++)
            limits[i]! = bridge ? ((row.networks[row.graph.partNet[(axes[i]!).part]!]!)?.power || 0) : 0;
        for (let pass = 0; pass < 4; pass++) {
            const rx = dx - fx, ry = dy - fy, rt = dt - ft, vx = g[0]! * rx + g[1]! * ry + g[2]! * rt, vy = g[1]! * rx + g[3]! * ry + g[4]! * rt, vt = g[2]! * rx + g[4]! * ry + g[5]! * rt;
            fx = fy = ft = 0;
            for (let i = 0; i < axes.length; i++) {
                const q = axes[i]!, power = limits[i]!;
                u[i]! = clamp(u[i]! + q.a * vx + q.b * vy + q.c * vt, q.positive ? 0 : -power, power);
                fx += q.a * u[i]!;
                fy += q.b * u[i]!;
                ft += q.c * u[i]!;
            }
        }
        out.x = fx * drive.forceScale;
        out.y = fy * drive.forceScale;
        out.torque = ft * drive.torqueScale;
        out.effort = 0;
        for (const value of u)
            out.effort = Math.max(out.effort, Math.abs(value));
        return out;
    }
    // One synchronous maneuver owns these limits. Nothing is cached across
    // maneuvers, shots, transfers, damage, shutdowns or reactor intervention.
    function solvePreparedDrive(drive: Drive, x: number, y: number, torque: number, limits: Float64Array) {
        const { axes, inverse: g, throttles: u } = drive, out = drive.result;
        u.fill(0);
        let fx = 0, fy = 0, ft = 0;
        const dx = x / drive.forceScale, dy = y / drive.forceScale, dt = torque / drive.torqueScale;
        for (let pass = 0; pass < 4; pass++) {
            const rx = dx - fx, ry = dy - fy, rt = dt - ft, vx = g[0]! * rx + g[1]! * ry + g[2]! * rt, vy = g[1]! * rx + g[3]! * ry + g[4]! * rt, vt = g[2]! * rx + g[4]! * ry + g[5]! * rt;
            fx = fy = ft = 0;
            for (let i = 0; i < axes.length; i++) {
                const q = axes[i]!, power = limits[i]!;
                u[i]! = clamp(u[i]! + q.a * vx + q.b * vy + q.c * vt, q.positive ? 0 : -power, power);
                fx += q.a * u[i]!;
                fy += q.b * u[i]!;
                ft += q.c * u[i]!;
            }
        }
        out.x = fx * drive.forceScale;
        out.y = fy * drive.forceScale;
        out.torque = ft * drive.torqueScale;
        out.effort = 0;
        for (const value of u)
            out.effort = Math.max(out.effort, Math.abs(value));
        return out;
    }
    function solvePriorityDrive(b: Ship, drive: Drive, x: number, y: number, torque: number, tolerance: number) {
        const row = state(b)!, { axes } = drive, bridge = row.component.output.bridge > 0;
        let limits = row.axisPower;
        if (!limits || limits.length !== axes.length)
            row.axisPower = limits = new Float64Array(axes.length);
        for (let i = 0; i < axes.length; i++)
            limits[i]! = bridge ? ((row.networks[row.graph.partNet[(axes[i]!).part]!]!)?.power || 0) : 0;
        const solve = (fraction: number) => solvePreparedDrive(drive, x * fraction, y * fraction, torque, limits!);
        let force = solve(1);
        const errorTorque = Math.abs(force.torque - torque);
        if (errorTorque > tolerance) {
            const zero = solve(0);
            if (Math.abs(zero.torque - torque) < errorTorque) {
                let lo = 0, hi = 1;
                for (let n = 0; n < 4; n++) {
                    const mid = (lo + hi) / 2, attempt = solve(mid);
                    if (Math.abs(attempt.torque - torque) <= tolerance) lo = mid;
                    else hi = mid;
                }
                force = solve(lo);
            } else force = solve(1);
        }
        return force;
    }
    function powerSnapshot(b: Ship) {
        const row = state(b);
        if (!row)
            return null;
        let pair = publications.get(b);
        if (!pair || (pair[1]!).length !== row.networks.length) {
            pair = [b, new Float64Array(row.networks.length)];
            publications.set(b, pair);
        }
        for (let i = 0; i < row.networks.length; i++)
            (pair[1]!)[i]! = (row.networks[i]!).power;
        return pair;
    }
    return {
        state,
        tick,
        powerSnapshot,
        withPowerRead,
        powerFor,
        systemPower,
        canFeed,
        ammoAvailable,
        withMount,
        inspect,
        solveDrive,
        solvePriorityDrive,
        graph: (b: Ship) => host.published?.(b) ? topology(b.model!, host.hull?.(b) || b.vox || b.model!, C) : state(b)?.graph,
        activePart: (b: Ship) => contexts.get(b),
        reset() {
            states = new WeakMap();
            contexts = new WeakMap();
        },
        status() {
            return {
                version: VERSION,
                ...stats
            };
        }
    };
}
// New stock fleets get actual service passages. User-authored layouts are
// analyzed as built; this refit is only invoked by the stock-preset seam.
const refits = new Map<string, Blueprint>();
function serviceRefit(input: Blueprint, C: ComponentApi): Blueprint {
    const signature = JSON.stringify(input);
    if (refits.has(signature))
        return C.copy(refits.get(signature)!);
    const bp = C.copy(input), analysis = C.analyze(bp), cells = analysis.cells, nx = bp.width, ny = bp.height, parts = bp.parts;
    const isArmor = (i: number) => i >= 0 && ['armor', 'heavyArmor'].includes((parts[i]!).kind);
    function labels() {
        const mask = new Int32Array(cells.length);
        mask.fill(-1);
        let label = 0;
        const q = new Int32Array(cells.length);
        for (let start = 0; start < cells.length; start++)
            if (cells[start]! >= 0 && !isArmor(cells[start]!) && mask[start]! < 0) {
                let a = 0, b = 0;
                q[b++]! = start;
                mask[start]! = label;
                while (a < b) {
                    const i = q[a++]!, x = i % nx, y = (i / nx) | 0;
                    for (const k of [x ? i - 1 : -1, x < nx - 1 ? i + 1 : -1, y ? i - nx : -1, y < ny - 1 ? i + nx : -1])
                        if (k >= 0 && cells[k]! >= 0 && !isArmor(cells[k]!) && mask[k]! < 0) {
                            mask[k]! = label;
                            q[b++]! = k;
                        }
                }
                label++;
            }
        return mask;
    }
    let mask = labels();
    const reactor = parts.findIndex(p => p.kind === 'reactor'), rootCell = cells.findIndex(i => i === reactor);
    if (rootCell < 0)
        return bp;
    for (let partIndex = 0; partIndex < parts.length; partIndex++) {
        const part = parts[partIndex]!;
        if (['armor', 'heavyArmor', 'frame', 'corridor'].includes(part.kind))
            continue;
        const target = cells.findIndex(i => i === partIndex);
        if (target < 0 || mask[target]! === mask[rootCell]!)
            continue;
        const dist = new Float64Array(cells.length), parent = new Int32Array(cells.length), heap: [
            number,
            number
        ][] = [];
        dist.fill(Infinity);
        parent.fill(-1);
        const less = (a: number[], b: number[]) => a[0]! < b[0]! || a[0]! === b[0]! && a[1]! < b[1]!;
        function push(cost: number, index: number) {
            const v: [
                number,
                number
            ] = [cost, index];
            let i = heap.length;
            heap.push(v);
            while (i > 0) {
                const p = (i - 1) >> 1;
                if (!less(v, heap[p]!))
                    break;
                heap[i]! = heap[p]!;
                i = p;
            }
            heap[i]! = v;
        }
        function pop() {
            const top = heap[0]!, v = heap.pop()!;
            if (heap.length) {
                let i = 0;
                while (i * 2 + 1 < heap.length) {
                    let c = i * 2 + 1;
                    if (c + 1 < heap.length && less(heap[c + 1]!, heap[c]!))
                        c++;
                    if (!less(heap[c]!, v))
                        break;
                    heap[i]! = heap[c]!;
                    i = c;
                }
                heap[i]! = v;
            }
            return top;
        }
        for (let i = 0; i < mask.length; i++)
            if (mask[i]! === mask[rootCell]!) {
                dist[i]! = 0;
                push(0, i);
            }
        let end = -1;
        while (heap.length) {
            const [d, i] = pop()!;
            if (d !== dist[i]!)
                continue;
            if (cells[i]! === partIndex) {
                end = i;
                break;
            }
            const x = i % nx, y = (i / nx) | 0;
            for (const k of [x ? i - 1 : -1, x < nx - 1 ? i + 1 : -1, y ? i - nx : -1, y < ny - 1 ? i + nx : -1])
                if (k >= 0 && cells[k]! >= 0) {
                    const next = d + (isArmor(cells[k]!) ? 20 : 1);
                    if (next < dist[k]!) {
                        dist[k]! = next;
                        parent[k]! = i;
                        push(next, k);
                    }
                }
        }
        if (end >= 0) {
            for (let i = end; i >= 0; i = parent[i]!)
                if (isArmor(cells[i]!))
                    (parts[cells[i]!]!).kind = 'corridor';
            mask = labels();
        }
    }
    bp.id = String(bp.id).slice(0, 51) + '-services1';
    const result = C.normalize(bp);
    if (refits.size >= 512)
        refits.delete(refits.keys().next().value!);
    refits.set(signature, result);
    return C.copy(result);
}
export { VERSION, topology, blueprintPlan, create, serviceRefit };

