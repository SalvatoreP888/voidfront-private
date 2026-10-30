//! Host-side transcriptions of the JavaScript references for the frontline
//! and fleet-teamwork kernels, used to pin the Rust ports in
//! `vf_kernels::frontline` before a WebAssembly artifact is built from them.
//!
//! The references are `select`, `plan`, `assignment`, `wingLane`, `advance`,
//! `patrol`, `capture`, `approach`, `combatPosition` and `contactWeight` from
//! `modular/js/15-frontline.js` and `plan`, `laneWeight`/`weights`,
//! `decision` and `approach` from `modular/js/17-fleet-teamwork.js`,
//! transcribed statement for statement here (including the quirks:
//! `Math.hypot(dx,dy)||1`, the `(plan.pressure[i-1]||0)` neighbours, the
//! `-Infinity` urgency sentinel, the three-part support tie rule and
//! ECMAScript truthiness). The string/flag predicates (`available`,
//! `doctrine`, `profile`) are host-resolved bits exactly as the shipped
//! bridge resolves them. The bit-exact gate against the *shipped* code lives
//! in `tools/regress_rust_frontline_kernels.mjs`; this file exists so
//! `cargo test` — which runs before every artifact build — fails on an
//! obvious drift without needing Node.

use vf_kernels::frontline::{
    self, select_record, plan_record, team_record, team_out, DECISION_ATTACK, DECISION_NONE,
    DECISION_SUPPORT, ITEM_STRIDE, LANES,
};
use vf_kernels::js::{HostJsMath, Hypot, Trig};
use vf_kernels::mem::Mem;

/// `Object.is` over Float64 bit patterns.
fn same(a: f64, b: f64) -> bool {
    if a.is_nan() {
        b.is_nan()
    } else {
        a.to_bits() == b.to_bits()
    }
}

/// JavaScript `Math.max` (NaN-propagating, `-0` loses to `+0`).
fn js_max(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a > b {
        a
    } else if a < b {
        b
    } else {
        a.max(b)
    }
}

/// JavaScript `Math.min`.
fn js_min(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a < b {
        a
    } else if a > b {
        b
    } else {
        a.min(b)
    }
}

/// ECMAScript `ToInt32` written the textbook way (`trunc` then the IEEE
/// remainder, both from the host standard library) so the fuzz tests compare
/// the kernel's `floor`-only wasm-safe path against an independent
/// implementation.
fn ref_to_int32(x: f64) -> i32 {
    if x.is_nan() || x.is_infinite() {
        return 0;
    }
    let n = x.trunc();
    let mut m = n % 4294967296.0;
    if m >= 2147483648.0 {
        m -= 4294967296.0;
    } else if m < -2147483648.0 {
        m += 4294967296.0;
    }
    m as i32
}

/// `(Math.imul(id,2654435761)>>>0)/4294967296`.
fn ref_hash(id: f64) -> f64 {
    (ref_to_int32(id).wrapping_mul(2654435761u32 as i32) as u32) as f64 / 4294967296.0
}

/// ECMAScript numeric truthiness.
fn truthy(x: f64) -> bool {
    x != 0.0 && !x.is_nan()
}

/// ECMAScript `Math.round` per spec: nearest, ties toward +∞, and the
/// negative-zero rule for `-0.5 ≤ x < 0`.
fn ref_round(x: f64) -> f64 {
    if x.is_nan() || x == 0.0 || x.is_infinite() {
        return x;
    }
    let f = x.floor();
    let r = if x - f >= 0.5 { f + 1.0 } else { f };
    if r == 0.0 && x < 0.0 {
        -0.0
    } else {
        r
    }
}

// ---- byte buffers (host stand-in for wasm linear memory) ------------------

struct Buf(Vec<u8>);

impl Buf {
    fn new(len: usize) -> Self {
        Buf(vec![0u8; len])
    }
    fn f64(&self, at: usize) -> f64 {
        f64::from_ne_bytes(self.0[at..at + 8].try_into().unwrap())
    }
    /// # Safety
    /// `at + 8 <= len`.
    unsafe fn set_f64(&mut self, at: usize, v: f64) {
        self.0[at..at + 8].copy_from_slice(&v.to_ne_bytes());
    }
    fn mem(&mut self) -> Mem {
        // SAFETY: the buffer outlives every kernel call made with it.
        unsafe { Mem::new(self.0.as_mut_ptr()) }
    }
}

// ---- 15-frontline.js: scalar transcriptions -------------------------------

fn ref_advance(t: &impl Hypot, s_id: f64, s_r: f64, s_x: f64, s_y: f64, tx: f64, ty: f64) -> (f64, f64) {
    let dx = tx - s_x;
    let dy = ty - s_y;
    let distance = {
        let h = t.hypot(dx, dy);
        if truthy(h) { h } else { 1.0 }
    };
    let small = s_r < 20.0;
    let lane = (ref_hash(s_id) - 0.5) * 2.0 * if small { 420.0 } else { 260.0 } * js_min(1.0, distance / 2400.0);
    (tx - dy / distance * lane, ty + dx / distance * lane)
}

fn ref_patrol(t: &impl Trig, s_id: f64, ax: f64, ay: f64, ar: f64, time: f64) -> (f64, f64) {
    let phase = ref_hash(s_id) * std::f64::consts::PI * 2.0;
    let direction = if truthy(s_id % 2.0) { 1.0 } else { -1.0 };
    let radius = ar + 180.0 + ref_hash(s_id + 17.0) * 380.0;
    let angle = phase + time * 0.045 * direction;
    (ax + t.cos(angle) * radius, ay + t.sin(angle) * radius)
}

fn ref_capture(s_team: f64, s_id: f64, s_r: f64, ax: f64, ay: f64, ar: f64) -> (f64, f64) {
    let sign = if truthy(s_team) { -1.0 } else { 1.0 };
    let lane = (ref_hash(s_id) - 0.5) * 340.0;
    (ax - sign * (ar + s_r + 90.0), ay + lane)
}

