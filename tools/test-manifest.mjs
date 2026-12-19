// Existing assertions/fixtures remain in their suites. This manifest only names
// commands, pinned references, settings and where their evidence is written.
export const references = {
  vf048:'8269b4a2f350563a93edcd6f3088c028624fc13d',
  vf051:'e2e23ad7b8f499f54574c383142a8469dd3a4b1a',
  vf052:'7c584fff0f8a1b42e043a1ff24682bbb0bdac753',
  vf053:'708066d6b377f99e7ce08312dbcd62a113902bcb',
  vf054:'1a0953d774e5aab6cc25ffec2519a053bfdd579c',
  vf055:'baadbb6a5ea090e89256c17927b0ee0482d42e18',
  vf056:'78b4e22a60647742bf21bf845a3626e0b2d60202',
  vf057:'0a89311e9e668993c1f09c8869b42c3568de55e2',
  vf063:'169e760e208667c52d5ed3dc73c4dce761238bb3',
  vf061:'486f70c436717fd2b3e0b88ae93a1f6dcc5f4b11',
  vf064:'d1dde3d3cfb0baed398844268aa12c0560b295a0',
  vf066:'8ba562cc54e0118ef04d1b45484334524b64c8b2',
  vf067:'56f3435ae8af4d880cf8948b33dde38794fc5451',
};
export const defaults = {VF_REPEAT:'1', VF_COMPONENTS:'1', VF_EDITION:'v3', VF_RULES_FORMAT:'2', VF_TEST_EXECUTION:'sync'};
export const evidenceRoot = '_scratch/vf059/test-runs';
const steps = [];
function node(id, file = `tools/regress_${id}.mjs`, options = {}) {
  const step = {id, executable:'node', args:[file], browser:false, app:'candidate', env:{}, reports:[], ...options};
  steps.push(step); return id;
}
const pureNames = ['steering_kernel','v2_core','v2_save','specialist_registry','components','thrusters','armaments',
  'discarded_goals','damage_presentation','teamwork','target_buckets','threat_queries','empty_motion',
  'grid_parity','frontline','veyra','combat_refinement','import_limits','hud_metrics','electron_policy','fleet_studio',
  'catastrophe','faction_expansion','exotic_arsenal','catastrophe_save','catastrophe_presentation','compute_grid','workspace_storage','recoil_physics','mount_target','movement_perf',
  'compact_fighter_scale','compact_fighter_tactics','compact_fighter_art','warp_cinematics','contact_effect_routing','spectacle_effects','asset_recipes','pixelship_bridge','fighter_reactors','fighter_fragment_conservation','fighter_combat_safety','fighter_blasters','fleet_hulls','arena_armadas','capital_tactics','escort_pushdown','frontier','frontier_save','sci_fi_fleets','sci_fi_save','synod','dominion','freeworlds','sporehost','conclave','sci_fi_resources','sci_fi_inspector'];
