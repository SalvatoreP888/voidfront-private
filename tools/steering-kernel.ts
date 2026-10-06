// Float64 transcription of VF-045's ordered steering-neighbor loop.
// No fastMath, f32, reciprocal approximation, actor cap, or independent RNG.
// Math.hypot stays the browser's original implementation through this import.
@external('vf', 'hypot')
declare function exactHypot(x: f64, y: f64): f64;

export function neighbors(base: usize, indices: usize, count: i32, owner: i32,
  pad: f64, small: bool, fighter: bool, battle: bool, tactical: bool,
  imperium: bool, goalX: f64, goalY: f64, goalDistance: f64, output: usize): void {
  const s = base + <usize>owner * 128;
  const sx = load<f64>(s), sy = load<f64>(s + 8);
  const svx = load<f64>(s + 16), svy = load<f64>(s + 24), sr = load<f64>(s + 32);
  const group = load<f64>(s + 72), system = load<f64>(s + 80), team = load<f64>(s + 88);
  let sepX: f64 = 0, sepY: f64 = 0, cohX: f64 = 0, cohY: f64 = 0;
  let avx: f64 = 0, avy: f64 = 0, n: i32 = 0, closeObstacle = false;
  for (let i = 0; i < count; i++) {
    const index = load<i32>(indices + <usize>i * 4);
    const o = base + <usize>index * 128;
    if (index == owner || load<f64>(o + 96) == 0 || load<f64>(o + 104) != 0) continue;
    const ox = sx - load<f64>(o), oy = sy - load<f64>(o + 8), radius = load<f64>(o + 32);
    const safe = sr + radius + pad;
    const reach = Math.max(small ? 240.0 : 0.0, safe + 180.0) + 1.0;
    if (Math.abs(ox) > reach || Math.abs(oy) > reach) continue;
    const closeReach = sr + radius + 22.0;
    if (tactical && !closeObstacle && Math.abs(ox) <= closeReach + 1.0 && Math.abs(oy) <= closeReach + 1.0 && exactHypot(ox, oy) < closeReach) closeObstacle = true;
    if (load<f64>(o + 112) > 0) continue;
    const d2 = ox * ox + oy * oy;
    if (d2 < safe * safe) {
      const root = Math.sqrt(d2), od = root == 0 ? .1 : root, f = (safe - od) / safe;
      sepX += ox / od * f; sepY += oy / od * f;
    }
    if (d2 < (safe + 180.0) * (safe + 180.0)) {
      const rvx = svx - load<f64>(o + 16), rvy = svy - load<f64>(o + 24), rv2 = rvx * rvx + rvy * rvy;
      if (rv2 > 1) {
        const tau = Math.max(0.0, Math.min(2.3, -(ox * rvx + oy * rvy) / rv2));
        const xx = ox + rvx * tau, yy = oy + rvy * tau, dd2 = xx * xx + yy * yy;
        if (tau > .08 && dd2 < safe * safe) {
          const root = Math.sqrt(dd2), close = root == 0 ? 1.0 : root;
          const f = (1.0 - Math.min(1.0, close / safe)) * (fighter ? .60 : .45);
          sepX += (close > 1 ? xx / close : -goalY / goalDistance) * f;
          sepY += (close > 1 ? yy / close : goalX / goalDistance) * f;
        }
      }
    }
    if (fighter && battle && load<f64>(o + 88) != team && radius >= 20 && d2 < (radius + 170.0) * (radius + 170.0)) {
      const root = Math.sqrt(d2), od = root == 0 ? 1.0 : root;
      const f = (1.0 - Math.min(1.0, (od - radius) / 170.0)) * .55 * (imperium ? .35 : 1.0);
      sepX += ox / od * f; sepY += oy / od * f;
    }
    if (small && group != 0 && load<f64>(o + 72) == group && load<f64>(o + 80) == system && d2 < 240.0 * 240.0 && n < 20) {
      cohX += load<f64>(o + 40); cohY += load<f64>(o + 48);
      avx += load<f64>(o + 56); avy += load<f64>(o + 64); n++;
    }
  }
  store<f64>(output, sepX); store<f64>(output + 8, sepY);
  store<f64>(output + 16, cohX); store<f64>(output + 24, cohY);
  store<f64>(output + 32, avx); store<f64>(output + 40, avy);
  store<f64>(output + 48, <f64>n); store<f64>(output + 56, closeObstacle ? 1.0 : 0.0);
}