/// `wing(s)` resolved; the `kind` names below mirror the doctrine table.
fn ref_wing_lane(w: f64, kind: &str) -> f64 {
    let h = ref_hash(w + 71.0);
    let side = if truthy(w % 2.0) { 1.0 } else { -1.0 };
    if kind == "pair" {
        side * (0.65 + 0.25 * ref_hash((w / 2.0).floor() + 71.0))
    } else if kind == "flank" {
        side * (0.35 + 0.65 * h)
    } else if kind == "focus" {
        ((h * 6.0).floor() / 5.0 - 0.5) * 2.0
    } else {
        (h - 0.5) * 2.0
    }
}

fn ref_approach(t: &impl Hypot, s_x: f64, s_y: f64, tx: f64, ty: f64, wlane: f64, width: f64, s_id: f64) -> (f64, f64) {
    let dx = tx - s_x;
    let dy = ty - s_y;
    let distance = t.hypot(dx, dy);
    let fade = js_max(0.0, js_min(1.0, (distance - 600.0) / 3600.0));
    let lane = (wlane * width + (ref_hash(s_id + 113.0) - 0.5) * 240.0) * fade;
    let inverse = if distance > 0.0 { 1.0 / distance } else { 0.0 };
    (tx - dy * inverse * lane, ty + dx * inverse * lane)
}

fn ref_combat_position(t: &impl Trig, s_team: f64, tx: f64, ty: f64, wlane: f64, angle: f64, range: f64) -> (f64, f64) {
    let bearing = (if truthy(s_team) { 0.0 } else { std::f64::consts::PI }) + wlane * angle;
    (tx + t.cos(bearing) * range, ty + t.sin(bearing) * range)
}

fn ref_contact_weight(cell: f64, focus: bool, target_id: f64) -> f64 {
    let x = ref_to_int32(cell) ^ ref_to_int32(target_id).wrapping_mul(2246822519u32 as i32);
    let h = ref_hash(x as f64);
    if focus {
        0.80 + h * 0.28
    } else {
        0.92 + h * 0.16
    }
}

// ---- 15-frontline.js: bulk transcriptions ---------------------------------

#[derive(Clone, Copy)]
struct SelRow {
    x: f64,
    y: f64,
    r: f64,
    id: f64,
    keep: bool,
}

fn ref_select(rows: &[SelRow], ax: f64, ay: f64) -> i32 {
    // `select(candidates,team,system,anchor)` — keep carries the skip test.
    let mut best: i32 = -1;
    let mut score = f64::INFINITY;
    let mut best_id = f64::INFINITY;
    for (i, s) in rows.iter().enumerate() {
        if !s.keep {
            continue;
        }
        let dx = s.x - ax;
        let dy = s.y - ay;
        let d2 = dx * dx + dy * dy;
        if d2 > 12000.0 * 12000.0 {
            continue;
        }
        let value = d2 * if s.r >= 20.0 { 0.55 } else { 1.0 };
        if value < score || (value == score && s.id < best_id) {
            score = value;
            best_id = s.id;
            best = i as i32;
        }
    }
    best
}

fn pack_sel(rows: &[SelRow]) -> Buf {
    let mut buf = Buf::new(rows.len() * select_record::STRIDE);
    for (i, s) in rows.iter().enumerate() {
        let r = i * select_record::STRIDE;
        // SAFETY: offsets are inside the freshly allocated region.
        unsafe {
            buf.set_f64(r + select_record::X, s.x);
            buf.set_f64(r + select_record::Y, s.y);
            buf.set_f64(r + select_record::R, s.r);
            buf.set_f64(r + select_record::ID, s.id);
            buf.set_f64(r + select_record::KEEP, if s.keep { 1.0 } else { 0.0 });
        }
    }
    buf
}

fn ref_plan_ids(rows: &[SelRow], ax: f64, ay: f64) -> Vec<f64> {
    // `plan(candidates,team,system,anchor)` — same keep predicate as select
    // but the radius test is `d2<=R²` at push time, and the comparator is
    // `a.score-b.score||a.id-b.id` under V8's stable sort.
    let mut items: Vec<(f64, f64, usize)> = Vec::new();
    for (i, s) in rows.iter().enumerate() {
        if !s.keep {
            continue;
        }
        let dx = s.x - ax;
        let dy = s.y - ay;
        let d2 = dx * dx + dy * dy;
        if d2 <= 12000.0 * 12000.0 {
            items.push((d2 * if s.r >= 20.0 { 0.55 } else { 1.0 }, s.id, i));
        }
    }
    items.sort_by(|a, b| {
        let s = a.0 - b.0;
        if s < 0.0 {
            std::cmp::Ordering::Less
        } else if s > 0.0 {
            std::cmp::Ordering::Greater
        } else {
            let t = a.1 - b.1;
            if t < 0.0 {
                std::cmp::Ordering::Less
            } else if t > 0.0 {
                std::cmp::Ordering::Greater
            } else {
                std::cmp::Ordering::Equal
            }
        }
    });
    items.iter().map(|it| it.1).collect()
}

// ---- 17-fleet-teamwork.js: transcription ----------------------------------

#[derive(Clone, Copy)]
struct Cand {
    id: f64,
    x: f64,
    y: f64,
    r: f64,
    mass: f64,
    structure: f64,
    weapons: f64,
    sensor: f64,
    target_id: f64,          // 0 = no lock the reference could resolve
    target_x: f64,
    target_y: f64,
    available: bool,
    team_ours: bool,
    target_available: bool,
    target_team_ours: bool,
    retreating: bool,
    retreating_strict: bool,
    bomber: bool,
}

