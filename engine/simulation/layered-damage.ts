/** Ordered material traversal spends a finite impact budget. The host commits wear and topology changes. */
import type { MaterialVolume, ImpactOptions, EscapeRay, MaterialResponse } from './layered-damage-types';
export function createLayeredDamageApi() {
    const VERSION = 'layered-damage-v1', RESISTANCE = Object.freeze([0, 1.55, 0.82, 0.5, 0.78, 0.62, 0.48, 0.52, 1.12, 0.9]);
    function resolve(volume: MaterialVolume, options: ImpactOptions): MaterialResponse {
        const { nx, ny, nz, plane, mat, hp } = volume, input = Math.max(0, options.energy), units = Math.max(1e-9, options.units || 1), wear = options.wear, allowed = options.allowed;
        if (!Number.isFinite(input) || !Number.isFinite(options.x + options.y))
            throw Error('Invalid material impact.');
        const losses = new Map<number, number>(), touched = new Set<number>(), rays: EscapeRay[] = [];
        let spent = 0, dissipated = 0, escaped = 0, visited = 0, firstArmor = false;
        const resistance = options.resistance || RESISTANCE, penetration = Math.max(0.5, Math.sqrt(Math.max(0, options.penetration || 0) + 0.5));
        function column(x: number, y: number, energy: number, length = 1) {
            const col = x + y * nx;
            if (x < 0 || y < 0 || x >= nx || y >= ny)
                return { energy, blocked: false };
            let occupied = false, permitted = false;
            visited++;
            for (let z = nz - 1; z >= 0 && energy > 1e-10; z--) {
                const i = col + z * plane;
                if (!mat[i])
                    continue;
                occupied = true;
                if (allowed && !allowed.has(i))
                    continue;
                permitted = true;
                const available = Math.max(0, hp[i]! - (wear?.[i] || 0) - (losses.get(i) || 0));
                if (available <= 0)
                    continue;
                if (!touched.size)
                    firstArmor = mat[i] === 1;
                const cost = units * (resistance[mat[i]!] || 1) * Math.max(0.1, length) / penetration, loss = Math.min(available, energy / cost), used = Math.min(energy, loss * cost);
                losses.set(i, (losses.get(i) || 0) + loss);
                touched.add(col);
                spent += used;
                energy = Math.max(0, energy - used);
            }
            if (occupied && !permitted && energy > 0) {
                dissipated += energy;
                return { energy: 0, blocked: true };
            }
            return { energy, blocked: occupied && energy <= 1e-10 };
        }
        function cast(x: number, y: number, dx: number, dy: number, energy: number, maxColumns = nx + ny + 1) {
            const magnitude = Math.hypot(dx, dy) || 1;
            dx /= magnitude;
            dy /= magnitude;
            // Shield contacts and swept broadphase points may lie outside the hull.
            // Enter its real bounds before spending energy on the first material cell.
            let entry = 0, leave = Infinity;
            for (const [origin, direction, size] of [[x, dx, nx], [y, dy, ny]] as [
                number,
                number,
                number
            ][]) {
                if (Math.abs(direction) < 1e-14) {
                    if (origin < 0 || origin >= size) {
                        rays.push({ x, y, dx, dy, energy });
                        return energy;
                    }
                    continue;
                }
                let a = -origin / direction, b = (size - origin) / direction;
                if (a > b)
                    [a, b] = [b, a];
                entry = Math.max(entry, a);
                leave = Math.min(leave, b);
            }
            if (leave < entry) {
                rays.push({ x, y, dx, dy, energy });
                return energy;
            }
            if (entry > 0) {
                x += dx * (entry + 1e-9);
                y += dy * (entry + 1e-9);
            }
            let ix = Math.floor(x), iy = Math.floor(y), sx = dx >= 0 ? 1 : -1, sy = dy >= 0 ? 1 : -1, tx = dx ? ((dx > 0 ? ix + 1 : ix) - x) / dx : Infinity, ty = dy ? ((dy > 0 ? iy + 1 : iy) - y) / dy : Infinity, t = 0;
            for (let count = 0; count < maxColumns && energy > 1e-10 && ix >= 0 && iy >= 0 && ix < nx && iy < ny; count++) {
                const end = Math.min(tx, ty), result = column(ix, iy, energy, mode === 'contact' ? 1 : Math.max(0.1, end - t));
                energy = result.energy;
                if (result.blocked)
                    break;
                t = end;
                if (tx <= ty) {
                    ix += sx;
                    tx += Math.abs(1 / dx);
                }
                else {
                    iy += sy;
                    ty += Math.abs(1 / dy);
                }
            }
            if (energy < 1e-10) {
                dissipated += energy;
                return 0;
            }
            if (energy > 0)
                rays.push({ x: x + dx * t, y: y + dy * t, dx, dy, energy });
            return energy;
        }
        const dx = options.dx || 0, dy = options.dy || 0, angle = Math.atan2(dy, dx), mode = options.mode || 'ray';
        let residual = 0;
        if (mode === 'internal') {
            for (let i = 0; i < 24; i++) {
                const a = (i + 0.5) * Math.PI * 2 / 24;
                escaped += cast(options.x, options.y, Math.cos(a), Math.sin(a), input / 24);
            }
        }
        else if (mode === 'blast') {
            for (let i = 0; i < 7; i++) {
                const a = angle + (i - 3) * 0.14;
                escaped += cast(options.x, options.y, Math.cos(a), Math.sin(a), input / 7);
            }
        }
        else {
            residual = cast(options.x, options.y, dx || (!dy ? 1 : 0), dy, input, mode === 'contact' ? 1 : options.maxColumns || nx + ny + 1);
            if (mode === 'contact' && firstArmor && residual > 1e-8 && options.spall !== false) {
                const budget = residual * 0.15;
                residual -= budget;
                for (const offset of [-0.3, 0, 0.3]) {
                    const a = angle + offset, x = options.x + Math.cos(angle) * 0.75, y = options.y + Math.sin(angle) * 0.75;
                    escaped += cast(x, y, Math.cos(a), Math.sin(a), budget / 3, 2);
                }
            }
        }
        // Round-off is retained as dissipated energy rather than manufactured wear.
        const accounted = spent + dissipated + escaped + residual;
        if (accounted < input)
            dissipated += input - accounted;
        return { version: VERSION, input, spent, dissipated, escaped, residual, losses: [...losses], rays, columns: touched.size, visited, armor: firstArmor };
    }
    function condition(health: number, power = 1) { return health <= 0 ? 'destroyed' : health < 0.25 || power <= 0 ? 'disabled' : health < 0.65 || power < 0.65 ? 'degraded' : 'operational'; }
    function output(health: number) { return health < 0.25 ? 0 : Math.min(1, health); }
    return { VERSION, RESISTANCE, resolve, condition, output };
}
