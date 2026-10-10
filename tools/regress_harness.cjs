const assert = require('node:assert/strict');
(async () => {
  const {assertGpuBackend, createReporter, gpuRequired, isGpuSkip, backendKindLabel} = await import('./harness.mjs');
  const original = process.env.VF_REQUIRE_GPU;
  const output = [];
  const log = console.log;
  try {
    delete process.env.VF_REQUIRE_GPU;
    assert.equal(gpuRequired(), false);
    assert.equal(assertGpuBackend({compute:{active:'cpu'}}, 'compute'), false);
    const optional = createReporter(); console.log = message => output.push(message);
    optional.skip('WebGPU adapter', 'unavailable'); assert.equal(optional.skips, 1); assert.equal(optional.fails, 0);
    process.env.VF_REQUIRE_GPU = '1'; assert.equal(gpuRequired(), true);
    assert.throws(() => assertGpuBackend({compute:{active:'cpu', reason:'no adapter'}}, 'compute'), /actual compute backend is cpu; no adapter/);
    assert.throws(() => assertGpuBackend({graphics:{active:'canvas'}}, 'render'), /actual render backend is canvas/);
    assert.equal(assertGpuBackend({compute:{active:'webgpu'}}, 'compute'), true);
    assert.equal(assertGpuBackend({graphics:{active:'webgpu'}}, 'render'), true);
    assert.equal(isGpuSkip('G3 switch', 'both-webgpu unavailable'), true);
    assert.equal(isGpuSkip('library fixture', 'optional design absent'), false);
    const strict = createReporter(); strict.skip('WebGPU compute', 'adapter missing'); strict.skip('optional fixture', 'unavailable');
    assert.equal(strict.fails, 1); assert.equal(strict.skips, 1);
    assert.ok(output.some(line => line.startsWith('FAIL WebGPU compute')));
    assert.match(backendKindLabel(true), /software.*NOT hardware GPU/);
  } finally {
    console.log = log;
    if (original === undefined) delete process.env.VF_REQUIRE_GPU; else process.env.VF_REQUIRE_GPU = original;
  }
  console.log('PASS GPU-required backend/skip enforcement and software labels without a browser');
})().catch(error => {console.error(error); process.exitCode = 1;});