fn ref_strength(c: &Cand) -> f64 {
    let base = if c.r < 20.0 {
        if c.bomber { 1.8 } else { 1.0 }
    } else {
        js_min(20.0, js_max(3.0, c.mass / 24.0))
    };
    base * (0.25 + 0.75 * c.structure) * (0.45 + 0.55 * c.weapons)
}

fn ref_damaged(c: &Cand) -> bool {
    c.r >= 20.0 && (c.structure < 0.7 || c.retreating_strict)
}

fn ref_lane(y: f64, ay: f64) -> usize {
    js_max(0.0, js_min(8.0, ref_round((y - ay) / 700.0) + 4.0)) as usize
}

#[derive(Clone)]
struct RefPlan {
    contacts: Vec<f64>,
    pressure: [f64; LANES],
    friendly: [f64; LANES],
    lanes: Vec<Vec<f64>>,
    supports: [Option<[f64; 2]>; LANES],
}

fn ref_team_plan(cands: &[Cand], ay: f64) -> RefPlan {
    let mut by_id: Vec<(f64, usize)> = Vec::new(); // Map semantics: last set wins
    let mut allies: Vec<usize> = Vec::new();
    for (i, s) in cands.iter().enumerate() {
        if !s.available {
            continue;
        }
        if let Some(slot) = by_id.iter_mut().find(|(id, _)| *id == s.id) {
            slot.1 = i;
        } else {
            by_id.push((s.id, i));
        }
        if s.team_ours {
            allies.push(i);
        }
    }
    allies.sort_by(|&a, &b| {
        let d = cands[a].id - cands[b].id;
        if d < 0.0 {
            std::cmp::Ordering::Less
        } else if d > 0.0 {
            std::cmp::Ordering::Greater
        } else {
            std::cmp::Ordering::Equal
        }
    });
    let find = |id: f64| -> Option<usize> {
        if id == 0.0 {
            return None;
        }
        by_id.iter().find(|(k, _)| *k == id).map(|(_, i)| *i)
    };
    // `observed` is an insertion-ordered Set of ids.
    let mut observed: Vec<f64> = Vec::new();
    for &p in &allies {
        let s = &cands[p];
        if !s.target_team_ours
            && s.target_available
            && HostJsMath.hypot(s.target_x - s.x, s.target_y - s.y) <= s.sensor
            && !observed.contains(&s.target_id)
        {
            observed.push(s.target_id);
        }
    }
    let mut enemies: Vec<usize> = Vec::new();
    for id in &observed {
        if let Some(i) = find(*id) {
            if !cands[i].team_ours {
                enemies.push(i);
            }
        }
    }
    enemies.sort_by(|&a, &b| {
        let d = cands[a].id - cands[b].id;
        if d < 0.0 {
            std::cmp::Ordering::Less
        } else if d > 0.0 {
            std::cmp::Ordering::Greater
        } else {
            std::cmp::Ordering::Equal
        }
    });
    let mut out = RefPlan {
        contacts: enemies.iter().map(|&i| cands[i].id).collect(),
        pressure: [0.0; LANES],
        friendly: [0.0; LANES],
        lanes: (0..LANES).map(|_| Vec::new()).collect(),
        supports: [None; LANES],
    };
    let mut urgency = [f64::NEG_INFINITY; LANES];
    for &p in &allies {
        let s = &cands[p];
        out.friendly[ref_lane(s.y, ay)] +=
            ref_strength(s) * if s.retreating { 0.5 } else { 1.0 };
    }
    for &e in &enemies {
        let s = &cands[e];
        let i = ref_lane(s.y, ay);
        out.pressure[i] += ref_strength(s);
        out.lanes[i].push(s.id);
        let ally = match find(s.target_id) {
            Some(a) => a,
            None => continue,
        };
        let ally = &cands[ally];
        // `if(!ally||ally.team!==team||!damaged(ally))continue`
        if !ally.team_ours || !ref_damaged(ally) {
            continue;
        }
        let j = ref_lane(ally.y, ay);
        let score = (1.0 - ally.structure) * ref_strength(s) + if ally.retreating { 2.0 } else { 0.0 };
        let old = out.supports[j];
        if score > urgency[j]
            || (score == urgency[j]
                && (old.is_none()
                    || ally.id < old.unwrap()[0]
                    || (ally.id == old.unwrap()[0] && s.id < old.unwrap()[1])))
        {
            urgency[j] = score;
            out.supports[j] = Some([ally.id, s.id]);
        }
    }
    out
}

fn pack_team(cands: &[Cand]) -> Buf {
    let mut buf = Buf::new(cands.len() * team_record::STRIDE);
    for (i, c) in cands.iter().enumerate() {
        let r = i * team_record::STRIDE;
        // SAFETY: offsets are inside the freshly allocated region.
        unsafe {
            buf.set_f64(r + team_record::ID, c.id);
            buf.set_f64(r + team_record::X, c.x);
            buf.set_f64(r + team_record::Y, c.y);
            buf.set_f64(r + team_record::R, c.r);
            buf.set_f64(r + team_record::MASS, c.mass);
            buf.set_f64(r + team_record::STRUCTURE, c.structure);
            buf.set_f64(r + team_record::WEAPONS, c.weapons);
            buf.set_f64(r + team_record::SENSOR, c.sensor);
            buf.set_f64(r + team_record::TARGET_ID, c.target_id);
            buf.set_f64(r + team_record::TARGET_X, c.target_x);
            buf.set_f64(r + team_record::TARGET_Y, c.target_y);
            buf.set_f64(r + team_record::AVAILABLE, c.available as i32 as f64);
            buf.set_f64(r + team_record::TEAM_OURS, c.team_ours as i32 as f64);
            buf.set_f64(r + team_record::TARGET_AVAILABLE, c.target_available as i32 as f64);
            buf.set_f64(r + team_record::TARGET_TEAM_OURS, c.target_team_ours as i32 as f64);
            buf.set_f64(r + team_record::RETREATING, c.retreating as i32 as f64);
            buf.set_f64(r + team_record::RETREATING_STRICT, c.retreating_strict as i32 as f64);
            buf.set_f64(r + team_record::BOMBER, c.bomber as i32 as f64);
        }
    }
    buf
}