const pureMjs = new Set(['steering_kernel']);
const core = [
  node('living-core','tools/regress_living_core.mjs'),
  node('weapon-feel','tools/regress_weapon_feel.cjs'),
  node('frame-wire','tools/regress_frame_wire.cjs'),
  node('layered-damage','tools/regress_layered_damage.cjs'),
  node('fleet-tactics','tools/regress_fleet_tactics.cjs'),
  node('simulation-core-build','tools/build_simulation_core.cjs',{args:['tools/build_simulation_core.cjs','--check']}),
  node('rapier-vendor','tools/build_rapier.mjs',{args:['tools/build_rapier.mjs','--check']}),
  'standalone-build','rust-kernel-build','rust-kernels','rust-v2-kernels','rust-drive-kernels','rust-doctrine-kernels','rust-frontline-kernels','rust-combat-kernels',
  ...pureNames.map(name => node(`pure-${name}`, `tools/regress_${name}.${pureMjs.has(name) ? 'mjs' : 'cjs'}`)),
  // Shader source of truth: canonical files vs embedded literals, layout/entry
  // contracts, and W8 proving the single-file artifact carries the kernels.
  node('wgsl','tools/regress_wgsl.mjs'),
  node('docs-links','tools/check_docs.mjs'),
  node('docs-truth','tools/regress_docs_truth.mjs'),
  node('security-posture','tools/regress_security_posture.mjs'),
  node('engine-contracts','tools/regress_engine_contracts.cjs'),
  node('engine-units','tools/regress_engine_units.cjs'),
  node('cinematic-engine','tools/regress_cinematic_engine.cjs'),
  node('grave-tide-unit','tools/regress_grave_tide_unit.cjs'),
  node('rust-toolchain','tools/regress_rust_toolchain.mjs'),
  node('build-coverage','tools/regress_build_coverage.mjs'),
  node('test-registry','tools/regress_test_registry.mjs'),
  node('pure-art-pipeline','tools/regress_art_pipeline.cjs'),
  node('pure-native-balance','tools/regress_native_balance.cjs'),
  node('pure-performance-reference','tools/regress_performance_reference.mjs'),
  node('server'), node('harness','tools/regress_harness.cjs'), node('runner','tools/regress_test_runner.mjs'),
];
steps.push({id:'standalone-build', executable:'python', args:['tools/build_monolith.py','--check'], browser:false, env:{}, reports:[]});
steps.push({id:'build-manifest-tests', executable:'python', args:['tools/test_build_monolith.py'], browser:false, env:{}, reports:[]});
steps.push({id:'launcher', executable:'python', args:['tools/regress_launcher.py'], browser:false, env:{}, reports:[]});
// Rust kernel toolchain gate: rebuilds the wasm artifact from rust/, proves the
// bytes embedded in 09-performance-core.js are current, and refuses a module
// whose exports folded away or whose reservation overlaps the host arenas.
steps.push({id:'rust-kernel-build', executable:'node', args:['tools/build_rust_wasm.mjs','--check'], browser:false, env:{}, reports:[]});
// Bit-exact parity gate for the same artifact: every accumulated steering value
// against the ordered JS oracle, and contacts/motion compared word for word
// against the frozen vf056 reference module, including its resumable stages.
node('rust-kernels','tools/regress_rust_kernels.mjs',{env:{VF_REQUIRE_KERNEL_REFERENCE:'1'}});
// Bit-exact parity for the second kernel module: the V2 API is driven twice,
// once through the embedded Rust WebAssembly and once with `setEngine('js')`,
// and every value (components order, lead time, fighter turn state, base64 and
// typed bytes, thrown messages) must be identical; the fallback counter must
// stay at zero so no comparison can pass by the kernel quietly not running.
node('rust-v2-kernels','tools/regress_rust_v2_kernels.mjs');
// Bit-exact parity for the third kernel module: health, doctrine outputs,
// mass geometry and the drive build/solve run twice, through the embedded
// Rust WebAssembly and through `setEngine('js')`, on hand-built hostile
// models, every faction/class preset and a pinned-engine interleaving; axis
// objects, throttles, results and thrown messages must agree under Object.is
// and the fallback counter must stay at zero.
node('rust-drive-kernels','tools/regress_rust_drive_kernels.mjs');
// Bit-exact parity for the fourth kernel module: one doctrine artifact
// embedded in both 12-battle-pacing.js and 39-capital-tactics.js, each driven
// twice — through the embedded Rust WebAssembly and through `setEngine('js')`
// — over branch-named cases and hostile-number fuzz; omega, damping, spacing,
// the tighten changed/object-identity semantics, the facing null sentinel and
// thrown messages must agree under Object.is, and both fallback counters
// must stay at zero.
node('rust-doctrine-kernels','tools/regress_rust_doctrine_kernels.mjs');
// Bit-exact parity for the fifth kernel module: one frontline artifact
// embedded in both 15-frontline.js and 17-fleet-teamwork.js, each driven
// twice — through the embedded Rust WebAssembly and through `setEngine('js')`
// — over branch-named cases, every doctrine/faction key and hostile-number
// fuzz; the navigation triples, the select winner by object identity, the
// teamwork plan and decision objects by key-ordered tagged serialization,
// the combatPosition null sentinel and thrown messages must agree, and both
// fallback counters must stay at zero.
node('rust-frontline-kernels','tools/regress_rust_frontline_kernels.mjs');
// Bit-exact parity for the sixth kernel module: the threat forecast, the
// threat-field evaluation pass, the evasion turn and the bridge-redundancy
// search of 13-combat-refinement.js, driven twice — through the embedded Rust
// WebAssembly and through `setEngine('js')` — over branch-named cases,
// sparse and dense field representations (including query-cache hits, misses
// and rebuild invalidation) and hostile-number fuzz; every hit triple, the
// winning projectile by object identity, every ThreatField counter, every
// pilot mutation, the blueprint identity/normalized parts and thrown messages
// must agree, and the fallback counter must stay at zero.
node('rust-combat-kernels','tools/regress_rust_combat_kernels.mjs');
// Bit-exact parity for the seventh kernel module: the swept rock scan of
// updateRounds, the elliptical shield test rayShield, the voxel hull trace
// traceHullWide and the integration glue of integrateThrusters and the
// legacy inertial tail of 03-main.js. Unlike the earlier gates this one
// drives the shipped page (03-main.js is a browser module), over a seeded
// swarm fixture plus hand-built hostile cases; every winner, hit object,
// thrust/inertial number vector and thrown message must agree, and the
// fallback counter must stay at zero.
// rust-tick-kernels drives the shipped page, so it lives in the browser engine profile.

