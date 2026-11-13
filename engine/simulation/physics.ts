/** Pinned Rapier integration. Authoritative arithmetic and ordering are
 * retained verbatim; host and solver data cross explicit typed ports. */
import type { Body, Owner, HullGrid, Geometry, WorldRow, BodyRow, PreStep, Snapshot, PhysicsHost, Runtime, World, EventQueue, CollisionHit, Vector } from './physics-types';
declare const globalThis: {
    VFRapier?: Runtime;
};
declare const performance: {
    now(): number;
};
declare const Buffer: {
    from(value: Uint8Array | string, encoding?: string): Uint8Array & {
        toString(encoding?: string): string;
    };
} | undefined;
declare function btoa(value: string): string;
declare function atob(value: string): string;
export function createPhysicsApi() {
    const VERSION = 'rigid-v2', RUNTIME = '0.21.0', DT = 1 / 60, ORIGIN = { x: 72000, y: 42000 };
    let loading: Promise<Runtime> | null = null;
    function ready(runtime = globalThis.VFRapier) { if (!loading)
        loading = Promise.resolve().then(() => { if (!runtime)
            throw Error('Rigid physics runtime is unavailable.'); return runtime.init(); }).then(() => runtime!); return loading; }
    const identityKeys = new WeakMap<object, {
        id: number | undefined;
        wreck: boolean | undefined;
        key: string;
    }>();
    const key = (b: Owner) => { let row = identityKeys.get(b); if (!row || row.id !== b.id || row.wreck !== b.isWreck) {
        row = { id: b.id, wreck: b.isWreck, key: (b.isWreck ? 'wreck:' : 'ship:') + b.id };
        identityKeys.set(b, row);
    } return row.key; };
    const finite = (x: number | undefined) => Number.isFinite(x) ? x! : 0;
    function topHash(v: HullGrid) { let h = 2166136261; for (let i = 0; i < v.top.length; i++)
        h = Math.imul(h ^ (v.top[i]! >= 0 ? 1 : 0), 16777619); return h >>> 0; }
    const shapes = new WeakMap<object, Geometry>();
    function geometry(v: HullGrid) {
        let old = shapes.get(v), revision = v.version ?? -1;
        if (old && old.revision === revision)
            return old;
        const hash = topHash(v);
        if (old && old.hash === hash && old.mask.every((n, i) => n === (v.top[i]! >= 0 ? 1 : 0))) {
            old.revision = revision;
            return old;
        }
        const rects: Geometry['rects'] = [], open = new Map<string, Geometry['rects'][number]>();
        for (let y = 0; y < v.ny; y++) {
            const next = new Map<string, Geometry['rects'][number]>();
            let start = -1;
            for (let x = 0; x <= v.nx; x++) {
                const occupied = x < v.nx && v.top[x + y * v.nx]! >= 0;
                if (occupied && start < 0)
                    start = x;
                if (!occupied && start >= 0) {
                    const k = start + ':' + (x - start);
                    let r = open.get(k);
                    if (r)
                        r.h++;
                    else {
                        r = { x: start, y, w: x - start, h: 1 };
                        rects.push(r);
                    }
                    next.set(k, r);
                    start = -1;
                }
            }
            open.clear();
            for (const [k, r] of next)
                open.set(k, r);
        }
        old = { revision, hash, rects, mask: Uint8Array.from(v.top, n => n >= 0 ? 1 : 0) };
        shapes.set(v, old);
        return old;
    }
    function encode(bytes: Uint8Array) { if (typeof Buffer !== 'undefined')
        return Buffer.from(bytes).toString('base64'); let s = ''; for (let i = 0; i < bytes.length; i += 16384)
        s += String.fromCharCode(...bytes.subarray(i, i + 16384)); return btoa(s); }
    function decode(s: string) { if (typeof s !== 'string' || s.length > 90000000)
        throw Error('Invalid rigid snapshot.'); if (typeof Buffer !== 'undefined')
        return new Uint8Array(Buffer.from(s, 'base64')); const text = atob(s), out = new Uint8Array(text.length); for (let i = 0; i < text.length; i++)
        out[i] = text.charCodeAt(i); return out; }
    function create(R: Runtime, host: PhysicsHost = {}) {
        // fresh() constructs both owners before any exported operation can run.
        let world: World = null!, events: EventQueue = null!, serial = 0, staticReady = false, disposed = false;
        const rows = new Map<string, BodyRow>(), colliders = new Map<number, WorldRow>(), pre = new Map<string, PreStep>(), contactTimes = new Map<string, number>(), liveScratch = new Set<string>();
        const vectorScratch = { x: 0, y: 0 };
        const stats = { steps: 0, bodies: 0, colliders: 0, contacts: 0, collisionDamage: 0, shapeBuilds: 0, stepMs: 0, solverMs: null as number | null, publishMs: null as number | null, contactMs: null as number | null, awake: 0 };
        function fresh() { world?.free(); events?.free(); world = new R.World({ x: 0, y: 0 }); world.timestep = DT; world.integrationParameters.numSolverIterations = 6; world.integrationParameters.maxCcdSubsteps = 4; events = new R.EventQueue(true); rows.clear(); colliders.clear(); pre.clear(); contactTimes.clear(); staticReady = false; serial = 0; disposed = false; }
        fresh();
        function publish(row: BodyRow, position = true) {
            const b = row.owner, body = row.body, v = body.linvel();
            b.vx = v.x;
            b.vy = v.y;
            if (position) {
                const p = body.translation();
                b.x = p.x + ORIGIN.x;
                b.y = p.y + ORIGIN.y;
                b.angle = body.rotation();
            }
            const w = body.angvel();
            if (b.isWreck)
                b.w = w;
            else {
                b.driveOmega = w;
                b.impactSpin = 0;
                b.omega = w;
                b.omegaImpactSpin = 0;
            }
            row.x = b.x;
            row.y = b.y;
            row.angle = b.angle;
            row.vx = b.vx;
            row.vy = b.vy;
            row.w = w;
        }
        function setShape(row: BodyRow, g: Geometry) {
            for (const h of row.handles) {
                const c = world.getCollider(h);
                if (c)
                    world.removeCollider(c, true);
                colliders.delete(h);
            }
            row.handles = [];
            const b = row.owner, v = host.hull ? host.hull(b) : b.vox || b.model, cs = v.cs;
            for (const r of g.rects) {
                const desc = R.ColliderDesc.cuboid(r.w * cs / 2, r.h * cs / 2).setTranslation((r.x + r.w / 2 - v.nx / 2) * cs, (r.y + r.h / 2 - v.ny / 2) * cs).setDensity(0).setFriction(0.35).setRestitution(0.1).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS | R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(0);
                const c = world.createCollider(desc, row.body);
                row.handles.push(c.handle);
                colliders.set(c.handle, row);
            }
            row.hash = g.hash;
            row.volume = v;
            row.cs = cs;
            stats.shapeBuilds++;
        }
        function ensure(b: Body) {
            if (!b?.alive || b.transit || b.warp! > 0 || !b.model)
                return null;
            let row = rows.get(key(b));
            if (!row) {
                const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(b.x - ORIGIN.x, b.y - ORIGIN.y).setRotation(finite(b.angle)).setLinvel(finite(b.vx), finite(b.vy)).setAngvel(finite(b.isWreck ? b.w : (b.driveOmega || 0) + (b.impactSpin || 0))).setLinearDamping(0).setAngularDamping(0).setCcdEnabled(true));
                row = { owner: b, body, handles: [], hash: -1 };
                rows.set(key(b), row);
            }
            row.owner = b;
            const v = host.hull ? host.hull(b) : b.vox || b.model, g = geometry(v);
            if (row.hash !== g.hash || row.volume !== v || row.cs !== v.cs)
                setShape(row, g);
            const mass = Math.max(1e-7, b.bodyMass || b.d?.mass || 1), inertia = Math.max(1e-8, b.bodyInertia || mass * b.r * b.r * 0.35), cx = finite(b.comX), cy = finite(b.comY);
            if (row.mass !== mass || row.inertia !== inertia || row.cx !== cx || row.cy !== cy) {
                row.body.setAdditionalMassProperties(mass, { x: cx, y: cy }, inertia, false);
                row.body.recomputeMassPropertiesFromColliders();
                Object.assign(row, { mass, inertia, cx, cy });
            }
            if (row.x !== undefined && (b.x !== row.x || b.y !== row.y || b.angle !== row.angle)) {
                vectorScratch.x = b.x - ORIGIN.x;
                vectorScratch.y = b.y - ORIGIN.y;
                row.body.setTranslation(vectorScratch, true);
                row.body.setRotation(finite(b.angle), true);
            }
            const w = finite(b.isWreck ? b.w : (b.driveOmega || 0) + (b.impactSpin || 0));
            if (row.vx !== b.vx || row.vy !== b.vy) {
                vectorScratch.x = finite(b.vx);
                vectorScratch.y = finite(b.vy);
                row.body.setLinvel(vectorScratch, true);
            }
            if (row.w !== w)
                row.body.setAngvel(w, true);
            row.x = b.x;
            row.y = b.y;
            row.angle = b.angle;
            row.vx = b.vx;
            row.vy = b.vy;
            row.w = w;
            row.revision = v.version ?? -1;
            return row;
        }
        function begin(bodies: Body[], statics: Owner[] = []) {
            if (disposed)
                throw Error('Rigid world was disposed.');
            const live = liveScratch;
            live.clear();
            for (const b of bodies) {
                const row = ensure(b);
                if (!row)
                    continue;
                const id = key(b);
                live.add(id);
                if (b.isWreck) {
                    b.px = b.x;
                    b.py = b.y;
                }
                row.body.resetForces(false);
                row.body.resetTorques(false);
                const c = Math.cos(b.angle), a = Math.sin(b.angle);
                let p = pre.get(id);
                if (!p) {
                    p = { x: 0, y: 0, vx: 0, vy: 0, w: 0 };
                    pre.set(id, p);
                }
                p.x = b.x + c * row.cx! - a * row.cy!;
                p.y = b.y + a * row.cx! + c * row.cy!;
                p.vx = b.vx;
                p.vy = b.vy;
                p.w = row.w!;
            }
            for (const [k, row] of rows)
                if (!live.has(k)) {
                    for (const h of row.handles)
                        colliders.delete(h);
                    world.removeRigidBody(row.body);
                    rows.delete(k);
                    pre.delete(k);
                }
            if (!staticReady) {
                const seen = new Set();
                for (const s of statics) {
                    if (seen.has(s) || !Number.isFinite(s.x + s.y + s.r!) || !(s.r! > 0))
                        continue;
                    seen.add(s);
                    const c = world.createCollider(R.ColliderDesc.ball(s.r!).setTranslation(s.x - ORIGIN.x, s.y - ORIGIN.y).setFriction(0.35).setRestitution(0.1).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS | R.ActiveEvents.CONTACT_FORCE_EVENTS));
                    colliders.set(c.handle, { owner: s, body: null, handles: [c.handle], static: true });
                }
                staticReady = true;
            }
        }
        function force(b: Body, x: number, y: number, torque: number) { let row: BodyRow | null | undefined = rows.get(key(b)); const volume = host.hull ? host.hull(b) : b.vox || b.model; if (!row || row.volume !== volume || row.revision !== (volume.version ?? -1) || row.mass !== b.bodyMass || row.cx !== b.comX || row.cy !== b.comY)
            row = ensure(b); if (!row)
            return; if (x || y) {
            vectorScratch.x = finite(x);
            vectorScratch.y = finite(y);
            row.body.addForce(vectorScratch, true);
        } if (torque)
            row.body.addTorque(finite(torque), true); }
        function impulse(b: Body, x: number, y: number, jx: number, jy: number) { const old = rows.get(key(b)), row = host.deferGeometry?.() && old && old.owner === b && old.x === b.x && old.y === b.y && old.angle === b.angle && old.vx === b.vx && old.vy === b.vy ? old : ensure(b); if (!row)
            return false; row.body.applyImpulseAtPoint({ x: finite(jx), y: finite(jy) }, { x: x - ORIGIN.x, y: y - ORIGIN.y }, true); publish(row, false); return true; }
        function step() {
            const at = performance.now(), measure = host.metrics?.() === true;
            world.step(events);
            const solved = measure ? performance.now() : 0;
            serial++;
            stats.contacts = stats.collisionDamage = stats.awake = 0;
            for (const row of rows.values()) {
                publish(row);
                if (!row.body.isSleeping())
                    stats.awake++;
            }
            const published = measure ? performance.now() : 0;
            const hits: CollisionHit[] = [];
            events.drainCollisionEvents((h1, h2, started) => { if (!started)
                return; const a = colliders.get(h1), b = colliders.get(h2); if (a && b)
                hits.push({ h1, h2, a, b }); });
            // Clear the force queue even though damage uses incoming kinetic energy.
            events.drainContactForceEvents(() => { });
            hits.sort((a, b) => (a.a.owner.id || 0) - (b.a.owner.id || 0) || (a.b.owner.id || 0) - (b.b.owner.id || 0) || a.h1 - b.h1);
            for (const h of hits) {
                stats.contacts++;
                const pair = [h.a.static ? 'terrain:' + h.h1 : key(h.a.owner), h.b.static ? 'terrain:' + h.h2 : key(h.b.owner)].sort().join('/');
                if (serial - (contactTimes.get(pair) ?? -100) < 5)
                    continue;
                // Rapier drains contacts synchronously. The first solver contact writes
                // point and normal together; the guard below proves both exist.
                let point = null as Vector | null, normal = null as Vector | null;
                world.contactPair(world.getCollider(h.h1), world.getCollider(h.h2), (m, flipped) => { if (!point && m.numSolverContacts()) {
                    const p = m.solverContactPoint(0), n = m.normal();
                    point = { x: (p!).x + ORIGIN.x, y: (p!).y + ORIGIN.y };
                    normal = flipped ? { x: -n.x, y: -n.y } : n;
                } });
                if (!point)
                    continue;
                const a = h.a.owner, b = h.b.owner, pa = pre.get(key(a)) || { vx: 0, vy: 0, w: 0, x: a.x, y: a.y }, pb = pre.get(key(b)) || { vx: 0, vy: 0, w: 0, x: b.x, y: b.y };
                const avx = pa.vx - pa.w * (point.y - pa.y), avy = pa.vy + pa.w * (point.x - pa.x), bvx = pb.vx - pb.w * (point.y - pb.y), bvy = pb.vy + pb.w * (point.x - pb.x), closing = Math.max(0, (avx - bvx) * (normal!).x + (avy - bvy) * (normal!).y);
                if (closing <= 3)
                    continue;
                const invA = h.a.static ? 0 : 1 / Math.max(1e-7, a.bodyMass || a.d?.mass || 1), invB = h.b.static ? 0 : 1 / Math.max(1e-7, b.bodyMass || b.d?.mass || 1), mu = 1 / Math.max(1e-10, invA + invB), damage = 0.5 * mu * (closing * closing - 9) * (1 - 0.1 * 0.1) * 0.02;
                contactTimes.set(pair, serial);
                const divisor = h.a.static || h.b.static ? 1 : 2;
                if (!h.a.static && a.alive)
                    host.damage?.(a, point, damage / divisor, b, normal!);
                if (!h.b.static && b.alive)
                    host.damage?.(b, point, damage / divisor, a, { x: -(normal!).x, y: -(normal!).y });
                stats.collisionDamage += damage;
            }
            stats.steps++;
            stats.bodies = rows.size;
            stats.colliders = world.colliders.len();
            stats.stepMs = performance.now() - at;
            if (measure) {
                stats.solverMs = solved - at;
                stats.publishMs = published - solved;
                stats.contactMs = performance.now() - published;
            }
        }
        // Successful ensure()/restore() initializes the captured mass properties.
        function capture(): Snapshot { return { version: VERSION, runtime: RUNTIME, serial, world: encode(world.takeSnapshot()), bodies: [...rows].map(([id, r]) => ({ id, handle: r.body.handle, hash: r.hash, handles: r.handles, mass: r.mass!, inertia: r.inertia!, cx: r.cx!, cy: r.cy! })), staticHandles: [...colliders].filter(([, r]) => r.static).map(([h]) => h), contactTimes: [...contactTimes] }; }
        function restore(doc: Snapshot, bodies: Body[], statics: Owner[] = []) {
            validate(doc, R);
            const candidate = R.World.restoreSnapshot(decode(doc.world));
            world.free();
            events.free();
            world = candidate;
            events = new R.EventQueue(true);
            rows.clear();
            colliders.clear();
            pre.clear();
            contactTimes.clear();
            serial = doc.serial;
            const owners = new Map(bodies.map(b => [key(b), b]));
            for (const saved of doc.bodies) {
                const owner = owners.get(saved.id), body = world.getRigidBody(saved.handle);
                if (!owner || !body)
                    throw Error('Rigid body owner is missing.');
                const row: BodyRow = { ...saved, owner, body, volume: host.hull ? host.hull(owner) : owner.vox || owner.model, cs: owner.model.cs };
                rows.set(saved.id, row);
                for (const h of row.handles)
                    colliders.set(h, row);
                row.x = owner.x;
                row.y = owner.y;
                row.angle = owner.angle;
                row.vx = owner.vx;
                row.vy = owner.vy;
                row.w = body.angvel();
            }
            const unique = [...new Set(statics.filter(s => Number.isFinite(s.x + s.y + s.r!) && s.r! > 0))];
            for (let i = 0; i < doc.staticHandles.length; i++) {
                const handle = doc.staticHandles[i]!;
                colliders.set(handle, { owner: unique[i] || { id: -i - 1, x: 0, y: 0 }, static: true, handles: [handle] });
            }
            for (const [k, v] of doc.contactTimes)
                contactTimes.set(k, v);
            staticReady = true;
        }
        function prune(bodies: Body[]) { const live = liveScratch; live.clear(); for (const b of bodies)
            if (b.alive && !b.transit && !(b.warp! > 0))
                live.add(key(b)); for (const [k, r] of rows)
            if (!live.has(k)) {
                for (const h of r.handles)
                    colliders.delete(h);
                world.removeRigidBody(r.body);
                rows.delete(k);
                pre.delete(k);
            } }
        return { begin, force, impulse, step, ensure, capture, restore, prune, reset: fresh, status() { return { version: VERSION, runtime: RUNTIME, ...stats, bodies: rows.size, ready: !disposed }; }, dispose() { if (disposed)
                return; disposed = true; world.free(); events.free(); rows.clear(); colliders.clear(); } };
    }
    function validate(doc: Snapshot, R: Runtime = globalThis.VFRapier!) {
        if (!doc || doc.version !== VERSION || doc.runtime !== RUNTIME || !Number.isSafeInteger(doc.serial) || doc.serial < 0 || !Array.isArray(doc.bodies) || !Array.isArray(doc.staticHandles) || !Array.isArray(doc.contactTimes))
            throw Error('Incompatible rigid snapshot.');
        const ids = new Set<string>(), handles = new Set<number>(), colliderHandles = new Set<number>();
        for (const b of doc.bodies) {
            if (typeof b.id !== 'string' || !/^(ship|wreck):\d+$/.test(b.id) || !Number.isFinite(b.handle) || ids.has(b.id) || handles.has(b.handle) || !Array.isArray(b.handles) || !Number.isInteger(b.hash) || b.hash < 0 || b.hash > 4294967295 || !['mass', 'inertia', 'cx', 'cy'].every(k => Number.isFinite(b[k])) || b.mass <= 0 || b.inertia <= 0)
                throw Error('Invalid rigid body mapping.');
            ids.add(b.id);
            handles.add(b.handle);
            for (const h of b.handles) {
                if (!Number.isFinite(h) || colliderHandles.has(h))
                    throw Error('Invalid rigid collider mapping.');
                colliderHandles.add(h);
            }
        }
        for (const h of doc.staticHandles) {
            if (!Number.isFinite(h) || colliderHandles.has(h))
                throw Error('Invalid static collider mapping.');
            colliderHandles.add(h);
        }
        const pairs = new Set<string>();
        for (const row of doc.contactTimes) {
            if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || pairs.has(row[0]) || !Number.isSafeInteger(row[1]) || row[1] < 0 || row[1] > doc.serial)
                throw Error('Invalid collision history.');
            pairs.add(row[0]);
        }
        let w: World | undefined;
        try {
            w = R.World.restoreSnapshot(decode(doc.world));
            if (!w || w.bodies.len() !== doc.bodies.length || w.colliders.len() !== colliderHandles.size || Math.abs(w.timestep - DT) > 1e-8 || w.gravity.x !== 0 || w.gravity.y !== 0 || w.integrationParameters.numSolverIterations !== 6 || w.integrationParameters.maxCcdSubsteps !== 4)
                throw Error('Invalid rigid world settings.');
            for (const b of doc.bodies) {
                const body = w.getRigidBody(b.handle);
                if (!body || !Number.isFinite(body.rotation() + body.angvel() + body.mass()) || body.mass() <= 0 || !['x', 'y'].every(k => Number.isFinite(body.translation()[k as 'x' | 'y']) && Number.isFinite(body.linvel()[k as 'x' | 'y'])))
                    throw Error('Invalid rigid body state.');
                for (const h of b.handles)
                    if (w.getCollider(h)?.parent()?.handle !== b.handle)
                        throw Error('Invalid rigid collider owner.');
            }
            for (const h of doc.staticHandles)
                if (!w.getCollider(h) || w.getCollider(h).parent())
                    throw Error('Invalid static collider owner.');
        }
        finally {
            w?.free();
        }
        return true;
    }
    return { VERSION, RUNTIME, DT, ready, create, validate, geometry, topHash };
}