/// Emulates the shipped bridge's assembly of the `team_out` block back into
/// the reference's plan-object shape.
fn assemble_team(buf: &Buf, out_at: usize, n: usize) -> RefPlan {
    let enemy_count = buf.f64(out_at + team_out::ENEMY_COUNT) as usize;
    let mut pressure = [0.0; LANES];
    let mut friendly = [0.0; LANES];
    let mut counts = [0.0; LANES];
    for i in 0..LANES {
        pressure[i] = buf.f64(out_at + team_out::PRESSURE + i * 8);
        friendly[i] = buf.f64(out_at + team_out::FRIENDLY + i * 8);
        counts[i] = buf.f64(out_at + team_out::LANE_COUNTS + i * 8);
    }
    let mut supports: [Option<[f64; 2]>; LANES] = [None; LANES];
    for i in 0..LANES {
        let a = buf.f64(out_at + team_out::SUPPORTS + i * 16);
        let e = buf.f64(out_at + team_out::SUPPORTS + i * 16 + 8);
        if a != 0.0 {
            supports[i] = Some([a, e]);
        }
    }
    let lane_ids = out_at + team_out::LANE_IDS;
    let mut lanes: Vec<Vec<f64>> = (0..LANES).map(|_| Vec::new()).collect();
    let mut base = 0usize;
    for i in 0..LANES {
        for _ in 0..counts[i] as usize {
            lanes[i].push(buf.f64(lane_ids + base * 8));
            base += 1;
        }
    }
    let contacts_at = lane_ids + n * 8;
    let contacts = (0..enemy_count).map(|k| buf.f64(contacts_at + k * 8)).collect();
    RefPlan { contacts, pressure, friendly, lanes, supports }
}

/// `laneWeight` from the reference, verbatim.
fn ref_lane_weight(plan: &RefPlan, i: i64, gap: f64, reserve: bool) -> f64 {
    let occupied = |i: i64| -> bool {
        i >= 0 && (i as usize) < LANES && !plan.lanes[i as usize].is_empty()
    };
    if !occupied(i) && !occupied(i - 1) && !occupied(i + 1) {
        return 0.0;
    }
    if reserve {
        return (1.0 + plan.pressure[i as usize]) / (1.0 + plan.friendly[i as usize]);
    }
    let left = if i - 1 >= 0 && i - 1 < LANES as i64 { plan.pressure[(i - 1) as usize] } else { f64::NAN };
    let right = if i + 1 >= 0 && i + 1 < LANES as i64 { plan.pressure[(i + 1) as usize] } else { f64::NAN };
    let or0 = |v: f64| -> f64 { if truthy(v) { v } else { 0.0 } };
    let pressure = plan.pressure[i as usize] + 0.3 * (or0(left) + or0(right));
    1.0 / (1.0 + pressure * gap)
}

#[derive(Debug, PartialEq)]
enum RefDecision {
    Null,
    Support { lane: f64, ally_id: f64, target_id: f64 },
    Attack { lane: f64, source: f64, slot_id: f64 },
    Throws,
}

/// `decision(s,plan,key,anchor)` from the reference, with the cell, the
/// profile support number, the small-craft bit, the reserve bit and the
/// active weight set/total resolved by the caller exactly as the bridge does.
fn ref_decision(
    c: f64,
    support: f64,
    small: bool,
    reserve: bool,
    site: f64,
    plan: &RefPlan,
    requests: &[(f64, f64, f64)], // (lane, allyId, targetId) in reference order
    weights: &[f64],
    total: f64,
) -> RefDecision {
    if !requests.is_empty() && ref_hash(c + 1723.0) < support * if small { 0.45 } else { 1.0 } {
        let r = requests[(ref_hash(c + 2719.0) * requests.len() as f64).floor() as usize];
        return RefDecision::Support { lane: r.0, ally_id: r.1, target_id: r.2 };
    }
    let _ = reserve;
    if !(total > 0.0) {
        return RefDecision::Null;
    }
    let occupied = |i: i64| -> bool {
        i >= 0 && (i as usize) < LANES && !plan.lanes[i as usize].is_empty()
    };
    let mut pick = ref_hash(c + site * 97.0 + 383.0) * total;
    let mut index = (LANES - 1) as i64;
    for i in 0..LANES {
        pick -= weights[i];
        if pick < 0.0 {
            index = i as i64;
            break;
        }
    }
    let mut source = index;
    if !occupied(source) {
        let left = occupied(index - 1);
        let right = occupied(index + 1);
        source = if left && right {
            if ref_hash(c + 4099.0) < 0.5 {
                index - 1
            } else {
                index + 1
            }
        } else if left {
            index - 1
        } else {
            index + 1
        };
    }
    if source < 0 || source as usize >= LANES || plan.lanes[source as usize].is_empty() {
        // `ids[...]` on undefined (out of range) throws; on an empty array it
        // yields `undefined` — the kernel aborts in both cases and the bridge
        // lets the reference produce the original behaviour.
        return RefDecision::Throws;
    }
    let ids = &plan.lanes[source as usize];
    RefDecision::Attack {
        lane: index as f64,
        source: source as f64,
        slot_id: ids[(ref_hash(c + 6113.0) * ids.len() as f64).floor() as usize],
    }
}

/// Filled in below (weights + totals, reference order).
fn ref_weights(plan: &RefPlan, gap: f64, reserve: bool) -> (Vec<f64>, f64) {
    let mut w = Vec::with_capacity(LANES);
    let mut total = 0.0f64;
    for i in 0..LANES {
        let v = ref_lane_weight(plan, i as i64, gap, reserve);
        w.push(v);
        total += v;
    }
    (w, total)
}

