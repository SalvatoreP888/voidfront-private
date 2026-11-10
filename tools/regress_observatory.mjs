// Player journeys for staging real fleets and returning to the existing tools.
// Run against modular/ or set VF_APP_PATH for the generated standalone build.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {launchBrowser, openAppPage, gotoApp, waitAppReady, resolveBaseUrl, selectComputeBackend, selectRenderBackend} from './harness.mjs';

const url = new URL(process.env.VF_APP_PATH || '', resolveBaseUrl()).href;
const {browser} = await launchBrowser();
const directory = path.resolve(process.env.VF_EVIDENCE_DIR || '_scratch/deslopify/verified', process.env.VF_APP_PATH ? 'standalone' : 'modular');
fs.mkdirSync(directory, {recursive: true});
const startedAt = new Date().toISOString();
fs.rmSync(path.join(directory, 'observatory.json'), {force: true});
const results = [];
const check = (name, value) => {assert.ok(value, name); results.push(name); console.log('PASS ' + name);};
const state = page => page.evaluate(() => {
 const s = vf().__test.state();
 return {tick: s.tick, paused: s.paused, factions: vf().__v3.configuration(),
  ships: s.ships.map(ship => ({team: ship.team, type: ship.type, faction: ship.factionKey})),
  director: s.options.director};
});
try {
 const {page, errors} = await openAppPage(browser);
 await page.setViewport({width: 1440, height: 960});
 await gotoApp(page, url); await waitAppReady(page);
 await selectComputeBackend(page, 'cpu'); await selectRenderBackend(page, 'canvas');
 await page.evaluate(() => vf().__test.pause(true));
 const initial = await state(page);
 await page.click('#observatoryOpen');
 await page.waitForSelector('#observatoryDialog[open]');
 await page.click('[data-scene="relic"]');
 check('Browsing encounters preserves the current fleet, tick, and seed', JSON.stringify(await state(page)) === JSON.stringify(initial));
 await page.keyboard.press('Space');
 check('Native staging dialog isolates the battle keyboard shortcuts', (await state(page)).paused);
 await page.keyboard.press('Escape');
 await page.waitForFunction(() => !document.getElementById('observatoryDialog').open);
 check('Cancelling returns focus and preserves an already-paused battle', await page.evaluate(() => document.activeElement.id === 'observatoryOpen' && vf().__test.state().paused));
 await page.evaluate(() => vf().__studio.pause(false));
 await page.click('#observatoryOpen');
 check('Staging pauses a running battle while choices are being made', (await state(page)).paused);
 await page.click('#observerClose');
 await page.waitForFunction(() => !vf().__studio.paused());
 await page.evaluate(() => vf().__studio.pause(true));
 check('Closing staging restores the prior running state', true);

 await page.click('#observatoryOpen');
 await page.click('#observerCustom');
 await page.waitForSelector('#v2Dialog[open]');
 check('Custom battle handoff opens the original editable workspace', await page.evaluate(() => !document.getElementById('observatoryDialog').open && !document.getElementById('v2PanelSetup').hidden));
 await page.click('#v2Close');
 await page.click('#observatoryOpen');
 await page.$eval('#observerSeed', el => {el.value = '-1';});
 await page.click('#observerLaunch');
 check('An invalid seed cannot replace the battle', await page.evaluate(() => document.getElementById('observatoryDialog').open && !document.getElementById('observerSeed').validity.valid));
 await page.click('#observerClose');

 for (const [id, expected, pair] of [
  ['contact', 48, ['aegis', 'veyra']], ['relic', 31, ['ancients', 'xenohive']], ['militia', 39, ['militia', 'machine']]
 ]) {
  await page.click('#observatoryOpen');
  await page.click(`[data-scene="${id}"]`);
  await page.$eval('#observerSeed', el => {el.value = '919191';});
  await page.screenshot({path: path.join(directory, `staging-${id}.png`)});
  await page.click('#observerLaunch');
  await page.waitForFunction(() => !document.getElementById('observatoryDialog').open);
  await page.evaluate(() => vf().__studio.pause(true));
  const current = await state(page);
  check(id + ': real authored fleets are deployed with the requested seed', current.ships.length === expected && current.factions.seed === 919191 && current.factions.defender === pair[0] && current.factions.attacker === pair[1] && current.ships.every(s => s.faction === pair[s.team]));
  check(id + ': finite open-space encounter has no home waves or carrier production', current.factions.map === 'open-space' && !current.factions.production && !current.factions.reinforceDefender && !current.factions.reinforceAttacker);
  check(id + ': director activates and the viewing panel yields the battlefield', current.director && await page.$eval('aside', el => getComputedStyle(el).display === 'none'));
  check(id + ': cinematic launch activates cinema and the selected battle audio', await page.evaluate(() => vf().classList.contains('cinema') && vf().__audio.status().enabled));
  await page.click('#exitcinema');
  const invariants = await page.evaluate(() => {vf().__test.step(180); return vf().__test.invariants();});
  check(id + ': the actual encounter advances with finite simulation state', invariants.finite);
  await page.click('#observerPanelToggle');
  check(id + ': the watch panel can be reopened', await page.$eval('aside', el => getComputedStyle(el).display !== 'none'));
  const beforeFraming = await state(page);
  await page.click('#observerFramingFleet');
  await page.waitForFunction(() => vf().__living.options.directorFraming === 'context');
  const fleetZoom = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(vf().__test.state().camera.tz)))));
  await page.click('#observerFramingClose');
  const closeZoom = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(vf().__test.state().camera.tz)))));
  check(id + ': close framing zooms the real director without advancing or replacing the battle', closeZoom > fleetZoom && JSON.stringify((await state(page)).ships) === JSON.stringify(beforeFraming.ships) && (await state(page)).tick === beforeFraming.tick);
  await page.click('#observerPanelToggle');
  await page.evaluate(() => {const ship = vf().__test.state().ships.find(s => s.alive && s.team === 0); vf().__living.viewShip(ship, false);});
  await page.waitForFunction(() => getComputedStyle(document.querySelector('aside')).display !== 'none');
  check(id + ': inspecting a vessel brings back the original fleet tools', await page.evaluate(() => document.querySelector('[data-command-tab="fleet"]').getAttribute('aria-selected') === 'true'));
  await page.click('[data-command-tab="watch"]');
 }

 await page.evaluate(async () => {
  await vf().__v3.start(vf().__v3.configuration());
  vf().__studio.pause(true);
 });
 check('Starting a battle outside the archive clears its caption and restores ordinary framing', await page.evaluate(() => document.getElementById('observerNowPlaying').textContent === 'LIVE THEATER' && vf().__living.options.directorFraming === 'context'));
 await page.click('#studioOpen');
 await page.waitForSelector('#studioDialog[open]');
 check('Fleet Studio remains reachable', true);
 await page.click('#studioClose');
 for (const width of [390, 768, 1024, 1280, 1440]) {
  await page.setViewport({width, height: width === 390 ? 844 : 960});
  check(width + ': the main interface has no horizontal page overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
 }
 await page.setViewport({width: 390, height: 844});
 await page.click('#observatoryOpen');
 await page.screenshot({path: path.join(directory, 'mobile-staging-top.png')});
 await page.$eval('#observerLaunch', el => el.scrollIntoView({block: 'center'}));
 await page.screenshot({path: path.join(directory, 'mobile-staging-launch.png')});
 check('Mobile launch and close controls fit inside the viewport', await page.evaluate(() => {
  const dialog = document.getElementById('observatoryDialog'), button = document.getElementById('observerLaunch').getBoundingClientRect();
  return dialog.scrollWidth <= dialog.clientWidth && button.left >= 0 && button.right <= innerWidth && button.top >= 0 && button.bottom <= innerHeight;
 }));
 await page.click('#observerLaunch');
 await page.waitForFunction(() => !document.getElementById('observatoryDialog').open);
 await page.evaluate(() => vf().__studio.pause(true));
 await page.screenshot({path: path.join(directory, 'mobile-watching.png')});
 check('Mobile launch enters the unobstructed viewing layout', await page.$eval('aside', el => getComputedStyle(el).display === 'none'));
 await page.setViewport({width: 1440, height: 960});
 await page.screenshot({path: path.join(directory, 'desktop-watching.png')});
 check('No page or console errors during the full staging/viewing journey', errors.length === 0);
 await page.evaluate(() => vf().__test.dispose());
 check('Disposal removes the new modal and disconnects its lifecycle', await page.evaluate(() => !document.getElementById('observatoryDialog')));
 fs.writeFileSync(path.join(directory, 'observatory.json'), JSON.stringify({url, startedAt, endedAt: new Date().toISOString(), rendering: 'software CPU/Canvas', checks: results, errors, passed: true}, null, 2) + '\n');
 console.log(`Observatory: ${results.length} checks passed; ${directory}`);
} finally {await browser.close();}
