/** Ordered spatial membership used by authoritative simulation.
 * Ports supply only the live cache switch and the historical query implementation.
 * Numeric expressions, candidate traversal and bucket ownership are preserved.
 */
export interface SpatialActor {
    x: number;
    y: number;
    r: number;
    alive?: boolean;
    transit?: unknown;
}
export type GridBucket<T> = T[] & { maxHull?: number };
export interface OrderedGridData<T> {
    cell: number;
    cells: Map<number, GridBucket<T>>;
    builds: number;
    inserts: number;
    lastCandidates: number;
    totalCandidates: number;
    v2Cache?: unknown;
}
export interface GridQueryPort<T> {
    gridNear(grid: OrderedGridData<T>, x: number, y: number, radius: number, out: T[]): T[];
}
export function createOrderedGridClass<T extends SpatialActor>(
    v2Engine: { readonly queryCache: boolean }, V2Core: GridQueryPort<T>
) {
    class Grid {
        declare cell: number;
        declare cells: Map<number, GridBucket<T>>;
        declare active: GridBucket<T>[];
        declare builds: number;
        declare inserts: number;
        declare maxOccupancy: number;
        declare totalCandidates: number;
        declare lastCandidates: number;
        declare v2Cache?: unknown;

        constructor(cell: number) { this.cell = cell; this.cells = new Map<number, GridBucket<T>>(); this.active = []; this.builds = 0; this.inserts = 0; this.maxOccupancy = 0; this.totalCandidates = 0; this.lastCandidates = 0; }
        key(x: number, y: number) { return y * 16384 + x; }
        build(items: Iterable<T>) {
            this.builds++;
            for (const a of this.active) {
                a.length = 0;
                a.maxHull = 0;
            }
            this.active.length = 0;
            for (const q of items) {
                if (q.alive === false || q.transit)
                    continue;
                const k = this.key(Math.floor(q.x / this.cell), Math.floor(q.y / this.cell));
                let bucket = this.cells.get(k);
                if (!bucket) {
                    bucket = [];
                    this.cells.set(k, bucket);
                }
                if (!bucket.length)
                    this.active.push(bucket);
                bucket.maxHull = q.r <= bucket.maxHull! ? bucket.maxHull! : Number.isFinite(q.r) ? q.r : Infinity;
                bucket.push(q);
                if (bucket.length > this.maxOccupancy)
                    this.maxOccupancy = bucket.length;
            }
            // Bucket maxHull is maintained here and in insert(): the widest hull reaching this
            // cell, Infinity if any member has a non-finite radius, so nearHull can prove a
            // whole cell empty of candidates without opening it.
            // Release abandoned buckets from visited-but-now-empty cells so the Map cannot grow with the world's
            // traversed area. Live buckets stay untouched (same rule as the biter grid's prune).
            if (this.cells.size > Math.max(256, this.active.length * 4)) {
                const live = new Map<number, GridBucket<T>>();
                for (const a of this.active)
                    if (a.length)
                        live.set(this.key(Math.floor(a[0]!.x / this.cell), Math.floor(a[0]!.y / this.cell)), a);
                this.cells = live;
            }
        }
        insert(q: T) { if (q.alive === false || q.transit)
            return; this.inserts++; const k = this.key(Math.floor(q.x / this.cell), Math.floor(q.y / this.cell)); let a = this.cells.get(k); if (!a) {
            a = [];
            this.cells.set(k, a);
        } if (!a.length)
            this.active.push(a); a.maxHull = q.r <= a.maxHull! ? a.maxHull! : Number.isFinite(q.r) ? q.r : Infinity; a.push(q); }
        near(x: number, y: number, r: number, out: T[] = []) { if (v2Engine.queryCache && r >= this.cell * 2)
            return V2Core.gridNear(this, x, y, r, out); out.length = 0; const c = this.cell, iy0 = Math.floor((y - r) / c), iy1 = Math.floor((y + r) / c), ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c); for (let iy = iy0; iy <= iy1; iy++)
            for (let ix = ix0; ix <= ix1; ix++) {
                const b = this.cells.get(this.key(ix, iy));
                if (b)
                    for (const q of b)
                        out.push(q);
            } this.lastCandidates = out.length; this.totalCandidates += out.length; return out; }
        nearHull(x: number, y: number, r: number, reach: number, out: T[] = []) {
            out.length = 0;
            const c = this.cell, iy0 = Math.floor((y - r) / c), iy1 = Math.floor((y + r) / c), ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c);
            for (let iy = iy0; iy <= iy1; iy++)
                for (let ix = ix0; ix <= ix1; ix++) {
                    const b = this.cells.get(this.key(ix, iy));
                    if (!b)
                        continue;
                    /* Whole-cell provability skip. Hull centres are quantised to this cell, so |qx-x| is
                       at least the distance from x to the cell's x-span, and every hull here has
                       r <= b.maxHull. When that distance already exceeds maxHull*1.25+reach, no member
                       can pass the same limit test applied below, so the cell is dropped unopened.
                       Discarding a whole cell cannot reorder what remains, which is what makes this safe
                       for the strict `t < best` hit choice: the candidate sequence is preserved exactly
                       (pinned by tools/regress_broadphase_order.mjs). An unknown maxHull is treated as
                       Infinity, so a bucket this code has never written is never skipped. */
                    const maxR = Number.isFinite(b.maxHull) ? b.maxHull! : Infinity, slack = maxR * 1.25 + reach;
                    if (Math.max(ix * c - x, x - (ix + 1) * c) > slack || Math.max(iy * c - y, y - (iy + 1) * c) > slack)
                        continue;
                    for (const q of b) {
                        const limit = q.r * 1.25 + reach;
                        if (Math.abs(q.x - x) > limit || Math.abs(q.y - y) > limit)
                            continue;
                        out.push(q);
                    }
                }
            this.lastCandidates = out.length;
            this.totalCandidates += out.length;
            return out;
        }
        nearBuckets(x: number, y: number, r: number, out: T[][] = []) {
            // Ordered live bucket views avoid copying every candidate. Callers consume
            // them synchronously, before any grid rebuild/insert, preserving Grid.near's
            // complete row/cell/insertion order and its coarse membership semantics.
            out.length = 0;
            if (v2Engine.queryCache && r >= this.cell * 2) {
                const items = V2Core.gridNear(this, x, y, r, []);
                if (items.length)
                    out.push(items);
                return out;
            }
            const c = this.cell, iy0 = Math.floor((y - r) / c), iy1 = Math.floor((y + r) / c), ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c);
            let count = 0;
            for (let iy = iy0; iy <= iy1; iy++)
                for (let ix = ix0; ix <= ix1; ix++) {
                    const bucket = this.cells.get(this.key(ix, iy));
                    if (bucket?.length) {
                        out.push(bucket);
                        count += bucket.length;
                    }
                }
            this.lastCandidates = count;
            this.totalCandidates += count;
            return out;
        }
    }
    return Grid;
}