// ---- fuzzing ---------------------------------------------------------------

struct Rng(u64);

impl Rng {
    fn next(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        self.0 = x;
        x
    }
    fn unit(&mut self) -> f64 {
        // A double in [0,1) with 53 bits of mantissa, like `Math.random()`.
        (self.next() >> 11) as f64 / 9007199254740992.0
    }
    fn range(&mut self, lo: f64, hi: f64) -> f64 {
        lo + self.unit() * (hi - lo)
    }
    fn int(&mut self, lo: i64, hi: i64) -> i64 {
        lo + (self.next() % ((hi - lo + 1) as u64)) as i64
    }
    fn flag(&mut self, p: f64) -> bool {
        self.unit() < p
    }
}

// ---- tests -----------------------------------------------------------------

#[test]
fn to_int32_matches_the_spec() {
    // Values with a known JavaScript result.
    for (x, want) in [
        (0.0f64, 0i32),
        (-0.0, 0),
        (1.0, 1),
        (-1.0, -1),
        (2147483647.0, 2147483647),
        (2147483648.0, -2147483648),
        (-2147483648.0, -2147483648),
        (-2147483649.0, 2147483647),
        (4294967296.0, 0),
        (-4294967296.0, 0),
        (4294967297.0, 1),
        (-4294967297.0, -1),
        (4294967301.0, 5),
        (-4294967301.0, -5),
        (8589934597.0, 5),
        (-8589934597.0, -5),
        (f64::NAN, 0),
        (f64::INFINITY, 0),
        (f64::NEG_INFINITY, 0),
        (0.7, 0),
        (-0.7, 0),
        (1e300, 0),
        (-1e300, 0),
        (9007199254740992.0, 0),
    ] {
        assert_eq!(frontline::to_int32(x), want, "to_int32({x})");
    }
    let mut rng = Rng(0x9E3779B97F4A7C15);
    for _ in 0..200_000 {
        let x = match rng.int(0, 9) {
            0 => f64::from_bits(rng.next()),                    // wild bits
            1 => rng.range(-1e19, 1e19),
            2 => rng.range(-4294967296.0, 4294967296.0),
            3 => rng.int(-100_000, 100_000) as f64,
            4 => rng.range(-2.0, 2.0),
            5 => rng.range(0.0, 9007199254740992.0),
            6 => rng.range(-9007199254740992.0, 0.0),
            7 => rng.int(-10_000_000_000, 10_000_000_000) as f64 + rng.range(-0.9, 0.9),
            8 => [f64::NAN, f64::INFINITY, f64::NEG_INFINITY][rng.int(0, 2) as usize],
            _ => rng.range(-2147483650.0, 2147483650.0),
        };
        assert_eq!(frontline::to_int32(x), ref_to_int32(x), "to_int32({x:?})");
    }
}

#[test]
fn js_round_matches_math_round() {
    for (x, want) in [
        (f64::NAN, f64::NAN),
        (0.0, 0.0),
        (-0.0, -0.0),
        (0.4, 0.0),
        (0.5, 1.0),
        (-0.4, -0.0),
        (-0.5, -0.0),
        (-0.6, -1.0),
        (1.5, 2.0),
        (-1.5, -1.0),
        (2.5, 3.0),
        (-2.5, -2.0),
        (f64::INFINITY, f64::INFINITY),
        (f64::NEG_INFINITY, f64::NEG_INFINITY),
        (9007199254740992.0, 9007199254740992.0),
    ] {
        assert!(same(frontline::js_round(x), want), "js_round({x:?}) = {:?}", frontline::js_round(x));
    }
    let mut rng = Rng(0xDEADBEEFCAFE);
    for _ in 0..200_000 {
        let x = rng.range(-1e9, 1e9);
        assert!(same(frontline::js_round(x), ref_round(x)), "js_round({x})");
    }
}

#[test]
fn hash_matches_the_imul_formula() {
    // hash(1) is the module's constant on the 2^32 grid around the golden ratio.
    assert!(same(frontline::hash(1.0), 0.6180339867714792));
    assert!(same(frontline::hash(f64::NAN), 0.0));
    assert!(same(frontline::hash(2147483648.0), frontline::hash(-2147483648.0)));
    let mut rng = Rng(0x0BADC0DE12345);
    for _ in 0..100_000 {
        let x = match rng.int(0, 4) {
            0 => rng.int(-1_000_000, 1_000_000) as f64,
            1 => rng.range(-1e10, 1e10),
            2 => f64::from_bits(rng.next()),
            3 => rng.range(-4294967296.0, 4294967296.0) + 0.5,
            _ => rng.int(0, 9007199254740991) as f64,
        };
        assert!(same(frontline::hash(x), ref_hash(x)), "hash({x:?})");
    }
}

