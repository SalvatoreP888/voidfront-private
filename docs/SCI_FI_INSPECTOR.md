# Selected signature arsenal

The expansion uses the existing selected-ship arsenal panel. It lists the
actual installed signature components, including all 20 new IDs, rather than
showing a faction-wide catalogue of weapons the selected hull does not carry.
Multiple mounts of the same kind share one row with their surviving powered
count. Mixed custom designs retain their actual historical component names.
The existing 158-pixel scrolling panel and mobile inspector limit keep this
information inside the current HUD; no battlefield labels, new settings or
world scans are added.

Readings come from the selected ship's component state, live magazine reserve,
four directional shield banks and already-computed local controller status:

- Stored firing energy and the actual finite ammo reserve.
- Surviving powered mounts, charge time remaining, pending burst shots,
  cooldown, heat, exhausted resources and disabled or transit states.
- The Coalition's committed strike requirement and explicit attack orders.
- The Synod overcharger's actual reserve threshold and shield expenditure.
- Local reactor ion disruption, real active decoys, physical tethers, finite
  corrosion residue, contested infection and boarding progress.
- Conclave memory by weapon class, the 45% cap, adaptation overheating,
  separate live interceptor and repair-drone counts, and material recovered
  from actual wrecks. Repair drones spend that finite material on repairs;
  older status records without a repair count retain their interceptor count.

**Ready / aiming** and **Ready / acquiring** describe hardware and timer
readiness. They do not claim the game has found an unobstructed firing
solution. The authoritative mount controller still checks the real local
contact, alignment, range and physical obstruction before spending resources.
Ordinary historical ships retain their previous arsenal panel. If one has an
active incoming infection, boarding or ion contact, the panel exposes those
real local effects without inventing signature mounts on that hull.

`37-sci-fi-inspector.js` exports a pure `inspect(ship, options)` function and
structured rows. The integration uses DOM `textContent` for every displayed
value. The optional `renderRows` helper escapes all names, details, counts,
status values and counterplay tooltips. Neither helper consumes RNG, changes
saved gameplay state, advances a timer, queries contacts or calls a mechanic
controller.

Minimal host call:

```js
const info = VFSciFiInspector.inspect(s, {
  components: Components,
  fleets: SciFi,
  ammo: frontierMagazineReserve(s),
  status: sciFiEnabled ? sciFi.status(s) : null,
  enabled: sciFiEnabled,
  sim
});
```

When `info.visible` is true, use `heading`, `doctrine`, `notes` and `summary`
in the existing text fields. Each `rows` item has `name`, `online`, `total`,
`detail`, `active` and `counterplay`; each `statusRows` item has `label`,
`value` and `detail`. When it is false, keep the existing historical panel
path. Controller status is supplied by the host, outside the pure helper.

`node tools/regress_sci_fi_inspector.cjs` covers all 20 actual authored
registrations, finite-resource/offline states, real charge and pass timers,
directional shield reserve, historical and mixed designs, local mechanic
counterplay, mutation/RNG/world-query absence and HTML escaping. These pure
checks do not replace the expansion's browser layout and interaction checks.
