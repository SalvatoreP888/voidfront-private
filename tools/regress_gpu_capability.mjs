// Actual adapter + active compute/render gate. This does not qualify hardware.
import {launchBrowser, openAppPage, gotoApp, waitAppReady, resolveBaseUrl,
  probeAdapter, selectComputeBackend, selectRenderBackend, readBackendStatus,
  logBackendStatus, createReporter} from './harness.mjs';

const reporter = createReporter();
const {browser, swiftShader} = await launchBrowser();
try {
  const {page, errors} = await openAppPage(browser);
  await gotoApp(page, new URL(process.env.VF_APP_PATH || '', resolveBaseUrl()).href);
  await waitAppReady(page);
  await page.evaluate(() => vf().__test.pause(true));
  const adapter = await probeAdapter(page);
  reporter.check('WebGPU adapter present', adapter.apiAvailable && adapter.adapterPresent, adapter.label);
  await selectComputeBackend(page, 'webgpu');
  await selectRenderBackend(page, 'webgpu');
  const before = await readBackendStatus(page);
  logBackendStatus(before, adapter, swiftShader);
  reporter.check('actual WebGPU compute active', before.compute?.active === 'webgpu');
  reporter.check('actual WebGPU renderer active', before.graphics?.active === 'webgpu');
  if (before.compute?.active === 'webgpu' && before.graphics?.active === 'webgpu') {
    await page.evaluate(async () => {await vf().__compute.step(60); vf().__test.render();});
    const after = await readBackendStatus(page);
    reporter.check('WebGPU paths remain active after work', after.compute?.active === 'webgpu' && after.graphics?.active === 'webgpu');
    reporter.check('GPU steps preserve finite state', await page.evaluate(() => vf().__test.invariants().finite));
  }
  reporter.check('zero console/page errors', errors.length === 0, errors.slice(0,3).join(' | '));
} catch (error) {
  reporter.check('required GPU paths available', false, String(error.message || error));
} finally {await browser.close();}
reporter.summary('GPU capability'); reporter.applyExit();