#[test]
fn scalars_match_the_frontline_reference() {
    let mut rng = Rng(0xFEEDFACE1234);
    for _ in 0..20_000 {
        let id = rng.int(1, 500_000) as f64;
        let r = [8.0, 12.5, 19.9, 20.0, 34.0, 78.0][rng.int(0, 5) as usize];
        let (x, y) = (rng.range(-4e4, 4e4), rng.range(-4e4, 4e4));
        let (tx, ty) = (rng.range(-4e4, 4e4), rng.range(-4e4, 4e4));
        let (gx, gy, gr, time) = (rng.range(-4e4, 4e4), rng.range(-4e4, 4e4), rng.range(200.0, 2400.0), rng.range(0.0, 9e6));
        let team = [0.0f64, 1.0][rng.int(0, 1) as usize];

        let (ax, ay) = frontline::advance(&HostJsMath, id, r, x, y, tx, ty);
        let (bx, by) = ref_advance(&HostJsMath, id, r, x, y, tx, ty);
        assert!(same(ax, bx) && same(ay, by), "advance");

        let (ax, ay) = frontline::patrol(&HostJsMath, id, gx, gy, gr, time);
        let (bx, by) = ref_patrol(&HostJsMath, id, gx, gy, gr, time);
        assert!(same(ax, bx) && same(ay, by), "patrol");

        let (ax, ay) = frontline::capture(team, id, r, gx, gy, gr);
        let (bx, by) = ref_capture(team, id, r, gx, gy, gr);
        assert!(same(ax, bx) && same(ay, by), "capture");

        let (ax, ay) = frontline::combat_position(&HostJsMath, team, tx, ty, 0.37, 0.28, 900.0);
        let (bx, by) = ref_combat_position(&HostJsMath, team, tx, ty, 0.37, 0.28, 900.0);
        assert!(same(ax, bx) && same(ay, by), "combatPosition");

        let cellv = rng.range(-64.0, 64.0);
        assert!(
            same(frontline::contact_weight(cellv, id, true), ref_contact_weight(cellv, true, id)),
            "contactWeight focus"
        );
        assert!(
            same(frontline::contact_weight(cellv, id, false), ref_contact_weight(cellv, false, id)),
            "contactWeight plain"
        );

        let wing = rng.int(0, 4000) as f64;
        for (kind, name) in [
            (frontline::KIND_LINE, "line"),
            (frontline::KIND_PAIR, "pair"),
            (frontline::KIND_FLANK, "flank"),
            (frontline::KIND_FOCUS, "focus"),
        ] {
            assert!(same(frontline::wing_lane(wing, kind), ref_wing_lane(wing, name)), "wingLane {name}");
        }

        let wlane = rng.range(-1.0, 1.0);
        let width = rng.range(700.0, 2150.0);
        let (ax, ay) = frontline::approach(&HostJsMath, x, y, tx, ty, wlane, width, id);
        let (bx, by) = ref_approach(&HostJsMath, x, y, tx, ty, wlane, width, id);
        assert!(same(ax, bx) && same(ay, by), "approach");

        let (ax, ay) = frontline::team_approach(&HostJsMath, x, y, tx, ty, gx, gy, 4.0, 2.0);
        // `approach` in 17-fleet-teamwork.js, transcribed inline.
        let dx = tx - x;
        let dy = ty - y;
        let distance = HostJsMath.hypot(dx, dy);
        let fade = js_max(0.0, js_min(1.0, (distance - 600.0) / 3600.0));
        let offset = (4.0 - 2.0) * 700.0 * fade;
        let inverse = if distance > 0.0 { 1.0 / distance } else { 0.0 };
        assert!(same(ax, gx - dy * inverse * offset) && same(ay, gy + dx * inverse * offset), "teamwork approach");
    }
}

#[test]
fn select_matches_the_reference() {
    let mut rng = Rng(0x5EED2026);
    for case in 0..4_000 {
        let n = rng.int(0, 40) as usize;
        let mut rows = Vec::with_capacity(n);
        for i in 0..n {
            rows.push(SelRow {
                x: if case % 7 == 0 && i == 0 { f64::NAN } else { rng.range(-14_000.0, 14_000.0) },
                y: rng.range(-14_000.0, 14_000.0),
                r: [8.0, 19.0, 20.0, 55.0][rng.int(0, 3) as usize],
                // Deliberate id duplicates to pin the tie-break rule.
                id: if case % 3 == 0 { (i as i64 / 2) as f64 + 1.0 } else { i as f64 + 1.0 },
                keep: rng.flag(0.8),
            });
        }
        let (ax, ay) = (rng.range(-3e4, 3e4), rng.range(-3e4, 3e4));
        let want = ref_select(&rows, ax, ay);
        let mut buf = pack_sel(&rows);
        let got = unsafe { frontline::select(buf.mem(), 0, n, ax, ay) };
        assert_eq!(got, want, "select case {case}");
    }
}

#[test]
fn plan_matches_the_reference_sort() {
    let mut rng = Rng(0xC0FFEE99);
    for case in 0..2_000 {
        let n = rng.int(0, 60) as usize;
        let mut rows = Vec::with_capacity(n);
        for i in 0..n {
            // Several ships share each position so scores tie and duplicate
            // ids must keep the reference's stable order.
            let base = rng.range(-12_000.0, 12_000.0);
            rows.push(SelRow {
                x: if i % 4 == 0 { rng.range(-12_000.0, 12_000.0) } else { base },
                y: if i % 5 == 0 { rng.range(-12_000.0, 12_000.0) } else { base },
                r: [8.0, 20.0, 20.0, 60.0][rng.int(0, 3) as usize],
                id: if case % 2 == 0 { (i as i64 / 2) as f64 + 1.0 } else { i as f64 + 1.0 },
                keep: rng.flag(0.85),
            });
        }
        let (ax, ay) = (rng.range(-2e4, 2e4), rng.range(-2e4, 2e4));
        let want = ref_plan_ids(&rows, ax, ay);
        let total = rows.len() * plan_record::STRIDE + want.len() * 8 + rows.len() * 2 * ITEM_STRIDE + 64;
        let mut buf = Buf::new(total);
        // Pack plan rows (x, y, r, id — no keep slot).
        for (i, s) in rows.iter().enumerate() {
            let r = i * plan_record::STRIDE;
            unsafe {
                buf.set_f64(r + plan_record::X, if s.keep { s.x } else { f64::INFINITY });
                buf.set_f64(r + plan_record::Y, s.y);
                buf.set_f64(r + plan_record::R, s.r);
                buf.set_f64(r + plan_record::ID, if s.keep { s.id } else { -1.0 });
            }
        }
        // A dropped candidate: `keep:false` becomes `d2=Infinity` via an
        // enormous coordinate and id -1 never matches; but Infinity−anchor
        // is Infinity² > R² so the row is skipped — exactly as the bridge
        // only packs kept rows. Here kept rows keep their real values.
        let tmp = rows.len() * plan_record::STRIDE;
        let out = tmp + rows.len() * 2 * ITEM_STRIDE;
        let count = unsafe { frontline::plan(buf.mem(), 0, rows.len(), ax, ay, tmp, out) } as usize;
        assert_eq!(count, want.len(), "plan count");
        for i in 0..count {
            assert!(same(buf.f64(out + i * 8), want[i]), "plan order {i}");
        }
    }
}

