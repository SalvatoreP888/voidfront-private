/* Original V2 hull construction grammar. Physical geometry; no external art.
 * Logical asset identity is faction/class/version, independent of allegiance.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VF2Assets = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = 1, classes = ['fighter', 'bomber', 'frigate', 'destroyer', 'cruiser', 'battleship', 'carrier', 'flagship', 'bastion', 'spear'];
  const designs = {
    aegis: { name: 'Terran Aegis', theme: 'Armored naval spine', weapon: 'Kinetic batteries / proximity flak', width: .31, decks: 5, engines: [[-.69, -.24], [-.69, .24]], mounts: [[.55, 0], [.10, -.18], [-.35, .18]] },
    martian: { name: 'Martian Compact', theme: 'Industrial rail wedges', weapon: 'Redline rail penetrators', width: .32, decks: 5, engines: [[-.72, -.20], [-.72, .20]], mounts: [[.57, 0], [.24, -.15], [.24, .15]] },
    helios: { name: 'Helios Combine', theme: 'Solar armor and radiator banks', weapon: 'Thermite / Sunforge batteries', width: .40, decks: 6, engines: [[-.68, -.28], [-.68, .28]], mounts: [[.51, 0], [-.12, -.27], [-.12, .27]] },
    nomad: { name: 'Nomad Flotilla', theme: 'Linked modules and outriggers', weapon: 'Needlefan scatter batteries', width: .25, decks: 4, engines: [[-.69, -.36], [-.69, .36]], mounts: [[.53, 0], [.02, -.33], [.02, .33]] },
    imperium: { name: 'Gilded Covenant', theme: 'Cathedral prows and broadside decks', weapon: 'Nova cannons / lances / macro broadsides', width: .32, decks: 7, engines: [[-.73, -.23], [-.73, .23]], mounts: [[.53, 0], [-.12, -.27], [-.12, .27]] },
    aurora: { name: 'Aurora Covenant', theme: 'Joined polar wings and ion channels', weapon: 'Lumen ion coils', width: .25, decks: 5, engines: [[-.70, -.32], [-.70, .32]], mounts: [[.60, 0], [.04, -.34], [.04, .34]] },
    militia: { name: 'The Militia', theme: 'Civilian workboats and patched haulers', weapon: 'Scrapshot / salvage coils / quarry cutters', width: .28, decks: 4, engines: [[-.72, -.10], [-.50, .28]], mounts: [[.46, -.06], [-.03, -.25], [-.30, .20]], allowed: classes.slice(0, 5) },
    federation: { name: 'Starfleet Concord', theme: 'Sensor saucers and paired nacelles', weapon: 'Phaser strips / photon torpedoes', width: .32, decks: 5, engines: [[-.66, -.39], [-.66, .39]], mounts: [[.49, 0], [.13, -.25], [.13, .25]], allowed: classes.slice(2) },
    xenohive: { name: 'Xenohive', theme: 'Carapace chambers and brood lobes', weapon: 'Corrosive spores / living strike craft', width: .35, decks: 6, engines: [[-.69, -.23], [-.69, .23]], mounts: [[.52, 0], [.07, -.29], [.07, .29]] },
    machine: { name: 'Machine Intelligence', theme: 'Connected lattice, foundries and power nodes', weapon: 'Axiom gauss / Clockwork / Breach pods', width: .27, decks: 5, engines: [[-.71, -.31], [-.71, .31]], mounts: [[.54, -.33], [.54, .33], [-.31, 0]] },
    reavers: { name: 'Reaver Clans', theme: 'Hooked attack blades', weapon: 'Fragmentation rockets', width: .25, decks: 4, engines: [[-.71, -.25], [-.71, .25]], mounts: [[.58, -.18], [.58, .18], [-.21, 0]] },
    choir: { name: 'Void Choir', theme: 'Resonance hoops and ribbed chambers', weapon: 'Resonance beams / disruptor slugs', width: .29, decks: 5, engines: [[-.72, -.19], [-.72, .19]], mounts: [[.56, 0], [-.03, -.28], [-.03, .28]] },
    crystal: { name: 'Crystalline Swarm', theme: 'Faceted prisms and joined shard branches', weapon: 'Crystal lances / fragmenting shards', width: .36, decks: 6, engines: [[-.67, -.28], [-.67, .28]], mounts: [[.59, 0], [-.05, -.30], [-.05, .30]] },
    pirates: { name: 'Pirate Freebooters', theme: 'Stolen warships and mismatched gun decks', weapon: 'Ember broadsides / salvage ordnance', width: .30, decks: 5, engines: [[-.73, -.24], [-.63, .20]], mounts: [[.49, 0], [-.04, -.27], [-.22, .25]] },
    ancients: { name: 'The Ancients', theme: 'Relic arches, nested wards and emitter vaults', weapon: 'Canticle / Judgement / Corona', width: .36, decks: 7, engines: [[-.68, -.19], [-.68, .19]], mounts: [[.61, 0], [-.07, -.32], [-.07, .32]], allowed: ['cruiser', 'battleship', 'carrier', 'flagship', 'bastion'] }
  };
  for (const [key, design] of Object.entries(designs)) {
    design.key = key; design.allowed = Object.freeze(design.allowed || classes.slice());
    design.engines = Object.freeze(design.engines.map(Object.freeze));
    design.mounts = Object.freeze(design.mounts.map(Object.freeze)); Object.freeze(design);
  }
  Object.freeze(designs);
  function assetId(faction, type) { return 'vf2/' + VERSION + '/' + faction + '/' + type; }
  function hashId(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(16).padStart(8, '0');
  }
  function dimensions(type, faction) {
    const widths = { fighter: 30, bomber: 34, frigate: 48, destroyer: 56, cruiser: 64, battleship: 74, carrier: 78, flagship: 86, bastion: 82, spear: 82 };
    const nx = widths[type], small = type === 'fighter' || type === 'bomber';
    return { nx, ny: Math.round(nx * (faction === 'ancients' ? .91 : faction === 'federation' ? .84 : .76)), nz: small ? 5 : 9 };
  }
  function cell(type, faction, x, y) {
    const design = designs[faction];
    if (!design) throw new Error('Unknown hull faction.');
    const rank = classes.indexOf(type), tiny = rank < 2, ay = Math.abs(y), carrier = type === 'carrier', bastion = type === 'bastion';
    const breadth = { fighter: .75, bomber: 1.04, frigate: .74, destroyer: .88, cruiser: 1, battleship: 1.16, carrier: 1.10, flagship: 1.22, bastion: 1.30, spear: .65 };
    const width = design.width * breadth[type];
    const taper = Math.max(.08, 1 - Math.max(0, x) * .78), spine = x > -.83 && x < .94 && ay < (tiny ? .085 : .065);
    let body = false, deck = 1, trim = false;
    switch (faction) {
      case 'aegis':
        body = x > -.80 && x < .91 && ay < width * taper || x > -.59 && x < .16 && ay < width + .13;
        trim = ay > width * taper * .77; deck = ay < width * .54 ? 2 : 0; break;
      case 'martian':
        body = x > -.81 && x < .94 && ay < width * (.30 + (.94 - x) * .58) || x > -.69 && x < -.27 && ay < width + .15;
        trim = ay < .040 || x > .22 && ay > width * .5; deck = ay < .10 ? 0 : 2; break;
      case 'helios':
        body = x > -.79 && x < .89 && ay < width * Math.min(1, (.98 - x) * 1.4) || x > -.56 && x < .22 && ay < width + .11;
        trim = x < .20 && x > -.53 && ay > width * .68 && (Math.floor((x + 1) * 22) % 3 === 0); deck = ay < width * .55 ? 3 : 0; break;
      case 'nomad': {
        const pod = x > -.74 && x < .34 && Math.abs(ay - (tiny ? .25 : .36)) < .075;
        const link = (Math.abs(x + .36) < .07 || Math.abs(x - .08) < .07) && ay < .41;
        body = spine || pod || link || Math.hypot((x - .44) / .27, y / width) < 1;
        trim = pod; deck = pod ? 1 : 2; break;
      }
      case 'imperium':
        body = x > -.80 && x < .92 && ay < width * (.65 + .35 * taper) && !(x > .73 && ay > (.94 - x) * 1.3);
        body ||= x < -.23 && x > -.64 && ay < width + .10;
        trim = ay > width * .73 || Math.abs(x - .18) < .04; deck = ay < .10 ? 4 : 1; break;
      case 'aurora': {
        const wing = x > -.79 && x < .59 && Math.abs(ay - (.24 + (.39 - x) * .12)) < (tiny ? .064 : .085);
        const bridge = x > -.46 && x < -.28 && ay < .43 || x > .21 && x < .37 && ay < .29;
        body = spine || wing || bridge || Math.hypot((x - .56) / .29, y / .12) < 1;
        trim = wing; deck = wing ? 0 : 2; break;
      }
      case 'militia': {
        const cabin = x > .05 && x < .59 && y > -.18 && y < .12;
        const cargo = x > -.65 && x < .15 && y > -.27 && y < .33;
        const tug = x > -.41 && x < .07 && y > .29 && y < .44;
        body = spine || cabin || cargo || (!tiny && tug);
        if (tiny) body = spine || x > -.64 && x < .38 && ay < .18 || x > -.42 && x < -.14 && y > .12 && y < .32;
        trim = Math.floor((x + 1) * 11) % 4 === 0 || y > .25; deck = cabin ? 3 : cargo ? 1 : 0; break;
      }
      case 'federation': {
        const saucer = Math.hypot((x - .35) / .48, y / .36) < 1;
        const nacelles = x > -.80 && x < -.02 && Math.abs(ay - .39) < .071;
        const links = Math.abs(x + .24) < .075 && ay < .43;
        body = spine || saucer || nacelles || links;
        trim = nacelles || saucer && Math.hypot((x - .35) / .48, y / .36) > .82; deck = saucer ? 2 : 0; break;
      }
      case 'xenohive': {
        const main = Math.hypot((x + .05) / .81, y / (width * (1 + .12 * Math.cos(x * 18)))) < 1;
        const lobes = x > -.61 && x < .50 && Math.abs(ay - width * .86) < .09 + .05 * Math.cos(x * 16);
        body = spine || main || lobes; trim = Math.sin(x * 21 + ay * 8) > .72; deck = Math.round(Math.max(0, 1 - ay / width) * 3); break;
      }
      case 'machine': {
        const rails = x > -.82 && x < .69 && Math.abs(ay - (tiny ? .20 : .34)) < .048;
        const links = (Math.abs(x + .55) < .047 || Math.abs(x + .07) < .047 || Math.abs(x - .39) < .047) && ay < (tiny ? .23 : .39);
        const reactor = Math.hypot((x + .16) / .20, y / .15) < 1;
        const prow = x > .47 && x < .90 && ay < .08 + (.90 - x) * .39;
        body = spine || rails || links || reactor || prow;
        if (carrier || bastion || type === 'flagship') body ||= x > -.49 && x < .25 && Math.abs(ay - .48) < .065 || Math.abs(x + .11) < .08 && ay < .52;
        trim = rails || links; deck = reactor ? 4 : rails ? 1 : 0; break;
      }
      case 'reavers': {
        const blades = x > -.72 && x < .89 && Math.abs(ay - (.28 - x * .18)) < .074;
        const spineLink = Math.abs(x + .44) < .085 && ay < .46;
        body = spine || blades || spineLink || x > .55 && x < .84 && ay < .15;
        trim = x > .44; deck = blades ? 1 : 2; break;
      }
      case 'choir': {
        const ring = Math.hypot((x + .03) / .72, y / (tiny ? .25 : .40));
        body = spine || ring > .70 && ring < 1 || Math.abs(x + .16) < .065 && ay < .39;
        body ||= Math.hypot((x - .53) / .25, y / .12) < 1;
        trim = ring > .83; deck = ay < .10 ? 3 : 1; break;
      }
      case 'crystal': {
        const prism = Math.abs(x + .07) * .76 + ay * 1.45 < .76;
        const branches = x > -.65 && x < .45 && Math.abs(ay - Math.abs(x + .08) * .61) < .083;
        body = spine || prism || branches; trim = Math.abs(x + .07) * .76 + ay * 1.45 > .55; deck = Math.round(Math.max(0, 1 - ay / width) * 4); break;
      }
      case 'pirates':
        body = x > -.77 && x < .82 && y > -width * taper && y < width * (.9 + .12 * Math.sin(x * 13));
        body ||= x > -.57 && x < .17 && y > width * .75 && y < width + .15;
        trim = y > width * .68 || x < -.43; deck = y < -.08 ? 3 : 1; break;
      case 'ancients': {
        const ellipse = Math.hypot((x + .06) / .84, y / .59);
        const arches = ellipse > .77 && ellipse < 1 || type === 'flagship' && ellipse > .42 && ellipse < .55;
        const braces = Math.abs(x + .19) < .066 && ay < .57 || Math.abs(ay - Math.abs(x + .06) * .66) < .055;
        const core = Math.hypot((x + .13) / .21, y / .18) < 1;
        body = spine || arches || braces && ellipse < .93 || core;
        if (carrier) body ||= Math.abs(x - .31) < .065 && ay < .49;
        trim = arches; deck = core ? 5 : spine ? 3 : 0; break;
      }
    }
    if (type === 'spear') { body = spine || body && ay < .20 || x < -.25 && x > -.73 && ay < .33; trim ||= ay < .04 && x > .20; }
    if (carrier && faction !== 'ancients') body ||= x > -.49 && x < .20 && Math.abs(ay - width * .75) < .06;
    if (Math.hypot(x, y) > .975) body = false;
    const z = tiny ? Math.min(5, 2 + Math.min(3, deck)) : Math.min(9, Math.max(3, design.decks - 2 + deck));
    return { body, z, surface: trim ? 9 : x < -.70 ? 4 : 1 };
  }
  function describe(faction, type) {
    const d = designs[faction];
    if (!d || !d.allowed.includes(type)) return null;
    const id = assetId(faction, type);
    return { id, revision: hashId(id), faction, type, version: VERSION, ...dimensions(type, faction), theme: d.theme, weapon: d.weapon, engines: d.engines, mounts: d.mounts };
  }
  return { VERSION, classes: Object.freeze(classes), designs, assetId, describe, cell, dimensions };
});