const browser = (id, file = `tools/regress_${id}.mjs`, options = {}) => node(id, file, {browser:true, ...options});
const smoke = [...core,
  browser('simulation-worker','tools/regress_simulation_worker.mjs'),
  browser('worker-execution','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('fleet-warfare','tools/regress_fleet_warfare.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('fleet-failures','tools/regress_fleet_failures.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('fleet-cinematics','tools/regress_fleet_cinematics.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('naval-clock','tools/regress_naval_clock.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('fleet-frontend','tools/regress_fleet_frontend.mjs',{env:{VF_RULES_FORMAT:'3',VF_TEST_EXECUTION:'worker'}}),
  browser('battle-workspace','tools/regress_battle_workspace.mjs',{env:{VF_RULES_FORMAT:'3',VF_TEST_EXECUTION:'worker'}}),
  browser('fleet-portable','tools/regress_fleet_portable.mjs',{env:{VF_RULES_FORMAT:'3',VF_TEST_EXECUTION:'worker'}}),
  browser('clean-combat','tools/regress_clean_combat.mjs'),
  browser('clean-archives','tools/regress_clean_archives.mjs'),
  browser('living_update','tools/regress_living_update.mjs'),
  browser('observatory','tools/regress_observatory.mjs'),
  browser('cinematic_update','tools/regress_cinematic_update.mjs'),
  ...['input_ui','blueprint_storage','import_ui','stock_model_cache','alpha','v2','shipyard','save','fleet_studio','dramatic_destruction','new_factions','expansion_hardening','fighter_cinematics','render_parity','frontier'].map(name => browser(name, `tools/regress_${name}.mjs`,
    {env:name === 'frontier' ? {VF_FRONTIER_REFERENCE_URL:'$vf063'} : name === 'fighter_cinematics' ? {VF_FIGHTER_REFERENCE_URL:'$vf061'} : {},
     reports:name === 'input_ui' ? ['VF_INPUT_UI_REPORT'] : name === 'shipyard' ? ['VF_SHIPYARD_REPORT'] : name === 'fighter_cinematics' ? ['VF_FIGHTER_REPORT'] : []})),
  browser('sci-fi-fleets','tools/regress_sci_fi_fleets.mjs',{env:{VF_SCI_FI_REFERENCE_URL:'$vf064'}}),
  browser('sci-fi-counterplay','tools/regress_sci_fi_counterplay.mjs'),
  browser('fighter-blasters','tools/regress_fighter_blasters.mjs'),
  browser('fleet-hulls','tools/regress_fleet_hulls.mjs'),
  browser('arena-backends','tools/regress_arena_backends.mjs'),
  browser('fighter-count-save','tools/regress_fighter_count_save.mjs'),
  browser('arena-armadas','tools/regress_arena_armadas.mjs',{env:{VF_ARMADA_REFERENCE_URL:'$vf067'}}),
  browser('open-space','tools/regress_open_space.mjs',{env:{VF_REFERENCE_URL:'$vf066'}}),
  browser('capital-advance','tools/regress_capital_advance.mjs',{env:{VF_REFERENCE_URL:'$vf066'},reports:['VF_CAPITAL_REPORT']}),
  browser('spent-hulks','tools/regress_spent_hulks.mjs',{env:{VF_REFERENCE_URL:'$vf066'},reports:['VF_SPENT_HULKS_REPORT']}),
  browser('fighter-combat-safety','tools/regress_fighter_combat_safety.mjs',{env:{VF_FIGHTER_SAFETY_REFERENCE_URL:'$vf064',VF_FIGHTER_SAFETY_LEGACY_REFERENCE_URL:'$vf048'}}),
  browser('gpu-impacts','tools/regress_gpu_impacts.mjs'),
  browser('resident-recovery','tools/regress_resident_recovery.mjs'),
  browser('atlas','tools/regress_atlas.mjs'),
  browser('imperium','tools/regress_imperium.mjs'),
  browser('obstacles','tools/regress_obstacles.mjs',{env:{VF_RULES_FORMAT:'1'}}),
];
const archiveCases = [
  ['v3','VF_REFERENCE_URL','vf048'],
  ['battle_pacing','VF_PACING_ARCHIVE_URL','vf051','VF_PACING_REPORT'],
  ['warship_combat','VF_COMBAT_REFERENCE_URL','vf052','VF_COMBAT_REPORT'],
  ['veyra','VF_VEYRA_REFERENCE_URL','vf053','VF_VEYRA_REPORT'],
  ['frontline','VF_FRONTLINE_REFERENCE_URL','vf054','VF_FRONTLINE_REPORT'],
  ['fronts','VF_FRONTS_REFERENCE_URL','vf055','VF_FRONTS_REPORT'],
  ['teamwork','VF_TEAMWORK_REFERENCE_URL','vf056','VF_TEAMWORK_REPORT'],
];
const archive = archiveCases.map(([name, variable, reference, report]) => browser(`archive-${name}`, `tools/regress_${name}.mjs`,
  {env:{[variable]:`$${reference}`}, reports:report ? [report] : []}));
const standalone = ['living_update','observatory','cinematic_update','frontier','fleet_studio','dramatic_destruction','new_factions','expansion_hardening','fighter_cinematics','render_parity','input_ui','blueprint_storage','import_ui','stock_model_cache','v2','shipyard','armaments','specialist_registry','damage_presentation',
  'contact_kernel','contact_motion', ...archiveCases.map(row => row[0])].map(name => {
  const archiveCase = archiveCases.find(row => row[0] === name);
  const env = archiveCase ? {[archiveCase[1]]:`$${archiveCase[2]}`} : name === 'frontier' ? {VF_FRONTIER_REFERENCE_URL:'$vf063'} : name === 'fighter_cinematics' ? {VF_FIGHTER_REFERENCE_URL:'$vf061'} : {};
  return browser(`standalone-${name}`, `tools/regress_${name}.mjs`, {app:'standalone', env:{...env, VF_APP_PATH:'Voidfront_Ancients_Ascendant.html'},
    reports:archiveCase?.[3] ? [archiveCase[3]] : name === 'shipyard' ? ['VF_SHIPYARD_REPORT'] : name === 'damage_presentation' ? ['VF_DAMAGE_REPORT'] : name === 'armaments' ? ['VF_ARMAMENT_REPORT'] : name === 'input_ui' ? ['VF_INPUT_UI_REPORT'] : name === 'fighter_cinematics' ? ['VF_FIGHTER_REPORT'] : []});
});
// Projectile regression net: the three suites that pin fixed-tick ordnance
// behaviour, plus one golden expect per rule-set variant. Each golden is compared
// against the build it was captured from, so no step claims a fingerprint it has
// not measured. The variants exist because the shipped rule set structurally
// disables interceptor seekers and armor ricochets; without them the default
// fingerprint pinned both subsystems at zero.
// broadphase-order is the intermediate pin: it fingerprints the ORDER hull
// candidates come back in, which is what updateRounds' strict `t < best` comparison
// turns into a hit. The goldens above catch a changed outcome; this catches a
// spatial-index change that has not changed an outcome yet.
const projectile = [
  browser('rounds', 'tools/regress_rounds.mjs'),
  browser('pool', 'tools/regress_pool.mjs'),
  browser('impact', 'tools/regress_impact.mjs'),
  browser('broadphase-order', 'tools/regress_broadphase_order.mjs'),
  node('golden-rounds-default', 'tools/golden_rounds.mjs',
    {browser:true, args:['tools/golden_rounds.mjs','--expect','tools/golden/rounds_cpu.json']}),
  node('golden-rounds-seekers', 'tools/golden_rounds.mjs',
    {browser:true, args:['tools/golden_rounds.mjs','--variant','seekers','--expect','tools/golden/rounds_seekers.json']}),
  node('golden-rounds-ricochet', 'tools/golden_rounds.mjs',
    {browser:true, args:['tools/golden_rounds.mjs','--variant','ricochet','--expect','tools/golden/rounds_ricochet.json']}),
];
const compatibility = [...archive,
  browser('standalone-fleet-failures','tools/regress_fleet_failures.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_RULES_FORMAT:'3'}}),
  browser('standalone-fleet-cinematics','tools/regress_fleet_cinematics.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_RULES_FORMAT:'3'}}),
  browser('standalone-naval-clock','tools/regress_naval_clock.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_RULES_FORMAT:'3'}}),
  browser('standalone-fleet-frontend','tools/regress_fleet_frontend.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_RULES_FORMAT:'3',VF_TEST_EXECUTION:'worker'}}),
  browser('standalone-battle-workspace','tools/regress_battle_workspace.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_RULES_FORMAT:'3',VF_TEST_EXECUTION:'worker'}}),
  browser('standalone-clean-combat','tools/regress_clean_combat.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html'}}),
  browser('standalone-clean-archives','tools/regress_clean_archives.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html'}}), browser('armaments', 'tools/regress_armaments.mjs', {reports:['VF_ARMAMENT_REPORT']}), ...standalone,
  browser('standalone-sci-fi-fleets','tools/regress_sci_fi_fleets.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_SCI_FI_REFERENCE_URL:'$vf064'}}),
  browser('standalone-sci-fi-counterplay','tools/regress_sci_fi_counterplay.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html'}}),
  browser('standalone-fighter-blasters','tools/regress_fighter_blasters.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html'}}),
  browser('standalone-fleet-hulls','tools/regress_fleet_hulls.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html'}}),
  browser('standalone-arena-armadas','tools/regress_arena_armadas.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_ARMADA_REFERENCE_URL:'$vf067'}}),
  browser('standalone-fighter-count-save','tools/regress_fighter_count_save.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html'}}),
  browser('standalone-open-space','tools/regress_open_space.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_REFERENCE_URL:'$vf066'}}),
  browser('standalone-capital-advance','tools/regress_capital_advance.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_REFERENCE_URL:'$vf066'},reports:['VF_CAPITAL_REPORT']}),
  browser('standalone-spent-hulks','tools/regress_spent_hulks.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_REFERENCE_URL:'$vf066'},reports:['VF_SPENT_HULKS_REPORT']}),
  browser('standalone-fighter-combat-safety','tools/regress_fighter_combat_safety.mjs',{app:'standalone',env:{VF_APP_PATH:'Voidfront_Ancients_Ascendant.html',VF_FIGHTER_SAFETY_REFERENCE_URL:'$vf064',VF_FIGHTER_SAFETY_LEGACY_REFERENCE_URL:'$vf048'}}),
  // Audits the frozen vf048 build against a golden captured FROM that build, so the
  // claim stays true: this step is about the reference, not the candidate.
  node('historical-golden','tools/golden_rounds.mjs', {browser:true, app:'vf048',
    args:['tools/golden_rounds.mjs','--expect','tools/golden/rounds_cpu_vf048.json'], historicalAudit:true}),
  ...projectile,
];
const reports = {reinforcement_ui:'VF_REINFORCEMENT_UI_REPORT', damage_presentation:'VF_DAMAGE_REPORT',
  thrusters:'VF_THRUSTER_REPORT', thruster_bridge:'VF_THRUSTER_BRIDGE_REPORT'};
const releaseOther = ['contact_packets','reinforcement_ui','damage_presentation','neighbor_boundaries','thrusters','thruster_bridge',
  'contact_kernel','contact_motion','factions','v2_impacts','battle_kernels',
  'pilots','faction_tactics','steering_cache','militia','formations','formation_probe','sandbox','specialist_save',
  'specialist_registry','spatial','roster','telemetry'].map(name => browser(name, `tools/regress_${name}.mjs`,
    {env:name === 'factions' ? {VF_V2_CONTENT:'1'} : {}, reports:reports[name] ? [reports[name]] : []}));
const comparisonDefaults = {VF_BATTLE_SIZES:'1000,2000', VF_AUTONOMOUS:'1'};
const sameJs = {VF_BASELINE_URL:'$candidate?v3-reference=js', VF_BASELINE_COMMIT:'same content, ordered JS arithmetic', VF_BASELINE_WASM_OFF:'1'};
const releaseComparisons = [
  browser('sci-fi-balance','tools/regress_faction_balance.mjs',{env:{VF_BALANCE_FACTIONS:'synod,dominion,freeworlds,sporehost,conclave',VF_BALANCE_CASES:'cruiser,autonomous-close,carrier,fighter-spread',VF_BALANCE_SEEDS:'65021,65039',VF_BALANCE_SECONDS:'30',VF_EVIDENCE_DIR:'_scratch/vf065/balance',VF_EVIDENCE_NAME:'sci-fi-balance.json'}}),
  browser('sci-fi-performance','tools/regress_sci_fi_performance.mjs',{env:{VF_SCI_FI_REFERENCE_URL:'$vf064',VF_BATTLE_SIZES:'1000,2000'}}),
  browser('frontier-performance','tools/perf_frontier.mjs'),
  browser('armament-scale','tools/regress_armament_scale.mjs', {env:{VF_ARMAMENT_REFERENCE_URL:'$vf057', VF_BATTLE_SIZES:'1000,2000'}, reports:['VF_ARMAMENT_SCALE_REPORT']}),
  browser('scale-native-js','tools/regress_v2_battle_scale.mjs', {env:{...comparisonDefaults, ...sameJs}}),
  browser('scale-vf056','tools/regress_v2_battle_scale.mjs', {env:{...comparisonDefaults,
    VF_BASELINE_URL:'$vf056', VF_BASELINE_COMMIT:references.vf056, VF_COMPACT_OFF:'1', VF_EXPANSION_OFF:'1', VF_ARMAMENTS_OFF:'1', VF_TEAMWORK_OFF:'1', VF_DAMAGE_OFF:'1', VF_EFFECTS_OFF:'1'}}),
  browser('scale-vf055','tools/regress_v2_battle_scale.mjs', {env:{...comparisonDefaults,
    VF_BASELINE_URL:'$vf055', VF_BASELINE_COMMIT:references.vf055, VF_COMPACT_OFF:'1', VF_EXPANSION_OFF:'1', VF_ARMAMENTS_OFF:'1', VF_DOCTRINE_OFF:'1', VF_TEAMWORK_OFF:'1', VF_DAMAGE_OFF:'1', VF_EFFECTS_OFF:'1'}}),
  browser('sustained','tools/regress_v2_sustained.mjs', {env:{VF_SUSTAINED_TICKS:'3600', VF_SUSTAINED_KINDS:'mixed,militia,capital,machine,veyra'}}),
  browser('host-bridge','tools/regress_steering_bridge.mjs', {env:sameJs}),
  browser('battle-soak','tools/regress_battle_soak.mjs', {env:{VF_SOAK_SECONDS:'900', VF_SOAK_SHIPS:'2000'}, reports:['VF_SOAK_OUTPUT']}),
  browser('sci-fi-soak','tools/regress_battle_soak.mjs',{env:{VF_SOAK_DEFENDER:'conclave',VF_SOAK_ATTACKER:'sporehost',VF_SOAK_SECONDS:'900',VF_SOAK_SHIPS:'2000'},reports:['VF_SOAK_OUTPUT']}),
];
// VF-057 stock geometry and old arsenal state are checked by the paired scale
// fixture; the ordinary armaments UI suite does not consume a reference URL.
compatibility.push(releaseComparisons.find(id=>id==='armament-scale'));
export const gpuCapability = {id:'gpu-capability', executable:'node', args:['tools/regress_gpu_capability.mjs'], browser:true, app:'candidate', env:{}, reports:[]};
const engine = [
  node('engine-types','tools/node_modules/typescript/bin/tsc',{args:['tools/node_modules/typescript/bin/tsc','-p','engine/tsconfig.json']}),
  node('engine-build','tools/build_engine.mjs',{args:['tools/build_engine.mjs','--check']}),
  browser('rust-tick-kernels','tools/regress_rust_tick_kernels.mjs'),
  node('engine-boundary','tools/regress_engine_boundary.cjs'),
  node('engine-rpc','tools/regress_engine_rpc.cjs'),
  node('worker-failure-ownership','tools/regress_worker_failure_ownership.cjs'),
  node('inspection-ownership','tools/regress_inspection_ownership.cjs'),
  node('kernel-facade','tools/regress_kernel_facade.cjs'),
  node('routed-source','tools/regress_routed_source.mjs'),
  node('prepared-propulsion','tools/regress_prepared_propulsion.cjs'),
  node('prepared-integration','tools/regress_prepared_integration.cjs'),
  node('numeric-sources','tools/regress_core_ports_source.mjs'),
  node('engine-entries','tools/regress_engine_entries.cjs'),
  node('grid-storage','tools/regress_grid_storage.cjs'),
  node('ordered-grid-source','tools/regress_ordered_grid_source.cjs'),
  node('ordered-grid','tools/regress_ordered_grid.cjs'),
  node('native-host','tools/regress_native_host.cjs'),
  node('headless-engine','tools/regress_headless_engine.mjs'),
  node('frame-packet','tools/regress_frame_packet.cjs'),
  node('numeric-transport','tools/regress_numeric_transport.cjs'),
  node('retained-transport','tools/regress_retained_transport.cjs'),
  node('lane-transport','tools/regress_lane_transport.cjs'),
  node('view-programs','tools/regress_view_programs.cjs'),
  node('asset-references','tools/regress_asset_references.cjs'),
  node('asset-registry','tools/regress_asset_registry.cjs'),
  node('trajectory-transport','tools/regress_trajectory_transport.cjs'),
  node('projectile-visuals','tools/regress_projectile_visuals.cjs'),
  node('publication-scratch','tools/regress_publication_scratch.cjs'),
  node('mount-schemas','tools/regress_mount_schemas.cjs'),
  node('publication-cache','tools/regress_publication_cache.cjs'),
  node('publication-buffers','tools/regress_publication_buffers.cjs'),
  node('snapshot-replacement','tools/regress_snapshot_replacement.cjs'),
  node('legacy-health','tools/regress_legacy_health.cjs'),
  node('legacy-storage','tools/regress_legacy_storage.cjs'),
  node('presentation-contract','tools/regress_presentation_contract.cjs'),
  node('presentation-fields','tools/regress_presentation_fields.cjs'),
  node('material-transport','tools/regress_material_transport.cjs'),
  node('renderer-storage','tools/regress_renderer_storage.cjs'),
  node('fleet-save-timing','tools/regress_fleet_save_timing.cjs'),
  browser('inspection-browser','tools/regress_inspection_browser.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('inspection-standalone','tools/regress_inspection_browser.mjs',{app:'standalone',env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'Voidfront_Ancients_Ascendant.html'}}),
  browser('engine-worker-packet','tools/regress_simulation_worker.mjs',{env:{VF_FLEET_TRANSPORT:'packet-v2'}}),
  browser('engine-view-packet','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=packet-v2'}}),
  browser('engine-worker-projection','tools/regress_simulation_worker.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'projection-v1'}}),
  browser('engine-view-projection','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=projection-v1'}}),
  browser('engine-worker-numeric','tools/regress_simulation_worker.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'numeric-v1'}}),
  browser('engine-view-numeric','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=numeric-v1'}}),
  browser('engine-worker-retained','tools/regress_simulation_worker.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'retained-v1'}}),
  browser('engine-view-retained','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=retained-v1'}}),
  browser('engine-worker-lanes','tools/regress_simulation_worker.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'lanes-v1'}}),
  browser('engine-view-lanes','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=lanes-v1'}}),
  browser('engine-worker-packed','tools/regress_simulation_worker.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'packed-v1'}}),
  browser('engine-view-packed','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=packed-v1'}}),
  browser('engine-publication-graphs','tools/regress_lane_views.mjs',{env:{VF_RULES_FORMAT:'3',VF_VIEW_TRANSPORTS:'legacy,legacy',VF_VIEW_PUBLICATIONS:'fresh,default'}}),
  browser('engine-publication-pixels','tools/regress_trajectory_pixels.mjs',{env:{VF_RULES_FORMAT:'3',VF_PIXEL_TRANSPORTS:'legacy,legacy',VF_PIXEL_PUBLICATIONS:'fresh,default'}}),
  browser('engine-trajectory-pixels','tools/regress_trajectory_pixels.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('engine-packed-graphs','tools/regress_lane_views.mjs',{env:{VF_RULES_FORMAT:'3',VF_VIEW_TRANSPORTS:'lanes-v1,packed-v1'}}),
  browser('engine-packed-portable','tools/regress_fleet_portable.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'packed-v1',VF_TEST_EXECUTION:'worker'}}),
  browser('engine-lane-graphs','tools/regress_lane_views.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('engine-schema-graphs','tools/regress_lane_views.mjs',{env:{VF_RULES_FORMAT:'3',VF_VIEW_TRANSPORTS:'packed-v1,packed-v1',VF_VIEW_PROGRAMS:'generic,schema-v1'}}),
  browser('engine-schema-pixels','tools/regress_trajectory_pixels.mjs',{env:{VF_RULES_FORMAT:'3',VF_PIXEL_TRANSPORTS:'packed-v1,packed-v1',VF_PIXEL_VIEWS:'generic,schema-v1'}}),
  browser('engine-schema-view','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=packed-v1&view=schema-v1'}}),
  browser('engine-schema-standalone','tools/regress_worker_execution.mjs',{app:'standalone',env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'Voidfront_Ancients_Ascendant.html?transport=packed-v1&view=schema-v1'}}),
  browser('engine-schema-portable','tools/regress_fleet_portable.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'packed-v1',VF_VIEW_PROGRAMS:'schema-v1',VF_TEST_EXECUTION:'worker'}}),
  browser('engine-worker-assets','tools/regress_simulation_worker.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'assets-v1'}}),
  browser('engine-view-assets','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=assets-v1'}}),
  browser('engine-assets-standalone','tools/regress_worker_execution.mjs',{app:'standalone',env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'Voidfront_Ancients_Ascendant.html?transport=assets-v1'}}),
  browser('engine-assets-graphs','tools/regress_lane_views.mjs',{env:{VF_RULES_FORMAT:'3',VF_VIEW_TRANSPORTS:'packed-v1,assets-v1'}}),
  browser('engine-assets-pixels','tools/regress_trajectory_pixels.mjs',{env:{VF_RULES_FORMAT:'3',VF_PIXEL_TRANSPORTS:'packed-v1,assets-v1'}}),
  browser('engine-assets-portable','tools/regress_fleet_portable.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'assets-v1',VF_TEST_EXECUTION:'worker'}}),
  browser('engine-schema-csp','tools/regress_view_csp.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('engine-oracle','tools/regress_engine_oracle.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('engine-lifecycle','tools/regress_engine_lifecycle.mjs',{env:{VF_RULES_FORMAT:'3',VF_TEST_EXECUTION:'worker'}}),
  browser('physics-invariants','tools/regress_physics_invariants.mjs',{env:{VF_RULES_FORMAT:'1'}}),
  browser('bridge','tools/regress_bridge.mjs',{env:{VF_RULES_FORMAT:'1',VF_TEST_EXECUTION:'sync'}}),
  browser('probe','tools/regress_probe.mjs',{env:{VF_RULES_FORMAT:'1'}}),
  browser('recovery','tools/regress_recovery.mjs',{env:{VF_RULES_FORMAT:'1'}}),
  browser('worker','tools/regress_worker.mjs',{env:{VF_RULES_FORMAT:'1'}}),
  'simulation-worker','worker-execution','battle-workspace','fleet-portable',
];
const performanceTools=[node('trace-storage','tools/regress_trace_storage.mjs'),node('frame-targets','tools/regress_frame_targets.mjs'),browser('runtime-identity','tools/regress_runtime_identity.mjs')];
const projectileVisuals=[
  node('fleet-channels','tools/regress_fleet_channels.cjs'),
  ...engine.filter(id=>['engine-types','engine-build','inspection-ownership','snapshot-replacement','presentation-contract','presentation-fields','projectile-visuals'].includes(id)),
  browser('visual-worker','tools/regress_simulation_worker.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'projectile-visual-v1'}}),
  browser('visual-view','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=projectile-visual-v1'}}),
  browser('visual-trusted-view','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?transport=projectile-visual-v1&projectileView=trusted-v1'}}),
  browser('visual-standalone','tools/regress_worker_execution.mjs',{app:'standalone',env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'Voidfront_Ancients_Ascendant.html?transport=projectile-visual-v1&projectileView=trusted-v1'}}),
  browser('visual-portable','tools/regress_fleet_portable.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'projectile-visual-v1',VF_PROJECTILE_VIEW_MODE:'trusted-v1',VF_TEST_EXECUTION:'worker'}})
];
const preparedPropulsion=[
  ...engine.filter(id=>['engine-types','engine-build','routed-source','prepared-propulsion','prepared-integration'].includes(id)),
  browser('prepared-worker','tools/regress_simulation_worker.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'projectile-visual-v1',VF_APP_PATH:'?propulsion=prepared-v1&projectileView=trusted-v1'}}),
  browser('prepared-view','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'?propulsion=prepared-v1&transport=projectile-visual-v1&projectileView=trusted-v1'}}),
  browser('prepared-standalone','tools/regress_worker_execution.mjs',{app:'standalone',env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'Voidfront_Ancients_Ascendant.html?propulsion=prepared-v1&transport=projectile-visual-v1&projectileView=trusted-v1'}}),
  browser('prepared-portable','tools/regress_fleet_portable.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'projectile-visual-v1',VF_PROJECTILE_VIEW_MODE:'trusted-v1',VF_PROPULSION_MODE:'prepared-v1',VF_TEST_EXECUTION:'worker'}})
];
const spatialCore=[
  'runner',
  ...engine.filter(id=>['engine-types','engine-build','engine-boundary','ordered-grid-source','ordered-grid','prepared-integration'].includes(id)),
  browser('spatial-worker','tools/regress_simulation_worker.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('spatial-view','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('spatial-standalone','tools/regress_worker_execution.mjs',{app:'standalone',env:{VF_RULES_FORMAT:'3',VF_APP_PATH:'Voidfront_Ancients_Ascendant.html'}}),
  browser('spatial-portable','tools/regress_fleet_portable.mjs',{env:{VF_RULES_FORMAT:'3',VF_FLEET_TRANSPORT:'projectile-visual-v1',VF_TEST_EXECUTION:'worker'}}),
  browser('spatial-oracle','tools/regress_engine_oracle.mjs',{env:{VF_ORACLE_FORMAT:'3'}}),
  browser('spatial-legacy1','tools/regress_engine_oracle.mjs',{env:{VF_ORACLE_FORMAT:'1',VF_ORACLE_FACTIONS:'aegis,machine'}}),
  browser('spatial-legacy2','tools/regress_engine_oracle.mjs',{env:{VF_ORACLE_FORMAT:'2',VF_ORACLE_FACTIONS:'aegis,machine'}})
];
const nativeHost=[
  ...engine.filter(id=>['engine-types','engine-build','kernel-facade','native-host','headless-engine'].includes(id)),
  node('headless-cli','tools/headless_battle.mjs',{args:['tools/headless_battle.mjs','--ships','64','--ticks','30']}),
  browser('no-canvas-worker','tools/regress_browser_surface.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('native-host-view','tools/regress_worker_execution.mjs',{env:{VF_RULES_FORMAT:'3'}}),
  browser('native-host-portable','tools/regress_fleet_portable.mjs',{env:{VF_RULES_FORMAT:'3',VF_TEST_EXECUTION:'worker',VF_FLEET_TRANSPORT:'projectile-visual-v1'}})
];
const ci = [...new Set([...core, ...engine, ...projectileVisuals, ...preparedPropulsion, ...spatialCore, ...nativeHost, ...performanceTools, ...compatibility, ...smoke])];
// Suites intentionally kept out of automated profiles (manual/measurement-only,
// baseline-dependent or stale fixtures). Each must have an explicit reason so
// no regress_* file can drift outside the registry unnoticed.
export const manualSuites = {
  'tools/regress_battle_perf.mjs': 'Paired performance measurement; requires a served baseline reference and manual timing review.',
  'tools/regress_busy_battle.mjs': 'Sustained-timing investigation; fails its wreckage threshold and needs owner triage.',
  'tools/regress_expansion_perf.mjs': 'Performance/complete-state measurement suite (software timings only).',
  'tools/regress_gpu_capability.mjs': 'Hardware GPU prerequisite gate used only when VF_REQUIRE_GPU=1.',
  'tools/regress_grand_armada.mjs': 'Paired Grand Armada comparison; requires a predecessor checkout.',
  'tools/regress_sustained_battle.mjs': 'Long sustained measurement suite; known pre-existing parity failure needs owner triage.',
  'tools/regress_v2_perf.mjs': 'Paired performance measurement suite (software CPU timings only).',
  'tools/regress_battle_scale.mjs': 'Passes with legacy rules against a served baseline commit 0b67435; kept manual.',
  'tools/regress_steering.mjs': 'Passes against a served baseline commit 0b67435; kept manual.',
  'tools/regress_context.mjs': 'Stale VF-010 GpuContext contract fixture (onLost API removed); owner triage required.',
  'tools/regress_grave_tide.mjs': 'Failing save-replay parity check in the VF-041 area; owner triage required.',
  'tools/regress_instancing.mjs': 'Stale VF-013/014/015 instancing eligibility fixture; owner triage required.',
  'tools/regress_physics_parity.mjs': 'Stale source-anchor fixture (flame meter constants changed); owner triage required.',
  'tools/regress_v2_selection.mjs': 'Stale V3 selection/assembly fixture; owner triage required.',
};
export const tests = Object.fromEntries(steps.map(step => [step.id, step]));
export const profiles = {core, smoke, projectile, compatibility, engine, projectileVisuals, preparedPropulsion, spatialCore, nativeHost, performanceTools, ci, release:[...new Set([...ci, ...releaseOther, ...releaseComparisons])]};

export function profileSteps(profile, {requireGpu = false} = {}) {
  if (!Object.hasOwn(profiles, profile)) throw new Error(`Unknown profile "${profile}"; choose ${Object.keys(profiles).join(', ')}`);
  const selected = profiles[profile].map(id => tests[id]);
  if (requireGpu) {
    if (!selected.some(step => step.browser)) throw new Error('VF_REQUIRE_GPU=1 needs a browser profile: smoke, compatibility or release');
    selected.unshift(gpuCapability);
  }
  return selected;
}

export function requiredReferences(selected) {
  const used = new Set();
  for (const step of selected) {
    if (Object.hasOwn(references, step.app)) used.add(step.app);
    for (const value of Object.values(step.env)) {
      const match = /^\$(vf\d+)/.exec(value);
      if (match) used.add(match[1]);
    }
  }
  return [...used];
}