#[test]
fn team_plan_matches_the_reference() {
    let mut rng = Rng(0xA11CE5EED);
    for case in 0..3_000 {
        let n = rng.int(0, 48) as usize;
        let mut cands = Vec::with_capacity(n);
        let make = |rng: &mut Rng, id: f64| Cand {
            id,
            x: rng.range(-13_000.0, 13_000.0),
            y: rng.range(-13_000.0, 13_000.0),
            r: [8.0, 15.0, 20.0, 40.0, 90.0][rng.int(0, 4) as usize],
            mass: rng.range(24.0, 600.0),
            structure: rng.range(0.0, 1.0),
            weapons: rng.range(0.0, 1.0),
            sensor: rng.range(600.0, 5_000.0),
            target_id: 0.0,
            target_x: 0.0,
            target_y: 0.0,
            available: rng.flag(0.9),
            team_ours: rng.flag(0.5),
            target_available: false,
            target_team_ours: false,
            retreating: rng.flag(0.2),
            retreating_strict: false,
            bomber: rng.flag(0.2),
        };
        for i in 0..n {
            let id = if case % 5 == 0 { (i as i64 / 2) as f64 + 1.0 } else { i as f64 + 1.0 };
            let mut c = make(&mut rng, id);
            c.retreating_strict = c.retreating && rng.flag(0.5);
            cands.push(c);
        }
        // Random ally locks onto any candidate id (the reference resolves
        // them through `byId`).
        for i in 0..n {
            if rng.flag(0.45) {
                let t = rng.int(0, (n - 1) as i64) as usize;
                cands[i].target_id = cands[t].id;
                cands[i].target_x = cands[t].x;
                cands[i].target_y = cands[t].y;
                cands[i].target_available = cands[t].available;
                cands[i].target_team_ours = cands[t].team_ours;
            }
        }
        let ay = rng.range(-4e3, 4e3);
        let want = ref_team_plan(&cands, ay);

        let inbuf = pack_team(&cands);
        let n = cands.len();
        let tmp = n * team_record::STRIDE;
        let out = tmp + 80 * n + 216;
        let total = out + 368 + 16 * n;
        let mut big = Buf::new(total);
        // Simulate the reused wasm arena: every byte the kernel may touch
        // starts as garbage, so any region it forgets to initialise fails.
        big.0.iter_mut().for_each(|b| *b = 0xFF);
        big.0[..inbuf.0.len()].copy_from_slice(&inbuf.0);
        let count = unsafe { frontline::team_plan(big.mem(), 0, n, ay, tmp, out, &HostJsMath) } as usize;
        let got = assemble_team(&big, out, n);
        assert_eq!(count, want.contacts.len(), "team plan enemy count case {case}");
        for i in 0..LANES {
            assert!(same(got.pressure[i], want.pressure[i]), "pressure {i} case {case}");
            assert!(same(got.friendly[i], want.friendly[i]), "friendly {i} case {case}");
            assert_eq!(got.lanes[i], want.lanes[i], "lanes {i} case {case}");
            match (got.supports[i], want.supports[i]) {
                (None, None) => {}
                (Some(a), Some(b)) => assert!(same(a[0], b[0]) && same(a[1], b[1]), "supports {i} case {case}: got {a:?} want {b:?}"),
                (a, b) => panic!("supports {i} case {case}: got {a:?} want {b:?} lanes {:?}", want.lanes),
            }
        }
        assert_eq!(got.contacts.len(), want.contacts.len(), "contacts len case {case}");
        for (a, b) in got.contacts.iter().zip(want.contacts.iter()) {
            assert!(same(*a, *b), "contacts case {case}");
        }
    }
}

#[test]
fn team_weights_match_lane_weight() {
    let mut rng = Rng(0x1234BEEF77);
    for _ in 0..2_000 {
        let plan = random_plan(&mut rng);
        let gap = [1.0f64, 0.85, 2.4, 0.65][rng.int(0, 3) as usize];
        let mut buf = Buf::new(216 + 160);
        for i in 0..LANES {
            unsafe {
                buf.set_f64(i * 8, plan.pressure[i]);
                buf.set_f64(72 + i * 8, plan.friendly[i]);
                buf.set_f64(144 + i * 8, plan.lanes[i].len() as f64);
            }
        }
        unsafe { frontline::team_weights(buf.mem(), 0, 72, 144, gap, 216) };
        let mut breach_total = 0.0f64;
        let mut reserve_total = 0.0f64;
        for i in 0..LANES {
            let b = ref_lane_weight(&plan, i as i64, gap, false);
            let r = ref_lane_weight(&plan, i as i64, gap, true);
            assert!(same(buf.f64(216 + i * 8), b), "breach {i}");
            assert!(same(buf.f64(216 + LANES * 8 + i * 8), r), "reserve {i}");
            breach_total += b;
            reserve_total += r;
        }
        assert!(same(buf.f64(216 + 2 * LANES * 8), breach_total), "breachTotal");
        assert!(same(buf.f64(216 + 2 * LANES * 8 + 8), reserve_total), "reserveTotal");
    }
}

