// Voidfront bridge 1.0 - compact motion-view projection (VF-021).
// Pure copy kernel: view[i*25+j] = final[i*96+SRC[j]]. No gameplay math runs
// here, so the compact view is bit-exact with the full motion result of the
// same dispatch by construction. Host consumer coverage is pinned in
// window.VoidfrontCompute.CONSUMERS and gated by tools/regress_bridge.mjs.
// Slot order: X Y VX VY ANGLE SPIN FLAME ROUTEUNTIL ROUTEX ROUTEY HASROUTE
// SIDE AIVX AIVY OMEGA E0 E1 E2 E3 ON0 ON1 ON2 ON3 SHIELDSUM ID.
struct Agent { v:array<f32,96> };
struct P { n:u32, pad0:u32, pad1:u32, pad2:u32 };
@group(0) @binding(0) var<uniform> p:P;
@group(0) @binding(1) var<storage,read> src:array<Agent>;
@group(0) @binding(2) var<storage,read_write> dst:array<f32>;
@compute @workgroup_size(64) fn project_view(@builtin(global_invocation_id) gid:vec3<u32>) {
 let i=gid.x;
 if(i>=p.n){return;}
 let s=src[i];
 let o=i*25u;
 dst[o+0u]=s.v[0u];
 dst[o+1u]=s.v[1u];
 dst[o+2u]=s.v[2u];
 dst[o+3u]=s.v[3u];
 dst[o+4u]=s.v[6u];
 dst[o+5u]=s.v[7u];
 dst[o+6u]=s.v[26u];
 dst[o+7u]=s.v[27u];
 dst[o+8u]=s.v[28u];
 dst[o+9u]=s.v[29u];
 dst[o+10u]=s.v[30u];
 dst[o+11u]=s.v[31u];
 dst[o+12u]=s.v[33u];
 dst[o+13u]=s.v[34u];
 dst[o+14u]=s.v[39u];
 dst[o+15u]=s.v[48u];
 dst[o+16u]=s.v[52u];
 dst[o+17u]=s.v[56u];
 dst[o+18u]=s.v[60u];
 dst[o+19u]=s.v[64u];
 dst[o+20u]=s.v[65u];
 dst[o+21u]=s.v[66u];
 dst[o+22u]=s.v[67u];
 dst[o+23u]=s.v[70u];
 dst[o+24u]=s.v[18u];
}