/// A plan shaped like the reference's own output (lane/pressure invariant
/// respected, plus empty lanes and neighbour patterns).
fn random_plan(rng: &mut Rng) -> RefPlan {
    let mut plan = RefPlan {
        contacts: Vec::new(),
        pressure: [0.0; LANES],
        friendly: [0.0; LANES],
        lanes: (0..LANES).map(|_| Vec::new()).collect(),
        supports: [None; LANES],
    };
    for i in 0..LANES {
        if rng.flag(0.5) {
            let k = rng.int(1, 6);
            for _ in 0..k {
                let id = plan.contacts.len() as f64 + 1.0;
                plan.contacts.push(id);
                plan.lanes[i].push(id);
                plan.pressure[i] += rng.range(0.3, 20.0);
            }
        }
        plan.friendly[i] = rng.range(0.0, 40.0);
        if rng.flag(0.25) {
            plan.supports[i] = Some([rng.range(1.0, 500.0), plan.contacts.first().copied().unwrap_or(0.0)]);
        }
    }
    plan
}

#[test]
fn decision_matches_the_reference() {
    let mut rng = Rng(0xD0DECAFE11);
    for _ in 0..20_000 {
        let plan = random_plan(&mut rng);
        let gap = 1.0f64;
        let (breach, breach_total) = ref_weights(&plan, gap, false);
        let (reserve, reserve_total) = ref_weights(&plan, gap, true);
        let reserve_mode = rng.flag(0.4);
        let (weights, total) = if reserve_mode { (&reserve, reserve_total) } else { (&breach, breach_total) };
        let mut requests: Vec<(f64, f64, f64)> = Vec::new();
        for i in 0..LANES {
            if let Some(pair) = plan.supports[i] {
                requests.push((i as f64, pair[0], pair[1]));
            }
        }
        let c = rng.range(-500.0, 500.0);
        let support = [0.42f64, 0.2, 0.74][rng.int(0, 2) as usize];
        let small = rng.flag(0.5);
        let site = rng.range(0.0, 12.0);
        let want = ref_decision(c, support, small, reserve_mode, site, &plan, &requests, weights, total);
        let counts: [f64; LANES] =
            std::array::from_fn(|i| plan.lanes[i].len() as f64);
        let mut w = [0.0f64; LANES];
        w.copy_from_slice(weights);
        let reqs: Vec<[f64; 3]> = requests.iter().map(|r| [r.0, r.1, r.2]).collect();
        if matches!(want, RefDecision::Throws) {
            // The reference would throw; the kernel aborts (host: panics).
            let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                frontline::decision(c, support, small, site, total, &w, &reqs, &counts)
            }));
            assert!(r.is_err(), "expected the kernel to reject the unreachable source");
            continue;
        }
        let (kind, out) = frontline::decision(c, support, small, site, total, &w, &reqs, &counts);
        match want {
            RefDecision::Null => assert_eq!(kind, DECISION_NONE),
            RefDecision::Support { lane, ally_id, target_id } => {
                assert_eq!(kind, DECISION_SUPPORT);
                assert!(same(out[0], lane) && same(out[1], lane) && same(out[2], ally_id) && same(out[3], target_id));
            }
            RefDecision::Attack { lane, source, slot_id } => {
                assert_eq!(kind, DECISION_ATTACK);
                // The kernel returns the lane-slot *index*; the bridge (and
                // the reference) resolve it to the id stored at that slot.
                let slot = out[3] as usize;
                let resolved = plan.lanes[out[1] as usize][slot];
                assert!(
                    same(out[0], lane) && same(out[1], source) && same(resolved, slot_id),
                    "attack out {out:?} want lane {lane} source {source} id {slot_id}"
                );
            }
            RefDecision::Throws => unreachable!(),
        }
    }
}

#[test]
fn decision_support_gate_and_null_match() {
    // Empty requests never take the support branch; a `NaN` total never takes
    // the attack branch — the reference returns `null` for both.
    let plan = RefPlan {
        contacts: vec![1.0],
        pressure: {
            let mut p = [0.0; LANES];
            p[2] = 3.0;
            p
        },
        friendly: [0.0; LANES],
        lanes: {
            let mut l: Vec<Vec<f64>> = (0..LANES).map(|_| Vec::new()).collect();
            l[2].push(1.0);
            l
        },
        supports: [None; LANES],
    };
    let counts = std::array::from_fn(|i| plan.lanes[i].len() as f64);
    let (breach, breach_total) = ref_weights(&plan, 1.0, false);
    let mut w = [0.0f64; LANES];
    w.copy_from_slice(&breach);
    // total 0 → null.
    let (kind, out) = frontline::decision(3.0, 0.9, false, 1.0, 0.0, &[0.0; LANES], &[], &counts);
    assert_eq!(kind, DECISION_NONE);
    assert!(out.iter().all(|v| *v == 0.0));
    // NaN total: `!(NaN>0)` → null.
    let kind = frontline::decision(3.0, 0.9, false, 1.0, f64::NAN, &w, &[], &counts).0;
    assert_eq!(kind, DECISION_NONE);
    // The support gate is deterministic per cell: whatever the reference
    // decides for this exact input, the kernel must agree.
    let reqs = [[4.0f64, 77.0, 88.0]];
    let want = ref_decision(3.0, 0.9, false, false, 1.0, &plan, &[(4.0, 77.0, 88.0)], &w, breach_total);
    let (kind, got) = frontline::decision(3.0, 0.9, false, 1.0, 1.0, &w, &reqs, &counts);
    match want {
        RefDecision::Support { lane, ally_id, target_id } => {
            assert_eq!(kind, DECISION_SUPPORT);
            assert!(same(got[0], lane) && same(got[2], ally_id) && same(got[3], target_id));
        }
        RefDecision::Attack { lane, source, slot_id } => {
            assert_eq!(kind, DECISION_ATTACK);
            assert!(same(got[0], lane) && same(got[1], source) && same(got[3], slot_id));
        }
        RefDecision::Null => assert_eq!(kind, DECISION_NONE),
        RefDecision::Throws => panic!("the reference must not throw for this plan"),
    }
}
