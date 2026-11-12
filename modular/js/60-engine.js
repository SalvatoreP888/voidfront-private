"use strict";
var VFEngine = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // engine/index.ts
  var index_exports = {};
  __export(index_exports, {
    Diagnostics: () => Diagnostics,
    FramePacket: () => frame_packet_exports,
    OrderedStore: () => OrderedStore,
    RpcClient: () => RpcClient,
    ViewStore: () => ViewStore,
    battleRules: () => battleRules,
    createSimulation: () => createSimulation,
    engineHost: () => engineHost,
    runWorker: () => workerMain,
    workerModules: () => dependencies_default
  });

  // engine/transport/frame-packet.ts
  var frame_packet_exports = {};
  __export(frame_packet_exports, {
    decoder: () => decoder,
    encoder: () => encoder
  });

  // engine/presentation/actor-fields.json
  var actor_fields_default = {
    version: 1,
    fields: [
      "AFT",
      "ALPHA",
      "ARMOR",
      "AUTONOMOUS",
      "AbortError",
      "Aggressive",
      "Arcwarden",
      "Arrow",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "Artillery",
      "Attacker",
      "BATTERY",
      "BLOCKS",
      "BOW",
      "BREACHED",
      "BRIDGE",
      "BURST",
      "BUTTON",
      "Backspace",
      "Balanced",
      "Ballast",
      "Bodkin",
      "Bold",
      "Boneyard",
      "Break",
      "CAPACITOR",
      "CHARGE",
      "CHARGING",
      "COMMAND",
      "COOL",
      "CORE",
      "CRITICAL",
      "Caustic",
      "Censer",
      "Ceres",
      "CompressionStream",
      "Counterpoise",
      "DAMAGED",
      "DESTROYED",
      "DIRECTOR",
      "DISABLED",
      "DRAW",
      "DRIVE",
      "DURATION",
      "DecompressionStream",
      "Defender",
      "Defensive",
      "Delete",
      "Destroyed",
      "Director",
      "ENGAGED",
      "ENGINE",
      "ENGINES",
      "Earth",
      "Edit",
      "End",
      "Enter",
      "Escape",
      "Escort",
      "Export",
      "F",
      "FIGHTING",
      "FIRING",
      "FLEET_VERSION",
      "FRAME",
      "FRONT",
      "FWD",
      "Follow",
      "Fulcrum",
      "Fulminant",
      "GUN",
      "GUNS",
      "HANGAR",
      "HOSTILES",
      "HOT",
      "HYPERSPACE",
      "Hemcutter",
      "Home",
      "INNER",
      "INPUT",
      "ISOLATED",
      "Inspect",
      "Interceptor",
      "LEFT",
      "LINKED",
      "Lost",
      "MAGAZINE",
      "MAX_BYTES",
      "MAX_GRID",
      "Measure",
      "Measured",
      "Moment",
      "N",
      "NEUTRAL",
      "NIDUS",
      "Needlestorm",
      "OBSERVER",
      "OFFLINE",
      "OPERATIONAL",
      "OVERHEATED",
      "OVERLOAD",
      "Operational",
      "Ossuary",
      "PI",
      "PORT",
      "Pause",
      "Paused",
      "Plumbline",
      "Plummet",
      "Power",
      "QUARTERS",
      "RCS",
      "REACTOR",
      "READY",
      "REAR",
      "REBOOT",
      "RECHARGE",
      "RECHARGING",
      "RIGHT",
      "Relay",
      "Remove",
      "Resolute",
      "Resume",
      "Revenant",
      "SEEKING",
      "SELECT",
      "SEVERED",
      "SHIELD",
      "SHIPS",
      "SOL",
      "STANCES",
      "STBD",
      "STRIPE",
      "Saves",
      "Selected",
      "Selvedge",
      "Sepulchre",
      "Setup",
      "Shuttle",
      "Spark",
      "Spindle",
      "Start",
      "Stillpoint",
      "Stormfront",
      "Structure",
      "Surviving",
      "Systems",
      "TEXTAREA",
      "TRANSIT",
      "Tab",
      "Test",
      "Thunderhead",
      "Transit",
      "Unfollow",
      "Unraveler",
      "V1",
      "V2",
      "V3",
      "VERSION",
      "VF2Assets",
      "VFArtPipeline",
      "VFAssimilationConclave",
      "VFCatastrophePresentation",
      "VFCinematicArt",
      "VFCinematicEngine",
      "VFCombatPresentation",
      "VFComponents",
      "VFCustomFactions",
      "VFDamagePresentation",
      "VFExoticArsenal",
      "VFFactionExpansion",
      "VFFreeWorlds",
      "VFFrontier",
      "VFGraveTide",
      "VFHUDMetrics",
      "VFInputController",
      "VFMilitiaFighters",
      "VFObsidianDominion",
      "VFPrismaticSynod",
      "VFRecipeLoader",
      "VFRoomArt",
      "VFSciFiArsenal",
      "VFSciFiFleets",
      "VFSciFiInspector",
      "VFSciFiPresentation",
      "VFSporehost",
      "VFStarterRecipes",
      "VFVeyra",
      "VFWeaponFeel",
      "VOIDFRONT",
      "Voidfront_",
      "Voidfront_battle_",
      "WEBGPU",
      "WITHDRAWING",
      "Watch",
      "Weapons",
      "Weft",
      "__battleTime",
      "__catastrophe",
      "__factions",
      "__fleetWarfare",
      "__fleetWarfareUI",
      "__living",
      "__livingUI",
      "__observatory",
      "__shipSystems",
      "__shipyard",
      "__shipyardUI",
      "__studio",
      "__studioUI",
      "__test",
      "__v2",
      "__v2ImportLimits",
      "__v2UI",
      "__v3",
      "__vfAtlasVersion",
      "_deckExterior",
      "_gen",
      "_gone",
      "_intercepted",
      "a",
      "a0",
      "ab",
      "abort",
      "abs",
      "accent",
      "actions",
      "active",
      "activeDefense",
      "activeElement",
      "activeHazard",
      "activeTransit",
      "activity",
      "actual",
      "adaptation",
      "adaptationHeat",
      "adaptations",
      "add",
      "addColorStop",
      "addEventListener",
      "advice",
      "aegis",
      "after",
      "age",
      "agileFighters",
      "aiMode",
      "aiReason",
      "aimAngle",
      "alert",
      "alien",
      "alive",
      "all",
      "allowed",
      "ambushRocketPod",
      "ammo",
      "ammoAvailable",
      "ammoCost",
      "amount",
      "analyze",
      "anchor",
      "anchorX",
      "anchorY",
      "anchors",
      "ancient",
      "ancientAwaken",
      "ancientCapBar",
      "ancientCodex",
      "ancientCycle",
      "ancientEnergy",
      "ancientExposure",
      "ancientInspector",
      "ancientReserve",
      "ancientRosterSummary",
      "ancientSpear",
      "ancientStats",
      "ancientWardBar",
      "ancients",
      "angle",
      "append",
      "appendChild",
      "arc",
      "arcContacts",
      "arcFork",
      "arcs",
      "areas",
      "armada",
      "armor",
      "arrayBuffer",
      "arrival",
      "arrivalFx",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "arrowup",
      "arsenal",
      "arsenalDoctrine",
      "arsenalNotes",
      "arsenalStats",
      "art",
      "article",
      "aside",
      "asin",
      "assemblyStatus",
      "assetVersion",
      "at",
      "atan2",
      "atlasMiB",
      "attack",
      "attackPass",
      "attackPassOnly",
      "attacker",
      "aurora",
      "auto",
      "autocannon",
      "ax",
      "axes",
      "ay",
      "b",
      "b0",
      "backend",
      "background",
      "backup",
      "bad",
      "bake",
      "balanced",
      "banks",
      "barrels",
      "bastion",
      "battery",
      "battle",
      "battleChronicle",
      "battleship",
      "bb",
      "beam",
      "beamBursts",
      "beamCool",
      "beamEnvelope",
      "beamOn",
      "beamVisual",
      "beams",
      "bearing",
      "before",
      "beginFrame",
      "beginPath",
      "beginRounds",
      "bellRadius",
      "bells",
      "bezierCurveTo",
      "big",
      "bio",
      "bioShots",
      "bioplasma",
      "biter",
      "biterBroodship",
      "biterStats",
      "biterTrial",
      "biterbroodship",
      "blank",
      "blast",
      "blastBulkhead",
      "blaster",
      "blitSpriteDirect",
      "block",
      "blocked",
      "blocks",
      "blue",
      "blueN",
      "blueprint",
      "blueprintRisks",
      "blur",
      "boarded",
      "boarding",
      "boardingIntegrity",
      "boardingSeconds",
      "bodies",
      "body",
      "bodyGen",
      "bodyId",
      "bodyInertia",
      "bodyKind",
      "bodyMass",
      "bolt",
      "bomber",
      "bone",
      "bookmark",
      "bookmarks",
      "boolean",
      "bottom",
      "boundingRadius",
      "bounds",
      "bp",
      "brakes",
      "breach",
      "breachHP",
      "breachSporePod",
      "breaches",
      "breakup",
      "bridge",
      "bright",
      "brood",
      "broodReadout",
      "broodShrapnel",
      "brush",
      "budget",
      "buf",
      "buffer",
      "build",
      "builds",
      "burst",
      "burstGaussBattery",
      "burstLeft",
      "burstTimer",
      "bursts",
      "butt",
      "button",
      "bx",
      "by",
      "byteLength",
      "bytes",
      "c",
      "ca",
      "canAmmo",
      "cancel",
      "cancelDeployment",
      "cancellable",
      "cancelled",
      "canister",
      "cannon",
      "canvas",
      "cap",
      "capBar",
      "capacity",
      "caption",
      "capture",
      "captures",
      "cargo",
      "carrier",
      "cataclysm",
      "catalog",
      "catastrophe",
      "catastropheInspector",
      "catastropheSafety",
      "catastropheScram",
      "catastropheStatus",
      "catch",
      "category",
      "cause",
      "causticBloom",
      "cd",
      "ceil",
      "cell",
      "cells",
      "censerTether",
      "center",
      "cfg",
      "change",
      "channel",
      "channelGuard",
      "channelPowerPerSecond",
      "channelSeconds",
      "channels",
      "charCodeAt",
      "charge",
      "chargeRemaining",
      "charging",
      "checkbox",
      "checked",
      "checking",
      "chevron",
      "children",
      "choir",
      "chronicleEvents",
      "chronicleTotals",
      "cinema",
      "cinemaLosses",
      "cinematic",
      "cinematicSlowdown",
      "circuits",
      "claim",
      "claims",
      "class",
      "classList",
      "className",
      "classes",
      "classic",
      "clean",
      "cleanOwned",
      "cleanup",
      "clear",
      "clearRect",
      "click",
      "clientX",
      "clientY",
      "clip",
      "clock",
      "clone",
      "close",
      "closeButton",
      "closePath",
      "closest",
      "cloud",
      "clusters",
      "code",
      "colonies",
      "colony",
      "color",
      "colors",
      "cols",
      "comX",
      "comY",
      "combat",
      "combatGuides",
      "combatHP",
      "combatStats",
      "combos",
      "commandDeck",
      "commandHull",
      "commandPanel",
      "commandTab",
      "compact",
      "compactDefinition",
      "compartments",
      "compile",
      "complement",
      "completed",
      "completedAt",
      "componentCustom",
      "componentPart",
      "componentState",
      "componentSupply",
      "componentVersion",
      "components",
      "compress",
      "compressionWorker",
      "compute",
      "concat",
      "conclave",
      "concordStatus",
      "concordWarp",
      "condition",
      "conductivePath",
      "conductor",
      "config",
      "configuration",
      "configure",
      "connect",
      "connected",
      "consumeAmmo",
      "contact",
      "contactJump",
      "contactKind",
      "contains",
      "contested",
      "context",
      "contributors",
      "controlDetail",
      "controlText",
      "controller",
      "controllers",
      "convergence",
      "convert",
      "converted",
      "cooldown",
      "cooler",
      "cooling",
      "copy",
      "core",
      "coreCell",
      "coreWidth",
      "corona",
      "coronaCage",
      "corridor",
      "corrosion",
      "corrosive",
      "cos",
      "count",
      "counterattack",
      "counterplay",
      "counters",
      "counts",
      "create",
      "createElement",
      "createElementNS",
      "createGain",
      "createImageData",
      "createLinearGradient",
      "createObjectStore",
      "createObjectURL",
      "createOscillator",
      "createRadialGradient",
      "createStereoPanner",
      "createTextNode",
      "crew",
      "crewKind",
      "crewSelected",
      "crewTableBody",
      "crossStitch",
      "crosshair",
      "cruise",
      "cruiser",
      "crystal",
      "cs",
      "ctrlKey",
      "current",
      "currentColor",
      "currentTarget",
      "currentTime",
      "cursor",
      "customFactions",
      "cut",
      "cutaway",
      "cuts",
      "cutter",
      "cx",
      "cy",
      "cycle",
      "d",
      "damage",
      "damageScale",
      "damageSites",
      "damaged",
      "damagedParts",
      "dark",
      "dart",
      "data",
      "dataTransfer",
      "dataset",
      "dd",
      "debrisAge",
      "debrisCleanupCount",
      "debrisHoldUntil",
      "debrisLifetime",
      "debrisLifetimeValue",
      "deckMode",
      "decode",
      "decompress",
      "decoy",
      "decoyScatterEmitter",
      "decoys",
      "defaultRules",
      "defaultView",
      "defend",
      "defender",
      "definition",
      "delete",
      "deltaX",
      "deltaY",
      "departureHeading",
      "deploy",
      "deployment",
      "deploymentActive",
      "desc",
      "description",
      "descriptor",
      "designs",
      "destination",
      "destroyer",
      "detached",
      "detail",
      "details",
      "diagnostic",
      "dialog",
      "diamond",
      "direction",
      "director",
      "directorFraming",
      "dirty",
      "disabled",
      "disc",
      "discFanLife",
      "discGuideLife",
      "discTurn",
      "disconnect",
      "dispatchEvent",
      "display",
      "dispose",
      "disposed",
      "disruption",
      "disruptions",
      "disruptor",
      "distance",
      "div",
      "dl",
      "doc",
      "doctrine",
      "documentUses",
      "dominion",
      "dotHits",
      "download",
      "draft",
      "draggable",
      "dragover",
      "dragstart",
      "drainShield",
      "drained",
      "draw",
      "drawCalls",
      "drawCharge",
      "drawHits",
      "drawImage",
      "drawInstancedSprites",
      "drawResidentRounds",
      "drawResidentShips",
      "drawShield",
      "draws",
      "drive",
      "driveVisual",
      "drone",
      "droneActiveCount",
      "droneImpacts",
      "dronePilot",
      "droneSeconds",
      "droneTender",
      "droneTrial",
      "drones",
      "dronesLaunched",
      "dronesShotDown",
      "dronetender",
      "drop",
      "dropEffect",
      "dt",
      "duration",
      "dx",
      "dy",
      "e",
      "earth",
      "earthStatus",
      "edges",
      "editing",
      "edition",
      "effect",
      "effectAllowed",
      "effects",
      "elapsed",
      "electric",
      "ellipse",
      "emergency",
      "emerging",
      "emitterHealth",
      "emitters",
      "emp",
      "empty",
      "enabled",
      "encode",
      "encounter",
      "end",
      "endFrame",
      "endRounds",
      "endsWith",
      "enemyFaction",
      "energy",
      "energyCost",
      "energyMax",
      "energyOnly",
      "engaged",
      "engine",
      "engines",
      "entries",
      "epoch",
      "erase",
      "error",
      "errors",
      "escalationHeading",
      "escalationInspector",
      "escalationRows",
      "escape",
      "estimatedSpriteBytes",
      "event",
      "events",
      "every",
      "ex",
      "exec",
      "exhaust",
      "existing",
      "exotic",
      "exp",
      "expansion",
      "expires",
      "explosive",
      "exponentialRampToValueAtTime",
      "export",
      "exports",
      "exposed",
      "exposedUntil",
      "extent",
      "exterior",
      "extraArsenal",
      "extraWeapon",
      "extras",
      "ey",
      "f",
      "face",
      "faction",
      "factionChoice",
      "factionCues",
      "factionKey",
      "factionStyle",
      "factionTactics",
      "factionTacticsDetail",
      "factions",
      "factor",
      "fadeSeconds",
      "faded",
      "failedParts",
      "failing",
      "failureNote",
      "fallbacks",
      "false",
      "family",
      "fan",
      "federation",
      "feed",
      "feelShots",
      "fieldset",
      "fighter",
      "fighterBlaster",
      "fighterBlasters",
      "fighterParity",
      "fighterRefit",
      "fighterRound",
      "fighterSafety",
      "filament",
      "files",
      "fill",
      "fillRect",
      "fillStyle",
      "fillText",
      "filmCaption",
      "filmClock",
      "filmDirector",
      "filmMode",
      "filmPause",
      "filmSpeed",
      "filter",
      "finalSystem",
      "finally",
      "find",
      "findIndex",
      "finish",
      "finished",
      "fire",
      "firepower",
      "firing",
      "firstContact",
      "firstElementChild",
      "firstFailure",
      "fit",
      "flagship",
      "flak",
      "flame",
      "flare",
      "flareDamage",
      "flareFuse",
      "flareRadius",
      "flares",
      "flash",
      "fleet",
      "fleetCondition",
      "fleetEmpty",
      "fleetFilter",
      "fleetHull",
      "fleetListCount",
      "fleetNext",
      "fleetOrders",
      "fleetOrdersDialog",
      "fleetOrdersStatus",
      "fleetOrdersTitle",
      "fleetPageLabel",
      "fleetPrev",
      "fleetReason",
      "fleetRoleInfo",
      "fleetRoster",
      "fleetSearch",
      "fleetWarfare",
      "fleets",
      "flight",
      "flightStats",
      "floor",
      "focus",
      "focusBroodship",
      "focusRamDrones",
      "focusSite",
      "focusTender",
      "focused",
      "focusin",
      "follow",
      "font",
      "forEach",
      "formation",
      "fort",
      "fraction",
      "fracture",
      "fractureStats",
      "fragment",
      "frame",
      "frameInterval",
      "frames",
      "framing",
      "freeworlds",
      "freeze",
      "frequency",
      "frequencyShearBeam",
      "fresh",
      "frigate",
      "from",
      "fromEntries",
      "frontier",
      "function",
      "fury",
      "g",
      "gain",
      "gap",
      "gauss",
      "gen",
      "generation",
      "get",
      "getAll",
      "getBoundingClientRect",
      "getClientRects",
      "getContext",
      "getData",
      "getElementById",
      "getItem",
      "getRandomValues",
      "getTransform",
      "globalAlpha",
      "globalCompositeOperation",
      "globals",
      "glow",
      "glowAlpha",
      "goal",
      "god",
      "godArm",
      "godJammedUntil",
      "godRadius",
      "godStats",
      "godWeapon",
      "good",
      "gpuQuads",
      "grab",
      "grabbing",
      "graph",
      "graveflare",
      "gravetide",
      "gravetidePuppet",
      "graveyard",
      "gravity",
      "grid",
      "gridColumn",
      "group",
      "groups",
      "guided",
      "gun",
      "guns",
      "gzip",
      "h",
      "h2",
      "h4",
      "halo",
      "haloAlpha",
      "haloLance",
      "handoff",
      "hangar",
      "hangars",
      "has",
      "hasOwn",
      "hasPointerCapture",
      "hasReturn",
      "hatched",
      "hatches",
      "hazards",
      "head",
      "header",
      "heading",
      "healed",
      "health",
      "healthTotal",
      "heat",
      "heatLimit",
      "heavy",
      "heavyArmor",
      "height",
      "held",
      "heldSites",
      "help",
      "helpButton",
      "helpTitle",
      "heroes",
      "hidden",
      "highlightParts",
      "history",
      "hit",
      "hits",
      "hive",
      "holding",
      "holes",
      "home",
      "hook",
      "hot",
      "hp",
      "href",
      "hull",
      "human",
      "humanBeamRows",
      "humanFaction",
      "humanWeaponCount",
      "humanWeaponsStatus",
      "hypot",
      "i",
      "icon",
      "id",
      "ids",
      "imageSmoothingEnabled",
      "immediateMaterial",
      "impacts",
      "imperium",
      "import",
      "importLimits",
      "impulse",
      "impulses",
      "imul",
      "in",
      "includes",
      "index",
      "indexOf",
      "indexedDB",
      "indices",
      "inert",
      "inertia",
      "inertial",
      "infection",
      "initMount",
      "initial",
      "initialHP",
      "innerHTML",
      "input",
      "insertBefore",
      "inspect",
      "integrity",
      "intercept",
      "intercepted",
      "interceptor",
      "interceptorEnabled",
      "interceptorFlakRing",
      "interceptorReadout",
      "interceptorStatus",
      "interceptorTrial",
      "interior",
      "interiorCanvas",
      "interiorClass",
      "interiorComplement",
      "interiorDialog",
      "interiorHull",
      "interiorLifeLabel",
      "interiorName",
      "interiorOpen",
      "interiorStatus",
      "invalidate",
      "ion",
      "ionBreach",
      "ionBreachTorpedo",
      "isArray",
      "isConnected",
      "isContentEditable",
      "isFinite",
      "isFrozen",
      "isInteger",
      "isSafeInteger",
      "isWreck",
      "isolated",
      "isolationBus",
      "jag",
      "jets",
      "join",
      "judgement",
      "jumpCooldown",
      "jumpRange",
      "jumpTotals",
      "jumping",
      "jumps",
      "jupiter",
      "jx",
      "jy",
      "keelhook",
      "key",
      "keydown",
      "keys",
      "keyup",
      "kick",
      "kills",
      "kind",
      "kinetic",
      "kit",
      "label",
      "labels",
      "laboratory",
      "lanes",
      "laser",
      "last",
      "lastFired",
      "lastHit",
      "lastShieldHit",
      "lastShot",
      "lastVelocityReason",
      "latticeDroneLauncher",
      "launch",
      "launchRamDrones",
      "launcher",
      "launchers",
      "learned",
      "ledger",
      "left",
      "legend",
      "length",
      "lens",
      "li",
      "life",
      "light",
      "lighter",
      "limited",
      "line",
      "lineCap",
      "lineTo",
      "lineWidth",
      "link",
      "linkedEnergy",
      "links",
      "list",
      "live",
      "living",
      "livingBlueprint",
      "livingComplement",
      "livingComponentDetail",
      "livingDockSystems",
      "livingInspect",
      "livingPartList",
      "livingShipSelect",
      "livingShipSummary",
      "livingShipView",
      "livingSystemsClose",
      "livingSystemsDialog",
      "livingSystemsTitle",
      "livingTargetNotice",
      "livingTargetPart",
      "load",
      "localAngle",
      "localX",
      "localY",
      "locators",
      "lock",
      "log",
      "loom",
      "lore",
      "lossShips",
      "losses",
      "lost",
      "m",
      "machine",
      "magazine",
      "magazines",
      "magic",
      "main",
      "mainActive",
      "mainCycles",
      "mainRounds",
      "maneuver",
      "manual",
      "manualCamera",
      "map",
      "marker",
      "mars",
      "mass",
      "massReference",
      "massTag",
      "mat",
      "matches",
      "material",
      "materialStore",
      "max",
      "maxAge",
      "maxCooldown",
      "maxInputBytes",
      "maxLength",
      "maxOutputBytes",
      "maxPayloadMass",
      "maxPuppetsPerTeam",
      "measureText",
      "mechanic",
      "memory",
      "memorySeconds",
      "message",
      "meta",
      "metaKey",
      "metadata",
      "middle",
      "militia",
      "militiaBrief",
      "militiaFlightNote",
      "min",
      "mirror",
      "missile",
      "missileTimer",
      "missiles",
      "missionSecondsPerModelSecond",
      "mitigate",
      "mitigated",
      "mitigation",
      "modal",
      "mode",
      "model",
      "modelKey",
      "models",
      "moduleForFaction",
      "modules",
      "mount",
      "mountCount",
      "mountPart",
      "mountedMuzzle",
      "mounts",
      "move",
      "moveTo",
      "muzzle",
      "n",
      "name",
      "names",
      "namespaceURI",
      "naniteBreachPod",
      "naniteConversion",
      "nativeEngagementRange",
      "nativeScale",
      "nativeWeapon",
      "near",
      "nearby",
      "needle",
      "needleBloom",
      "needleInterceptorLaser",
      "neptune",
      "networks",
      "neutral",
      "new",
      "newId",
      "next",
      "nextSibling",
      "noFighters",
      "noWarp",
      "nodeType",
      "none",
      "normalize",
      "note",
      "notes",
      "now",
      "nukeInbound",
      "number",
      "nx",
      "ny",
      "nz",
      "object",
      "objectStore",
      "objective",
      "observatory",
      "observatoryDialog",
      "observatoryOpen",
      "observe",
      "observerAudio",
      "observerCinema",
      "observerClose",
      "observerCustom",
      "observerFramingClose",
      "observerFramingDirector",
      "observerFramingFleet",
      "observerLaunch",
      "observerNowPlaying",
      "observerPanelToggle",
      "observerPreview",
      "observerQuickStage",
      "observerReplay",
      "observerResult",
      "observerResultDetail",
      "observerResultError",
      "observerResultImage",
      "observerResultInspect",
      "observerResultNumbers",
      "observerResultPair",
      "observerResultStage",
      "observerResultTitle",
      "observerScene",
      "observerSceneCount",
      "observerSceneDescription",
      "observerSceneKind",
      "observerSceneTitle",
      "observerSceneWatch",
      "observerSeed",
      "observerSound",
      "observerStatus",
      "observerTab",
      "observerTitle",
      "observerWatchHint",
      "off",
      "offline",
      "offscreenUses",
      "offset",
      "offsets",
      "ok",
      "ol",
      "omega",
      "on",
      "onDeath",
      "onHit",
      "onabort",
      "onblocked",
      "onchange",
      "onclick",
      "oncomplete",
      "onended",
      "onerror",
      "online",
      "onmessage",
      "onmessageerror",
      "onsuccess",
      "onupgradeneeded",
      "opacity",
      "open",
      "optgroup",
      "option",
      "options",
      "orb",
      "orbitSide",
      "order",
      "orderBarrageRack",
      "organic",
      "orientation",
      "outcome",
      "output",
      "outputs",
      "overload",
      "owner",
      "ownerDocument",
      "ownerGen",
      "ownerId",
      "ownerX",
      "ownerY",
      "ox",
      "oy",
      "p",
      "padStart",
      "paid",
      "paint",
      "paintPart",
      "pair",
      "paletteFor",
      "pan",
      "pangle",
      "parentElement",
      "parse",
      "part",
      "partAt",
      "partCount",
      "partIndex",
      "partNet",
      "particle",
      "parts",
      "path",
      "pathLimit",
      "paths",
      "pause",
      "paused",
      "payload",
      "pd",
      "pdIntercepts",
      "pdRounds",
      "pellets",
      "pending",
      "penetrating",
      "penetrations",
      "perf",
      "periapsis",
      "period",
      "phase",
      "phaseTime",
      "phaseUntil",
      "phases",
      "physical",
      "physicalFloor",
      "pic",
      "pilot",
      "pilots",
      "pin",
      "pipeThrough",
      "pirates",
      "pixel",
      "placeBroodship",
      "placeRamDrones",
      "placeTender",
      "placeholder",
      "plane",
      "plasma",
      "plasmaCascade",
      "play",
      "plumes",
      "pods",
      "point",
      "pointVelocity",
      "pointerId",
      "pointercancel",
      "pointerdown",
      "pointerleave",
      "pointermove",
      "pointerup",
      "points",
      "polys",
      "pop",
      "pose",
      "position",
      "postMessage",
      "pow",
      "power",
      "powerFor",
      "powerLoss",
      "powerScale",
      "preferOffscreen",
      "preference",
      "preferences",
      "prepare",
      "prepend",
      "preset",
      "presetForRules",
      "presets",
      "pressure",
      "prevent",
      "preventDefault",
      "previous",
      "previousSprite",
      "priority",
      "prism",
      "problem",
      "production",
      "profile",
      "progress",
      "projectile",
      "projectiles",
      "propulsionCheck",
      "protected",
      "proximityBursts",
      "publication",
      "pulse",
      "puppet",
      "puppetSeconds",
      "puppets",
      "push",
      "put",
      "putImageData",
      "pvx",
      "pvy",
      "px",
      "py",
      "q",
      "quadraticCurveTo",
      "querySelector",
      "querySelectorAll",
      "queue",
      "r",
      "rack",
      "radius",
      "rail",
      "railShots",
      "railgun",
      "raised",
      "ramDrone",
      "ramDronesEnabled",
      "ramdrone",
      "ramp",
      "random",
      "randomUUID",
      "range",
      "rapid",
      "rating",
      "ratio",
      "raw",
      "reacquired",
      "reactor",
      "reactors",
      "readBounded",
      "readwrite",
      "ready",
      "reason",
      "reboot",
      "rebootUntil",
      "recentLosses",
      "recharging",
      "recipes",
      "recoil",
      "recoilTrain",
      "recommendedSpeed",
      "record",
      "recorder",
      "recover",
      "recovery",
      "rect",
      "rectDirect",
      "rects",
      "red",
      "redN",
      "redo",
      "reduce",
      "reduceMotion",
      "reducedFlash",
      "reducedMotion",
      "refit",
      "refundPower",
      "regen",
      "reinforce",
      "reinforceAttacker",
      "reinforceDefender",
      "reinforcementStatus",
      "reject",
      "relay",
      "releasePointerCapture",
      "released",
      "releases",
      "relic",
      "remaining",
      "remove",
      "removeAttribute",
      "removeBodies",
      "removeDecoy",
      "removeDrone",
      "removeEventListener",
      "removed",
      "renderData",
      "renderScene",
      "renderer",
      "rendererBadge",
      "rendererDetail",
      "rendererSelect",
      "rendererStatus",
      "rendition",
      "repair",
      "repairCredit",
      "repairDrones",
      "repairRange",
      "repairRatio",
      "repairSurviving",
      "repairTimer",
      "repaired",
      "repeat",
      "replace",
      "replaceChildren",
      "replaceWith",
      "report",
      "reportValidity",
      "requested",
      "requiemLash",
      "required",
      "reserve",
      "reserveMax",
      "resetPointerInput",
      "resetRounds",
      "resident",
      "residentRounds",
      "residentUploads",
      "residue",
      "residues",
      "resolve",
      "restLength",
      "restore",
      "restorePaused",
      "result",
      "retireBody",
      "retreating",
      "retry",
      "retryGPU",
      "return",
      "reverse",
      "revision",
      "revokeObjectURL",
      "ricochets",
      "right",
      "ring",
      "ripcord",
      "rocket",
      "role",
      "room",
      "roomAt",
      "roomCrew",
      "roomStatusRows",
      "roomView",
      "rooms",
      "root",
      "roster",
      "rotate",
      "rotation",
      "round",
      "rounds",
      "route",
      "routes",
      "row",
      "rows",
      "rules",
      "rx",
      "ry",
      "s",
      "sa",
      "sac",
      "sacrificialOvercharger",
      "safe",
      "safety",
      "salvage",
      "salvaged",
      "salvo",
      "sample",
      "saturn",
      "saucer",
      "save",
      "saveAvoided",
      "savedAt",
      "scale",
      "scanTick",
      "scars",
      "scene",
      "sciFi",
      "sciFiDecoy",
      "sciFiDrone",
      "scoped",
      "scram",
      "scrammed",
      "screen",
      "scroll",
      "scrollLeft",
      "scrollTop",
      "scythe",
      "seconds",
      "section",
      "seed",
      "seedHits",
      "seekerHits",
      "select",
      "selected",
      "selectedIndex",
      "sendConcord",
      "sendSite",
      "sender",
      "sensor",
      "serial",
      "set",
      "setAttribute",
      "setData",
      "setItem",
      "setLineDash",
      "setPointerCapture",
      "setProperty",
      "setRoomView",
      "setSafety",
      "setStance",
      "setTransform",
      "setValueAtTime",
      "settings",
      "setup",
      "severity",
      "shadow",
      "shakes",
      "shape",
      "shard",
      "shell",
      "shield",
      "shieldAt",
      "shieldBank",
      "shieldBanks",
      "shieldBlocked",
      "shieldBreaks",
      "shieldCap",
      "shieldCost",
      "shieldDelay",
      "shieldFocus",
      "shieldFraction",
      "shieldHits",
      "shieldIndex",
      "shieldMinimum",
      "shieldRegen",
      "shieldReserve",
      "shieldRx",
      "shieldRy",
      "shieldStatus",
      "shieldTotal",
      "shields",
      "shift",
      "shiftKey",
      "ship",
      "shipClass",
      "shipCrew",
      "shipCrewKind",
      "shipDetail",
      "shipHP",
      "shipId",
      "shipName",
      "shipOrder",
      "shipSystems",
      "ships",
      "shiptype",
      "shipyard",
      "shipyardDialog",
      "shipyardOpen",
      "shock",
      "short",
      "shot",
      "shotDown",
      "shots",
      "show",
      "showModal",
      "side",
      "sidebarSubtitle",
      "sidebarTitle",
      "siegeColumnEmitter",
      "siegeKineticTorpedo",
      "sign",
      "signal",
      "signature",
      "sim",
      "simulation",
      "simultaneous",
      "sin",
      "since",
      "sine",
      "site",
      "siteBenefit",
      "siteList",
      "siteSelect",
      "siteStatus",
      "size",
      "skipLearning",
      "slice",
      "small",
      "smallCraft",
      "solarTurbolance",
      "solution",
      "some",
      "sort",
      "soulLabel",
      "soulScope",
      "souls",
      "souls0",
      "soulsurge",
      "soulthiefBell",
      "sound",
      "source",
      "sourceGen",
      "sourceId",
      "space",
      "spaceButton",
      "span",
      "spare",
      "spark",
      "spawnDecoy",
      "spawnDrone",
      "spawnPuppet",
      "spear",
      "specs",
      "spectacle",
      "speed",
      "speedActual",
      "speedValue",
      "spent",
      "spentHulks",
      "spinalMassDriver",
      "spine",
      "splice",
      "split",
      "sporehost",
      "spread",
      "sprite",
      "sprites",
      "sqrt",
      "squadrons",
      "src",
      "stances",
      "star",
      "start",
      "started",
      "startsWith",
      "state",
      "states",
      "stats",
      "status",
      "statusRows",
      "stingDartCannon",
      "stitch",
      "stop",
      "stopImmediatePropagation",
      "stopPropagation",
      "storm",
      "stormglass",
      "stormseed",
      "stream",
      "strength",
      "strikes",
      "string",
      "stringify",
      "stripe",
      "stroke",
      "strokeRect",
      "strokeStyle",
      "strong",
      "structure",
      "studio",
      "studioAdd",
      "studioAddTeam",
      "studioBackup",
      "studioBattle",
      "studioClass",
      "studioClose",
      "studioCopy",
      "studioCount",
      "studioDescription",
      "studioDesign",
      "studioDestruction",
      "studioDialog",
      "studioDistance",
      "studioEdit",
      "studioEngine",
      "studioExport",
      "studioExportScene",
      "studioFaction",
      "studioFactions",
      "studioFlight",
      "studioFormation",
      "studioHazardShip",
      "studioHazardStatus",
      "studioHull",
      "studioIdentity",
      "studioImport",
      "studioImportFile",
      "studioImportScene",
      "studioLaunch",
      "studioLoadScene",
      "studioLoadShowcase",
      "studioMilitia",
      "studioMilitiaSide",
      "studioMilitiaToggle",
      "studioName",
      "studioNew",
      "studioNotice",
      "studioOpen",
      "studioOpenSpace",
      "studioOpponent",
      "studioOpponentClass",
      "studioPeriod",
      "studioProduction",
      "studioRecover",
      "studioReducedFlash",
      "studioRematch",
      "studioResults",
      "studioRetry",
      "studioReturn",
      "studioRoster",
      "studioSafety",
      "studioSaveScene",
      "studioSceneFile",
      "studioScenes",
      "studioScram",
      "studioSeed",
      "studioShowcase",
      "studioShowcaseHint",
      "studioSlowdown",
      "studioStart",
      "studioTab",
      "studioTeam",
      "studioTeam0",
      "studioTeam1",
      "studioTeams",
      "studioTitle",
      "studioTray",
      "studioTrialSeed",
      "studioTrialStart",
      "studioTrials",
      "studioTrim",
      "studioUseRoster",
      "studioWatchTrial",
      "studioWaves",
      "style",
      "subarray",
      "submit",
      "subtitle",
      "summary",
      "supply",
      "supported",
      "supports",
      "surge",
      "surgeDamage",
      "surgeRadius",
      "svg",
      "sweep",
      "sx",
      "sy",
      "synod",
      "system",
      "systemId",
      "systemRouteInfo",
      "systemStrip",
      "systemTab",
      "systems",
      "t",
      "tab",
      "tabIndex",
      "tactical",
      "tag",
      "tagName",
      "target",
      "targetId",
      "taskforce",
      "td",
      "team",
      "teams",
      "tendon",
      "tendonHarpoon",
      "tendons",
      "tension",
      "tensions",
      "terminal",
      "terminals",
      "terminate",
      "terrain",
      "terranRefitNote",
      "terranRefitTitle",
      "terranStats",
      "test",
      "tether",
      "tetherDrainPerSecond",
      "tetherSeconds",
      "tethers",
      "text",
      "textAlign",
      "textBaseline",
      "textContent",
      "theme",
      "then",
      "thermal",
      "throttle",
      "throttles",
      "throwIfAborted",
      "thrust",
      "thruster",
      "tick",
      "tidal",
      "tidalYoke",
      "time",
      "timeFactor",
      "timeline",
      "timer",
      "timescale",
      "tint",
      "titheEnergy",
      "title",
      "to",
      "toDataURL",
      "toFixed",
      "toLocaleString",
      "toLowerCase",
      "toString",
      "toUpperCase",
      "toast",
      "toggle",
      "top",
      "topology",
      "torpedo",
      "total",
      "totalHP",
      "tr",
      "tractorConduit",
      "tractorLinks",
      "tractorSeconds",
      "tractors",
      "trail",
      "transaction",
      "transform",
      "transit",
      "transitDetail",
      "translate",
      "travel",
      "trial",
      "trials",
      "triangle",
      "trim",
      "true",
      "turn",
      "turret",
      "turrets",
      "twin",
      "tx",
      "ty",
      "type",
      "tz",
      "unassigned",
      "undefined",
      "undo",
      "unshift",
      "until",
      "update",
      "updateMount",
      "uploadResidentRounds",
      "uranus",
      "uxV2",
      "v",
      "v2",
      "v2Agile",
      "v2Attacker",
      "v2BattleState",
      "v2Bookmark",
      "v2BookmarkName",
      "v2Bookmarks",
      "v2BriefDetail",
      "v2Briefing",
      "v2CancelImport",
      "v2Close",
      "v2Concord",
      "v2Contributors",
      "v2Defender",
      "v2DeletePreset",
      "v2Diagnostics",
      "v2Dialog",
      "v2Engaged",
      "v2Export",
      "v2Faction",
      "v2Flight",
      "v2Held",
      "v2Hull",
      "v2Import",
      "v2MobileActions",
      "v2Objective",
      "v2OpenSpace",
      "v2Panel",
      "v2PilotLabel",
      "v2Pilots",
      "v2Preset",
      "v2PresetName",
      "v2Production",
      "v2RandomSeed",
      "v2SaveBattle",
      "v2SaveName",
      "v2SavePreset",
      "v2SavedList",
      "v2Seed",
      "v2Setup",
      "v2Swap",
      "v2Tab",
      "v2Theme",
      "v2Title",
      "v2Units",
      "v2UsePreset",
      "v2Wave0",
      "v2Wave1",
      "v2Wings",
      "v2WorkStatus",
      "v2Workspace",
      "v3",
      "valid",
      "validate",
      "validateAll",
      "validateConfiguration",
      "validateMount",
      "validateSnapshot",
      "value",
      "values",
      "variantsFor",
      "vectorBrake",
      "velocityEvents",
      "ventPanel",
      "vents",
      "venus",
      "version",
      "vesselName",
      "veyra",
      "veyraDisc",
      "vf",
      "view",
      "viewBox",
      "viewingSpeed",
      "visibilitychange",
      "visible",
      "visitCamera",
      "visual",
      "volume",
      "vox",
      "voxelBytes",
      "vx",
      "vy",
      "w",
      "wait",
      "wall",
      "warStage",
      "warWave",
      "wardDissipated",
      "warning",
      "warnings",
      "warp",
      "warps",
      "watch",
      "watchAlienFlag",
      "watchDirector",
      "watchHumanFlag",
      "weapon",
      "weaponFeel",
      "weaponInfo",
      "weapons",
      "webgpu",
      "wedge",
      "wheel",
      "width",
      "widths",
      "window",
      "wingBalanceStats",
      "winner",
      "workerSource",
      "world",
      "worldToScreen",
      "wreck",
      "wreckEligible",
      "wrecks",
      "x",
      "x0",
      "x1",
      "xenohive",
      "xmin",
      "xray",
      "y",
      "y0",
      "y1",
      "yardCanvas",
      "yardCategories",
      "yardChecks",
      "yardClass",
      "yardClose",
      "yardConnection",
      "yardCount",
      "yardCursor",
      "yardDeploy",
      "yardDetails",
      "yardErase",
      "yardExport",
      "yardFaction",
      "yardFailureNote",
      "yardFit",
      "yardGridApply",
      "yardGridCancel",
      "yardGridError",
      "yardGridSize",
      "yardGridTitle",
      "yardHazards",
      "yardHeight",
      "yardHideDetails",
      "yardHull",
      "yardImport",
      "yardImportFile",
      "yardInspect",
      "yardLibraryCancel",
      "yardLibraryRecoverStorage",
      "yardLibrarySelect",
      "yardLibraryStorageMessage",
      "yardLibraryStorageStatus",
      "yardLibraryTitle",
      "yardLibraryUse",
      "yardLivingView",
      "yardLoad",
      "yardMirror",
      "yardName",
      "yardNew",
      "yardNotice",
      "yardPaint",
      "yardPartCount",
      "yardPartDetail",
      "yardPartHull",
      "yardPartMass",
      "yardPartName",
      "yardPartOrientation",
      "yardPartPower",
      "yardPartPreview",
      "yardPartSize",
      "yardParts",
      "yardRecoverStorage",
      "yardRedo",
      "yardRotate",
      "yardSave",
      "yardSide",
      "yardStartFleet",
      "yardStorageMessage",
      "yardStorageStatus",
      "yardSystems",
      "yardTest",
      "yardTitle",
      "yardUndo",
      "yardValid",
      "yardWarnings",
      "yardWidth",
      "yardZoomIn",
      "yardZoomOut",
      "yardZoomValue",
      "ymin",
      "yokes",
      "z",
      "zmin",
      "zone",
      "zoom",
      "zoomValue",
      "zoomrange"
    ]
  };

  // engine/transport/frame-packet.ts
  var typed = {
    Uint8Array,
    Uint8ClampedArray,
    Int8Array,
    Uint16Array,
    Int16Array,
    Uint32Array,
    Int32Array,
    Float32Array,
    Float64Array
  };
  var stableKeys = /* @__PURE__ */ new Set(["d", "weapon", "blueprint", "initial", "axes", "indices", "cells"]);
  var ignored = /* @__PURE__ */ new Set(["sprite", "__packed", "canvas", "pic", "pristineSprite", "view", "spare", "contactProxy"]);
  var roundFields = new Set("x y px py vx vy ivx ivy team source damage kind age fuse maxAge color weapon r blastRadius fragment fighterRound trail guided path pd extraWeapon ramDrone biter ancientSpear veyraDisc orbitSide exotic sciFi sporehost conclave physical mass warp transit _impactId _gen _gone _intercepted velocityEvents lastVelocityReason".split(" "));
  var actorFields = new Set(actor_fields_default.fields);
  function fields(object, presentationOnly) {
    if (presentationOnly && object.model && object.d && Number.isSafeInteger(object.id) && typeof object.alive === "boolean") return Object.keys(object).filter((k) => actorFields.has(k));
    if (typeof object.kind === "string" && typeof object.damage === "number" && typeof object.vx === "number") return [...roundFields].filter((k) => own(object, k));
    if (object.initial && Array.isArray(object.health) && Array.isArray(object.mounts) && object.routes) return Object.keys(object).filter((k) => k !== "routes");
    return Object.keys(object);
  }
  var own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  function encoder({ omitUndefined = false, generation = 1, presentationOnly = false, numericCache = false } = {}) {
    let identities = /* @__PURE__ */ new WeakMap(), nodes = /* @__PURE__ */ new Map(), next = 1, frame = 0, keySerial = 0, rootId = 0, nextColumn = 1, lastBytes = 32768;
    const keys = /* @__PURE__ */ new Map(), pool = [], work = [];
    let stamps = /* @__PURE__ */ new WeakMap();
    let created = [], sets = [], deleted = [], removed = [], dictionary = [], transfers = [], bindings = [];
    const freeColumns = [], retiredColumns = [];
    let buffer = new ArrayBuffer(32768), numbers = new Float64Array(buffer), count = 0, fieldsRead = 0;
    function recycle(value2) {
      if (value2 instanceof ArrayBuffer && value2.byteLength && pool.length < 3) pool.push(value2);
    }
    function reset() {
      identities = /* @__PURE__ */ new WeakMap();
      nodes = /* @__PURE__ */ new Map();
      stamps = /* @__PURE__ */ new WeakMap();
      next = 1;
      frame = 0;
      keySerial = 0;
      rootId = 0;
      nextColumn = 1;
      lastBytes = 32768;
      freeColumns.length = 0;
      retiredColumns.length = 0;
      keys.clear();
      pool.length = 0;
      work.length = 0;
      created = [];
      sets = [];
      deleted = [];
      removed = [];
      dictionary = [];
      transfers = [];
      bindings = [];
      buffer = new ArrayBuffer(0);
      numbers = new Float64Array(buffer);
      count = 0;
      fieldsRead = 0;
      generation++;
    }
    function stamp(object, revision) {
      stamps.set(object, revision);
      const row = identities.get(object);
      if (row) {
        row.stamped = true;
        row.stable = true;
        row.nextStamp = revision;
      }
    }
    function key(k) {
      if (/^(0|[1-9]\d*)$/.test(k)) return -Number(k) - 1;
      let id = keys.get(k);
      if (id === void 0) {
        id = ++keySerial;
        keys.set(k, id);
        dictionary.push([id, k]);
      }
      return id;
    }
    function numeric(row, k, value2, column = 0) {
      if (!column) {
        column = freeColumns.pop() ?? nextColumn++;
        bindings.push([column, row.id, typeof k === "number" ? k : key(k)]);
        row.bindings.push(column);
      }
      reserve(2);
      numbers[count++] = column;
      numbers[count++] = value2;
      return column;
    }
    function reserve(size) {
      if (count + size > numbers.length) {
        const larger = new Float64Array(Math.max(count + size, 4096, numbers.length * 2));
        larger.set(numbers.subarray(0, count));
        buffer = larger.buffer;
        numbers = larger;
      }
    }
    function release(id) {
      const row = nodes.get(id);
      if (!row) return;
      row.refs--;
      if (row.stable && row.refs === 0) {
        nodes.delete(id);
        removed.push(id);
        for (const column of row.bindings) retiredColumns.push(column);
        for (const child of row.edges.values()) release(child);
      }
    }
    function edge(row, k, id) {
      const old = row.edges.get(k);
      if (old === id) return;
      const child = nodes.get(id);
      if (child) child.refs++;
      row.edges.set(k, id);
      if (old !== void 0) release(old);
    }
    function clearEdge(row, k) {
      const old = row.edges.get(k);
      if (old !== void 0) {
        row.edges.delete(k);
        release(old);
      }
    }
    function reference(value2, stable = false, refresh = false, shell = false) {
      let refreshDescendants = refresh;
      const sourceGeneration = value2._gen ?? value2._impactId;
      let row = identities.get(value2);
      if (row && (!nodes.has(row.id) || row.sourceGeneration !== sourceGeneration)) row = void 0;
      if (!row) {
        const source = value2, kind = ArrayBuffer.isView(value2) ? value2.constructor.name : Array.isArray(value2) ? "array" : value2 instanceof Map ? "map" : value2 instanceof Set ? "set" : "object";
        const volume = !!source.top && !!source.hp && !!source.mat && Number.isFinite(source.version);
        const stamped = stamps.has(value2);
        row = { id: next++, source, kind, stable: (stable || stamped) && !volume, volume, revision: void 0, seen: 0, refs: 0, fields: /* @__PURE__ */ new Map(), edges: /* @__PURE__ */ new Map(), shell: shell && kind === "array", shellLength: source.length, sourceGeneration, stamped, nextStamp: stamps.get(value2), bindings: [] };
        identities.set(value2, row);
        nodes.set(row.id, row);
        if (typed[kind]) {
          const array = value2;
          const copy = array.slice();
          row.bytes = array.slice();
          created.push([row.id, kind, array.length, copy.buffer]);
          transfers.push(copy.buffer);
          row.seen = frame;
          row.refreshedFrame = frame;
          return row.id;
        }
        created.push([row.id, kind]);
        refresh = true;
      }
      if (row.stamped && !Object.is(row.stamp, row.nextStamp)) {
        refresh = true;
        refreshDescendants = true;
        row.stamp = row.nextStamp;
      }
      if (row.seen === frame && (!refresh || row.refreshedFrame === frame)) return row.id;
      if (row.shell && row.seen && !refresh && row.source.length === row.shellLength) {
        let changed = false;
        for (const [k, id] of row.edges) {
          const child = nodes.get(id), current = row.source[k];
          if (!child || child.source !== current) {
            changed = true;
            break;
          }
        }
        if (!changed) {
          row.seen = frame;
          for (const id of row.edges.values()) {
            const child = nodes.get(id);
            if (child) reference(child.source);
          }
          return row.id;
        }
      }
      if (row.stable && row.seen && !refresh) return row.id;
      if (row.volume && row.revision === row.source.version) {
        row.seen = frame;
        return row.id;
      }
      if (row.seen !== frame || refresh) {
        row.seen = frame;
        if (refreshDescendants) row.refresh = true;
        if (row.queuedFrame !== frame) {
          row.queuedFrame = frame;
          work.push(row);
        }
      }
      return row.id;
    }
    function value(v, row, k, stable = false, refresh = false) {
      if (v === void 0) {
        clearEdge(row, k);
        return ["u"];
      }
      if (v === null || typeof v !== "object") {
        clearEdge(row, k);
        return v;
      }
      const id = reference(v, stable, refresh);
      edge(row, k, id);
      return ["r", id];
    }
    function scan(row) {
      const object = row.source, refresh = row.refresh || row.volume && row.revision !== object.version;
      row.refresh = false;
      row.queuedFrame = 0;
      if (refresh) row.refreshedFrame = frame;
      if (row.volume) row.revision = object.version;
      if (row.shell) row.shellLength = object.length;
      if (typed[row.kind]) {
        const array = object, bytes = row.bytes;
        let block = -1, changed = 0;
        for (let i = 0; i < array.length; i++) {
          const v = array[i];
          if (!Object.is(v, bytes[i])) {
            if (block < 0) {
              reserve(2);
              block = count;
              numbers[count++] = -row.id;
              numbers[count++] = 0;
            }
            reserve(2);
            numbers[count++] = i;
            numbers[count++] = v;
            bytes[i] = v;
            changed++;
          }
        }
        if (block >= 0) numbers[block + 1] = changed;
        return;
      }
      if (row.kind === "map" || row.kind === "set") {
        const entries = [];
        let index = 0;
        if (row.kind === "map") for (const [k, v] of object) {
          entries.push([value(k, row, "k" + index, row.stable, refresh), value(v, row, "v" + index, row.stable, refresh)]);
          index++;
        }
        else for (const v of object) {
          entries.push(value(v, row, "v" + index, row.stable, refresh));
          index++;
        }
        for (const k of row.edges.keys()) if (Number(k.slice(1)) >= index) clearEdge(row, k);
        const signature = JSON.stringify(entries);
        if (row.fields.get("entries") !== signature) {
          sets.push([row.id, 0, entries]);
          row.fields.set("entries", signature);
        }
        return;
      }
      const properties = fields(object, presentationOnly);
      if (row.kind === "array") properties.push("length");
      let layout = row.layout;
      if (!layout || layout.keys.length !== properties.length || properties.some((k, i) => k !== layout?.keys[i])) {
        const previous = layout, old = new Map(previous?.keys.map((k, i) => [k, i]));
        layout = { keys: properties, codes: properties.map(key), values: new Array(properties.length), present: new Array(properties.length).fill(false), columns: row.stable ? [] : new Array(properties.length).fill(0), numeric: numericCache ? new Float64Array(properties.length) : void 0, types: numericCache ? new Uint8Array(properties.length) : void 0 };
        for (let i = 0; i < properties.length; i++) {
          const k = properties[i], prior = old.get(k);
          if (prior !== void 0 && previous) {
            layout.values[i] = previous.values[prior];
            layout.present[i] = previous.present[prior];
            if (layout.numeric && layout.types && previous.numeric && previous.types) {
              layout.numeric[i] = previous.numeric[prior];
              layout.types[i] = previous.types[prior];
            }
            if (!row.stable) layout.columns[i] = previous.columns[prior] || 0;
          } else if (!row.stable) layout.columns[i] = row.spareColumns?.get(k) || 0;
        }
        if (previous) for (let i = 0; i < previous.keys.length; i++) {
          const k = previous.keys[i];
          if (k !== "length" && !own(object, k)) {
            deleted.push([row.id, key(k)]);
            clearEdge(row, k);
            const column = previous.columns[i];
            if (column) (row.spareColumns ??= /* @__PURE__ */ new Map()).set(k, column);
          }
        }
        row.layout = layout;
      }
      for (let slot = 0; slot < properties.length; slot++) {
        const k = layout.keys[slot];
        if (ignored.has(k)) continue;
        const v = object[k], wasNumeric = layout.types?.[slot] === 1, previous = wasNumeric ? layout.numeric?.[slot] : layout.values[slot], present = layout.present[slot], code = layout.codes[slot];
        fieldsRead++;
        if (layout.numeric && layout.types && typeof v === "number") {
          if (!wasNumeric || !Object.is(layout.numeric[slot], v) || !present) {
            if (!wasNumeric && previous && typeof previous === "object") clearEdge(row, k);
            if (!row.stable) layout.columns[slot] = numeric(row, code, v, layout.columns[slot]);
            else sets.push([row.id, code, v]);
            layout.numeric[slot] = v;
            layout.values[slot] = void 0;
            layout.types[slot] = 1;
            layout.present[slot] = true;
          }
          continue;
        }
        if (wasNumeric) {
          layout.types[slot] = 0;
          layout.values[slot] = previous;
        }
        if (omitUndefined && v === void 0 || typeof v === "function" || typeof v === "symbol" || v && typeof v.getContext === "function") {
          if (present) {
            deleted.push([row.id, code]);
            layout.present[slot] = false;
            layout.values[slot] = void 0;
            clearEdge(row, k);
          }
          continue;
        }
        if (v && typeof v === "object") {
          if (k === "health" && Array.isArray(object.mounts) && object.initial && Number.isInteger(object.revision)) stamp(v, object.revision);
          const stable = row.stable || row.volume || stableKeys.has(k) || k === "health" && (Array.isArray(object.mounts) && !!object.initial && Number.isInteger(object.revision) || Array.isArray(object.cells));
          const id = reference(v, stable, refresh && !stableKeys.has(k), k === "mounts" && !!object.initial), previousId = row.edges.get(k);
          edge(row, k, id);
          if (previous !== v || !present || previousId !== id) {
            sets.push([row.id, code, ["r", id]]);
            layout.values[slot] = v;
            layout.present[slot] = true;
          }
        } else {
          if (!Object.is(previous, v) || !present) {
            if (previous && typeof previous === "object") clearEdge(row, k);
            if (typeof v === "number" && !row.stable) layout.columns[slot] = numeric(row, code, v, layout.columns[slot]);
            else sets.push([row.id, code, v === void 0 ? ["u"] : v]);
            layout.values[slot] = v;
            layout.present[slot] = true;
          }
        }
      }
    }
    function encode(object) {
      frame++;
      created = [];
      sets = [];
      deleted = [];
      removed = [];
      dictionary = [];
      transfers = [];
      bindings = [];
      count = 0;
      fieldsRead = 0;
      work.length = 0;
      buffer = pool.pop() ?? new ArrayBuffer(lastBytes);
      if (buffer.byteLength > Math.max(131072, lastBytes * 4)) buffer = new ArrayBuffer(lastBytes);
      numbers = new Float64Array(buffer);
      const id = reference(object);
      if (rootId !== id) {
        nodes.get(id).refs++;
        if (rootId) release(rootId);
        rootId = id;
      }
      for (let i = 0; i < work.length; i++) scan(work[i]);
      const dead = [];
      for (const row of nodes.values()) if (!row.stable && row.seen !== frame) dead.push(row);
      for (const row of dead) {
        if (!nodes.delete(row.id)) continue;
        removed.push(row.id);
        for (const column of row.bindings) retiredColumns.push(column);
        for (const child of row.edges.values()) release(child);
      }
      for (const column of retiredColumns) freeColumns.push(column);
      retiredColumns.length = 0;
      lastBytes = Math.max(32768, 2 ** Math.ceil(Math.log2(Math.max(1, count * 8))));
      const packet = { version: 3, generation, frame, root: rootId, created, sets, deleted, removed, dictionary, bindings, numbers: buffer, count };
      return { packet, transfer: [buffer, ...transfers] };
    }
    function diagnostic() {
      const groups = /* @__PURE__ */ new Map();
      for (const row of work) {
        const keys2 = row.layout?.keys || [], shape = row.kind + ":" + keys2.slice(0, 8).join(","), g = groups.get(shape) || { count: 0, fields: 0, example: keys2.slice(0, 30) };
        g.count++;
        g.fields += keys2.length;
        groups.set(shape, g);
      }
      return [...groups].map(([shape, row]) => ({ shape, ...row })).sort((a, b) => b.fields - a.fields).slice(0, 30);
    }
    return { encode, recycle, reset, stamp, diagnostic, status: () => ({ version: 3, projection: presentationOnly ? "presentation-v1" : "compatibility", numericCache, generation, nodes: nodes.size, keys: keys.size, buffers: pool.length, fieldsRead, scalarColumns: nextColumn - 1, freeColumns: freeColumns.length, numericBytes: count * 8 }) };
  }
  function decoder() {
    let nodes = /* @__PURE__ */ new Map(), keys = /* @__PURE__ */ new Map(), generation = 0, frame = 0;
    const targets = [], properties = [], owners2 = /* @__PURE__ */ new Map();
    function reset() {
      nodes.clear();
      keys.clear();
      targets.length = 0;
      properties.length = 0;
      owners2.clear();
      generation = 0;
      frame = 0;
    }
    const key = (k) => k < 0 ? String(-k - 1) : keys.get(k);
    function value(v) {
      if (Array.isArray(v) && v[0] === "r") {
        if (!nodes.has(v[1])) throw Error("Unknown presentation reference.");
        return nodes.get(v[1]);
      }
      return Array.isArray(v) && v[0] === "u" ? void 0 : v;
    }
    function apply(packet) {
      if (packet.version !== 2 && packet.version !== 3) throw Error("Unsupported presentation packet.");
      if (packet.generation !== generation) {
        if (packet.frame !== 1) throw Error("Missing first presentation packet.");
        reset();
        generation = packet.generation;
      }
      if (packet.frame !== frame + 1) throw Error("Presentation packets must be applied in order.");
      frame = packet.frame;
      for (const [id, name] of packet.dictionary) keys.set(id, name);
      for (const row of packet.created) {
        const [id, kind, length, buffer] = row;
        if (nodes.has(id)) throw Error("Duplicate presentation identity.");
        const type = typed[kind];
        nodes.set(id, type ? new type(buffer, 0, length) : kind === "array" ? [] : kind === "map" ? /* @__PURE__ */ new Map() : kind === "set" ? /* @__PURE__ */ new Set() : {});
      }
      for (const [id, k, v] of packet.sets) {
        const object = nodes.get(id);
        if (k === 0) {
          object.clear();
          for (const entry of v) if (object instanceof Map) {
            const pair = entry;
            object.set(value(pair[0]), value(pair[1]));
          } else object.add(value(entry));
        } else object[key(k)] = value(v);
      }
      for (const [column, id, k] of packet.bindings) {
        targets[column] = nodes.get(id);
        properties[column] = k < 0 ? -k - 1 : keys.get(k);
        let list = owners2.get(id);
        if (!list) {
          list = [];
          owners2.set(id, list);
        }
        list.push(column);
      }
      const numbers = new Float64Array(packet.numbers);
      if (!Number.isSafeInteger(packet.count) || packet.count < 0 || packet.count % 2 || packet.count > numbers.length) throw Error("Invalid presentation numeric payload.");
      for (let i = 0; i < packet.count; i += 2) {
        const token = numbers[i];
        if (token < 0) {
          const object2 = nodes.get(-token), changed = numbers[i + 1];
          if (packet.version !== 3 || !object2 || !ArrayBuffer.isView(object2) || !Number.isSafeInteger(changed) || changed < 0 || i + 2 + changed * 2 > packet.count) throw Error("Invalid sparse material block.");
          const array = object2;
          for (let n = 0; n < changed; n++) {
            const index = numbers[i + 2 + n * 2];
            if (!Number.isSafeInteger(index) || index < 0 || index >= array.length) throw Error("Invalid sparse material index.");
            array[index] = numbers[i + 3 + n * 2];
          }
          i += changed * 2;
          continue;
        }
        const object = targets[token], k = properties[token];
        if (!object || k === void 0) throw Error("Unknown numeric column.");
        object[k] = numbers[i + 1];
        if (k === "version" && object.top) object.dirty = true;
      }
      for (const [id, k] of packet.deleted) {
        const object = nodes.get(id);
        if (object) delete object[key(k)];
      }
      for (const id of packet.removed) {
        nodes.delete(id);
        for (const column of owners2.get(id) || []) {
          targets[column] = void 0;
          properties[column] = void 0;
        }
        owners2.delete(id);
      }
      return nodes.get(packet.root);
    }
    return { apply, reset, status: () => ({ version: 3, generation, frame, nodes: nodes.size, keys: keys.size, scalarColumns: targets.length }) };
  }

  // engine/contracts.ts
  function battleRules(input) {
    const format = input.format ?? 3;
    if (format !== 1 && format !== 2 && format !== 3) throw Error("Unsupported battle rules format.");
    if (format !== 3) {
      const result2 = { ...input, format };
      delete result2.fleetWarfare;
      return result2;
    }
    const stances = input.stances ?? ["balanced", "balanced"];
    if (!Array.isArray(stances) || stances.length !== 2 || stances.some((s) => !["balanced", "aggressive", "defensive"].includes(s))) throw Error("Invalid fleet stances.");
    const result = { ...input, format, effects: "effects-v4", fleetWarfare: "fleet-warfare-v1", stances };
    delete result.hullEndurance;
    return result;
  }

  // engine/diagnostics.ts
  var Diagnostics = class {
    constructor(capacity = 4096) {
      this.capacity = capacity;
    }
    capacity;
    enabled = false;
    rings = /* @__PURE__ */ new Map();
    enable(on = true) {
      this.enabled = on;
      if (on) this.rings.clear();
      return on;
    }
    record(name, value) {
      if (!this.enabled || !Number.isFinite(value)) return;
      let ring = this.rings.get(name);
      if (!ring) {
        ring = { data: new Float64Array(this.capacity), cursor: 0, count: 0, total: 0 };
        this.rings.set(name, ring);
      }
      ring.data[ring.cursor] = value;
      ring.cursor = (ring.cursor + 1) % this.capacity;
      ring.count++;
      ring.total += value;
    }
    snapshot() {
      return Object.fromEntries([...this.rings].map(([name, r]) => {
        const count = Math.min(r.count, this.capacity), values = Array.from(r.data.subarray(0, count)).sort((a, b) => a - b), at = (p) => values[Math.min(count - 1, Math.ceil(count * p) - 1)] ?? null;
        return [name, { count: r.count, retained: count, mean: r.total / r.count, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: values.at(-1) ?? null }];
      }));
    }
    drain() {
      const result = Object.fromEntries([...this.rings].map(([name, r]) => {
        const count = Math.min(r.count, this.capacity), values = [];
        for (let i = 0; i < count; i++) values.push(r.data[(r.cursor - count + i + this.capacity) % this.capacity]);
        return [name, { values, count: r.count, truncated: r.count > this.capacity }];
      }));
      this.rings.clear();
      return result;
    }
  };

  // engine/ordered-store.ts
  var OrderedStore = class {
    slots = [];
    generations = [];
    free = [];
    order = [];
    serial = 0;
    ids = /* @__PURE__ */ new WeakMap();
    add(value) {
      const existing = this.ids.get(value);
      if (existing && this.get(existing) === value) return existing;
      const id = this.free.pop() ?? this.slots.length, generation = ++this.serial;
      const handle = { id, generation };
      this.slots[id] = value;
      this.generations[id] = generation;
      this.order.push(handle);
      this.ids.set(value, handle);
      return handle;
    }
    get(handle) {
      return this.generations[handle.id] === handle.generation ? this.slots[handle.id] : void 0;
    }
    remove(handle) {
      if (!this.get(handle)) return false;
      this.slots[handle.id] = void 0;
      this.free.push(handle.id);
      return true;
    }
    compact() {
      let n = 0;
      for (const handle of this.order) if (this.get(handle) !== void 0) this.order[n++] = handle;
      this.order.length = n;
    }
    forEach(fn) {
      for (const handle of this.order) {
        const value = this.get(handle);
        if (value !== void 0) fn(value, handle);
      }
    }
    clear() {
      this.slots.length = 0;
      this.generations.length = 0;
      this.free.length = 0;
      this.order.length = 0;
    }
  };

  // engine/simulation/kernel.js
  function createKernel(host) {
    if (!host?.api || !host.control || !host.surface || !host.storage) throw Error("A simulation host requires API, controls, surfaces and storage.");
    const CustomEvent = host.Event || class {
      constructor(type, options2) {
        this.type = type;
        this.detail = options2?.detail;
      }
    };
    const window = globalThis, location = { search: host.search || "" }, localStorage = host.storage, matchMedia = () => ({ matches: host.reducedMotion === true });
    const root = host.api;
    const $ = host.control;
    const canvas = host.surface(1e3, 660);
    let simulationBridge = null;
    let simulationApplying = false;
    let fleetTickOpen = false;
    let fleetDamageCommit = false;
    const publishedPowers = /* @__PURE__ */ new WeakMap();
    let publishedFleet = null;
    let fleetPlanPublication = null;
    let fleetPlanPublicationKey = null;
    function routeSimulationAction(name, args) {
      return simulationBridge?.active && !simulationApplying ? simulationBridge.command(name, Array.from(args)) : null;
    }
    const V2Core = window.VF2Core;
    const V2Assets = window.VF2Assets;
    const Components = window.VFComponents;
    const Pacing = window.VFBattlePacing;
    const Combat = window.VFCombatRefinement;
    const Veyra = window.VFVeyra;
    const Frontline = window.VFFrontline;
    const DamagePresentation = window.VFDamagePresentation;
    const Teamwork = window.VFTeamwork;
    let gameEdition = "v3";
    let battleSeed = null;
    let v2WingIndex = null;
    let v2MachineIndex = null;
    let thrusterPhysics = true;
    let battlePacing = true;
    let warshipCombat = true;
    let frontlineCommitment = true;
    let frontlineNavigationCache = null;
    let doctrineCommitment = true;
    let doctrineNavigationCache = null;
    let teamworkCommitment = true;
    let teamworkNavigationCache = null;
    let damagePresentation = true;
    let armamentRefit = true;
    let compactFighters = true;
    const Visual = window.VFCombatPresentation;
    let refinedFlight = false;
    let combatPresentation = true;
    const livingDefault = !new URLSearchParams(location.search).has("legacy");
    const FleetBalance = window.VFFleetBalance;
    const LayeredDamage = window.VFLayeredDamage;
    const fleetDefault = livingDefault && !new URLSearchParams(location.search).has("clean");
    let fleetWarfareEnabled = fleetDefault;
    let fleetStances = ["balanced", "balanced"];
    const committedFleetEvents = [];
    let fleetEventSerial = 0;
    const fleetPlanner = window.VFFleetTactics.create({ weapon: (s, kit) => {
      const rated = FleetBalance.weapon(s.type, kit);
      return { ...rated, damage: rated.damage * FleetBalance.damageScale(rated.kind, s.type) };
    } });
    const fleetStats = { hits: 0, armorStops: 0, penetrations: 0, absorbedEnergy: 0, spallEnergy: 0, blastEnergy: 0, blastAllocated: 0 };
    const WeaponFeel = window.VFWeaponFeel;
    const combatSamples = WeaponFeel.presentation();
    const mountSamples = /* @__PURE__ */ new WeakMap();
    let weaponFeelEnabled = livingDefault;
    let enduranceEnabled = livingDefault && !fleetDefault;
    let cleanVisuals = livingDefault;
    const damageSamples = /* @__PURE__ */ new WeakMap();
    function contactPresentationTime() {
      return sim - DT + (impactTickOpen && impactCurProj && impactCurSeg ? impactCurSeg.end : DT);
    }
    function sampleMount(m) {
      if (!cleanVisuals) return;
      let row = mountSamples.get(m);
      if (!row) {
        row = { time: sim, angle: m.angle };
        mountSamples.set(m, row);
      } else if (row.time !== sim) {
        row.time = sim;
        row.angle = m.angle;
      }
    }
    let birthMuzzles = /* @__PURE__ */ new WeakMap();
    function shotAnchor(s, m, pose, length, offset, kind) {
      if (!cleanVisuals) return;
      sampleMount(m);
      const c = Math.cos(s.angle), a = Math.sin(s.angle), dx = pose.x - s.x, dy = pose.y - s.y;
      return { owner: s, mount: m, sample: mountSamples.get(m), center: { x: dx * c + dy * a, y: -dx * a + dy * c }, length, offset, kind, time: sim };
    }
    const beamSamples = /* @__PURE__ */ new WeakMap();
    function rememberBeam(m, e) {
      if (!cleanVisuals) return;
      const row = beamSamples.get(m);
      if (!e) {
        if (row) row.released = sim - DT;
        return;
      }
      beamSamples.set(m, { previous: row?.current, current: e, started: row?.released === void 0 ? row?.started ?? sim - DT : sim - DT });
    }
    let rigidEnabled = livingDefault;
    let routedEnabled = livingDefault;
    let rigidRuntime = null;
    let rigidWorld = null;
    const routed = window.VFShipSystems.create(Components, { refreshPowerOnDamage: () => fleetWarfareEnabled, livePower: (b) => fleetWarfareEnabled && b.alive, published: (b) => publishedPowers.get(b), capacityScale: (b) => fleetWarfareEnabled ? FleetBalance.profiles[b.type]?.energyCapacity || 1 : 1, hull: hullData, ammoStores: (b) => b.catastrophe?.magazines || [], reactorScale(b, i) {
      const r = b.catastrophe?.reactors?.find((r2) => r2.part === i);
      return (!r || r.status === "stable" ? 1 : 0) * (sciFiEnabled ? sciFiGenerationScale(b) : 1) * (fleetWarfareEnabled ? FleetBalance.profiles[b.type]?.energyGeneration || 1 : 1);
    } });
    const rigidReady = window.VFLivingPhysics.ready().then((R) => {
      rigidRuntime = R;
      return R;
    });
    function ensureRigid() {
      if (!rigidRuntime) throw Error("Rigid physics is still initializing.");
      if (!rigidWorld) rigidWorld = VFLivingPhysics.create(rigidRuntime, { metrics: () => perfRecorder.enabled || performanceOverlay.enabled, deferGeometry: () => fleetTickOpen && !fleetDamageCommit, hull: hullData, damage(b, q, amount, other, normal) {
        if (!(amount > 0) || !b.alive) return;
        damageHull(b, q.x, q.y, amount, normal.x, normal.y, "collision", other.team ?? -1, { defer: true, bypassShield: true, sourceId: other.id || -1, cause: "hull collision" });
        combatEffect("spark", q.x, q.y, Math.min(30, Math.sqrt(amount)), "#efbc82", Math.atan2(normal.y, normal.x));
      } });
      return rigidWorld;
    }
    function livingStatics() {
      return [...statics, ...rocks];
    }
    function consumePhysicalAmmo(b, family, n = 1) {
      return catastrophe.consumeAmmo(b, family, n, routedEnabled ? (i) => routed.canFeed(b, i) : void 0);
    }
    const CapitalTactics = window.VFCapitalTactics;
    let capitalAdvanceEnabled = true;
    const SPENT_HULKS_VERSION = "spent-hulks-v1";
    let spentHulksEnabled = true;
    const capitalFixedMounts = /* @__PURE__ */ new WeakMap();
    let fighterSafetyEnabled = true;
    let fighterBlastersEnabled = true;
    let hullDesignsEnabled = true;
    let nukesEnabled = false;
    function blasterFighter(s) {
      return fighterBlastersEnabled && gameEdition === "v3" && s.type === "fighter" && !!s.model?.componentVersion;
    }
    const Frontier = window.VFFrontier;
    let frontierEnabled = false;
    const SciFi = window.VFSciFiFleets;
    const SciFiArsenal = window.VFSciFiArsenal;
    const SciFiResources = window.VFSciFiResourceHost;
    const SciFiPresentation = window.VFSciFiPresentation;
    let sciFiEnabled = false;
    let sciFi = null;
    let sciFiHost = null;
    let sciFiArt = null;
    const sciFiPowerCache = /* @__PURE__ */ new WeakMap();
    const Expansion = window.VFFactionExpansion;
    const Destruction = window.VFDestruction;
    const ExoticArsenal = window.VFExoticArsenal;
    const CatastropheArt = window.VFCatastrophePresentation;
    let catastropheEnabled = true;
    let exoticsEnabled = true;
    let catastrophe = null;
    let exotic = null;
    let catastropheArt = null;
    let cinematicRestore = null;
    let restoredDirectorTargetId = void 0;
    const catastrophePrefs = { enabled: true, reducedFlash: matchMedia("(prefers-reduced-motion: reduce)").matches, slowdown: false };
    let componentDrives = /* @__PURE__ */ new WeakMap();
    const fighterThreatField = new Combat.ThreatField();
    let fighterThreatTick = -1;
    const componentPristine = /* @__PURE__ */ new WeakMap();
    const componentHealthCache = /* @__PURE__ */ new WeakMap();
    const componentDriveTemplates = /* @__PURE__ */ new WeakMap();
    const componentWeaponIndexCache = /* @__PURE__ */ new WeakMap();
    let componentFleet = true;
    let hasComponentShips = false;
    const componentModels = /* @__PURE__ */ new Map();
    const componentActors = /* @__PURE__ */ new Set();
    const componentBlueprints = /* @__PURE__ */ new Map();
    const componentDefinitions = /* @__PURE__ */ new Map();
    const v2Engine = { queryCache: false, topology: false, lazyMaterial: false };
    const V2_DEFAULT_KERNELS = { queryCache: false, topology: false, lazyMaterial: false };
    const graphics = { preference: "auto", active: "canvas", engine: null, token: 0, checking: false, reason: "Checking WebGPU availability\u2026", errors: [], disposed: false };
    const backendLoss = { compute: { count: 0, first: 0 }, graphics: { count: 0, first: 0 } };
    function noteBackendLoss(kind) {
      const g = backendLoss[kind], now = performance.now();
      if (!g.first || now - g.first > 6e4) {
        g.first = now;
        g.count = 0;
      }
      g.count++;
      return g.count;
    }
    function resetBackendLoss(kind) {
      backendLoss[kind].count = 0;
      backendLoss[kind].first = 0;
    }
    function residentCapable() {
      const g = backendLoss.compute;
      return !!(simulation.engine && simulation.engine.ready && !(g.count > 0 && performance.now() - g.first < 6e4));
    }
    const W = 144e3;
    const H = 84e3;
    const CX = W / 2;
    const CY = H / 2;
    const TAU = Math.PI * 2;
    const DT = 1 / 60;
    let MAX_R = 248;
    const COLORS = ["#81c7e9", "#acd888"];
    const FACTIONS = ["TERRAN AEGIS", "XENOHIVE"];
    const TEAM_WORDS = ["human", "alien"];
    const FACTION_LIBRARY = {
      0: {
        aegis: { name: "Terran Aegis", deployLabel: "Humans \xB7 Aegis", descriptor: "Layered defense fleet with balanced task forces and steady relief groups.", short: "human", color: "#81c7e9", pressure: 72, defaultDoctrine: "balanced", palette: ["#000000", "#899baa", "#384d5c", "#bd7853", "#7dd8f3", "#d59b58", "#172a35", "#adc9d0", "#697f90", "#d8e2e4"], names: { fighter: "Aegis interceptor", bomber: "Hammer bomber", frigate: "Ward frigate", destroyer: "Bulwark destroyer", cruiser: "Phalanx cruiser", battleship: "Aegis battleship", carrier: "Bastion carrier", flagship: "Solaris command ark", spear: "Aegis spear" }, home: ["carrier", "battleship", "destroyer", "spear"], relief: ["carrier", "battleship", "cruiser", "frigate", "spear"], front: ["carrier", "battleship", "battleship", "cruiser", "destroyer", "frigate"], fighterWave: 12, bomberWave: 6, reliefPeriod: 86, siteWing: 6 },
        martian: { name: "Martian Compact", deployLabel: "Humans \xB7 Martian", descriptor: "Aggressive red-line navy built around cruisers and counteroffensives.", short: "human", color: "#e08c72", pressure: 68, defaultDoctrine: "counterattack", palette: ["#000000", "#a89288", "#5d423d", "#cf7b5d", "#f0b694", "#e3a16d", "#2c1f1c", "#e2cabd", "#9e6d64", "#f2ddd2"], names: { fighter: "Pike interceptor", bomber: "Javelin bomber", frigate: "Areion frigate", destroyer: "Dustwolf destroyer", cruiser: "Olympus cruiser", battleship: "Red Horizon battleship", carrier: "Forge carrier", flagship: "Olympus prime", spear: "Redline spear" }, home: ["carrier", "cruiser", "destroyer", "spear"], relief: ["carrier", "cruiser", "cruiser", "destroyer", "spear"], front: ["carrier", "battleship", "cruiser", "cruiser", "destroyer", "frigate"], fighterWave: 14, bomberWave: 6, reliefPeriod: 78, siteWing: 8 },
        helios: { name: "Helios Combine", deployLabel: "Humans \xB7 Helios", descriptor: "Golden corporate armada with heavy capital support and slower but stronger relief waves.", short: "human", color: "#e0b36a", pressure: 82, defaultDoctrine: "defend", palette: ["#000000", "#a59a6d", "#53442e", "#d1a35a", "#f7d376", "#efb56a", "#2d2314", "#ead7a2", "#9f8754", "#f8e9bf"], names: { fighter: "Sunlance interceptor", bomber: "Flare bomber", frigate: "Mercury frigate", destroyer: "Helion destroyer", cruiser: "Radiant cruiser", battleship: "Auric battleship", carrier: "Daystar carrier", flagship: "Helios sovereign", spear: "Daystar spear" }, home: ["carrier", "battleship", "battleship", "spear"], relief: ["carrier", "battleship", "battleship", "frigate", "spear"], front: ["carrier", "battleship", "battleship", "cruiser", "destroyer", "frigate"], fighterWave: 10, bomberWave: 4, reliefPeriod: 92, siteWing: 4 },
        nomad: { name: "Nomad Flotilla", deployLabel: "Humans \xB7 Nomads", descriptor: "Fast-response diaspora fleet that leans on escorts, carriers, and swarming wings.", short: "human", color: "#79d2c7", pressure: 64, defaultDoctrine: "balanced", palette: ["#000000", "#7ea8a3", "#355452", "#5eb8a4", "#8af0e1", "#7cccb8", "#193130", "#c3ebe4", "#688e89", "#dbfaf5"], names: { fighter: "Swift interceptor", bomber: "Sling bomber", frigate: "Wayfarer frigate", destroyer: "Rook destroyer", cruiser: "Hearth cruiser", battleship: "Longroad battleship", carrier: "Harbor carrier", flagship: "Pilgrim citadel", spear: "Wayfarer spear" }, home: ["carrier", "destroyer", "frigate", "spear"], relief: ["carrier", "destroyer", "destroyer", "frigate", "spear"], front: ["carrier", "battleship", "cruiser", "destroyer", "destroyer", "frigate"], fighterWave: 16, bomberWave: 6, reliefPeriod: 70, siteWing: 8 },
        imperium: { name: "Gilded Covenant", deployLabel: "Humans \xB7 Gilded Covenant", descriptor: "Imperial Navy crusading armada. Nova cannons and adeptas lances trade reach and rate for overwhelming broadside weight behind armored cathedral prows and flak-thick hulls.", short: "human", color: "#9e2b25", pressure: 82, defaultDoctrine: "counterattack", palette: ["#000000", "#8a6f3c", "#3d2c1a", "#b08d3e", "#c0392b", "#e8c97a", "#1c1410", "#d8c9a8", "#7a4a2a", "#f2e3c2"], names: { fighter: "Fury interceptor", bomber: "Pyre bomber", frigate: "Psalm frigate", destroyer: "Crusader destroyer", cruiser: "Cathedral cruiser", battleship: "Basilica battleship", carrier: "Reliquary carrier", flagship: "Gilded Throne command ark", spear: "Judgement spear" }, home: ["carrier", "battleship", "battleship", "spear"], relief: ["carrier", "battleship", "battleship", "cruiser", "spear"], front: ["carrier", "battleship", "battleship", "battleship", "cruiser", "destroyer"], fighterWave: 14, bomberWave: 10, bomberEvery: 2, reliefPeriod: 84, siteWing: 8, frontWing: 14 },
        aurora: { name: "Aurora Covenant", deployLabel: "Defenders \xB7 Aurora", descriptor: "Ivory-and-violet guardians from the polar colonies. Split-wing hulls carry deep ion wards and Lumen coil batteries; fast escort screens protect a deliberate capital line.", short: "covenant", color: "#c4acff", pressure: 76, defaultDoctrine: "defend", palette: ["#000000", "#d2cedb", "#4c4167", "#a187d4", "#ddceff", "#e5d6ae", "#241c38", "#eee9f5", "#8d7aaf", "#fff8eb"], names: { fighter: "Wisp interceptor", bomber: "Comet bomber", frigate: "Veil escort", destroyer: "Prism destroyer", cruiser: "Halo cruiser", battleship: "Solstice battleship", carrier: "Dawnkeeper carrier", flagship: "Northern Light command ark", bastion: "Aurora sanctuary", spear: "Lumen spear" }, home: ["carrier", "cruiser", "destroyer", "spear"], relief: ["carrier", "cruiser", "destroyer", "frigate", "spear"], front: ["carrier", "battleship", "cruiser", "destroyer", "frigate", "frigate"], fighterWave: 16, bomberWave: 4, reliefPeriod: 82, siteWing: 8, frontWing: 14 },
        militia: { pressure: 58, name: "The Militia", deployLabel: "Defenders \xB7 Militia", descriptor: "Ordinary people holding the line in patched shuttles, workboats and mining cruisers. Volunteer wings swarm the enemy with scrapshot, demolition charges and salvaged coilguns. No vessel larger than a cruiser.", short: "militia", color: "#e4b875", defaultDoctrine: "defend", palette: ["#000000", "#9f9481", "#4b423b", "#c17b4f", "#91d5bf", "#e4b875", "#252a27", "#d7cab0", "#78796b", "#f4e6c8"], names: { fighter: "Firefly shuttle", bomber: "Powderkeg hauler", frigate: "Latchkey tug", destroyer: "Junkyard cutter", cruiser: "Hearth mining cruiser" }, commandHull: "cruiser", home: ["cruiser", "destroyer", "frigate", "frigate"], relief: ["cruiser", "destroyer", "frigate", "frigate"], front: ["cruiser", "destroyer", "destroyer", "frigate", "frigate", "frigate"], fighterWave: 36, bomberWave: 8, reliefPeriod: 58, siteWing: 16, sitePeriod: 40, frontWing: 18, frontGroups: 8 },
        federation: { name: "Starfleet Concord", deployLabel: "Humans \xB7 Starfleet Concord", descriptor: "Exploratory shield-wall navy that trades hull mass for deep shield reserves, overlapping phaser strips, and an all-capital gun line with no strike craft. Built to hold formation and outlast any siege.", short: "human", color: "#6fa8ff", pressure: 72, defaultDoctrine: "defend", noFighters: true, palette: ["#000000", "#8fa8c8", "#2e3d55", "#7fb8e8", "#a8d4ff", "#d4e8ff", "#16202f", "#c8dcf0", "#5d7a9e", "#f0f6ff"], names: { fighter: "Rapier interceptor", bomber: "Photon bomber", frigate: "Nova frigate", destroyer: "Cestus destroyer", cruiser: "Concord cruiser", battleship: "Zenith battleship", carrier: "Ambassador carrier", flagship: "Sovereign Concord", spear: "Trident spear" }, home: ["carrier", "cruiser", "destroyer", "spear"], relief: ["carrier", "cruiser", "cruiser", "frigate", "spear"], front: ["carrier", "battleship", "cruiser", "cruiser", "destroyer", "frigate"], fighterWave: 12, bomberWave: 6, reliefPeriod: 88, siteWing: 6 }
      },
      1: {
        xenohive: { name: "Xenohive", deployLabel: "Aliens \xB7 Xenohive", descriptor: "A biological hive swarm that floods the battlespace with living strike-beasts, brood carriers, and relentless chitinous attack waves.", short: "hive", color: "#acd888", pressure: 48, behavior: "hive", palette: ["#000000", "#6d627b", "#303e49", "#ac617d", "#b8ef7b", "#e4b1f6", "#31584c", "#d6e8a0", "#8d7b98", "#516b5e"], names: { fighter: "Ripper swarm", bomber: "Spore crone", frigate: "Skitterer", destroyer: "Ravener destroyer", cruiser: "Carapace cruiser", battleship: "Hive tyrant dreadnought", carrier: "Brood nest carrier", flagship: "Worldbreaker matriarch" }, home: ["carrier", "destroyer", "frigate", "frigate"], relief: ["carrier", "destroyer", "destroyer", "frigate", "frigate"], front: ["carrier", "cruiser", "destroyer", "destroyer", "frigate", "frigate", "frigate"], fighterWave: 22, bomberWave: 12, bomberEvery: 2, reliefPeriod: 58, siteWing: 16, frontWing: 20 },
        machine: { name: "Machine Collective", deployLabel: "Machines \xB7 Collective", descriptor: "Cold siege network that drowns defense lines in Needle drone tides while a precious few foundry hulls advance behind them.", short: "machine", color: "#97c8ff", pressure: 84, behavior: "machine", palette: ["#000000", "#7f92a5", "#324253", "#73a0c9", "#99e1ff", "#a6c8ff", "#1b2c3f", "#d1e0ef", "#6a7d91", "#9cbad2"], names: { fighter: "Needle drone", bomber: "Siege drone", frigate: "Array escort", destroyer: "Vector destroyer", cruiser: "Logic cruiser", battleship: "Terminus platform", carrier: "Assembler carrier", flagship: "Prime lattice" }, home: ["carrier", "cruiser", "destroyer"], relief: ["battleship", "cruiser", "cruiser", "destroyer", "destroyer"], front: ["carrier", "battleship", "cruiser", "cruiser", "destroyer", "destroyer"], fighterWave: 18, bomberWave: 6, bomberEvery: 2, reliefPeriod: 84, siteWing: 10 },
        reavers: { name: "Reaver Clans", deployLabel: "Reavers \xB7 Clans", descriptor: "Fast raiders and bomber packs that slash at exposed relays and shipyards.", short: "reavers", color: "#ff8f81", pressure: 58, behavior: "raider", palette: ["#000000", "#8a6d67", "#492f33", "#d86d54", "#ff9581", "#f1b17c", "#2d171c", "#ffd2bf", "#965e55", "#7f4743"], names: { fighter: "Fang skiff", bomber: "Raze bomber", frigate: "Talon cutter", destroyer: "Marauder", cruiser: "Pillage cruiser", battleship: "Reaver hulk", carrier: "Raid mother", flagship: "Bloodmoon throne" }, home: ["carrier", "destroyer", "frigate"], relief: ["carrier", "destroyer", "destroyer", "frigate", "frigate"], front: ["carrier", "cruiser", "destroyer", "destroyer", "frigate", "frigate"], fighterWave: 18, bomberWave: 6, bomberEvery: 2, reliefPeriod: 58, siteWing: 8 },
        choir: { name: "Void Choir", deployLabel: "Void Choir", descriptor: "Methodical armada favoring central breakthroughs, carriers, and synchronized pushes.", short: "void", color: "#c6a0ff", pressure: 94, behavior: "choir", palette: ["#000000", "#85709a", "#433652", "#a071d0", "#d1bbff", "#c6a6ff", "#2d2344", "#e6d8ff", "#876da5", "#61507c"], names: { fighter: "Cantor shard", bomber: "Psalm lance", frigate: "Chorus escort", destroyer: "Resonance destroyer", cruiser: "Cadenza cruiser", battleship: "Oratorio dreadnought", carrier: "Cathedral carrier", flagship: "Eventide chorus" }, home: ["carrier", "battleship", "cruiser"], relief: ["carrier", "carrier", "cruiser", "battleship"], front: ["carrier", "battleship", "cruiser", "destroyer", "frigate", "frigate"], fighterWave: 14, bomberWave: 10, bomberEvery: 4, reliefPeriod: 94, siteWing: 6 },
        crystal: { name: "Crystalline Swarm", deployLabel: "Crystal Swarm", descriptor: "Heavy siege faction with dense armor, slower waves, and fortress-breaking assaults.", short: "crystal", color: "#77e5d8", pressure: 104, behavior: "siege", palette: ["#000000", "#72a6a3", "#2f4b4d", "#4fc4b7", "#7ff2ea", "#c2fff9", "#183135", "#c8f7f4", "#5c8d8b", "#9fd4ce"], names: { fighter: "Shard dart", bomber: "Fracture lance", frigate: "Facet escort", destroyer: "Cleaver", cruiser: "Geode cruiser", battleship: "Obelisk dreadnought", carrier: "Prism carrier", flagship: "Monolith progenitor" }, home: ["battleship", "cruiser", "frigate"], relief: ["battleship", "battleship", "cruiser", "frigate"], front: ["carrier", "battleship", "battleship", "cruiser", "destroyer", "frigate"], fighterWave: 10, bomberWave: 10, bomberEvery: 2, reliefPeriod: 104, siteWing: 4 },
        pirates: { name: "Pirate Freebooters", deployLabel: "Pirates \xB7 Freebooters", descriptor: "Renegade human crews in refitted hulls. Ember broadsides trade punch for volume; fleet numbers and relief tempo match the Aegis line for line.", short: "pirates", color: "#d43d2a", pressure: 72, behavior: "raider", palette: ["#000000", "#8a8474", "#2e2620", "#c98a3b", "#e8dcc0", "#d43d2a", "#141013", "#d8c9a8", "#6b6259", "#f2e8d5"], names: { fighter: "Cutlass skiff", bomber: "Powder keg", frigate: "Sloop escort", destroyer: "Corsair destroyer", cruiser: "Galleon cruiser", battleship: "Dreadlord battleship", carrier: "Haven carrier", flagship: "Black Tide sovereign" }, home: ["carrier", "battleship", "destroyer"], relief: ["carrier", "battleship", "cruiser", "frigate"], front: ["carrier", "battleship", "battleship", "cruiser", "destroyer", "frigate"], fighterWave: 12, bomberWave: 6, reliefPeriod: 86, siteWing: 6 }
      }
    };
    const MILITIA_HULLS = /* @__PURE__ */ new Set(["fighter", "bomber", "frigate", "destroyer", "cruiser"]);
    FACTION_LIBRARY[1].veyra = Veyra.profile;
    FACTION_LIBRARY[0].frontier = Frontier.profile;
    for (const key of SciFi.factionKeys) FACTION_LIBRARY[["dominion", "freeworlds"].includes(key) ? 0 : 1][key] = SciFi.modules[key].profile;
    for (const [key, f] of Object.entries(Expansion.factions)) FACTION_LIBRARY[1][key] = { name: f.name, deployLabel: f.name, descriptor: f.doctrine, short: key, color: f.colors[9], pressure: f.period, behavior: key, palette: f.colors.slice(), names: { ...f.names }, defaultDoctrine: f.defaultDoctrine, home: ["carrier", "battleship", "destroyer"], relief: ["carrier", "battleship", "cruiser", "frigate"], front: ["carrier", "battleship", "cruiser", "destroyer", "frigate", "frigate"], fighterWave: f.fighterWave, bomberWave: f.bomberWave, bomberEvery: 3, reliefPeriod: f.period, siteWing: 6 };
    const FACTION_ORIGIN = Object.fromEntries(Object.entries(FACTION_LIBRARY).flatMap(([side, entries]) => Object.keys(entries).map((key) => [key, Number(side)])));
    FACTION_ORIGIN.ancients = 1;
    const factionOrigin = (key) => FACTION_ORIGIN[key] ?? 0;
    const humanFaction = (key) => factionOrigin(key) === 0;
    const isMilitiaSide = (team) => factionChoice[team] === "militia";
    function factionHullAllowed(team, type) {
      if (team !== 0 && team !== 1) return false;
      if (customFaction(factionChoice[team])) return !!CustomFactions.resolve(customFaction(factionChoice[team]), type);
      if (type === "dronetender") return humanFaction(factionChoice[team]) && !isMilitiaSide(team);
      if (type === "biterbroodship") return factionChoice[team] === "xenohive";
      if (!Object.hasOwn(DEF, type)) return false;
      if (isAncientSide(team)) return ancientAllowed(type);
      if (isMilitiaSide(team)) return MILITIA_HULLS.has(type);
      if (factionChoice[team] === "veyra") return Veyra.classes.includes(type);
      if (factionChoice[team] === "frontier") return Frontier.classes.includes(type);
      if (SciFi.moduleForFaction(factionChoice[team])) return SciFi.classes.includes(type);
      if (Expansion.factions[factionChoice[team]]) return Expansion.factions[factionChoice[team]].allowed.includes(type);
      return !(factionChoice[team] === "federation" && (type === "fighter" || type === "bomber"));
    }
    function factionCanDeploy(team, type) {
      return type === "taskforce" || (type === "ramdrone" ? humanFaction(factionChoice[team]) && !isMilitiaSide(team) : factionHullAllowed(team, type));
    }
    const experience = { uxV2: true, pilots: "tactical", factionTactics: true, agileFighters: true, squadrons: true, concordWarp: true, combatGuides: false, factionCues: true };
    let factionChoice = { 0: "aegis", 1: "xenohive" };
    const CustomFactions = window.VFCustomFactions;
    let factionLibrary = [];
    let factionStorageError = "";
    let activeFactions = /* @__PURE__ */ new Map();
    let activeFactionPublication = [];
    let validatingFactions = null;
    let battleScene = null;
    let studioTrial = null;
    let studioReturn = null;
    let studioLastTrial = null;
    let arenaState = null;
    function arenaActive() {
      return arenaState?.map === "open-space";
    }
    function wreckSafetyEnabled() {
      return spentHulksEnabled || arenaActive() && arenaState.version >= 2;
    }
    function arenaManualReinforcements() {
      return arenaActive() && arenaState.version === VFArenaArmadas.VERSION && !arenaCompleted();
    }
    function arenaShipPlacementBlocked() {
      return arenaActive() && !arenaManualReinforcements() ? arenaPlacementBlocked() : false;
    }
    function arenaCompleted() {
      return arenaActive() && arenaState.completedAt !== null;
    }
    function arenaPlacementBlocked() {
      if (!arenaActive()) return false;
      notice("Open space uses only the starting fleets and their paid weapon reserves.");
      return true;
    }
    function arenaFleetGap(scene, radius, spacing) {
      return Math.max(scene?.distance ?? 2400, radius * 2 + 220 + (scene?.formation === "cloud" ? spacing * 0.8 : 0));
    }
    function arenaBounds() {
      return arenaState?.bounds || null;
    }
    function fleetMountAvailable(s, i, graph = routed.graph(s)) {
      const state = s.componentState, kind = s.model.blueprint.parts[i].kind, kit = Components.weapons[kind], net = graph.partNet[i];
      return state.health[i] >= 0.25 && net >= 0 && (routed.powerFor(s, i) > 0 || state.routes.energy.some((value, j) => graph.partNet[j] === net && value > 0)) && (kit.energyOnly || kit.beam || kind === "laser" || routed.ammoAvailable(s, i) + 1e-9 >= Math.max(1, kit.ammoCost || 1));
    }
    function updateFleetCondition(s) {
      if (!fleetWarfareEnabled || !s.componentState) return;
      const state = s.componentState, out = state.output, parts = s.model.blueprint.parts, live = (i) => state.health[i] >= 0.25;
      let condition = !s.alive ? "destroyed" : "operational", reason = s.alive ? "Systems ready" : "Hull lost";
      if (s.alive) {
        const graph = routed.graph(s), command2 = out.bridge > 0;
        let weapons = 0, ready = 0;
        for (const i of componentWeaponIndices(s)) if (live(i)) {
          weapons++;
          if (fleetMountAvailable(s, i, graph)) ready++;
        }
        const flight = options.production && parts.some((p, i) => p.kind === "hangar" && live(i) && routed.powerFor(s, i) > 0);
        if (!command2) {
          condition = "disabled";
          reason = "Command systems disabled";
        } else if (!ready && !flight) {
          condition = "disabled";
          reason = weapons ? "Weapon supply or power unavailable" : "Weapon systems disabled";
        } else if (s.hp / s.d.hp < 0.65 || ready < componentWeaponIndices(s).length || out.power < 0.65 || s.systems.engine < 0.65) {
          condition = "degraded";
          reason = "Operating with damaged equipment";
        }
      }
      const old = s.fleetCondition;
      if (old?.condition !== condition) {
        s.fleetCondition = { condition, reason, since: sim };
        if (condition === "disabled") recordFleetEvent({ id: "fleet-disabled:" + s.id + ":" + tick, kind: "ship-disabled", x: s.x, y: s.y, body: "s:" + s.id, radius: s.r });
      } else if (old.reason !== reason) old.reason = reason;
    }
    function arenaCombatants() {
      if (!fleetWarfareEnabled) return arenaAlive();
      const n = [0, 0];
      for (const s of ships) if (s.alive && !s.isWreck && !s.sciFiDecoy && (s.team === 0 || s.team === 1) && !(s.fleetCondition?.condition === "disabled" && sim - s.fleetCondition.since >= 3)) n[s.team]++;
      return n;
    }
    function arenaAlive() {
      const n = [0, 0];
      for (const s of ships) if (s.alive && !s.isWreck && !s.sciFiDecoy && (s.team === 0 || s.team === 1)) n[s.team]++;
      return n;
    }
    function arenaTarget(s) {
      let best = null, distance = Infinity;
      for (const t of ships) if (t.alive && !t.isWreck && !t.sciFiDecoy && t.team !== s.team && (arenaState.version < 3 || !(t.warp > 0))) {
        const d = (t.x - s.x) ** 2 + (t.y - s.y) ** 2;
        if (d < distance) {
          best = t;
          distance = d;
        }
      }
      return best;
    }
    function arenaGoal(s) {
      if (s.order) {
        if (s.order.kind === "move" || s.order.kind === "hold") return { x: s.order.x, y: s.order.y, stop: true };
        if (s.order.kind === "attack") {
          const t2 = shipsById.get(s.order.id);
          if (t2?.alive && t2.team !== s.team) {
            s.target = t2;
            return { x: t2.x, y: t2.y, attack: true };
          }
          s.order = null;
        }
      }
      const t = s.target?.alive && !s.target.sciFiDecoy && s.target.team !== s.team ? s.target : arenaTarget(s);
      s.target = t;
      return t ? { x: t.x, y: t.y, attack: true } : { x: s.x, y: s.y, stop: true };
    }
    function arenaPhysicalAftermath() {
      if (wrecks.some((b) => b.alive)) return true;
      if (exoticsEnabled && exotic) {
        const d = exotic.diagnostic();
        if (d.links || d.claims) return true;
      }
      if (sciFiEnabled && sciFi) {
        const c = sciFi.controllers.conclave.diagnostic(), s = sciFi.controllers.sporehost.diagnostic();
        if (c.links || c.boarding || s.tendons || s.residues || s.colonies) return true;
      }
      return false;
    }
    function arenaResolving() {
      if (!arenaActive() || arenaState.completedAt !== null) return false;
      const n = arenaCombatants();
      if (n[0] && n[1]) return false;
      if (rounds.some((p) => !p._gone && !p._intercepted) || godFields.some((e) => e.age < e.charge + e.duration)) return true;
      if (arenaState.version >= 2 && arenaPhysicalAftermath()) return true;
      if (arenaState.version === 3 && ships.some((s) => s.alive && s.warp > 0)) return true;
      for (const b of ships.concat(wrecks)) {
        if (b.nukeInbound && b.nukeInbound.t > 0 || b.alive && (fleetWarfareEnabled || !b.isWreck) && b.dotHits?.some((d) => d.left > 0 && d.damage > 0)) return true;
        const c = b.catastrophe;
        if (!catastropheEnabled || !c) continue;
        if (c.reactors?.some((r) => r.status === "failing" && r.charge > 0) || c.magazines?.some((r) => r.status === "failing" && r.reserve > 0) || b.isWreck && c.engines?.some((r) => r.status !== "spent" && r.charge > 0 && r.health >= 0.25)) return true;
      }
      return catastropheEnabled && catastrophe.capture().queue.length > 0;
    }
    function arenaFinish() {
      if (!arenaActive() || arenaState.completedAt !== null) return;
      const n = arenaCombatants();
      if (n[0] && n[1] || arenaResolving()) return;
      arenaState.winner = n[0] ? 0 : n[1] ? 1 : "draw";
      arenaState.completedAt = sim;
      paused = true;
      log(arenaState.winner === "draw" ? "OPEN SPACE \xB7 mutual elimination" : "OPEN SPACE \xB7 " + FACTIONS[arenaState.winner] + " wins", typeof arenaState.winner === "number" ? arenaState.winner : -1);
      root.dispatchEvent(new CustomEvent("vf-arena-complete", { detail: arenaStatus() }));
    }
    function arenaStatus() {
      return arenaActive() ? { ...CustomFactions.clone(arenaState), alive: arenaAlive(), ...fleetWarfareEnabled ? { combatants: arenaCombatants() } : {}, resolving: arenaResolving() } : null;
    }
    function arenaCamera() {
      const b = arenaBounds();
      manualCamera();
      camera.x = camera.tx = b.x + b.w / 2;
      camera.y = camera.ty = b.y + b.h / 2;
      camera.z = camera.tz = clamp(Math.min(cw / (b.w * base), ch / (b.h * base)) * 0.92, 0.55, 256);
      syncZoom();
    }
    try {
      factionLibrary = CustomFactions.read(localStorage, Components);
    } catch (error) {
      factionStorageError = error.message;
    }
    const customMetadata = /* @__PURE__ */ new WeakMap();
    function customFaction(key) {
      return validatingFactions ? validatingFactions.get(key) || null : activeFactions.get(key) || factionLibrary.find((f) => f.id === key) || null;
    }
    function factionDefinition(team, key) {
      const f = customFaction(key);
      if (!f) return Object.hasOwn(FACTION_LIBRARY[team], key) ? FACTION_LIBRARY[team][key] : null;
      let info = customMetadata.get(f);
      if (!info) {
        info = CustomFactions.metadata(f);
        customMetadata.set(f, info);
      }
      return info;
    }
    const faction = (team) => factionDefinition(team, factionChoice[team]);
    function registerCustomPalette(f) {
      Components.setPalette(f.id, CustomFactions.palette(f), { trim: f.colors.trim, engine: f.colors.engine }, CustomFactions.metadata(f).names);
    }
    function factionDocuments(rows = []) {
      if (!Array.isArray(rows) || rows.length > 128) throw Error("Invalid custom faction list.");
      const checked = rows.map((f) => CustomFactions.validate(f, Components)), map = new Map(checked.map((f) => [f.id, f]));
      if (map.size !== checked.length) throw Error("Duplicate custom factions.");
      const previous = validatingFactions;
      validatingFactions = map;
      try {
        for (const f of checked) for (const r of f.roster) {
          for (const old of r.history || []) if (!validateComponentDesign(old.blueprint).valid) throw Error("Invalid historical design.");
          const report = validateComponentDesign(r.blueprint);
          if (!report.valid) throw Error(report.errors.join(" "));
        }
      } finally {
        validatingFactions = previous;
      }
      return checked;
    }
    function activateFactions(rows) {
      activeFactions = new Map(rows.map((f) => [f.id, CustomFactions.clone(f)]));
      activeFactionPublication = [...activeFactions.values()];
      for (const f of activeFactions.values()) registerCustomPalette(f);
    }
    function customRosterSpawn(team, row, x, y, warp = false, group = null) {
      const s = spawn(team, row.blueprint.shipClass, x, y, warp, group, row.blueprint);
      if (s) s.rosterId = row.id;
      return s;
    }
    function customFleet(team, at, production = false) {
      const f = customFaction(factionChoice[team]);
      let index = 0;
      for (const row of f.roster) {
        const count = production ? row.production ? Math.max(1, row.count) : 0 : row.count;
        for (let i = 0; i < count; i++) {
          const s = customRosterSpawn(team, row, at.x + (team ? -1 : 1) * (800 + Math.floor(index / 8) * 900), at.y + (index % 8 - 3.5) * 600, production);
          if (s) {
            s.objective = frontFor(team).id;
            s.aiNext = sim + 2;
          } else pending.push({ team, type: row.blueprint.shipClass, x: at.x, y: at.y, customBlueprint: row.blueprint, rosterId: row.id });
          index++;
        }
      }
    }
    function customSiteProduction(team, n) {
      const f = customFaction(factionChoice[team]), rows = f.roster.filter((r) => r.production);
      if (rows.length) {
        const row = rows[(n.id + warWave) % rows.length], s = customRosterSpawn(team, row, n.x + (team ? -1 : 1) * 850, n.y + 350, true);
        if (s) {
          s.objective = frontFor(team).id;
          s.aiNext = sim + 2;
        }
      }
      n.build = f.period;
    }
    function refreshHullReach() {
      let reach = isAncientSide(0) || isAncientSide(1) ? 420 : 248;
      for (const s of componentActors) if (s.alive) reach = Math.max(reach, s.r);
      for (const w of wrecks) if (w.alive && w.model?.componentDensity) reach = Math.max(reach, w.r);
      MAX_R = reach;
    }
    function applyFactionSettings(resetPressure = false) {
      refreshHullReach();
      for (const team of [0, 1]) {
        const f = faction(team);
        COLORS[team] = f.color;
        FACTIONS[team] = f.name;
        TEAM_WORDS[team] = f.short || TEAM_WORDS[team];
        paintPalettes[team] = f.palette.slice();
      }
      reflectFactionSettings();
    }
    function reflectFactionSettings(...args) {
      return host.view?.("reflectFactionSettings", args);
    }
    function setFaction(team, key, hardReset = true) {
      const routedCommand = routeSimulationAction("setFaction", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => setFaction(...args));
        return;
      }
      if (!factionDefinition(team, key)) return;
      const selectedFaction = factionLibrary.find((f) => f.id === key);
      if (selectedFaction && !selectedFaction.roster.some((r) => r.count > 0)) {
        notice("Build at least one starting roster ship before deploying this faction.");
        return;
      }
      if (selectedFaction) {
        activeFactions.set(key, CustomFactions.clone(selectedFaction));
        registerCustomPalette(selectedFaction);
      }
      battleScene = null;
      arenaState = null;
      studioTrial = null;
      factionChoice[team] = key;
      if (team === 0) {
        SOLAR.doctrine = faction(0).defaultDoctrine || SOLAR.doctrine;
        $("doctrine").value = SOLAR.doctrine;
      }
      if (team === 1) {
        SOLAR.wavePeriod = faction(1).pressure || SOLAR.wavePeriod;
        $("pressure").value = String(SOLAR.wavePeriod);
        $("pressureValue").textContent = SOLAR.wavePeriod + "s";
      }
      applyFactionSettings();
      if (hardReset) {
        templates.clear();
        paintCache.clear();
        shipSprites.clear();
        reset();
      } else updateHUD();
    }
    function attackerScoreBias(profile, s, n, value) {
      switch (profile.behavior) {
        case "hive":
          if (n.owner === 0 && n.supply[0]) value += 6;
          if (n.type === "relay") value += 9;
          if (n.type === "shipyard") value += 6;
          if (s.r < 20 || s.type === "frigate" || s.type === "destroyer") value += 8;
          if (n.contested) value += 5;
          break;
        case "ancient":
          if (n.type === "fortress") value += 12;
          if (n.type === "shipyard") value += 9;
          if (n.system === 1) value += 4;
          if (s.type === "carrier" && n.owner === 1) value += 7;
          break;
        case "machine":
          if (n.type === "shipyard") value += 12;
          if (n.owner === 0 && n.supply[0]) value += 7;
          if (n.type === "relay") value -= 4;
          if (s.type === "cruiser" || s.type === "destroyer") value += 4;
          break;
        case "raider":
          if (n.type === "relay") value += 12;
          if (n.type === "shipyard") value += 9;
          if (n.home === 0) value -= 10;
          if (s.r < 20 || s.type === "destroyer" || s.type === "frigate") value += 5;
          break;
        case "choir":
          if (n.id === 6) value += 15;
          if (n.type === "fortress") value += 4;
          if (s.type === "carrier" || s.type === "battleship") value += 3;
          break;
        case "siege":
          if (n.type === "fortress") value += 13;
          if (n.home === 0) value += 8;
          if (n.type === "relay") value -= 6;
          if (s.type === "battleship" || s.type === "cruiser") value += 4;
          break;
        default:
          value += n.id % 3 === warWave % 3 ? 7 : 0;
          break;
      }
      return value;
    }
    function profileName(team, type) {
      const names = faction(team).names || {};
      if (names[type]) return names[type];
      if (type === "bastion") {
        const extra = { aegis: "Aegis bastion", aurora: "Aurora sanctuary", martian: "Redoubt foundry", helios: "Sunforge bastion", nomad: "Waystation bastion", federation: "Concord bastion", imperium: "Throne bastion", xenohive: "Brood bastion", machine: "Forge bastion", reavers: "War barge", choir: "Canticle bastion", crystal: "Prism bastion", pirates: "Freeport barge" };
        return extra[factionChoice[team]] || "Mobile bastion";
      }
      return DEF[type]?.label || type;
    }
    const DEF = { fighter: { label: "Fighter", r: 5.5, hp: 72, v: 130, a: 76, turn: 3.9, mass: 0.72, range: 620, cd: 0.34, damage: 16, shot: 560, sensor: 980 }, bomber: { label: "Strike bomber", r: 16, hp: 230, v: 64, a: 26, turn: 1.5, mass: 3, range: 1250, cd: 4, damage: 170, shot: 310, sensor: 1550 }, frigate: { label: "Escort frigate", r: 39, hp: 650, v: 37, a: 9, turn: 0.65, mass: 30, range: 1250, cd: 0.8, damage: 36, shot: 510, sensor: 1600 }, destroyer: { label: "Destroyer", r: 62, hp: 1400, v: 26, a: 5, turn: 0.4, mass: 85, range: 1700, cd: 1.2, damage: 78, shot: 440, sensor: 2100 }, cruiser: { label: "Heavy cruiser", r: 95, hp: 3200, v: 18, a: 3, turn: 0.24, mass: 220, range: 2200, cd: 2, damage: 170, shot: 380, sensor: 2550 }, battleship: { label: "Battleship", r: 132, hp: 6800, v: 12, a: 1.7, turn: 0.15, mass: 650, range: 2800, cd: 3.8, damage: 360, shot: 335, sensor: 3150 }, carrier: { label: "Fleet carrier", r: 176, hp: 5900, v: 10, a: 1.4, turn: 0.12, mass: 600, range: 1600, cd: 1.8, damage: 52, shot: 430, sensor: 2100 }, flagship: { label: "Flagship", r: 238, hp: 14500, v: 8, a: 1.05, turn: 0.095, mass: 1400, range: 3400, cd: 3.2, damage: 540, shot: 350, sensor: 4200, shield: 7600, shieldRegen: 165, shieldDelay: 9 }, bastion: { label: "Mobile bastion", r: 248, hp: 13200, v: 6.4, a: 0.78, turn: 0.07, mass: 1800, range: 3600, cd: 2.5, damage: 420, shot: 320, sensor: 4400, shield: 6200, shieldRegen: 125, shieldDelay: 10 }, spear: { label: "Spear railgun", r: 150, hp: 2600, v: 11, a: 1.4, turn: 0.13, mass: 520, range: 5200, cd: 16, damage: 850, shot: 950, sensor: 5200 } };
    let seed = 79321;
    function rng() {
      seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
      return seed / 4294967296;
    }
    const rand = (a, b) => a + (b - a) * rng();
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const angdiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    let ships = [];
    let rounds = [];
    let rocks = [];
    let statics = [];
    let groups = [];
    let particles = [];
    let events = [];
    let pending = [];
    let shipsById = /* @__PURE__ */ new Map();
    let id = 1;
    let sim = 0;
    let tick = 0;
    let owner = -1;
    let capture = 0;
    let zone = [0, 0];
    let fortFired = 0;
    let kills = [0, 0];
    let collateralCounts = [0, 0];
    let launched = [0, 0];
    let warpCount = [0, 0];
    let nextWave = [18, 26];
    let selected = /* @__PURE__ */ new Set();
    let followId = null;
    let mode = "observe";
    let deployTeam = 0;
    let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shake = 0;
    let directorTimer = 7;
    let directorTarget = null;
    let serialGroup = 1;
    let cw = 1e3;
    let ch = 660;
    let base = 0.1;
    let accum = 0;
    let camera = { x: CX, y: CY, z: 1.42, tx: CX, ty: CY, tz: 1.42 };
    let keys = /* @__PURE__ */ new Set();
    let lastLoad = 1;
    const FULL_ENGINE_SPIN_DAMPING = Math.exp(-DT * 0.8);
    const options = { speed: 0.75, production: true, reinforce: true, reinforceDefender: true, reinforceAttacker: true, interval: 8, xray: false, director: false, shakes: !paused, sound: false, spectacle: true };
    const SPEED_MIN = 0.25;
    const SPEED_MAX = 30;
    const SPEED_STEP = 0.25;
    const speedMeter = { wall: 0, simulation: 0, actual: null, requested: options.speed };
    function battleTimeFactor() {
      return fleetWarfareEnabled ? FleetBalance.clock.missionSecondsPerModelSecond : 1;
    }
    function resetSpeedMeter() {
      speedMeter.wall = 0;
      speedMeter.simulation = 0;
      speedMeter.actual = null;
      speedMeter.requested = options.speed;
    }
    function updateSpeedHUD(...args) {
      return host.view?.("updateSpeedHUD", args);
    }
    function setBattleOption(key, value) {
      const routedCommand = routeSimulationAction("setBattleOption", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(() => setBattleOption(key, value));
        return;
      }
      if (["production", "reinforce", "reinforceDefender", "reinforceAttacker"].includes(key)) {
        if (typeof value !== "boolean") throw Error("Invalid battle option.");
        options[key] = arenaActive() && (key !== "production" || arenaState.version < 3) ? false : value;
        sandboxControls();
        return options[key];
      }
      if (key === "interval") {
        if (!Number.isInteger(value) || value < 2 || value > 30) throw Error("Invalid launch interval.");
        options.interval = value;
        return value;
      }
      if (key === "pilots") {
        if (!["tactical", "classic"].includes(value)) throw Error("Invalid pilot mode.");
        experience.pilots = value;
        clearSteeringQueries();
        return value;
      }
      if (key === "factionTactics") {
        if (typeof value !== "boolean") throw Error("Invalid faction tactics option.");
        experience.factionTactics = value;
        factionTacticsUI();
        return value;
      }
      if (key === "travel") {
        if (!["deliberate", "classic"].includes(value)) throw Error("Invalid travel preference.");
        livingOptions.travel = value;
        return value;
      }
      if (["pointDefense", "beams"].includes(key)) {
        if (typeof value !== "boolean") throw Error("Invalid arsenal option.");
        terranOptions[key] = value;
        return value;
      }
      if (key === "escalation") {
        if (typeof value !== "boolean") throw Error("Invalid arsenal option.");
        escalationOptions.enabled = value;
        if (!value) {
          for (const s of ships) for (const m of s.extraArsenal?.mounts || []) if (["firing", "charging", "burst"].includes(m.state)) coolEscalation(m, 1, s);
        }
        return value;
      }
      throw Error("Unknown battle option.");
    }
    function setSimulationSpeed(value, cinematic = false) {
      const routedCommand = routeSimulationAction("setSimulationSpeed", arguments);
      if (routedCommand) return routedCommand;
      const n = Number(value);
      if (!Number.isFinite(n)) {
        updateSpeedHUD();
        return;
      }
      if (!cinematic) cinematicRestore = null;
      options.speed = clamp(Math.round(n / SPEED_STEP) * SPEED_STEP, SPEED_MIN, SPEED_MAX * battleTimeFactor());
      accum = 0;
      lastLoad = 1;
      resetSpeedMeter();
      updateSpeedHUD();
    }
    const perfRecorder = { enabled: false, cap: 512, stats: /* @__PURE__ */ new Map(), enable(on = true) {
      this.enabled = !!on;
      this.reset();
      return this.enabled;
    }, record(name, ms) {
      if (!this.enabled) return;
      let s = this.stats.get(name);
      if (!s) {
        s = { buf: new Float32Array(this.cap), n: 0, i: 0, count: 0, totalMs: 0 };
        this.stats.set(name, s);
      }
      s.buf[s.i] = ms;
      s.i = (s.i + 1) % this.cap;
      if (s.n < this.cap) s.n++;
      s.count++;
      s.totalMs += ms;
    }, count(name, by = 1) {
      if (!this.enabled) return;
      let s = this.stats.get(name);
      if (!s) {
        s = { buf: new Float32Array(this.cap), n: 0, i: 0, count: 0, totalMs: 0 };
        this.stats.set(name, s);
      }
      s.count += by;
    }, reset() {
      this.stats.clear();
    }, report() {
      if (!this.enabled) return { enabled: false };
      const out = { enabled: true, cap: this.cap, requested: speedMeter.requested, actual: speedMeter.actual, stages: {} };
      for (const [name, s] of this.stats) {
        const a = Array.from(s.buf.slice(0, s.n)).sort((x, y) => x - y);
        const q = (p) => a.length ? +a[Math.min(a.length - 1, Math.floor(p * a.length))].toFixed(4) : 0;
        out.stages[name] = { count: s.count, n: s.n, totalMs: +s.totalMs.toFixed(3), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: a.length ? +a[a.length - 1].toFixed(4) : 0 };
      }
      return out;
    } };
    class Grid {
      constructor(cell) {
        this.cell = cell;
        this.cells = /* @__PURE__ */ new Map();
        this.active = [];
        this.builds = 0;
        this.inserts = 0;
        this.maxOccupancy = 0;
        this.totalCandidates = 0;
        this.lastCandidates = 0;
      }
      key(x, y) {
        return y * 16384 + x;
      }
      build(items) {
        this.builds++;
        for (const a of this.active) {
          a.length = 0;
          a.maxHull = 0;
        }
        this.active.length = 0;
        for (const q of items) {
          if (q.alive === false || q.transit) continue;
          const k = this.key(Math.floor(q.x / this.cell), Math.floor(q.y / this.cell));
          let bucket = this.cells.get(k);
          if (!bucket) {
            bucket = [];
            this.cells.set(k, bucket);
          }
          if (!bucket.length) this.active.push(bucket);
          bucket.maxHull = q.r <= bucket.maxHull ? bucket.maxHull : Number.isFinite(q.r) ? q.r : Infinity;
          bucket.push(q);
          if (bucket.length > this.maxOccupancy) this.maxOccupancy = bucket.length;
        }
        if (this.cells.size > Math.max(256, this.active.length * 4)) {
          const live = /* @__PURE__ */ new Map();
          for (const a of this.active) if (a.length) live.set(this.key(Math.floor(a[0].x / this.cell), Math.floor(a[0].y / this.cell)), a);
          this.cells = live;
        }
      }
      insert(q) {
        if (q.alive === false || q.transit) return;
        this.inserts++;
        const k = this.key(Math.floor(q.x / this.cell), Math.floor(q.y / this.cell));
        let a = this.cells.get(k);
        if (!a) {
          a = [];
          this.cells.set(k, a);
        }
        if (!a.length) this.active.push(a);
        a.maxHull = q.r <= a.maxHull ? a.maxHull : Number.isFinite(q.r) ? q.r : Infinity;
        a.push(q);
      }
      near(x, y, r, out = []) {
        if (v2Engine.queryCache && r >= this.cell * 2) return V2Core.gridNear(this, x, y, r, out);
        out.length = 0;
        const c = this.cell, iy0 = Math.floor((y - r) / c), iy1 = Math.floor((y + r) / c), ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c);
        for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) {
          const b = this.cells.get(this.key(ix, iy));
          if (b) for (const q of b) out.push(q);
        }
        this.lastCandidates = out.length;
        this.totalCandidates += out.length;
        return out;
      }
      nearHull(x, y, r, reach, out = []) {
        out.length = 0;
        const c = this.cell, iy0 = Math.floor((y - r) / c), iy1 = Math.floor((y + r) / c), ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c);
        for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) {
          const b = this.cells.get(this.key(ix, iy));
          if (!b) continue;
          const maxR = Number.isFinite(b.maxHull) ? b.maxHull : Infinity, slack = maxR * 1.25 + reach;
          if (Math.max(ix * c - x, x - (ix + 1) * c) > slack || Math.max(iy * c - y, y - (iy + 1) * c) > slack) continue;
          for (const q of b) {
            const limit = q.r * 1.25 + reach;
            if (Math.abs(q.x - x) > limit || Math.abs(q.y - y) > limit) continue;
            out.push(q);
          }
        }
        this.lastCandidates = out.length;
        this.totalCandidates += out.length;
        return out;
      }
      nearBuckets(x, y, r, out = []) {
        out.length = 0;
        if (v2Engine.queryCache && r >= this.cell * 2) {
          const items = V2Core.gridNear(this, x, y, r, []);
          if (items.length) out.push(items);
          return out;
        }
        const c = this.cell, iy0 = Math.floor((y - r) / c), iy1 = Math.floor((y + r) / c), ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c);
        let count = 0;
        for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) {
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
    class StaticGrid {
      constructor(cell) {
        this.cell = cell;
        this.cells = /* @__PURE__ */ new Map();
        this.serial = 0;
        this.revision = 0;
        this.count = 0;
      }
      build(items) {
        this.revision++;
        this.count = items.length;
        this.cells.clear();
        for (const q of items) {
          if (q.alive === false) continue;
          const r = q.r, c = this.cell;
          for (let iy = Math.floor((q.y - r) / c); iy <= Math.floor((q.y + r) / c); iy++) for (let ix = Math.floor((q.x - r) / c); ix <= Math.floor((q.x + r) / c); ix++) {
            const key = iy * 16384 + ix;
            let a = this.cells.get(key);
            if (!a) {
              a = [];
              this.cells.set(key, a);
            }
            a.push(q);
          }
        }
      }
      near(x, y, r, out = []) {
        out.length = 0;
        const mark = ++this.serial, c = this.cell, iy0 = Math.floor((y - r) / c), iy1 = Math.floor((y + r) / c), ix0 = Math.floor((x - r) / c), ix1 = Math.floor((x + r) / c), x0 = x - r, x1 = x + r, y0 = y - r, y1 = y + r;
        for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) {
          const a = this.cells.get(iy * 16384 + ix);
          if (!a) continue;
          for (const q of a) {
            if (q._staticMark === mark) continue;
            q._staticMark = mark;
            if (q.x + q.r >= x0 && q.x - q.r <= x1 && q.y + q.r >= y0 && q.y - q.r <= y1) out.push(q);
          }
        }
        return out;
      }
    }
    const sg = new Grid(220);
    const rg = new StaticGrid(360);
    const scratch = [];
    const scratch2 = [];
    const hitScratch = [];
    const goalScratch = [];
    const reclaimScratch = [];
    const scanBucketScratch = [];
    const clearScratch = [];
    const blastLineScratch = [];
    const debrisTraceScratch = [];
    const interceptScratch = [];
    const droneContactScratch = [];
    const biterContactScratch = [];
    const pointDefenseScratch = [];
    const flakMountScratch = [];
    const componentPdScratch = [];
    const escalationPdScratch = [];
    const CARRIER_CLASSES = /* @__PURE__ */ new Set(["carrier", "flagship", "bastion"]);
    const LINE_SHIPS = /* @__PURE__ */ new Set(["frigate", "destroyer", "cruiser", "battleship"]);
    const MAJOR_HULLS = /* @__PURE__ */ new Set(["cruiser", "battleship", "carrier", "flagship", "bastion"]);
    const REPAIRABLE = /* @__PURE__ */ new Set(["shipyard", "fortress", "hive", "anchor"]);
    const HEAVY_KINDS = /* @__PURE__ */ new Set(["rail", "gauss"]);
    function segCircle(x, y, ex, ey, cx, cy, r) {
      const dx = ex - x, dy = ey - y, ox = x - cx, oy = y - cy, A = dx * dx + dy * dy, C = ox * ox + oy * oy - r * r;
      if (C < -1e-3) return 0;
      if (A < 1e-14) return Infinity;
      const B = ox * dx + oy * dy;
      if (B >= 0) return Infinity;
      const det = B * B - A * C;
      if (det < 0) return Infinity;
      const t = (-B - Math.sqrt(det)) / A;
      return t >= -1e-7 && t <= 1 ? Math.max(0, t) : Infinity;
    }
    function safePoint(x, y, r) {
      if (clearAt(x, y, r)) return { x, y };
      for (let ring = 1; ring <= 45; ring++) {
        const rr = ring * (r * 0.65 + 22), steps = Math.min(80, 12 + ring * 3), offset = rand(0, TAU);
        for (let i = 0; i < steps; i++) {
          const a = offset + i / steps * TAU, px = clamp(x + Math.cos(a) * rr, r + 16, W - r - 16), py = clamp(y + Math.sin(a) * rr, r + 16, H - r - 16);
          if (clearAt(px, py, r)) return { x: px, y: py };
        }
      }
      return null;
    }
    function notice(...args) {
      return host.view?.("notice", args);
    }
    function log(text, team = -1) {
      events.unshift({ text, t: sim, team });
      events.length = Math.min(5, events.length);
      updateFeed();
    }
    function updateFeed(...args) {
      return host.view?.("updateFeed", args);
    }
    function addParticle(p) {
      if (particles.length < 2e3) particles.push(p);
    }
    function flash(x, y, size, kind = "flash", team = -1) {
      addParticle({ ...cleanVisuals && kind === "flash" ? { cleanOwned: true } : {}, x, y, vx: 0, vy: 0, life: kind === "marker" ? 1.8 : 0.18, max: kind === "marker" ? 1.8 : 0.18, size, kind, team });
    }
    function blast(x, y, size, team = -1, compact = false, death = false) {
      if (!cleanVisuals || !options.spectacle) Visual.impact(compact ? "fighter-loss" : "shock", x, y, size, "#ffb66d", 0, cleanVisuals ? contactPresentationTime() : sim);
      const life = compact ? 0.3 : 0.75;
      addParticle({ ...cleanVisuals ? { cleanOwned: true } : {}, x, y, vx: 0, vy: 0, life, max: life, size, kind: "blast", team });
      const n = Math.min(26, Math.ceil(size * 0.3) + 5);
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), v = rand(7, size * 1.1), sparkLife = rand(0.45, 2.2);
        addParticle({ ...cleanVisuals ? { cleanOwned: true } : {}, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: compact ? Math.min(0.35, sparkLife) : sparkLife, max: compact ? 0.35 : 2.2, size: rand(1.5, 4.2), kind: "spark", team });
      }
      if (options.spectacle) {
        Visual.impact("blast-hot", x, y, size, "#ffd9a0", 0, cleanVisuals ? contactPresentationTime() : sim, compact ? "compact" : void 0);
        const m = compact ? 6 : 12;
        for (let k = 0; k < m; k++) {
          const a = k * 2.39996, v = size * (0.9 + k % 4 * 0.35), emberLife = 0.6 + k % 5 * 0.22;
          addParticle({ ...cleanVisuals ? { cleanOwned: true } : {}, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: emberLife, max: emberLife * 1.4, size: 2 + k % 3, kind: "spark", team });
        }
      }
      if (options.shakes) {
        const deathKick = death && !livingOptions.reduceMotion ? Math.min(9, size * 0.09) : 0;
        shake = Math.max(shake, options.spectacle && !livingOptions.reduceMotion && !catastrophePrefs.reducedFlash ? Math.max(deathKick, Math.min(6, size * 0.04)) : Math.max(deathKick, Math.min(2.4, size * 0.02)));
      }
      audioHit(size, x, y, team >= 0 ? factionChoice[team] : null);
    }
    function newGroup(team, type) {
      const gr = { id: serialGroup++, team, type, members: [], x: 0, y: 0, vx: 0, vy: 0, alert: 0, phase: rand(0, TAU), lane: rand(-0.4, 0.4) };
      groups.push(gr);
      return gr;
    }
    const VX = { ARMOR: 1, FRAME: 2, INNER: 3, ENGINE: 4, CORE: 5, HANGAR: 6, BRIDGE: 7, GUN: 8, STRIPE: 9 };
    const templates = /* @__PURE__ */ new Map();
    let wrecks = [];
    let chips = [];
    let fractureSerial = 0;
    let labMode = false;
    let cutLast = null;
    const destruction = { removed: 0, detached: 0, impacts: 0, repairVoxels: 0 };
    const debrisGrid = new Grid(240);
    const debrisCleanup = { seconds: 3, fadeSeconds: 2 };
    const SPENT_HULK_GRACE = 15;
    function debrisBodyKey(b) {
      return (b.isWreck ? "wreck" : "ship") + ":" + b.id + ":" + (b._gen || 0);
    }
    function debrisReservations(skipGravetide) {
      const kept = /* @__PURE__ */ new Set(), add = (rows) => {
        for (const r of rows || []) {
          const owner2 = shipsById.get(r.ownerId);
          if (owner2?.alive && (owner2._gen || 0) === (r.ownerGen || 0) && r.expires > sim && (r.health === void 0 || r.health > 0)) kept.add(r.bodyKind + ":" + r.bodyId + ":" + (r.bodyGen || 0));
        }
      };
      if (exoticsEnabled && exotic) {
        const d = exotic.diagnostic();
        if (d.anchors || d.claims) {
          const state = exotic.snapshot();
          add(state.anchors);
          add(state.claims);
        }
      }
      if (sciFiEnabled && sciFi) {
        const controller = sciFi.controllers.conclave, d = controller.diagnostic();
        if (d.links || d.boarding) {
          const state = controller.capture();
          add(state.links);
          add(state.boarding);
        }
      }
      if (sciFiEnabled && sciFi) {
        const controller = sciFi.controllers.sporehost, d = controller.diagnostic();
        if (d.tendons || d.residues || d.colonies) {
          const state = controller.capture();
          add(state.tendons);
          add(state.residues);
          add(state.colonies);
        }
      }
      if (sciFiEnabled && sciFi && !skipGravetide) {
        const controller = sciFi.controllers.gravetide, d = controller.diagnostic();
        if (d.channels || d.tethers || d.flares) {
          const state = controller.capture();
          add(state.channels);
          add(state.tethers);
          add(state.flares);
        }
      }
      return kept;
    }
    function spentHulkEligible(s) {
      if (!spentHulksEnabled || gameEdition !== "v3" || !s.alive || s.isWreck || s.gravetidePuppet || s.sciFiDecoy || s.sciFiDrone || !s.vox || !s.componentState || s.transit || s.warp > 0 || s.nukeInbound || catastropheEnabled && catastrophe.activeHazard(s)) return false;
      const bp = s.model.blueprint, health = s.componentState.health;
      const critical = (i) => {
        const kind = bp.parts[i]?.kind;
        return kind === "bridge" || kind === "repair" || Components.catalog[kind]?.generation > 0;
      };
      for (let i = 0; i < bp.parts.length; i++) if (critical(i) && health[i] > 0) return false;
      const v = hullData(s);
      for (let i = 0; i < v.mat.length; i++) if (v.mat[i] && critical(s.model.partAt[i % v.plane])) return false;
      return true;
    }
    function retireSpentHulks() {
      if (!spentHulksEnabled || tick % 60 !== 0) return;
      let reservations = null;
      for (const s of ships) {
        if (!spentHulkEligible(s)) {
          if (s.spentHulkSince !== void 0) delete s.spentHulkSince;
          continue;
        }
        reservations ??= debrisReservations();
        if (reservations.has(debrisBodyKey(s))) {
          delete s.spentHulkSince;
          continue;
        }
        if (s.spentHulkSince === void 0) {
          s.spentHulkSince = sim;
          continue;
        }
        if (sim - s.spentHulkSince < SPENT_HULK_GRACE - 1e-7) continue;
        const v = hullData(s), cells = [];
        for (let i = 0; i < v.mat.length; i++) if (v.mat[i]) cells.push(i);
        if (catastropheEnabled) catastrophe.commitDeath(s, { by: -1, cause: "spent hull retirement" });
        recordCasualty(s, -1);
        s.alive = false;
        s.spentHulkRetiredAt = sim;
        delete s.spentHulkSince;
        selected.delete(s.id);
        if (sciFiEnabled && sciFi) sciFi.onDeath(s, -1);
        if (s.type === "fighter") unitRoster.fighters[s.team]--;
        else if (s.type === "bastion") unitRoster.bastions[s.team].delete(s);
        if (followId === s.id) followId = null;
        componentActors.delete(s);
        damageBatch.delete(s);
        steeringKernel.observe(s);
        if (cells.length) {
          const motion = expansionMotion(s), fragment = makeFragment(s, cells, s.x, s.y, 0, motion);
          if (fragment && !catastropheEnabled && !exoticsEnabled) inheritExpansionMotion(fragment, motion);
        }
      }
    }
    function debrisFadeSeconds() {
      return Math.min(debrisCleanup.fadeSeconds, debrisCleanup.seconds * 0.5);
    }
    function inheritedDebrisAge(s) {
      return s.isWreck ? Math.max(0, s.debrisAge ?? s.age ?? 0) : 0;
    }
    function debrisTimeRemaining(f) {
      return Math.max(0, debrisLifeSeconds(f.isWreck === true) - (f.debrisAge ?? f.age ?? 0), wreckSafetyEnabled() ? (f.debrisHoldUntil ?? 0) - sim : 0);
    }
    function debrisOpacity(f) {
      if (catastropheEnabled && catastrophe.activeHazard(f)) return 1;
      return clamp(Math.min(f.life, debrisTimeRemaining(f)) / debrisFadeSeconds(), 0, 1);
    }
    function discardWreckAt(index) {
      const f = wrecks[index];
      if (!f) return;
      if (catastropheEnabled) catastrophe.retireBody(f);
      f.alive = false;
      f.life = 0;
      damageBatch.delete(f);
      f.contactProxy = null;
      const sprite = f.vox?.sprite;
      if (sprite?.canvas) {
        sprite.canvas.width = 1;
        sprite.canvas.height = 1;
      }
      if (f.vox) f.vox.sprite = null;
      if (f.model && f.model !== f.vox) f.model.sprite = null;
      wrecks[index] = wrecks[wrecks.length - 1];
      wrecks.pop();
    }
    function updateDebrisCleanupHUD() {
      if (!$("debrisLifetime")) return;
      if ($("spentHulks")) {
        $("spentHulks").checked = spentHulksEnabled;
        $("spentHulks").disabled = gameEdition !== "v3" || !componentFleet;
      }
      $("debrisLifetime").value = String(debrisCleanup.seconds);
      $("debrisLifetime").setAttribute("aria-valuetext", debrisCleanup.seconds + " simulation seconds");
      $("debrisLifetimeValue").textContent = debrisCleanup.seconds + "s";
      $("debrisCleanupCount").textContent = wrecks.length.toLocaleString() + " wrecks \xB7 " + chips.length.toLocaleString() + " small fragments";
    }
    function setDebrisLifetime(value) {
      const routedCommand = routeSimulationAction("setDebrisLifetime", arguments);
      if (routedCommand) return routedCommand;
      const n = Number(value);
      if (!Number.isFinite(n)) {
        updateDebrisCleanupHUD();
        return;
      }
      if (shouldDeferGameAction()) {
        deferGameAction(() => setDebrisLifetime(n));
        return;
      }
      debrisCleanup.seconds = clamp(Math.round(n), 3, 30);
      const reservations = wreckSafetyEnabled() ? debrisReservations() : null;
      for (let i = wrecks.length - 1; i >= 0; i--) {
        const f = wrecks[i];
        if (catastropheEnabled && catastrophe.activeHazard(f) || reservations?.has(debrisBodyKey(f))) {
          if (wreckSafetyEnabled()) f.debrisHoldUntil = sim + debrisFadeSeconds();
          f.life = Math.max(DT * 2, debrisTimeRemaining(f));
          continue;
        }
        if (!f.alive || f.life <= 1e-7) {
          discardWreckAt(i);
          continue;
        }
        f.life = debrisTimeRemaining(f);
        if (f.life <= 1e-7) discardWreckAt(i);
      }
      for (let i = chips.length - 1; i >= 0; i--) {
        const f = chips[i];
        f.life = Math.min(f.life, debrisTimeRemaining(f));
        if (f.life <= 1e-7) {
          chips[i] = chips[chips.length - 1];
          chips.pop();
        }
      }
      debrisGrid.build(wrecks);
      updateHUD();
    }
    function clearBattleDebris() {
      const routedCommand = routeSimulationAction("clearBattleDebris", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(clearBattleDebris);
        return;
      }
      for (let i = wrecks.length - 1; i >= 0; i--) discardWreckAt(i);
      chips.length = 0;
      debrisGrid.build(wrecks);
      updateHUD();
      notice("Debris cleared. Active ships, weapons and souls-lost totals are unchanged.");
    }
    function setSpentHulks(value) {
      const routedCommand = routeSimulationAction("setSpentHulks", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(() => setSpentHulks(value));
        return;
      }
      spentHulksEnabled = value === true && gameEdition === "v3" && componentFleet;
      if (!spentHulksEnabled) {
        for (const s of ships) delete s.spentHulkSince;
        if (!wreckSafetyEnabled()) for (const f of wrecks) delete f.debrisHoldUntil;
      }
      updateDebrisCleanupHUD();
    }
    const vmScratch = [];
    const paintPalettes = [faction(0).palette.slice(), faction(1).palette.slice(), ["#000000", "#62707d", "#3a4856", "#837d72", "#748995", "#7a8d92", "#444e57", "#8b8e87", "#66665b", "#a0a7a5"]];
    function prand(n) {
      n = Math.imul(n ^ n >>> 16, 73244475);
      n = Math.imul(n ^ n >>> 16, 73244475);
      return ((n ^ n >>> 16) >>> 0) / 4294967295;
    }
    const paintCache = /* @__PURE__ */ new Map();
    function hullName(s) {
      return s.componentCustom ? s.model.blueprint.name : s.droneTender ? "Drone Tender" : s.biterBroodship ? "Biter Broodship" : profileName(s.team, s.type);
    }
    function gridComponents(mat, nx, ny, nz) {
      const cached = simulation.topology.get(mat);
      if (cached && cached.nx === nx && cached.ny === ny && cached.nz === nz) {
        simulation.topology.delete(mat);
        return cached.groups;
      }
      if (v2Engine.topology) return V2Core.components(mat, nx, ny, nz);
      const plane = nx * ny, seen = new Uint8Array(mat.length), queue = new Int32Array(mat.length), components = [];
      for (let i = 0; i < mat.length; i++) {
        if (!mat[i] || seen[i]) continue;
        let head = 0, tail = 0;
        queue[tail++] = i;
        seen[i] = 1;
        const cells = [];
        while (head < tail) {
          const k = queue[head++];
          cells.push(k);
          const z = k / plane | 0, rem = k - z * plane, y = rem / nx | 0, x = rem - y * nx;
          const push = (j) => {
            if (mat[j] && !seen[j]) {
              seen[j] = 1;
              queue[tail++] = j;
            }
          };
          if (x) push(k - 1);
          if (x < nx - 1) push(k + 1);
          if (y) push(k - nx);
          if (y < ny - 1) push(k + nx);
          if (z) push(k - plane);
          if (z < nz - 1) push(k + plane);
        }
        components.push(cells);
      }
      return components;
    }
    function topHeights(v) {
      const top = new Int8Array(v.nx * v.ny);
      top.fill(-1);
      for (let z = 0; z < v.nz; z++) for (let p = 0; p < top.length; p++) if (v.mat[p + z * top.length]) top[p] = z;
      return top;
    }
    function hullData(s) {
      return s.vox || s.model;
    }
    function editableHull(s) {
      if (s.vox) return s.vox;
      const t = s.model;
      s.vox = v2Engine.lazyMaterial ? V2Core.forkHull(t) : { ...t, mat: t.mat.slice(), hp: t.hp.slice(), top: t.top.slice(), sprite: null, dirty: true, version: 0 };
      return s.vox;
    }
    function initHull(s) {
      s.model = s.componentDesign ? componentModel(s.componentDesign, s.team) : modelTemplate(s.type, s.team);
      s.vox = null;
      s.structure = 1;
      s.systems = { engine: 1, weapons: 1, core: 1, hangar: 1, bridge: 1, turrets: [1, 1, 1] };
      s.damageSites = [];
      s.lastFracture = -1;
      s.damageBy = -1;
      if (s.model.componentVersion) {
        s.r = Math.max(s.r, s.model.boundingRadius);
        MAX_R = Math.max(MAX_R, s.r);
      }
      initCombatShip(s);
      if (!fleetWarfareEnabled && !blasterFighter(s) && !s.componentCustom && !Expansion.factions[s.factionKey] && !SciFi.moduleForFaction(s.factionKey) && s.factionKey !== "frontier") {
        initTerranArsenal(s);
        initEscalation(s);
        initInterceptor(s);
        initAncientShip(s);
      }
      if (s.model.componentVersion) initComponentShip(s);
      return s;
    }
    function validateComponentDesign(input, compact = compactFighters && gameEdition === "v3") {
      const report = Components.analyze(input), bp = report.blueprint;
      if (!(customFaction(bp.faction) ? Components.classes : V2Assets.designs[bp.faction]?.allowed)?.includes(bp.shipClass)) throw new Error("This faction does not build that ship class.");
      const d = shipDefinition(0, bp.shipClass, bp.faction, battlePacing, warshipCombat, compact), cs = d.r * 1.88 / Components.widths[bp.shipClass];
      let radius = 0;
      for (let p = 0; p < report.cells.length; p++) if (report.cells[p] >= 0) radius = Math.max(radius, Math.hypot(p % bp.width + 0.5 - bp.width / 2, Math.floor(p / bp.width) + 0.5 - bp.height / 2) * cs + cs * 0.72);
      if (radius > 420) throw new Error("This class has too large a grid. Use a smaller grid (maximum physical radius 420).");
      return report;
    }
    function componentModel(input, team, compact = compactFighters && gameEdition === "v3") {
      const report = validateComponentDesign(input, compact);
      if (!report.valid) throw new Error(report.errors.join(" "));
      const bp = report.blueprint, key = team + ":" + bp.id;
      const d = shipDefinition(team, bp.shipClass, bp.faction, battlePacing, warshipCombat, compact), existing = componentModels.get(key);
      if (existing && existing.cs === d.r * 1.88 / Components.widths[bp.shipClass]) return existing;
      const m = Components.compile(bp, { team, radius: d.r, materials: VX });
      m.compartments = createCompartmentPlan(m);
      componentModels.set(key, m);
      return m;
    }
    function componentPresetForRules(faction2, type, rules) {
      const custom = customFaction(faction2);
      if (custom) {
        const bp = Components.copy(CustomFactions.resolve(custom, type)?.blueprint || Components.blank(faction2, type));
        return rules.fleetWarfare !== FleetBalance.VERSION && rules.fighterBlasters === Components.FIGHTER_BLASTERS_VERSION ? Components.fighterRefit(bp) : bp;
      }
      const key = faction2 + ":" + type + ":" + JSON.stringify([rules.art, rules.combat, rules.armaments, rules.fighterBlasters, rules.hullDesigns, rules.fleetWarfare, rules.systems]);
      if (!componentBlueprints.has(key)) {
        let bp = Components.preset(faction2, type, V2Assets);
        if (rules.hullDesigns === Components.HULL_DESIGNS_VERSION) bp = Components.redesign(bp);
        if (rules.armaments === Components.REFIT_VERSION) bp = Components.refit(bp);
        if (rules.combat === Combat.VERSION) bp = Combat.reinforceBlueprint(bp, Components);
        if (rules.fighterBlasters === Components.FIGHTER_BLASTERS_VERSION) bp = Components.fighterRefit(bp);
        if (rules.fleetWarfare === FleetBalance.VERSION) bp = FleetBalance.refitStock(bp, Components);
        if (rules.systems === VFShipSystems.VERSION) bp = VFShipSystems.serviceRefit(bp, Components);
        componentBlueprints.set(key, bp);
      }
      return componentBlueprints.get(key);
    }
    function componentPreset(faction2, type) {
      if (gameEdition === "v3") return componentPresetForRules(faction2, type, { art: livingOptions.art, combat: warshipCombat ? Combat.VERSION : void 0, armaments: armamentRefit ? Components.REFIT_VERSION : void 0, fighterBlasters: fighterBlastersEnabled ? Components.FIGHTER_BLASTERS_VERSION : void 0, hullDesigns: hullDesignsEnabled ? Components.HULL_DESIGNS_VERSION : void 0, fleetWarfare: fleetWarfareEnabled ? FleetBalance.VERSION : void 0, systems: routedEnabled ? VFShipSystems.VERSION : void 0 });
      const bp = componentPresetLegacy(faction2, type);
      return routedEnabled && !customFaction(faction2) ? VFShipSystems.serviceRefit(bp, Components) : bp;
    }
    function componentPresetLegacy(faction2, type) {
      const custom = customFaction(faction2);
      if (custom) {
        const bp = Components.copy(CustomFactions.resolve(custom, type)?.blueprint || Components.blank(faction2, type));
        return fighterBlastersEnabled && gameEdition === "v3" ? Components.fighterRefit(bp) : bp;
      }
      const key = gameEdition + ":" + faction2 + ":" + type + ":" + warshipCombat + ":" + armamentRefit + ":" + fighterBlastersEnabled + ":" + hullDesignsEnabled;
      if (!componentBlueprints.has(key)) {
        let bp = Components.preset(faction2, type, V2Assets);
        if (hullDesignsEnabled && gameEdition === "v3") bp = Components.redesign(bp);
        if (armamentRefit) bp = Components.refit(bp);
        if (warshipCombat) bp = Combat.reinforceBlueprint(bp, Components);
        if (fighterBlastersEnabled && gameEdition === "v3") bp = Components.fighterRefit(bp);
        componentBlueprints.set(key, bp);
      }
      return componentBlueprints.get(key);
    }
    function stockComponentModel(type, team) {
      const key = "stock-blocks:" + gameEdition + ":" + factionChoice[team] + ":" + type + ":" + team + ":" + warshipCombat + ":" + armamentRefit + ":" + compactFighters + ":" + fighterBlastersEnabled + ":" + hullDesignsEnabled + ":" + fleetWarfareEnabled;
      if (templates.has(key)) return templates.get(key);
      const m = componentModel(componentPreset(factionChoice[team], type), team);
      templates.set(key, m);
      return m;
    }
    function componentDefinition(input, team, basis, paced = battlePacing, refined = warshipCombat, compact = compactFighters && gameEdition === "v3", enduring = enduranceEnabled, warfare = fleetWarfareEnabled, definitionRules = null) {
      const bp = validateComponentDesign(input, compact).blueprint, base2 = shipDefinition(team, bp.shipClass, bp.faction, paced, refined, compact, enduring, warfare), key = gameEdition + ":" + team + ":" + bp.id + ":" + JSON.stringify(base2) + ":" + JSON.stringify(basis);
      if (componentDefinitions.has(key)) return componentDefinitions.get(key);
      const stock = basis || Components.analyze(customFaction(bp.faction) ? Components.preset("aegis", bp.shipClass, V2Assets) : definitionRules ? componentPresetForRules(bp.faction, bp.shipClass, definitionRules) : componentPreset(bp.faction, bp.shipClass)), draft = Components.analyze(bp), out = Components.outputs(bp), normal = basis || Components.outputs(stock.blueprint);
      const massRatio = draft.mass / Math.max(0.1, stock.mass), thrustRatio = out.thrust / Math.max(1, normal.thrust), turnRatio = out.turn / Math.max(1, normal.turn), model = componentModel(bp, team, compact);
      const radius = model.boundingRadius;
      const definition = { ...base2, label: bp.name, r: radius, mass: base2.mass * massRatio, hp: Math.max(12, Math.round(base2.hp * draft.hull / stock.hull)), ...base2.combatHP !== void 0 ? { combatHP: Math.max(12, Math.round(base2.combatHP * draft.hull / stock.hull)) } : {}, v: base2.v * clamp(Math.sqrt(thrustRatio / Math.max(0.1, massRatio)), 0.15, 2), a: base2.a * clamp(thrustRatio / Math.max(0.1, massRatio), 0, 3), turn: base2.turn * clamp(turnRatio / Math.max(0.2, massRatio), 0.1, 2.5), sensor: out.sensor ? Math.max(base2.sensor, Math.min(5200, 800 + out.sensor * 400)) : 500, range: Math.max(300, ...bp.parts.map((p) => Components.weapons[p.kind]?.range || 0)), cd: 0.18, shot: 600, damage: 24 };
      componentDefinitions.set(key, definition);
      return definition;
    }
    function componentWeaponIndices(s) {
      const model = s.model, bp = model.blueprint, parts = bp.parts, state = s.componentState, mounts = state.mounts;
      let cached = componentWeaponIndexCache.get(s);
      if (!cached || cached.model !== model || cached.bp !== bp || cached.parts !== parts || cached.state !== state || cached.mounts !== mounts || cached.partCount !== parts.length || cached.mountCount !== mounts.length) {
        const indices = [];
        for (let i = 0; i < parts.length; i++) if (Components.weapons[parts[i].kind]) indices.push(i);
        cached = { model, bp, parts, state, mounts, partCount: parts.length, mountCount: mounts.length, indices };
        componentWeaponIndexCache.set(s, cached);
      }
      return cached.indices;
    }
    function pristineComponents(model) {
      let pristine = componentPristine.get(model);
      if (!pristine) {
        const health = model.blueprint.parts.map(() => 1);
        pristine = { health, output: Components.outputs(model.blueprint, health) };
        componentPristine.set(model, pristine);
      }
      return pristine;
    }
    function componentHealth(model, volume, force = false) {
      if (model === volume) return pristineComponents(model).health;
      let cached = componentHealthCache.get(volume);
      const revision = volume.version ?? 0;
      if (force || !cached || cached.revision !== revision) {
        cached = { revision, health: Components.health(model, volume) };
        componentHealthCache.set(volume, cached);
      }
      return cached.health;
    }
    function initComponentShip(s) {
      const bp = s.model.blueprint;
      if (blueprintUsesFrontier(bp) || blueprintUsesSciFi(bp)) enableDesignArsenal(bp);
      s.modelKey = s.model.key;
      delete s.componentDesign;
      const initial = pristineComponents(s.model).output;
      if (s.componentCustom) {
        const stock = Components.analyze(customFaction(bp.faction) ? Components.preset("aegis", bp.shipClass, V2Assets) : componentPreset(bp.faction, bp.shipClass)), normal = Components.outputs(stock.blueprint);
        s.componentBasis = { mass: stock.mass, hull: stock.hull, thrust: normal.thrust, turn: normal.turn };
        s.factionKey = bp.faction;
        s.shieldCap = initial.shield * 480 * (fleetWarfareEnabled ? FleetBalance.profiles[s.type]?.shieldCapacity || 1 : 1);
        s.shield = s.shieldCap;
        s.shieldRegen = initial.shield * 18 * (fleetWarfareEnabled ? FleetBalance.profiles[s.type]?.shieldRecovery || 1 : 1);
        s.shieldDelay = 4;
        s.shieldBanks = s.shieldCap ? Array.from({ length: 4 }, () => ({ energy: s.shieldCap / 4, cap: s.shieldCap / 4, lastHit: -1e3, rebootUntil: 0, online: true, pulse: -1e3 })) : null;
        s.shieldRx = s.r * 1.1 + 7;
        s.shieldRy = s.r * 0.66 + 7;
        s.interceptor = null;
        s.arsenal = null;
        s.extraArsenal = null;
        s.ancient = null;
      }
      s.componentState = { revision: -2, initial, health: bp.parts.map(() => 1), output: initial, energy: (initial.battery + 40) * (fleetWarfareEnabled ? FleetBalance.profiles[s.type]?.energyCapacity || 1 : 1), shieldRegen: s.shieldRegen || 0, mounts: bp.parts.map((p) => Components.weapons[p.kind] ? { angle: s.angle + p.rotation * Math.PI / 2, cooldown: 0, heat: 0, beam: null, ...Components.weapons[p.kind].frontier ? Frontier.initMount() : Components.weapons[p.kind].expansion ? SciFi.initMount(p.kind) : {} } : null), shots: 0 };
      const bind = (mounts, shield = false) => {
        for (const m of mounts || []) {
          const beam = !shield && (m.kind === "beam" || !!ESC_GUNS[m.weapon]?.beam || ["canticle", "judgement", "corona"].includes(m.kind)), preferred = shield ? "shield" : beam ? "laser" : m.kind === "pd" ? "flak" : null;
          let candidates = bp.parts.map((p, i) => ({ p, i })).filter(({ p }) => shield ? p.kind === "shield" : !!Components.weapons[p.kind]);
          const matching = candidates.filter(({ p }) => p.kind === preferred || beam && Components.weapons[p.kind]?.beam);
          if (matching.length) candidates = matching;
          let best = -1, score = Infinity;
          for (const { p, i } of candidates) {
            const size = Components.size(p), x = (p.x + size.w / 2 - s.model.nx / 2) * s.model.cs, y = (p.y + size.h / 2 - s.model.ny / 2) * s.model.cs, dd = (x - m.x) ** 2 + (y - m.y) ** 2;
            if (dd < score) {
              score = dd;
              best = i;
            }
          }
          m.componentPart = best;
          m.componentSupply = shield ? "shield" : beam || m.kind === "main" && Components.weapons[bp.parts[best]?.kind]?.energyOnly ? "energy" : "projectile";
          m.cells = [];
          m.health = [];
          m.healthTotal = 0;
          for (let p = 0; p < s.model.plane; p++) if (s.model.partAt[p] === best && best >= 0) for (let z = 0; z < s.model.nz; z++) {
            const i = p + z * s.model.plane;
            m.cells.push(i);
            m.health.push(s.model.hp[i]);
            m.healthTotal += s.model.hp[i];
          }
        }
      };
      bind(s.arsenal?.mounts);
      bind(s.extraArsenal?.mounts);
      bind(s.ancient?.mounts);
      bind(s.ancient?.emitters, true);
      componentActors.add(s);
      hasComponentShips = true;
      refreshComponentShip(s, true);
      if (catastropheEnabled) {
        ensureExpansionRuntime();
        catastrophe.initShip(s);
      }
      if (routedEnabled) {
        routed.state(s);
        routed.tick(s, DT, tick);
      }
    }
    function refreshComponentShip(s, force = false) {
      const state = s.componentState;
      if (!state || !s.alive) return;
      const revision = s.vox ? s.vox.version ?? 0 : -1, ionScale = sciFiEnabled && sciFi ? sciFiGenerationScale(s) : 1;
      if (!force && state.revision === revision && (!sciFiEnabled || sciFiPowerCache.get(s) === ionScale)) return;
      if (sciFiEnabled) sciFiPowerCache.set(s, ionScale);
      state.revision = revision;
      state.health = componentHealth(s.model, hullData(s), force);
      state.output = s.vox ? Components.outputs(s.model.blueprint, state.health) : pristineComponents(s.model).output;
      if (catastropheEnabled && catastrophe && s.catastrophe) {
        const power2 = catastrophe.powerScale(s);
        if (power2 < 1 && !(fleetWarfareEnabled && routedEnabled)) {
          const original = state.output, generation = original.generation * power2;
          state.output = { ...original, generation, power: original.demand > 0 ? Math.min(1, generation / original.demand) : power2, core: original.core * power2 };
        }
      }
      if (ionScale < 1) {
        const original = state.output, generation = original.generation * ionScale;
        state.output = { ...original, generation, power: original.demand > 0 ? Math.min(1, generation / original.demand) : ionScale, core: original.core * ionScale };
      }
      if (routedEnabled) routed.state(s);
      if (fleetWarfareEnabled) {
        refreshFleetOperations(s, true);
        return;
      }
      const out = state.output, initial = state.initial, power = out.bridge > 0 ? out.power : 0, ratio = (key) => clamp(out[key] / Math.max(0.01, initial[key]), 0, 1), turrets = [0, 0, 0], weights = [0, 0, 0];
      for (const i of componentWeaponIndices(s)) {
        const role = s.model.partRoles[i], part = s.model.blueprint.parts[i];
        if (role >= 2 && role <= 4) {
          weights[role - 2]++;
          turrets[role - 2] += (state.health[i] >= 0.25 && (part.kind === "laser" || Components.weapons[part.kind]?.energyOnly || out.ammo > 0) ? state.health[i] : 0) * power;
        }
      }
      for (let i = 0; i < 3; i++) turrets[i] /= Math.max(1, weights[i]);
      s.systems = { ...s.systems, engine: ratio("thrust") * power, weapons: turrets.reduce((a, b) => a + b, 0) / Math.max(1, weights.filter((n) => n > 0).length), core: ratio("core"), bridge: ratio("bridge"), hangar: ratio("hangar") * power, turrets };
      s.shieldRegen = state.shieldRegen * ratio("shield") * out.power;
      if (s.shieldBanks && out.shield <= 0) {
        for (const bank of s.shieldBanks) {
          bank.energy = 0;
          bank.online = false;
        }
        syncShieldTotal(s);
      }
    }
    const fleetOperationCache = /* @__PURE__ */ new WeakMap();
    function refreshFleetOperations(s, force = false) {
      const state = s.componentState;
      if (!state || !s.alive) return;
      const out = state.output, initial = state.initial, power = out.bridge > 0 ? out.power : 0, ammo = out.ammo, hangar = routedEnabled ? routed.systemPower(s, "hangar") : null, previous = fleetOperationCache.get(s);
      if (!force && previous?.state === state && previous.out === out && previous.health === state.health && previous.power === power && previous.ammo === ammo && previous.hangar === hangar) return;
      fleetOperationCache.set(s, { state, out, health: state.health, power, ammo, hangar });
      const ratio = (key) => clamp(out[key] / Math.max(0.01, initial[key]), 0, 1), turrets = [0, 0, 0], weights = [0, 0, 0];
      for (const i of componentWeaponIndices(s)) {
        const role = s.model.partRoles[i], part = s.model.blueprint.parts[i];
        if (role >= 2 && role <= 4) {
          weights[role - 2]++;
          turrets[role - 2] += (state.health[i] >= 0.25 && (part.kind === "laser" || Components.weapons[part.kind]?.energyOnly || ammo > 0) ? state.health[i] : 0) * power;
        }
      }
      for (let i = 0; i < 3; i++) turrets[i] /= Math.max(1, weights[i]);
      s.systems = { ...s.systems, engine: ratio("thrust") * power, weapons: turrets.reduce((a, b) => a + b, 0) / Math.max(1, weights.filter((n) => n > 0).length), core: ratio("core"), bridge: ratio("bridge"), hangar: hangar ?? ratio("hangar") * power, turrets };
      s.shieldRegen = state.shieldRegen * ratio("shield") * out.power;
      if (s.shieldBanks && out.shield <= 0) {
        for (const bank of s.shieldBanks) {
          bank.energy = 0;
          bank.online = false;
        }
        syncShieldTotal(s);
      }
    }
    const mountGeometryCache = /* @__PURE__ */ new WeakMap();
    const mountBodyPoseCache = /* @__PURE__ */ new WeakMap();
    function componentMountPose(s, p) {
      let geometry = mountGeometryCache.get(p);
      if (!geometry || geometry.model !== s.model || geometry.px !== p.x || geometry.py !== p.y || geometry.rotation !== p.rotation) {
        const size = Components.size(p);
        geometry = { model: s.model, px: p.x, py: p.y, rotation: p.rotation, x: (p.x + size.w / 2 - s.model.nx / 2) * s.model.cs, y: (p.y + size.h / 2 - s.model.ny / 2) * s.model.cs };
        mountGeometryCache.set(p, geometry);
      }
      let pose = mountBodyPoseCache.get(s);
      if (!pose || pose.angle !== s.angle) {
        pose = { angle: s.angle, c: Math.cos(s.angle), s: Math.sin(s.angle) };
        mountBodyPoseCache.set(s, pose);
      }
      return { x: s.x + geometry.x * pose.c - geometry.y * pose.s, y: s.y + geometry.x * pose.s + geometry.y * pose.c };
    }
    function expansionWorld() {
      return { ships, wrecks, rounds, sim, tick };
    }
    function expansionAngularVelocity(b) {
      return b.isWreck ? b.w || 0 : thrusterPhysics && b.componentState ? (b.driveOmega || 0) + (b.impactSpin || 0) : (b.omega || 0) + (b.impactSpin || 0) - (b.omegaImpactSpin || 0);
    }
    function expansionPointVelocity(b, p) {
      const c = Math.cos(b.angle), a = Math.sin(b.angle), aroundCOM = b.isWreck || thrusterPhysics && b.componentState, cx = b.x + (aroundCOM ? c * (b.comX || 0) - a * (b.comY || 0) : 0), cy = b.y + (aroundCOM ? a * (b.comX || 0) + c * (b.comY || 0) : 0), omega = expansionAngularVelocity(b);
      return { x: b.vx - omega * (p.y - cy), y: b.vy + omega * (p.x - cx) };
    }
    function expansionMotion(b) {
      const c = Math.cos(b.angle), a = Math.sin(b.angle), aroundCOM = b.isWreck || thrusterPhysics && b.componentState;
      return { x: b.x + (aroundCOM ? c * (b.comX || 0) - a * (b.comY || 0) : 0), y: b.y + (aroundCOM ? a * (b.comX || 0) + c * (b.comY || 0) : 0), vx: b.vx, vy: b.vy, w: expansionAngularVelocity(b) };
    }
    function inheritExpansionMotion(b, m) {
      const c = Math.cos(b.angle), a = Math.sin(b.angle), aroundCOM = b.isWreck || thrusterPhysics && b.componentState, x = b.x + (aroundCOM ? c * (b.comX || 0) - a * (b.comY || 0) : 0), y = b.y + (aroundCOM ? a * (b.comX || 0) + c * (b.comY || 0) : 0);
      b.vx = m.vx - m.w * (y - m.y);
      b.vy = m.vy + m.w * (x - m.x);
      if (b.isWreck) b.w = m.w;
    }
    function blueprintUsesExotics(bp) {
      return bp?.parts?.some((p) => Components.weapons[p.kind]?.exotic) === true;
    }
    function blueprintUsesFrontier(bp) {
      return bp?.parts?.some((p) => Components.weapons[p.kind]?.frontier) === true;
    }
    function blueprintUsesSciFi(bp) {
      return SciFi.uses(bp);
    }
    function enableDesignArsenal(bp) {
      if (blueprintUsesSciFi(bp) && !sciFiEnabled) {
        sciFiEnabled = true;
        catastropheEnabled = true;
        componentFleet = true;
        ensureExpansionRuntime();
        ensureSciFiRuntime();
        for (const s of componentActors) if (s.alive) catastrophe.initShip(s);
      }
      if (blueprintUsesFrontier(bp) && !frontierEnabled) {
        frontierEnabled = true;
        catastropheEnabled = true;
        componentFleet = true;
        ensureExpansionRuntime();
        for (const s of componentActors) if (s.alive) catastrophe.initShip(s);
      }
      if (exoticsEnabled || !blueprintUsesExotics(bp)) return;
      exoticsEnabled = true;
      componentFleet = true;
      ensureExpansionRuntime();
      for (const s of ships) if (s.alive) s.omegaImpactSpin = s.impactSpin || 0;
    }
    function expansionBodies(x, y, r) {
      return [...sg.near(x, y, r + MAX_R, []), ...debrisGrid.near(x, y, r + MAX_R + 80, [])].filter((b) => b.alive && !b.transit && !(b.warp > 0) && Math.hypot(b.x - x, b.y - y) <= r + b.r);
    }
    function expansionWrecks(x, y, r) {
      return debrisGrid.near(x, y, r + MAX_R + 80, []).filter((b) => b.alive && !b.transit && !(b.warp > 0) && Math.hypot(b.x - x, b.y - y) <= r + b.r);
    }
    function expansionContact(x, y, ex, ey, opts = {}) {
      const length = Math.hypot(ex - x, ey - y), p = { x, y, r: 0.35, team: -1 };
      let best = 1.000001, result = null;
      for (const a of rg.near((x + ex) / 2, (y + ey) / 2, length / 2 + 2, [])) {
        const t = segCircle(x, y, ex, ey, a.x, a.y, a.r + p.r);
        if (t < best) {
          best = t;
          result = { body: a, kind: "terrain", t };
        }
      }
      for (const b of opts.terrainOnly ? [] : expansionBodies((x + ex) / 2, (y + ey) / 2, length / 2 + 2)) {
        const kind = b.isWreck ? "wreck" : "ship", key = kind + ":" + b.id + ":" + (b._gen || 0);
        if (b.id === opts.ignoreId && kind === (opts.ignoreKind || "ship") || opts.ignoreIds?.includes(key)) continue;
        const sh = rayShield(b, p, ex, ey, 1, 1);
        if (sh && sh.t < best) {
          best = sh.t;
          result = { body: b, kind: "shield", shieldIndex: sh.index, index: sh.index, t: best };
        }
        const h = traceHullWide(b, p, ex, ey, 1, 1);
        if (h && h.t < best) {
          best = h.t;
          result = { body: b, kind: b.isWreck ? "wreck" : "hull", cell: h.i, i: h.i, partIndex: b.model.partAt?.[h.i % (b.model.plane || b.model.nx * b.model.ny)] ?? -1, t: best };
        }
      }
      if (result) {
        result.x = x + (ex - x) * best;
        result.y = y + (ey - y) * best;
      }
      return result;
    }
    function projectileLaunchFrame(s, x, y) {
      if (!catastropheEnabled && !exoticsEnabled) return null;
      const v = expansionPointVelocity(s, { x, y });
      return { x, y, vx: v.x, vy: v.y, w: expansionAngularVelocity(s), jx: 0, jy: 0, torque: 0, points: [] };
    }
    function recordProjectileRecoil(frame, p) {
      if (!frame) return;
      const relx = p.vx - frame.vx + frame.w * (p.y - frame.y), rely = p.vy - frame.vy - frame.w * (p.x - frame.x), jx = -p.mass * (rigidEnabled ? relx : p.vx), jy = -p.mass * (rigidEnabled ? rely : p.vy);
      frame.jx += jx;
      frame.jy += jy;
      frame.torque += (p.x - frame.x) * jy - (p.y - frame.y) * jx;
      frame.points.push({ x: p.x, y: p.y, jx, jy });
    }
    function applyProjectileRecoil(s, frame) {
      if (!frame) return false;
      const square = frame.jx * frame.jx + frame.jy * frame.jy;
      if (square > 1e-16) impactImpulse(s, frame.x + frame.jy * frame.torque / square, frame.y - frame.jx * frame.torque / square, frame.jx, frame.jy);
      else for (const p of frame.points) if (p.jx || p.jy) impactImpulse(s, p.x, p.y, p.jx, p.jy);
      return true;
    }
    function expansionProjectile(spec) {
      const p = pooledRound({ age: 0, fuse: Infinity, r: spec.r || 1, damage: spec.damage || 0, color: spec.exotic ? "#c5e7ff" : "#ffb56d", weapon: { shield: 1, penetration: 0, ricochet: false, shards: 0 }, ...spec, source: spec.source ?? spec.sourceId ?? -1, maxAge: spec.maxAge ?? spec.life ?? 5, ivx: spec.vx, ivy: spec.vy });
      initRound(p);
      rounds.push(p);
      return p;
    }
    function expansionSolidContact(a, b) {
      if (!a.alive || !b.alive || a.transit || b.transit || a.warp > 0 || b.warp > 0) return null;
      const v = hullData(a), w = hullData(b);
      if (!v?.top || !w?.top) return null;
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (b.x - a.x) / d, ny = (b.y - a.y) / d;
      for (let i = 0; i < v.top.length; i++) {
        if (v.top[i] < 0) continue;
        const p = hullWorld(a, i % v.nx + 0.5, Math.floor(i / v.nx) + 0.5), q = toHull(b, p.x, p.y), x = Math.floor(q.x), y = Math.floor(q.y);
        if (x >= 0 && y >= 0 && x < w.nx && y < w.ny && w.top[x + y * w.nx] >= 0) return { x: p.x, y: p.y, nx, ny };
      }
      const ax = a.x - (a.px ?? a.x), ay = a.y - (a.py ?? a.y), bx = b.x - (b.px ?? b.x), by = b.y - (b.py ?? b.y);
      if (Math.hypot(ax - bx, ay - by) < Math.min(v.cs, w.cs) * 0.5) return null;
      for (let i = 0; i < v.top.length; i++) {
        if (v.top[i] < 0) continue;
        const xx = i % v.nx, yy = Math.floor(i / v.nx);
        if (xx > 0 && xx + 1 < v.nx && yy > 0 && yy + 1 < v.ny && v.top[i - 1] >= 0 && v.top[i + 1] >= 0 && v.top[i - v.nx] >= 0 && v.top[i + v.nx] >= 0) continue;
        const p = hullWorld(a, xx + 0.5, yy + 0.5), start = { x: p.x - ax + bx, y: p.y - ay + by, r: v.cs * 0.45 }, h = traceHullWide(b, start, p.x, p.y, 1, 1);
        if (h) return { x: start.x + (p.x - start.x) * h.t, y: start.y + (p.y - start.y) * h.t, nx: -h.nx, ny: -h.ny, aPoint: p, bPoint: hullWorld(b, h.x + 0.5, h.y + 0.5) };
      }
      return null;
    }
    function fleetFailureBlast(body, reactor, event) {
      if (!fleetWarfareEnabled) return false;
      const result = {}, energy = event.energy * (event.bulkhead ? 0.3 : 1);
      fleetStats.blastEnergy += event.energy;
      damageHull(body, event.x, event.y, energy, 1, 0, "internal", event.by, { bypassShield: true, sourceId: event.sourceId, catastrophe: event.id, cause: event.cause, defer: true, result });
      fleetStats.blastAllocated += result.spent || 0;
      for (const ray of result.rays || []) {
        let target = body, at = hullWorld(body, ray.x, ray.y), remaining = ray.energy;
        const c = Math.cos(body.angle), s = Math.sin(body.angle), dx = ray.dx * c - ray.dy * s, dy = ray.dx * s + ray.dy * c, end = { x: event.x + dx * event.radius, y: event.y + dy * event.radius };
        while (remaining > 1e-8 && (end.x - at.x) * dx + (end.y - at.y) * dy > 0) {
          const hit = expansionContact(at.x + dx * 0.01, at.y + dy * 0.01, end.x, end.y, { ignoreId: target.id, ignoreKind: target.isWreck ? "wreck" : "ship" });
          if (!hit?.body) break;
          target = hit.body;
          const response = {}, point = hit.cell === void 0 ? hit : hullWorld(target, hit.cell % target.model.plane % target.model.nx + 0.5, Math.floor(hit.cell % target.model.plane / target.model.nx) + 0.5);
          if (!target.model) break;
          damageHull(target, point.x, point.y, remaining, dx, dy, "catastrophe", event.by, { sourceId: event.sourceId, catastrophe: event.id, cause: event.cause, defer: true, result: response, materialMode: "ray" });
          fleetStats.blastAllocated += response.spent || 0;
          const next = response.rays?.[response.rays.length - 1];
          if (!next) break;
          remaining = response.residual;
          at = hullWorld(target, next.x, next.y);
          impactImpulse(target, point.x, point.y, dx * (response.spent || 0) * 0.05, dy * (response.spent || 0) * 0.05);
        }
      }
      return true;
    }
    function ensureExpansionRuntime() {
      if (catastrophe) return;
      catastropheArt = CatastropheArt.create(catastrophePrefs);
      catastrophe = Destruction.create({
        internalBlast: fleetFailureBlast,
        magazineCapacity: (b) => fleetWarfareEnabled ? FleetBalance.magazine(b.type) : WeaponFeel.magazine(b.type, enduranceEnabled),
        world: expansionWorld,
        components: Components,
        hull: hullData,
        revision(b, v) {
          return b.vox ? v.version : -1;
        },
        damage: damageHull,
        impulse: impactImpulse,
        destroy,
        projectile: expansionProjectile,
        effect: expansionEffect,
        query: expansionBodies,
        wreckQuery: expansionWrecks,
        contact: expansionSolidContact,
        pointVelocity: expansionPointVelocity,
        physicalFloor,
        completeHazards: () => fleetWarfareEnabled,
        spentHulks: () => wreckSafetyEnabled() && gameEdition === "v3",
        smallReactor(b) {
          return gameEdition === "v3" && compactFighters && b.type === "fighter";
        },
        smallMagazine(b) {
          return fighterSafetyEnabled && gameEdition === "v3" && compactFighters && b.type === "fighter";
        },
        localMagazineFailure(b, r, e) {
          damageHull(b, e.x, e.y, e.energy, 1, 0, "internal", e.by, { bypassShield: true, sourceId: e.sourceId, catastrophe: e.id, cause: "fighter ammunition failure", defer: true, reactorCells: new Set(r.indices) });
        },
        localReactorFailure(b, r, e) {
          damageHull(b, e.x, e.y, e.energy, 1, 0, "internal", e.by, { bypassShield: true, sourceId: e.sourceId, catastrophe: e.id, cause: "fighter reactor failure", defer: true, reactorCells: new Set(r.indices) });
        },
        surface(b, x, y, ex, ey) {
          const h = rayHull(b, x, y, ex, ey);
          return h ? hullWorld(b, h.x + 0.5, h.y + 0.5) : null;
        },
        obstruction(x, y, ex, ey, { source, target }) {
          const c = expansionContact(x, y, ex, ey, { ignoreId: source?.id, ignoreKind: source?.isWreck ? "wreck" : "ship" });
          return !!c && c.body !== target;
        }
      });
      exotic = ExoticArsenal.create({
        world: expansionWorld,
        dt: DT,
        hull: hullData,
        immediateMaterial: () => fleetWarfareEnabled,
        pose(b, i) {
          const p = b.model?.blueprint?.parts?.[i];
          return p ? componentMountPose(b, p) : { x: b.x, y: b.y };
        },
        firstContact: expansionContact,
        pointVelocity: expansionPointVelocity,
        projectile: expansionProjectile,
        nearby: expansionBodies,
        effect: expansionEffect,
        physicalFloor,
        damage(b, h) {
          if (h.contactKind === "terrain") return;
          const source = shipsById.get(h.sourceId), amount = h.amount * (fleetWarfareEnabled ? FleetBalance.damageScale(h.kind, source?.type) : Expansion.nativeDamageScale(source));
          if (h.contactKind === "shield") {
            absorbBank(b, h.shieldIndex, amount, { shield: 1, kind: h.kind }, h.x, h.y);
            return;
          }
          let x = h.x, y = h.y;
          if (gameEdition === "v3" && compactFighters && b.type === "fighter" && Number.isInteger(h.cell)) {
            const v = hullData(b);
            if (v.mat[h.cell]) {
              const i = h.cell % v.plane, q = hullWorld(b, i % v.nx + 0.5, Math.floor(i / v.nx) + 0.5);
              x = q.x;
              y = q.y;
            }
          }
          const kind = ["keelhook", "ripcord", "tidalYoke", "coronaCage"].includes(h.kind) ? "internal" : h.kind;
          damageHull(b, x, y, amount, 1, 0, kind, h.by, { defer: true, bypassShield: true, sourceId: h.sourceId, cause: h.kind });
        },
        coreCell(b) {
          const v = hullData(b);
          for (const r of b.catastrophe?.reactors || []) for (const i of r.indices) if (v.mat[i]) return i;
          return void 0;
        },
        shieldAt(b, q) {
          if (!b.shieldBanks || b.systems.core < 0.09) return null;
          const i = shieldSector(b, q.x, q.y), bank = b.shieldBanks[i];
          return bank?.online && bank.energy > 0 ? i : null;
        },
        impulse(b, h) {
          impactImpulse(b, h.x, h.y, h.jx, h.jy);
        },
        supported(b, i) {
          const s = b.componentState;
          return b.alive && !b.transit && !(b.warp > 0) && !!s && s.health[i] >= 0.25 && s.output.power > 0 && s.output.bridge > 0 && s.output.core > 0;
        },
        power(b, i, cost) {
          if (!(b.componentState.energy >= cost)) return false;
          b.componentState.energy -= cost;
          return true;
        },
        refundPower(b, i, cost) {
          b.componentState.energy += cost;
        },
        canAmmo(b, family, n) {
          return !catastropheEnabled || b.catastrophe?.magazines.reduce((sum, m) => sum + (m.status === "stable" || m.status === "compromised" ? m.reserve : 0), 0) >= n;
        },
        consumeAmmo(b, family, n) {
          return !catastropheEnabled || consumePhysicalAmmo(b, family, n);
        }
      });
    }
    function updateExoticMount(s, m, part, i, kit) {
      if (!exoticsEnabled) return;
      const target = saucerMountTarget(s, m, kit);
      if (!target) return;
      const pose = componentMountPose(s, part);
      m.angle = Math.atan2(target.y - pose.y, target.x - pose.x);
      if (exotic.fire({ ship: s, mount: m, part, partIndex: i, pose, target, weapon: kit })) {
        s.componentState.shots++;
        m.shots = (m.shots || 0) + 1;
        m.lastShot = sim;
        if (fleetWarfareEnabled) s.lastShot = sim;
      }
    }
    function expansionEffect(e) {
      if (fleetWarfareEnabled) e = recordFleetEvent(e);
      if (!catastropheEnabled && !exoticsEnabled) return;
      if (!cleanVisuals || e.kind !== "hull-loss") catastropheArt?.note(e);
      if (options?.director && !followId && ["reactor-warning", "reactor-meltdown", "section-detached", "debris-impact", "periapsis-release"].includes(e.kind)) {
        directorTimer = 0;
        const s = shipsById.get(e.shipId || (/^s:\d+$/.test(e.body) ? Number(e.body.slice(2)) : e.sourceId));
        if (s?.alive) directorTarget = s;
      }
      if (catastrophePrefs.slowdown && ["reactor-meltdown", "magazine-burst", "section-detached"].includes(e.kind) && !cinematicRestore) {
        cinematicRestore = { speed: options.speed, due: sim + 1 };
        setSimulationSpeed(Math.min(options.speed, 0.25 * battleTimeFactor()), true);
      }
      if (visible(e.x, e.y, e.radius || 25)) {
        const cue = /warning/.test(e.kind) ? [340, 0.22, 0.012, "sine"] : /burst|meltdown|impact|release/.test(e.kind) ? [42, 0.55, 0.03, "triangle"] : /arc|corona/.test(e.kind) ? [390, 0.16, 0.016, "sawtooth"] : /hook|stitch|ripcord/.test(e.kind) ? [115, 0.22, 0.016, "square"] : /Brake|Yoke|periapsis/.test(e.kind) ? [65, 0.32, 0.02, "sine"] : null;
        if (cue) tone(cue[0], cue[1], cue[2], (e.x - camera.x) * base * camera.z / cw, cue[3]);
      }
    }
    function restoreCinematicSpeed() {
      if (!cinematicRestore) return;
      const speed = cinematicRestore.speed;
      cinematicRestore = null;
      setSimulationSpeed(speed);
    }
    const expansionRefreshCache = /* @__PURE__ */ new WeakMap();
    function finishExpansionTick() {
      if (exoticsEnabled) exotic.update();
      if (sciFiEnabled) {
        ensureSciFiRuntime();
        sciFi.update();
      }
      if (catastropheEnabled) catastrophe.step(DT);
      if (!gpuTopologyEnabled) flushDamage();
      if (catastropheEnabled) {
        for (const b of componentActors) if (b.alive && b.componentState && b.catastrophe?.reactors.some((r) => r.status === "safe" || r.status === "spent" || r.status === "failing")) {
          const state = b.componentState, volume = hullData(b), revision = b.vox ? b.vox.version : -1, power = catastrophe.powerScale(b), old = expansionRefreshCache.get(b);
          if (!old || old.state !== state || old.volume !== volume || old.revision !== revision || old.power !== power || !Number.isFinite(revision)) {
            refreshComponentShip(b, true);
            expansionRefreshCache.set(b, { state, volume, revision, power });
          }
        }
      }
      if (cinematicRestore && sim >= cinematicRestore.due) restoreCinematicSpeed();
      retireSpentHulks();
    }
    function traceComponentBeam(s, x, y, angle, range, energy, weapon = { shield: 1 }) {
      if (fleetWarfareEnabled) energy *= FleetBalance.damageScale("beam", s.type);
      const nx = Math.cos(angle), ny = Math.sin(angle), ex = x + nx * range, ey = y + ny * range, p = { x, y, r: 0.35, team: s.team };
      let end = { x: ex, y: ey };
      for (let pass = 0; pass < 3 && energy > 0; pass++) {
        let first = null, best = 1, hull = null, shield = null, ordnance = null;
        for (const a of rg.near((x + ex) / 2, (y + ey) / 2, range / 2 + 2, [])) {
          const t = segCircle(x, y, ex, ey, a.x, a.y, a.r + p.r);
          if (t < best) {
            best = t;
            first = a;
          }
        }
        for (const a of sg.near((x + ex) / 2, (y + ey) / 2, range / 2 + MAX_R + 20, [])) {
          if (a === s || !a.alive || a.transit || a.warp > 0) continue;
          const sh = rayShield(a, p, ex, ey, 1, 1);
          if (sh && sh.t < best) {
            best = sh.t;
            first = a;
            shield = sh;
            hull = null;
          }
          const h = traceHullWide(a, p, ex, ey, 1, 1);
          if (h && h.t < best) {
            best = h.t;
            first = a;
            hull = h;
            shield = null;
          }
        }
        for (const a of debrisGrid.near((x + ex) / 2, (y + ey) / 2, range / 2 + MAX_R + 100, [])) {
          if (!a.alive || a.age < 0.1) continue;
          const h = traceHullWide(a, p, ex, ey, 1, 1);
          if (h && h.t < best) {
            best = h.t;
            first = a;
            hull = h;
            shield = null;
          }
        }
        if (weapon.pointDefense && sciFiEnabled) for (const q of terranIncoming.near((x + ex) / 2, (y + ey) / 2, range / 2 + 5, pointDefenseScratch)) {
          if (q.team === s.team || q._gone || q._intercepted) continue;
          const t = segCircle(x, y, ex, ey, q.x, q.y, (q.r || 1) + p.r);
          if (t < best) {
            best = t;
            first = q;
            ordnance = q;
            hull = null;
            shield = null;
          }
        }
        const bite = biterBlockContact(p, ex, ey, 0, 0, true);
        if (bite && bite.t < best) {
          best = bite.t;
          first = bite.biter;
          shield = null;
          hull = null;
          ordnance = null;
        }
        end = { x: x + (ex - x) * best, y: y + (ey - y) * best };
        if (!first) break;
        if (ordnance) {
          resolvePDHit({ x: end.x, y: end.y, team: s.team, source: s.id, damage: energy, kind: "pd" }, ordnance);
          break;
        }
        if (first.biter) {
          damageBiter(first, energy);
          energy = Math.max(0, energy - 1);
          continue;
        }
        if (shield && first.team !== s.team) {
          energy = absorbBank(first, shield.index, energy, weapon, end.x, end.y);
          continue;
        }
        if (hull && (first.isWreck || first.team !== s.team)) {
          const contact = hullWorld(first, hull.x + 0.5, hull.y + 0.5);
          damageHull(first, contact.x, contact.y, energy, nx, ny, "beam", s.team, { defer: true, bypassShield: true, sourceId: s.id });
          combatEffect("spark", contact.x, contact.y, 8, "#f0a7a4");
        }
        break;
      }
      if (typeof gpuBeamEnabled !== "undefined" && gpuBeamEnabled && typeof gpuBeamLastShots !== "undefined" && gpuBeamLastShots.length < 512) gpuBeamLastShots.push({ x, y, ex: end.x, ey: end.y, r: 0.35, selfId: s.id | 0 });
      return { x0: x, y0: y, x1: end.x, y1: end.y, left: 0.16, ...weapon.refit ? { color: weapon.color || "#f5e7b9", at: sim } : {}, ...cleanVisuals ? { at: sim - DT } : {} };
    }
    const componentTargetQueries = /* @__PURE__ */ new Map();
    let componentTargetBuild = -1;
    let componentTargetInsert = -1;
    let componentTargetCells = null;
    let componentTargetCell = 0;
    function componentTargetBuckets(s, r) {
      if (v2Engine.queryCache && r >= tactical.cell * 2) return tactical.nearBuckets(s.x, s.y, r, []);
      if (componentTargetBuild !== tactical.builds || componentTargetInsert !== tactical.inserts || componentTargetCells !== tactical.cells || componentTargetCell !== tactical.cell) {
        componentTargetQueries.clear();
        componentTargetBuild = tactical.builds;
        componentTargetInsert = tactical.inserts;
        componentTargetCells = tactical.cells;
        componentTargetCell = tactical.cell;
      }
      const c = tactical.cell, x0 = Math.floor((s.x - r) / c), x1 = Math.floor((s.x + r) / c), y0 = Math.floor((s.y - r) / c), y1 = Math.floor((s.y + r) / c), w = x1 - x0, h = y1 - y0;
      const key = x0 >= -8192 && x0 < 8192 && y0 >= -8192 && y0 < 8192 && w >= 0 && w < 256 && h >= 0 && h < 256 ? (((y0 + 8192) * 16384 + x0 + 8192) * 256 + w) * 256 + h : [x0, x1, y0, y1].join(":");
      let entry = componentTargetQueries.get(key);
      if (entry) {
        tactical.lastCandidates = entry.count;
        tactical.totalCandidates += entry.count;
        return entry.buckets;
      }
      if (componentTargetQueries.size >= 512) componentTargetQueries.clear();
      const buckets = tactical.nearBuckets(s.x, s.y, r, []);
      entry = { buckets, count: tactical.lastCandidates };
      componentTargetQueries.set(key, entry);
      return buckets;
    }
    function saucerMountTarget(s, m, kit) {
      const sourceSystem = systemOf(s), range = kit.range + s.r;
      const distance = (t) => {
        if (!t || !t.alive || t.team === s.team || t.transit || !(t.warp <= 0) || systemOf(t) !== sourceSystem || kit.capital && !(t.r >= 20)) return -1;
        const d = dist(s, t);
        return d < range + t.r ? d : -1;
      };
      let target = shipsById.get(m.targetId), targetDistance;
      const scanDue = tick >= (m.scanTick || 0);
      if (scanDue || m.targetId && (targetDistance = distance(target)) < 0) {
        const preferred = s.target, preferredDistance = distance(preferred);
        let best = preferredDistance >= 0 ? preferred : null, score = best ? preferredDistance * (kit.screen && best.r < 20 ? 0.15 : 1) : Infinity;
        for (const bucket of componentTargetBuckets(s, range + MAX_R)) for (const t of bucket) {
          const d = t === preferred ? preferredDistance : distance(t);
          if (d < 0) continue;
          const value = d * (kit.screen && t.r < 20 ? 0.15 : 1) * (t === preferred ? 0.85 : 1);
          if (value < score) {
            score = value;
            best = t;
          }
        }
        if (m.targetId !== best?.id) {
          m.charging = false;
          m.charge = 0;
        }
        m.targetId = best?.id || 0;
        m.scanTick = tick + 12;
        return best;
      }
      return (targetDistance === void 0 ? distance(target) : targetDistance) >= 0 ? target : null;
    }
    const GRAVE_TIDE_DEBRIS_SECONDS = 9;
    let gravetidePresenceTick = -1;
    let gravetidePresent = false;
    function gravetideOnField() {
      if (gravetidePresenceTick !== tick) {
        gravetidePresenceTick = tick;
        gravetidePresent = false;
        if (sciFiEnabled && sciFi) {
          for (const s of ships) if (s.alive && !s.isWreck && s.factionKey === "gravetide") {
            gravetidePresent = true;
            break;
          }
        }
      }
      return gravetidePresent;
    }
    function debrisLifeSeconds(isWreck) {
      return isWreck && gravetideOnField() ? Math.max(debrisCleanup.seconds, GRAVE_TIDE_DEBRIS_SECONDS) : debrisCleanup.seconds;
    }
    function gravetideWreckReady(w) {
      return w?.isWreck === true && w.alive !== false && !catastrophe.activeHazard(w) && !(w.debrisHoldUntil !== void 0 && w.debrisHoldUntil > sim) && !debrisReservations(true).has(debrisBodyKey(w));
    }
    const gravetideWreckScratch = [];
    function gravetideWreckTarget(s, m, kit, pose) {
      const range = kit.range + s.r, self = debrisBodyKey(s);
      let best = null, score = Infinity;
      for (const w of debrisGrid.near(pose.x, pose.y, range + MAX_R + 80, gravetideWreckScratch)) {
        if (!gravetideWreckReady(w)) continue;
        const d = dist(pose, w);
        if (d > range + w.r) continue;
        const contact = expansionContact(pose.x, pose.y, w.x, w.y, { ignoreIds: [self, debrisBodyKey(w)] });
        if (contact && contact.body !== w) continue;
        const value = d * (w.id === m.targetId ? 0.85 : 1);
        if (value < score) {
          score = value;
          best = w;
        }
      }
      return best;
    }
    function updateSaucerMount(s, m, part, index, kit) {
      const state = s.componentState, out = state.output;
      m.cooldown = Math.max(0, m.cooldown - DT);
      m.heat = Math.max(0, m.heat - DT * (0.4 + out.cooling * 0.3));
      if (state.health[index] < 0.25 || out.core <= 0 || out.bridge <= 0 || out.power <= 0) {
        m.charging = false;
        m.charge = 0;
        return;
      }
      const target = saucerMountTarget(s, m, kit);
      if (!target) {
        m.charging = false;
        m.charge = 0;
        return;
      }
      const pose = componentMountPose(s, part), speed = pacedShotSpeed(kit.speed, kit.kind), aim = aimVector(s, target, speed, pose.x, pose.y);
      const tracking = fleetWarfareEnabled ? FleetBalance.tracking(s.type, kit) : 3;
      m.angle += clamp(angdiff(aim.angle, m.angle), -DT * tracking, DT * tracking);
      if (m.cooldown > 0 || m.heat > 1.4 || state.energy < kit.energy || dist(pose, target) > kit.range + target.r || Math.abs(angdiff(aim.angle, m.angle)) > 0.12) return;
      if (!terranClearLane(s, pose.x, pose.y, target.x + target.vx * aim.time, target.y + target.vy * aim.time, 1)) {
        m.charging = false;
        m.charge = 0;
        return;
      }
      if (kit.charge) {
        if (!m.charging) {
          m.charging = true;
          m.charge = kit.charge;
          return;
        }
        m.charge = Math.max(0, m.charge - DT);
        if (m.charge > 0) return;
      }
      const factor = fleetWarfareEnabled || s.componentCustom ? 1 : Math.max(0.2, s.d.damage / 96) * (s.r >= 20 ? 3 : 1), energy = kit.damage * factor * state.health[index] * out.power, nx = Math.cos(m.angle), ny = Math.sin(m.angle), x = pose.x + nx * s.model.cs * 1.2, y = pose.y + ny * s.model.cs * 1.2;
      const weapon = { label: Components.catalog[part.kind].name, kind: kit.kind, color: Components.catalog[part.kind].color, shield: kit.shield, penetration: kit.penetration, ricochet: false, shards: 0, splash: kit.splash || 0 };
      const pattern = kit.kind === "veyra-disc" ? Veyra.launchPattern(kit, dist(pose, target), speed) : null, launch = projectileLaunchFrame(s, x, y);
      for (let i = 0; i < kit.pellets; i++) {
        const side = kit.pellets === 1 ? 0 : i / (kit.pellets - 1) * 2 - 1, angle = m.angle + side * (pattern?.fan || kit.fan), vx = Math.cos(angle) * speed + (launch ? launch.vx : s.vx), vy = Math.sin(angle) * speed + (launch ? launch.vy : s.vy);
        const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: s.team, source: s.id, factionKey: s.factionKey, damage: energy / kit.pellets, r: Math.max(0.8, Math.min(2.8, s.model.cs * 0.22)), kind: kit.kind, color: weapon.color, weapon, blastRadius: kit.splash || 0, age: 0, fuse: Infinity, maxAge: Math.max(4, kit.range / speed * 1.7) });
        if (pattern) {
          p.veyraDisc = true;
          p.guided = true;
          p.seekerTarget = target;
          p.targetId = target.id;
          p.systemId = systemOf(s);
          p.orbitSide = side;
          p.discTurn = pattern.turn;
          p.discFanLife = pattern.fanLife;
          p.discGuideLife = pattern.guideLife;
        }
        initRound(p);
        rounds.push(p);
        recordProjectileRecoil(launch, p);
      }
      Visual.shot(x, y, m.angle, s.model.cs * 3, kit.kind, sim);
      state.energy -= kit.energy;
      state.shots += kit.pellets;
      m.cooldown = kit.cd * pacedCycle(s, kit.kind);
      m.heat += 0.25;
      m.charging = false;
      m.charge = 0;
      s.lastShot = sim;
      if (!applyProjectileRecoil(s, launch)) impactImpulse(s, pose.x, pose.y, -nx * energy * 0.06, -ny * energy * 0.06);
      flash(x, y, 5 + s.r * 0.015);
      audioGun(s);
    }
    function frontierMagazineReserve(s) {
      if (fleetWarfareEnabled && routedEnabled) return routed.ammoAvailable(s);
      let reserve = 0;
      for (const row of s.catastrophe?.magazines || []) if (row.status !== "spent" && row.status !== "failing" && s.componentState.health[row.part] >= 0.25) reserve += row.reserve;
      return reserve;
    }
    function updateFrontierMount(s, m, part, index, kit) {
      if (!frontierEnabled) return;
      const state = s.componentState, out = state.output, heading = s.angle + part.rotation * Math.PI / 2;
      const speed = pacedShotSpeed(kit.speed, kit.kind);
      let target = null, aim = null, pose = null;
      if (kit.arc < Math.PI) m.angle = heading;
      Frontier.updateMount(m, kit, {
        dt: DT,
        cooling: 0.4 + out.cooling * 0.3,
        cycle: pacedCycle(s, kit.kind),
        online: state.health[index] >= 0.25 && out.core > 0 && out.bridge > 0 && out.power > 0 && !s.retreating,
        solution() {
          pose = componentMountPose(s, part);
          if (kit.kind === "pd") {
            if (m.cooldown > 0) return null;
            let score = Infinity;
            for (const q of terranIncoming.near(pose.x, pose.y, kit.range, flakMountScratch)) {
              if (q.team === s.team || q._gone || q._intercepted) continue;
              const dx = q.x - pose.x, dy = q.y - pose.y, range = Math.hypot(dx, dy);
              if (range > kit.range) continue;
              const vx = q.vx - s.vx, vy = q.vy - s.vy, approach = -(dx * vx + dy * vy) / (vx * vx + vy * vy || 1);
              if (approach < 0 || approach > 3 || Math.hypot(dx + vx * approach, dy + vy * approach) > s.r + 180) continue;
              const value = range + approach * 80;
              if (value < score) {
                target = q;
                score = value;
              }
            }
            if (!target) {
              target = s.target;
              if (!target?.alive || target.team === s.team || target.transit || target.warp > 0 || !["fighter", "bomber"].includes(target.type) || dist(pose, target) > kit.range + target.r) target = null;
            }
          } else {
            const previous = m.targetId;
            target = s.order?.kind === "attack" ? s.target : saucerMountTarget(s, m, kit);
            m.targetId = previous;
          }
          if (target && (target.team === s.team || target.transit || target.warp > 0 || target.alive === false)) target = null;
          if (!target) return null;
          aim = aimVector(s, target, speed, pose.x, pose.y);
          if (kit.arc < Math.PI) {
            m.angle = heading;
            if (Math.abs(angdiff(aim.angle, heading)) > kit.arc) return null;
          } else {
            const tracking = fleetWarfareEnabled ? FleetBalance.tracking(s.type, kit, kit.tracking) : kit.tracking;
            m.angle += clamp(angdiff(aim.angle, m.angle), -tracking * DT, tracking * DT);
          }
          if (Math.abs(angdiff(aim.angle, m.angle)) > 0.1 || dist(pose, target) > kit.range + (target.r || 0) || !terranClearLane(s, pose.x, pose.y, target.x + (target.vx || 0) * aim.time, target.y + (target.vy || 0) * aim.time, 0.6)) return null;
          return { id: target.id || target._impactId || 1 };
        },
        ready() {
          return state.energy >= kit.energy && frontierMagazineReserve(s) >= kit.ammoCost;
        },
        fire() {
          if (!consumePhysicalAmmo(s, part.kind, kit.ammoCost)) return false;
          const nx = Math.cos(m.angle), ny = Math.sin(m.angle), x = pose.x + nx * s.model.cs * 1.2, y = pose.y + ny * s.model.cs * 1.2, launch = projectileLaunchFrame(s, x, y), pellets = kit.pellets || 1;
          const damage = kit.damage * (fleetWarfareEnabled ? 1 : Frontier.nativeScale(s)) * state.health[index] * out.power, color = Components.catalog[part.kind].color;
          const weapon = { label: Components.catalog[part.kind].name, kind: kit.kind, color, shield: 1, penetration: kit.penetration, ricochet: false, shards: 0, splash: kit.splash || 0 };
          for (let n = 0; n < pellets; n++) {
            const angle = m.angle + (n - (pellets - 1) / 2) * (kit.spread || 0), vx = Math.cos(angle) * speed + launch.vx, vy = Math.sin(angle) * speed + launch.vy;
            const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: s.team, source: s.id, factionKey: s.factionKey, damage: damage / pellets, mass: kit.mass, r: kit.kind === "pd" ? 1.4 : kit.kind === "rocket" ? 2.2 : 1, kind: kit.kind, color, weapon, pd: kit.kind === "pd", blastRadius: kit.splash || 0, age: 0, fuse: Infinity, maxAge: kit.range / speed * 1.25 });
            initRound(p);
            rounds.push(p);
            recordProjectileRecoil(launch, p);
          }
          applyProjectileRecoil(s, launch);
          state.energy -= kit.energy;
          state.shots += pellets;
          s.lastShot = sim;
          Visual.shot(x, y, m.angle, s.model.cs * (kit.charge ? 4 : 2), kit.kind, sim);
          flash(x, y, kit.charge ? 12 : 4);
          audioGun(s, part.kind);
          return true;
        }
      });
    }
    function sciFiGenerationScale(s) {
      if (!sciFi || sciFi.powerScale(s) >= 1) return 1;
      const bp = s.model?.blueprint;
      if (!bp) return 1;
      const health = componentHealth(s.model, hullData(s)), owner2 = sciFi.controllers.freeworlds;
      let normal = 0, actual = 0;
      for (let i = 0; i < bp.parts.length; i++) {
        const generation = Components.catalog[bp.parts[i].kind].generation;
        if (generation > 0 && health[i] >= 0.25) {
          const output = generation * health[i];
          normal += output;
          actual += output * owner2.powerScale(s, i);
        }
      }
      return normal > 0 ? clamp(actual / normal, 0, 1) : 1;
    }
    function sciFiSupported(b, i) {
      const state = b?.componentState;
      return !!b?.alive && !b.isWreck && !b.transit && !(b.warp > 0) && !!state && state.health[i] >= 0.25 && state.output.power > 0 && state.output.core > 0 && state.output.bridge > 0;
    }
    function sciFiPoint(b, cell) {
      const v = b && hullData(b);
      if (!v?.mat?.[cell]) return null;
      const p = cell % v.plane;
      return hullWorld(b, p % v.nx + 0.5, Math.floor(p / v.nx) + 0.5);
    }
    function sciFiSyncRoster() {
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      for (const s of ships) {
        if (!s.alive) continue;
        if (s.type === "fighter") unitRoster.fighters[s.team]++;
        if (s.type === "bastion") unitRoster.bastions[s.team].add(s);
      }
      countFighters();
    }
    function sciFiRetire(b, reason) {
      if (!b?.alive) return;
      b.alive = false;
      b.sciFiRetired = reason;
      selected.delete(b.id);
      if (followId === b.id) followId = null;
      componentActors.delete(b);
      steeringKernel.observe(b);
    }
    function sciFiEditable(b) {
      const v = editableHull(b);
      V2Core.writableMaterial(v);
      return v;
    }
    function ensureSciFiRuntime() {
      if (sciFi) return;
      ensureExpansionRuntime();
      sciFiArt = SciFiPresentation.create({ enabled: () => combatPresentation, reducedMotion: () => warpCalm(), reducedFlash: () => catastrophePrefs.reducedFlash, time: () => sim });
      const resources = SciFiResources.create({
        world: expansionWorld,
        components: Components,
        hull: hullData,
        pose: (b, i) => componentMountPose(b, b.model.blueprint.parts[i]),
        point: sciFiPoint,
        supported: sciFiSupported,
        spawn,
        clearAt,
        presetHull: (faction2, type) => componentPreset(faction2, type),
        insideSystem: (b, x, y, r) => {
          if (arenaActive()) {
            const q = arenaBounds();
            return x >= q.x + r && x <= q.x + q.w - r && y >= q.y + r && y <= q.y + q.h - r;
          }
          const g = SYSTEMS[systemOf(b)];
          return labMode || !!g && Math.hypot(x - g.x, y - g.y) <= g.r - r - 80;
        },
        radius: (bp, team) => componentDefinition(bp, team).r,
        mass: updateMassProperties,
        refresh: refreshComponentShip,
        editable: sciFiEditable,
        retire: sciFiRetire,
        syncRoster: sciFiSyncRoster,
        pristineHP: (b) => b.model.hp,
        ammoReserve: frontierMagazineReserve,
        consumeAmmo: (b, family, n) => consumePhysicalAmmo(b, family, n),
        productionEnabled: () => arenaActive() || options.production === true,
        fighterCount: (team) => unitRoster.fighters[team],
        shieldSector: (b, q) => shieldSector(b, q.x, q.y),
        wreckEligible: gravetideWreckReady,
        pointVelocity: expansionPointVelocity,
        impulse(b, h) {
          impactImpulse(b, h.x, h.y, h.jx, h.jy);
        },
        damageCell(b, i, loss) {
          const v = sciFiEditable(b), before = v.hp[i];
          v.hp[i] = Math.max(0, before - loss);
          if (v.hp[i] === 0) v.mat[i] = 0;
          return before - v.hp[i];
        },
        repairCell(b, i, gain) {
          const v = sciFiEditable(b), before = v.hp[i];
          if (v.mat[i]) v.hp[i] = Math.min(b.model.hp[i], before + gain);
          return v.hp[i] - before;
        },
        materialChanged(b, change) {
          if (!fleetWarfareEnabled) {
            updateMassProperties(b);
            refreshComponentShip(b, true);
            refreshSystems(b);
            updateMassProperties(b);
            if (b.componentState) refreshComponentShip(b, true);
            return;
          }
          let batch = damageBatch.get(b);
          if (!batch) damageBatch.set(b, batch = { removed: 0, x: b.x, y: b.y, by: b.damageBy ?? -1 });
          batch.removed += change.removed;
          batch.cause = "material recovery";
          refreshSystems(b);
          markDamagePending(b);
          if (!fleetTickOpen) finishDamage(b);
        },
        notifyOwnership(b, previous, source) {
          if (b.team === 1) selected.delete(b.id);
          b.escortId = source.id;
          b.retreating = false;
          b.aiVel = null;
          claims.delete(b.id);
          clearSteeringQueries();
          squadronIndex = null;
          pilotFormationCache = null;
          steeringKernel.observe(b);
          log(hullName(b) + " assimilated by " + hullName(source), b.team);
        },
        effect(e) {
          sciFiArt.note({ ...e, time: sim });
          if (e.kind === "sci-fi-shield-drain" && e.bodyId) {
            const b = shipsById.get(e.bodyId);
            if (b && e.amount > 0) catastropheArt?.noteShieldImpact(b, shieldSector(b, e.x, e.y), e.x, e.y, sim);
          }
        }
      });
      sciFiHost = {
        world: expansionWorld,
        dt: () => DT,
        components: Components,
        hull: hullData,
        pose: (b, i) => componentMountPose(b, b.model.blueprint.parts[i]),
        point: sciFiPoint,
        supported: sciFiSupported,
        firstContact: expansionContact,
        nearby: expansionBodies,
        pointVelocity: expansionPointVelocity,
        dronePilot: shipPilot,
        ...resources,
        salvage(b, n, options2) {
          return catastrophe.activeHazard(b) ? 0 : resources.salvage(b, n, options2);
        },
        shieldAt(b, q) {
          if (!b.shieldBanks || b.systems.core < 0.09) return null;
          const index = shieldSector(b, q.x, q.y), bank = b.shieldBanks[index];
          return bank?.online && bank.energy > 0 ? index : null;
        },
        impulse(b, h) {
          impactImpulse(b, h.x, h.y, h.jx, h.jy);
        },
        damage(b, h) {
          if (h.amount > 0 && h.contactKind !== "terrain") damageHull(b, h.x, h.y, h.amount, 1, 0, "internal", h.by, { defer: true, bypassShield: true, sourceId: h.sourceId, cause: h.kind });
        },
        effect(e) {
          sciFiArt.note({ ...e, time: sim });
          expansionEffect(e);
        }
      };
      sciFi = SciFiArsenal.create(sciFiHost);
    }
    function sciFiProjectileHit(p, target, contact, shieldBlocked) {
      if (!p?.sciFi || !target?.model) return;
      ensureSciFiRuntime();
      const meta = p.sciFi, source = shipsById.get(meta.ownerId), cell = contact?.i ?? contact?.cell, point = Number.isInteger(cell) ? sciFiPoint(target, cell) : { x: p.x, y: p.y }, kind = p.sciFiPayload || meta.kind;
      sciFi.onHit({ kind, category: p.kind, amount: p.damage, source, owner: source, sourceId: meta.ownerId, sourceGen: meta.ownerGen, target, body: target, cell, point, round: p, mountPart: meta.mountPart, partIndex: Number.isInteger(cell) ? target.model.partAt?.[cell % target.model.plane] ?? -1 : -1, shieldIndex: shieldBlocked ? contact.index : void 0, shieldBlocked: shieldBlocked || meta.shieldBlocked === true, skipLearning: true, fleet: meta.fleet, contactKind: shieldBlocked ? "shield" : target.isWreck ? "wreck" : "hull" });
      sciFiArt.note({ kind: meta.kind, fleet: meta.fleet, time: sim, ...point, radius: Math.min(8, target.r * 0.25), phase: "hit" });
    }
    function guideSciFiProjectile(p) {
      const guide = p.sciFiGuide, target = shipsById.get(guide.targetId);
      guide.remainingRange = Math.max(0, guide.remainingRange - Math.hypot(p.vx, p.vy) * DT);
      if (guide.remainingRange <= 0 || !target?.alive || target.team === p.team || target.transit || target.warp > 0) return;
      const angle = Math.atan2(p.vy, p.vx), aim = Math.atan2(target.y - p.y, target.x - p.x), next = angle + clamp(angdiff(aim, angle), -guide.turn * DT, guide.turn * DT), speed = Math.hypot(p.vx, p.vy);
      changeFlight(p, Math.cos(next) * speed, Math.sin(next) * speed, "powered plasma guidance");
    }
    function componentAimTolerance(target, pose) {
      return hullDesignsEnabled ? Math.min(0.1, Math.max(1e-3, (target.r || 0.8) * 0.15 / Math.max(1, dist(pose, target)))) : 0.1;
    }
    function updateSciFiMount(s, m, part, index, kit) {
      if (!sciFiEnabled || s.sciFiDecoy) return;
      ensureSciFiRuntime();
      const state = s.componentState, out = state.output, heading = s.angle + part.rotation * Math.PI / 2, speed = kit.speed ? pacedShotSpeed(kit.speed, kit.kind) : 1e5;
      let target = null, aim = null, pose = null;
      if (kit.arc < Math.PI) m.angle = heading + clamp(angdiff(m.angle, heading), -kit.arc, kit.arc);
      SciFi.updateMount(m, kit, {
        ship: s,
        dt: DT,
        cooling: 0.4 + out.cooling * 0.3,
        cycle: pacedCycle(s, kit.kind),
        online: state.health[index] >= 0.25 && out.core > 0 && out.bridge > 0 && out.power > 0 && (!s.retreating || kit.activeDefense),
        shieldReserve() {
          return { current: s.shieldBanks?.reduce((n, b) => n + (b.online ? b.energy : 0), 0) || 0, max: s.shieldCap || 0 };
        },
        ready() {
          return state.energy >= kit.energy && (kit.energyOnly || frontierMagazineReserve(s) >= (kit.ammoCost || 1));
        },
        solution() {
          pose = componentMountPose(s, part);
          if (kit.kind === "pd") {
            let score = Infinity;
            for (const q of terranIncoming.near(pose.x, pose.y, kit.range, componentPdScratch)) {
              if (q.team === s.team || q._gone || q._intercepted) continue;
              const distance = dist(pose, q), dx = q.x - pose.x, dy = q.y - pose.y, vx = q.vx - s.vx, vy = q.vy - s.vy, approach = -(dx * vx + dy * vy) / (vx * vx + vy * vy || 1);
              if (distance > kit.range || approach < 0 || approach > 3 || Math.hypot(dx + vx * approach, dy + vy * approach) > s.r + 180) continue;
              if (distance < score) {
                target = q;
                score = distance;
              }
            }
            if (!target) {
              target = s.target;
              if (!target?.alive || target.team === s.team || !["fighter", "bomber"].includes(target.type) || dist(pose, target) > kit.range + target.r) target = null;
            }
          } else if (kit.wreckTargeting) {
            target = gravetideWreckTarget(s, m, kit, pose);
            if (!target && kit.wreckFallback) {
              const previous = m.targetId;
              target = s.order?.kind === "attack" ? s.target : saucerMountTarget(s, m, kit);
              m.targetId = previous;
            }
          } else {
            const previous = m.targetId;
            target = s.order?.kind === "attack" ? s.target : saucerMountTarget(s, m, kit);
            m.targetId = previous;
          }
          if (!target || !target.isWreck && target.team === s.team || target.transit || target.warp > 0 || target.alive === false) return null;
          aim = aimVector(s, target, speed, pose.x, pose.y);
          if (kit.arc < Math.PI && Math.abs(angdiff(aim.angle, heading)) > kit.arc) return null;
          const tracking = fleetWarfareEnabled ? FleetBalance.tracking(s.type, kit, kit.tracking || 2) : kit.tracking || 2;
          m.angle += clamp(angdiff(aim.angle, m.angle), -tracking * DT, tracking * DT);
          if (kit.arc < Math.PI) m.angle = heading + clamp(angdiff(m.angle, heading), -kit.arc, kit.arc);
          if (Math.abs(angdiff(aim.angle, m.angle)) > componentAimTolerance(target, pose) || dist(pose, target) > kit.range + (target.r || 0) || !target.isWreck && !terranClearLane(s, pose.x, pose.y, target.x + (target.vx || 0) * aim.time, target.y + (target.vy || 0) * aim.time, 0.6)) return null;
          return { id: target.id || target._impactId || 1 };
        },
        fire(solution, options2 = {}) {
          const ammo = kit.energyOnly ? 0 : kit.ammoCost || 1;
          if (!(state.energy >= kit.energy) || frontierMagazineReserve(s) < ammo) return false;
          const shieldCost = options2.shieldCost || 0;
          if (shieldCost > 0 && (!Number.isFinite(shieldCost) || s.shieldBanks?.reduce((n, b) => n + (b.online ? b.energy : 0), 0) < shieldCost)) return false;
          if (part.kind === "decoyScatterEmitter") {
            if (!sciFi.controllers.freeworlds.activate(part.kind, s, index, solution, { paid: true })) return false;
          } else if (part.kind === "latticeDroneLauncher") {
            if (!sciFi.controllers.conclave.activate({ ship: s, partIndex: index, target, paid: true })) return false;
          }
          if (ammo && !consumePhysicalAmmo(s, part.kind, ammo)) throw Error("A mounted salvo lost its reserved physical supply.");
          state.energy -= kit.energy;
          if (shieldCost) sciFiHost.drainShield(s, shieldCost);
          const damage = kit.damage * (fleetWarfareEnabled ? 1 : SciFi.nativeScale(s)) * state.health[index] * out.power * (options2.damageScale || 1), color = Components.catalog[part.kind].color, nx = Math.cos(m.angle), ny = Math.sin(m.angle), x = pose.x + nx * s.model.cs * 1.2, y = pose.y + ny * s.model.cs * 1.2;
          const weapon = { label: Components.catalog[part.kind].name, kind: kit.kind, color, shield: kit.shield || 1, jam: kit.jam || 0, penetration: kit.penetration || 0, ricochet: false, shards: 0, burn: kit.burn || 0, splash: kit.splash || 0 };
          if (kit.beam) {
            m.beam = traceComponentBeam(s, x, y, m.angle, kit.range, damage, { ...weapon, refit: true, sciFi: { fleet: kit.fleet, kind: part.kind, mountPart: index }, pointDefense: kit.pointDefense });
            sciFiArt.note({ kind: part.kind, fleet: kit.fleet, time: sim, x, y, angle: m.angle, points: [{ x: m.beam.x0, y: m.beam.y0 }, { x: m.beam.x1, y: m.beam.y1 }], phase: "shot" });
          } else if (!kit.noRound && kit.kind !== "drone") {
            const pellets = options2.pellets || kit.pellets || 1, launch = projectileLaunchFrame(s, x, y), budget = ammo / pellets;
            for (let n = 0; n < pellets; n++) {
              const angle = m.angle + (n - (pellets - 1) / 2) * (options2.spread ?? kit.spread ?? 0), vx = Math.cos(angle) * speed + launch.vx, vy = Math.sin(angle) * speed + launch.vy, meta = { version: SciFi.VERSION, fleet: kit.fleet, kind: part.kind, ownerId: s.id, ownerGen: s._gen || 0, mountPart: index, budget };
              const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: s.team, source: s.id, factionKey: s.factionKey, damage: damage / pellets, mass: kit.mass || 2e-3, r: kit.kind === "rocket" ? 1.5 : 0.8, kind: kit.kind, color, weapon, pd: kit.kind === "pd", blastRadius: kit.splash || 0, age: 0, fuse: Infinity, maxAge: kit.range / speed * 1.25, sciFi: meta, sciFiPayload: kit.payload || kit.mechanic || part.kind });
              if (kit.fleet === "sporehost") p.sporehost = { kind: part.kind, ownerId: s.id, ownerGen: s._gen || 0, mountPart: index, budget };
              if (kit.fleet === "conclave") p.conclave = { kind: part.kind, ownerId: s.id, ownerGen: s._gen || 0, mountPart: index, budget };
              if (kit.fleet === "gravetide") p.gravetide = { kind: part.kind, ownerId: s.id, ownerGen: s._gen || 0, mountPart: index, budget };
              if (kit.guidance) p.sciFiGuide = { targetId: target.id, turn: kit.guideTurn || 1, speed, remainingRange: kit.range };
              initRound(p);
              rounds.push(p);
              recordProjectileRecoil(launch, p);
            }
            applyProjectileRecoil(s, launch);
          }
          state.shots += kit.noRound || kit.kind === "drone" ? 1 : kit.pellets || 1;
          s.lastShot = sim;
          sciFiArt.note({ kind: part.kind, fleet: kit.fleet, time: sim, x, y, angle: m.angle, radius: Math.max(0.5, s.model.cs * 1.8), phase: "shot" });
          Visual.shot(x, y, m.angle, s.model.cs * 1.5, kit.kind, sim);
          flash(x, y, s.type === "fighter" ? 2 : 4);
          audioGun(s, part.kind);
          return true;
        }
      });
    }
    function updateComponentWeapons() {
      if (probeIsolation) return;
      let retired = false;
      for (const s of componentActors) {
        if (weaponFeelEnabled && (s.transit || s.warp > 0)) {
          for (const m of s.componentState?.mounts || []) if (m?.cycle) delete m.cycle;
        }
        if (!s.alive) {
          componentActors.delete(s);
          retired = true;
          continue;
        }
        if (!fleetWarfareEnabled && !blasterFighter(s) && !s.componentCustom && s.factionKey !== "veyra" && s.factionKey !== "frontier" && !Expansion.factions[s.factionKey] && !SciFi.moduleForFaction(s.factionKey) || s.transit || s.warp > 0) continue;
        refreshComponentShip(s);
        const state = s.componentState, out = state.output;
        if (!routedEnabled) state.energy = Math.min(out.battery + 40, state.energy + Math.max(0, out.generation - out.demand) * DT);
        const target = s.target?.alive && !s.target.transit && s.target.team !== s.team ? s.target : null, bp = s.model.blueprint;
        for (const i of componentWeaponIndices(s)) {
          const update = () => fleetWarfareEnabled ? updateFleetMount(s, i, state, out, target, bp) : updateLivingMount(s, i, state, out, target, bp);
          if (routedEnabled) routed.withMount(s, i, update);
          else update();
        }
      }
      if (retired) {
        hasComponentShips = componentActors.size > 0;
        refreshHullReach();
      }
    }
    function recordCleanShot(m) {
      const shots = m.feelShots || (m.feelShots = []);
      shots.push(sim);
      if (shots.length > 4) shots.shift();
    }
    function cleanCycleTarget(s, m, target) {
      return target?.alive && target.id === m.cycle?.target && !target.transit && target.warp <= 0 && target.team !== s.team;
    }
    function updateCleanMount(s, i, state, out, target, bp, kit) {
      const m = state.mounts[i], part = bp.parts[i];
      m.cooldown = Math.max(0, m.cooldown - DT);
      m.heat = Math.max(0, m.heat - DT * (0.4 + out.cooling * 0.3));
      if (m.beam) m.beam.left = Math.max(0, m.beam.left - DT);
      let pointDefense = false;
      if (fleetWarfareEnabled && part.kind === "flak" && terranOptions.pointDefense) {
        const pose2 = componentMountPose(s, part);
        let nearest = Infinity, incoming = null;
        for (const p of terranIncoming.near(pose2.x, pose2.y, kit.range, componentPdScratch)) {
          if (p.team === s.team || p._gone || p._intercepted) continue;
          const distance = Math.hypot(p.x - pose2.x, p.y - pose2.y);
          if (distance <= kit.range && distance < nearest) {
            nearest = distance;
            incoming = p;
          }
        }
        if (incoming) {
          target = Object.assign(Object.create(incoming), { id: incoming._impactId, alive: true, warp: 0, transit: null });
          pointDefense = true;
        }
      }
      if (!target || state.health[i] < 0.25 || out.core <= 0 || out.bridge <= 0 || out.power <= 0 || sim < (s.godJammedUntil || 0)) {
        delete m.cycle;
        return;
      }
      const pose = componentMountPose(s, part), speed = kit.speed ? pacedShotSpeed(kit.speed, kit.kind) : 1e5, aim = aimVector(s, target, speed, pose.x, pose.y), heading = s.angle + part.rotation * Math.PI / 2;
      const tracking = fleetWarfareEnabled ? FleetBalance.tracking(s.type, kit) : 3;
      m.angle += clamp(angdiff(aim.angle, m.angle), -DT * tracking, DT * tracking);
      if (m.cycle && !cleanCycleTarget(s, m, target)) {
        delete m.cycle;
        return;
      }
      if (kit.arc < Math.PI && Math.abs(angdiff(aim.angle, heading)) > kit.arc || dist(pose, target) > kit.range || Math.abs(angdiff(aim.angle, m.angle)) > 0.1) {
        if (m.cycle) delete m.cycle;
        return;
      }
      if (!m.cycle) {
        if (m.cooldown > 0 || m.heat > 1.4 || state.energy < kit.energy || !kit.energyOnly && part.kind !== "laser" && out.ammo <= 0) return;
        m.cycle = WeaponFeel.cycle(part.kind, kit.pellets || 1, target.id, sim, { simultaneous: /canister|shotgun|flechette/.test(part.kind + " " + kit.kind) });
        m.cycle.paid = 0;
        m.cooldown = kit.cd * pacedCycle(s, part.kind === "laser" ? "beam" : kit.kind);
      }
      const cycle = m.cycle;
      if (sim + 1e-8 < cycle.start + cycle.offsets[cycle.next]) return;
      if (lineBlocked(pose.x, pose.y, target.x, target.y, 1)) {
        delete m.cycle;
        return;
      }
      for (const ally of tactical.near((pose.x + target.x) / 2, (pose.y + target.y) / 2, Math.hypot(target.x - pose.x, target.y - pose.y) / 2 + MAX_R + 20, [])) if (ally !== s && ally.alive && !ally.transit && ally.warp <= 0 && ally.team === s.team && segCircle(pose.x, pose.y, target.x, target.y, ally.x, ally.y, ally.r + 1) < 0.97) {
        delete m.cycle;
        return;
      }
      while (cycle.next < cycle.count && sim + 1e-8 >= cycle.start + cycle.offsets[cycle.next]) {
        const k = cycle.next, cost = k === cycle.count - 1 ? kit.energy - cycle.paid : kit.energy / cycle.count, needsAmmo = part.kind !== "laser" && !kit.energyOnly;
        if (state.energy + 1e-9 < cost || needsAmmo && catastropheEnabled && !consumePhysicalAmmo(s, part.kind, 1)) {
          delete m.cycle;
          return;
        }
        state.energy -= cost;
        cycle.paid += cost;
        const muzzle = WeaponFeel.muzzle(pose, m.angle, s.model.cs * 1.1), x = muzzle.x, y = muzzle.y, anchor = shotAnchor(s, m, pose, s.model.cs * 1.1, 0, kit.kind), energy = kit.damage * state.health[i] * out.power / cycle.count;
        recordCleanShot(m);
        Visual.shot(x, y, m.angle, s.model.cs * 0.75, kit.kind, sim, s, anchor);
        m.lastShot = sim;
        s.lastShot = sim;
        state.shots++;
        if (!k) m.heat += 0.25;
        audioGun(s, kit.kind);
        if (part.kind === "laser" || kit.beam) m.beam = traceComponentBeam(s, x, y, m.angle, kit.range, energy, kit.refit ? kit : void 0);
        else {
          const launch = projectileLaunchFrame(s, x, y), weapon = { kind: kit.kind, color: Components.catalog[part.kind].color, shield: kit.shield || 1, penetration: kit.penetration, ricochet: part.kind === "cannon", shards: kit.shards ?? (part.kind === "missile" ? 4 : 0), splash: kit.splash || 0, ...kit.refit ? { jam: kit.jam || 0, burn: kit.burn || 0, corrode: kit.corrode || 0 } : {} }, angle = m.angle + (k - (cycle.count - 1) / 2) * (kit.spread || 0), vx = Math.cos(angle) * speed + (launch ? launch.vx : s.vx), vy = Math.sin(angle) * speed + (launch ? launch.vy : s.vy);
          const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: s.team, source: s.id, factionKey: s.factionKey, damage: energy, r: part.kind === "railgun" ? 1.5 : 0.8, kind: kit.kind, color: weapon.color, weapon, ...pointDefense ? { pd: true } : {}, blastRadius: kit.splash || 0, age: 0, fuse: part.kind === "flak" ? Math.max(0.1, aim.time) : Infinity, maxAge: kit.boundedRange ? kit.range / speed : Math.max(3, kit.range / speed * 2), ...kit.mass ? { mass: kit.mass } : {}, ...blasterFighter(s) ? { fighterRound: true } : {} });
          initRound(p);
          if (anchor) birthMuzzles.set(p, anchor);
          rounds.push(p);
          recordProjectileRecoil(launch, p);
          if (!applyProjectileRecoil(s, launch)) impactImpulse(s, pose.x, pose.y, -Math.cos(m.angle) * energy * 0.12, -Math.sin(m.angle) * energy * 0.12);
        }
        cycle.next++;
      }
      if (cycle.next === cycle.count) delete m.cycle;
    }
    function fireCleanBattery(s, m) {
      const cfg = s.arsenal.cfg, weapon = armamentFor(s, s.model.blueprint?.parts[m.componentPart]), kit = Components.weapons[s.model.blueprint?.parts[m.componentPart]?.kind], target = m.target;
      if (!target || !mountTargetValid(s, m, target) || m.disabled || routedEnabled && routed.powerFor(s, m.componentPart) <= 0 || sim < (s.godJammedUntil || 0)) {
        delete m.cycle;
        return false;
      }
      if (m.cycle && !cleanCycleTarget(s, m, target)) {
        delete m.cycle;
        return false;
      }
      const pose = terranMountPose(s, m), speed = pacedShotSpeed(s.d.shot * weapon.speed * (s.type === "frigate" ? 1.2 : 1.08), weapon.kind), aim = aimVector(s, target, speed, pose.x, pose.y), center = WeaponFeel.muzzle(pose, m.angle, s.r * 0.08), energyCost = kit?.energy || 0;
      if (Math.abs(angdiff(aim.angle, m.angle)) > 0.045) {
        if (m.cycle) delete m.cycle;
        return false;
      }
      if (!terranClearLane(s, center.x, center.y, target.x + target.vx * aim.time, target.y + target.vy * aim.time, 1)) {
        if (m.cycle) delete m.cycle;
        else m.cooldown = 0.16;
        return false;
      }
      if (!m.cycle) {
        if (s.componentState.energy < energyCost) return false;
        m.cycle = WeaponFeel.cycle(weapon.kind, cfg.barrels, target.id, sim, { simultaneous: /canister|shotgun|flechette/.test(weapon.kind) });
        m.cycle.paid = 0;
        m.cooldown = cfg.cycle * pacedCycle(s) / Math.max(0.35, 0.4 + 0.6 * s.systems.core);
      }
      const c = m.cycle;
      while (c.next < c.count && sim + 1e-8 >= c.start + c.offsets[c.next]) {
        const b = c.next, cost = b === c.count - 1 ? energyCost - c.paid : energyCost / c.count;
        if (s.componentState.energy + 1e-9 < cost || catastropheEnabled && !weapon.energyOnly && !consumePhysicalAmmo(s, weapon.kind, 1)) {
          delete m.cycle;
          return false;
        }
        s.componentState.energy -= cost;
        c.paid += cost;
        const off = (b - (c.count - 1) / 2) * Math.max(1, s.r * 0.013), muzzle = WeaponFeel.muzzle(pose, m.angle, s.r * 0.08, off), anchor = shotAnchor(s, m, pose, s.r * 0.08, off, weapon.kind), x = muzzle.x, y = muzzle.y, launch = projectileLaunchFrame(s, x, y), spread = weapon.refit ? weapon.spread : 6e-3, angle = m.angle + (terranHash(s.id + tick, b + m.index) - 0.5) * spread, vx = Math.cos(angle) * speed + (launch ? launch.vx : s.vx), vy = Math.sin(angle) * speed + (launch ? launch.vy : s.vy);
        const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: s.team, source: s.id, factionKey: s.factionKey, damage: cfg.damage * weapon.damage, r: Math.min(3, 1 + s.r * 9e-3), kind: weapon.kind, color: weapon.color, weapon, blastRadius: weapon.splash || 0, age: 0, fuse: Infinity, maxAge: Math.max(4, s.d.range / speed * 1.7), pd: false, hardpoint: m.index });
        initRound(p);
        if (anchor) birthMuzzles.set(p, anchor);
        rounds.push(p);
        recordProjectileRecoil(launch, p);
        applyProjectileRecoil(s, launch);
        terranStats.mainRounds++;
        s.componentState.shots++;
        recordCleanShot(m);
        Visual.shot(x, y, m.angle, s.model.cs * 0.6, weapon.kind, sim, s, anchor);
        m.lastFired = sim;
        m.recoil = 1;
        s.lastShot = sim;
        audioGun(s, weapon.kind);
        c.next++;
      }
      if (c.next === c.count) delete m.cycle;
      return true;
    }
    function updateFleetMount(s, i, state, out, target, bp) {
      const m = state.mounts[i], part = bp.parts[i], kit = FleetBalance.weapon(s.type, Components.weapons[part.kind]), salvo = FleetBalance.salvo(s.type, kit);
      if (!m) return;
      if (salvo && !m.cycle && !m.charging && !m.burstLeft) {
        const phase = (sim + s.id % 7 * 0.17 - i % 4 * 0.14) % salvo.period;
        if (phase < 0 || phase >= salvo.window) {
          sampleMount(m);
          m.cooldown = Math.max(0, m.cooldown - DT);
          m.heat = Math.max(0, m.heat - DT * (0.4 + out.cooling * 0.3));
          if (m.beam) m.beam.left = Math.max(0, m.beam.left - DT);
          if (target && state.health[i] >= 0.25 && out.core > 0 && out.bridge > 0 && out.power > 0) {
            const pose = componentMountPose(s, part), aim = aimVector(s, target, kit.speed ? pacedShotSpeed(kit.speed, kit.kind) : 1e5, pose.x, pose.y), rate = FleetBalance.tracking(s.type, kit, kit.tracking || 3);
            m.angle += clamp(angdiff(aim.angle, m.angle), -DT * rate, DT * rate);
          }
          return;
        }
      }
      const shots = state.shots;
      updateLivingMount(s, i, state, out, target, bp);
      if (salvo && state.shots > shots) {
        m.cooldown = Math.max(m.cooldown, salvo.period - salvo.window - (kit.charge || 0));
      }
    }
    function updateLivingMount(s, i, state, out, target, bp) {
      const mount = state.mounts[i];
      if (!mount) return;
      sampleMount(mount);
      const part = bp.parts[i], kit = fleetWarfareEnabled ? FleetBalance.weapon(s.type, Components.weapons[part.kind]) : Components.weapons[part.kind];
      if (!fleetWarfareEnabled && blasterFighter(s) && part.kind !== "fighterBlaster") return;
      const speed = kit.speed ? pacedShotSpeed(kit.speed, kit.kind) : 1e5;
      if (kit.expansion) {
        updateSciFiMount(s, mount, part, i, kit);
        return;
      }
      if (kit.frontier) {
        updateFrontierMount(s, mount, part, i, kit);
        return;
      }
      if (kit.exotic) {
        updateExoticMount(s, mount, part, i, kit);
        return;
      }
      if (kit.saucer) {
        updateSaucerMount(s, mount, part, i, kit);
        return;
      }
      if (weaponFeelEnabled) return updateCleanMount(s, i, state, out, target, bp, kit);
      mount.cooldown = Math.max(0, mount.cooldown - DT);
      mount.heat = Math.max(0, mount.heat - DT * (0.4 + out.cooling * 0.3));
      if (mount.beam) mount.beam.left = Math.max(0, mount.beam.left - DT);
      if (!target || state.health[i] < 0.25 || out.core <= 0 || out.bridge <= 0 || out.power <= 0) return;
      const pose = componentMountPose(s, part), aim = aimVector(s, target, speed, pose.x, pose.y), heading = s.angle + part.rotation * Math.PI / 2;
      mount.angle += clamp(angdiff(aim.angle, mount.angle), -DT * 3, DT * 3);
      if (kit.arc < Math.PI && Math.abs(angdiff(aim.angle, heading)) > kit.arc) return;
      if (mount.cooldown > 0 || mount.heat > 1.4 || state.energy < kit.energy || dist(pose, target) > kit.range || Math.abs(angdiff(aim.angle, mount.angle)) > 0.1 || part.kind !== "laser" && !kit.energyOnly && out.ammo <= 0) return;
      if (lineBlocked(pose.x, pose.y, target.x, target.y, 1)) return;
      let blocked = false;
      for (const ally of tactical.near((pose.x + target.x) / 2, (pose.y + target.y) / 2, Math.hypot(target.x - pose.x, target.y - pose.y) / 2 + MAX_R + 20, [])) if (ally !== s && ally.alive && !ally.transit && ally.warp <= 0 && ally.team === s.team && segCircle(pose.x, pose.y, target.x, target.y, ally.x, ally.y, ally.r + 1) < 0.97) {
        blocked = true;
        break;
      }
      if (blocked) return;
      const nx = Math.cos(mount.angle), ny = Math.sin(mount.angle), x = pose.x + nx * s.model.cs * 1.1, y = pose.y + ny * s.model.cs * 1.1, energy = kit.damage * state.health[i] * out.power;
      if (catastropheEnabled && part.kind !== "laser" && !kit.energyOnly && !consumePhysicalAmmo(s, part.kind, kit.pellets || 1)) return;
      Visual.shot(x, y, mount.angle, s.model.cs * 2.2, kit.kind, sim);
      state.energy -= kit.energy;
      if (rigidEnabled) mount.lastShot = sim;
      mount.cooldown = kit.cd * pacedCycle(s, part.kind === "laser" ? "beam" : kit.kind);
      mount.heat += 0.25;
      state.shots++;
      s.lastShot = sim;
      audioGun(s, kit.kind);
      if (part.kind === "laser" || kit.beam) mount.beam = traceComponentBeam(s, x, y, mount.angle, kit.range, energy, kit.refit ? kit : void 0);
      else {
        const launch = projectileLaunchFrame(s, x, y), weapon = { kind: kit.kind, color: Components.catalog[part.kind].color, shield: kit.shield || 1, penetration: kit.penetration, ricochet: part.kind === "cannon", shards: kit.shards ?? (part.kind === "missile" ? 4 : 0), splash: kit.splash || 0, ...kit.refit ? { jam: kit.jam || 0, burn: kit.burn || 0, corrode: kit.corrode || 0 } : {} };
        for (let k = 0; k < (kit.pellets || 1); k++) {
          const angle = mount.angle + (k - ((kit.pellets || 1) - 1) / 2) * (kit.spread || 0), vx = Math.cos(angle) * speed + (launch ? launch.vx : s.vx), vy = Math.sin(angle) * speed + (launch ? launch.vy : s.vy);
          const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: s.team, source: s.id, factionKey: s.factionKey, damage: energy / (kit.pellets || 1), r: part.kind === "railgun" ? 1.5 : 0.8, kind: kit.kind, color: weapon.color, weapon, blastRadius: kit.splash || 0, age: 0, fuse: part.kind === "flak" ? Math.max(0.1, aim.time) : Infinity, maxAge: kit.boundedRange ? kit.range / speed : Math.max(3, kit.range / speed * 2), ...kit.mass ? { mass: kit.mass } : {}, ...blasterFighter(s) ? { fighterRound: true } : {} });
          initRound(p);
          rounds.push(p);
          recordProjectileRecoil(launch, p);
          if (k) state.shots++;
        }
        if (!applyProjectileRecoil(s, launch)) impactImpulse(s, pose.x, pose.y, -nx * energy * 0.12, -ny * energy * 0.12);
      }
    }
    function toHull(s, wx, wy) {
      const c = Math.cos(s.angle), a = Math.sin(s.angle), dx = wx - s.x, dy = wy - s.y, v = hullData(s);
      return { x: (dx * c + dy * a) / v.cs + v.nx / 2, y: (-dx * a + dy * c) / v.cs + v.ny / 2 };
    }
    function hullWorld(s, x, y) {
      const v = hullData(s), lx = (x - v.nx / 2) * v.cs, ly = (y - v.ny / 2) * v.cs, c = Math.cos(s.angle), a = Math.sin(s.angle);
      return { x: s.x + c * lx - a * ly, y: s.y + a * lx + c * ly };
    }
    function localCenter(v, i) {
      const z = i / v.plane | 0, p = i - z * v.plane, y = p / v.nx | 0;
      return { x: (p - y * v.nx + 0.5 - v.nx / 2) * v.cs, y: (y + 0.5 - v.ny / 2) * v.cs, z: (z + 0.5) * v.cs };
    }
    function refreshSystems(s) {
      const v = s.vox;
      if (!v) return;
      let count = 0, sum = 0;
      const roles = new Uint32Array(8);
      for (let i = 0; i < v.mat.length; i++) if (v.mat[i]) {
        count++;
        sum += v.hp[i];
        roles[v.role[i]]++;
      }
      v.count = count;
      if (v.materialShared && !s.isWreck && v.mat === s.model.mat) v.top.set(s.model.top);
      else v.top = topHeights(v);
      v.dirty = true;
      if (catastropheEnabled || exoticsEnabled) v.version = (Number.isFinite(v.version) ? v.version : 0) + 1;
      else v.version++;
      if (s.isWreck) {
        if (count < (fleetWarfareEnabled ? 1 : 5)) s.life = 0;
        return;
      }
      s.structure = count / s.model.count;
      s.hp = Math.max(0, s.d.hp * sum / s.model.totalHP);
      const ratio = (k) => s.model.roles[k] ? roles[k] / s.model.roles[k] : 1;
      const turrets = [2, 3, 4].map((k) => s.model.roles[k] ? ratio(k) : 0);
      s.systems = { engine: ratio(1), weapons: turrets.reduce((a, b) => a + b, 0) / Math.max(1, s.model.guns.filter((g) => g.n > 0).length), core: ratio(5), hangar: ratio(6), bridge: ratio(7), turrets };
      if (s.model.componentVersion) refreshComponentShip(s, true);
    }
    function rayHull(s, x0, y0, x1, y1) {
      const v = hullData(s), ca = Math.cos(s.angle), sa = Math.sin(s.angle), px = s.px ?? s.x, py = s.py ?? s.y;
      let ax = ((x0 - px) * ca + (y0 - py) * sa) / v.cs + v.nx / 2, ay = (-(x0 - px) * sa + (y0 - py) * ca) / v.cs + v.ny / 2;
      let bx = ((x1 - s.x) * ca + (y1 - s.y) * sa) / v.cs + v.nx / 2, by = (-(x1 - s.x) * sa + (y1 - s.y) * ca) / v.cs + v.ny / 2;
      const dx = bx - ax, dy = by - ay;
      let lo = 0, hi = 1;
      for (const [a, d, max] of [[ax, dx, v.nx], [ay, dy, v.ny]]) {
        if (Math.abs(d) < 1e-12) {
          if (a < 0 || a >= max) return null;
        } else {
          let t0 = (0 - a) / d, t1 = (max - a) / d;
          if (t0 > t1) [t0, t1] = [t1, t0];
          lo = Math.max(lo, t0);
          hi = Math.min(hi, t1);
          if (lo > hi) return null;
        }
      }
      let t = Math.max(0, lo), x = clamp(Math.floor(ax + dx * (t + 1e-8)), 0, v.nx - 1), y = clamp(Math.floor(ay + dy * (t + 1e-8)), 0, v.ny - 1);
      const sx = Math.sign(dx), sy = Math.sign(dy), dtx = sx ? Math.abs(1 / dx) : Infinity, dty = sy ? Math.abs(1 / dy) : Infinity;
      let tx = sx ? ((sx > 0 ? x + 1 : x) - ax) / dx : Infinity, ty = sy ? ((sy > 0 ? y + 1 : y) - ay) / dy : Infinity;
      for (let k = 0; k < v.nx + v.ny + 4; k++) {
        if (x < 0 || x >= v.nx || y < 0 || y >= v.ny || t > hi + 1e-9) return null;
        const top = v.top[x + y * v.nx];
        if (top >= 0) return { t: clamp(t, 0, 1), i: x + y * v.nx + top * v.plane, x, y, z: top };
        if (tx < ty) {
          t = tx;
          tx += dtx;
          x += sx;
        } else {
          t = ty;
          ty += dty;
          y += sy;
        }
      }
      return null;
    }
    function chipAt(s, v, i, ix, iy, amp = 1) {
      if (chips.length >= 1600) return;
      const p = localCenter(v, i), c = Math.cos(s.angle), a = Math.sin(s.angle), x = s.x + p.x * c - p.y * a, y = s.y + p.x * a + p.y * c, dir = Math.atan2(y - iy, x - ix) + rand(-0.4, 0.4), vel = rand(9, 43) * amp;
      const cx = thrusterPhysics && s.componentState ? s.x + c * (s.comX || 0) - a * (s.comY || 0) : s.x, cy = thrusterPhysics && s.componentState ? s.y + a * (s.comX || 0) + c * (s.comY || 0) : s.y;
      const inherited = catastropheEnabled || exoticsEnabled ? expansionPointVelocity(s, { x, y }) : null;
      chips.push({ x, y, px: x, py: y, vx: (inherited ? inherited.x : s.vx - (s.omega || 0) * (y - cy)) + Math.cos(dir) * vel, vy: (inherited ? inherited.y : s.vy + (s.omega || 0) * (x - cx)) + Math.sin(dir) * vel, angle: s.angle, w: rand(-2.4, 2.4), size: v.cs * 0.85, life: Math.min(rand(5, 13), Math.max(0, debrisCleanup.seconds - inheritedDebrisAge(s))), max: 13, debrisAge: inheritedDebrisAge(s), team: s.team, mat: v.mat[i], hot: rand(0.3, 1), r: v.cs * 0.7 });
    }
    function makeFragment(s, indices, ix = s.x, iy = s.y, impulse = 1, motion = null) {
      if (!indices.length) return null;
      const v = hullData(s), physical = catastropheEnabled || exoticsEnabled;
      if (physical && !motion) motion = expansionMotion(s);
      if (!fleetWarfareEnabled && indices.length < 5 && !(catastropheEnabled && catastrophe.hasHazardCells(s, indices))) {
        for (const i of indices) {
          if (v.mat[i]) chipAt(s, v, i, ix, iy, impulse);
        }
        return null;
      }
      let xmin = v.nx, ymin = v.ny, zmin = v.nz, xmax = 0, ymax = 0, zmax = 0;
      for (const i of indices) {
        const z = i / v.plane | 0, p = i - z * v.plane, y2 = p / v.nx | 0, x2 = p - y2 * v.nx;
        xmin = Math.min(xmin, x2);
        xmax = Math.max(xmax, x2);
        ymin = Math.min(ymin, y2);
        ymax = Math.max(ymax, y2);
        zmin = Math.min(zmin, z);
        zmax = Math.max(zmax, z);
      }
      const nx = xmax - xmin + 1, ny = ymax - ymin + 1, nz = zmax - zmin + 1, plane = nx * ny, mat = new Uint8Array(plane * nz), hp = new Uint8Array(mat.length);
      for (const i of indices) {
        const z = i / v.plane | 0, p = i - z * v.plane, y2 = p / v.nx | 0, x2 = p - y2 * v.nx, j = x2 - xmin + (y2 - ymin) * nx + (z - zmin) * plane;
        mat[j] = v.mat[i];
        hp[j] = v.hp[i];
      }
      const lx = (xmin + nx / 2 - v.nx / 2) * v.cs, ly = (ymin + ny / 2 - v.ny / 2) * v.cs, c = Math.cos(s.angle), a = Math.sin(s.angle), x = s.x + lx * c - ly * a, y = s.y + lx * a + ly * c;
      let dir = Math.atan2(y - iy, x - ix);
      if (Math.hypot(x - ix, y - iy) < 1) dir = s.angle + Math.PI / 2;
      const vel = (10 + Math.min(25, 100 / Math.sqrt(indices.length))) * impulse, r = Math.hypot(nx, ny) * v.cs * 0.5;
      const model = { nx, ny, nz, plane, cs: v.cs, mat, hp, top: null, rendition: v.rendition, factionStyle: v.factionStyle, role: new Uint8Array(mat.length), count: indices.length, totalHP: hp.reduce((a2, b) => a2 + b, 0), roles: new Uint32Array(8), team: s.team, dirty: true, sprite: null };
      model.top = topHeights(model);
      if (catastropheEnabled || exoticsEnabled) model.version = 0;
      if (v.assetVersion === 2) {
        model.assetVersion = 2;
        model.assetId = v.assetId;
        model.assetRevision = v.assetRevision;
        model.pixelScale = 4;
        model.version = 0;
      }
      if (v.componentDensity) {
        model.componentDensity = new Float64Array(mat.length);
        for (const i of indices) {
          const z = Math.floor(i / v.plane), p = i - z * v.plane, y2 = Math.floor(p / v.nx), x2 = p - y2 * v.nx, j = x2 - xmin + (y2 - ymin) * nx + (z - zmin) * plane;
          model.componentDensity[j] = v.componentDensity[i];
        }
        model.componentRawMass = model.componentDensity.reduce((n, m) => n + m, 0);
      }
      if (physical && !model.componentDensity) {
        model.componentDensity = Float64Array.from(mat, (m) => m ? MAT_DENSITY[m] || 1 : 0);
        model.componentRawMass = model.componentDensity.reduce((n, m) => n + m, 0);
      }
      const cx = thrusterPhysics && s.componentState ? s.x + c * (s.comX || 0) - a * (s.comY || 0) : s.x, cy = thrusterPhysics && s.componentState ? s.y + a * (s.comX || 0) + c * (s.comY || 0) : s.y;
      const f = { id: ++fractureSerial, x, y, px: x, py: y, vx: s.vx - (s.omega || 0) * (y - cy) + Math.cos(dir) * vel, vy: s.vy + (s.omega || 0) * (x - cx) + Math.sin(dir) * vel, angle: s.angle, w: clamp((lx * Math.sin(dir) - ly * Math.cos(dir)) / (r + 1) * 0.33, -0.45, 0.45) + (prand(fractureSerial) - 0.5) * 0.12, r, team: s.team, model, vox: model, alive: true, life: Math.max(0, debrisLifeSeconds(true) - inheritedDebrisAge(s)), age: 0, debrisAge: inheritedDebrisAge(s), source: s.id, type: s.type, isWreck: true, hot: 1, d: { hp: (s.d?.hp || 1e3) * indices.length / Math.max(1, s.model.count) }, damageSites: [] };
      if (fleetWarfareEnabled) {
        f.d.hp = s.d.hp * model.totalHP / s.model.totalHP;
        f.hp = f.d.hp;
        const taken = new Set(indices), columnSet = new Set(indices.map((i) => i % v.plane));
        const remap = (i) => {
          const z = Math.floor(i / v.plane), p = i - z * v.plane;
          return p % v.nx - xmin + (Math.floor(p / v.nx) - ymin) * nx + (z - zmin) * plane;
        };
        if (s.hullDamageRemainder) {
          f.hullDamageRemainder = new Float64Array(mat.length);
          for (const i of indices) {
            f.hullDamageRemainder[remap(i)] = s.hullDamageRemainder[i];
            s.hullDamageRemainder[i] = 0;
          }
        }
        if (s.dotHits?.length) {
          f.dotHits = [];
          s.dotHits = s.dotHits.filter((d) => {
            const x2 = Math.floor(d.x / v.cs + v.nx / 2), y2 = Math.floor(d.y / v.cs + v.ny / 2);
            if (!columnSet.has(x2 + y2 * v.nx)) return true;
            f.dotHits.push({ ...d, x: d.x - lx, y: d.y - ly });
            return false;
          });
        }
        const routes = s.componentState?.routes, stores = s.energyStores || [];
        if (routes && s.model.partAt) {
          for (let part = 0; part < routes.energy.length; part++) if (routes.energy[part] > 0) {
            const cells = [];
            for (let i = 0; i < v.mat.length; i++) if (v.mat[i] && s.model.partAt[i % v.plane] === part) cells.push(i);
            stores.push({ part, energy: routes.energy[part], indices: cells });
          }
        }
        f.energyStores = [];
        for (const store of stores) {
          const kept = store.indices.filter((i) => taken.has(i));
          if (!kept.length) continue;
          const energy = store.energy * kept.length / store.indices.length;
          f.energyStores.push({ part: store.part, energy, indices: kept.map(remap) });
          store.energy -= energy;
          store.indices = store.indices.filter((i) => !taken.has(i));
          if (routes) routes.energy[store.part] = store.energy;
        }
      }
      if (wreckSafetyEnabled() && s.isWreck && s.debrisHoldUntil !== void 0) {
        f.debrisHoldUntil = s.debrisHoldUntil;
        f.life = Math.max(f.life, f.debrisHoldUntil - sim);
      }
      if (model.componentDensity) {
        const parentReference = s.isWreck ? s.massReference || s.bodyMass || 10 : s.d?.mass || s.bodyMass || 10, parentRaw = s.model.componentRawMass || s.model.massProps?.raw || 1;
        f.massReference = Math.max(physicalFloor(s, 0.08), parentReference * model.componentRawMass / Math.max(1e-12, parentRaw));
      } else f.massReference = Math.max(0.1, (s.bodyMass || s.d?.mass || 10) * indices.length / Math.max(1, s.model.count));
      f.w += (s.impactSpin || 0) + (thrusterPhysics && s.componentState ? s.driveOmega || 0 : 0);
      updateMassProperties(f);
      if (physical) inheritExpansionMotion(f, motion);
      wrecks.push(f);
      if (catastropheEnabled && catastrophe) catastrophe.transferFragment(s, f, indices, { xmin, ymin, zmin });
      if (exoticsEnabled && exotic) exotic.transferFragment?.(s, f, indices, { xmin, ymin, zmin });
      if (sciFiEnabled) {
        sciFi.controllers.sporehost.transferFragment(s, f, indices, { xmin, ymin, zmin });
        sciFi.controllers.conclave.transferFragment(s, f, indices, { xmin, ymin, zmin });
      }
      expansionEffect({ kind: "section-detached", x: f.x, y: f.y, radius: f.r, time: sim, body: "w:" + f.id, sourceId: s.id, ...gameEdition === "v3" && compactFighters && f.type === "fighter" ? { compact: true, radius: Math.max(0.5, Math.min(32, f.r * 0.8)), duration: 0.3 } : {} });
      destruction.detached++;
      if (indices.length > 80 && s.alive && !s.isWreck) log(`${hullName(s)} ${s.id} \xB7 ${indices.length.toLocaleString()}-block section torn off`, s.team);
      if (fleetWarfareEnabled && rigidEnabled) ensureRigid().ensure(f);
      return f;
    }
    function splitHull(s, ix, iy) {
      const v = s.vox;
      if (!v) return;
      const motion = catastropheEnabled || exoticsEnabled ? expansionMotion(s) : null, comps = gridComponents(v.mat, v.nx, v.ny, v.nz);
      if (comps.length <= 1) return comps[0] || [];
      V2Core.writableMaterial(v);
      let main = 0, score = -1;
      for (let k = 0; k < comps.length; k++) {
        let reactors = 0, bridge = 0;
        for (const i of comps[k]) {
          if (v.role[i] === 5) reactors++;
          if (v.role[i] === 7) bridge++;
        }
        const sc = reactors * 1e5 + bridge * 1e3 + comps[k].length;
        if (sc > score) {
          score = sc;
          main = k;
        }
      }
      for (let k = 0; k < comps.length; k++) if (k !== main) {
        makeFragment(s, comps[k], ix, iy, 1, motion);
        for (const i of comps[k]) {
          v.mat[i] = 0;
          v.hp[i] = 0;
        }
      }
      return comps[main];
    }
    function stageCapitalDeath(s) {
      if (!s || s.r < 95) return false;
      const cap = typeof catastrophe !== "undefined" && catastropheEnabled && catastrophe && s.catastrophe ? catastrophe.status(s) : null;
      const live = cap && Array.isArray(cap.active) ? cap.active.filter((r) => r && r.status === "failing" && Number.isFinite(r.x + r.y)) : null;
      if (fleetWarfareEnabled && !live?.length) return false;
      const spots = live && live.length ? live.slice(0, 4).map((r) => ({ x: r.x, y: r.y, uid: r.uid, part: r.part })) : null;
      const n = spots ? spots.length : 3, at = sim;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996, d = s.r * (0.3 + 0.25 * i);
        expansionEffect({ kind: "reactor-breach", x: spots ? spots[i].x : s.x + Math.cos(a) * d, y: spots ? spots[i].y : s.y + Math.sin(a) * d, radius: Math.max(14, Math.min(90, s.r * 0.3)), time: at + i * 0.18, body: "s:" + s.id, component: spots ? spots[i].uid : "fallback:" + i, part: spots ? spots[i].part : -1, by: s.damageBy ?? -1, sourceId: s.id, cause: "staged death" });
      }
      const ending = { kind: "hull-breakup", x: s.x, y: s.y, radius: Math.min(300, s.r * 1.4), time: at + n * 0.18 + 0.15, duration: 2.2, body: "s:" + s.id, sourceId: s.id };
      if (fleetWarfareEnabled) expansionEffect(ending);
      else if (catastropheArt) catastropheArt.note(ending);
      return true;
    }
    function explodeWreck(s, by = -1, connected = null) {
      const routedCommand = routeSimulationAction("explodeWreck", arguments);
      if (routedCommand) return routedCommand;
      if (!s.alive) return;
      stageCapitalDeath(s);
      if (catastropheEnabled && catastrophe) catastrophe.commitDeath(s, { by, cause: "structural loss" });
      if (s.gravetidePuppet) delete s.spentHulkSince;
      else recordCasualty(s, by);
      if (sciFiEnabled && sciFi) sciFi.onDeath(s, by);
      const v = editableHull(s), motion = catastropheEnabled || exoticsEnabled ? expansionMotion(s) : null;
      s.alive = false;
      if (s.type === "fighter") unitRoster.fighters[s.team]--;
      else if (s.type === "bastion") unitRoster.bastions[s.team].delete(s);
      selected.delete(s.id);
      if (by >= 0) {
        if ((catastropheEnabled || exoticsEnabled) && by === s.team) collateralCounts[by]++;
        else kills[by]++;
      }
      if (s.transit?.holdCounted) {
        s.transit.holdCounted = false;
        interstellar.arrivalsWaiting = Math.max(0, interstellar.arrivalsWaiting - 1);
      }
      const cells = [];
      for (let i = 0; i < v.mat.length; i++) if (v.mat[i]) cells.push(i);
      if (cells.length && fleetWarfareEnabled) {
        const sections = connected ? [connected] : gridComponents(v.mat, v.nx, v.ny, v.nz);
        for (const ids of sections) makeFragment(s, ids, s.x, s.y, 0, motion);
      } else if (cells.length) {
        const seeds = [];
        const amount = s.r < 20 ? 3 : Math.min(8, 3 + Math.floor(cells.length / 500));
        for (let k = 0; k < amount; k++) {
          const i = cells[Math.floor((k + 0.5) * cells.length / amount)];
          seeds.push(localCenter(v, i));
        }
        const regions = seeds.map(() => []);
        for (const i of cells) {
          const p = localCenter(v, i);
          let best = Infinity, k = 0;
          for (let j = 0; j < seeds.length; j++) {
            const q = seeds[j], d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2 * 0.4;
            if (d < best) {
              best = d;
              k = j;
            }
          }
          regions[k].push(i);
        }
        for (const ids of regions) {
          if (!ids.length) continue;
          const fm = new Uint8Array(v.mat.length);
          for (const i of ids) fm[i] = v.mat[i];
          for (const component of gridComponents(fm, v.nx, v.ny, v.nz)) makeFragment(s, component, s.x, s.y, 1.6, motion);
        }
      }
      const compact = gameEdition === "v3" && compactFighters && s.type === "fighter";
      blast(s.x, s.y, compact ? Math.max(0.5, s.r * 0.75) : Math.min(100, s.r * 0.62 + 12), s.team, compact, true);
      if (s.r > 50) {
        log(`${FACTIONS[s.team]} ${hullName(s).toLowerCase()} \xB7 reactor lost`, s.team);
      }
    }
    function repairHull(s) {
      const routedCommand = routeSimulationAction("repairHull", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => repairHull(...args));
        return;
      }
      if (!s.alive) return;
      damageSamples.delete(s);
      destruction.repairVoxels += s.model.count - (s.vox ? s.vox.count : s.model.count);
      s.vox = null;
      if (s.hullDamageRemainder) delete s.hullDamageRemainder;
      s.hp = s.d.hp;
      s.structure = 1;
      s.systems = { engine: 1, weapons: 1, core: 1, hangar: 1, bridge: 1, turrets: [1, 1, 1] };
      s.damageSites = [];
      s.lastFracture = -1;
      if (s.shieldCap) {
        s.shield = s.shieldCap;
        s.lastShieldHit = -999;
        s.shieldPulse = sim;
      }
      restoreShield(s);
      updateMassProperties(s);
      if (s.arsenal) for (const m of s.arsenal.mounts) {
        m.disabled = false;
        m.healthNow = 1;
      }
      if (s.extraArsenal) for (const m of s.extraArsenal.mounts) {
        m.disabled = false;
        m.healthNow = 1;
      }
      s.acidPrimers = [];
      s.godJammedUntil = 0;
      if (s.interceptor) initInterceptor(s);
      repairAncient(s);
      if (s.componentState) {
        refreshComponentShip(s, true);
        s.componentState.energy = (s.componentState.output.battery + 40) * (fleetWarfareEnabled ? FleetBalance.profiles[s.type]?.energyCapacity || 1 : 1);
        if (catastropheEnabled) {
          catastrophe.repair(s, { supplied: true });
          refreshComponentShip(s, true);
        }
      }
    }
    function cutAt(wx, wy, radius) {
      const routedCommand = routeSimulationAction("cutAt", arguments);
      if (routedCommand) return routedCommand;
      if (arenaCompleted()) return false;
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => cutAt(...args));
        return false;
      }
      let touched = false;
      for (const s of sg.near(wx, wy, radius + MAX_R, [])) {
        if (!s.alive || s.warp > 0 || Math.hypot(wx - s.x, wy - s.y) > s.r + radius) continue;
        const n = damageHull(s, wx, wy, radius, 0, 0, "cut", -1);
        if (n) touched = true;
      }
      return touched;
    }
    function fractureLab() {
      const routedCommand = routeSimulationAction("fractureLab", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => fractureLab(...args));
        return;
      }
      const previousOptions = { ...options };
      arenaState = null;
      reset();
      labOptions = previousOptions;
      root.classList.add("lab-active");
      ships = [];
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      shipsById.clear();
      groups = [];
      rounds = [];
      particles = [];
      wrecks = [];
      chips = [];
      pending = [];
      selected.clear();
      rocks = [];
      statics = [];
      rg.build([]);
      sg.build([]);
      sim = 0;
      tick = 0;
      events = [];
      labMode = true;
      options.production = false;
      options.reinforce = false;
      options.director = false;
      options.speed = 0.75;
      $("production").checked = false;
      $("reinforce").checked = false;
      $("director").checked = false;
      $("timescale").value = ".75";
      $("speedValue").textContent = "0.75\xD7";
      const s = spawn(0, isMilitiaSide(0) ? "cruiser" : "battleship", CX - 200, CY - 155, false), a = spawn(1, "carrier", CX + 160, CY + 175, false);
      if (!s || !a) {
        notice("The fracture lab could not deploy its demo hulls. Reset the sector and try again.");
        return;
      }
      s.angle = 0.12;
      a.angle = -0.15;
      s.turret = s.angle;
      a.turret = a.angle;
      s.order = { kind: "move", x: s.x + 600, y: s.y };
      a.order = { kind: "move", x: a.x + 650, y: a.y };
      sg.build(ships);
      camera = { x: CX, y: CY, z: 54, tx: CX, ty: CY, tz: 54 };
      followId = null;
      mode = "cut";
      $("controlText").textContent = "FRACTURE LAB";
      $("cut").setAttribute("aria-pressed", "true");
      $("deploy").textContent = "Place reinforcements";
      syncZoom();
      paused = false;
      $("pause").textContent = "Pause";
      log("FRACTURE LAB \xB7 drag the cutter across a hull. Connected pieces detach.");
      notice("Drag across either ship to sever it. X returns to selection. Reset returns to battle.");
      updateHUD();
    }
    function spawn(team, type, x, y, warp = true, gr = null, customBlueprint = null) {
      const routedCommand = routeSimulationAction("spawn", arguments);
      if (routedCommand) return routedCommand;
      const roster = customFaction(factionChoice[team]);
      if (!customBlueprint && roster) {
        const row = CustomFactions.resolve(roster, type);
        if (!row) return null;
        customBlueprint = row.blueprint;
      }
      if (!customBlueprint && !factionHullAllowed(team, type)) {
        if (isAncientSide(team)) ancientStats.blockedSmallCraft++;
        return null;
      }
      if (type === "biterbroodship") return spawnBiterBroodship(team, x, y, warp, gr);
      if (type === "dronetender") return spawnDroneTender(team, x, y, warp, gr);
      if (type === "biter") return null;
      if (type === "fighter" && !customBlueprint && factionChoice[team] === "militia") {
        try {
          const host2 = typeof globalThis !== "undefined" ? globalThis : null, lib = host2 && host2.VFMilitiaFighters;
          if (lib && Array.isArray(lib.SHIPS) && lib.SHIPS.length) {
            const entry = lib.SHIPS[id % lib.SHIPS.length];
            if (entry && entry.grid && Array.isArray(entry.parts)) customBlueprint = { magic: "VF-SHIP", version: 1, name: "Militia " + entry.name, faction: "militia", shipClass: "fighter", width: entry.grid.w, height: entry.grid.h, parts: entry.parts.map((p2) => ({ kind: p2.kind, x: p2.x, y: p2.y, rotation: p2.rotation || 0 })) };
            if (customBlueprint) {
              if (fighterBlastersEnabled && gameEdition === "v3") customBlueprint = Components.fighterRefit(customBlueprint);
              if (fleetWarfareEnabled) customBlueprint = FleetBalance.refitStock(customBlueprint, Components);
              if (routedEnabled) customBlueprint = VFShipSystems.serviceRefit(customBlueprint, Components);
            }
          }
        } catch (error) {
        }
      }
      if (!fleetWarfareEnabled && fighterBlastersEnabled && gameEdition === "v3" && type === "fighter" && customBlueprint) customBlueprint = Components.fighterRefit(customBlueprint);
      const d = customBlueprint ? componentDefinition(customBlueprint, team) : shipDefinition(team, type), p = openingAssembly ? homeSpawnPosition(team, type, gr) : safePoint(x, y, d.r);
      if (!p) return null;
      const s = { id: id++, team, type, d, x: p.x, y: p.y, px: p.x, py: p.y, vx: 0, vy: 0, pvx: 0, pvy: 0, r: d.r, hp: d.hp, alive: true, angle: team ? Math.PI : 0, turret: team ? Math.PI : 0, reload: rand(0.1, d.cd), scan: rand(0, 0.5), target: null, group: gr, warp: 0, launch: rand(4, options.interval), hangar: [], order: null, route: null, routeTimer: 0, side: rng() < 0.5 ? -1 : 1, recoil: 0, gun: 0, battle: false, flame: 0, roll: rand(-0.02, 0.02), seed: id * 2654435761 >>> 0, shieldCap: d.shield || 0, shield: d.shield || 0, lastShieldHit: -999, shieldPulse: -999, isFlagship: type === "flagship", construct: rand(18, 34), deploys: 0, passUntil: 0, passX: p.x, passY: p.y };
      if (customBlueprint) {
        s.componentCustom = true;
        s.componentDesign = customBlueprint;
      }
      initHull(s);
      assignSpawn(s);
      registerCrew(s);
      taggedSystemSpawn(s);
      ships.push(s);
      if (type === "fighter") unitRoster.fighters[team]++;
      if (type === "bastion") unitRoster.bastions[team].add(s);
      shipsById.set(s.id, s);
      sg.insert(s);
      tactical.insert(s);
      if (gr) gr.members.push(s);
      if (type === "fighter" || type === "bomber") launched[team]++;
      return s;
    }
    function squad(team, type, x, y, n = 12, warp = true) {
      const gr = newGroup(team, type);
      if (!factionHullAllowed(team, type)) return gr;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996, rr = Math.sqrt(i) * 28;
        const s = spawn(team, type, x + Math.cos(a) * rr, y + Math.sin(a) * rr, warp, gr);
        if (!s) pending.push({ team, type, x, y, gr });
      }
      return gr;
    }
    function taskforce(team, x, y, warp = true) {
      if (customFaction(factionChoice[team])) {
        customFleet(team, { x, y }, true);
        return;
      }
      if (isAncientSide(team)) return ancientTaskforce(x, y, team);
      if (isMilitiaSide(team)) {
        const layout2 = [["cruiser", -440, 0], ["destroyer", -100, -280], ["destroyer", -100, 280], ["frigate", 240, -480], ["frigate", 240, 480], ["frigate", 400, 0]];
        for (const [type, dx, dy] of layout2) if (!spawn(team, type, x + dx, y + dy, warp)) pending.push({ team, type, x: x + dx, y: y + dy });
        for (let lane = 0; lane < 3; lane++) squad(team, "fighter", x + 620, y + (lane - 1) * 230, 12, warp);
        squad(team, "bomber", x - 640, y + 400, 6, warp);
        log("MILITIA \xB7 civilian convoy and volunteer wings entering the sector", team);
        return;
      }
      const dir = team ? -1 : 1, layout = [["carrier", -640, 0], ["battleship", -230, -240], ["battleship", -230, 240], ["cruiser", 180, -440], ["cruiser", 180, 440], ["destroyer", 430, -660], ["destroyer", 430, 660], ["frigate", 650, -210], ["frigate", 650, 210]];
      for (const [type, dx, dy] of layout) {
        if (!spawn(team, type, x + dx * dir, y + dy, warp)) pending.push({ team, type, x: x + dx * dir, y: y + dy });
      }
      log(FACTIONS[team] + " task force entering the sector", team);
    }
    function deployAt(team, type, n, x, y) {
      const routedCommand = routeSimulationAction("deployAt", arguments);
      if (routedCommand) return routedCommand;
      if (arenaShipPlacementBlocked()) return;
      if (isMilitiaSide(team) && type !== "taskforce" && !MILITIA_HULLS.has(type)) {
        notice("The Militia flies fighters through cruisers. Choose a civilian hull or volunteer convoy.");
        return;
      }
      if (isAncientSide(team) && type !== "taskforce" && !ancientAllowed(type)) {
        notice("The Ancients field capital ships only. Choose a relic vessel.");
        return;
      }
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => deployAt(...args));
        return;
      }
      if (type === "biter") {
        notice("Biters hatch only from a Biter Broodship. Deploy the ship instead.");
        return;
      }
      if (factionChoice[team] === "federation" && (type === "fighter" || type === "bomber")) {
        notice("The Concord fields capital ships only. Choose a cruiser-line hull.");
        return;
      }
      if (type === "biterbroodship" && factionChoice[team] !== "xenohive") {
        notice("Biter Broodships belong to the Xenohive faction.");
        return;
      }
      if (type === "dronetender" && !factionHullAllowed(team, type)) {
        notice("Drone Tenders serve the human fleet. Choose Humans to deploy one.");
        return;
      }
      if (type === "ramdrone") {
        if (!factionCanDeploy(team, type)) {
          notice("Ram drones belong to the defending fleet. Choose Humans, or use Place drones in Arsenal.");
          return;
        }
        return placeRamDrones(n, x, y, team);
      }
      n = clamp(Math.round(n) || 1, 1, 50);
      if (arenaActive()) {
        const result = deployArenaAt(team, type, n, x, y);
        notice(result.ids.length + " / " + result.requested + " reinforcement ships warping in.");
        if (result.ids.length) log(FACTIONS[team] + " \xB7 " + result.ids.length + " reinforcements entering open space", team);
        return;
      }
      for (let i = 0; i < n; i++) {
        const a = i * 2.4, rr = Math.sqrt(i) * 160, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
        if (type === "taskforce") taskforce(team, px, py);
        else if (type === "fighter" || type === "bomber") squad(team, type, px, py, type === "fighter" ? 12 : 6);
        else if (!spawn(team, type, px, py)) pending.push({ team, type, x: px, y: py });
      }
      sg.build(ships);
      notice(n + " " + (type === "taskforce" ? "task force" : type) + " deployment" + (n > 1 ? "s" : "") + " initiated");
      if (type !== "taskforce") log(FACTIONS[team] + " " + (DEF[type]?.label || type) + " locally deployed", team);
    }
    const rockSprites = /* @__PURE__ */ new Map();
    const shipSprites = /* @__PURE__ */ new Map();
    let stars = [];
    function updateGroups() {
      for (const gr of groups) {
        let n = 0, x = 0, y = 0, vx = 0, vy = 0, alert = 0;
        for (const s of gr.members) {
          if (!s.alive || s.transit) continue;
          n++;
          x += s.x;
          y += s.y;
          vx += s.vx;
          vy += s.vy;
          if (s.battle) alert++;
        }
        if (n) {
          gr.x = x / n;
          gr.y = y / n;
          gr.vx = vx / n;
          gr.vy = vy / n;
          gr.alert = alert / n;
        }
      }
    }
    function subsystemAim(s, t) {
      const order = s.order;
      if (!rigidEnabled || order?.kind !== "attack" || order.id !== t.id || !t.componentState) return null;
      const bp = t.model.blueprint, health = t.componentState.health, live = (i) => Number.isInteger(i) && i >= 0 && i < bp.parts.length && health[i] >= 0.25;
      if (!live(order.partIndex) && order.systemPriority) {
        let best = -1, score = Infinity;
        for (let i = 0; i < bp.parts.length; i++) {
          const p2 = bp.parts[i], match = order.systemPriority === "weapons" ? !!Components.weapons[p2.kind] : order.systemPriority === "propulsion" ? ["thruster", "maneuver"].includes(p2.kind) : ["reactor", "battery"].includes(p2.kind);
          if (!match || !live(i)) continue;
          const q2 = componentMountPose(t, p2), d = (q2.x - s.x) ** 2 + (q2.y - s.y) ** 2;
          if (d < score) {
            score = d;
            best = i;
          }
        }
        order.partIndex = best;
      }
      if (!live(order.partIndex)) return null;
      const p = bp.parts[order.partIndex], size = Components.size(p), v = hullData(t);
      let cell = null, distance = Infinity;
      for (let y = p.y; y < p.y + size.h; y++) for (let x = p.x; x < p.x + size.w; x++) if (v.top[x + y * v.nx] >= 0) {
        const d = (x + 0.5 - p.x - size.w / 2) ** 2 + (y + 0.5 - p.y - size.h / 2) ** 2;
        if (d < distance) {
          distance = d;
          cell = { x, y };
        }
      }
      if (!cell) return null;
      const q = hullWorld(t, cell.x + 0.5, cell.y + 0.5), velocity = expansionPointVelocity(t, q);
      return { x: q.x, y: q.y, vx: velocity.x, vy: velocity.y, r: v.cs * 0.5 };
    }
    const fleetAimCache = /* @__PURE__ */ new WeakMap();
    function materialAim(t) {
      if (!fleetWarfareEnabled || !t.vox) return null;
      const v = hullData(t), cx = v.nx / 2, cy = v.ny / 2, center = Math.floor(cx) + Math.floor(cy) * v.nx;
      if (v.top[center] >= 0) return null;
      let cached = fleetAimCache.get(t);
      if (!cached || cached.volume !== v || v.top[cached.index] < 0) {
        let best = Infinity, index = -1;
        for (let i = 0; i < v.plane; i++) if (v.top[i] >= 0) {
          const d = (i % v.nx + 0.5 - cx) ** 2 + (Math.floor(i / v.nx) + 0.5 - cy) ** 2;
          if (d < best) {
            best = d;
            index = i;
          }
        }
        if (index < 0) return null;
        cached = { volume: v, index };
        fleetAimCache.set(t, cached);
      }
      const q = hullWorld(t, cached.index % v.nx + 0.5, Math.floor(cached.index / v.nx) + 0.5), velocity = expansionPointVelocity(t, q);
      return { x: q.x, y: q.y, vx: velocity.x, vy: velocity.y, r: v.cs * 0.5 };
    }
    function aimVector(s, t, speed, mx = s.x, my = s.y) {
      const selectedPoint = subsystemAim(s, t) || materialAim(t);
      if (selectedPoint) t = selectedPoint;
      const launch = fleetWarfareEnabled && rigidEnabled ? expansionPointVelocity(s, { x: mx, y: my }) : s, dx = t.x - mx, dy = t.y - my, rvx = t.vx - (launch.vx ?? launch.x), rvy = t.vy - (launch.vy ?? launch.y);
      const A = rvx * rvx + rvy * rvy - speed * speed, B = 2 * (dx * rvx + dy * rvy), C = dx * dx + dy * dy;
      let time = 0;
      if (Math.abs(A) < 1e-8) {
        if (Math.abs(B) > 1e-8) time = -C / B;
      } else {
        const disc = B * B - 4 * A * C;
        if (disc >= 0) {
          const r = Math.sqrt(disc), t1 = (-B - r) / (2 * A), t2 = (-B + r) / (2 * A);
          time = t1 > 0 && t2 > 0 ? Math.min(t1, t2) : Math.max(t1, t2);
        }
      }
      time = clamp(time, 0, battlePacing ? 120 : 40);
      const a = Math.atan2(dy + rvy * time, dx + rvx * time);
      return { angle: a, time };
    }
    function lineBlocked(x, y, ex, ey, r = 1) {
      return !!staticHit(x, y, ex, ey, r);
    }
    function destroy(s, by = -1, connected = null) {
      const routedCommand = routeSimulationAction("destroy", arguments);
      if (routedCommand) return routedCommand;
      if (weaponFeelEnabled) {
        for (const m of [...s.componentState?.mounts || [], ...s.arsenal?.mounts || []]) if (m?.cycle) delete m.cycle;
      }
      explodeWreck(s, by, connected);
    }
    function visible(x, y, r = 0) {
      const sc = base * camera.z;
      return Math.abs(x - camera.x) < cw / sc / 2 + r && Math.abs(y - camera.y) < ch / sc / 2 + r;
    }
    let audio = null;
    let audioLast = 0;
    let audioVoices = 0;
    let audioPeakVoices = 0;
    function tone(freq, decay, gain, pan = 0, wave = "triangle") {
      if (!audio || !options.sound || paused) return;
      const now = audio.currentTime;
      if (now - audioLast < 0.055 || audioVoices >= 24) return;
      audioLast = now;
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = wave;
      o.frequency.setValueAtTime(freq, now);
      o.frequency.exponentialRampToValueAtTime(Math.max(18, freq * 0.28), now + decay);
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(1e-4, now + decay);
      o.connect(g);
      if (audio.createStereoPanner) {
        const p = audio.createStereoPanner();
        p.pan.value = clamp(pan, -1, 1);
        g.connect(p);
        p.connect(audio.destination);
      } else g.connect(audio.destination);
      audioVoices++;
      audioPeakVoices = Math.max(audioPeakVoices, audioVoices);
      o.onended = () => {
        audioVoices--;
        o.disconnect();
        g.disconnect();
      };
      o.start();
      o.stop(now + decay);
      if (freq < 130 && audioVoices < 24) {
        const body = audio.createOscillator(), envelope = audio.createGain();
        body.type = "sine";
        body.frequency.setValueAtTime(Math.max(25, freq * 0.52), now);
        body.frequency.exponentialRampToValueAtTime(22, now + decay);
        envelope.gain.setValueAtTime(gain * 0.32, now);
        envelope.gain.exponentialRampToValueAtTime(1e-4, now + decay);
        body.connect(envelope);
        envelope.connect(audio.destination);
        audioVoices++;
        audioPeakVoices = Math.max(audioPeakVoices, audioVoices);
        body.onended = () => {
          audioVoices--;
          body.disconnect();
          envelope.disconnect();
        };
        body.start();
        body.stop(now + decay);
      }
    }
    function audioGun(s, kind) {
      host.sound?.({ type: "fire", x: s.x, y: s.y, size: s.r, kind, faction: s.factionKey, tick });
    }
    function audioHit(size, x, y, faction2, contact) {
      host.sound?.({ type: "hit", size, x, y, faction: faction2, contact, tick });
    }
    function resize() {
      cw = Math.max(300, host.viewport?.width || 1e3);
      ch = Math.max(300, host.viewport?.height || 660);
      base = Math.min(cw / W, ch / H);
    }
    function worldToScreen(x, y) {
      const sc = base * camera.z;
      return { x: (x - camera.x) * sc + cw / 2, y: (y - camera.y) * sc + ch / 2 };
    }
    function syncZoom(...args) {
      return host.view?.("syncZoom", args);
    }
    function manualCamera() {
      if (fleetWarfareEnabled) {
        fleetFailureQueue.length = 0;
        filmSubject = null;
      }
      followId = null;
      options.director = false;
      $("director").checked = false;
      directorTarget = null;
    }
    function updateHUD(...args) {
      return host.view?.("updateHUD", args);
    }
    function orderAt(x, y, target = null) {
      const routedCommand = routeSimulationAction("orderAt", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => orderAt(...args));
        return;
      }
      const ss = [...selected].map((i2) => shipsById.get(i2)).filter((s) => s && s.alive);
      if (!ss.length) {
        notice("Select ships before issuing an order.");
        return;
      }
      let i = 0;
      const cols = Math.ceil(Math.sqrt(ss.length)), spacing = Math.max(...ss.map((s) => s.r)) * 2 + 50;
      for (const s of ss) {
        if (target && target.team !== s.team) {
          s.order = { kind: "attack", id: target.id };
          s.target = target;
        } else {
          const dx = (i % cols - (cols - 1) / 2) * spacing, dy = (Math.floor(i / cols) - (Math.ceil(ss.length / cols) - 1) / 2) * spacing, bounds = arenaBounds(), px = arenaActive() ? clamp(x + dx, bounds.x + s.r + 20, bounds.x + bounds.w - s.r - 20) : clamp(x + dx, s.r + 20, W - s.r - 20), py = arenaActive() ? clamp(y + dy, bounds.y + s.r + 20, bounds.y + bounds.h - s.r - 20) : clamp(y + dy, s.r + 20, H - s.r - 20), p = safePoint(px, py, s.r);
          s.order = { kind: "move", x: p ? p.x : px, y: p ? p.y : py };
        }
        s.route = null;
        s.routeTimer = 0;
        s.aiVel = null;
        s.retreating = false;
        i++;
      }
      flash(x, y, 50, "marker", ss[0].team);
      notice(target ? "Attack order issued" : "Move order issued to " + ss.length + " ship" + (ss.length > 1 ? "s" : ""));
      updateHUD();
    }
    let drag = null;
    let box = null;
    let pinch = null;
    const pointers = /* @__PURE__ */ new Map();
    function syncDeploymentButton() {
      $("deploy").disabled = arenaActive() && !arenaManualReinforcements();
      for (const key of ["cut", "breach", "godArm"]) $(key).disabled = arenaCompleted();
      const active = mode === "deploy", label = active ? "Cancel placement" : "Place reinforcements";
      if ($("deploy").textContent !== label) $("deploy").textContent = label;
      $("deploy").setAttribute("aria-pressed", String(active));
    }
    function cancelDeployment(showNotice = false) {
      if (mode !== "deploy") return false;
      mode = "observe";
      drag = null;
      box = null;
      pinch = null;
      for (const pointerId of pointers.keys()) if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
      pointers.clear();
      syncDeploymentButton();
      if (showNotice) notice("Deployment cancelled");
      updateHUD();
      return true;
    }
    function issueHold(ids) {
      const routedCommand = routeSimulationAction("issueHold", arguments);
      if (routedCommand) return routedCommand;
      for (const i of ids) {
        const s = shipsById.get(i);
        if (s) {
          s.order = { kind: "hold", x: s.x, y: s.y };
          s.route = null;
          s.routeTimer = 0;
          s.aiVel = null;
          s.retreating = false;
        }
      }
      updateHUD();
    }
    function issueAuto(ids) {
      const routedCommand = routeSimulationAction("issueAuto", arguments);
      if (routedCommand) return routedCommand;
      for (const i of ids) {
        const s = shipsById.get(i);
        if (s) {
          s.order = null;
          s.route = null;
          s.aiVel = null;
          s.aiNext = 0;
        }
      }
      updateHUD();
    }
    let disposed = false;
    const SOLAR = { width: 144e3, height: 84e3, initialFront: 6, brainPeriod: 1.1, warp: true, doctrine: "balanced", lanes: true, wavePeriod: 72 };
    let bodies = [];
    let sites = [];
    let focusSite = 6;
    let warWave = 1;
    let brainTimer = 0;
    let campaignClock = 0;
    let homeTimer = [48, 34];
    let siteCounts = [5, 9];
    let repairs = 0;
    let jumps = 0;
    let sectorCaptures = 0;
    let warCounters = { retreats: 0, focusChanges: 0, formationRegroups: 0, blockedShots: 0, intercepts: 0 };
    const fighterCollisions = new Grid(64);
    const fighterCollisionList = [];
    const tactical = new Grid(900);
    const claims = /* @__PURE__ */ new Map();
    const strategicScratch = [];
    const FORCE = { fighter: 1, bomber: 2.3, frigate: 5, destroyer: 9, cruiser: 15, battleship: 30, carrier: 20, flagship: 55, bastion: 42, spear: 24 };
    let fighterCount = [0, 0];
    let saveFighterCount = true;
    let restoredFighterCount = null;
    const unitRoster = { fighters: [0, 0], bastions: [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()] };
    function countFighters() {
      fighterCount[0] = unitRoster.fighters[0];
      fighterCount[1] = unitRoster.fighters[1];
    }
    function threatValue(s) {
      return (isAncient(s) ? { cruiser: 26, battleship: 60, carrier: 46, flagship: 105, bastion: 68 }[s.type] || 40 : FORCE[s.type] || 5) * (0.25 + 0.75 * s.structure) * (0.45 + 0.55 * s.systems.weapons);
    }
    function initSolar() {
      applyFactionSettings();
      resetInterstellar();
      bodies = SYSTEM_BODY_SPEC.map(([name, kind, x, y, r, system], i) => ({ name, kind, x, y, r, system, id: "body" + i, body: true, alive: true, seed: 9381 + i * 751, tint: kind === "star" ? system === 1 ? "#c1d9ff18" : system === 2 ? "#dd8eef26" : null : null }));
      sites = SYSTEM_SITE_SPEC.map(([name, type, x, y, team, home, system], i) => ({ id: i, name, type: battlePacing && Pacing.anchors.includes(i) ? "anchor" : type, x, y, system, r: type === "fortress" ? 155 : 125, core: true, station: true, alive: true, owner: team, capture: team === 0 ? 100 : team === 1 ? -100 : 0, home, range: battlePacing && Pacing.anchors.includes(i) ? 0 : type === "fortress" ? 3e3 : 2200, zone: type === "fortress" ? 920 : 800, strength: [0, 0], force: [0, 0], assigned: [0, 0], supply: [false, false], links: [], timer: rand(0.3, 5), angle: team === 1 ? Math.PI : 0, recoil: 0, target: null, scan: 0, build: rand(30, 65), shots: 0, contested: false }));
      for (const [a, b] of SYSTEM_SITE_LINKS) {
        sites[a].links.push(b);
        sites[b].links.push(a);
      }
      focusSite = 6;
      warWave = 1;
      homeTimer = [48, 48];
      brainTimer = 0;
      campaignClock = 0;
      repairs = 0;
      jumps = 0;
      sectorCaptures = 0;
      claims.clear();
      warCounters = { retreats: 0, focusChanges: 0, formationRegroups: 0, blockedShots: 0, intercepts: 0 };
    }
    function siteThreats() {
      for (const n of sites) {
        n.strength = [0, 0];
        n.force = [0, 0];
        n.assigned = [0, 0];
      }
      for (const s of ships) {
        if (!s.alive || s.transit) continue;
        const assigned = sites[s.objective];
        if (assigned) assigned.assigned[s.team] += threatValue(s);
        if (s.warp > 0) continue;
        let closest = null, dd = Infinity;
        for (const n of sites) {
          const d = (s.x - n.x) ** 2 + (s.y - n.y) ** 2;
          if (d < dd) {
            dd = d;
            closest = n;
          }
        }
        s.localSite = closest?.id ?? 6;
        if (closest) {
          if (dd < (closest.zone + 2200) ** 2) closest.force[s.team] += threatValue(s);
          if (dd < closest.zone ** 2) closest.strength[s.team] += s.r < 20 ? s.type === "bomber" ? 1.8 : 1 : Math.min(10, s.d.mass / 24);
        }
      }
      for (const n of sites) n.contested = n.strength[0] > 0 && n.strength[1] > 0;
    }
    function updateSupply() {
      siteCounts = [0, 0];
      for (const n of sites) {
        n.supply = [false, false];
        if (n.owner >= 0) siteCounts[n.owner]++;
      }
      for (let t = 0; t < 2; t++) {
        const roots = sites.filter((n) => n.home === t && n.owner === t);
        if (!roots.length) {
          const emergency = sites.find((n) => n.owner === t && n.type === "shipyard");
          if (emergency) roots.push(emergency);
        }
        const queue = [...roots];
        for (const n of queue) n.supply[t] = true;
        for (let i = 0; i < queue.length; i++) for (const k of queue[i].links) {
          const n = sites[k];
          if (n.owner === t && !n.supply[t]) {
            n.supply[t] = true;
            queue.push(n);
          }
        }
      }
    }
    function nearestRepair(s) {
      let best = null, score = Infinity;
      for (const n of sites) {
        if (n.owner !== s.team || !n.supply[s.team] || n.force[1 - s.team] > n.force[s.team] + 5) continue;
        if (!REPAIRABLE.has(n.type)) continue;
        const d = (n.x - s.x) ** 2 + (n.y - s.y) ** 2;
        if (d < score) {
          best = n;
          score = d;
        }
      }
      return best || sites.find((n) => n.owner === s.team) || sites[s.team ? 16 : 0];
    }
    function frontFor(team) {
      return triadFrontFor(team);
    }
    function thinkCommanders() {
      triadCommanders();
    }
    function assignSpawn(s, parent = null) {
      s.objective = parent?.objective ?? focusSite;
      s.aiMode = "FORM UP";
      s.aiNext = sim + s.id % 17 * 0.15;
      s.retreating = false;
      s.refit = 0;
      s.jumpCooldown = sim + 8 + s.id % 13;
      s.transit = null;
      s.lastDanger = -99;
      s.aiVel = null;
      s.steerDue = 0;
      s.omega = 0;
      s.passUntil = 0;
      s.regroupUntil = 0;
      s.escortId = parent?.id || null;
      return s;
    }
    function legacyGoalFor(s) {
      const ancientGoal = ancientObjectiveGoal(s);
      if (ancientGoal) return ancientGoal;
      if (!s.order && s.homeStart && sim < s.departAt && !labMode) {
        s.aiMode = "HOME ASSEMBLY / LAUNCH " + Math.max(0, s.departAt - sim).toFixed(1) + "s";
        return { x: s.homeStart.x + (s.team ? -1 : 1) * 60, y: s.homeStart.y, stop: true };
      }
      if (s.order) {
        if (s.order.kind === "hold" || s.order.kind === "move") return { x: s.order.x, y: s.order.y, stop: true };
        if (s.order.kind === "attack") {
          const t = shipsById.get(s.order.id);
          if (t && t.alive && !t.transit) {
            s.target = t;
            return { x: t.x, y: t.y, attack: true };
          }
          s.order = null;
        }
      }
      if (labMode) return { x: s.x + 300, y: s.y, stop: false };
      const n = sites[s.objective] || sites[6], sign = s.team ? -1 : 1;
      if (s.retreating) return { x: n.x - sign * (n.r + 260 + s.id % 4 * 85), y: n.y + (s.id % 5 - 2) * 110, stop: true };
      const small = s.r < 20, gr = s.group, phase = gr ? gr.phase : s.id * 0.71;
      if (small) {
        if (s.type === "fighter" && s.escortId && !s.target) {
          const e = shipsById.get(s.escortId);
          if (e && e.alive && !e.transit && Math.hypot(e.x - n.x, e.y - n.y) < 3600 && s.id % 3 === 0) {
            s.aiMode = "ESCORT / CARRIER";
            return { x: e.x + Math.cos(phase + sim * 0.07) * (factionChoice[s.team] === "federation" ? 330 : 470), y: e.y + Math.sin(phase + sim * 0.07) * (factionChoice[s.team] === "federation" ? 330 : 470) };
          }
        }
        const a = phase + sim * 0.025, rr = n.r + (factionChoice[s.team] === "federation" ? 150 : 210) + s.id % 5 * (factionChoice[s.team] === "federation" ? 24 : 35);
        return { x: n.x + Math.cos(a) * rr, y: n.y + Math.sin(a) * rr };
      }
      if (!s.target && !s.team && s.r >= 20 && !s.retreating && !s.order && !s.transit && SOLAR.doctrine !== "defend" && (LINE_SHIPS.has(s.type) || s.factionKey === "imperium" && (s.type === "flagship" || s.type === "bastion" || s.type === "carrier" || s.type === "spear"))) {
        const seekR = Math.min(6e3, sensorRange(s) * 2), sys = systemOf(s);
        let prey = null, pd = Infinity;
        for (const o of tactical.near(s.x, s.y, seekR, scratch)) {
          if (o.team === s.team || !o.alive || o.transit || o.warp > 0 || o.r < 20 || systemOf(o) !== sys) continue;
          const ddx = s.x - o.x, ddy = s.y - o.y, dd = ddx * ddx + ddy * ddy;
          if (dd < seekR * seekR && dd < pd) {
            pd = dd;
            prey = o;
          }
        }
        if (prey) {
          s.aiMode = "SEEK / " + hullName(prey).toUpperCase();
          return { x: prey.x, y: prey.y };
        }
      }
      let offset = s.type === "bastion" ? 2480 : s.type === "carrier" ? 2050 : s.type === "battleship" ? 1400 : s.type === "cruiser" ? 970 : s.type === "destroyer" ? 570 : 380;
      if (n.owner === s.team) offset *= 0.76;
      if (n.owner !== s.team && n.force[1 - s.team] < 2 && s.type !== "carrier" && s.type !== "bastion") offset = n.zone * 0.55;
      const lane = (s.id % 5 - 2) * 150;
      return { x: n.x - sign * offset, y: n.y + lane, stop: true };
    }
    function goalFor(s) {
      return arenaActive() ? arenaGoal(s) : interstellarGoal(s);
    }
    function beginTransfer(s, goal) {
      return arenaActive() ? false : beginSystemTransfer(s, goal);
    }
    function updateTransfer(s) {
      if (arenaActive()) {
        s.transit = null;
        if (arenaState.version < 3) s.warp = 0;
        s.retreating = false;
        return false;
      }
      return updateSystemTransfer(s);
    }
    function captureSites() {
      const step2 = DT * 12;
      siteThreats();
      for (const n of sites) {
        const a = n.strength[0], b = n.strength[1], diff = a - b;
        if (diff && (!a || !b || Math.abs(diff) > Math.min(a, b) * 0.2)) {
          n.capture = clamp(n.capture + Math.sign(diff) * Math.min(10, Math.sqrt(Math.abs(diff)) * 1.7) * step2, -100, 100);
        }
        const old = n.owner;
        if (n.owner === 0 && n.capture <= 0 || n.owner === 1 && n.capture >= 0) n.owner = -1;
        if (n.capture >= 100) n.owner = 0;
        if (n.capture <= -100) n.owner = 1;
        if (old !== n.owner) {
          sectorCaptures++;
          log(n.name + (n.owner < 0 ? " \xB7 neutralized" : " \xB7 " + (n.owner === 0 ? "human control restored" : "overrun by " + FACTIONS[n.owner])), n.owner);
          n.target = null;
          brainTimer = 0;
          flash(n.x, n.y, n.zone * 0.5, "marker", n.owner);
        }
      }
      updateSupply();
      const q = sites[focusSite] || sites[6];
      owner = q.owner;
      capture = q.capture;
      zone = q.strength;
    }
    function siteBatteries() {
      for (const n of sites) {
        if (n.type === "anchor") {
          n.target = null;
          n.recoil = 0;
          continue;
        }
        n.timer -= DT;
        n.recoil = Math.max(0, n.recoil - DT * 1.5);
        if (n.owner < 0) continue;
        n.scan -= DT;
        if (n.scan <= 0) {
          let best = null, bd = Infinity;
          for (const s of tactical.near(n.x, n.y, n.range + 250, strategicScratch)) {
            if (!s.alive || s.transit || s.warp > 0 || s.team === n.owner) continue;
            const d = Math.hypot(s.x - n.x, s.y - n.y);
            if (d > n.range) continue;
            const val = d * (s.r < 20 ? 1.35 : 1);
            if (val < bd) {
              bd = val;
              best = s;
            }
          }
          n.target = best;
          n.scan = 0.55 + n.id % 3 * 0.1;
        }
        const t = n.target;
        if (!t || !t.alive || t.transit || dist(n, t) > n.range) continue;
        const speed = pacedShotSpeed(460, "fort"), aim = aimVector({ x: n.x, y: n.y, vx: 0, vy: 0 }, t, speed);
        n.angle += clamp(angdiff(aim.angle, n.angle), -0.65 * DT, 0.65 * DT);
        if (n.timer <= 0 && Math.abs(angdiff(aim.angle, n.angle)) < 0.07) {
          const nx = Math.cos(n.angle), ny = Math.sin(n.angle), x = n.x + nx * (n.r + 12), y = n.y + ny * (n.r + 12);
          if (lineBlocked(x, y, t.x, t.y, 2)) {
            n.timer = 0.5;
            continue;
          }
          rounds.push(pooledRound({ x, y, px: x, py: y, vx: nx * speed, vy: ny * speed, ivx: nx * speed, ivy: ny * speed, team: n.owner, source: -100 - n.id, siteSource: n.id, factionKey: factionChoice[n.owner], damage: n.type === "fortress" ? 730 : 350, r: 5, kind: "fort", fuse: Infinity, age: 0, maxAge: 14 / (battlePacing ? Pacing.shotFactor("fort") : 1) }));
          n.timer = (n.type === "fortress" ? 5.3 : 7.5) * (battlePacing ? 1.35 : 1);
          n.recoil = 1;
          n.shots++;
          fortFired++;
          flash(x, y, 45);
          audioHit(45, x, y);
        }
      }
    }
    function campaignProduction() {
      if (labMode || arenaActive() || !options.reinforce) return;
      for (let t = 0; t < 2; t++) {
        const profile = faction(t);
        if (!reinforcementsEnabled(t)) continue;
        if (customFaction(factionChoice[t])) {
          homeTimer[t] -= DT;
          if (homeTimer[t] <= 0) {
            customFleet(t, sites[t ? 16 : 0], true);
            homeTimer[t] = customFaction(factionChoice[t]).period;
          }
          continue;
        }
        homeTimer[t] -= DT;
        if (homeTimer[t] <= 0) {
          if (t === 1) warWave++;
          const n = sites[t ? 16 : 0], x = n.x + (t ? -1 : 1) * 1150, y = n.y + rand(-900, 900), start = ships.length;
          const composition = t === 1 ? profile.behavior === "machine" ? ["bastion", "carrier", "cruiser", "destroyer", "frigate"] : profile.relief || ["carrier", "battleship", "destroyer", "frigate"] : profile.relief || ["carrier", "battleship", "cruiser", "frigate"];
          for (let i = 0; i < composition.length; i++) spawn(t, composition[i], x + i % 2 * 430, y + (i - 1.5) * 380, true);
          if (biterOptions.enabled && profile.behavior === "hive" && warWave % 3 === 0) spawnBiterBroodship(t, x - 600, y + 1250, false);
          if (factionHullAllowed(t, "dronetender") && fighterBalance.drones && warWave % 3 === 0) spawnDroneTender(t, x + 600, y - 1250, false);
          const fighters = t === 1 ? (profile.fighterWave || 12) + (profile.behavior === "machine" ? 4 : profile.behavior === "hive" ? Math.min(36, 10 + Math.floor(warWave / 2) * 5) : Math.min(24, Math.floor(warWave / 3) * 6)) : Math.max(10, profile.fighterWave || 12);
          if (!isAncientSide(t)) {
            if (profile.noFighters) {
              const e1 = spawn(t, "destroyer", x + (t ? -1 : 1) * 950, y - 260, true), e2 = spawn(t, "frigate", x + (t ? -1 : 1) * 950, y + 260, true);
              for (const e of [e1, e2]) if (e) {
                e.objective = frontFor(t).id;
                e.aiNext = sim + 2;
              }
            } else if (fighterCount[t] < (t === 1 ? 1e3 : 500)) {
              const gr = squad(t, "fighter", x + (t ? -1 : 1) * 950, y, fighters, true);
              gr.commandSite = frontFor(t).id;
            }
          }
          if ((t === 1 || profile.behavior) && (profile.bomberEvery && warWave % profile.bomberEvery === 0 || profile.behavior === "machine")) squad(t, "bomber", x - 500, y + 600, profile.bomberWave || 8, true);
          for (let i = start; i < ships.length; i++) ships[i].objective = frontFor(t).id;
          homeTimer[t] = (t === 1 ? SOLAR.wavePeriod : profile.reliefPeriod || 86) * clamp(1 - (siteCounts[t] - 4) * 0.022, 0.7, 1.15);
          log(t === 1 ? profile.name.toUpperCase() + " \xB7 attack wave " + warWave + " inbound" : FACTIONS[0].toUpperCase() + " \xB7 relief task force launched", t);
        }
      }
      for (const n of sites) {
        if (n.owner < 0 || !n.supply[n.owner] || n.type !== "shipyard" || !reinforcementsEnabled(n.owner)) continue;
        n.build -= DT;
        if (n.build > 0) continue;
        const t = n.owner, profile = faction(t), front = frontFor(t);
        if (customFaction(factionChoice[t])) {
          customSiteProduction(t, n);
          continue;
        }
        if (isAncientSide(t)) {
          ancientShipyard(n);
          continue;
        }
        if (profile.behavior === "machine" && rng() < 0.34) {
          const b = spawn(t, "bastion", n.x + (t ? -1 : 1) * 700, n.y + rand(-260, 260), true);
          if (b) {
            b.objective = front.id;
            b.aiNext = sim + 2;
            log("MACHINE SHIPYARD \xB7 bastion launched from " + n.name, t);
          }
          n.build = 88 + rand(-10, 18);
          continue;
        }
        const wing = profile.behavior === "hive" ? (profile.siteWing || 10) + (rng() < 0.65 ? 6 : 0) : profile.siteWing || 6;
        if (profile.noFighters) {
          const e = spawn(t, "frigate", n.x + (t ? -1 : 1) * 520, n.y + 280, true);
          if (e) {
            e.objective = front.id;
            e.aiNext = sim + 2;
          }
        } else if (fighterCount[t] < (t === 1 ? 1e3 : 500)) {
          const gr = squad(t, "fighter", n.x + (t ? -1 : 1) * 520, n.y + 280, wing, true);
          gr.commandSite = front.id;
          for (const s of gr.members) {
            s.objective = gr.commandSite;
            s.aiNext = sim + 2;
          }
        }
        n.build = profile.behavior === "hive" ? 38 + rand(-4, 8) : (profile.sitePeriod || 62) + rand(-5, 12);
      }
    }
    function dockRefit(s) {
      if (!s.retreating || s.order || s.transit || s.warp > 0) return;
      const n = sites[s.objective];
      if (!n || n.owner !== s.team || !n.supply[s.team]) {
        s.refit = 0;
        return;
      }
      if (dist(s, n) < n.zone && n.force[1 - s.team] < 3 && !s.target) {
        s.refit += DT * (s.componentState ? 1 + s.componentState.output.repair * 0.5 * s.componentState.output.power : 1);
        s.aiMode = "DOCKYARD REFIT " + Math.floor(s.refit) + "/18";
        if (s.refit >= 18) {
          repairHull(s);
          repairs++;
          s.retreating = false;
          s.refit = 0;
          s.aiNext = 0;
          s.jumpCooldown = sim + 3;
          log(hullName(s) + " " + s.id + " \xB7 refitted and returning to duty", s.team);
        }
      } else s.refit = 0;
    }
    function solarStep() {
      if (labMode || arenaActive()) return;
      campaignClock += DT;
      brainTimer -= DT;
      if (tick % 12 === 0) {
        tactical.build(ships);
        captureSites();
        updateChronicleControl();
      }
      if (brainTimer <= 0) {
        thinkCommanders();
        brainTimer = SOLAR.brainPeriod;
      }
      siteBatteries();
      campaignProduction();
    }
    function scanTarget(s) {
      if (labMode || s.transit || s.retreating) return null;
      let best = null, score = Infinity;
      const range = sensorRange(s), buckets = tactical.nearBuckets(s.x, s.y, range + 160, scanBucketScratch), doctrine = !s.order ? pilotDoctrine(s) : null, weightContext = doctrineCommitment && frontlineCommitment && gameEdition === "v3" && experience.pilots === "tactical" && !s.order ? Frontline.targetContext(s, doctrineKey(s)) : null, teamContext = teamworkTargetContext(s);
      for (const bucket of buckets) for (const o of bucket) {
        if (o.team === s.team || !o.alive || o.transit || o.warp > 0) continue;
        const dx = s.x - o.x, dy = s.y - o.y, dd = dx * dx + dy * dy;
        if (dd > range * range) continue;
        let w = 1;
        if (s.type === "battleship" || s.type === "bomber") w = o.r < 20 ? 5 : o.type === "carrier" ? 0.6 : o.type === "battleship" ? 0.8 : 1.1;
        else if (s.type === "fighter" || s.type === "frigate") w = o.type === "bomber" ? 0.34 : o.type === "fighter" ? 0.52 : o.type === "frigate" ? 0.78 : o.type === "carrier" ? 1.1 : 1.5;
        else w = o.r < 20 ? 1.6 : o.type === "cruiser" ? 0.8 : 1;
        if (s.type === "fighter" && o.type === "bomber") w *= factionChoice[s.team] === "federation" ? 0.61 : 0.72;
        if (o.type === "flagship" || o.type === "bastion") w *= s.type === "fighter" ? 0.96 : 0.52;
        if (s.type === "fighter" && o.target && CARRIER_CLASSES.has(o.target.type) && o.target.team === s.team) w *= 0.52;
        if (experience.squadrons && experience.pilots === "tactical" && !s.order && s.type === "fighter" && o.target?.team === s.team && o.target.type === "bomber") w *= 0.45;
        if (o === s.target) w *= 0.72;
        if (o.target && CARRIER_CLASSES.has(o.target.type) && o.target.team === s.team) w *= 0.65;
        if (s.factionKey === "imperium" && o.r >= 20 && (s.type === "fighter" || s.type === "bomber" || s.type === "frigate")) w *= 0.6;
        if (doctrine) {
          if ((s.type === "fighter" || s.type === "frigate" || s.type === "destroyer") && o.type === "bomber") w *= doctrine.bomberBias;
          if (o.target?.alive && o.target.team === s.team && o.target.r >= 20) w *= doctrine.screenBias;
        }
        if (weightContext) w *= Frontline.contactWeight(weightContext, o);
        if (teamContext) w *= Teamwork.targetWeight(teamContext, o);
        const reservation = claims.get(o.id) || 0;
        const val = dd * w * (0.75 + 0.25 * o.structure) * (1 + Math.max(0, reservation - o.hp * 0.75) / Math.max(80, o.hp));
        if (val < score) {
          score = val;
          best = o;
        }
      }
      if (best) {
        claims.set(best.id, (claims.get(best.id) || 0) + s.d.damage * 0.9);
        if (best.type === "bomber" && s.type === "fighter") warCounters.intercepts++;
      }
      return best;
    }
    function obstacleGoal(s, gx, gy) {
      if (s.route && s.routeUntil > sim && Math.hypot(s.x - s.route.x, s.y - s.route.y) > s.r + 25) return s.route;
      const dx = gx - s.x, dy = gy - s.y, len = Math.hypot(dx, dy) || 1, nx = dx / len, ny = dy / len, look = Math.min(len, Math.max(520, Math.hypot(s.vx, s.vy) * 6 + s.r * 2));
      const hit = staticHit(s.x, s.y, s.x + nx * look, s.y + ny * look, s.r + 45);
      if (!hit) {
        s.route = null;
        return { x: gx, y: gy };
      }
      const a = hit.o, R = a.r + s.r + 110, theta = Math.atan2(s.y - a.y, s.x - a.x), arc = clamp(520 / R, 0.2, 0.85);
      let best = null, cost = Infinity;
      for (const side of [s.side, -s.side]) {
        const angle = theta + arc * side, px = clamp(a.x + Math.cos(angle) * R, s.r + 30, W - s.r - 30), py = clamp(a.y + Math.sin(angle) * R, s.r + 30, H - s.r - 30);
        let score = Math.hypot(px - s.x, py - s.y) + Math.hypot(gx - px, gy - py) + (side !== s.side ? 45 : 0);
        for (const o of rg.near(px, py, s.r + 180, goalScratch)) if (o !== a && Math.hypot(px - o.x, py - o.y) < o.r + s.r + 35) score += 8e3;
        if (score < cost) {
          cost = score;
          best = { x: px, y: py, side };
        }
      }
      if (!best) return { x: s.x, y: s.y };
      s.side = best.side;
      s.route = { x: best.x, y: best.y };
      s.routeUntil = sim + 1.8;
      return s.route;
    }
    const MACHINE_RECLAIM = { range: 600, channel: 20 };
    function machineConstruction(s) {
      if (arenaActive()) return;
      if (factionChoice[s.team] !== "machine" || !options.production || s.retreating || s.transit || s.warp > 0) return;
      if (hasComponentShips && (s.componentCustom || s.componentState && (s.systems.bridge < 0.18 || s.componentState.output.power < 0.12))) return;
      const bc = unitRoster.bastions[s.team].size;
      if (bc >= 3) {
        s.construct = 60 + rand(10, 20);
        return;
      }
      if (MAJOR_HULLS.has(s.type) && s.structure < 0.85 && (!s.componentState || s.componentState.output.repair > 0)) {
        const w = debrisGrid.near(s.x, s.y, 600, reclaimScratch).find((w2) => w2.alive && w2.life > 1);
        if (w) {
          s.reclaimT = (s.reclaimT || 0) + DT;
          s.aiMode = "RECLAIMING MASS " + Math.ceil(MACHINE_RECLAIM.channel - s.reclaimT) + "s";
          if (s.reclaimT >= MACHINE_RECLAIM.channel) {
            s.reclaimT = 0;
            w.life = 0;
            repairHull(s);
          }
        } else s.reclaimT = 0;
      }
      if (!CARRIER_CLASSES.has(s.type) || s.componentState && s.systems.hangar <= 0.16) return;
      s.construct = (s.construct ?? rand(40, 70)) - DT * (s.type === "bastion" ? 0.7 : 1);
      if (s.construct > 0) return;
      const objective = sites[s.objective] || sites[s.team ? 16 : 0];
      let near = 0;
      for (const o of unitRoster.bastions[s.team]) if (o.alive && !o.transit && Math.hypot(o.x - objective.x, o.y - objective.y) < 1800 && ++near >= 2) break;
      if (near >= 2 && s.type !== "bastion") {
        s.construct = 18 + rand(6, 12);
        return;
      }
      const ang = s.angle + (s.deploys % 2 ? 0.95 : -0.95), distOut = s.r + 320 + s.deploys % 3 * 60, x = s.x + Math.cos(ang) * distOut, y = s.y + Math.sin(ang) * distOut;
      if (clearAt(x, y, DEF.bastion.r, false)) {
        const b = spawn(s.team, "bastion", x, y, false);
        if (b) {
          b.objective = s.objective;
          b.aiNext = sim + 2;
          b.jumpCooldown = sim + 18;
          b.vx = s.vx + Math.cos(ang) * 8;
          b.vy = s.vy + Math.sin(ang) * 8;
          s.deploys = (s.deploys || 0) + 1;
          log("MACHINE FOUNDRY \xB7 " + hullName(b) + " assembled", s.team);
          flash(x, y, 18, "flash", s.team);
        }
        s.construct = s.type === "bastion" ? 95 + rand(15, 30) : 65 + rand(12, 24);
      } else s.construct = 20 + rand(5, 10);
    }
    const FACTION_TACTICS = {
      frontier: Frontier.doctrine,
      ...Object.fromEntries(SciFi.factionKeys.map((key) => [key, SciFi.modules[key].doctrine])),
      aegis: { name: "Layered defense", detail: "Intercept strike craft and hold balanced firing lanes.", range: 0.58, flank: 0, band: 0.12, escape: 0, breakScale: 1, passScale: 1, leadScale: 1, commit: 0, bomberBias: 0.8, screenBias: 0.72 },
      martian: { name: "Assault line", detail: "Commit to forward cruiser assaults and decisive attack passes.", range: 0.49, flank: 0.1, band: 0.1, escape: -10, breakScale: 0.92, passScale: 0.9, leadScale: 0.9, commit: 0.6, bomberBias: 1, screenBias: 0.9 },
      helios: { name: "Thermal siege", detail: "Establish deliberate distant firing lanes around the heavy line.", range: 0.79, flank: 0, band: 0.15, escape: 20, breakScale: 1.2, passScale: 1.1, leadScale: 1, commit: 1, bomberBias: 0.9, screenBias: 0.8 },
      nomad: { name: "Flanking screen", detail: "Approach from fixed flanks and reform wide passes around carrier support.", range: 0.63, flank: 0.62, band: 0.13, escape: 35, breakScale: 1.25, passScale: 1.45, leadScale: 1.55, commit: 0.7, bomberBias: 0.82, screenBias: 0.62 },
      imperium: { name: "Cathedral broadside", detail: "Advance into close broadside lines and align batteries deliberately.", range: 0.4, flank: 0.22, band: 0.12, escape: -15, breakScale: 0.95, passScale: 0.95, leadScale: 0.8, commit: 1.4, bomberBias: 1.08, screenBias: 0.92, broadside: true },
      aurora: { name: "Ion escort screen", detail: "Prioritize incoming strike craft and hold ranged ion support lanes.", range: 0.68, flank: 0.16, band: 0.14, escape: 25, breakScale: 1.15, passScale: 1.2, leadScale: 1.15, commit: 0.5, bomberBias: 0.65, screenBias: 0.58 },
      militia: { name: "Volunteer swarm", detail: "Disperse attack passes, break early and intercept threats to civilian hulls.", range: 0.53, flank: 0.35, band: 0.16, escape: 60, breakScale: 1.35, passScale: 1.6, leadScale: 1.6, commit: 0.3, bomberBias: 0.55, screenBias: 0.45 },
      federation: { name: "Concord shield line", detail: "Hold aligned capital firing positions and focus threats to allied hulls.", range: 0.66, flank: 0, band: 0.16, escape: 0, breakScale: 1, passScale: 1, leadScale: 1, commit: 1.5, bomberBias: 0.65, screenBias: 0.52, wall: true },
      xenohive: { name: "Brood pressure", detail: "Close with the swarm and reform committed passes quickly.", range: 0.46, flank: 0.12, band: 0.1, escape: -20, breakScale: 0.85, passScale: 0.8, leadScale: 0.85, commit: 0.4, bomberBias: 1.1, screenBias: 0.9 },
      machine: { name: "Foundry screen", detail: "Advance in ordered standoff lanes and defend foundry hulls.", range: 0.72, flank: 0.06, band: 0.14, escape: 10, breakScale: 1.05, passScale: 1.1, leadScale: 1, commit: 1.2, bomberBias: 0.82, screenBias: 0.64 },
      reavers: { name: "Raiding passes", detail: "Strike from committed flanks and take wide escape lanes.", range: 0.52, flank: 0.78, band: 0.11, escape: 70, breakScale: 1.55, passScale: 1.8, leadScale: 1.8, commit: 0.8, bomberBias: 0.9, screenBias: 1 },
      choir: { name: "Chorus advance", detail: "Maintain longer target commitments and steady pressure lanes.", range: 0.61, flank: 0.08, band: 0.15, escape: 15, breakScale: 1.15, passScale: 1.1, leadScale: 1.05, commit: 2, bomberBias: 0.9, screenBias: 0.8 },
      crystal: { name: "Fractal siege", detail: "Set patient siege ranges with broad firing deadbands.", range: 0.84, flank: 0.04, band: 0.18, escape: 30, breakScale: 1.25, passScale: 1.25, leadScale: 1.1, commit: 1.8, bomberBias: 1, screenBias: 0.9 },
      pirates: { name: "Freebooter broadside", detail: "Take flank positions and present physical broadside batteries.", range: 0.56, flank: 0.58, band: 0.12, escape: 45, breakScale: 1.3, passScale: 1.45, leadScale: 1.4, commit: 0.9, bomberBias: 1.05, screenBias: 0.95, broadside: true },
      ancients: { name: "Relic siege", detail: "Hold deliberate ranged relic assaults while the weapon arrays charge.", range: 0.78, flank: 0.03, band: 0.17, escape: 0, breakScale: 1, passScale: 1, leadScale: 1, commit: 1.9, bomberBias: 1, screenBias: 0.85 },
      veyra: Veyra.doctrine,
      stormglass: { name: "Capacitor dispersion", detail: "Keep separated relay lanes while charging conducting hull circuits.", range: 0.7, flank: 0.22, band: 0.14, escape: 25, breakScale: 1.12, passScale: 1.2, leadScale: 1.15, commit: 1.2, bomberBias: 0.82, screenBias: 0.64 },
      loom: { name: "Crossing winch flanks", detail: "Establish oblique hooks and crossing filament lanes before loading connections.", range: 0.54, flank: 0.72, band: 0.12, escape: 45, breakScale: 1.3, passScale: 1.5, leadScale: 1.35, commit: 1.1, bomberBias: 0.9, screenBias: 0.78 },
      inertial: { name: "Counterweight line", detail: "Hold deliberate firing positions to brake contacts and handle nearby wreck mass.", range: 0.67, flank: 0.08, band: 0.17, escape: 10, breakScale: 1.05, passScale: 1.05, leadScale: 1, commit: 1.7, bomberBias: 0.86, screenBias: 0.72, wall: true }
    };
    function pilotDoctrine(s) {
      return experience.pilots === "tactical" && experience.factionTactics ? FACTION_TACTICS[s.factionKey || factionChoice[s.team]] : null;
    }
    function factionTacticsUI(...args) {
      return host.view?.("factionTacticsUI", args);
    }
    function setFactionTactics(enabled) {
      const routedCommand = routeSimulationAction("setFactionTactics", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(() => setFactionTactics(enabled));
        return;
      }
      experience.factionTactics = !!enabled;
      for (const s of ships) {
        if (s.pilot) {
          s.pilot.targetId = null;
          s.pilot.holding = false;
          s.pilot.phaseUntil = 0;
          if (!enabled) delete s.pilot.tactic;
        }
        s.scan = 0;
      }
      factionTacticsUI();
    }
    function pilotBroadsideAngle(s) {
      const lineFacing = capitalLineFacing(s);
      if (lineFacing !== null) return lineFacing;
      if (!experience.factionTactics || experience.pilots !== "tactical" || s.r < 20 || !s.pilot?.holding || s.pilot.role === "Artillery" || s.order || s.retreating || s.transit || s.warp > 0 || !s.target?.alive) return null;
      const doctrine = FACTION_TACTICS[s.factionKey || factionChoice[s.team]];
      if (s.factionKey === "frontier" && frontierEnabled || sciFiEnabled && SciFi.moduleForFaction(s.factionKey) && ["dominion", "synod"].includes(s.factionKey)) return Math.atan2(s.target.y - s.y, s.target.x - s.x);
      if (!doctrine?.broadside) return null;
      return Math.atan2(s.target.y - s.y, s.target.x - s.x) + s.pilot.side * Math.PI / 2;
    }
    function shipPilot(s) {
      if (s.pilot) return s.pilot;
      const hash = (Math.imul(s.id, 2654435761) >>> 0) / 4294967296;
      const role = s.type === "fighter" ? "Interceptor" : s.type === "bomber" ? "Strike pilot" : s.type === "carrier" || s.droneTender || s.biterBroodship ? "Fleet guardian" : s.type === "spear" ? "Artillery" : s.type === "frigate" || s.type === "destroyer" ? "Escort" : "Line captain";
      return s.pilot = { role, style: hash < 0.33 ? "Measured" : hash < 0.66 ? "Resolute" : "Bold", side: s.id % 2 ? 1 : -1, rangeBias: 0.92 + hash * 0.16, targetId: null, commitUntil: 0, phase: "Transit", phaseUntil: 0, bearing: 0, anchorX: s.x, anchorY: s.y, holding: false, reason: "Moving to the assigned stronghold.", lastVX: 0, lastVY: 0, hasSteer: false };
    }
    function setPilotMode(mode2) {
      const routedCommand = routeSimulationAction("setPilotMode", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(() => setPilotMode(mode2));
        return;
      }
      experience.pilots = mode2 === "classic" ? "classic" : "tactical";
      pilotFormationCache = null;
      squadronIndex = null;
      machineCircuit = null;
      v2WingIndex = v2MachineIndex = null;
      for (const s of ships) {
        delete s.pilot;
        s.aiVel = null;
        s.scan = 0;
        s.passUntil = 0;
        s.route = null;
      }
      if ($("pilotMode")) $("pilotMode").value = experience.pilots;
      factionTacticsUI();
      sandboxControls();
      simulationUI();
    }
    function pilotTarget(s) {
      if (labMode || s.transit || s.retreating) return null;
      const p = shipPilot(s), current = s.target;
      if (current && current.alive && !current.transit && current.warp <= 0 && systemOf(current) === systemOf(s) && dist(s, current) < sensorRange(s)) {
        if (sim < p.commitUntil) {
          claims.set(current.id, (claims.get(current.id) || 0) + s.d.damage * 0.9);
          return current;
        }
      }
      const next = (fleetWarfareEnabled ? fleetPlanner.target(s, shipsById, sim, sensorRange) : null) || machineTarget(s) || squadronTarget(s) || scanTarget(s);
      if (next && next !== current) {
        p.commitUntil = sim + 2.2 + s.id % 5 * 0.18 + (pilotDoctrine(s)?.commit || 0);
        p.holding = false;
      }
      return next;
    }
    let pilotFormationCache = null;
    const pilotFormationScratch = [];
    function pilotFormationKey(s) {
      const sys = systemOf(s), e = s.r < 20 ? shipsById.get(s.escortId) : null;
      return s.team + ":" + sys + ":" + (e?.alive && !e.transit && systemOf(e) === sys ? "escort:" + e.id : "guard:" + s.objective);
    }
    function pilotFormationCohort(cache, key) {
      let c = cache.cohorts.get(key);
      if (!c) {
        c = { grid: new Grid(160), maxR: 0, next: 0, count: 0 };
        cache.cohorts.set(key, c);
      }
      return c;
    }
    function insertPilotFormation(c, s) {
      c.grid.insert({ x: s.pilot.formationX, y: s.pilot.formationY, r: s.r });
      c.maxR = Math.max(c.maxR, s.r);
      c.count++;
    }
    function pilotFormationIndex() {
      if (pilotFormationCache?.tick === tick && pilotFormationCache.epoch === simulation.epoch && pilotFormationCache.ships === ships) return pilotFormationCache;
      const cache = { tick, epoch: simulation.epoch, ships, cohorts: /* @__PURE__ */ new Map() };
      for (const o of ships) {
        const p = o.pilot;
        if (!o.alive || o.transit || !p?.formationKey || !Number.isFinite(p.formationX) || !Number.isFinite(p.formationY) || p.formationKey !== pilotFormationKey(o)) continue;
        insertPilotFormation(pilotFormationCohort(cache, p.formationKey), o);
      }
      pilotFormationCache = cache;
      return cache;
    }
    function pilotFormationCell(i) {
      if (i === 0) return { x: 0, y: 0 };
      const ring = Math.ceil((Math.sqrt(i + 1) - 1) / 2), side = ring * 2, q = i - (side - 1) ** 2;
      if (q < side) return { x: -ring + q, y: -ring };
      if (q < side * 2) return { x: ring, y: -ring + q - side };
      if (q < side * 3) return { x: ring - (q - side * 2), y: ring };
      return { x: -ring, y: ring - (q - side * 3) };
    }
    function pilotFormationGoal(s, anchor) {
      const p = shipPilot(s), key = pilotFormationKey(s);
      if (p.formationKey === key && Number.isFinite(p.formationX) && Number.isFinite(p.formationY)) {
        if (p.formationCrowded) p.reason = "The formation is crowded; holding a clear position until reassigned.";
        return { x: anchor.x + p.formationX, y: anchor.y + p.formationY, stop: true };
      }
      const c = pilotFormationCohort(pilotFormationIndex(), key), sign = s.team ? -1 : 1;
      const escort = key.includes(":escort:"), rear = -sign * (anchor.r + (escort ? 220 : 700));
      const sys = SYSTEMS[systemOf(s)], limit = sys.r - s.r - 80;
      let x = s.x - anchor.x, y = s.y - anchor.y, found = false;
      const tries = Math.max(256, c.count * 16);
      for (let n = 0; n < tries; n++) {
        const cell = pilotFormationCell(c.next++), dx = rear + cell.x * 80, dy = cell.y * 80, wx = anchor.x + dx, wy = anchor.y + dy;
        if (Math.hypot(dx, dy) < anchor.r + s.r + 80 || (wx - sys.x) ** 2 + (wy - sys.y) ** 2 > limit * limit || !clearAt(wx, wy, s.r + 20, false)) continue;
        let free = true;
        for (const o of c.grid.near(dx, dy, s.r + c.maxR + 40, pilotFormationScratch)) {
          if ((dx - o.x) ** 2 + (dy - o.y) ** 2 < (s.r + o.r + 40) ** 2) {
            free = false;
            break;
          }
        }
        if (free) {
          x = dx;
          y = dy;
          found = true;
          break;
        }
      }
      p.formationKey = key;
      p.formationX = x;
      p.formationY = y;
      p.formationCrowded = !found;
      if (!found) p.reason = "The formation is crowded; holding a clear position until reassigned.";
      insertPilotFormation(c, s);
      return { x: anchor.x + x, y: anchor.y + y, stop: true };
    }
    function restoreFrontlineOrders(state) {
      frontlineNavigationCache = state ? { frame: state.frame, targets: new Map(state.targets) } : null;
    }
    function frontlineOrders() {
      return frontlineNavigationCache ? { frame: frontlineNavigationCache.frame, targets: Array.from(frontlineNavigationCache.targets) } : null;
    }
    function restoreDoctrineOrders(state) {
      doctrineNavigationCache = state ? { frame: state.frame, plans: new Map(state.plans) } : null;
    }
    function doctrineOrders() {
      return doctrineNavigationCache ? { frame: doctrineNavigationCache.frame, plans: Array.from(doctrineNavigationCache.plans) } : null;
    }
    function teamworkEnabled() {
      return teamworkCommitment && doctrineCommitment && frontlineCommitment && gameEdition === "v3";
    }
    function restoreTeamworkOrders(state) {
      teamworkNavigationCache = state ? { frame: state.frame, plans: new Map(state.plans) } : null;
    }
    function teamworkOrders() {
      return teamworkNavigationCache ? { frame: teamworkNavigationCache.frame, plans: Array.from(teamworkNavigationCache.plans) } : null;
    }
    function doctrineCohort(s, n, sys, force = false) {
      const frame = Math.floor(tick / 12), key = s.team + ":" + n.id;
      if (!doctrineNavigationCache || doctrineNavigationCache.frame !== frame) doctrineNavigationCache = { frame, plans: /* @__PURE__ */ new Map() };
      const teamwork = teamworkEnabled();
      if (teamwork && (!teamworkNavigationCache || teamworkNavigationCache.frame !== frame)) teamworkNavigationCache = { frame, plans: /* @__PURE__ */ new Map() };
      const needDoctrine = force || !doctrineNavigationCache.plans.has(key), needTeamwork = teamwork && !teamworkNavigationCache.plans.has(key);
      if (needDoctrine || needTeamwork) {
        const candidates = tactical.near(n.x, n.y, Frontline.SEARCH_RADIUS, []);
        if (needDoctrine) doctrineNavigationCache.plans.set(key, Frontline.plan(candidates, s.team, sys, n));
        if (needTeamwork) teamworkNavigationCache.plans.set(key, Teamwork.plan(candidates, s.team, sys, n, sensorRange));
      }
      return doctrineNavigationCache.plans.get(key);
    }
    function teamworkTargetContext(s) {
      if (!teamworkEnabled() || experience.pilots !== "tactical" || s.order || s.retreating || labMode || s.transit || s.warp > 0) return null;
      const n = sites[s.objective], sys = systemOf(s);
      if (!n || n.system !== sys) return null;
      doctrineCohort(s, n, sys);
      return Teamwork.targetContext(teamworkNavigationCache.plans.get(s.team + ":" + n.id));
    }
    function doctrineKey(s) {
      return experience.factionTactics && experience.pilots === "tactical" ? s.factionKey || factionChoice[s.team] : null;
    }
    function doctrineTransitGoal(s, goal) {
      if (!doctrineCommitment || !frontlineCommitment || gameEdition !== "v3" || experience.pilots !== "tactical" || s.order || s.retreating || labMode || s.target || s.transit || s.warp > 0 || goal.warpDestination || s.homeStart && sim < s.departAt) return null;
      const n = sites[s.objective], sys = systemOf(s);
      if (!n || n.system !== sys) return null;
      let ids = doctrineCohort(s, n, sys), targetId = Frontline.assignment(s, ids, doctrineKey(s)), target = shipsById.get(targetId);
      if (targetId && (!target?.alive || target.team === s.team || target.transit || target.warp > 0 || systemOf(target) !== sys)) {
        ids = doctrineCohort(s, n, sys, true);
        target = shipsById.get(Frontline.assignment(s, ids, doctrineKey(s)));
      }
      const p = shipPilot(s);
      if (teamworkEnabled()) {
        const decision = Teamwork.decision(s, teamworkNavigationCache.plans.get(s.team + ":" + n.id), doctrineKey(s), n), contact = shipsById.get(decision?.targetId), ally = shipsById.get(decision?.allyId);
        const valid = contact?.alive && contact.team !== s.team && !contact.transit && contact.warp <= 0 && systemOf(contact) === sys;
        const supported = decision?.kind !== "support" || ally?.alive && ally.team === s.team && !ally.transit && ally.warp <= 0 && systemOf(ally) === sys && ally.r >= 20 && (ally.structure < 0.7 || ally.retreating) && contact?.target === ally;
        if (decision && valid && supported) {
          const phase = decision.kind === "support" ? "Support damaged ally" : decision.kind === "reserve" ? "Reserve commitment" : "Exploit gap";
          p.phase = phase;
          p.reason = Teamwork.profile(doctrineKey(s)).name + " \xB7 " + (decision.kind === "support" ? "attacking the pursuer of " + hullName(ally) : decision.kind === "reserve" ? "committing the rear wing to the pressured front" : "approaching an observed contact through a lighter lane") + ".";
          s.aiMode = phase.toUpperCase();
          return Teamwork.approach(s, contact, Frontline.approach(s, contact, n, doctrineKey(s)), decision);
        }
      }
      if (target) {
        const profile = Frontline.doctrine(doctrineKey(s));
        p.phase = "Advance to contact";
        p.reason = profile.name + " \xB7 approaching " + hullName(target) + " on the wing\u2019s assigned lane.";
        s.aiMode = "ADVANCE / " + profile.name.toUpperCase();
        return Frontline.approach(s, target, n, doctrineKey(s));
      }
      if (s.type === "fighter") {
        p.phase = "Combat patrol";
        p.reason = "Sweeping the assigned front while looking for another target.";
        s.aiMode = "PATROL / " + n.name;
        return Frontline.patrol(s, n, sim);
      }
      if (n.owner !== s.team) {
        p.phase = "Assault stronghold";
        p.reason = "Advancing inside the capture zone with the fleet.";
        s.aiMode = "ASSAULT / " + n.name;
        return Frontline.capture(s, n);
      }
      return null;
    }
    function doctrineCombatGoal(s, t, range) {
      if (!doctrineCommitment || !frontlineCommitment || gameEdition !== "v3" || experience.pilots !== "tactical" || s.order || s.retreating || labMode || s.transit || s.warp > 0 || s.r < 20) return null;
      if (pilotDoctrine(s)?.broadside) return null;
      return Frontline.combatPosition(s, t, range, doctrineKey(s));
    }
    function frontlineTransitGoal(s, goal) {
      if (!frontlineCommitment || gameEdition !== "v3" || s.order || s.retreating || labMode || s.target || s.transit || s.warp > 0 || goal.warpDestination || s.homeStart && sim < s.departAt) return null;
      if (doctrineCommitment) return doctrineTransitGoal(s, goal);
      const n = sites[s.objective], sys = systemOf(s);
      if (!n || n.system !== sys) return null;
      const frame = Math.floor(tick / 12);
      if (!frontlineNavigationCache || frontlineNavigationCache.frame !== frame) frontlineNavigationCache = { frame, targets: /* @__PURE__ */ new Map() };
      const targets = frontlineNavigationCache.targets, key = s.team + ":" + n.id;
      let target = shipsById.get(targets.get(key));
      if (targets.get(key) && (!target?.alive || target.team === s.team || target.transit || target.warp > 0 || systemOf(target) !== sys)) {
        targets.delete(key);
        target = null;
      }
      if (!targets.has(key)) {
        target = Frontline.select(tactical.near(n.x, n.y, Frontline.SEARCH_RADIUS, []), s.team, sys, n);
        targets.set(key, target?.id || 0);
      }
      const p = shipPilot(s);
      if (target) {
        p.phase = "Advance to contact";
        p.reason = "Pushing toward the opposing fleet at " + n.name + " while the guns seek a firing solution.";
        s.aiMode = "ADVANCE / " + hullName(target).toUpperCase();
        return Frontline.advance(s, target);
      }
      if (s.type === "fighter") {
        p.phase = "Combat patrol";
        p.reason = "Sweeping the assigned front while looking for another target.";
        s.aiMode = "PATROL / " + n.name;
        return Frontline.patrol(s, n, sim);
      }
      if (n.owner !== s.team) {
        p.phase = "Assault stronghold";
        p.reason = "Advancing inside the capture zone with the fleet.";
        s.aiMode = "ASSAULT / " + n.name;
        return Frontline.capture(s, n);
      }
      return null;
    }
    function pilotTransitGoal(s, goal) {
      if (arenaActive()) return goal || arenaGoal(s);
      const p = shipPilot(s);
      if (p.formationKey && p.formationKey !== pilotFormationKey(s)) {
        p.formationKey = null;
        pilotFormationCache = null;
      }
      if (s.target && !s.order && !s.retreating) return goal;
      const bypassWing = gameEdition === "v3" && (s.order || s.retreating || labMode || goal.warpDestination);
      const coordinated = bypassWing ? null : squadronGoal(s, null);
      if (coordinated && (!frontlineCommitment || s.type !== "fighter" || p.phase === "Regroup")) return coordinated;
      const advance = frontlineTransitGoal(s, goal);
      if (advance) return advance;
      if (coordinated) return coordinated;
      if (compactFighters && gameEdition === "v3" && warshipCombat && experience.pilots === "tactical" && s.type === "fighter" && s.order?.kind === "attack" && s.target?.alive && s.target.id === s.order.id && !s.retreating && !labMode && !s.transit && s.warp <= 0 && !goal?.warpDestination) return goal;
      p.phase = s.order ? "Manual order" : s.retreating ? "Withdraw" : "Transit";
      p.reason = s.order ? "Following your order." : s.retreating ? "Preserving the hull and seeking a supplied repair base." : "Moving to " + (sites[s.objective]?.name || "the fleet objective") + ".";
      if (s.order || s.retreating || labMode || s.target || s.homeStart && sim < s.departAt || goal.warpDestination) return goal;
      const n = sites[s.objective];
      if (!n || n.system !== systemOf(s)) return goal;
      const escort = shipsById.get(s.escortId);
      if (s.r < 20 && escort?.alive && !escort.transit && systemOf(escort) === systemOf(s)) {
        p.phase = "Escort";
        p.reason = "Keeping a steady screen around " + hullName(escort) + ".";
        return pilotFormationGoal(s, escort);
      }
      p.phase = "Guard";
      p.reason = "Holding an individual formation slot at " + n.name + ".";
      return pilotFormationGoal(s, n);
    }
    function compactFighterGoal(s, t, d, p, doctrine, dd = dist(s, t)) {
      if (p.targetId !== t.id) {
        p.targetId = t.id;
        p.phase = "Intercept";
        p.phaseUntil = 0;
        p.holding = false;
      }
      if (p.phase === "Break" && sim < p.phaseUntil) {
        s.aiMode = "INTERCEPTOR / REFORM";
        p.reason = "Carrying speed through the escape turn before another firing pass.";
        return { x: p.anchorX, y: p.anchorY };
      }
      const capital = t.r >= 20, danger = t.r + s.r + (capital ? 135 : 30) + (doctrine?.escape || 0) * 0.25;
      const committed = p.phase === "Attack run", past = committed && (p.anchorX - s.x) * Math.cos(p.bearing) + (p.anchorY - s.y) * Math.sin(p.bearing) < 0;
      if (dd < danger || committed && (sim >= p.phaseUntil || past)) {
        const speed = Math.hypot(s.vx, s.vy), heading = speed > 5 ? Math.atan2(s.vy, s.vx) : s.angle;
        const away = Math.sign(Math.cos(heading) * (s.y - t.y) - Math.sin(heading) * (s.x - t.x)) || p.side;
        const turn = heading + away * 0.68, duration = (capital ? 1.35 : 0.95) * (doctrine?.breakScale || 1) + s.id % 3 * 0.08;
        const reach = Math.max(180, d.v * duration * 1.35);
        p.phase = "Break";
        p.phaseUntil = sim + duration;
        p.anchorX = s.x + Math.cos(turn) * reach;
        p.anchorY = s.y + Math.sin(turn) * reach;
        p.side = -p.side;
        warCounters.formationRegroups++;
        s.aiMode = "INTERCEPTOR / BREAK";
        p.reason = "Clearing the firing lane without reversing into the target hull.";
        return { x: p.anchorX, y: p.anchorY };
      }
      if (committed) {
        s.aiMode = "INTERCEPTOR / FIRING PASS";
        p.reason = "Holding the committed nose-gun pass while the real weapons find a firing solution.";
        return { x: p.anchorX, y: p.anchorY };
      }
      const lead = Math.min(V2Core.interceptTime(t.x - s.x, t.y - s.y, t.vx, t.vy, d.v), capital ? 1.25 : 0.7), a = Math.atan2(t.y - s.y, t.x - s.x);
      const lane = p.side * (capital ? Math.min(30, t.r * 0.12) : Math.min(9, dd * 0.025)) * (doctrine?.leadScale || 1);
      const x = t.x + t.vx * lead - Math.sin(a) * lane, y = t.y + t.vy * lead + Math.cos(a) * lane, bearing = Math.atan2(y - s.y, x - s.x);
      if (dd < t.r + (capital ? 320 : 300) && Math.abs(angdiff(bearing, s.angle)) < 0.42) {
        const duration = (capital ? 1.25 : 1.05) * clamp(doctrine?.passScale || 1, 0.75, 1.6), reach = t.r + Math.max(110, d.v * duration);
        p.phase = "Attack run";
        p.phaseUntil = sim + duration;
        p.bearing = bearing;
        p.anchorX = x + Math.cos(bearing) * reach;
        p.anchorY = y + Math.sin(bearing) * reach;
        s.aiMode = "INTERCEPTOR / FIRING PASS";
        p.reason = "Committing to a forward firing pass instead of hovering at the lead point.";
        return { x: p.anchorX, y: p.anchorY };
      }
      p.phase = "Intercept";
      p.reason = t.type === "bomber" ? "Closing on the bomber through a clear nose-gun approach." : "Leading the target into the next committed firing pass.";
      s.aiMode = "INTERCEPTOR / LEAD INTERCEPT";
      return { x, y };
    }
    const localCapitalEscortTypes = Object.freeze(["cruiser", "battleship", "carrier", "flagship"]);
    const localBoardingEscortTypes = Object.freeze(["carrier", "battleship", "flagship"]);
    function sciFiEscortTypes(key) {
      return key === "synod" || key === "dominion" ? localCapitalEscortTypes : key === "conclave" ? localBoardingEscortTypes : null;
    }
    function* frontierLocalEscorts(s, allowedTypes = null) {
      const radius = Math.min(1800, sensorRange(s)), buckets = componentTargetBuckets(s, radius + MAX_R);
      if (!allowedTypes) {
        for (const bucket of buckets) for (const ally of bucket) if (ally !== s && ally.team === s.team && ally.alive && !ally.transit && ally.warp <= 0 && systemOf(ally) === systemOf(s) && dist(s, ally) <= radius) yield ally;
        return;
      }
      for (const bucket of buckets) for (const ally of bucket) if (allowedTypes.includes(ally.type) && ally !== s && ally.team === s.team && ally.alive && !ally.transit && ally.warp <= 0 && systemOf(ally) === systemOf(s) && dist(s, ally) <= radius) yield ally;
    }
    function capitalLineEligible(s) {
      return capitalAdvanceEnabled && gameEdition === "v3" && componentFleet && experience.pilots === "tactical" && CapitalTactics.eligible(s) && !s.order && !s.retreating && !labMode && !s.transit && s.warp <= 0 && !(s.homeStart && sim < s.departAt);
    }
    function capitalCombatGoal(s, t, d, base2 = null) {
      if (!capitalLineEligible(s) || !t?.alive || t.transit || t.warp > 0 || t.team === s.team || systemOf(t) !== systemOf(s)) return null;
      if (!base2) base2 = legacyPilotCombatGoal(s, t, d);
      const escort = shipsById.get(s.escortId), sameEscort = escort && systemOf(escort) === systemOf(s) ? escort : null;
      return CapitalTactics.tighten(s, t, d, pilotDoctrine(s), s.pilot?.phase, base2, sameEscort);
    }
    function capitalLineFacing(s) {
      if (!capitalLineEligible(s) || !CapitalTactics.adjustable(s.pilot?.phase) || !s.target?.alive || s.target.team === s.team || s.target.transit || s.target.warp > 0 || systemOf(s.target) !== systemOf(s)) return null;
      const bp = s.model?.blueprint;
      if (!bp) return null;
      let fixed = capitalFixedMounts.get(bp);
      if (!fixed) {
        fixed = [];
        for (let i = 0; i < bp.parts.length; i++) {
          const p = bp.parts[i], kit = Components.weapons[p.kind];
          if (kit && kit.arc !== void 0 && kit.arc <= 0.25) fixed.push({ index: i, rotation: p.rotation, weight: kit.damage || 0 });
        }
        capitalFixedMounts.set(bp, fixed);
      }
      let mount = null;
      for (const q of fixed) if ((s.componentState?.health[q.index] ?? 1) >= 0.25 && (!mount || q.weight > mount.weight)) mount = q;
      const doctrine = pilotDoctrine(s), range = CapitalTactics.spacing(s, s.target, s.d, doctrine);
      return CapitalTactics.facing(s, s.target, range, mount?.rotation ?? null, !!doctrine?.broadside, s.pilot?.side || 1);
    }
    function pilotCombatGoal(s, t, d) {
      const goal = legacyPilotCombatGoal(s, t, d), capital = capitalCombatGoal(s, t, d, goal) || goal;
      return fleetWarfareEnabled ? fleetPlanner.goal(s, t, capital, shipsById, sim) : capital;
    }
    function legacyPilotCombatGoal(s, t, d) {
      const p = shipPilot(s), dd = dist(s, t), small = s.r < 20, doctrine = pilotDoctrine(s);
      if (sciFiEnabled && doctrine && SciFi.moduleForFaction(s.factionKey)) {
        const local = SciFi.goal(s, t, d, p, frontierLocalEscorts(s, sciFiEscortTypes(s.factionKey)), sim);
        if (local) {
          s.aiMode = SciFi.moduleForFaction(s.factionKey).faction.name.toUpperCase() + " / " + p.phase.toUpperCase();
          return local;
        }
      }
      if (s.factionKey === "frontier" && doctrine && frontierEnabled && s.type !== "fighter") {
        const local = Frontier.goal(s, t, d, p, ["frigate", "destroyer"].includes(s.type) ? frontierLocalEscorts(s, localCapitalEscortTypes) : [], sim);
        if (local) {
          s.aiMode = "FRONTIER / " + p.phase.toUpperCase();
          return local;
        }
      }
      const coordinated = squadronGoal(s, t);
      if (coordinated) return coordinated;
      const machineGoal = machineCombatGoal(s, t);
      if (machineGoal) return machineGoal;
      if (p.targetId !== t.id) {
        p.targetId = t.id;
        p.phase = "Approach";
        p.phaseUntil = 0;
        p.holding = false;
        p.bearing = Math.atan2(s.y - t.y, s.x - t.x);
      }
      if (doctrine && p.tactic !== doctrine.name) {
        p.tactic = doctrine.name;
        p.holding = false;
      }
      if (compactFighters && gameEdition === "v3" && s.type === "fighter" && experience.agileFighters) return compactFighterGoal(s, t, d, p, doctrine, dd);
      if (doctrine) {
        if (doctrine.wall) p.bearing = s.team ? 0 : Math.PI;
      }
      if (small) {
        if (p.phase === "Break" && sim < p.phaseUntil) {
          s.aiMode = p.role.toUpperCase() + " / REFORM";
          p.reason = "Finishing a committed escape turn before the next attack pass.";
          return { x: p.anchorX, y: p.anchorY };
        }
        const danger = t.r + (s.type === "bomber" ? 110 : warshipCombat && s.type === "fighter" && t.r >= 20 ? 190 : 85) + (doctrine?.escape || 0);
        if (dd < danger) {
          const escape = Math.atan2(s.y - t.y, s.x - t.x) + p.side * 0.5;
          p.phase = "Break";
          p.phaseUntil = sim + (s.type === "bomber" ? 3 : 1.8) * (doctrine?.breakScale || 1) + s.id % 3 * 0.15;
          const radius = t.r + (s.type === "bomber" ? 510 : 390) * (doctrine?.passScale || 1);
          p.anchorX = t.x + Math.cos(escape) * radius + t.vx * 0.8;
          p.anchorY = t.y + Math.sin(escape) * radius + t.vy * 0.8;
          warCounters.formationRegroups++;
          s.aiMode = p.role.toUpperCase() + " / BREAK";
          p.reason = "Clearing the target hull, then making another attack pass.";
          return { x: p.anchorX, y: p.anchorY };
        }
        p.phase = "Intercept";
        p.reason = s.type === "bomber" ? "Leading a capital strike with a clear withdrawal lane." : "Leading the target instead of chasing its current position.";
        const lead = gameEdition !== "v1" ? V2Core.interceptTime(t.x - s.x, t.y - s.y, t.vx, t.vy, d.v) : clamp(dd / (d.v + 40), 0.15, 1.5), a = Math.atan2(t.y - s.y, t.x - s.x), offset = p.side * (s.type === "bomber" ? 65 : warshipCombat && t.r >= 20 ? 90 : 28) * (doctrine?.leadScale || 1);
        s.aiMode = p.role.toUpperCase() + " / LEAD INTERCEPT";
        return { x: t.x + t.vx * lead - Math.sin(a) * offset, y: t.y + t.vy * lead + Math.cos(a) * offset };
      }
      const guardian = p.role === "Fleet guardian", imp = s.factionKey === "imperium";
      const range = Math.max(t.r + s.r + 90, guardian ? d.range * 0.9 : !doctrine && imp ? t.r + s.r + 160 : d.range * (p.role === "Artillery" ? 0.82 : doctrine?.range || 0.58)) * p.rangeBias;
      const band = Math.max(60, range * (doctrine?.band || 0.12)), tooClose = dd < range - band;
      if (p.holding && (dd > range + band * 1.6 || tooClose)) p.holding = false;
      if (!p.holding && Math.abs(dd - range) < band) {
        p.holding = true;
        p.anchorX = s.x;
        p.anchorY = s.y;
      }
      if (p.holding) {
        p.phase = "Hold range";
        p.reason = guardian ? "Screening the fleet while the hangar launches support." : "Holding a firing lane; repositioning only when the target leaves range.";
        s.aiMode = (imp ? "BRAWL" : p.role.toUpperCase()) + " / HOLD FIRING LANE";
        return { x: p.anchorX, y: p.anchorY, stop: true };
      }
      p.phase = tooClose ? "Reposition" : "Approach";
      p.reason = tooClose ? "Opening space to restore a safe firing distance." : "Taking a stable approach lane into weapon range.";
      s.aiMode = (imp ? "BRAWL" : p.role.toUpperCase()) + " / " + p.phase.toUpperCase();
      const assigned = doctrineCombatGoal(s, t, range);
      if (assigned) return assigned;
      const lane = p.side * (s.id % 3) * 45, bearing = doctrine ? p.bearing + doctrine.flank * p.side : p.bearing;
      return { x: t.x + Math.cos(bearing) * range - Math.sin(bearing) * lane, y: t.y + Math.sin(bearing) * range + Math.cos(bearing) * lane, stop: true };
    }
    const steeringQueries = /* @__PURE__ */ new Map();
    let steeringQueryHits = 0;
    let steeringQueryMisses = 0;
    const steeringKernel = new VFPerformanceCore.SteeringKernel(systemOf);
    const contactKernel = new VFPerformanceCore.ContactKernel(contactEmptyRegion);
    function steeringQuery(s, small, fighter) {
      const r = small ? fighter ? 220 : 265 : s.r + MAX_R + 190, c = sg.cell;
      const x0 = Math.floor((s.x - r) / c), x1 = Math.floor((s.x + r) / c), y0 = Math.floor((s.y - r) / c), y1 = Math.floor((s.y + r) / c), w = x1 - x0, h = y1 - y0;
      const key = x0 >= -8192 && x0 < 8192 && y0 >= -8192 && y0 < 8192 && w >= 0 && w < 256 && h >= 0 && h < 256 ? (((y0 + 8192) * 16384 + x0 + 8192) * 256 + w) * 256 + h : [x0, x1, y0, y1].join(":");
      let entry = steeringQueries.get(key);
      if (entry && entry.build === sg.builds && entry.insert === sg.inserts) {
        steeringQueryHits++;
        sg.lastCandidates = entry.count;
        sg.totalCandidates += entry.count;
        return entry;
      }
      steeringQueryMisses++;
      if (steeringQueries.size >= 2048) {
        steeringQueries.clear();
        entry = null;
      }
      if (!entry) {
        entry = { buckets: [], items: [], itemsReady: false };
        steeringQueries.set(key, entry);
      }
      sg.nearBuckets(s.x, s.y, r, entry.buckets);
      entry.count = sg.lastCandidates;
      entry.itemsReady = false;
      entry.build = sg.builds;
      entry.insert = sg.inserts;
      return entry;
    }
    function clearSteeringQueries() {
      steeringQueries.clear();
      steeringKernel.clear();
      contactKernel.clear();
      contactRegions = /* @__PURE__ */ new WeakMap();
      contactRegionScratch.length = 0;
      fighterCollisionList.length = 0;
      fighterCollisions.build([]);
      steeringQueryHits = steeringQueryMisses = 0;
      componentTargetQueries.clear();
      componentTargetBuild = componentTargetInsert = -1;
      componentTargetCells = null;
      componentTargetCell = 0;
    }
    function steeringVelocity(s, goal, cruise, small) {
      const fighter = s.type === "fighter", tacticalPilot = experience.pilots === "tactical", safetyPad = fighter ? s.battle ? 70 : 26 : small && s.battle ? 50 : 24, wp = obstacleGoal(s, goal.x, goal.y), dx = wp.x - s.x, dy = wp.y - s.y, dd = Math.hypot(dx, dy) || 1;
      const effectiveAccel = flightAcceleration(s) * (0.18 + 0.82 * s.systems.engine);
      let desired = cruise * (fighter && s.battle ? 1.08 : 1);
      if (goal.stop && !s.route) {
        desired = Math.min(desired, Math.sqrt(Math.max(0, 2 * effectiveAccel * (dd - 9))));
        if (tacticalPilot) desired = Math.min(desired, Math.max(0, dd - 9) * 1.1);
      }
      let vx = dx / dd * desired, vy = dy / dd * desired, sepX = 0, sepY = 0, cohX = 0, cohY = 0, avx = 0, avy = 0, n = 0;
      const sysS = systemOf(s), grp = s.group, query = steeringQuery(s, small, fighter), near = query.buckets;
      let closeObstacle = false;
      const compiledNeighbors = steeringKernel.calculate(s, near, safetyPad, small, fighter, tacticalPilot, dx, dy, dd, query.count);
      if (compiledNeighbors) {
        sepX = compiledNeighbors[0];
        sepY = compiledNeighbors[1];
        cohX = compiledNeighbors[2];
        cohY = compiledNeighbors[3];
        avx = compiledNeighbors[4];
        avy = compiledNeighbors[5];
        n = compiledNeighbors[6];
        closeObstacle = compiledNeighbors[7] !== 0;
      } else for (const bucket of near) for (const o of bucket) {
        if (o === s || !o.alive || o.transit) continue;
        const ox = s.x - o.x, oy = s.y - o.y, safe = s.r + o.r + safetyPad;
        const reach = Math.max(small ? 240 : 0, safe + 180) + 1;
        if (Math.abs(ox) > reach || Math.abs(oy) > reach) continue;
        const closeReach = s.r + o.r + 22;
        if (tacticalPilot && !closeObstacle && Math.abs(ox) <= closeReach + 1 && Math.abs(oy) <= closeReach + 1 && dist(s, o) < closeReach) closeObstacle = true;
        if (o.warp > 0) continue;
        const d2 = ox * ox + oy * oy;
        if (d2 < safe * safe) {
          const od = Math.sqrt(d2) || 0.1, f = (safe - od) / safe;
          sepX += ox / od * f;
          sepY += oy / od * f;
        }
        if (d2 < (safe + 180) ** 2) {
          const rvx = s.vx - o.vx, rvy = s.vy - o.vy, rv2 = rvx * rvx + rvy * rvy;
          if (rv2 > 1) {
            const tau = clamp(-(ox * rvx + oy * rvy) / rv2, 0, 2.3), xx = ox + rvx * tau, yy = oy + rvy * tau, dd2 = xx * xx + yy * yy;
            if (tau > 0.08 && dd2 < safe * safe) {
              const close = Math.sqrt(dd2) || 1, f = (1 - Math.min(1, close / safe)) * (fighter ? 0.6 : 0.45);
              sepX += (close > 1 ? xx / close : -dy / dd) * f;
              sepY += (close > 1 ? yy / close : dx / dd) * f;
            }
          }
        }
        if (fighter && s.battle && o.team !== s.team && o.r >= 20 && d2 < (o.r + 170) ** 2) {
          const od = Math.sqrt(d2) || 1, f = (1 - Math.min(1, (od - o.r) / 170)) * 0.55 * (s.factionKey === "imperium" ? 0.35 : 1);
          sepX += ox / od * f;
          sepY += oy / od * f;
        }
        if (small && o.group && grp && o.group === grp && systemOf(o) === sysS && d2 < 240 * 240 && n < 20) {
          cohX += o.px;
          cohY += o.py;
          avx += o.pvx;
          avy += o.pvy;
          n++;
        }
      }
      if (small && n && !s.retreating && !(tacticalPilot && (s.order || goal.stop))) {
        const weight = s.battle ? fighter ? 0.06 : 0.14 : 1;
        vx += (cohX / n - s.x) * 0.45 * weight + (avx / n - s.vx) * (fighter ? 0.58 : 0.48) * weight;
        vy += (cohY / n - s.y) * 0.45 * weight + (avy / n - s.vy) * (fighter ? 0.58 : 0.48) * weight;
      }
      vx += sepX * cruise * (fighter ? 2.15 : 1.75);
      vy += sepY * cruise * (fighter ? 2.15 : 1.75);
      for (const a of rg.near(s.x, s.y, s.r + 230, scratch2)) {
        const nx = s.x - a.x, ny = s.y - a.y, rawDistance = Math.hypot(nx, ny), rr = rawDistance || 1, safe = s.r + a.r + (fighter ? 80 : 65);
        if (tacticalPilot && rawDistance < s.r + a.r + 45) closeObstacle = true;
        if (rr < safe) {
          const f = (safe - rr) / (fighter ? 80 : 65);
          vx += nx / rr * cruise * f * (fighter ? 2.8 : 2);
          vy += ny / rr * cruise * f * (fighter ? 2.8 : 2);
        }
      }
      if (fighter && s.target && !s.retreating && !(tacticalPilot && goal.stop)) {
        const ga = Math.atan2(goal.y - s.y, goal.x - s.x);
        vx += Math.cos(ga) * cruise * 0.12;
        vy += Math.sin(ga) * cruise * 0.12;
      }
      let evasive = false;
      if (warshipCombat && fighterAgility(s) && s.order?.kind !== "hold") {
        if (fighterThreatTick !== tick) {
          fighterThreatField.build(rounds);
          fighterThreatTick = tick;
        }
        const avoid = Combat.evade(s, shipPilot(s), fighterThreatField.nearest(s, cruise), vx, vy, cruise, sim);
        vx = avoid.vx;
        vy = avoid.vy;
        evasive = avoid.active;
        if (evasive) s.aiMode = "INTERCEPTOR / EVADE INCOMING";
      }
      const speed = Math.hypot(vx, vy), maxSpeed = fighter && s.battle ? cruise * 1.08 : cruise;
      if (speed > maxSpeed) {
        vx = vx / speed * maxSpeed;
        vy = vy / speed * maxSpeed;
      }
      if (tacticalPilot) {
        const p = shipPilot(s);
        if (p.hasSteer && !closeObstacle && !evasive) {
          const response = fighterAgility(s) ? 0.64 : 0.38;
          vx = p.lastVX + (vx - p.lastVX) * response;
          vy = p.lastVY + (vy - p.lastVY) * response;
        }
        p.lastVX = vx;
        p.lastVY = vy;
        p.hasSteer = true;
      }
      if (catastropheEnabled && wrecks.length) {
        const avoid = catastrophe.avoidance(s, { x: vx, y: vy });
        vx = avoid.x;
        vy = avoid.y;
      }
      if (gameEdition !== "v1" && fighter && tacticalPilot && experience.agileFighters) return V2Core.fighterVelocity(s, shipPilot(s), vx, vy, sim, DT * 3, flightTurn(s) * (0.35 + 0.65 * s.systems.engine), evasive || closeObstacle || !!s.order || s.retreating);
      return { vx, vy };
    }
    function fighterAttackGoal(s, t, d) {
      return compactFighters && gameEdition === "v3" && s.type === "fighter" && experience.agileFighters ? compactFighterGoal(s, t, d, shipPilot(s), pilotDoctrine(s)) : humanCombatGoal(s, t, d);
    }
    function moveShip(s) {
      if (hasComponentShips && s.componentState) refreshComponentShip(s);
      if (routedEnabled && s.componentState) {
        routed.tick(s, DT, tick);
        s.systems.hangar = routed.systemPower(s, "hangar");
        if (fleetWarfareEnabled) refreshFleetOperations(s);
      }
      updateShield(s);
      updateHullEffects(s);
      if (updateTransfer(s)) return;
      if (s.warp > 0) {
        s.warp = Math.max(0, s.warp - DT);
        return;
      }
      const d = s.d, small = s.r < 20;
      s.scan -= DT;
      if (arenaActive() && !s.order && (!s.target?.alive || s.target.sciFiDecoy || s.target.team === s.team)) s.target = arenaTarget(s);
      if (s.scan <= 0) {
        if (!s.order || s.order.kind !== "attack") {
          const target = experience.pilots === "tactical" ? pilotTarget(s) : scanTarget(s);
          if (!arenaActive() || target) s.target = target;
          if (arenaActive() && !s.target?.alive) s.target = arenaTarget(s);
        }
        s.scan = (small ? 0.52 : 0.8) + s.id % 7 * 0.045;
      }
      if (s.target && (!s.target.alive || s.target.transit || !arenaActive() && dist(s, s.target) > sensorRange(s) * 1.22)) s.target = null;
      s.battle = !!s.target;
      const hull = s.structure, engine = s.systems.engine, cripple = clamp((0.14 + 0.86 * engine) * (0.65 + 0.35 * hull), 0.07, 1);
      const serviceGoal = sciFiEnabled && s.sciFiDrone ? sciFi.controllers.conclave.droneGoal(s) : null;
      let goal = serviceGoal || (experience.pilots === "tactical" && s.target && !s.order && !s.retreating && !(s.homeStart && sim < s.departAt) ? null : goalFor(s)), cruise = d.v * cripple;
      if (serviceGoal) s.aiMode = "CONCLAVE / SALVAGE REPAIR";
      if (!serviceGoal && experience.pilots === "tactical") goal = pilotTransitGoal(s, goal);
      if (!serviceGoal && !(experience.pilots === "tactical" && s.target && !s.order && !s.retreating) && beginTransfer(s, goal)) return;
      if (s.target && !serviceGoal) {
        s.lastDanger = sim;
        if (!s.order && !s.retreating) {
          const t = s.target, dd = experience.pilots === "tactical" ? 0 : dist(s, t);
          if (experience.pilots === "tactical") {
            goal = pilotCombatGoal(s, t, d);
            if (s.factionKey === "imperium" && !small) cruise *= 1.25;
          } else if (small) {
            if (s.type === "fighter") goal = fighterAttackGoal(s, t, d);
            else if (sim < s.passUntil) goal = { x: s.passX, y: s.passY };
            else if (dd < (s.factionKey === "imperium" ? Math.max(110, t.r + 30) : Math.max(155, t.r + 55))) {
              const a = s.angle + s.side * 0.7;
              s.passUntil = sim + (s.factionKey === "imperium" ? 1.9 : 3.2);
              s.passX = s.x + Math.cos(a) * 450;
              s.passY = s.y + Math.sin(a) * 450;
              goal = { x: s.passX, y: s.passY };
              s.aiMode = "BREAK / REFORM";
              warCounters.formationRegroups++;
            } else {
              const predict = clamp(dd / (d.v + 20), 0.3, 2.2), a = Math.atan2(t.y - s.y, t.x - s.x);
              goal = { x: t.x + t.vx * predict - Math.sin(a) * s.side * 75, y: t.y + t.vy * predict + Math.cos(a) * s.side * 75 };
              s.aiMode = s.type === "bomber" ? "BOMBING RUN" : "INTERCEPT / ATTACK PASS";
            }
          } else if (s.type !== "carrier" || s.factionKey === "imperium") {
            const imp = s.factionKey === "imperium" && s.r >= 20;
            if (imp) cruise *= 1.25;
            const range = imp ? t.r + 320 : d.range * (humanFaction(s.factionKey) && s.r >= 20 && LINE_SHIPS.has(s.type) ? 0.5 : 0.72), nx = (s.x - t.x) / (dd || 1), ny = (s.y - t.y) / (dd || 1);
            const lane = imp ? (s.id % 4 - 1.5) * 220 : 0;
            goal = { x: t.x + nx * range - ny * lane, y: t.y + ny * range + nx * lane, stop: !imp };
            s.aiMode = (imp ? "BRAWL / " : "STANDOFF / ") + hullName(t).toUpperCase();
          }
        }
      } else if (!serviceGoal && small && !s.order && experience.pilots === "classic") {
        const gr = s.group;
        if (gr && nearestSystem(gr.x, gr.y) === systemOf(s) && Math.hypot(s.x - gr.x, s.y - gr.y) > (s.type === "fighter" ? 130 : 180)) {
          goal = { x: gr.x * 0.6 + goal.x * 0.4, y: gr.y * 0.6 + goal.y * 0.4 };
          s.aiMode = s.type === "fighter" ? "COMBAT AIR PATROL" : "REGROUP / TRANSIT";
        }
        if (s.type === "fighter") cruise *= 0.96;
        else cruise *= 0.85;
      }
      if (s.retreating) {
        s.target = null;
        s.aiMode = "WITHDRAW / " + (sites[s.objective]?.name || "SAFE HARBOR");
      }
      if (warshipCombat && s.type === "fighter" && s.target && s.order?.kind === "attack" && !s.retreating) goal = experience.pilots === "tactical" ? pilotCombatGoal(s, s.target, d) : fighterAttackGoal(s, s.target, d);
      const cadence = fleetWarfareEnabled ? 1 : small ? 3 : 6;
      if (s.order?.kind === "hold" && Math.hypot(s.x - s.order.x, s.y - s.order.y) < 9 && Math.hypot(s.vx, s.vy) < 0.5) s.aiVel = { vx: 0, vy: 0 };
      else if (!s.aiVel || tick % cadence === s.id % cadence) s.aiVel = steeringVelocity(s, goal, cruise, small);
      if (rigidEnabled && s.componentState) integrateLivingThrusters(s, s.aiVel, pilotBroadsideAngle(s));
      else if (thrusterPhysics && s.componentState) {
        integrateThrusters(s, s.aiVel, pilotBroadsideAngle(s));
        moveSafe(s, s.vx * DT, s.vy * DT);
      } else integrateInertial(s);
      let firingDistance;
      const firingAim = s.target ? aimVector(s, s.target, shellSpeed(s)) : null;
      if (firingAim) s.turret += clamp(angdiff(firingAim.angle, s.turret), -DT * 1.2, DT * 1.2);
      s.reload -= DT;
      s.recoil = Math.max(0, s.recoil - DT * 2.7);
      if (!isHumanInterceptor(s) && (!s.arsenal || !terranOptions.enabled) && s.target && s.reload <= 0 && (firingDistance = dist(s, s.target)) < d.range) {
        const tgtDist = firingDistance;
        const facing = small ? s.type === "fighter" ? Math.abs(angdiff(firingAim.angle, s.angle)) < 0.18 + (s.target.r < 20 ? 0.08 : 0) : Math.abs(angdiff(firingAim.angle, s.angle)) < 0.3 : true;
        const inWindow = small ? s.type === "fighter" ? tgtDist > s.target.r + 22 && tgtDist < Math.min(d.range, s.target.r < 20 ? 380 : s.target.r + 230) : true : true;
        if (facing && inWindow) {
          s.reload = fire(s, s.target) ? d.cd * rand(0.88, 1.03) / Math.max(0.32, 0.4 + 0.6 * s.systems.core) : 0.18;
        }
      }
      if (!isAncient(s) && !s.biterBroodship && !s.droneTender && (hasComponentShips && s.componentCustom ? s.componentState.output.hangar > 0 : s.type === "carrier" || s.type === "flagship" || s.type === "bastion") && (!customFaction(s.factionKey) || customFaction(s.factionKey).launch) && (!arenaActive() || arenaState.version === 3) && options.production && s.systems.hangar > (s.factionKey === "xenohive" ? 0.1 : s.factionKey === "imperium" ? 0.14 : 0.16) && !(s.factionKey === "federation") && !s.retreating) {
        const hiveSwarm = s.factionKey === "xenohive";
        const impSwarm = s.factionKey === "imperium";
        const launchDelay = (s.type === "flagship" ? options.interval * 0.8 : s.type === "bastion" ? options.interval * 1.3 : options.interval) * (hiveSwarm ? 0.85 : 1);
        const packet = s.type === "flagship" ? hiveSwarm ? 14 : impSwarm ? 12 : 10 : s.type === "bastion" ? hiveSwarm ? 8 : impSwarm ? 8 : 6 : hiveSwarm ? 10 : impSwarm ? 10 : 8;
        s.launch -= DT * (0.2 + 0.8 * s.systems.hangar);
        if (s.launch <= 0) {
          if (fighterCount[s.team] < (s.team === 1 ? 1e3 : 500)) {
            const gr = newGroup(s.team, "fighter");
            gr.commandSite = s.objective;
            for (let i = 0; i < packet; i++) s.hangar.push(gr);
          }
          s.launch = launchDelay;
        }
        if ((!arenaActive() || arenaState.version === 3) && s.hangar.length && tick % 6 === s.id % 6) {
          const gr = s.hangar[0], a = s.angle + Math.PI + (s.hangar.length % 2 ? -0.65 : 0.65), x = s.x + Math.cos(a) * (s.r + 45), y = s.y + Math.sin(a) * (s.r + 45);
          if ((!customFaction(s.factionKey) || customFaction(s.factionKey).launch) && fighterCount[s.team] < (s.team === 1 ? 1e3 : 500) && (!arenaActive() || VFArenaArmadas.inside(arenaBounds(), x, y, DEF.fighter.r)) && clearAt(x, y, DEF.fighter.r)) {
            const f = spawn(s.team, "fighter", x, y, false, gr, s.componentCustom ? componentPreset(s.factionKey, "fighter") : null);
            if (f) {
              f.objective = s.objective;
              f.escortId = s.id;
              f.aiNext = sim + 4;
              f.vx = s.vx + Math.cos(a) * 25;
              f.vy = s.vy + Math.sin(a) * 25;
              f.angle = a;
              s.hangar.shift();
              flash(x, y, 8, "flash", s.team);
            }
          }
        }
      }
      machineConstruction(s);
      dockRefit(s);
    }
    let labOptions = null;
    function makeWorld() {
      triadMakeWorld();
    }
    function reset(paced = true, refined = paced, refitted = true, effects = true, newCatastrophe = true, newExotics = true, newCompact = true, newBlasters = newCompact, newHullDesigns = true) {
      const routedCommand = routeSimulationAction("reset", arguments);
      if (routedCommand) return routedCommand;
      if (arguments.length === 0) {
        queueMicrotask(() => root.dispatchEvent(new CustomEvent("vf-battle-change")));
        fleetWarfareEnabled = fleetDefault;
        fleetStances = ["balanced", "balanced"];
        rigidEnabled = livingDefault;
        routedEnabled = livingDefault;
        weaponFeelEnabled = livingDefault;
        enduranceEnabled = livingDefault && !fleetWarfareEnabled;
        cleanVisuals = livingDefault;
      }
      fleetPlanPublicationKey = null;
      publishedFleet = null;
      if (fleetWarfareEnabled) {
        committedFleetEvents.length = 0;
        fleetEventSerial = 0;
        fleetPlanner.reset();
        for (let team = 0; team < 2; team++) fleetPlanner.setStance(team, fleetStances[team]);
        for (const k of Object.keys(fleetStats)) fleetStats[k] = 0;
      }
      combatSamples.clear();
      birthMuzzles = /* @__PURE__ */ new WeakMap();
      rigidWorld?.dispose();
      rigidWorld = null;
      routed.reset();
      hullDesignsEnabled = newHullDesigns;
      fighterSafetyEnabled = newCompact;
      fighterBlastersEnabled = newBlasters;
      sciFi?.clear();
      sciFiArt?.clear();
      sciFiEnabled = Object.values(factionChoice).some((key) => SciFi.moduleForFaction(key) || customFaction(key)?.roster.some((row) => blueprintUsesSciFi(row.blueprint))) || battleScene?.teams.some((rows) => rows.some((row) => blueprintUsesSciFi(row.blueprint))) === true;
      if (sciFiEnabled) {
        newCatastrophe = true;
        ensureSciFiRuntime();
      }
      frontierEnabled = Object.values(factionChoice).some((key) => key === "frontier" || customFaction(key)?.roster.some((row) => blueprintUsesFrontier(row.blueprint))) || battleScene?.teams.some((rows) => rows.some((row) => blueprintUsesFrontier(row.blueprint))) === true;
      if (frontierEnabled) newCatastrophe = true;
      combatPresentation = effects;
      Visual.enabled = effects;
      Visual.configure({ clean: cleanVisuals, spectacle: options.spectacle, reducedFlash: catastrophePrefs.reducedFlash });
      if (typeof VFCinematicEngine !== "undefined") VFCinematicEngine.configure({ clean: cleanVisuals, enabled: options.spectacle, reducedFlash: catastrophePrefs.reducedFlash, reducedMotion: livingOptions.reduceMotion });
      if (typeof Components !== "undefined" && Components.configure) Components.configure({ deluxeHull: options.spectacle && !livingOptions.reduceMotion && !catastrophePrefs.reducedFlash });
      catastropheEnabled = newCatastrophe;
      exoticsEnabled = newExotics;
      compactFighters = newCompact;
      ensureExpansionRuntime();
      catastrophe.reset();
      exotic.clear();
      catastropheArt.clear();
      restoreCinematicSpeed();
      Visual.clear();
      studioTrial = null;
      gameEdition = "v3";
      spentHulksEnabled = true;
      capitalAdvanceEnabled = true;
      armamentRefit = refitted;
      thrusterPhysics = true;
      battlePacing = paced;
      warshipCombat = refined;
      frontlineCommitment = true;
      frontlineNavigationCache = null;
      doctrineCommitment = true;
      doctrineNavigationCache = null;
      teamworkCommitment = true;
      teamworkNavigationCache = null;
      damagePresentation = true;
      fighterThreatTick = -1;
      fighterThreatField.clear();
      componentDrives = /* @__PURE__ */ new WeakMap();
      componentFleet = true;
      livingOptions.art = "components";
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => reset(...args));
        return;
      }
      saveFighterCount = true;
      restoredFighterCount = null;
      fighterCount[0] = fighterCount[1] = 0;
      componentActors.clear();
      hasComponentShips = false;
      componentModels.clear();
      componentBlueprints.clear();
      componentDefinitions.clear();
      MAX_R = isAncientSide(0) || isAncientSide(1) ? 420 : 248;
      simulation.epoch++;
      pilotFormationCache = null;
      clearSteeringQueries();
      squadronIndex = null;
      machineCircuit = null;
      v2WingIndex = v2MachineIndex = null;
      battleChronicle = emptyChronicle();
      resetAutoTrial();
      accum = 0;
      resetSpeedMeter();
      resetCombat();
      if (labMode && labOptions) {
        Object.assign(options, labOptions);
        labOptions = null;
        options.production = options.reinforce = true;
        for (const k of ["production", "reinforce", "director"]) $(k).checked = options[k];
        $("timescale").value = options.speed;
        $("speedValue").textContent = options.speed + "\xD7";
      }
      root.classList.remove("lab-active");
      labMode = false;
      wrecks = [];
      chips = [];
      fractureSerial = 0;
      cutLast = null;
      destruction.removed = destruction.detached = destruction.impacts = destruction.repairVoxels = 0;
      $("cut").setAttribute("aria-pressed", "false");
      ships = [];
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      rounds = [];
      groups = [];
      particles = [];
      pending = [];
      shipsById.clear();
      sg.build([]);
      tactical.build([]);
      debrisGrid.build([]);
      selected.clear();
      events = [];
      id = 1;
      serialGroup = 1;
      sim = 0;
      tick = 0;
      capture = 0;
      owner = -1;
      zone = [0, 0];
      fortFired = 0;
      kills = [0, 0];
      collateralCounts = [0, 0];
      launched = [0, 0];
      warpCount = [0, 0];
      nextWave = [18, 26];
      followId = null;
      mode = "observe";
      seed = battleSeed === null ? 79321 : battleSeed;
      camera = { x: W / 2, y: H / 2, z: 0.96, tx: W / 2, ty: H / 2, tz: 0.96 };
      if (arenaActive()) {
        initSolar();
        sites = [];
        bodies = [];
        rocks = [];
        statics = [];
        rg.build([]);
        rockSprites.clear();
        stars = [];
        for (let i = 0; i < 1200; i++) stars.push({ x: rand(0, W), y: rand(0, H), r: rand(0.4, 1.5), a: rand(0.12, 0.75) });
        startArena();
        return;
      }
      makeWorld();
      beginHomeAssembly();
      const front = sites[6];
      if (battleScene) {
        completeHomeAssembly();
        startStudioScene(battleScene);
        sg.build(ships);
        tactical.build(ships);
        siteThreats();
        updateSupply();
        buildSiteButtons();
        livingSectorReady();
        applyFactionSettings();
        updateHUD();
        syncZoom();
        return;
      }
      for (let t = 0; t < 2; t++) {
        const dir = t ? -1 : 1, profile = faction(t);
        if (customFaction(factionChoice[t])) {
          customFleet(t, sites[t ? 16 : 0]);
          continue;
        }
        if (isAncientSide(t)) {
          ancientOpeningFleet(t);
          continue;
        }
        const frontComp = profile.behavior === "machine" ? ["bastion", "carrier", "battleship", "cruiser", "destroyer", "frigate"] : profile.front || ["carrier", "battleship", "battleship", "cruiser", "destroyer", "frigate"];
        const frontOffsets = [[-2700, -700], [-1680, -460], [-1800, 520], [-1280, 860], [-860, -880], [-750, 330], [-420, 640], [-460, -640]];
        for (let i = 0; i < frontComp.length; i++) {
          const type = frontComp[i], off = frontOffsets[i % frontOffsets.length], s = spawn(t, type, front.x + off[0] * dir, front.y + off[1], false);
          if (s) {
            s.objective = 6;
            s.aiNext = sim + 5;
          }
        }
        const frontWing = profile.frontWing || (profile.fighterWave >= 16 ? 14 : 12);
        const frontGroups = profile.frontGroups || (profile.behavior === "hive" ? 9 : 5);
        if (profile.noFighters) {
          for (const [type, dx, dy] of [["cruiser", -900, -560], ["cruiser", -900, 560], ["cruiser", -500, 0], ["destroyer", -200, -700], ["destroyer", -200, 700]]) {
            const st = spawn(t, type, front.x + dx * dir, front.y + dy, false);
            if (st) {
              st.objective = 6;
              st.aiNext = 5;
            }
          }
        } else {
          for (let j = 0; j < frontGroups; j++) {
            const g = squad(t, "fighter", front.x - dir * 430, front.y + (j - (frontGroups - 1) / 2) * 170, frontWing, false);
            g.commandSite = 6;
            g.commandAt = 0;
            for (const s of g.members) {
              s.objective = 6;
              s.aiNext = 5;
            }
          }
        }
        if (profile.noFighters) {
          const bs = spawn(t, "cruiser", front.x - dir * 1100, front.y + 800, false);
          if (bs) {
            bs.objective = 6;
            bs.aiNext = 5;
          }
        } else {
          const bg = squad(t, "bomber", front.x - dir * 1100, front.y + 800, profile.bomberWave || 6, false);
          bg.commandSite = 6;
          for (const s of bg.members) s.objective = 6;
        }
        const vesta = sites[5];
        const v = spawn(t, profile.relief?.includes("cruiser") ? "cruiser" : "destroyer", vesta.x - dir * 1200, vesta.y + 300, false);
        if (v) {
          v.objective = 5;
          v.aiNext = 4;
        }
        if (profile.noFighters) {
          const es = spawn(t, "destroyer", vesta.x - dir * 440, vesta.y - 250, false);
          if (es) {
            es.objective = 5;
            es.aiNext = 4;
          }
        } else {
          const escort = squad(t, "fighter", vesta.x - dir * 440, vesta.y - 250, Math.max(8, Math.min(14, profile.siteWing || 6)), false);
          escort.commandSite = 5;
          for (const s of escort.members) {
            s.objective = 5;
            s.aiNext = 4;
          }
        }
        const home = sites[t ? 16 : 0];
        const flag = spawn(t, profile.commandHull || "flagship", home.x + dir * 1220, home.y - 720, false);
        if (flag) {
          flag.objective = t ? 10 : 2;
          flag.jumpCooldown = sim + 7;
          flag.aiNext = sim + 2;
          log(hullName(flag) + " enters the campaign", t);
        }
        const homeComp = profile.behavior === "machine" ? ["bastion", "carrier", "cruiser", "destroyer"] : profile.home || ["carrier", "battleship", "destroyer"];
        for (let i = 0; i < homeComp.length; i++) {
          const s = spawn(t, homeComp[i], home.x + dir * (600 + i * 380), home.y + (i - 1.5) * 450, false);
          if (s) {
            s.objective = t ? 8 : 3;
            s.jumpCooldown = sim + 5 + i;
          }
        }
      }
      for (const n of sites) {
        if (n.owner < 0 || n.id === 6 || n.home >= 0 || isAncientSide(n.owner) || customFaction(factionChoice[n.owner])) continue;
        const s = spawn(n.owner, n.type === "shipyard" ? "frigate" : "destroyer", n.x + (n.owner ? -1 : 1) * 480, n.y + 350, false);
        if (s) {
          s.objective = n.id;
          s.aiNext = sim + 9;
        }
      }
      for (const team of [0, 1]) if (biterOptions.enabled && factionChoice[team] === "xenohive") {
        const home = sites[team ? 16 : 0];
        spawnBiterBroodship(team, home.x + (team ? -1 : 1) * 2e3, home.y + 1400, false);
      }
      for (const team of [0, 1]) if (fighterBalance.drones && factionHullAllowed(team, "dronetender")) {
        const haven = sites[team ? 16 : 0];
        spawnDroneTender(team, haven.x + (team ? -1 : 1) * 2e3, haven.y - 1400, false);
      }
      completeHomeAssembly();
      sg.build(ships);
      tactical.build(ships);
      siteThreats();
      updateSupply();
      buildSiteButtons();
      livingSectorReady();
      log("SOLAR SIEGE \xB7 " + FACTIONS[0].toLowerCase() + " holds the inner-system defense line", 0);
      log("HOME ASSEMBLY \xB7 " + FACTIONS[1].toLowerCase() + " launching from Nidus Expanse / Hive Spire", 1);
      applyFactionSettings();
      updateHUD();
      syncZoom();
    }
    function staticSweptCandidates(x, y, ex, ey, r, out = []) {
      return rg.near((x + ex) / 2, (y + ey) / 2, Math.hypot(ex - x, ey - y) / 2 + r + 2, out);
    }
    function staticHit(x, y, ex, ey, r) {
      let time = Infinity, hit = null;
      const list = staticSweptCandidates(x, y, ex, ey, r, hitScratch);
      for (const q of list) {
        const t = segCircle(x, y, ex, ey, q.x, q.y, q.r + r + 0.6);
        if (t < time) {
          time = t;
          hit = q;
        }
      }
      return hit ? { t: time, o: hit } : null;
    }
    function clearAt(x, y, r, all = true) {
      if (x < r + 15 || x > W - r - 15 || y < r + 15 || y > H - r - 15) return false;
      for (const a of rg.near(x, y, r + 10, clearScratch)) if ((x - a.x) ** 2 + (y - a.y) ** 2 < (r + a.r + 8) ** 2) return false;
      if (all) {
        for (const s of sg.near(x, y, r + MAX_R + 20, clearScratch)) if (s.alive && !s.transit && (x - s.x) ** 2 + (y - s.y) ** 2 < (r + s.r + 10) ** 2) return false;
      }
      return true;
    }
    function moveSafe(s, dx, dy, velocity = true) {
      if (Math.abs(dx) + Math.abs(dy) <= 1e-5) {
        s.x = clamp(s.x, s.r + 1, W - s.r - 1);
        s.y = clamp(s.y, s.r + 1, H - s.r - 1);
        return;
      }
      const emptyRegion = contactRegions.get(s), ex = s.x + dx, ey = s.y + dy;
      if (emptyRegion?.empty && emptyRegion.revision === rg.revision && emptyRegion.r === s.r && s.x >= emptyRegion.x0 && s.x <= emptyRegion.x1 && s.y >= emptyRegion.y0 && s.y <= emptyRegion.y1 && ex >= emptyRegion.x0 && ex <= emptyRegion.x1 && ey >= emptyRegion.y0 && ey <= emptyRegion.y1) {
        if (Math.abs(dx) + Math.abs(dy) > 1e-5) {
          s.x += dx;
          s.y += dy;
        }
        s.x = clamp(s.x, s.r + 1, W - s.r - 1);
        s.y = clamp(s.y, s.r + 1, H - s.r - 1);
        return;
      }
      for (let k = 0; k < 4 && Math.abs(dx) + Math.abs(dy) > 1e-5; k++) {
        const h = staticHit(s.x, s.y, s.x + dx, s.y + dy, s.r);
        if (!h) {
          s.x += dx;
          s.y += dy;
          break;
        }
        const t = Math.max(0, h.t - 5e-5);
        s.x += dx * t;
        s.y += dy * t;
        let nx = s.x - h.o.x, ny = s.y - h.o.y, len = Math.hypot(nx, ny);
        if (len < 1e-7) {
          nx = Math.cos((s.id || 1) * 2.11);
          ny = Math.sin((s.id || 1) * 2.11);
          len = 1;
        }
        nx /= len;
        ny /= len;
        const min = h.o.r + s.r + 0.9;
        if (len < min) {
          s.x = h.o.x + nx * min;
          s.y = h.o.y + ny * min;
        }
        dx *= 1 - t;
        dy *= 1 - t;
        const dot = dx * nx + dy * ny;
        if (dot < 0) {
          dx -= dot * nx;
          dy -= dot * ny;
        }
        if (velocity) {
          const vn = s.vx * nx + s.vy * ny;
          if (vn < 0) {
            s.vx -= vn * nx;
            s.vy -= vn * ny;
          }
        }
      }
      s.x = clamp(s.x, s.r + 1, W - s.r - 1);
      s.y = clamp(s.y, s.r + 1, H - s.r - 1);
    }
    const performanceOverlay = { enabled: false, lastUpdate: 0, previousFrame: null, recorder: Object.assign(Object.create(perfRecorder), { enabled: false, cap: 240, stats: /* @__PURE__ */ new Map() }) };
    function recordTiming(name, ms) {
      perfRecorder.record(name, ms);
      performanceOverlay.recorder.record(name, ms);
    }
    let contactRegions = /* @__PURE__ */ new WeakMap();
    const contactRegionScratch = [];
    function contactEmptyRegion(s) {
      let region = contactRegions.get(s);
      const revision = rg.revision, r = s.r;
      if (!region || region.revision !== revision || region.r !== r || s.x < region.x0 || s.x > region.x1 || s.y < region.y0 || s.y > region.y1) {
        const valid = Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(r) && r >= 0, list = valid ? rg.near(s.x, s.y, r + 1026, contactRegionScratch).slice() : [], empty = valid && list.length === 0;
        region = { revision, r, x0: s.x - 1024, x1: s.x + 1024, y0: s.y - 1024, y1: s.y + 1024, empty, statics: list };
        contactRegions.set(s, region);
      }
      return region;
    }
    const contactBuckets = [];
    function resolveShipContact(a, b) {
      if (b === a || !b.alive || b.transit) return false;
      if (a.r < 20 ? b.r >= 20 || b.id <= a.id : b.r >= 20 && b.id <= a.id) return false;
      let dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r + 1.2, len2 = dx * dx + dy * dy;
      if (len2 >= min * min) return false;
      let len = Math.sqrt(len2);
      if (len < 1e-7) {
        dx = Math.cos(a.id * 1.9);
        dy = Math.sin(a.id * 1.9);
        len = 1;
      }
      const nx = dx / len, ny = dy / len, wa = 1 / (a.d.mass * (0.25 + 0.75 * a.structure)), wb = 1 / (b.d.mass * (0.25 + 0.75 * b.structure)), sum = wa + wb, push = (min - len) * 0.985;
      moveSafe(a, -nx * push * wa / sum, -ny * push * wa / sum, false);
      moveSafe(b, nx * push * wb / sum, ny * push * wb / sum, false);
      const vel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vel < 0) {
        const j = -vel / sum;
        a.vx -= j * wa * nx;
        a.vy -= j * wa * ny;
        b.vx += j * wb * nx;
        b.vy += j * wb * ny;
      }
      contactKernel.observe(a);
      contactKernel.observe(b);
      return true;
    }
    function separateShips() {
      if (rigidEnabled) {
        ensureRigid().prune(ships.concat(wrecks));
        ensureRigid().step();
        sg.build(ships);
        return;
      }
      contactKernel.begin(sg);
      let snapshot = false;
      try {
        if (!contactKernel.active || !contactKernel.prepareAll(ships, W, H, MAX_R, statics, rg.revision)) {
          contactKernel.counters.jsCalls++;
          contactKernel.active = false;
          return separateShipsJS();
        }
        snapshot = true;
        let resume = false, host2 = 0;
        while (true) {
          const result = contactKernel.solve(W, H, MAX_R, resume);
          if (!result || !result[11] && ++host2 > 8) {
            contactKernel.restore();
            contactKernel.active = false;
            contactKernel.counters.stageFallbacks++;
            if (result) contactKernel.reason = "Contact movement left its prepared region; replayed all JS passes";
            return separateShipsJS();
          }
          if (result[11]) {
            fighterCollisionList.length = 0;
            for (const s of ships) if (s.alive && !s.transit && s.r < 20) fighterCollisionList.push(s);
            contactKernel.publishGrids(sg, fighterCollisions, ships);
            contactKernel.counters.stages++;
            contactKernel.counters.contacts += result[13];
            contactKernel.counters.candidates += result[14];
            contactKernel.counters.gridBuilds += result[12];
            return;
          }
          const a = contactKernel.objects[result[9]], b = contactKernel.objects[result[10]];
          if (resolveShipContact(a, b)) {
            result[0]++;
            contactKernel.counters.hostPairs++;
          }
          resume = true;
        }
      } catch (error) {
        if (snapshot) contactKernel.restore();
        contactKernel.active = false;
        contactKernel.ready = false;
        contactKernel.counters.invalidations++;
        contactKernel.counters.stageFallbacks++;
        contactKernel.reason = String(error.message || error);
        return separateShipsJS();
      } finally {
        contactKernel.end();
      }
    }
    function separateShipsJS() {
      fighterCollisionList.length = 0;
      for (const s of ships) if (s.alive && !s.transit && s.r < 20) fighterCollisionList.push(s);
      let contacts = 0;
      for (let pass = 0; pass < 3; pass++) {
        contacts = 0;
        sg.build(ships);
        fighterCollisions.build(fighterCollisionList);
        for (const a of ships) {
          if (!a.alive || a.transit) continue;
          for (const bucket of (a.r < 20 ? fighterCollisions : sg).nearBuckets(a.x, a.y, a.r + (a.r < 20 ? 20 : MAX_R) + 4, contactBuckets)) for (const b of bucket) {
            if (b === a || !b.alive || b.transit) continue;
            if (a.r < 20 ? b.r >= 20 || b.id <= a.id : b.r >= 20 && b.id <= a.id) continue;
            let dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r + 1.2, len2 = dx * dx + dy * dy;
            if (len2 >= min * min) continue;
            contacts++;
            let len = Math.sqrt(len2);
            if (len < 1e-7) {
              dx = Math.cos(a.id * 1.9);
              dy = Math.sin(a.id * 1.9);
              len = 1;
            }
            const nx = dx / len, ny = dy / len, wa = 1 / (a.d.mass * (0.25 + 0.75 * a.structure)), wb = 1 / (b.d.mass * (0.25 + 0.75 * b.structure)), sum = wa + wb, push = (min - len) * 0.985;
            moveSafe(a, -nx * push * wa / sum, -ny * push * wa / sum, false);
            moveSafe(b, nx * push * wb / sum, ny * push * wb / sum, false);
            const vel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (vel < 0) {
              const j = -vel / sum;
              a.vx -= j * wa * nx;
              a.vy -= j * wa * ny;
              b.vx += j * wb * nx;
              b.vy += j * wb * ny;
            }
          }
        }
        if (!contacts) break;
      }
      if (contacts) sg.build(ships);
    }
    function step() {
      if (arenaActive() && arenaState.completedAt !== null) return;
      fleetTickOpen = fleetWarfareEnabled;
      try {
        const t0 = performance.now();
        sim += DT;
        tick++;
        updateStudioTrial();
        if (warshipCombat && experience.pilots === "tactical" && experience.agileFighters && unitRoster.fighters[0] + unitRoster.fighters[1] > 0) {
          fighterThreatField.build(rounds);
          fighterThreatTick = tick;
        }
        for (const s of ships) {
          if (!s.alive) continue;
          s.px = s.x;
          s.py = s.y;
          s.pvx = s.vx;
          s.pvy = s.vy;
        }
        sg.build(ships);
        if (tick % 12 === 0 || tick === 1) tactical.build(ships);
        if (tick % 6 === 0) updateGroups();
        if (tick % 10 === 1) countFighters();
        if (fleetWarfareEnabled) fleetPlanner.update(ships, tick, sim, sensorRange, Components.weapons, fleetMountAvailable);
        const timing = perfRecorder.enabled || performanceOverlay.enabled;
        let stageStart = timing ? performance.now() : 0;
        updateCombatRange();
        solarStep();
        fedShieldSurgeClock();
        if (rigidEnabled) {
          const bodies2 = ships.concat(wrecks);
          for (const b of bodies2) if (b.alive && !b.bodyMass) updateMassProperties(b);
          ensureRigid().begin(bodies2, livingStatics());
        }
        steeringKernel.begin(sg);
        try {
          for (let i = 0, n = ships.length; i < n; i++) if (ships[i].alive) {
            moveShip(ships[i]);
            steeringKernel.observe(ships[i]);
          }
        } finally {
          steeringKernel.end();
        }
        if (timing) {
          recordTiming("movement", performance.now() - stageStart);
          stageStart = performance.now();
        }
        separateShips();
        enforceSystemBoundaries();
        if (timing) {
          recordTiming("shipContacts", performance.now() - stageStart);
          stageStart = performance.now();
        }
        if (fleetWarfareEnabled) {
          for (const b of damageBatch.keys()) if (b.alive && b.componentState) refreshComponentShip(b, true);
          refreshIncomingOrdnance();
        }
        if (hasComponentShips) updateComponentWeapons();
        updateHumanArsenals();
        updateFlagshipNukes();
        updateEscalationArsenals();
        updateAncients();
        if (timing) recordTiming("arsenals", performance.now() - stageStart);
        const perfURT0 = performance.now();
        updateRounds();
        recordTiming("updateRounds", performance.now() - perfURT0);
        const perfUWT0 = performance.now();
        updateWrecks();
        recordTiming("updateWrecks", performance.now() - perfUWT0);
        if (!fleetWarfareEnabled) flushDamage();
        finishExpansionTick();
        if (fleetWarfareEnabled) {
          fleetDamageCommit = true;
          try {
            flushDamage();
          } finally {
            fleetDamageCommit = false;
          }
        }
        if (fleetWarfareEnabled) for (const s of ships) {
          refreshFleetOperations(s);
          updateFleetCondition(s);
        }
        arenaFinish();
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life -= DT;
          p.x += (p.vx || 0) * DT;
          p.y += (p.vy || 0) * DT;
          if (p.life <= 0) {
            particles[i] = particles[particles.length - 1];
            particles.pop();
          }
        }
        if (tick % 60 === 0) {
          if (componentFleet || componentActors.size) refreshHullReach();
          ships = ships.filter((s) => s.alive || s.nukeInbound || catastropheEnabled && catastrophe.activeHazard(s));
          const retainedShipSet = catastropheEnabled || exoticsEnabled ? new Set(ships) : null;
          for (const [key, s] of shipsById) if (!s.alive && (!retainedShipSet || !retainedShipSet.has(s))) shipsById.delete(key);
          groups = groups.filter((gr) => gr.members.some((s) => s.alive));
          for (const gr of groups) gr.members = gr.members.filter((s) => s.alive);
          for (let i = Math.min(pending.length, 12) - 1; i >= 0; i--) {
            const p = pending[i];
            if (p.type === "fighter" && fighterCount[p.team] >= (p.team === 1 ? 1e3 : 500)) {
              pending.splice(i, 1);
              continue;
            }
            if (spawn(p.team, p.type, p.x, p.y, true, p.gr || null, p.customBlueprint || null)) pending.splice(i, 1);
          }
          sg.build(ships);
        }
        if (rigidEnabled) ensureRigid().prune(ships.concat(wrecks));
        if (fleetWarfareEnabled) fleetPlanner.prune(ships);
        updateRenderView();
        recordTiming("step", performance.now() - t0);
      } finally {
        fleetTickOpen = false;
      }
    }
    function buildSiteButtons(...args) {
      return host.view?.("buildSiteButtons", args);
    }
    const SATContact = (() => {
      const vec = () => ({ x: 0, y: 0 }), edge = vec(), point = vec(), point2 = vec();
      function region(ex, ey, px, py) {
        const dot = px * ex + py * ey;
        return dot < 0 ? -1 : dot > ex * ex + ey * ey ? 1 : 0;
      }
      function polygonCircle(points, cx, cy, r, response) {
        response.depth = Infinity;
        response.nx = response.ny = 0;
        const len = points.length;
        if (len < 3) return false;
        for (let i = 0; i < len; i++) {
          const next = (i + 1) % len, prev = (i + len - 1) % len, a = points[i], b = points[next];
          edge.x = b.x - a.x;
          edge.y = b.y - a.y;
          point.x = cx - a.x;
          point.y = cy - a.y;
          let reg = region(edge.x, edge.y, point.x, point.y), depth = 0, nx = 0, ny = 0, valid = false;
          if (reg === -1) {
            const pp = points[prev];
            edge.x = a.x - pp.x;
            edge.y = a.y - pp.y;
            point2.x = cx - pp.x;
            point2.y = cy - pp.y;
            if (region(edge.x, edge.y, point2.x, point2.y) === 1) {
              const dist2 = Math.hypot(point.x, point.y);
              if (dist2 > r) return false;
              nx = dist2 ? point.x / dist2 : 1;
              ny = dist2 ? point.y / dist2 : 0;
              depth = r - dist2;
              valid = true;
            }
          } else if (reg === 1) {
            const nn = points[(i + 2) % len];
            edge.x = nn.x - b.x;
            edge.y = nn.y - b.y;
            point.x = cx - b.x;
            point.y = cy - b.y;
            if (region(edge.x, edge.y, point.x, point.y) === -1) {
              const dist2 = Math.hypot(point.x, point.y);
              if (dist2 > r) return false;
              nx = dist2 ? point.x / dist2 : 1;
              ny = dist2 ? point.y / dist2 : 0;
              depth = r - dist2;
              valid = true;
            }
          } else {
            const length = Math.hypot(edge.x, edge.y);
            if (length < 1e-10) continue;
            nx = edge.y / length;
            ny = -edge.x / length;
            const dist2 = point.x * nx + point.y * ny;
            if (dist2 > 0 && dist2 > r) return false;
            depth = r - dist2;
            valid = true;
          }
          if (valid && Math.abs(depth) < Math.abs(response.depth)) {
            response.depth = depth;
            response.nx = nx;
            response.ny = ny;
          }
        }
        return Number.isFinite(response.depth);
      }
      return { polygonCircle, source: "SAT.js 0.9.0 \xB7 MIT \xB7 adapted polygon/circle test" };
    })();
    const SHIELD_CLASS = { spear: [900, 60, 6], destroyer: [650, 46, 6], cruiser: [1500, 85, 7], battleship: [3300, 135, 8], carrier: [2400, 110, 7], flagship: [7600, 210, 9], bastion: [6200, 185, 9] };
    const MAT_DENSITY = [0, 1.4, 0.85, 0.6, 1.1, 1.5, 0.6, 0.55, 1.6, 0.8];
    const ARMOR_RESIST = [0, 1.25, 0.72, 0.42, 0.7, 0.45, 0.35, 0.35, 1.3, 0.85];
    const damageBatch = /* @__PURE__ */ new Map();
    let hitEffects = [];
    let combatRange = false;
    let rangeTarget = null;
    let rangeShooter = null;
    let rangeTimer = 0;
    const combatStats = { shieldHits: 0, shieldBreaks: 0, penetrations: 0, ricochets: 0, explosions: 0, spall: 0, satTests: 0, satContacts: 0, impulses: 0, fracturePasses: 0 };
    const WEAPONS = {
      veyra: Veyra.ammo,
      aegis: { label: "Kinetic / proximity flak", kind: "autocannon", color: "#f1d9a1", speed: 1, damage: 1, shield: 1, penetration: 0.8, pellets: 1, splash: 0, ricochet: true, shards: 0 },
      martian: { label: "Hypervelocity penetrator", kind: "rail", color: "#ffc093", speed: 1.75, damage: 1.05, shield: 0.78, penetration: 4, pellets: 1, splash: 0, ricochet: true, shards: 3 },
      helios: { label: "Thermite siege shell", kind: "thermal", color: "#ffdb69", speed: 0.92, damage: 1.1, shield: 0.85, penetration: 0.35, pellets: 1, splash: 36, burn: 5, ricochet: false, shards: 0 },
      nomad: { label: "Canister / scatter battery", kind: "canister", color: "#8de5db", speed: 1.12, damage: 1.1, shield: 1, penetration: 0.45, pellets: 3, splash: 0, ricochet: true, shards: 0 },
      xenohive: { label: "Corrosive spine / spore shell", kind: "corrosive", color: "#bdea82", speed: 0.94, damage: 0.86, shield: 0.6, penetration: 0.5, pellets: 1, splash: 27, corrode: 6, ricochet: false, shards: 0 },
      machine: { label: "Gauss spike / interceptor", kind: "gauss", color: "#94dcff", speed: 1.65, damage: 1.12, shield: 1.15, penetration: 3.2, pellets: 1, splash: 0, ricochet: true, shards: 2 },
      reavers: { label: "Unguided HE / fragmentation", kind: "rocket", color: "#ffae8c", speed: 0.78, damage: 1.12, shield: 0.95, penetration: 0.25, pellets: 1, splash: 85, ricochet: false, shards: 6 },
      choir: { label: "Shield-disruptor slug", kind: "disruptor", color: "#d5b4ff", speed: 1.22, damage: 0.66, shield: 2.2, penetration: 0.3, pellets: 1, splash: 0, jam: 4, ricochet: false, shards: 0 },
      crystal: { label: "Fracturing crystal lance", kind: "crystal", color: "#8ff4ef", speed: 1.25, damage: 1, shield: 1.1, penetration: 1.7, pellets: 1, splash: 0, ricochet: true, shards: 6 },
      pirates: { label: "Broadside grapeshot", kind: "canister", color: "#ffb45e", speed: 1.05, damage: 0.5, shield: 1, penetration: 0.5, pellets: 2, splash: 12, ricochet: true, shards: 0 },
      federation: { label: "Phaser strip / photon torpedo", kind: "phaser", color: "#7fd4ff", speed: 1.3, damage: 1, shield: 1.25, penetration: 0.8, pellets: 1, splash: 30, ricochet: false, shards: 0 },
      aurora: { label: "Lumen ion-coil battery", kind: "rail", color: "#d3baff", speed: 1.18, damage: 0.93, shield: 1.35, penetration: 1.2, pellets: 1, splash: 0, ricochet: false, shards: 0 },
      imperium: { label: "Macro cannon / prow lance", kind: "cannon", color: "#e5453a", speed: 0.82, damage: 1, shield: 0.9, penetration: 0.6, pellets: 1, splash: 30, ricochet: false, shards: 2 }
    };
    const IMPERIUM_WEAPONS = {
      fighter: { label: "Avenger bolt cannon", kind: "cannon", color: "#e8c97a", speed: 1.05, damage: 0.92, shield: 0.85, penetration: 0.5, pellets: 1, splash: 0, ricochet: true, shards: 0 },
      bomber: { label: "Hellstorm bomb launcher", kind: "thermal", color: "#ff8a3c", speed: 0.7, damage: 1.08, shield: 0.8, penetration: 0.4, pellets: 1, splash: 52, ricochet: false, shards: 2 },
      frigate: { label: "Light macrocannon battery", kind: "cannon", color: "#f0a04b", speed: 0.88, damage: 1.02, shield: 0.9, penetration: 0.6, pellets: 1, splash: 24, ricochet: false, shards: 1 },
      destroyer: { label: "Macrocannon battery", kind: "cannon", color: "#e5453a", speed: 0.84, damage: 1.04, shield: 0.9, penetration: 0.7, pellets: 1, splash: 30, ricochet: false, shards: 2 },
      cruiser: { label: "Battle macrocannon battery", kind: "cannon", color: "#e5453a", speed: 0.82, damage: 1.06, shield: 0.9, penetration: 0.8, pellets: 1, splash: 34, ricochet: false, shards: 2 },
      battleship: { label: "Nova cannon", kind: "cannon", color: "#ffd25e", speed: 0.62, damage: 1.14, shield: 0.85, penetration: 1.1, pellets: 1, splash: 70, ricochet: false, shards: 4 },
      carrier: { label: "Storm bolter battery", kind: "cannon", color: "#d8c9a8", speed: 1.2, damage: 0.8, shield: 0.8, penetration: 0.4, pellets: 2, splash: 0, ricochet: true, shards: 0 },
      flagship: { label: "Throne nova cannon", kind: "cannon", color: "#f2e3c2", speed: 0.6, damage: 1.15, shield: 0.85, penetration: 1.2, pellets: 1, splash: 80, ricochet: false, shards: 5 },
      bastion: { label: "Graviton bombard battery", kind: "cannon", color: "#c0392b", speed: 0.7, damage: 1.1, shield: 0.9, penetration: 0.9, pellets: 1, splash: 60, ricochet: false, shards: 3 },
      spear: { label: "Judgement cyclonic rail", kind: "rail", color: "#e8c97a", speed: 1.5, damage: 1.05, shield: 0.85, penetration: 2.2, pellets: 1, splash: 0, ricochet: true, shards: 2 }
    };
    const MILITIA_WEAPONS = {
      fighter: { label: "Scrapshot rivet repeater", kind: "autocannon", color: "#f3c77d", speed: 1.12, damage: 0.85, shield: 0.75, penetration: 0.35, pellets: 1, splash: 0, ricochet: true, shards: 0 },
      bomber: { label: "Quarry demolition charge", kind: "cannon", color: "#ef9868", speed: 0.85, damage: 1, shield: 0.8, penetration: 0.2, pellets: 1, splash: 56, ricochet: false, shards: 3 },
      frigate: { label: "Salvaged cable-coil gun", kind: "rail", color: "#a5d7be", speed: 1.4, damage: 0.8, shield: 0.85, penetration: 1.8, pellets: 1, splash: 0, ricochet: true, shards: 0 },
      destroyer: { label: "Jury-rigged scatter battery", kind: "canister", color: "#e5b87b", speed: 1.05, damage: 0.75, shield: 0.8, penetration: 0.4, pellets: 3, splash: 0, ricochet: true, shards: 0 },
      cruiser: { label: "Freight-rail mass driver", kind: "rail", color: "#a5e2cc", speed: 1.3, damage: 0.8, shield: 1, penetration: 2.1, pellets: 1, splash: 0, ricochet: true, shards: 1 }
    };
    function armamentFor(s, part) {
      const key = s.factionKey || factionChoice[s.team], base2 = key === "machine" ? MACHINE_WEAPONS[s.type] || WEAPONS.machine : key === "militia" ? MILITIA_WEAPONS[s.type] || MILITIA_WEAPONS.fighter : key === "imperium" ? IMPERIUM_WEAPONS[s.type] || WEAPONS.imperium : WEAPONS[key] || WEAPONS.aegis;
      if (!s.componentCustom && s.model?.componentVersion && s.model.blueprint.faction === key) return Components.nativeWeapon(s.model.blueprint, base2, part);
      if (key === "machine") return MACHINE_WEAPONS[s.type] || WEAPONS.machine;
      if (key === "militia") return MILITIA_WEAPONS[s.type] || MILITIA_WEAPONS.fighter;
      if (key === "imperium") return IMPERIUM_WEAPONS[s.type] || WEAPONS.imperium;
      return WEAPONS[key] || WEAPONS.aegis;
    }
    function resetCombat() {
      sciFi?.clear();
      sciFiArt?.clear();
      catastrophe?.reset();
      exotic?.clear();
      catastropheArt?.clear();
      resetAncients();
      resetBiters();
      resetLedger();
      resetOriginRules();
      resetTerranCombat();
      resetEscalation();
      droneTrial = false;
      damageBatch.clear();
      hitEffects = [];
      combatRange = false;
      rangeTarget = rangeShooter = null;
      rangeTimer = 0;
      for (const k of Object.keys(combatStats)) combatStats[k] = 0;
      if (trialFlagRestore) {
        biterOptions.enabled = trialFlagRestore.biter;
        fighterBalance.drones = trialFlagRestore.drones;
        if ($("biterEnabled")) $("biterEnabled").checked = trialFlagRestore.biter;
        if ($("ramDronesEnabled")) $("ramDronesEnabled").checked = trialFlagRestore.drones;
        trialFlagRestore = null;
      }
    }
    let trialFlagRestore = null;
    function rememberTrialFlags() {
      if (!trialFlagRestore) trialFlagRestore = { biter: biterOptions.enabled, drones: fighterBalance.drones };
    }
    function combatEffect(kind, x, y, size, color = "#cdebf7", a = 0) {
      if (!combatPresentation) Visual.impact(kind, x, y, size, color, a, sim);
      hitEffects.push({ kind, x, y, size, color, a, ...cleanVisuals ? { at: contactPresentationTime() } : {}, life: kind === "shield" ? 0.75 : kind === "shock" ? 0.85 : 0.4, max: kind === "shield" ? 0.75 : kind === "shock" ? 0.85 : 0.4 });
      if (hitEffects.length > 240) hitEffects.shift();
    }
    function initCombatShip(s) {
      s.factionKey = factionChoice[s.team];
      s.impactSpin = 0;
      s.dotHits = [];
      s.shieldFocus = "balanced";
      s.shieldBanks = null;
      s.shieldCap = 0;
      s.shield = 0;
      const alienShield = SciFi.moduleForFaction(s.factionKey)?.shieldProfile?.(s.type), config = alienShield ? [alienShield.capacity, alienShield.regen, alienShield.delay] : s.factionKey === "machine" ? null : SHIELD_CLASS[s.type];
      if (config) {
        const mult = (alienShield ? 1 : s.factionKey === "militia" ? 0.55 : s.factionKey === "aurora" ? 1.22 : s.factionKey === "choir" ? 1.3 : s.factionKey === "helios" ? 1.1 : s.factionKey === "federation" ? FED_SHIELD_MOD.capMul : 1) * (humanFaction(s.factionKey) ? 1.15 : 1);
        s.shieldCap = config[0] * mult;
        s.shieldRegen = config[1] * mult * (s.factionKey === "federation" ? FED_SHIELD_MOD.regenMul : 1);
        s.shieldDelay = Math.max(2, config[2] + (s.factionKey === "federation" ? FED_SHIELD_MOD.delayDelta : 0));
        s.shieldBanks = Array.from({ length: 4 }, () => ({ energy: s.shieldCap / 4, cap: s.shieldCap / 4, lastHit: -1e3, rebootUntil: 0, online: true, pulse: -1e3 }));
        s.shieldRx = s.r * 1.1 + 7;
        s.shieldRy = s.r * 0.66 + 7;
        s.shield = s.shieldCap;
        s.fedModUntil = 0;
        s.fedModNext = sim + FED_SHIELD_MOD.cooldown;
      }
      updateMassProperties(s);
      return s;
    }
    function physicalFloor(s, minimum, compact = compactFighters && gameEdition === "v3") {
      return fleetWarfareEnabled || s.type === "fighter" && compact ? 1e-12 : minimum;
    }
    function updateMassProperties(s, compact = compactFighters && gameEdition === "v3") {
      const v = hullData(s);
      if (!v) return;
      let props;
      if (!s.vox && v.massProps) props = v.massProps;
      else {
        let mass2 = 0, sx = 0, sy = 0, polar = 0;
        if (v.componentDensity) {
          for (let i = 0; i < v.mat.length; i++) {
            if (!v.mat[i]) continue;
            const p = i % v.plane, x = (p % v.nx + 0.5 - v.nx / 2) * v.cs, y = (Math.floor(p / v.nx) + 0.5 - v.ny / 2) * v.cs, m = v.componentDensity[i];
            mass2 += m;
            sx += x * m;
            sy += y * m;
            polar += (x * x + y * y + v.cs * v.cs / 6) * m;
          }
        } else for (let i = 0; i < v.mat.length; i++) {
          if (!v.mat[i]) continue;
          const p = i % v.plane, x = (p % v.nx + 0.5 - v.nx / 2) * v.cs, y = (Math.floor(p / v.nx) + 0.5 - v.ny / 2) * v.cs, m = MAT_DENSITY[v.mat[i]] || 1;
          mass2 += m;
          sx += x * m;
          sy += y * m;
          polar += (x * x + y * y + v.cs * v.cs / 6) * m;
        }
        const floor2 = v.componentDensity ? 1e-12 : 1, cx = sx / Math.max(floor2, mass2), cy = sy / Math.max(floor2, mass2);
        props = { raw: mass2, cx, cy, polar: Math.max(floor2, polar - mass2 * (cx * cx + cy * cy)) };
        if (!s.vox) v.massProps = props;
      }
      const floor = v.componentDensity ? 1e-12 : 1, original = s.model.componentRawMass || s.model.massProps?.raw || props.raw, reference = s.isWreck ? Math.max(v.componentDensity ? physicalFloor(s, 0.08, compact) : 1, s.massReference || v.count * 0.035) : s.d.mass || 10;
      const mass = Math.max(physicalFloor(s, 0.08, compact), reference * props.raw / Math.max(floor, original));
      s.bodyMass = mass;
      s.bodyInertia = Math.max(physicalFloor(s, 0.04, compact), props.polar * mass / Math.max(floor, props.raw));
      s.comX = props.cx;
      s.comY = props.cy;
      s.contactProxy = null;
    }
    function impactImpulse(s, x, y, jx, jy) {
      if (rigidEnabled && s.alive && Number.isFinite(jx + jy + x + y)) {
        if (!s.bodyMass) updateMassProperties(s);
        ensureRigid().impulse(s, x, y, jx, jy);
        combatStats.impulses++;
        return;
      }
      if (!s.alive || !Number.isFinite(jx) || !Number.isFinite(jy)) return;
      const ca = Math.cos(s.angle), sa = Math.sin(s.angle), cx = s.x + ca * (s.comX || 0) - sa * (s.comY || 0), cy = s.y + sa * (s.comX || 0) + ca * (s.comY || 0);
      const mass = Math.max(physicalFloor(s, 0.08), s.bodyMass || s.d?.mass || 10), I = Math.max(physicalFloor(s, 0.04), s.bodyInertia || mass * s.r * s.r * 0.35);
      s.vx += jx / mass;
      s.vy += jy / mass;
      const torque = ((x - cx) * jy - (y - cy) * jx) / I;
      if (s.isWreck) s.w = clamp((s.w || 0) + torque, -2, 2);
      else {
        const old = s.impactSpin || 0;
        s.impactSpin = clamp(old + torque, -1.4, 1.4);
        if ((catastropheEnabled || exoticsEnabled) && !(thrusterPhysics && s.componentState)) {
          const delta = s.impactSpin - old;
          s.vx += delta * (cy - s.y);
          s.vy -= delta * (cx - s.x);
        }
      }
      combatStats.impulses++;
      steeringKernel.observe(s);
    }
    function shieldSector(s, x, y) {
      const ca = Math.cos(s.angle), sa = Math.sin(s.angle), dx = x - s.x, dy = y - s.y, u = (dx * ca + dy * sa) / s.shieldRx, v = (-dx * sa + dy * ca) / s.shieldRy;
      return Math.floor((Math.atan2(v, u) + Math.PI / 4 + Math.PI * 2) / (Math.PI / 2)) % 4;
    }
    function syncShieldTotal(s) {
      if (!s.shieldBanks) return;
      s.shield = s.shieldBanks.reduce((n, b) => n + b.energy, 0);
      s.lastShieldHit = Math.max(...s.shieldBanks.map((b) => b.lastHit));
    }
    function fedShieldSurgeClock() {
      for (const s of ships) if (s.alive && s.factionKey === "federation" && fedShieldMod.enabled && sim >= (s.fedModNext || 0)) {
        s.fedModUntil = sim + FED_SHIELD_MOD.duration;
        s.fedModNext = sim + FED_SHIELD_MOD.duration + FED_SHIELD_MOD.cooldown;
      }
    }
    function updateShield(s) {
      if (!s.shieldBanks || !s.alive || s.transit || s.warp > 0) return;
      const power = clamp(s.systems?.core ?? 1, 0, 1) * (routedEnabled && s.componentState ? routed.systemPower(s, "shield") : 1), focused = { forward: 0, aft: 2, port: 3, starboard: 1 }[s.shieldFocus];
      for (let i = 0; i < 4; i++) {
        const b = s.shieldBanks[i];
        if (power < 0.09) {
          b.online = false;
          continue;
        }
        const rate = s.shieldRegen / 4 * (focused == null ? 1 : focused === i ? 2.2 : 0.6) * power * (sim < (s.fedModUntil || 0) ? 2.5 : 1);
        if (sim - b.lastHit >= s.shieldDelay && sim >= b.rebootUntil && b.energy < b.cap) b.energy = Math.min(b.cap, b.energy + rate * DT);
        if (!b.online && sim >= b.rebootUntil && b.energy >= b.cap * 0.15) b.online = true;
      }
      syncShieldTotal(s);
    }
    function absorbBank(s, index, damage, weapon = {}, x = s.x, y = s.y) {
      if (isAncient(s) && s.ancient) return absorbAncientWard(s, index, damage, weapon, x, y);
      const b = s.shieldBanks?.[index];
      if (!b || !b.online || b.energy <= 0 || s.systems.core < 0.09) return damage;
      if (s.factionKey === "federation" && fedShieldMod.enabled && sim < (s.fedModUntil || 0)) damage *= 1 - FED_SHIELD_MOD.resist;
      const resistance = Math.max(0.1, weapon.shield || 1), needed = damage * resistance, spent = Math.min(b.energy, needed);
      b.energy = Math.max(0, b.energy - spent);
      b.lastHit = sim;
      b.pulse = sim;
      s.shieldPulse = sim;
      s.lastDanger = sim;
      if (spent > 0 && (catastropheEnabled || exoticsEnabled)) catastropheArt?.noteShieldImpact(s, index, x, y, cleanVisuals ? contactPresentationTime() : sim);
      if (weapon.jam) b.lastHit = sim + weapon.jam;
      if (fleetWarfareEnabled && spent > 0) audioHit(Math.min(18, Math.sqrt(spent)), x, y, s.factionKey, "shield");
      combatStats.shieldHits++;
      combatEffect("shield", x, y, Math.min(42, 10 + Math.sqrt(spent)), COLORS[s.team]);
      if (b.energy <= 1e-3) {
        b.energy = 0;
        b.online = false;
        b.rebootUntil = sim + Math.max(8, s.shieldDelay);
        combatStats.shieldBreaks++;
        combatEffect("shock", x, y, 45, "#f3a272");
      }
      s.shieldRev = (s.shieldRev || 0) + 1;
      recordImpactCommit({ kind: "shield", target: s, energy: damage, weaponKind: weapon && weapon.kind || "shell", flags: 1 });
      syncShieldTotal(s);
      return Math.max(0, damage - spent / resistance);
    }
    function absorbShield(s, energy, kind, wx, wy, by = -1) {
      if (!s.shieldBanks || kind === "cut" || kind === "internal") return energy;
      return absorbBank(s, shieldSector(s, wx, wy), energy, isAncient(s) ? { kind, shield: kind === "fort" ? 1.25 : 1 } : { shield: kind === "fort" ? 1.25 : 1 }, wx, wy);
    }
    function restoreShield(s) {
      const routedCommand = routeSimulationAction("restoreShield", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => restoreShield(...args));
        return;
      }
      if (!s.shieldBanks) return;
      for (const b of s.shieldBanks) {
        b.energy = b.cap;
        b.online = true;
        b.rebootUntil = 0;
        b.lastHit = -1e3;
        b.pulse = sim;
      }
      syncShieldTotal(s);
      s.dotHits = [];
    }
    const TICK_WASM = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 149, 1, 11, 96, 2, 124, 124, 1, 124, 96, 1, 124, 1, 124, 96, 0, 0, 96, 13, 127, 127, 124, 124, 124, 124, 124, 124, 124, 126, 126, 126, 126, 0, 96, 18, 127, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 127, 1, 127, 96, 15, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 127, 127, 127, 0, 96, 8, 127, 127, 124, 124, 124, 124, 124, 127, 1, 127, 96, 17, 124, 124, 124, 124, 124, 124, 124, 127, 127, 124, 124, 124, 124, 124, 124, 124, 127, 1, 127, 96, 17, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 127, 124, 124, 124, 127, 0, 96, 18, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 127, 124, 127, 127, 124, 124, 127, 0, 96, 0, 1, 127, 2, 87, 6, 2, 118, 102, 10, 101, 120, 97, 99, 116, 72, 121, 112, 111, 116, 0, 0, 2, 118, 102, 8, 101, 120, 97, 99, 116, 67, 111, 115, 0, 1, 2, 118, 102, 8, 101, 120, 97, 99, 116, 83, 105, 110, 0, 1, 3, 101, 110, 118, 5, 97, 98, 111, 114, 116, 0, 2, 2, 118, 102, 8, 101, 120, 97, 99, 116, 69, 120, 112, 0, 1, 2, 118, 102, 10, 101, 120, 97, 99, 116, 65, 116, 97, 110, 50, 0, 0, 3, 11, 10, 3, 4, 5, 6, 7, 8, 9, 10, 10, 1, 5, 3, 1, 0, 1, 6, 8, 1, 127, 1, 65, 128, 128, 1, 11, 7, 129, 1, 9, 6, 109, 101, 109, 111, 114, 121, 2, 0, 12, 116, 107, 95, 104, 117, 108, 108, 116, 114, 97, 99, 101, 0, 7, 11, 116, 107, 95, 105, 110, 101, 114, 116, 105, 97, 108, 0, 8, 8, 116, 107, 95, 114, 111, 99, 107, 115, 0, 9, 9, 116, 107, 95, 115, 104, 105, 101, 108, 100, 0, 10, 14, 116, 107, 95, 116, 104, 114, 117, 115, 116, 95, 112, 111, 115, 116, 0, 11, 13, 116, 107, 95, 116, 104, 114, 117, 115, 116, 95, 112, 114, 101, 0, 12, 17, 118, 102, 95, 114, 101, 115, 101, 114, 118, 101, 100, 95, 98, 101, 108, 111, 119, 0, 13, 11, 118, 102, 95, 116, 105, 99, 107, 95, 97, 98, 105, 0, 14, 10, 238, 70, 10, 201, 18, 16, 3, 124, 1, 126, 15, 124, 1, 127, 1, 126, 1, 124, 2, 127, 3, 124, 1, 126, 1, 124, 1, 127, 1, 126, 1, 127, 1, 124, 2, 127, 2, 124, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 13, 2, 64, 32, 4, 153, 34, 14, 32, 14, 98, 32, 5, 153, 34, 15, 32, 15, 98, 114, 13, 0, 2, 64, 32, 14, 32, 15, 100, 13, 0, 2, 64, 32, 15, 32, 14, 100, 69, 13, 0, 32, 15, 33, 14, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 15, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 32, 15, 32, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 33, 14, 11, 32, 14, 32, 14, 98, 32, 6, 153, 34, 15, 32, 15, 98, 114, 13, 0, 2, 64, 32, 14, 32, 15, 100, 13, 0, 2, 64, 32, 15, 32, 14, 100, 69, 13, 0, 32, 15, 33, 14, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 15, 32, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 32, 15, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 33, 14, 11, 32, 14, 32, 14, 98, 32, 7, 153, 34, 15, 32, 15, 98, 114, 13, 0, 2, 64, 32, 14, 32, 15, 100, 13, 0, 2, 64, 32, 15, 32, 14, 100, 69, 13, 0, 32, 15, 33, 14, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 15, 32, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 32, 15, 32, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 33, 14, 11, 32, 14, 32, 14, 98, 32, 8, 153, 34, 15, 32, 15, 98, 114, 13, 0, 2, 64, 32, 14, 32, 15, 100, 69, 13, 0, 32, 14, 33, 13, 12, 1, 11, 2, 64, 32, 15, 32, 14, 100, 69, 13, 0, 32, 15, 33, 13, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 15, 32, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 32, 15, 32, 8, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 33, 13, 11, 66, 0, 33, 16, 2, 64, 32, 11, 32, 12, 85, 13, 0, 32, 6, 32, 4, 161, 34, 17, 153, 33, 18, 32, 0, 43, 3, 64, 33, 19, 32, 0, 43, 3, 56, 33, 20, 32, 0, 43, 3, 48, 33, 21, 32, 0, 43, 3, 40, 33, 22, 32, 0, 43, 3, 32, 33, 23, 32, 0, 43, 3, 24, 33, 24, 32, 0, 43, 3, 16, 33, 25, 32, 0, 43, 3, 8, 33, 26, 32, 7, 32, 5, 161, 34, 27, 154, 33, 28, 32, 17, 154, 33, 29, 32, 10, 185, 33, 30, 32, 9, 185, 33, 31, 32, 27, 153, 68, 17, 234, 45, 129, 153, 151, 113, 61, 99, 33, 32, 66, 0, 33, 16, 3, 64, 32, 11, 34, 33, 185, 34, 34, 32, 8, 161, 33, 14, 32, 33, 66, 1, 124, 34, 11, 32, 33, 83, 33, 35, 2, 64, 2, 64, 2, 64, 32, 32, 13, 0, 32, 8, 32, 34, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 160, 32, 5, 161, 32, 27, 163, 34, 15, 32, 14, 32, 5, 161, 32, 27, 163, 34, 14, 32, 14, 32, 15, 100, 34, 36, 27, 34, 37, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 13, 2, 32, 14, 32, 15, 32, 36, 27, 33, 15, 68, 0, 0, 0, 0, 0, 0, 240, 63, 68, 0, 0, 0, 0, 0, 0, 240, 191, 32, 36, 27, 33, 38, 12, 1, 11, 32, 5, 32, 14, 99, 13, 1, 68, 0, 0, 0, 0, 0, 0, 240, 63, 33, 15, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 38, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 37, 32, 5, 32, 8, 32, 34, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 160, 100, 13, 1, 11, 32, 15, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 0, 32, 37, 32, 15, 100, 13, 0, 2, 64, 32, 37, 32, 37, 98, 34, 36, 13, 0, 32, 16, 167, 65, 1, 113, 69, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 37, 32, 37, 68, 0, 0, 0, 0, 0, 0, 0, 0, 101, 27, 32, 26, 102, 69, 13, 0, 66, 1, 33, 16, 12, 1, 11, 32, 30, 33, 14, 32, 31, 33, 7, 2, 64, 32, 13, 68, 0, 0, 0, 0, 0, 0, 112, 66, 99, 69, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 6, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 14, 2, 64, 32, 36, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 14, 32, 37, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 37, 32, 37, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 33, 14, 11, 32, 4, 32, 17, 32, 14, 162, 160, 33, 14, 2, 64, 32, 15, 32, 15, 98, 13, 0, 32, 17, 33, 6, 32, 15, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 13, 0, 32, 17, 32, 15, 162, 33, 6, 11, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 7, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 39, 2, 64, 32, 14, 32, 14, 98, 32, 4, 32, 6, 160, 34, 6, 32, 6, 98, 114, 34, 36, 13, 0, 32, 14, 33, 39, 32, 14, 32, 6, 99, 13, 0, 32, 6, 33, 39, 32, 6, 32, 14, 99, 13, 0, 32, 6, 33, 39, 32, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 6, 33, 39, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 33, 39, 32, 14, 189, 66, 0, 82, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 39, 11, 2, 64, 32, 39, 32, 8, 161, 156, 68, 0, 0, 0, 0, 0, 0, 240, 191, 160, 34, 39, 32, 39, 98, 13, 0, 32, 31, 33, 7, 32, 39, 32, 31, 99, 13, 0, 32, 39, 32, 39, 32, 39, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 39, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 27, 32, 9, 66, 0, 82, 27, 32, 39, 32, 31, 100, 27, 33, 7, 11, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 39, 2, 64, 32, 36, 13, 0, 2, 64, 32, 14, 32, 6, 100, 69, 13, 0, 32, 14, 33, 39, 12, 1, 11, 2, 64, 32, 6, 32, 14, 100, 69, 13, 0, 32, 6, 33, 39, 12, 1, 11, 2, 64, 32, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 6, 33, 39, 12, 1, 11, 2, 64, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 6, 33, 39, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 39, 32, 14, 189, 80, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 39, 11, 2, 64, 32, 8, 32, 39, 160, 156, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 34, 14, 32, 14, 97, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 14, 12, 1, 11, 2, 64, 32, 14, 32, 30, 100, 69, 13, 0, 32, 30, 33, 14, 12, 1, 11, 32, 14, 32, 30, 99, 13, 0, 32, 10, 66, 0, 82, 13, 0, 32, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 14, 189, 80, 27, 33, 14, 11, 32, 7, 252, 6, 34, 33, 32, 14, 252, 6, 34, 40, 85, 13, 0, 32, 2, 32, 34, 162, 33, 41, 32, 15, 189, 80, 33, 42, 3, 64, 32, 33, 34, 43, 66, 1, 124, 34, 33, 32, 43, 83, 33, 36, 2, 64, 32, 41, 32, 43, 185, 34, 6, 160, 34, 39, 252, 3, 32, 1, 106, 44, 0, 0, 34, 44, 65, 0, 72, 13, 0, 32, 6, 32, 8, 161, 33, 14, 2, 64, 2, 64, 2, 64, 32, 18, 68, 17, 234, 45, 129, 153, 151, 113, 61, 99, 13, 0, 68, 0, 0, 0, 0, 0, 0, 240, 63, 68, 0, 0, 0, 0, 0, 0, 240, 191, 32, 14, 32, 4, 161, 32, 17, 163, 34, 14, 32, 8, 32, 6, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 160, 32, 4, 161, 32, 17, 163, 34, 45, 100, 34, 46, 27, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 45, 32, 14, 32, 46, 27, 34, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 100, 34, 47, 27, 33, 48, 32, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 47, 27, 33, 7, 2, 64, 32, 14, 32, 45, 32, 46, 27, 34, 14, 32, 14, 97, 13, 0, 32, 38, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 37, 32, 7, 100, 34, 46, 27, 33, 45, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 48, 32, 46, 27, 33, 48, 32, 37, 32, 7, 32, 46, 27, 33, 7, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 14, 12, 3, 11, 32, 14, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 69, 13, 1, 68, 0, 0, 0, 0, 0, 0, 240, 63, 33, 14, 12, 1, 11, 32, 4, 32, 14, 99, 13, 2, 68, 0, 0, 0, 0, 0, 0, 240, 63, 33, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 48, 32, 4, 32, 8, 32, 6, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 160, 100, 13, 2, 11, 32, 38, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 37, 32, 7, 100, 34, 46, 27, 33, 45, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 48, 32, 46, 27, 33, 48, 32, 37, 32, 7, 32, 46, 27, 33, 7, 2, 64, 32, 15, 32, 15, 97, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 14, 12, 1, 11, 32, 14, 32, 15, 99, 13, 0, 2, 64, 32, 15, 32, 14, 99, 69, 13, 0, 32, 15, 33, 14, 12, 1, 11, 2, 64, 32, 15, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 15, 33, 14, 12, 1, 11, 2, 64, 32, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 15, 33, 14, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 42, 27, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 14, 189, 80, 27, 33, 14, 11, 32, 7, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 13, 0, 32, 7, 32, 14, 100, 13, 0, 32, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 0, 2, 64, 2, 64, 32, 7, 32, 7, 97, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 49, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 49, 32, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 7, 32, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 33, 49, 11, 2, 64, 2, 64, 32, 16, 66, 1, 82, 13, 0, 32, 49, 32, 26, 99, 69, 13, 1, 11, 2, 64, 2, 64, 32, 45, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 48, 33, 24, 32, 45, 33, 23, 12, 1, 11, 32, 48, 33, 24, 32, 45, 33, 23, 32, 48, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 28, 32, 17, 32, 27, 16, 128, 128, 128, 128, 0, 34, 7, 68, 0, 0, 0, 0, 0, 0, 240, 63, 32, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 100, 32, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 114, 27, 34, 7, 163, 33, 23, 32, 29, 32, 7, 163, 33, 24, 11, 32, 44, 183, 33, 19, 2, 64, 2, 64, 32, 14, 32, 14, 97, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 25, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 240, 63, 33, 25, 32, 14, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 13, 0, 32, 14, 33, 25, 11, 32, 39, 32, 3, 32, 19, 162, 160, 33, 22, 32, 34, 33, 20, 32, 6, 33, 21, 32, 49, 33, 26, 11, 66, 1, 33, 16, 11, 32, 36, 65, 127, 115, 32, 33, 32, 40, 87, 113, 13, 0, 11, 11, 32, 35, 32, 11, 32, 12, 85, 114, 69, 13, 0, 11, 32, 0, 32, 19, 57, 3, 64, 32, 0, 32, 20, 57, 3, 56, 32, 0, 32, 21, 57, 3, 48, 32, 0, 32, 22, 57, 3, 40, 32, 0, 32, 23, 57, 3, 32, 32, 0, 32, 24, 57, 3, 24, 32, 0, 32, 25, 57, 3, 16, 32, 0, 32, 26, 57, 3, 8, 11, 32, 0, 32, 16, 55, 3, 0, 11, 193, 26, 11, 1, 127, 1, 126, 3, 124, 5, 127, 4, 126, 4, 124, 1, 126, 3, 124, 2, 127, 1, 126, 8, 124, 35, 128, 128, 128, 128, 0, 65, 208, 0, 107, 34, 18, 36, 128, 128, 128, 128, 0, 2, 64, 2, 64, 2, 64, 2, 64, 32, 0, 65, 0, 72, 13, 0, 32, 1, 32, 2, 162, 252, 6, 34, 19, 66, 0, 83, 13, 0, 32, 19, 32, 0, 173, 124, 66, 255, 255, 255, 255, 15, 86, 13, 0, 32, 17, 65, 127, 76, 13, 0, 32, 13, 32, 4, 163, 33, 13, 2, 64, 2, 64, 32, 1, 68, 0, 0, 0, 0, 0, 0, 224, 63, 162, 34, 20, 32, 9, 32, 5, 32, 7, 32, 5, 161, 34, 21, 32, 15, 162, 160, 161, 34, 22, 32, 14, 16, 129, 128, 128, 128, 0, 34, 7, 162, 32, 10, 32, 6, 32, 8, 32, 6, 161, 34, 9, 32, 15, 162, 160, 161, 34, 10, 32, 14, 16, 130, 128, 128, 128, 0, 34, 8, 162, 160, 32, 4, 163, 160, 34, 15, 32, 15, 98, 32, 20, 32, 7, 32, 11, 32, 5, 32, 21, 32, 16, 162, 160, 161, 34, 14, 162, 32, 12, 32, 6, 32, 9, 32, 16, 162, 160, 161, 34, 16, 32, 8, 162, 160, 32, 4, 163, 160, 34, 6, 32, 6, 98, 114, 34, 23, 69, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 5, 12, 1, 11, 32, 15, 33, 5, 2, 64, 32, 15, 32, 6, 100, 34, 24, 13, 0, 32, 6, 33, 5, 32, 6, 32, 15, 100, 13, 0, 32, 6, 33, 5, 32, 15, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 6, 33, 5, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 5, 32, 15, 189, 80, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 5, 11, 65, 0, 33, 25, 32, 13, 32, 5, 160, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 4, 2, 64, 32, 24, 32, 15, 32, 6, 99, 34, 26, 114, 69, 13, 0, 32, 15, 32, 6, 32, 26, 27, 33, 5, 12, 1, 11, 32, 6, 33, 5, 32, 15, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 6, 33, 5, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 2, 64, 32, 15, 189, 66, 0, 81, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 33, 5, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 5, 11, 65, 0, 33, 25, 32, 5, 32, 13, 161, 32, 1, 100, 13, 3, 2, 64, 2, 64, 32, 2, 68, 0, 0, 0, 0, 0, 0, 224, 63, 162, 34, 5, 32, 10, 32, 7, 162, 32, 22, 32, 8, 162, 161, 32, 4, 163, 160, 34, 21, 32, 21, 98, 32, 5, 32, 16, 32, 7, 162, 32, 14, 32, 8, 162, 161, 32, 4, 163, 160, 34, 4, 32, 4, 98, 114, 34, 24, 69, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 5, 12, 1, 11, 32, 21, 33, 5, 2, 64, 32, 21, 32, 4, 100, 34, 26, 13, 0, 32, 4, 33, 5, 32, 4, 32, 21, 100, 13, 0, 32, 4, 33, 5, 32, 21, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 4, 33, 5, 32, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 5, 32, 21, 189, 80, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 4, 189, 80, 27, 33, 5, 11, 32, 13, 32, 5, 160, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 4, 2, 64, 32, 26, 32, 21, 32, 4, 99, 34, 27, 114, 69, 13, 0, 32, 21, 32, 4, 32, 27, 27, 33, 5, 12, 1, 11, 32, 4, 33, 5, 32, 21, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 4, 33, 5, 32, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 2, 64, 32, 21, 189, 66, 0, 81, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 33, 5, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 4, 189, 80, 27, 33, 5, 11, 32, 5, 32, 13, 161, 32, 2, 100, 13, 3, 32, 1, 68, 0, 0, 0, 0, 0, 0, 240, 191, 160, 33, 5, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 14, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 16, 2, 64, 32, 23, 13, 0, 32, 15, 33, 16, 32, 15, 32, 6, 99, 13, 0, 32, 6, 33, 16, 32, 6, 32, 15, 99, 13, 0, 32, 6, 33, 16, 32, 15, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 6, 33, 16, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 33, 16, 32, 15, 189, 66, 0, 82, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 16, 11, 2, 64, 32, 5, 32, 5, 98, 34, 26, 32, 16, 32, 13, 161, 156, 34, 12, 32, 12, 98, 114, 13, 0, 32, 5, 33, 16, 2, 64, 2, 64, 32, 5, 32, 12, 99, 13, 0, 2, 64, 32, 12, 32, 5, 99, 69, 13, 0, 32, 12, 33, 16, 12, 1, 11, 2, 64, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 12, 33, 16, 12, 1, 11, 32, 12, 33, 16, 32, 12, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 1, 11, 32, 16, 32, 16, 98, 13, 1, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 14, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 1, 32, 16, 33, 14, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 14, 11, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 12, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 16, 2, 64, 32, 23, 13, 0, 32, 15, 33, 16, 32, 15, 32, 6, 100, 13, 0, 32, 6, 33, 16, 32, 6, 32, 15, 100, 13, 0, 32, 6, 33, 16, 32, 15, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 6, 33, 16, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 16, 32, 15, 189, 80, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 16, 11, 2, 64, 32, 26, 32, 13, 32, 16, 160, 156, 34, 16, 32, 16, 98, 114, 13, 0, 2, 64, 2, 64, 2, 64, 32, 5, 32, 16, 99, 69, 13, 0, 32, 5, 33, 16, 12, 1, 11, 32, 16, 32, 5, 99, 13, 0, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 1, 11, 32, 16, 32, 16, 98, 13, 1, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 12, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 1, 32, 16, 33, 12, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 12, 11, 32, 2, 68, 0, 0, 0, 0, 0, 0, 240, 191, 160, 33, 5, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 2, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 16, 2, 64, 32, 24, 13, 0, 32, 21, 33, 16, 32, 21, 32, 4, 99, 13, 0, 32, 4, 33, 16, 32, 4, 32, 21, 99, 13, 0, 32, 4, 33, 16, 32, 21, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 4, 33, 16, 32, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 33, 16, 32, 21, 189, 66, 0, 82, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 4, 189, 80, 27, 33, 16, 11, 2, 64, 32, 5, 32, 5, 98, 34, 23, 32, 16, 32, 13, 161, 156, 34, 11, 32, 11, 98, 114, 13, 0, 32, 5, 33, 16, 2, 64, 2, 64, 32, 5, 32, 11, 99, 13, 0, 2, 64, 32, 11, 32, 5, 99, 69, 13, 0, 32, 11, 33, 16, 12, 1, 11, 2, 64, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 11, 33, 16, 12, 1, 11, 32, 11, 33, 16, 32, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 1, 11, 32, 16, 32, 16, 98, 13, 1, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 2, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 1, 32, 16, 33, 2, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 2, 11, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 11, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 16, 2, 64, 32, 24, 13, 0, 32, 21, 33, 16, 32, 21, 32, 4, 100, 13, 0, 32, 4, 33, 16, 32, 4, 32, 21, 100, 13, 0, 32, 4, 33, 16, 32, 21, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 4, 33, 16, 32, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 16, 32, 21, 189, 80, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 4, 189, 80, 27, 33, 16, 11, 2, 64, 32, 23, 32, 13, 32, 16, 160, 156, 34, 16, 32, 16, 98, 114, 13, 0, 2, 64, 2, 64, 2, 64, 32, 5, 32, 16, 99, 69, 13, 0, 32, 5, 33, 16, 12, 1, 11, 32, 16, 32, 5, 99, 13, 0, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 1, 11, 32, 16, 32, 16, 98, 13, 1, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 11, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 1, 32, 16, 33, 11, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 11, 11, 32, 14, 189, 66, 1, 134, 66, 255, 255, 255, 255, 255, 255, 255, 111, 86, 13, 3, 32, 12, 189, 66, 1, 134, 66, 128, 128, 128, 128, 128, 128, 128, 112, 90, 13, 3, 32, 2, 189, 66, 1, 134, 66, 128, 128, 128, 128, 128, 128, 128, 112, 90, 13, 3, 32, 11, 189, 66, 1, 134, 66, 128, 128, 128, 128, 128, 128, 128, 112, 90, 13, 3, 32, 18, 66, 0, 55, 3, 8, 32, 11, 252, 6, 33, 28, 32, 2, 252, 6, 33, 19, 32, 12, 252, 6, 33, 29, 32, 14, 252, 6, 33, 30, 2, 64, 2, 64, 32, 12, 32, 14, 161, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 32, 11, 32, 2, 161, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 162, 68, 0, 0, 0, 0, 0, 0, 80, 64, 99, 69, 13, 0, 32, 19, 32, 28, 85, 13, 5, 2, 64, 32, 30, 32, 29, 87, 13, 0, 66, 0, 33, 31, 12, 4, 11, 32, 4, 32, 21, 161, 34, 32, 154, 33, 33, 32, 6, 32, 15, 161, 34, 10, 154, 33, 34, 32, 32, 153, 33, 35, 32, 10, 153, 33, 20, 66, 0, 33, 31, 12, 1, 11, 32, 18, 65, 8, 106, 32, 0, 32, 1, 32, 3, 32, 15, 32, 21, 32, 6, 32, 4, 32, 13, 32, 30, 32, 29, 32, 19, 32, 28, 16, 134, 128, 128, 128, 0, 32, 18, 41, 3, 8, 33, 31, 12, 3, 11, 3, 64, 32, 13, 32, 19, 34, 36, 185, 34, 37, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 160, 34, 5, 32, 21, 161, 32, 32, 163, 34, 6, 32, 37, 32, 13, 161, 34, 16, 32, 21, 161, 32, 32, 163, 34, 4, 32, 4, 32, 6, 100, 34, 24, 27, 33, 38, 68, 0, 0, 0, 0, 0, 0, 240, 63, 68, 0, 0, 0, 0, 0, 0, 240, 191, 32, 24, 27, 33, 39, 32, 21, 32, 16, 99, 32, 21, 32, 5, 100, 114, 33, 40, 32, 1, 32, 37, 162, 33, 2, 32, 4, 32, 6, 32, 24, 27, 34, 12, 189, 80, 65, 1, 113, 33, 41, 32, 30, 33, 19, 3, 64, 32, 19, 34, 42, 66, 1, 124, 34, 19, 32, 42, 83, 33, 24, 2, 64, 32, 2, 32, 42, 185, 34, 5, 160, 34, 14, 252, 3, 32, 0, 106, 44, 0, 0, 34, 23, 65, 0, 72, 13, 0, 32, 5, 32, 13, 161, 33, 6, 32, 13, 32, 5, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 160, 33, 4, 2, 64, 2, 64, 32, 20, 68, 17, 234, 45, 129, 153, 151, 113, 61, 99, 13, 0, 32, 4, 32, 15, 161, 32, 10, 163, 34, 11, 32, 6, 32, 15, 161, 32, 10, 163, 34, 6, 32, 6, 32, 11, 100, 34, 26, 27, 34, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 100, 34, 27, 27, 33, 4, 68, 0, 0, 0, 0, 0, 0, 240, 63, 68, 0, 0, 0, 0, 0, 0, 240, 191, 32, 26, 27, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 27, 27, 33, 16, 2, 64, 32, 6, 32, 11, 32, 26, 27, 34, 6, 32, 6, 97, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 6, 12, 2, 11, 32, 6, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 69, 13, 1, 68, 0, 0, 0, 0, 0, 0, 240, 63, 33, 6, 12, 1, 11, 32, 15, 32, 6, 99, 13, 1, 32, 15, 32, 4, 100, 13, 1, 68, 0, 0, 0, 0, 0, 0, 240, 63, 33, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 4, 11, 2, 64, 2, 64, 32, 35, 68, 17, 234, 45, 129, 153, 151, 113, 61, 99, 13, 0, 32, 38, 32, 4, 32, 38, 32, 4, 100, 34, 26, 27, 33, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 16, 32, 26, 27, 33, 16, 32, 39, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 26, 27, 33, 11, 2, 64, 32, 6, 32, 6, 98, 32, 12, 32, 12, 98, 114, 69, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 6, 12, 2, 11, 32, 6, 32, 12, 99, 13, 1, 2, 64, 32, 12, 32, 6, 99, 69, 13, 0, 32, 12, 33, 6, 12, 2, 11, 2, 64, 32, 12, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 12, 33, 6, 12, 2, 11, 2, 64, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 12, 33, 6, 12, 2, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 41, 27, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 6, 12, 1, 11, 32, 40, 13, 1, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 11, 11, 32, 4, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 13, 0, 32, 4, 32, 6, 100, 13, 0, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 0, 2, 64, 32, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 98, 13, 0, 32, 33, 32, 10, 32, 32, 16, 128, 128, 128, 128, 0, 34, 16, 68, 0, 0, 0, 0, 0, 0, 240, 63, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 100, 32, 16, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 114, 27, 34, 16, 163, 33, 11, 32, 34, 32, 16, 163, 33, 16, 11, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 22, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 9, 2, 64, 32, 4, 32, 4, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 9, 32, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 4, 32, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 33, 9, 11, 2, 64, 32, 6, 32, 6, 98, 13, 0, 68, 0, 0, 0, 0, 0, 0, 240, 63, 33, 22, 32, 6, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 13, 0, 32, 6, 33, 22, 11, 2, 64, 2, 64, 32, 31, 66, 1, 82, 13, 0, 32, 9, 32, 43, 99, 69, 13, 1, 11, 32, 14, 32, 3, 32, 23, 183, 34, 44, 162, 160, 33, 45, 32, 37, 33, 46, 32, 5, 33, 47, 32, 11, 33, 48, 32, 16, 33, 49, 32, 22, 33, 50, 32, 9, 33, 43, 11, 66, 1, 33, 31, 11, 32, 24, 32, 19, 32, 29, 85, 114, 69, 13, 0, 11, 32, 36, 66, 1, 124, 34, 19, 32, 36, 83, 13, 2, 32, 19, 32, 28, 85, 13, 2, 12, 0, 11, 11, 16, 131, 128, 128, 128, 0, 0, 11, 32, 18, 32, 44, 57, 3, 72, 32, 18, 32, 46, 57, 3, 64, 32, 18, 32, 47, 57, 3, 56, 32, 18, 32, 45, 57, 3, 48, 32, 18, 32, 48, 57, 3, 40, 32, 18, 32, 49, 57, 3, 32, 32, 18, 32, 50, 57, 3, 24, 32, 18, 32, 43, 57, 3, 16, 11, 32, 31, 167, 65, 1, 113, 69, 13, 0, 32, 17, 32, 18, 43, 3, 72, 57, 0, 56, 32, 17, 32, 18, 43, 3, 64, 57, 0, 48, 32, 17, 32, 18, 43, 3, 56, 57, 0, 40, 32, 17, 32, 18, 43, 3, 48, 57, 0, 32, 32, 17, 32, 18, 43, 3, 24, 57, 0, 8, 32, 17, 32, 18, 43, 3, 16, 57, 0, 0, 32, 17, 32, 8, 32, 18, 43, 3, 32, 34, 6, 162, 32, 7, 32, 18, 43, 3, 40, 34, 15, 162, 160, 57, 0, 24, 32, 17, 32, 7, 32, 6, 162, 32, 8, 32, 15, 162, 161, 57, 0, 16, 65, 1, 33, 25, 11, 32, 18, 65, 208, 0, 106, 36, 128, 128, 128, 128, 0, 32, 25, 11, 238, 8, 1, 2, 124, 2, 64, 2, 64, 2, 64, 32, 14, 65, 127, 76, 13, 0, 32, 3, 32, 0, 161, 34, 3, 32, 4, 32, 1, 161, 34, 15, 16, 128, 128, 128, 128, 0, 34, 4, 32, 8, 32, 5, 32, 6, 68, 61, 10, 215, 163, 112, 61, 234, 63, 162, 68, 10, 215, 163, 112, 61, 10, 199, 63, 160, 162, 162, 34, 5, 100, 13, 1, 12, 2, 11, 16, 131, 128, 128, 128, 0, 0, 11, 32, 5, 32, 15, 32, 4, 163, 162, 33, 15, 32, 5, 32, 3, 32, 4, 163, 162, 33, 3, 11, 2, 64, 32, 4, 32, 5, 101, 13, 0, 32, 3, 32, 15, 16, 128, 128, 128, 128, 0, 33, 4, 11, 32, 1, 32, 15, 160, 33, 15, 32, 0, 32, 3, 160, 33, 3, 68, 0, 0, 0, 0, 0, 0, 240, 63, 33, 1, 2, 64, 2, 64, 32, 4, 32, 5, 68, 0, 0, 0, 0, 0, 0, 240, 63, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 100, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 114, 27, 163, 34, 5, 32, 5, 97, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 1, 12, 1, 11, 32, 5, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 13, 0, 68, 184, 30, 133, 235, 81, 184, 190, 63, 33, 1, 32, 5, 68, 184, 30, 133, 235, 81, 184, 190, 63, 99, 13, 0, 32, 5, 33, 1, 11, 32, 3, 32, 15, 16, 128, 128, 128, 128, 0, 33, 16, 2, 64, 32, 13, 13, 0, 32, 6, 32, 8, 68, 154, 153, 153, 153, 153, 153, 233, 191, 162, 162, 16, 132, 128, 128, 128, 0, 33, 9, 11, 32, 2, 32, 8, 32, 10, 32, 9, 162, 34, 0, 162, 160, 33, 4, 32, 8, 32, 7, 32, 6, 68, 205, 204, 204, 204, 204, 204, 228, 63, 162, 68, 102, 102, 102, 102, 102, 102, 214, 63, 160, 162, 162, 33, 5, 2, 64, 2, 64, 32, 12, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 7, 2, 64, 32, 5, 32, 5, 98, 32, 11, 32, 4, 161, 34, 6, 16, 130, 128, 128, 128, 0, 32, 6, 16, 129, 128, 128, 128, 0, 16, 133, 128, 128, 128, 0, 34, 10, 32, 10, 98, 114, 13, 0, 32, 5, 154, 33, 9, 32, 5, 33, 6, 2, 64, 32, 5, 32, 10, 99, 13, 0, 2, 64, 32, 10, 32, 5, 99, 69, 13, 0, 32, 10, 33, 6, 12, 1, 11, 2, 64, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 10, 33, 6, 12, 1, 11, 2, 64, 32, 10, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 10, 33, 6, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 128, 33, 6, 32, 5, 189, 66, 0, 82, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 10, 189, 80, 27, 33, 6, 11, 32, 6, 32, 6, 98, 32, 9, 32, 9, 98, 114, 13, 0, 2, 64, 32, 6, 32, 9, 99, 69, 13, 0, 32, 4, 32, 9, 160, 33, 4, 12, 3, 11, 2, 64, 32, 6, 32, 9, 100, 69, 13, 0, 32, 4, 32, 6, 160, 33, 4, 12, 3, 11, 2, 64, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 4, 32, 6, 160, 33, 4, 12, 3, 11, 2, 64, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 4, 32, 6, 160, 33, 4, 12, 3, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 7, 32, 5, 189, 66, 128, 128, 128, 128, 128, 128, 128, 128, 128, 127, 81, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 7, 11, 32, 4, 32, 7, 160, 33, 4, 12, 1, 11, 32, 16, 68, 51, 51, 51, 51, 51, 51, 211, 63, 100, 69, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 7, 2, 64, 32, 5, 32, 5, 98, 32, 15, 32, 3, 16, 133, 128, 128, 128, 0, 32, 4, 161, 34, 6, 16, 130, 128, 128, 128, 0, 32, 6, 16, 129, 128, 128, 128, 0, 16, 133, 128, 128, 128, 0, 34, 10, 32, 10, 98, 114, 13, 0, 32, 5, 154, 33, 9, 32, 5, 33, 6, 2, 64, 32, 5, 32, 10, 99, 13, 0, 2, 64, 32, 10, 32, 5, 99, 69, 13, 0, 32, 10, 33, 6, 12, 1, 11, 2, 64, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 10, 33, 6, 12, 1, 11, 2, 64, 32, 10, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 10, 33, 6, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 128, 33, 6, 32, 5, 189, 66, 0, 82, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 10, 189, 80, 27, 33, 6, 11, 32, 6, 32, 6, 98, 32, 9, 32, 9, 98, 114, 13, 0, 2, 64, 32, 6, 32, 9, 99, 69, 13, 0, 32, 9, 33, 7, 12, 1, 11, 2, 64, 32, 6, 32, 9, 100, 69, 13, 0, 32, 6, 33, 7, 12, 1, 11, 2, 64, 32, 5, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 6, 33, 7, 12, 1, 11, 2, 64, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 6, 33, 7, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 7, 32, 5, 189, 66, 128, 128, 128, 128, 128, 128, 128, 128, 128, 127, 81, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 7, 11, 32, 4, 32, 7, 160, 33, 4, 11, 32, 4, 32, 2, 161, 34, 5, 16, 130, 128, 128, 128, 0, 32, 5, 16, 129, 128, 128, 128, 0, 16, 133, 128, 128, 128, 0, 33, 5, 32, 14, 32, 4, 57, 3, 32, 32, 14, 32, 0, 57, 3, 24, 32, 14, 32, 1, 57, 3, 16, 32, 14, 32, 15, 57, 3, 8, 32, 14, 32, 3, 57, 3, 0, 32, 14, 32, 5, 32, 8, 163, 57, 3, 40, 11, 210, 4, 4, 3, 124, 2, 127, 3, 124, 1, 127, 2, 64, 32, 1, 32, 0, 114, 65, 0, 72, 13, 0, 32, 1, 172, 66, 24, 126, 32, 0, 173, 124, 66, 255, 255, 255, 255, 15, 86, 13, 0, 32, 7, 65, 127, 76, 13, 0, 2, 64, 32, 1, 13, 0, 32, 7, 68, 11, 122, 111, 12, 1, 0, 240, 63, 57, 3, 0, 65, 127, 15, 11, 2, 64, 2, 64, 32, 4, 32, 2, 161, 34, 8, 32, 8, 162, 32, 5, 32, 3, 161, 34, 9, 32, 9, 162, 160, 34, 10, 68, 155, 43, 161, 134, 155, 132, 6, 61, 99, 13, 0, 65, 0, 33, 11, 65, 127, 33, 12, 68, 11, 122, 111, 12, 1, 0, 240, 63, 33, 5, 3, 64, 32, 11, 33, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 4, 2, 64, 32, 2, 32, 0, 43, 0, 0, 161, 34, 13, 32, 13, 162, 32, 3, 32, 0, 65, 8, 106, 43, 0, 0, 161, 34, 14, 32, 14, 162, 160, 32, 6, 32, 0, 65, 16, 106, 43, 0, 0, 160, 34, 15, 32, 15, 162, 161, 34, 15, 68, 252, 169, 241, 210, 77, 98, 80, 191, 99, 13, 0, 68, 0, 0, 0, 0, 0, 0, 240, 127, 33, 4, 32, 8, 32, 13, 162, 32, 9, 32, 14, 162, 160, 34, 13, 68, 0, 0, 0, 0, 0, 0, 0, 0, 102, 13, 0, 32, 13, 32, 13, 162, 32, 10, 32, 15, 162, 161, 34, 14, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 0, 32, 13, 154, 33, 15, 2, 64, 32, 14, 159, 34, 13, 32, 13, 97, 13, 0, 32, 14, 16, 143, 128, 128, 128, 0, 33, 13, 11, 32, 15, 32, 13, 161, 32, 10, 163, 34, 13, 68, 72, 175, 188, 154, 242, 215, 122, 190, 102, 69, 13, 0, 32, 13, 68, 0, 0, 0, 0, 0, 0, 240, 63, 101, 69, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 4, 32, 13, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 32, 13, 32, 13, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 27, 33, 4, 11, 32, 4, 32, 5, 32, 4, 32, 5, 99, 34, 16, 27, 33, 5, 32, 11, 32, 12, 32, 16, 27, 33, 12, 32, 0, 65, 24, 106, 33, 0, 32, 1, 32, 11, 65, 1, 106, 34, 11, 71, 13, 0, 12, 2, 11, 11, 65, 0, 33, 11, 65, 127, 33, 12, 68, 11, 122, 111, 12, 1, 0, 240, 63, 33, 5, 3, 64, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 240, 127, 32, 2, 32, 0, 43, 0, 0, 161, 34, 4, 32, 4, 162, 32, 3, 32, 0, 65, 8, 106, 43, 0, 0, 161, 34, 4, 32, 4, 162, 160, 32, 6, 32, 0, 65, 16, 106, 43, 0, 0, 160, 34, 4, 32, 4, 162, 161, 68, 252, 169, 241, 210, 77, 98, 80, 191, 99, 27, 34, 4, 32, 5, 32, 4, 32, 5, 99, 34, 16, 27, 33, 5, 32, 11, 32, 12, 32, 16, 27, 33, 12, 32, 0, 65, 24, 106, 33, 0, 32, 1, 32, 11, 65, 1, 106, 34, 11, 71, 13, 0, 11, 11, 32, 7, 32, 5, 57, 3, 0, 32, 12, 15, 11, 16, 131, 128, 128, 128, 0, 0, 11, 192, 5, 2, 1, 124, 1, 127, 2, 64, 32, 16, 32, 7, 114, 65, 127, 76, 13, 0, 2, 64, 2, 64, 2, 64, 32, 9, 32, 0, 32, 2, 32, 0, 161, 34, 17, 32, 14, 162, 160, 161, 34, 2, 32, 4, 16, 129, 128, 128, 128, 0, 34, 9, 162, 32, 10, 32, 1, 32, 3, 32, 1, 161, 34, 3, 32, 14, 162, 160, 161, 34, 10, 32, 4, 16, 130, 128, 128, 128, 0, 34, 4, 162, 160, 32, 5, 32, 11, 160, 34, 5, 163, 34, 14, 32, 14, 162, 32, 10, 32, 9, 162, 32, 2, 32, 4, 162, 161, 32, 6, 32, 11, 160, 34, 10, 163, 34, 11, 32, 11, 162, 160, 68, 0, 0, 0, 0, 0, 0, 240, 191, 160, 34, 6, 68, 241, 104, 227, 136, 181, 248, 228, 190, 99, 13, 0, 65, 0, 33, 18, 32, 12, 32, 0, 32, 17, 32, 15, 162, 160, 161, 34, 0, 32, 9, 162, 32, 13, 32, 1, 32, 3, 32, 15, 162, 160, 161, 34, 15, 32, 4, 162, 160, 32, 5, 163, 32, 14, 161, 34, 1, 32, 1, 162, 32, 15, 32, 9, 162, 32, 0, 32, 4, 162, 161, 32, 10, 163, 32, 11, 161, 34, 0, 32, 0, 162, 160, 34, 9, 68, 188, 137, 216, 151, 178, 210, 156, 60, 99, 13, 2, 32, 14, 32, 1, 162, 32, 11, 32, 0, 162, 160, 34, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 102, 13, 2, 32, 4, 32, 4, 162, 32, 9, 32, 6, 162, 161, 34, 15, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 2, 32, 4, 154, 33, 10, 2, 64, 32, 15, 159, 34, 4, 32, 4, 97, 13, 0, 32, 15, 16, 143, 128, 128, 128, 0, 33, 4, 11, 32, 10, 32, 4, 161, 32, 9, 163, 34, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 99, 13, 2, 32, 4, 68, 0, 0, 0, 0, 0, 0, 240, 63, 100, 13, 2, 32, 11, 32, 0, 32, 4, 162, 160, 32, 14, 32, 1, 32, 4, 162, 160, 16, 133, 128, 128, 128, 0, 68, 24, 45, 68, 84, 251, 33, 233, 63, 160, 68, 24, 45, 68, 84, 251, 33, 25, 64, 160, 68, 24, 45, 68, 84, 251, 33, 249, 63, 163, 156, 34, 1, 32, 1, 68, 0, 0, 0, 0, 0, 0, 208, 63, 162, 157, 68, 0, 0, 0, 0, 0, 0, 16, 192, 162, 160, 32, 1, 166, 34, 1, 189, 66, 1, 134, 66, 255, 255, 255, 255, 255, 255, 255, 111, 86, 13, 3, 32, 1, 252, 3, 65, 3, 113, 65, 24, 108, 32, 7, 106, 34, 7, 43, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 2, 32, 7, 43, 0, 8, 68, 0, 0, 0, 0, 0, 0, 0, 0, 100, 69, 13, 2, 65, 1, 33, 18, 12, 1, 11, 65, 0, 33, 18, 32, 8, 69, 13, 1, 32, 11, 32, 14, 16, 133, 128, 128, 128, 0, 68, 24, 45, 68, 84, 251, 33, 233, 63, 160, 68, 24, 45, 68, 84, 251, 33, 25, 64, 160, 68, 24, 45, 68, 84, 251, 33, 249, 63, 163, 156, 34, 1, 32, 1, 68, 0, 0, 0, 0, 0, 0, 208, 63, 162, 157, 68, 0, 0, 0, 0, 0, 0, 16, 192, 162, 160, 32, 1, 166, 34, 1, 189, 66, 1, 134, 66, 255, 255, 255, 255, 255, 255, 255, 111, 86, 13, 2, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 4, 32, 1, 252, 3, 65, 3, 113, 65, 24, 108, 32, 7, 106, 34, 7, 43, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 1, 32, 7, 43, 0, 8, 68, 0, 0, 0, 0, 0, 0, 0, 0, 100, 69, 13, 1, 32, 7, 43, 0, 16, 68, 10, 215, 163, 112, 61, 10, 199, 63, 102, 69, 13, 1, 65, 2, 33, 18, 11, 32, 16, 32, 1, 57, 3, 8, 32, 16, 32, 4, 57, 3, 0, 11, 32, 18, 15, 11, 16, 131, 128, 128, 128, 0, 0, 11, 143, 2, 1, 2, 124, 2, 64, 32, 16, 65, 127, 76, 13, 0, 32, 2, 16, 129, 128, 128, 128, 0, 33, 17, 32, 2, 16, 130, 128, 128, 128, 0, 33, 18, 2, 64, 32, 12, 13, 0, 32, 8, 68, 154, 153, 153, 153, 153, 153, 233, 191, 162, 32, 11, 162, 16, 132, 128, 128, 128, 0, 33, 13, 11, 32, 2, 32, 8, 32, 9, 32, 5, 32, 7, 163, 32, 8, 162, 160, 34, 9, 32, 10, 32, 13, 162, 34, 10, 160, 162, 160, 34, 13, 32, 2, 161, 34, 2, 16, 130, 128, 128, 128, 0, 32, 2, 16, 129, 128, 128, 128, 0, 16, 133, 128, 128, 128, 0, 33, 2, 32, 13, 16, 129, 128, 128, 128, 0, 33, 7, 32, 13, 16, 130, 128, 128, 128, 0, 33, 5, 32, 16, 32, 2, 32, 8, 163, 57, 3, 40, 32, 16, 32, 13, 57, 3, 32, 32, 16, 32, 10, 57, 3, 24, 32, 16, 32, 9, 57, 3, 16, 32, 16, 32, 1, 32, 8, 32, 4, 32, 17, 162, 32, 3, 32, 18, 162, 160, 32, 6, 163, 162, 160, 57, 3, 8, 32, 16, 32, 0, 32, 8, 32, 3, 32, 17, 162, 32, 4, 32, 18, 162, 161, 32, 6, 163, 162, 160, 57, 3, 0, 32, 16, 32, 15, 32, 17, 32, 7, 161, 34, 8, 162, 32, 14, 32, 18, 32, 5, 161, 34, 2, 162, 160, 57, 3, 56, 32, 16, 32, 14, 32, 8, 162, 32, 15, 32, 2, 162, 161, 57, 3, 48, 15, 11, 16, 131, 128, 128, 128, 0, 0, 11, 178, 4, 0, 2, 64, 2, 64, 2, 64, 32, 17, 65, 127, 76, 13, 0, 32, 3, 32, 0, 161, 32, 5, 163, 34, 0, 32, 4, 32, 1, 161, 32, 5, 163, 34, 5, 16, 128, 128, 128, 128, 0, 34, 1, 32, 6, 100, 13, 1, 12, 2, 11, 16, 131, 128, 128, 128, 0, 0, 11, 32, 5, 32, 6, 32, 1, 163, 34, 6, 162, 33, 5, 32, 0, 32, 6, 162, 33, 0, 11, 2, 64, 32, 13, 13, 0, 32, 2, 33, 12, 32, 3, 32, 4, 16, 128, 128, 128, 128, 0, 68, 51, 51, 51, 51, 51, 51, 211, 63, 100, 69, 13, 0, 32, 4, 32, 3, 16, 133, 128, 128, 128, 0, 33, 12, 11, 2, 64, 32, 14, 13, 0, 68, 0, 0, 0, 0, 0, 0, 248, 127, 33, 15, 68, 0, 0, 0, 0, 0, 0, 16, 64, 33, 16, 32, 7, 32, 7, 98, 68, 0, 0, 0, 0, 0, 0, 20, 64, 68, 0, 0, 0, 0, 0, 0, 8, 64, 32, 11, 27, 32, 12, 32, 2, 161, 34, 4, 16, 130, 128, 128, 128, 0, 32, 4, 16, 129, 128, 128, 128, 0, 16, 133, 128, 128, 128, 0, 162, 34, 6, 32, 6, 98, 114, 13, 0, 32, 7, 154, 33, 3, 32, 7, 33, 4, 2, 64, 32, 7, 32, 6, 99, 13, 0, 2, 64, 32, 6, 32, 7, 99, 69, 13, 0, 32, 6, 33, 4, 12, 1, 11, 2, 64, 32, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 6, 33, 4, 12, 1, 11, 2, 64, 32, 6, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 6, 33, 4, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 128, 33, 4, 32, 7, 189, 66, 0, 82, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 6, 189, 80, 27, 33, 4, 11, 32, 4, 32, 4, 98, 32, 3, 32, 3, 98, 114, 13, 0, 2, 64, 32, 4, 32, 3, 99, 69, 13, 0, 32, 3, 33, 15, 12, 1, 11, 2, 64, 32, 4, 32, 3, 100, 69, 13, 0, 32, 4, 33, 15, 12, 1, 11, 2, 64, 32, 7, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 4, 33, 15, 12, 1, 11, 2, 64, 32, 4, 68, 0, 0, 0, 0, 0, 0, 0, 0, 97, 13, 0, 32, 4, 33, 15, 12, 1, 11, 68, 0, 0, 0, 0, 0, 0, 0, 0, 33, 15, 32, 7, 189, 66, 128, 128, 128, 128, 128, 128, 128, 128, 128, 127, 81, 13, 0, 68, 0, 0, 0, 0, 0, 0, 0, 0, 68, 0, 0, 0, 0, 0, 0, 0, 128, 32, 4, 189, 80, 27, 33, 15, 11, 32, 2, 16, 129, 128, 128, 128, 0, 33, 7, 32, 2, 16, 130, 128, 128, 128, 0, 33, 2, 32, 17, 32, 9, 32, 16, 32, 15, 32, 10, 161, 162, 162, 57, 3, 16, 32, 17, 32, 8, 32, 5, 32, 7, 162, 32, 0, 32, 2, 162, 161, 162, 57, 3, 8, 32, 17, 32, 8, 32, 0, 32, 7, 162, 32, 5, 32, 2, 162, 160, 162, 57, 3, 0, 11, 8, 0, 65, 128, 128, 129, 128, 0, 11, 4, 0, 65, 1, 11, 5, 0, 32, 0, 159, 11, 0, 214, 4, 4, 110, 97, 109, 101, 0, 26, 25, 118, 102, 95, 107, 101, 114, 110, 101, 108, 115, 95, 116, 105, 99, 107, 95, 119, 97, 115, 109, 46, 119, 97, 115, 109, 1, 158, 4, 16, 0, 51, 95, 82, 78, 118, 78, 116, 67, 115, 100, 86, 112, 120, 65, 57, 81, 69, 120, 108, 122, 95, 49, 48, 118, 102, 95, 107, 101, 114, 110, 101, 108, 115, 50, 106, 115, 49, 52, 105, 109, 112, 111, 114, 116, 101, 100, 95, 104, 121, 112, 111, 116, 1, 49, 95, 82, 78, 118, 78, 116, 67, 115, 100, 86, 112, 120, 65, 57, 81, 69, 120, 108, 122, 95, 49, 48, 118, 102, 95, 107, 101, 114, 110, 101, 108, 115, 50, 106, 115, 49, 50, 105, 109, 112, 111, 114, 116, 101, 100, 95, 99, 111, 115, 2, 49, 95, 82, 78, 118, 78, 116, 67, 115, 100, 86, 112, 120, 65, 57, 81, 69, 120, 108, 122, 95, 49, 48, 118, 102, 95, 107, 101, 114, 110, 101, 108, 115, 50, 106, 115, 49, 50, 105, 109, 112, 111, 114, 116, 101, 100, 95, 115, 105, 110, 3, 46, 95, 82, 78, 118, 67, 115, 107, 85, 106, 107, 87, 87, 90, 116, 100, 107, 48, 95, 50, 48, 118, 102, 95, 107, 101, 114, 110, 101, 108, 115, 95, 116, 105, 99, 107, 95, 119, 97, 115, 109, 53, 97, 98, 111, 114, 116, 4, 49, 95, 82, 78, 118, 78, 116, 67, 115, 100, 86, 112, 120, 65, 57, 81, 69, 120, 108, 122, 95, 49, 48, 118, 102, 95, 107, 101, 114, 110, 101, 108, 115, 50, 106, 115, 49, 50, 105, 109, 112, 111, 114, 116, 101, 100, 95, 101, 120, 112, 5, 51, 95, 82, 78, 118, 78, 116, 67, 115, 100, 86, 112, 120, 65, 57, 81, 69, 120, 108, 122, 95, 49, 48, 118, 102, 95, 107, 101, 114, 110, 101, 108, 115, 50, 106, 115, 49, 52, 105, 109, 112, 111, 114, 116, 101, 100, 95, 97, 116, 97, 110, 50, 6, 115, 95, 82, 73, 78, 118, 78, 116, 67, 115, 100, 86, 112, 120, 65, 57, 81, 69, 120, 108, 122, 95, 49, 48, 118, 102, 95, 107, 101, 114, 110, 101, 108, 115, 52, 116, 105, 99, 107, 49, 54, 116, 114, 97, 99, 101, 95, 118, 111, 120, 101, 108, 95, 114, 111, 119, 115, 78, 116, 78, 116, 66, 52, 95, 50, 106, 115, 49, 48, 72, 111, 115, 116, 74, 115, 77, 97, 116, 104, 69, 67, 115, 107, 85, 106, 107, 87, 87, 90, 116, 100, 107, 48, 95, 50, 48, 118, 102, 95, 107, 101, 114, 110, 101, 108, 115, 95, 116, 105, 99, 107, 95, 119, 97, 115, 109, 7, 12, 116, 107, 95, 104, 117, 108, 108, 116, 114, 97, 99, 101, 8, 11, 116, 107, 95, 105, 110, 101, 114, 116, 105, 97, 108, 9, 8, 116, 107, 95, 114, 111, 99, 107, 115, 10, 9, 116, 107, 95, 115, 104, 105, 101, 108, 100, 11, 14, 116, 107, 95, 116, 104, 114, 117, 115, 116, 95, 112, 111, 115, 116, 12, 13, 116, 107, 95, 116, 104, 114, 117, 115, 116, 95, 112, 114, 101, 13, 17, 118, 102, 95, 114, 101, 115, 101, 114, 118, 101, 100, 95, 98, 101, 108, 111, 119, 14, 11, 118, 102, 95, 116, 105, 99, 107, 95, 97, 98, 105, 15, 4, 115, 113, 114, 116, 7, 18, 1, 0, 15, 95, 95, 115, 116, 97, 99, 107, 95, 112, 111, 105, 110, 116, 101, 114, 0, 77, 9, 112, 114, 111, 100, 117, 99, 101, 114, 115, 2, 8, 108, 97, 110, 103, 117, 97, 103, 101, 1, 4, 82, 117, 115, 116, 0, 12, 112, 114, 111, 99, 101, 115, 115, 101, 100, 45, 98, 121, 1, 5, 114, 117, 115, 116, 99, 29, 49, 46, 57, 57, 46, 49, 32, 40, 53, 56, 99, 102, 56, 102, 57, 99, 51, 32, 50, 48, 50, 54, 45, 49, 48, 45, 49, 51, 41, 0, 148, 1, 15, 116, 97, 114, 103, 101, 116, 95, 102, 101, 97, 116, 117, 114, 101, 115, 8, 43, 11, 98, 117, 108, 107, 45, 109, 101, 109, 111, 114, 121, 43, 15, 98, 117, 108, 107, 45, 109, 101, 109, 111, 114, 121, 45, 111, 112, 116, 43, 22, 99, 97, 108, 108, 45, 105, 110, 100, 105, 114, 101, 99, 116, 45, 111, 118, 101, 114, 108, 111, 110, 103, 43, 10, 109, 117, 108, 116, 105, 118, 97, 108, 117, 101, 43, 15, 109, 117, 116, 97, 98, 108, 101, 45, 103, 108, 111, 98, 97, 108, 115, 43, 19, 110, 111, 110, 116, 114, 97, 112, 112, 105, 110, 103, 45, 102, 112, 116, 111, 105, 110, 116, 43, 15, 114, 101, 102, 101, 114, 101, 110, 99, 101, 45, 116, 121, 112, 101, 115, 43, 8, 115, 105, 103, 110, 45, 101, 120, 116]);
    const TICK_KERNEL_ABI = 1;
    const TK_OUT = 65536;
    const TK_BANKS = 66048;
    const TK_ARENA = 69632;
    const TK_STAGE = 262144;
    const TK_ROCK_STRIDE = 24;
    const tickKeep = [];
    const tickKernel = {
      engine: "js-reference",
      reason: "",
      instance: null,
      exports: null,
      memory: null,
      compiled: null,
      f64: null,
      u8: null,
      viewBuffer: null,
      wanted: true,
      enabled: false,
      calls: 0,
      fallbacks: 0,
      arenaGrows: 0,
      entries: { rocks: 0, shield: 0, hulltrace: 0, thrustPre: 0, thrustPost: 0, inertial: 0 }
    };
    if (typeof location === "object" && location && typeof location.search === "string" && /(?:^|[?&])tick-kernel=js(?:&|$)/.test(location.search)) {
      tickKernel.wanted = false;
      tickKernel.reason = "disabled by ?tick-kernel=js";
    }
    if (typeof process !== "undefined" && process && process.env && process.env.VF_DISABLE_TICK_KERNEL_WASM === "1") {
      tickKernel.wanted = false;
      tickKernel.reason = "disabled by VF_DISABLE_TICK_KERNEL_WASM";
    }
    function instantiateTick() {
      if (tickKernel.exports) return true;
      if (!tickKernel.wanted) return false;
      try {
        if (typeof WebAssembly === "undefined") throw Error("WebAssembly unavailable");
        if (!TICK_WASM.length) throw Error("The tick kernel is not embedded in this build");
        if (!tickKernel.compiled) tickKernel.compiled = new WebAssembly.Module(TICK_WASM);
        const instance = new WebAssembly.Instance(tickKernel.compiled, {
          vf: { exactHypot: Math.hypot, exactAtan2: Math.atan2, exactSin: Math.sin, exactCos: Math.cos, exactExp: Math.exp },
          env: { abort() {
            throw Error("Tick kernel rejected its input");
          } }
        });
        if (typeof instance.exports.vf_tick_abi !== "function" || instance.exports.vf_tick_abi() !== TICK_KERNEL_ABI)
          throw Error("Tick kernel ABI mismatch");
        if (!["tk_rocks", "tk_shield", "tk_hulltrace", "tk_thrust_pre", "tk_thrust_post", "tk_inertial"].every((name) => typeof instance.exports[name] === "function"))
          throw Error("Tick kernel export surface mismatch");
        if (typeof instance.exports.vf_reserved_below === "function" && instance.exports.vf_reserved_below() > TK_OUT)
          throw Error("Tick kernel reserves memory the host scratch uses");
        const memory = instance.exports.memory;
        if (memory.buffer.byteLength < TK_STAGE + 65536) memory.grow(Math.ceil((TK_STAGE + 65536 - memory.buffer.byteLength) / 65536));
        tickKernel.instance = instance;
        tickKernel.exports = instance.exports;
        tickKernel.memory = memory;
        tickKernel.f64 = null;
        tickKernel.u8 = null;
        tickKernel.viewBuffer = null;
        tickKernel.engine = "rust-wasm";
        tickKernel.enabled = true;
        return true;
      } catch (error) {
        tickKernel.wanted = false;
        tickKernel.exports = null;
        tickKernel.engine = "js-reference";
        tickKernel.enabled = false;
        tickKernel.reason = String(error && error.message || error);
        return false;
      }
    }
    function tkViews() {
      const buffer = tickKernel.memory.buffer;
      if (tickKernel.viewBuffer !== buffer) {
        tickKernel.viewBuffer = buffer;
        tickKernel.f64 = new Float64Array(buffer);
        tickKernel.u8 = new Uint8Array(buffer);
      }
      return tickKernel.f64;
    }
    function tkU8() {
      tkViews();
      return tickKernel.u8;
    }
    function tkEnsure(at, bytes) {
      const memory = tickKernel.memory, need = at + bytes;
      if (need > memory.buffer.byteLength) {
        memory.grow(Math.ceil((need - memory.buffer.byteLength) / 65536));
        tickKernel.arenaGrows++;
      }
    }
    function tickDecline(error, fallback) {
      tickKernel.exports = null;
      tickKernel.engine = "js-reference";
      tickKernel.enabled = false;
      tickKernel.reason = String(error && error.message || error);
      tickKernel.fallbacks++;
      return fallback();
    }
    function tickCount(entry) {
      tickKernel.calls++;
      tickKernel.entries[entry]++;
    }
    function tickEngineReady() {
      return tickKernel.enabled && !!tickKernel.exports;
    }
    function tickKernelStatus() {
      return {
        engine: tickKernel.engine,
        wanted: tickKernel.wanted,
        abi: TICK_KERNEL_ABI,
        reason: tickKernel.reason,
        calls: tickKernel.calls,
        fallbacks: tickKernel.fallbacks,
        arenaGrows: tickKernel.arenaGrows,
        entries: { ...tickKernel.entries }
      };
    }
    function setTickEngine(mode2) {
      if (mode2 === "js") {
        tickKernel.enabled = false;
        tickKernel.engine = "js-reference";
        tickKernel.reason = "selected by setEngine";
      } else if (mode2 === "wasm") {
        tickKernel.wanted = true;
        tickKernel.reason = "";
        if (instantiateTick()) {
          tickKernel.enabled = true;
          tickKernel.engine = "rust-wasm";
        }
      } else throw new Error("Tick kernel engine must be 'js' or 'wasm'.");
      return tickKernelStatus();
    }
    instantiateTick();
    function tickRockBest(list, p, ex, ey) {
      if (!tickEngineReady()) return rockBestJS(list, p, ex, ey);
      try {
        let m = 0;
        for (const a of list) {
          if (a.station && a.id === p.siteSource) continue;
          tickKeep[m++] = a;
        }
        if (!m) return null;
        tkEnsure(TK_ARENA, m * TK_ROCK_STRIDE);
        const F = tkViews();
        for (let k = 0; k < m; k++) {
          const a = tickKeep[k], r = TK_ARENA + k * TK_ROCK_STRIDE;
          F[r / 8] = a.x;
          F[(r + 8) / 8] = a.y;
          F[(r + 16) / 8] = a.r;
        }
        const index = tickKernel.exports.tk_rocks(TK_ARENA, m, p.x, p.y, ex, ey, p.r, TK_OUT);
        const v = tkViews();
        tickCount("rocks");
        if (index < 0) return null;
        return { a: tickKeep[index], t: v[TK_OUT / 8] };
      } catch (error) {
        return tickDecline(error, () => rockBestJS(list, p, ex, ey));
      }
    }
    function rockBestJS(list, p, ex, ey) {
      let best = 1.000001, obj = null;
      for (const a of list) {
        if (a.station && a.id === p.siteSource) continue;
        const t = segCircle(p.x, p.y, ex, ey, a.x, a.y, a.r + p.r);
        if (t < best) {
          best = t;
          obj = a;
        }
      }
      return obj === null ? null : { a: obj, t: best };
    }
    function rayShield(s, p, ex, ey, t0 = 0, t1 = 1) {
      if (!tickEngineReady()) return rayShieldJS(s, p, ex, ey, t0, t1);
      try {
        if (!s.shieldBanks || s.shield <= 0 || s.team === p.team && !p.friendlyFire || s.systems.core < 0.09) return null;
        const ward = isAncient(s) && s.ancient;
        const emitter = ward ? s.ancient.emitterHealth : null;
        const F = tkViews();
        for (let j = 0; j < 4; j++) {
          const b = s.shieldBanks[j], r = TK_BANKS + j * 24;
          F[r / 8] = b.online ? 1 : 0;
          F[(r + 8) / 8] = b.energy;
          F[(r + 16) / 8] = emitter?.[j] ?? 1;
        }
        const kind = tickKernel.exports.tk_shield(
          s.px,
          s.py,
          s.x,
          s.y,
          s.angle,
          s.shieldRx,
          s.shieldRy,
          TK_BANKS,
          ward ? 1 : 0,
          p.x,
          p.y,
          p.r,
          ex,
          ey,
          t0,
          t1,
          TK_OUT
        );
        const v = tkViews(), o = TK_OUT / 8;
        tickCount("shield");
        if (!kind) return null;
        return kind === 2 ? { t: v[o], index: v[o + 1], innerWard: true } : { t: v[o], index: v[o + 1] };
      } catch (error) {
        return tickDecline(error, () => rayShieldJS(s, p, ex, ey, t0, t1));
      }
    }
    function rayShieldJS(s, p, ex, ey, t0 = 0, t1 = 1) {
      if (!s.shieldBanks || s.shield <= 0 || s.team === p.team && !p.friendlyFire || s.systems.core < 0.09) return null;
      const ca = Math.cos(s.angle), sa = Math.sin(s.angle), x0 = s.px + (s.x - s.px) * t0, y0 = s.py + (s.y - s.py) * t0, x1 = s.px + (s.x - s.px) * t1, y1 = s.py + (s.y - s.py) * t1;
      const rx = s.shieldRx + p.r, ry = s.shieldRy + p.r, u = ((p.x - x0) * ca + (p.y - y0) * sa) / rx, v = (-(p.x - x0) * sa + (p.y - y0) * ca) / ry, ue = ((ex - x1) * ca + (ey - y1) * sa) / rx, ve = (-(ex - x1) * sa + (ey - y1) * ca) / ry, dx = ue - u, dy = ve - v;
      const C = u * u + v * v - 1;
      if (C < -1e-5) {
        if (isAncient(s) && s.ancient) {
          const index2 = Math.floor((Math.atan2(v, u) + Math.PI / 4 + Math.PI * 2) / (Math.PI / 2)) % 4, b2 = s.shieldBanks[index2];
          if (b2.online && b2.energy > 0 && (s.ancient.emitterHealth?.[index2] ?? 1) >= 0.18) return { t: 0, index: index2, innerWard: true };
        }
        return null;
      }
      const A = dx * dx + dy * dy, B = u * dx + v * dy, D = B * B - A * C;
      if (A < 1e-16 || B >= 0 || D < 0) return null;
      const t = (-B - Math.sqrt(D)) / A;
      if (t < 0 || t > 1) return null;
      const index = Math.floor((Math.atan2(v + dy * t, u + dx * t) + Math.PI / 4 + Math.PI * 2) / (Math.PI / 2)) % 4, b = s.shieldBanks[index];
      return b.online && b.energy > 0 ? { t, index } : null;
    }
    function slabTrace(ax, ay, bx, by, left, top, right, bottom) {
      const dx = bx - ax, dy = by - ay;
      let lo = 0, hi = 1, nx = 0, ny = 0;
      if (Math.abs(dx) < 1e-12) {
        if (ax < left || ax > right) return null;
      } else {
        let a = (left - ax) / dx, b = (right - ax) / dx, n = -1;
        if (a > b) {
          [a, b] = [b, a];
          n = 1;
        }
        if (a > lo) {
          lo = a;
          nx = n;
          ny = 0;
        }
        hi = Math.min(hi, b);
      }
      if (Math.abs(dy) < 1e-12) {
        if (ay < top || ay > bottom) return null;
      } else {
        let a = (top - ay) / dy, b = (bottom - ay) / dy, n = -1;
        if (a > b) {
          [a, b] = [b, a];
          n = 1;
        }
        if (a > lo) {
          lo = a;
          nx = 0;
          ny = n;
        }
        hi = Math.min(hi, b);
      }
      if (lo > hi || hi < 0 || lo > 1) return null;
      if (!nx && !ny) {
        const d = Math.hypot(dx, dy) || 1;
        nx = -dx / d;
        ny = -dy / d;
      }
      return { t: Math.max(0, lo), exit: Math.min(1, hi), nx, ny };
    }
    function traceVoxelRows(v, ax, ay, bx, by, r, x0, x1, y0, y1) {
      const dx = bx - ax, dy = by - ay, flatX = Math.abs(dx) < 1e-12, flatY = Math.abs(dy) < 1e-12, clip = Math.max(Math.abs(ax), Math.abs(ay), Math.abs(bx), Math.abs(by), Math.abs(r)) < 2 ** 40;
      let best = null;
      for (let y = y0; y <= y1; y++) {
        let enter = 0, exit = 1, normal = 0;
        if (flatY) {
          if (ay < y - r || ay > y + 1 + r) continue;
        } else {
          enter = (y - r - ay) / dy;
          exit = (y + 1 + r - ay) / dy;
          normal = -1;
          if (enter > exit) {
            const tmp = enter;
            enter = exit;
            exit = tmp;
            normal = 1;
          }
        }
        if (enter > 1 || exit < 0 || enter > exit || best && Math.max(0, enter) >= best.t) continue;
        let left = x0, right = x1;
        if (clip) {
          const at = ax + dx * Math.max(0, enter), bt = ax + dx * Math.min(1, exit);
          left = Math.max(left, Math.floor(Math.min(at, bt) - r) - 1);
          right = Math.min(right, Math.floor(Math.max(at, bt) + r) + 1);
        }
        for (let x = left; x <= right; x++) {
          const z = v.top[x + y * v.nx];
          if (z < 0) continue;
          let lo = 0, hi = 1, nx = 0, ny = 0;
          if (flatX) {
            if (ax < x - r || ax > x + 1 + r) continue;
          } else {
            let a = (x - r - ax) / dx, b = (x + 1 + r - ax) / dx, n = -1;
            if (a > b) {
              const tmp = a;
              a = b;
              b = tmp;
              n = 1;
            }
            if (a > lo) {
              lo = a;
              nx = n;
            }
            hi = Math.min(hi, b);
          }
          if (enter > lo) {
            lo = enter;
            nx = 0;
            ny = normal;
          }
          hi = Math.min(hi, exit);
          if (lo > hi || hi < 0 || lo > 1) continue;
          const t = Math.max(0, lo);
          if (best && !(t < best.t)) continue;
          if (!nx && !ny) {
            const d = Math.hypot(dx, dy) || 1;
            nx = -dx / d;
            ny = -dy / d;
          }
          best = { t, exit: Math.min(1, hi), nx, ny, i: x + y * v.nx + z * v.plane, x, y, z };
        }
      }
      return best;
    }
    function traceHullWide(s, p, ex, ey, t0 = 0, t1 = 1) {
      const v = hullData(s);
      if (!tickEngineReady() || !Number.isInteger(v.nx) || !Number.isInteger(v.ny) || v.nx < 1 || v.ny < 1 || !(v.top instanceof Int8Array) || v.top.length < v.nx * v.ny)
        return traceHullWideJS(s, p, ex, ey, t0, t1);
      try {
        const cells = v.nx * v.ny;
        tkEnsure(TK_STAGE, cells);
        const g = tkU8(), top = v.top;
        g.set(cells === top.length ? top : top.subarray(0, cells), TK_STAGE);
        const hit = tickKernel.exports.tk_hulltrace(
          TK_STAGE,
          v.nx,
          v.ny,
          v.plane,
          v.cs,
          s.px ?? s.x,
          s.py ?? s.y,
          s.x,
          s.y,
          p.x,
          p.y,
          ex,
          ey,
          p.r || 0,
          s.angle,
          t0,
          t1,
          TK_OUT
        );
        const F = tkViews(), o = TK_OUT / 8;
        tickCount("hulltrace");
        if (!hit) return null;
        return { t: F[o], exit: F[o + 1], nx: F[o + 2], ny: F[o + 3], i: F[o + 4], x: F[o + 5], y: F[o + 6], z: F[o + 7] };
      } catch (error) {
        return tickDecline(error, () => traceHullWideJS(s, p, ex, ey, t0, t1));
      }
    }
    function traceHullWideJS(s, p, ex, ey, t0 = 0, t1 = 1) {
      const v = hullData(s), ca = Math.cos(s.angle), sa = Math.sin(s.angle), px = (s.px ?? s.x) + (s.x - (s.px ?? s.x)) * t0, py = (s.py ?? s.y) + (s.y - (s.py ?? s.y)) * t0, qx = (s.px ?? s.x) + (s.x - (s.px ?? s.x)) * t1, qy = (s.py ?? s.y) + (s.y - (s.py ?? s.y)) * t1;
      const ax = ((p.x - px) * ca + (p.y - py) * sa) / v.cs + v.nx / 2, ay = (-(p.x - px) * sa + (p.y - py) * ca) / v.cs + v.ny / 2, bx = ((ex - qx) * ca + (ey - qy) * sa) / v.cs + v.nx / 2, by = (-(ex - qx) * sa + (ey - qy) * ca) / v.cs + v.ny / 2, r = (p.r || 0) / v.cs;
      if (Math.max(ax, bx) + r < 0 || Math.min(ax, bx) - r > v.nx || Math.max(ay, by) + r < 0 || Math.min(ay, by) - r > v.ny) return null;
      const x0 = clamp(Math.floor(Math.min(ax, bx) - r), 0, v.nx - 1), x1 = clamp(Math.floor(Math.max(ax, bx) + r), 0, v.nx - 1), y0 = clamp(Math.floor(Math.min(ay, by) - r), 0, v.ny - 1), y1 = clamp(Math.floor(Math.max(ay, by) + r), 0, v.ny - 1);
      let best = null;
      if ((x1 - x0 + 1) * (y1 - y0 + 1) < 64) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const z = v.top[x + y * v.nx];
          if (z < 0) continue;
          const h = slabTrace(ax, ay, bx, by, x - r, y - r, x + 1 + r, y + 1 + r);
          if (h && (!best || h.t < best.t)) best = { ...h, i: x + y * v.nx + z * v.plane, x, y, z };
        }
      } else best = traceVoxelRows(v, ax, ay, bx, by, r, x0, x1, y0, y1);
      if (best) {
        const nx = best.nx, ny = best.ny;
        best.nx = nx * ca - ny * sa;
        best.ny = nx * sa + ny * ca;
      }
      return best;
    }
    function localSurfaceNormal(s, h, ivx, ivy) {
      const v = hullData(s);
      let nx = 0, ny = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (!dx && !dy) continue;
        const x = h.x + dx, y = h.y + dy;
        if (x < 0 || y < 0 || x >= v.nx || y >= v.ny || v.top[x + y * v.nx] < 0) {
          const w = 1 / (dx * dx + dy * dy);
          nx += dx * w;
          ny += dy * w;
        }
      }
      let d = Math.hypot(nx, ny);
      if (d < 0.1) return { nx: h.nx, ny: h.ny };
      nx /= d;
      ny /= d;
      const ca = Math.cos(s.angle), sa = Math.sin(s.angle), wx = nx * ca - ny * sa, wy = nx * sa + ny * ca;
      if (wx * ivx + wy * ivy > 0) return { nx: -wx, ny: -wy };
      return { nx: wx, ny: wy };
    }
    function finishDamage(s) {
      const entry = damageBatch.get(s);
      if (!entry) return;
      damageBatch.delete(s);
      resolveDamageBake(s);
      if (!s.alive) return;
      if (fleetWarfareEnabled && s.energyStores) for (const store of s.energyStores) {
        const kept = store.indices.filter((i) => hullData(s).mat[i]);
        store.energy *= store.indices.length ? kept.length / store.indices.length : 0;
        store.indices = kept;
      }
      const motion = catastropheEnabled || exoticsEnabled ? expansionMotion(s) : null;
      let connected = null;
      if (entry.removed) {
        connected = splitHull(s, entry.x, entry.y);
        combatStats.fracturePasses++;
      }
      refreshSystems(s);
      updateMassProperties(s);
      if (motion) inheritExpansionMotion(s, motion);
      if (catastropheEnabled && s.catastrophe) catastrophe.onDamage(s, { by: entry.by, sourceId: entry.sourceId ?? -1, cause: entry.cause || "component hit" });
      if (s.isWreck) {
        if (s.vox.count < 5 && !catastropheEnabled) s.life = 0;
        if (fleetWarfareEnabled && rigidEnabled) ensureRigid().ensure(s);
        return;
      }
      if (s.vox.count < Math.max(6, s.model.count * 0.03) || (!catastropheEnabled || gameEdition === "v3" && compactFighters && s.type === "fighter") && s.systems.core < 0.06) destroy(s, entry.by, fleetWarfareEnabled ? connected : null);
      else if (fleetWarfareEnabled && rigidEnabled) ensureRigid().ensure(s);
    }
    function flushDamage(applySet = null) {
      if (fleetTickOpen && !fleetDamageCommit) return;
      if (simulation.deferTopology && !applySet) return;
      if (applySet) {
        for (const s of applySet) finishDamage(s);
        return;
      }
      for (const s of [...damageBatch.keys()]) finishDamage(s);
    }
    function damageHull(s, wx, wy, energy, dx = 1, dy = 0, kind = "shell", by = -1, opts = {}) {
      const routedCommand = routeSimulationAction("damageHull", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => damageHull(...args));
        return 0;
      }
      if (!s.alive || s.warp > 0 || s.transit || !Number.isFinite(energy) || energy <= 0) return 0;
      if (sciFiEnabled && !opts.sciFiAdapted && opts.sourceId !== void 0 && by !== s.team && !s.isWreck) {
        ensureSciFiRuntime();
        const source = shipsById.get(opts.sourceId), point = { x: wx, y: wy };
        energy = sciFi.mitigate(s, kind, energy, point);
        sciFi.onHit({ kind, category: kind, amount: energy, source, owner: source, sourceId: opts.sourceId, target: s, body: s, point });
      }
      if (!s.isWreck) {
        s.lastDanger = sim;
        s.aiNext = 0;
      }
      if (!opts.bypassShield) energy = absorbShield(s, energy, kind, wx, wy, by);
      if (energy <= 0) return 0;
      if (cleanVisuals) {
        const prior = damageSamples.get(s);
        if (!prior || prior.tick !== tick) damageSamples.set(s, { tick, at: contactPresentationTime(), previousSprite: hullData(s).sprite, health: s.componentState?.health.slice() || [] });
        else prior.at = Math.max(prior.at, contactPresentationTime());
      }
      const v = editableHull(s), q = toHull(s, wx, wy), ca = Math.cos(s.angle), sa = Math.sin(s.angle), vl = Math.hypot(dx, dy) || 1, nx = (dx * ca + dy * sa) / vl, ny = (-dx * sa + dy * ca) / vl;
      const cut = kind === "cut", internal = kind === "internal", AP = !!opts.penetrating, reinforced = warshipCombat && !s.isWreck && s.model.componentVersion && !!Combat.hullFactors[s.type];
      let localRadius = clamp(1 + Math.sqrt(energy) * 0.13, 1.2, 8.5);
      if (s.model.componentVersion && (reinforced || kind === "glance" || internal)) localRadius = Math.max(0.75, localRadius * Components.widths[s.type] / (V2Assets.describe(s.model.blueprint.faction, s.type)?.nx || Components.widths[s.type]));
      const overmatch = gameEdition !== "v1" && !s.isWreck && !cut && energy >= s.d.hp * 0.5;
      let R = cut ? Math.max(0.7, energy / v.cs) : localRadius;
      if (overmatch) {
        const shockRadius = Math.max(localRadius, Math.min(Math.hypot(v.nx, v.ny), v.nx * 0.5 * Math.sqrt(energy / s.d.hp)));
        if (s.type === "fighter" || s.type === "bomber") {
          const t = kind === "glance" || internal ? 0 : clamp(energy / s.d.hp * 2 - 1, 0, 1), spread = t * t * (3 - 2 * t);
          R = spread === 1 ? shockRadius : localRadius + (shockRadius - localRadius) * spread;
        } else R = shockRadius;
      }
      const longitudinal = AP ? R * 1.6 : R, lateral = AP ? Math.max(0.72, R * 0.45) : R;
      const cx = q.x + (cut || internal ? 0 : nx * longitudinal * 0.42), cy = q.y + (cut || internal ? 0 : ny * longitudinal * 0.42), cz = Math.min(v.nz - 1.5, 1.5 + R * 0.3);
      const candidates = [], extent = Math.max(longitudinal, lateral), layered = fleetWarfareEnabled && !cut;
      let weights = 0;
      if (layered) {
        const wear = s.hullDamageRemainder || (s.hullDamageRemainder = new Float64Array(v.hp.length)), result = LayeredDamage.resolve(v, { x: q.x, y: q.y, dx: nx, dy: ny, energy, units: s.d.hp / s.model.totalHP, wear, allowed: opts.reactorCells, penetration: opts.penetration ?? (AP ? 2 : 0), mode: opts.materialMode || (opts.layerContact ? "contact" : internal ? "internal" : kind === "blast" ? "blast" : "ray"), maxColumns: kind === "collision" ? 2 : void 0, spall: opts.spall });
        for (const pair of result.losses) candidates.push(pair);
        if (opts.result) Object.assign(opts.result, result);
        fleetStats.hits++;
        fleetStats.absorbedEnergy += result.spent;
        fleetStats.spallEnergy += result.escaped;
        if (result.armor && result.residual <= 1e-8) fleetStats.armorStops++;
        if (result.residual > 1e-8 && result.losses.length) fleetStats.penetrations++;
      } else {
        for (let y = Math.max(0, Math.floor(cy - extent)); y < Math.min(v.ny, Math.ceil(cy + extent)); y++) for (let x = Math.max(0, Math.floor(cx - extent)); x < Math.min(v.nx, Math.ceil(cx + extent)); x++) {
          const rx = x + 0.5 - cx, ry = y + 0.5 - cy, along = rx * nx + ry * ny, across = -rx * ny + ry * nx;
          for (let z = 0; z < v.nz; z++) {
            const i = x + y * v.nx + z * v.plane;
            if (!v.mat[i] || opts.reactorCells && !opts.reactorCells.has(i)) continue;
            const d = cut ? (rx * rx + ry * ry) / (R * R) : along * along / (longitudinal * longitudinal) + across * across / (lateral * lateral) + ((z + 0.5 - cz) * 0.25 / R) ** 2;
            if (d > 1) continue;
            const w = (1 - d) * 0.85 + 0.15;
            candidates.push([i, w]);
            weights += w;
          }
        }
      }
      if (!candidates.length) return 0;
      const power = energy * (s.model.totalHP / s.d.hp) * (AP ? 2.35 : 1.6);
      let removed = 0, lostHP = 0;
      const residual = (reinforced || layered) && !cut ? s.hullDamageRemainder || (s.hullDamageRemainder = new Float64Array(v.hp.length)) : null;
      for (const [i, w] of candidates) {
        const material = v.mat[i], resist = (ARMOR_RESIST[material] || 1) * (reinforced ? Combat.casing(s.type, v.role[i]) : 1), loss = layered ? w : cut ? 255 : residual ? power * w / (weights || 1) / resist : Math.max(1, power * w / (weights || 1) / resist), old = v.hp[i];
        if (residual) {
          const wear = loss + residual[i], whole = Math.floor(wear + (layered ? 1e-9 : 0));
          residual[i] = whole >= old ? 0 : layered ? Math.max(0, wear - whole) : wear - whole;
          v.hp[i] = Math.max(0, old - whole);
        } else v.hp[i] = Math.max(0, Math.floor(old - loss));
        lostHP += old - v.hp[i];
        if (sciFiEnabled && old > v.hp[i]) {
          sciFi.controllers.sporehost.damageAnchors(s, i, old - v.hp[i]);
          sciFi.controllers.conclave.damageAnchors(s, i, old - v.hp[i]);
        }
        if (exoticsEnabled && old > v.hp[i]) exotic.damageAnchors(s, i, old - v.hp[i]);
        if (!v.hp[i]) {
          if (removed % 9 === 0) chipAt(s, v, i, wx, wy);
          removed++;
          V2Core.writableMaterial(v);
          v.mat[i] = 0;
        }
      }
      if (!lostHP) return 0;
      if (fleetWarfareEnabled) {
        v.version = (v.version || 0) + 1;
        componentHealthCache.delete(v);
        if (s.componentState) s.componentState.revision = -2;
      }
      if (layered) {
        const columns = new Set(candidates.map(([i]) => i % v.plane));
        for (const col of columns) {
          let z = v.nz - 1;
          while (z >= 0 && !v.mat[col + z * v.plane]) z--;
          v.top[col] = z;
        }
      } else {
        for (let y = Math.max(0, Math.floor(cy - extent)); y < Math.min(v.ny, Math.ceil(cy + extent)); y++) for (let x = Math.max(0, Math.floor(cx - extent)); x < Math.min(v.nx, Math.ceil(cx + extent)); x++) {
          const col = x + y * v.nx;
          let z = v.nz - 1;
          while (z >= 0 && !v.mat[col + z * v.plane]) z--;
          v.top[col] = z;
        }
      }
      v.dirty = true;
      destruction.removed += removed;
      destruction.impacts++;
      s.damageBy = by;
      s.lastFracture = sim;
      chronicleDamage(s, Math.min(s.hp, lostHP / s.model.totalHP * s.d.hp), by, opts.sourceId);
      s.hp = Math.max(0, s.hp - lostHP / s.model.totalHP * s.d.hp);
      s.damageSites.push({ x: (q.x - v.nx / 2) * v.cs, y: (q.y - v.ny / 2) * v.cs, t: sim, power: Math.min(1, energy / 400) });
      if (s.damageSites.length > 8) s.damageSites.shift();
      let batch = damageBatch.get(s);
      if (!batch) damageBatch.set(s, batch = { removed: 0, x: wx, y: wy, by });
      batch.removed += removed;
      batch.x = wx;
      batch.y = wy;
      batch.by = by;
      batch.sourceId = opts.sourceId ?? -1;
      batch.cause = opts.cause || kind;
      markDamagePending(s);
      recordImpactCommit({ kind: "hull", target: s, energy, weaponKind: kind, flags: opts.penetrating ? 2 : 0 });
      if (!opts.defer && !fleetTickOpen) finishDamage(s);
      return removed;
    }
    function nearestSolidPatch(s, lx, ly, radius) {
      const v = hullData(s), cx = lx / v.cs + v.nx / 2, cy = ly / v.cs + v.ny / 2, R = radius / v.cs;
      let result = null, best = R * R;
      for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(v.ny, Math.ceil(cy + R)); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(v.nx, Math.ceil(cx + R)); x++) {
        if (v.top[x + y * v.nx] < 0) continue;
        const dd = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
        if (dd < best) {
          best = dd;
          result = { x: (x + 0.5 - v.nx / 2) * v.cs, y: (y + 0.5 - v.ny / 2) * v.cs };
        }
      }
      return result;
    }
    function addHullEffect(s, p, x, y, budget = null) {
      if (!s.alive || !p.weapon || !p.weapon.corrode && !p.weapon.burn) return;
      const q = toHull(s, x, y), v = hullData(s), edge = nearestSolidPatch(s, (q.x - v.nx / 2) * v.cs, (q.y - v.ny / 2) * v.cs, v.cs * 8);
      if (!edge) return;
      s.dotHits = s.dotHits || [];
      const duration = p.weapon.corrode || p.weapon.burn;
      s.dotHits.push({ x: edge.x, y: edge.y, left: duration, next: sim + 0.7, damage: fleetWarfareEnabled ? Math.max(0, budget || 0) / Math.max(1, Math.ceil(duration / 0.75)) : p.damage * 0.09, ...fleetWarfareEnabled ? { remaining: Math.max(0, budget || 0), sourceId: p.source } : {}, by: p.team, kind: p.weapon.corrode ? "corrode" : "burn" });
      if (!fleetWarfareEnabled && s.dotHits.length > 4) s.dotHits.shift();
    }
    function updateHullEffects(s) {
      if (probeIsolation) return;
      if (!s.dotHits?.length) return;
      for (let i = s.dotHits.length - 1; i >= 0; i--) {
        const d = s.dotHits[i];
        d.left -= DT;
        if (d.left <= 0) {
          s.dotHits.splice(i, 1);
          continue;
        }
        if (sim < d.next) continue;
        d.next = sim + 0.75;
        const patch = nearestSolidPatch(s, d.x, d.y, hullData(s).cs * 4);
        if (!patch) {
          s.dotHits.splice(i, 1);
          continue;
        }
        d.x = patch.x;
        d.y = patch.y;
        const ca = Math.cos(s.angle), sa = Math.sin(s.angle), x = s.x + d.x * ca - d.y * sa, y = s.y + d.x * sa + d.y * ca;
        const amount = fleetWarfareEnabled && d.remaining !== void 0 ? Math.min(d.damage, d.remaining) : d.damage;
        if (d.remaining !== void 0) d.remaining = Math.max(0, d.remaining - amount);
        damageHull(s, x, y, amount, ca, sa, "internal", d.by, { bypassShield: true, defer: true, ...fleetWarfareEnabled ? { sourceId: d.sourceId } : {} });
        combatEffect("spark", x, y, 8, d.kind === "corrode" ? "#baf087" : "#eab46f");
      }
    }
    const roundPool = [];
    let roundPoolCreated = 0;
    let roundPoolReused = 0;
    let roundPoolCap = 4096;
    let roundsRetired = [];
    const ROUND_POOL_SCRUB = ["launchVx", "launchVy", "px", "py", "ivx", "ivy", "color", "weapon", "blastRadius", "pd", "hardpoint", "extraWeapon", "bioPrimer", "bioRupture", "cluster", "children", "bomblet", "fragment", "trail", "guided", "improvedSeeker", "seekerTarget", "targetId", "seekerAngle", "systemId", "path", "pathTick", "thrustSpeed", "relocks", "relockAt", "ramDrone", "biter", "ancientSpear", "siteSource", "noWarp", "warp", "transit", "complement", "originSystemId", "directHit", "factionKey", "fuzed", "released", "ruptureTriggered", "lastVelocityReason", "shardCount", "hitIds", "penLeft", "velocityEvents", "initialVx", "initialVy", "baseDamage", "fighterRound", "_gone", "_intercepted", "_goneTick", "_pdHP", "_pdX", "_pdY", "_pdVx", "_pdVy", "_pdTick", "_ramTick", "_ramX", "_ramY", "_ramVx", "_ramVy", "_biterTick", "_biterX", "_biterY", "_biterVx", "_biterVy", "_biterCos", "_biterSin", "_biterOrder", "_biterCellX", "_biterCellY", "veyraDisc", "orbitSide", "discTurn", "discFanLife", "discGuideLife", "exotic", "friendlyFire", "by", "sourceId", "sourceKind", "cause", "eventId", "energy", "life", "sciFi", "sciFiPayload", "sciFiGuide", "sporehost", "conclave"];
    class FleetRound {
      constructor() {
        this.x = void 0;
        this.y = void 0;
        this.vx = void 0;
        this.vy = void 0;
        this.team = void 0;
        this.source = void 0;
        this.damage = void 0;
        this.kind = void 0;
        this.age = void 0;
        this.fuse = void 0;
        this.maxAge = void 0;
        this._impactId = void 0;
        this._gen = void 0;
        this.launchVx = void 0;
        this.launchVy = void 0;
        this.px = void 0;
        this.py = void 0;
        this.ivx = void 0;
        this.ivy = void 0;
        this.color = void 0;
        this.weapon = void 0;
        this.blastRadius = void 0;
        this.pd = void 0;
        this.hardpoint = void 0;
        this.extraWeapon = void 0;
        this.bioPrimer = void 0;
        this.bioRupture = void 0;
        this.cluster = void 0;
        this.children = void 0;
        this.bomblet = void 0;
        this.fragment = void 0;
        this.trail = void 0;
        this.guided = void 0;
        this.improvedSeeker = void 0;
        this.seekerTarget = void 0;
        this.targetId = void 0;
        this.seekerAngle = void 0;
        this.systemId = void 0;
        this.path = void 0;
        this.pathTick = void 0;
        this.thrustSpeed = void 0;
        this.relocks = void 0;
        this.relockAt = void 0;
        this.ramDrone = void 0;
        this.biter = void 0;
        this.ancientSpear = void 0;
        this.siteSource = void 0;
        this.noWarp = void 0;
        this.warp = void 0;
        this.transit = void 0;
        this.complement = void 0;
        this.originSystemId = void 0;
        this.directHit = void 0;
        this.factionKey = void 0;
        this.fuzed = void 0;
        this.released = void 0;
        this.ruptureTriggered = void 0;
        this.lastVelocityReason = void 0;
        this.shardCount = void 0;
        this.hitIds = void 0;
        this.penLeft = void 0;
        this.velocityEvents = void 0;
        this.initialVx = void 0;
        this.initialVy = void 0;
        this.baseDamage = void 0;
        this.fighterRound = void 0;
        this._gone = void 0;
        this._intercepted = void 0;
        this._goneTick = void 0;
        this._pdHP = void 0;
        this._pdX = void 0;
        this._pdY = void 0;
        this._pdVx = void 0;
        this._pdVy = void 0;
        this._pdTick = void 0;
        this._ramTick = void 0;
        this._ramX = void 0;
        this._ramY = void 0;
        this._ramVx = void 0;
        this._ramVy = void 0;
        this._biterTick = void 0;
        this._biterX = void 0;
        this._biterY = void 0;
        this._biterVx = void 0;
        this._biterVy = void 0;
        this._biterCos = void 0;
        this._biterSin = void 0;
        this._biterOrder = void 0;
        this._biterCellX = void 0;
        this._biterCellY = void 0;
        this.veyraDisc = void 0;
        this.orbitSide = void 0;
        this.discTurn = void 0;
        this.discFanLife = void 0;
        this.discGuideLife = void 0;
        this.exotic = void 0;
        this.friendlyFire = void 0;
        this.by = void 0;
        this.sourceId = void 0;
        this.sourceKind = void 0;
        this.cause = void 0;
        this.eventId = void 0;
        this.energy = void 0;
        this.life = void 0;
        this.sciFi = void 0;
        this.sciFiPayload = void 0;
        this.sciFiGuide = void 0;
        this.sporehost = void 0;
        this.conclave = void 0;
        this.physical = void 0;
        this.mass = void 0;
        this.bounces = void 0;
        this.gravetide = void 0;
      }
    }
    function scrubPooledRound(q) {
      if (fleetWarfareEnabled) q.gravetide = void 0;
      for (let i = 0; i < ROUND_POOL_SCRUB.length; i++) q[ROUND_POOL_SCRUB[i]] = void 0;
      q.physical = false;
      q.mass = 0;
      q.bounces = 0;
      return q;
    }
    function pooledRound(fields2) {
      if (!roundPool.length) {
        roundPoolCreated++;
        if (!fleetWarfareEnabled) return fields2;
        const q2 = new FleetRound();
        for (const k in fields2) q2[k] = fields2[k];
        return q2;
      }
      roundPoolReused++;
      const q = scrubPooledRound(roundPool.pop());
      q._gen = (q._gen || 0) + 1;
      for (const k in fields2) q[k] = fields2[k];
      return q;
    }
    function initRound(p) {
      if (p.physical) return p;
      p.physical = true;
      if (p._impactId === void 0) p._impactId = nextImpactProjId++;
      p.weapon = p.weapon || WEAPONS[p.factionKey] || { shield: 1, penetration: p.kind === "fort" ? 0.25 : 0.2, ricochet: p.kind === "round" || p.kind === "shell", shards: 0 };
      p.penLeft = p.weapon.penetration || 0;
      p.bounces = p.bounces || 0;
      p.hitIds = [];
      p.shardCount = p.weapon.shards || 0;
      p.velocityEvents = 0;
      p.initialVx = p.vx;
      p.initialVy = p.vy;
      p.damage = Math.max(0, p.damage || 0);
      if (fleetWarfareEnabled && !p.fragment && !p.bomblet && !p.eventId && p.sourceKind !== "wreck") p.damage *= FleetBalance.damageScale(p.kind, shipsById.get(p.source)?.type);
      p.baseDamage = p.damage;
      p.r = p.r || 1.5;
      if (rigidEnabled) {
        const emitter = shipsById.get(p.source), v = emitter ? expansionPointVelocity(emitter, p) : { x: 0, y: 0 };
        p.launchVx = v.x;
        p.launchVy = v.y;
        p.mass = fleetWarfareEnabled ? FleetBalance.projectileMass(p.kind, p.mass) : p.mass || Math.max(4e-3, p.damage / Math.max(80, Math.hypot(p.vx - v.x, p.vy - v.y)) * 0.6);
      } else p.mass = p.mass || Math.max(4e-3, p.damage / Math.max(80, Math.hypot(p.vx, p.vy)) * 0.6);
      return p;
    }
    function changeFlight(p, vx, vy, why) {
      p.vx = vx;
      p.vy = vy;
      p.ivx = vx;
      p.ivy = vy;
      p.velocityEvents++;
      p.lastVelocityReason = why;
    }
    function emitFragments(p, x, y, axis, fan = Math.PI * 0.8) {
      let amount = p.shardCount || 0;
      if (!amount || p.fragment) return;
      const already = fleetWarfareEnabled ? 0 : rounds.reduce((n, r) => n + (r.fragment && !r._gone && !r._intercepted ? 1 : 0), 0);
      if (!fleetWarfareEnabled) amount = Math.min(amount, 96 - already);
      p.shardCount = 0;
      for (let i = 0; i < amount; i++) {
        const a = axis + ((i + 0.5) / amount - 0.5) * fan, velocity = Math.max(pacedShotSpeed(150, "fragment"), Math.hypot(p.vx, p.vy) * 0.5), vx = Math.cos(a) * velocity, vy = Math.sin(a) * velocity;
        const q = pooledRound({ x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 3, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: p.team, source: p.source, damage: p.baseDamage * 0.06, r: 0.7, kind: "fragment", color: p.color || "#dbc69b", trail: 4, fragment: true, fuse: Infinity, age: 0, maxAge: 2.8, weapon: { shield: 0.5, penetration: 0, ricochet: false, shards: 0 } });
        initRound(q);
        rounds.push(q);
        combatStats.spall++;
      }
    }
    function blastLineClear(x, y, ex, ey, ignoreStatic = null) {
      for (const a of rg.near((x + ex) / 2, (y + ey) / 2, Math.hypot(ex - x, ey - y) / 2 + 2, blastLineScratch)) {
        if (a === ignoreStatic) continue;
        if (segCircle(x, y, ex, ey, a.x, a.y, a.r) < 0.985) return false;
      }
      return true;
    }
    function detonate(p, ignoreStatic = null) {
      if (fleetWarfareEnabled) return detonateFleetProjectile(p, ignoreStatic);
      impactCurPhase = 1;
      impactCurProj = p;
      blastBiters(p, ignoreStatic);
      if (p.ramDrone) recordRamImpact(p);
      releaseSubmunitions(p);
      const radius = p.kind === "fort" ? 135 : p.blastRadius || p.weapon?.splash || 0;
      blast(p.x, p.y, Math.max(12, Math.min(55, radius * 0.42)), p.team);
      combatEffect("shock", p.x, p.y, Math.max(14, radius), p.color || "#eaca9a");
      combatStats.explosions++;
      emitFragments(p, p.x, p.y, Math.atan2(p.vy, p.vx), Math.PI * 1.8);
      if (!radius) return;
      for (const s of sg.near(p.x, p.y, radius + MAX_R + 20, [])) {
        if (!s.alive || s.transit || s.warp > 0 || s.team === p.team || s.id === p.directHit) continue;
        const dd = Math.hypot(s.x - p.x, s.y - p.y);
        if (dd > s.r + radius) continue;
        const v = hullData(s), q = toHull(s, p.x, p.y);
        let best = Infinity, ix = -1;
        for (let i = 0; i < v.top.length; i++) {
          if (v.top[i] < 0) continue;
          const x = i % v.nx + 0.5, y = Math.floor(i / v.nx) + 0.5, d = (x - q.x) ** 2 + (y - q.y) ** 2;
          if (d < best) {
            best = d;
            ix = i;
          }
        }
        const distance = Math.sqrt(best) * v.cs;
        if (ix < 0 || distance >= radius) continue;
        const w = hullWorld(s, ix % v.nx + 0.5, Math.floor(ix / v.nx) + 0.5);
        if (!blastLineClear(p.x, p.y, w.x, w.y)) continue;
        const f = (1 - distance / radius) ** 2, energy = p.damage * 0.48 * f, remaining = absorbShield(s, energy, p.kind, p.x, p.y, p.team);
        if (remaining > 0) damageHull(s, w.x, w.y, remaining, w.x - p.x, w.y - p.y, "blast", p.team, { defer: true, bypassShield: true, sourceId: p.source });
        const len = dd || 1, J = energy * 0.08;
        impactImpulse(s, w.x, w.y, (s.x - p.x) / len * J, (s.y - p.y) / len * J);
      }
      impactCurPhase = 0;
    }
    function emitFleetFragments(p, budget, body = null) {
      const count = p.fragment ? 0 : p.shardCount || 0;
      if (!count || budget <= 0) return;
      const old = p.baseDamage, start = rounds.length;
      p.baseDamage = budget / (count * 0.06);
      emitFragments(p, p.x, p.y, Math.atan2(p.vy, p.vx), Math.PI * 1.8);
      p.baseDamage = old;
      if (body) {
        let x = 0, y = 0;
        for (let i = start; i < rounds.length; i++) {
          x += rounds[i].mass * rounds[i].vx;
          y += rounds[i].mass * rounds[i].vy;
        }
        impactImpulse(body, p.x, p.y, -x, -y);
      }
    }
    function impactFleetProjectile(p, s, h) {
      if (p.improvedSeeker) wingUpgradeStats.seekerHits++;
      if (p.ramDrone) recordRamImpact(p);
      primerInteraction(p, s);
      const point = hullWorld(s, h.x + 0.5, h.y + 0.5), motion = expansionPointVelocity(s, point), rvx = p.vx - motion.x, rvy = p.vy - motion.y, speed = Math.hypot(rvx, rvy) || 1, normal = localSurfaceNormal(s, h, rvx, rvy), cos = clamp(-(rvx * normal.nx + rvy * normal.ny) / speed, 0, 1), material = hullData(s).mat[h.i], incoming = p.damage, weapon = p.weapon;
      if (weapon.ricochet && material === VX.ARMOR && cos < 0.27 && p.bounces < 1 && p.penLeft < 2.5) {
        const dot = rvx * normal.nx + rvy * normal.ny, nx = (rvx - 2 * dot * normal.nx) * 0.68 + motion.x, ny = (rvy - 2 * dot * normal.ny) * 0.68 + motion.y;
        damageHull(s, point.x, point.y, incoming * (1 - 0.68 * 0.68), rvx, rvy, "glance", p.team, { defer: true, bypassShield: true, layerContact: true, spall: false, sourceId: p.source });
        impactImpulse(s, point.x, point.y, (p.vx - nx) * p.mass, (p.vy - ny) * p.mass);
        changeFlight(p, nx, ny, "layered armor ricochet");
        p.damage = incoming * 0.68 * 0.68;
        p.bounces++;
        p.x += normal.nx * (p.r + 0.01);
        p.y += normal.ny * (p.r + 0.01);
        combatStats.ricochets++;
        combatEffect("spark", point.x, point.y, 12, "#e8c68d");
        return true;
      }
      const explosive = p.blastRadius || p.kind === "fort" || p.kind === "flak", shrapnel = !explosive && !p.fragment && p.shardCount ? incoming * 0.15 : 0, chemical = !p.fragment && (weapon.corrode || weapon.burn) ? incoming * 0.12 : 0, direct = explosive ? (incoming - chemical) * 0.35 : incoming - shrapnel - chemical, result = {};
      damageHull(s, point.x, point.y, direct, rvx, rvy, p.kind, p.by ?? p.team, { defer: true, bypassShield: true, layerContact: true, penetration: p.penLeft, spall: !explosive && !p.fragment, sourceId: p.sourceId ?? p.source, cause: p.cause || p.kind, result });
      const residual = Math.max(0, result.residual || 0);
      addHullEffect(s, p, point.x, point.y, chemical);
      if (sciFiEnabled && p.sciFi) sciFiProjectileHit(p, s, h, false);
      p.directHit = s.id;
      combatEffect("spark", point.x, point.y, Math.min(20, 4 + Math.sqrt(incoming) * 0.6), material === VX.ARMOR ? "#e4bd83" : p.color || "#e9d6a5");
      if (hitEffects.length) {
        const e = hitEffects[hitEffects.length - 1];
        e.material = material;
        e.penetrating = residual > 1e-8;
      }
      audioHit(Math.min(24, Math.sqrt(incoming)), point.x, point.y, s.factionKey, residual > 1e-8 ? "penetration" : material === VX.ARMOR ? "armor" : "structure");
      if (explosive) {
        impactImpulse(s, point.x, point.y, p.vx * p.mass, p.vy * p.mass);
        p.damage = incoming - chemical - direct + residual;
        detonateFleetProjectile(p);
        return false;
      }
      if (residual > 1e-8) {
        const factor = Math.sqrt(Math.min(1, residual / Math.max(1e-8, incoming))), nx = motion.x + rvx * factor, ny = motion.y + rvy * factor;
        impactImpulse(s, point.x, point.y, (p.vx - nx) * p.mass, (p.vy - ny) * p.mass);
        changeFlight(p, nx, ny, "layered material penetration");
        p.damage = residual;
        p.penLeft = Math.max(0, p.penLeft - (material === VX.ARMOR ? 0.18 : 0.04));
        const length = Math.hypot(p.vx, p.vy) || 1;
        p.x += p.vx / length * 1e-3;
        p.y += p.vy / length * 1e-3;
        combatStats.penetrations++;
        if (shrapnel) emitFleetFragments(p, shrapnel, s);
        return true;
      }
      impactImpulse(s, point.x, point.y, p.vx * p.mass, p.vy * p.mass);
      if (shrapnel) emitFleetFragments(p, shrapnel, s);
      return false;
    }
    function fleetBlastClear(x, y, point, target, ignoreStatic) {
      if (!blastLineClear(x, y, point.x, point.y, ignoreStatic)) return false;
      const distance = Math.hypot(point.x - x, point.y - y), mx = (x + point.x) / 2, my = (y + point.y) / 2;
      for (const list of [sg.near(mx, my, distance * 0.5 + MAX_R, []), debrisGrid.near(mx, my, distance * 0.5 + MAX_R, [])]) for (const cover of list) {
        if (cover === target || !cover.alive || cover.transit || cover.warp > 0) continue;
        const hit = traceHullWide(cover, { x, y, r: 0 }, point.x, point.y, 1, 1);
        if (hit && hit.t < 0.99999) return false;
      }
      return true;
    }
    function detonateFleetProjectile(p, ignoreStatic = null) {
      impactCurPhase = 1;
      impactCurProj = p;
      if (p.ramDrone) recordRamImpact(p);
      const incoming = Math.max(0, p.damage), radius = p.kind === "fort" ? 135 : p.blastRadius || p.weapon?.splash || 0, body = shipsById.get(p.directHit), cluster = p.cluster && !p.released && (p.children || 0) > 0 ? incoming * 0.45 : 0, fragments = !p.fragment && p.shardCount ? incoming * 0.2 : 0;
      if (cluster) {
        const old = p.damage;
        p.damage = cluster / (p.children * 0.105);
        releaseSubmunitions(p);
        p.damage = old;
      }
      if (fragments) emitFleetFragments(p, fragments, body?.alive ? body : null);
      const budget = Math.max(0, incoming - cluster - fragments);
      fleetStats.blastEnergy += budget;
      blast(p.x, p.y, Math.max(12, Math.min(48, radius * 0.34)), p.team);
      combatEffect("shock", p.x, p.y, Math.max(14, radius), p.color || "#eaca9a");
      combatStats.explosions++;
      if (radius > 0 && budget > 0) {
        const victims = [];
        let weights = 0;
        for (const list of [sg.near(p.x, p.y, radius + MAX_R + 20, []), debrisGrid.near(p.x, p.y, radius + MAX_R + 20, [])]) for (const s of list) {
          if (!s.alive || s.transit || s.warp > 0 || s.team === p.team) continue;
          const dd = Math.hypot(s.x - p.x, s.y - p.y);
          if (dd > s.r + radius) continue;
          const v = hullData(s), q = toHull(s, p.x, p.y);
          let best = Infinity, index = -1;
          for (let i = 0; i < v.top.length; i++) if (v.top[i] >= 0) {
            const d = (i % v.nx + 0.5 - q.x) ** 2 + (Math.floor(i / v.nx) + 0.5 - q.y) ** 2;
            if (d < best) {
              best = d;
              index = i;
            }
          }
          const distance = Math.sqrt(best) * v.cs;
          if (index < 0 || distance >= radius) continue;
          const point = hullWorld(s, index % v.nx + 0.5, Math.floor(index / v.nx) + 0.5);
          if (!fleetBlastClear(p.x, p.y, point, s, ignoreStatic)) continue;
          const weight = (1 - distance / radius) ** 2;
          weights += weight;
          victims.push({ s, point, weight, dd });
        }
        for (const b of biterGrid.near(p.x, p.y, radius + 2, [])) if (b.team !== p.team && !b._gone && !b._intercepted) {
          const distance = Math.hypot(b.x - p.x, b.y - p.y);
          if (distance < radius + BITER.block * 0.5 && blastLineClear(p.x, p.y, b.x, b.y, ignoreStatic)) {
            const weight = Math.max(0, 1 - distance / radius) ** 2;
            weights += weight;
            victims.push({ b, weight });
          }
        }
        for (const target of victims) {
          const energy = budget * target.weight / Math.max(1, weights);
          fleetStats.blastAllocated += energy;
          if (target.b) {
            damageBiter(target.b, energy);
            continue;
          }
          const { s, point, dd } = target, remaining = absorbShield(s, energy, p.kind, p.x, p.y, p.team);
          if (remaining > 0) damageHull(s, point.x, point.y, remaining, point.x - p.x, point.y - p.y, "blast", p.team, { defer: true, bypassShield: true, sourceId: p.source });
          const length = dd || 1, impulse = energy * 0.08;
          impactImpulse(s, point.x, point.y, (s.x - p.x) / length * impulse, (s.y - p.y) / length * impulse);
        }
      }
      impactCurPhase = 0;
    }
    function setFleetStance(team, value) {
      const routedCommand = routeSimulationAction("setFleetStance", arguments);
      if (routedCommand) return routedCommand;
      if (!fleetWarfareEnabled) throw Error("Fleet Warfare is not active.");
      fleetPlanner.setStance(team, value);
      fleetStances = fleetPlanner.stances();
      return fleetStances;
    }
    function impactProjectile(p, s, h) {
      if (p.exotic && exoticsEnabled) {
        const q = hullWorld(s, h.x + 0.5, h.y + 0.5);
        exotic.onProjectileHit(p, { body: s, kind: s.isWreck ? "wreck" : "hull", x: q.x, y: q.y, cell: h.i, partIndex: s.model.partAt?.[h.i % (s.model.plane || s.model.nx * s.model.ny)] ?? -1 });
        return false;
      }
      if (fleetWarfareEnabled) return impactFleetProjectile(p, s, h);
      if (p.improvedSeeker) wingUpgradeStats.seekerHits++;
      if (p.ramDrone) recordRamImpact(p);
      primerInteraction(p, s);
      const physical = catastropheEnabled || exoticsEnabled, contactPoint = physical ? hullWorld(s, h.x + 0.5, h.y + 0.5) : null, contactVelocity = physical ? expansionPointVelocity(s, contactPoint) : { x: s.vx, y: s.vy }, rvx = p.vx - contactVelocity.x, rvy = p.vy - contactVelocity.y, speed = Math.hypot(rvx, rvy) || 1, n = localSurfaceNormal(s, h, rvx, rvy), cos = clamp(-(rvx * n.nx + rvy * n.ny) / speed, 0, 1), v = hullData(s), material = v.mat[h.i], weapon = p.weapon;
      const solidContact = gameEdition !== "v1" || p.improvedSeeker || p.ramDrone ? hullWorld(s, h.x + 0.5, h.y + 0.5) : null;
      const mx = solidContact ? solidContact.x : p.x, my = solidContact ? solidContact.y : p.y;
      const ricochet = weapon.ricochet && material === VX.ARMOR && cos < 0.27 && p.bounces < 1 && p.penLeft < 2.5;
      if (ricochet) {
        const dot = rvx * n.nx + rvy * n.ny, newX = (rvx - 2 * dot * n.nx) * 0.66 + contactVelocity.x, newY = (rvy - 2 * dot * n.ny) * 0.66 + contactVelocity.y;
        const gx = gameEdition !== "v1" ? mx : p.x, gy = gameEdition !== "v1" ? my : p.y;
        damageHull(s, gx, gy, p.damage * 0.12, p.vx, p.vy, "glance", p.team, { defer: true, bypassShield: true });
        impactImpulse(s, gx, gy, (p.vx - newX) * p.mass, (p.vy - newY) * p.mass);
        changeFlight(p, newX, newY, "armor ricochet");
        p.damage *= 0.5;
        p.bounces++;
        p.x += n.nx * (p.r + 1);
        p.y += n.ny * (p.r + 1);
        p.penLeft = 0;
        combatStats.ricochets++;
        combatEffect("spark", p.x, p.y, 19, "#f4db94");
        return true;
      }
      const armor = ARMOR_RESIST[material] || 1, effective = p.damage * (material === VX.ARMOR ? 0.45 + 0.55 * cos : 1), penetrating = p.penLeft >= armor;
      damageHull(s, mx, my, effective, p.vx, p.vy, p.kind, p.by ?? p.team, { defer: true, bypassShield: true, penetrating, sourceId: p.sourceId ?? p.source, cause: p.cause || p.kind });
      const momentum = p.mass * speed * (penetrating ? 0.38 : 1), ux = rvx / speed, uy = rvy / speed;
      let penetrationVelocity = null;
      if (physical) {
        const survives = penetrating && !p.blastRadius && p.kind !== "fort" && p.kind !== "flak" && p.damage * 0.58 > 5 && p.penLeft - armor / Math.max(0.4, cos) >= 0;
        if (survives) {
          const c = Math.cos(s.angle), a = Math.sin(s.angle), cx = s.x + c * (s.comX || 0) - a * (s.comY || 0), cy = s.y + a * (s.comX || 0) + c * (s.comY || 0), cross = (mx - cx) * uy - (my - cy) * ux, mp = Math.max(1e-12, p.mass), mass = Math.max(physicalFloor(s, 0.08), s.bodyMass || s.d?.mass || 10), inertia = Math.max(physicalFloor(s, 0.04), s.bodyInertia || mass * s.r * s.r * 0.35), impulse = 0.16 * speed / (1 / mp + 1 / mass + cross * cross / inertia);
          penetrationVelocity = { x: p.vx - ux * impulse / mp, y: p.vy - uy * impulse / mp };
          impactImpulse(s, mx, my, ux * impulse, uy * impulse);
        } else impactImpulse(s, mx, my, p.vx * p.mass, p.vy * p.mass);
      } else impactImpulse(s, mx, my, ux * momentum, uy * momentum);
      addHullEffect(s, p, mx, my);
      if (sciFiEnabled && p.sciFi) sciFiProjectileHit(p, s, h, false);
      p.directHit = s.id;
      combatEffect("spark", mx, my, p.damage > 150 ? 24 : 8, p.color || "#f1cf9a");
      if (p.blastRadius || p.kind === "fort" || p.kind === "flak") {
        detonate(p);
        return false;
      }
      if (penetrating) {
        p.penLeft -= armor / Math.max(0.4, cos);
        p.damage *= 0.58;
        const velocityFactor = 0.84;
        changeFlight(p, penetrationVelocity ? penetrationVelocity.x : s.vx + rvx * velocityFactor, penetrationVelocity ? penetrationVelocity.y : s.vy + rvy * velocityFactor, "armor penetration");
        const exitStep = Math.max(0.05, p.r * 0.12);
        p.x += ux * exitStep;
        p.y += uy * exitStep;
        combatStats.penetrations++;
        if (!p.hitIds.includes(s.id)) {
          p.hitIds.push(s.id);
          emitFragments(p, p.x, p.y, Math.atan2(p.vy, p.vx), 0.6);
        }
        return p.damage > 5 && p.penLeft >= 0;
      }
      if (p.shardCount) emitFragments(p, mx, my, Math.atan2(p.vy, p.vx), Math.PI * 0.95);
      return false;
    }
    let nextImpactProjId = 1;
    let impactTickOpen = false;
    let impactCurPhase = 0;
    let impactCurProc = -1;
    let impactCurContact = 0;
    let impactSeq = 0;
    let impactCurProj = null;
    let impactTickEvents = [];
    let impactPrevTickEvents = [];
    let impactPending = [];
    let impactInspect = [];
    let impactStragglers = [];
    let impactStragglerTotal = 0;
    let impactCurSeg = { start: 0, end: 0, left: 0 };
    let impactBufferCap = 65536;
    const impactApplied = /* @__PURE__ */ new Map();
    const impactViolations = [];
    const impactStats = { ticks: 0, produced: 0, committed: 0, dropped: 0, duplicates: 0, overflows: 0, replays: 0, recommits: 0, chunks: 0, unordered: 0 };
    const familyCommits = {};
    function impactEventKey(ev) {
      return ev.worldEpoch + ":" + ev.tick + ":" + ev.processingOrdinal + ":" + ev.contactOrdinal + ":" + ev.phase + ":" + ev.seq;
    }
    function impactBeginTick() {
      if (impactTickOpen || impactTickEvents.length) impactEndTick();
      impactTickOpen = true;
      impactCurPhase = 0;
      impactCurProc = -1;
      impactCurContact = 0;
      impactCurProj = null;
      impactCurSeg = { start: 0, end: 0, left: 0 };
      impactTickEvents = [];
      for (const [k, t] of impactApplied) if (t < tick - 1) impactApplied.delete(k);
      impactStats.ticks++;
    }
    function impactNoteProjectile(p, ord) {
      if (p._impactId === void 0) p._impactId = nextImpactProjId++;
      impactCurProj = p;
      impactCurProc = ord;
      impactCurContact = 0;
      impactCurSeg = { start: 0, end: 0, left: 0 };
    }
    function impactNoteContact(c, elapsed, left, used) {
      impactCurContact = c;
      impactCurSeg = { start: elapsed - used, end: elapsed, left };
    }
    function impactDrainChunk() {
      const n = Math.min(impactBufferCap, impactPending.length);
      for (let i = 0; i < n; i++) impactPending.pop();
      impactStats.committed += n;
      impactStats.chunks++;
    }
    function recordStraggler(ev, proj) {
      const key = impactEventKey(ev);
      if (impactApplied.has(key)) {
        impactStats.duplicates++;
        return;
      }
      impactApplied.set(key, ev.tick);
      impactStragglers.push(ev);
      impactStragglerTotal++;
      while (impactStragglers.length > 1e3) impactStragglers.shift();
      impactStats.produced++;
      impactStats.committed++;
      const fam = familyOf(proj);
      familyCommits[fam] = (familyCommits[fam] || 0) + 1;
    }
    function recordImpactCommit(f) {
      const proj = impactTickOpen ? impactCurProj : null, tgt = f.target || null;
      const ev = { worldEpoch: simulation.epoch, tick, phase: impactTickOpen ? impactCurPhase : 7, processingOrdinal: impactTickOpen ? impactCurProc : -1, contactOrdinal: impactCurContact, seq: impactSeq++, projectileId: proj ? proj._impactId ?? -1 : -1, projectileGeneration: proj ? proj._gen || 0 : 0, candidateId: tgt ? tgt.id ?? -1 : -1, candidateGeneration: tgt ? tgt._gen || 0 : 0, hullRevision: tgt ? tgt.vox ? tgt.vox.version || 0 : -1 : -1, shieldRevision: tgt ? tgt.shieldRev || 0 : 0, segmentStart: impactCurSeg.start, segmentEnd: impactCurSeg.end, remainingDt: impactCurSeg.left, timeOfImpact: impactCurSeg.end, weaponKind: f.weaponKind || "shell", energy: f.energy || 0, flags: f.flags || 0, kind: f.kind || "hull" };
      if (!impactTickOpen) {
        recordStraggler(ev, proj);
        return;
      }
      const key = impactEventKey(ev);
      if (impactApplied.has(key)) {
        impactStats.duplicates++;
        return;
      }
      impactApplied.set(key, ev.tick);
      impactTickEvents.push(ev);
      impactPending.push(ev);
      impactStats.produced++;
      const fam = familyOf(proj);
      familyCommits[fam] = (familyCommits[fam] || 0) + 1;
      if (impactPending.length >= impactBufferCap) {
        impactStats.overflows++;
        impactDrainChunk();
      }
    }
    function impactEndTick() {
      while (impactPending.length) impactDrainChunk();
      let prev = null;
      for (const ev of impactTickEvents) {
        const k = [ev.worldEpoch, ev.tick, ev.processingOrdinal, ev.contactOrdinal, ev.phase, ev.seq];
        if (prev) {
          for (let i = 0; i < k.length; i++) {
            if (k[i] > prev[i]) break;
            if (k[i] < prev[i]) {
              impactStats.unordered++;
              if (impactViolations.length < 16) impactViolations.push({ tick, prev: prev.slice(), k: k.slice() });
              break;
            }
          }
        }
        prev = k;
      }
      impactPrevTickEvents = impactTickEvents;
      for (const ev of impactTickEvents) impactInspect.push(ev);
      while (impactInspect.length > 4e3) impactInspect.shift();
      impactTickEvents = [];
      impactTickOpen = false;
    }
    function impactCheck() {
      let ordered = true, prev = null;
      for (const ev of impactInspect) {
        const k = [ev.worldEpoch, ev.tick, ev.processingOrdinal, ev.contactOrdinal, ev.phase, ev.seq];
        if (prev) {
          for (let i = 0; i < k.length; i++) {
            if (k[i] > prev[i]) break;
            if (k[i] < prev[i]) {
              ordered = false;
              break;
            }
          }
        }
        if (!ordered) break;
        prev = k;
      }
      let stragglerOrdered = true, sprev = null;
      for (const ev of impactStragglers) {
        const k = [ev.worldEpoch, ev.tick, ev.seq];
        if (sprev && (k[0] < sprev[0] || k[0] === sprev[0] && k[1] < sprev[1] || k[0] === sprev[0] && k[1] === sprev[1] && k[2] < sprev[2])) {
          stragglerOrdered = false;
          break;
        }
        sprev = k;
      }
      return { ticks: impactStats.ticks, produced: impactStats.produced, committed: impactStats.committed, dropped: impactStats.dropped, duplicates: impactStats.duplicates, overflows: impactStats.overflows, replays: impactStats.replays, recommits: impactStats.recommits, chunks: impactStats.chunks, unordered: impactStats.unordered, ordered: ordered && stragglerOrdered, stragglers: impactStragglerTotal, window: impactInspect.length, applied: impactApplied.size, violations: impactViolations.slice(-8), families: { ...familyCommits } };
    }
    function replayImpactTick() {
      let fresh = 0;
      for (const ev of impactPrevTickEvents) {
        const key = impactEventKey(ev);
        if (!impactApplied.has(key)) {
          impactApplied.set(key, ev.tick);
          fresh++;
          impactStats.committed++;
          impactStats.recommits++;
        }
      }
      impactStats.replays++;
      return { replayed: impactPrevTickEvents.length, fresh, dropped: 0, produced: impactStats.produced, committed: impactStats.committed };
    }
    const PLAIN_IMPACT_KINDS = /* @__PURE__ */ new Set(["round", "shell", "cannon", "autocannon", "fragment"]);
    let gpuImpactsEnabled = false;
    const WEAPON_FAMILY_STATUS = { plain: "candidate", shield: "reference", hull: "reference", penetration: "reference", pd: "reference", seeker: "reference", biter: "reference", drone: "reference", special: "reference", beam: "reference", other: "reference" };
    const gpuImpacts = { parityChecks: 0, parityMismatches: 0, validated: 0, committed: 0, discarded: 0, kernelCalls: 0, fallbacks: 0, paritySkipped: 0 };
    const gpuShadowShipGrid = new Grid(220);
    const gpuShadowRockGrid = new Grid(360);
    const gpuShadowWreckGrid = new Grid(220);
    const gpuShadowShots = [];
    const gpuShadowShipList = [];
    const gpuShadowRockList = [];
    const gpuShadowWreckList = [];
    const gpuShadowShipHits = [];
    const gpuShadowRockHits = [];
    const gpuShadowWreckHits = [];
    let gpuShadowShipReach = 0;
    let gpuShadowRockReach = 0;
    let gpuShadowWreckReach = 0;
    let gpuShadowCensus = 0;
    let gpuShadowExhaustiveSweep = false;
    function gpuImpactsShadowScene() {
      const shots = gpuShadowShots;
      shots.length = 0;
      for (let i = rounds.length - 1; i >= 0; i--) {
        const p = rounds[i];
        if (p._intercepted || p._gone) continue;
        initRound(p);
        if (!isPlainBallistic(p) || !p.physical) continue;
        shots.push(p);
      }
      const shipsIn = gpuShadowShipList;
      shipsIn.length = 0;
      let shipR = 0;
      for (const s of ships) {
        if (!s || !s.alive || s.warp > 0 || s.transit) continue;
        shipsIn.push(s);
        if (s.r > shipR) shipR = s.r;
      }
      const rocksIn = gpuShadowRockList;
      rocksIn.length = 0;
      let rockR = 0;
      for (const a of statics) {
        if (!a || a.x === void 0) continue;
        rocksIn.push(a);
        if (a.r > rockR) rockR = a.r;
      }
      const wrecksIn = gpuShadowWreckList;
      wrecksIn.length = 0;
      let wreckR = 0;
      for (const f of wrecks) {
        if (!f || !f.alive || f.age < 0.1) continue;
        wrecksIn.push(f);
        if (f.r > wreckR) wreckR = f.r;
      }
      gpuShadowShipGrid.build(shipsIn);
      gpuShadowRockGrid.build(rocksIn);
      gpuShadowWreckGrid.build(wrecksIn);
      gpuShadowShipReach = shipR * 1.25 + 8;
      gpuShadowRockReach = rockR;
      gpuShadowWreckReach = wreckR + 8;
      gpuShadowCensus = shipsIn.length + rocksIn.length + wrecksIn.length;
      return shots;
    }
    let gpuLifecycleEnabled = false;
    const gpuLifecycle = { calls: 0, synced: 0, killed: 0, dropped: 0, fallbacks: 0 };
    function setGpuLifecycle(on) {
      gpuLifecycleEnabled = on === true;
      if (gpuLifecycleEnabled) {
        gpuImpactsEnabled = true;
        WEAPON_FAMILY_STATUS.plain = "lifecycle-gpu";
      } else WEAPON_FAMILY_STATUS.plain = gpuImpactsEnabled ? "candidate-gpu" : "candidate";
      return gpuLifecycleEnabled;
    }
    function gpuLifecycleAvailable() {
      return gpuLifecycleEnabled && !!(simulation.engine && simulation.engine.ready && typeof simulation.engine.roundsLifecycle === "function");
    }
    function setGpuImpactsCandidates(on) {
      if (on === void 0) return gpuImpactsEnabled;
      gpuImpactsEnabled = on === true;
      if (!gpuLifecycleEnabled) WEAPON_FAMILY_STATUS.plain = gpuImpactsEnabled ? "candidate-gpu" : "candidate";
      return gpuImpactsEnabled;
    }
    function gpuImpactsAvailable() {
      return gpuImpactsEnabled && !!(simulation.engine && simulation.engine.ready && typeof simulation.engine.impactsCandidates === "function");
    }
    const ballisticScratch = [];
    const ballisticScratch2 = [];
    const ballisticScratch3 = [];
    const ballisticParity = { checks: 0, mismatches: 0, skipped: 0, sweeps: 0 };
    function isPlainBallistic(p) {
      return !!p && PLAIN_IMPACT_KINDS.has(p.kind || "shell") && !p.blastRadius && !p.improvedSeeker && !p.ramDrone && !p.biter && !p.pd && p.kind !== "fort" && p.kind !== "flak";
    }
    function familyOf(p) {
      if (!p || typeof p !== "object") return "other";
      if (p.pd) return "pd";
      if (p.biter) return "biter";
      if (p.ramDrone) return "drone";
      if (p.improvedSeeker || p.guided) return "seeker";
      const k = p.kind || "shell";
      if (p.blastRadius || k === "fort" || k === "flak" || k === "thermal" || k === "blast" || k === "nuke" || String(k).startsWith("ancient")) return "special";
      if (PLAIN_IMPACT_KINDS.has(k)) return "plain";
      return "hull";
    }
    function ballisticPlainCandidate(p, ex, ey, t0, t1) {
      const out = [], mx = (p.x + ex) / 2, my = (p.y + ey) / 2, travel = Math.hypot(ex - p.x, ey - p.y);
      for (const a of rg.near(mx, my, travel / 2 + p.r + 2, ballisticScratch)) {
        if (a.station && a.id === p.siteSource) continue;
        const t = segCircle(p.x, p.y, ex, ey, a.x, a.y, a.r + p.r);
        if (t <= 1) out.push({ t, obj: a, contact: null, shieldHit: false, rock: true });
      }
      for (const s of sg.near(mx, my, travel / 2 + MAX_R * 1.3 + 24, ballisticScratch2)) {
        if (!s.alive || p.sourceKind !== "wreck" && s.id === p.source || s.warp > 0 || s.transit) continue;
        if (Math.hypot(s.x - mx, s.y - my) > s.r * 1.25 + travel / 2 + p.r + 8) continue;
        const sh = rayShield(s, p, ex, ey, t0, t1);
        if (sh) out.push({ t: sh.t, obj: s, contact: sh, shieldHit: true, rock: false });
        const h = traceHullWide(s, p, ex, ey, t0, t1);
        if (h) out.push({ t: h.t, obj: s, contact: h, shieldHit: false, rock: false });
      }
      for (const f of debrisGrid.near(mx, my, travel / 2 + MAX_R + 80, ballisticScratch3)) {
        if (!f.alive || p.sourceKind === "wreck" && f.id === p.source || f.age < 0.1 || Math.hypot(f.x - mx, f.y - my) > f.r + travel / 2 + p.r + 8) continue;
        const h = traceHullWide(f, p, ex, ey, t0, t1);
        if (h) out.push({ t: h.t, obj: f, contact: h, shieldHit: false, rock: false });
      }
      return out;
    }
    function referenceShipBest(p, ex, ey, t0, t1) {
      const mx = (p.x + ex) / 2, my = (p.y + ey) / 2, travel = Math.hypot(ex - p.x, ey - p.y);
      let best = 1.000001, obj = null, contact = null, shieldHit = false;
      for (const s of sg.near(mx, my, travel / 2 + MAX_R * 1.3 + 24, ballisticScratch2)) {
        if (!s.alive || p.sourceKind !== "wreck" && s.id === p.source || s.warp > 0 || s.transit) continue;
        if (Math.hypot(s.x - mx, s.y - my) > s.r * 1.25 + travel / 2 + p.r + 8) continue;
        const sh = rayShield(s, p, ex, ey, t0, t1);
        if (sh && sh.t < best) {
          best = sh.t;
          obj = s;
          contact = sh;
          shieldHit = true;
        }
        const h = traceHullWide(s, p, ex, ey, t0, t1);
        if (h && h.t < best) {
          best = h.t;
          obj = s;
          contact = h;
          shieldHit = false;
        }
      }
      return { best, obj, contact, shieldHit };
    }
    function ballisticSweep() {
      let checks = 0, mismatches = 0, skipped = 0, deterministic = 0, compared = 0;
      const notes = [];
      const left = DT, flat = (c) => c.map((e) => [e.t, e.obj ? e.obj.id ?? -1 : -1, e.shieldHit ? 1 : 0, e.rock ? 1 : 0, e.contact ? e.contact.index ?? e.contact.i ?? -1 : -1]);
      for (const p of rounds) {
        if (p._gone || p._intercepted) continue;
        if (!isPlainBallistic(p)) continue;
        if (!p.physical) {
          skipped++;
          continue;
        }
        const ex = p.x + p.vx * left, ey = p.y + p.vy * left;
        const c1 = ballisticPlainCandidate(p, ex, ey, 0, 1), c2 = ballisticPlainCandidate(p, ex, ey, 0, 1);
        if (JSON.stringify(flat(c1)) === JSON.stringify(flat(c2))) deterministic++;
        const ref = referenceShipBest(p, ex, ey, 0, 1);
        let cb = 1.000001, co = null, cs = false;
        for (const c of c1) {
          if (c.rock || c.obj.isWreck) continue;
          if (c.t < cb) {
            cb = c.t;
            co = c.obj;
            cs = c.shieldHit;
          }
        }
        checks++;
        const sameBest = ref.obj === null && co === null || ref.obj !== null && co !== null && ref.obj.id === co.id && Math.abs(ref.best - cb) < 1e-9 && ref.shieldHit === cs;
        if (!sameBest) {
          mismatches++;
          if (notes.length < 6) notes.push({ px: Math.round(p.x), kind: p.kind, refId: ref.obj ? ref.obj.id : -1, refT: ref.best, candId: co ? co.id : -1, candT: cb });
        }
        compared++;
      }
      ballisticParity.checks += checks;
      ballisticParity.mismatches += mismatches;
      ballisticParity.skipped += skipped;
      ballisticParity.sweeps++;
      return { checks, mismatches, skipped, deterministic, compared, notes };
    }
    const topoCache = /* @__PURE__ */ new WeakMap();
    const topoStats = { hits: 0, misses: 0, recomputes: 0, compared: 0, identical: 0 };
    const bakeState = /* @__PURE__ */ new WeakMap();
    const bakeStats = { marked: 0, resolved: 0, queued: 0, maxQueued: 0, maxWaitTicks: 0 };
    const topoBakeBudget = { maxVolumes: 64, maxCells: 1 << 20 };
    function setTopoBakeBudget(patch) {
      const old = { ...topoBakeBudget };
      if (patch) {
        for (const k of ["maxVolumes", "maxCells"]) if (Number.isFinite(patch[k]) && patch[k] > 0) topoBakeBudget[k] = Math.floor(patch[k]);
      }
      return old;
    }
    let gpuTopologyEnabled = false;
    function setGpuTopology(on) {
      if (on === void 0) return gpuTopologyEnabled;
      gpuTopologyEnabled = on === true;
      return gpuTopologyEnabled;
    }
    function gpuTopologyAvailable(engine) {
      return gpuTopologyEnabled && !!engine?.ready && typeof engine.components === "function";
    }
    function gpuTopologyStatus() {
      return { mode: gpuTopologyEnabled ? "candidate-gpu" : "reference", enabled: gpuTopologyEnabled, available: gpuTopologyAvailable(simulation.engine), requiresComputeTick: true, budget: { ...topoBakeBudget }, queue: { queued: bakeStats.queued, maxQueued: bakeStats.maxQueued, maxWaitTicks: bakeStats.maxWaitTicks } };
    }
    function cachedGridComponents(s) {
      const v = s.vox;
      if (!v) return null;
      const count = v.count == null ? -1 : v.count;
      const e = topoCache.get(v);
      if (e && e.version === (v.version || 0) && e.count === count && e.nx === v.nx && e.ny === v.ny && e.nz === v.nz) {
        topoStats.hits++;
        return e.groups;
      }
      topoStats.misses++;
      const groups2 = gridComponents(v.mat, v.nx, v.ny, v.nz);
      topoCache.set(v, { version: v.version || 0, count, nx: v.nx, ny: v.ny, nz: v.nz, groups: groups2 });
      topoStats.recomputes++;
      return groups2;
    }
    function markDamagePending(s) {
      const v = s.vox;
      bakeState.set(s, { pending: true, rev: v ? v.version || 0 : -1, sprite: v ? v.sprite || null : null, at: sim });
      bakeStats.marked++;
    }
    function resolveDamageBake(s) {
      const b = bakeState.get(s);
      if (b && b.pending) {
        b.pending = false;
        bakeStats.resolved++;
      }
    }
    function topologyCheck() {
      let compared = 0, identical = 0, gpuCompared = 0;
      const notes = [];
      for (const s of ships) {
        if (compared >= 8) break;
        if (!s.alive || !s.vox || s.transit) continue;
        const v = s.vox, a = cachedGridComponents(s), b = gridComponents(v.mat, v.nx, v.ny, v.nz);
        const norm = (g) => g.map((c) => c.slice().sort((x, y) => x - y)).sort((p, q) => (p[0] ?? -1) - (q[0] ?? -1));
        topoStats.compared++;
        if (JSON.stringify(norm(a)) === JSON.stringify(norm(b))) {
          identical++;
          topoStats.identical++;
        } else if (notes.length < 8) notes.push(s.id);
        compared++;
      }
      if (gpuTopologyAvailable(simulation.engine)) {
        gpuCompared = compared;
      }
      let pending2 = 0;
      for (const s of ships) {
        if (!s.alive) continue;
        const st = bakeState.get(s);
        if (st && st.pending) pending2++;
      }
      return { compared, identical, notes, pendingNow: pending2, marked: bakeStats.marked, resolved: bakeStats.resolved, queue: { queued: bakeStats.queued, maxQueued: bakeStats.maxQueued, maxWaitTicks: bakeStats.maxWaitTicks }, cache: { ...topoStats }, gpuCompared, engineReady: !!(simulation.engine && simulation.engine.ready), gpuTopology: gpuTopologyStatus() };
    }
    function gpuImpactsHullBounds(s) {
      const v = hullData(s);
      let hd = 0;
      if (v && Number.isFinite(v.nx) && Number.isFinite(v.cs) && v.cs > 0) hd = Math.hypot(v.nx, v.ny || 0) * v.cs / 2;
      let shieldMax = 0;
      if (s.shieldRx > 0 || s.shieldRy > 0) shieldMax = Math.max(Number(s.shieldRx) || 0, Number(s.shieldRy) || 0);
      return { bound0: Math.max(shieldMax, hd), shieldMax };
    }
    function gpuImpactsPack() {
      const segs = [], segU = [], idx = [];
      for (let i = rounds.length - 1; i >= 0; i--) {
        const p = rounds[i];
        if (p._intercepted || p._gone) continue;
        initRound(p);
        if (!isPlainBallistic(p) || !p.physical) continue;
        idx.push(p);
        const ord = rounds.length - 1 - i;
        segs.push(p.x, p.y, p.x + p.vx * DT, p.y + p.vy * DT, p.r, 0, 0, 0);
        segU.push(ord, 0, p.source | 0, p.sourceKind === "wreck" ? 1 : 0, p.siteSource == null ? -1 : p.siteSource | 0, 0, 0, 0);
      }
      const tf = [], tu = [], slots = [];
      for (const a of statics) {
        if (!a || a.x === void 0) continue;
        tf.push(a.x, a.y, a.r, 0, a.x, a.y, a.r, 4294967295);
        tu.push(a.id | 0, 0, 0, 1 | 2 | (a.station ? 16 : 0), a.alive ? 1 : 0, a.id | 0, 0, 0);
        slots.push({ tgt: a, rock: true, ship: false, debris: false });
      }
      for (const s of ships) {
        if (!s || !s.alive || s.warp > 0 || s.transit) continue;
        const b = gpuImpactsHullBounds(s), rev = s.vox ? s.vox.version || 0 : -1;
        tf.push(s.x, s.y, b.bound0, b.shieldMax, s.x, s.y, b.bound0, rev);
        tu.push(s.id | 0, (s._gen || 0) | 0, rev, 1 | 4, 1, s.id | 0, 0, 0);
        slots.push({ tgt: s, rock: false, ship: true, debris: false });
      }
      for (const f of wrecks) {
        if (!f || !f.alive || f.age < 0.1) continue;
        const v = hullData(f);
        let hd = f.r || 0;
        if (v && Number.isFinite(v.nx) && Number.isFinite(v.cs) && v.cs > 0) hd = Math.max(hd, Math.hypot(v.nx, v.ny || 0) * v.cs / 2);
        const rev = f.vox ? f.vox.version || 0 : -1;
        tf.push(f.x, f.y, hd, 0, f.x, f.y, hd, rev);
        tu.push(f.id | 0, (f._gen || 0) | 0, rev, 1 | 8 | 32, 1, f.id | 0, f.source | 0, 0);
        slots.push({ tgt: f, rock: false, ship: false, debris: true });
      }
      return { segF: new Float32Array(segs), segU: new Uint32Array(segU), tgtF: new Float32Array(tf), tgtU: new Uint32Array(tu), idx, slots };
    }
    function gpuImpactsValidate(rec, slotMap) {
      const slot = rec.slot | 0, slotE = slotMap[slot];
      if (!slotE) return null;
      const o = slotE.tgt;
      if (!o || o.alive === false) return null;
      if ((o.id | 0) !== (rec.id | 0)) return null;
      if (((o._gen || 0) | 0) !== (rec.gen | 0)) return null;
      if (!slotE.rock) {
        const rev = o.vox ? o.vox.version || 0 : -1;
        if (rev !== (rec.rev | 0)) return null;
      }
      return slotE;
    }
    async function gpuImpactsShadow() {
      if (!gpuImpactsAvailable()) throw new Error("GPU candidates unavailable.");
      const eng = simulation.engine, pack = gpuImpactsPack();
      if (!pack.idx.length) return { segments: 0, records: 0, validated: 0, discarded: 0, overflows: 0 };
      const res = await eng.impactsCandidates(pack.segF, pack.segU, pack.tgtF, pack.tgtU, { chunkRecords: Math.max(64, impactBufferCap * 8) });
      const stride = 8;
      let validated = 0, discarded = 0;
      for (let r = 0; r < res.total; r++) {
        const o = r * stride;
        const rec = { proc: res.records[o], contact: res.records[o + 1], slot: res.records[o + 2], flags: res.records[o + 4], id: res.records[o + 5], gen: res.records[o + 6], rev: res.records[o + 7] };
        const sl = gpuImpactsValidate(rec, pack.slots);
        if (!sl) {
          discarded++;
          impactStats.dropped++;
          continue;
        }
        validated++;
      }
      gpuImpacts.committed += validated;
      gpuImpacts.discarded += discarded;
      return { segments: pack.idx.length, records: res.total, validated, discarded, overflows: res.overflows };
    }
    let gpuLifecycleInFlight = false;
    let gpuPdEnabled = false;
    const gpuPd = { parityChecks: 0, parityMismatches: 0, validated: 0, committed: 0, discarded: 0, kernelCalls: 0, fallbacks: 0 };
    function setGpuPd(on) {
      if (on === void 0) return gpuPdEnabled;
      gpuPdEnabled = on === true;
      WEAPON_FAMILY_STATUS.pd = gpuPdEnabled ? "candidate-gpu" : "reference";
      return gpuPdEnabled;
    }
    function gpuPdAvailable() {
      return gpuPdEnabled && !!(simulation.engine && simulation.engine.ready && typeof simulation.engine.pdIntercepts === "function");
    }
    const _pdF32 = new ArrayBuffer(4);
    const _pdF = new Float32Array(_pdF32);
    const _pdU = new Uint32Array(_pdF32);
    function gpuPdPackFor(p, elapsed, left, ord, contact) {
      const ex = p.x + p.vx * left, ey = p.y + p.vy * left;
      const segF = new Float32Array(8), segU = new Uint32Array(8);
      segF[0] = p.x;
      segF[1] = p.y;
      segF[2] = ex;
      segF[3] = ey;
      segF[4] = p.r;
      segF[5] = 0;
      segF[6] = 0;
      segF[7] = 0;
      segU[0] = ord;
      segU[1] = contact;
      segU[2] = p.team | 0;
      segU[3] = p.source | 0;
      segU[4] = tick | 0;
      _pdF[0] = elapsed;
      segU[5] = _pdU[0];
      _pdF[0] = left;
      segU[6] = _pdU[0];
      segU[7] = 0;
      return { segF, segU, ex, ey };
    }
    function gpuPdTargetsPack(elapsed) {
      const tf = [], tu = [], slots = [];
      for (const q of terranTargets) {
        if (!q || q.team === void 0) continue;
        const gone = (q._gone ? 1 : 0) | (q._intercepted ? 2 : 0);
        const x0 = (q._pdX ?? q.x) + (q._pdVx ?? q.vx ?? 0) * elapsed, y0 = (q._pdY ?? q.y) + (q._pdVy ?? q.vy ?? 0) * elapsed;
        tf.push(x0, y0, q._pdVx ?? q.vx ?? 0, q._pdVy ?? q.vy ?? 0, x0, y0, q._pdVx ?? q.vx ?? 0, q._pdVy ?? q.vy ?? 0);
        _pdF[0] = q.r || 0;
        const rBits = _pdU[0];
        _pdF[0] = q._pdHP ?? -1;
        const hpBits = _pdU[0];
        tu.push(q.id | 0, (q._gen || 0) | 0, rBits, q.team | 0, gone, q._pdTick | 0, hpBits, 0);
        slots.push(q);
      }
      return { tgtF: new Float32Array(tf), tgtU: new Uint32Array(tu), slots };
    }
    async function gpuPdShadow() {
      if (!gpuPdAvailable()) throw new Error("GPU PD candidates unavailable.");
      const eng = simulation.engine;
      let checked = 0, matched = 0, discarded = 0, segments = 0;
      for (const p of rounds) {
        if (!p.pd || p._gone || p._intercepted) continue;
        segments++;
      }
      if (!segments) return { segments: 0, records: 0, validated: 0, discarded: 0, overflows: 0 };
      const left = DT, elapsed = 0;
      let ord = 0;
      let recs = [], counts = [];
      for (const p of rounds) {
        if (!p.pd || p._gone || p._intercepted) continue;
        const pack = gpuPdPackFor(p, elapsed, left, ord, 0);
        ord++;
        const tg = gpuPdTargetsPack(elapsed);
        if (!tg.slots.length) continue;
        const res = await eng.pdIntercepts(pack.segF, pack.segU, tg.tgtF, tg.tgtU, { chunkRecords: Math.max(64, impactBufferCap * 8) });
        const ref = interceptCandidate(p, pack.ex, pack.ey, elapsed, left);
        for (let r = 0; r < res.total; r++) {
          const o = r * 8, slot = res.records[o + 2] | 0, sl = tg.slots[slot];
          checked++;
          gpuPd.parityChecks++;
          if (!sl || sl._gone || sl._intercepted || sl.team === p.team || sl._pdTick !== tick) {
            discarded++;
            gpuPd.discarded++;
            impactStats.dropped++;
            continue;
          }
          const gotId = res.records[o + 5] | 0, gotGen = res.records[o + 6] | 0;
          if ((sl.id | 0) !== gotId || ((sl._gen || 0) | 0) !== gotGen) {
            discarded++;
            gpuPd.discarded++;
            impactStats.dropped++;
            continue;
          }
          const x0 = sl._pdX + sl._pdVx * elapsed, y0 = sl._pdY + sl._pdVy * elapsed, x1 = x0 + sl._pdVx * left, y1 = y0 + sl._pdVy * left;
          const t = segCircle(p.x - x0, p.y - y0, pack.ex - x1, pack.ey - y1, 0, 0, p.r + sl.r + 1.5);
          if (!(t <= 1)) {
            gpuPd.parityMismatches++;
            discarded++;
            gpuPd.discarded++;
            impactStats.dropped++;
            continue;
          }
          const refOk = ref && ref.q === sl && Math.abs(ref.t - t) < 1e-6;
          if (refOk) {
            matched++;
            gpuPd.validated++;
          } else {
            gpuPd.parityMismatches++;
            discarded++;
            gpuPd.discarded++;
            impactStats.dropped++;
          }
        }
        if (res.total === 0 && ref) {
          gpuPd.parityMismatches++;
        }
        recs.push(res.total);
        counts.push(res.counts[0] | 0);
      }
      gpuPd.committed += matched;
      gpuPd.discarded += 0;
      gpuPd.kernelCalls += ord;
      return { segments: ord, records: recs.reduce((a, b) => a + b, 0), validated: matched, discarded, overflows: 0 };
    }
    let gpuBlastEnabled = false;
    const gpuBlast = { parityChecks: 0, parityMismatches: 0, validated: 0, committed: 0, discarded: 0, kernelCalls: 0, fallbacks: 0 };
    function setGpuBlast(on) {
      if (on === void 0) return gpuBlastEnabled;
      gpuBlastEnabled = on === true;
      WEAPON_FAMILY_STATUS.special = gpuBlastEnabled ? "candidate-gpu" : "reference";
      return gpuBlastEnabled;
    }
    function gpuBlastAvailable() {
      return gpuBlastEnabled && !!(simulation.engine && simulation.engine.ready && typeof simulation.engine.blastCandidates === "function");
    }
    function gpuBlastRadiusOf(p) {
      return p.kind === "fort" ? 135 : p.blastRadius || p.weapon?.splash || 0;
    }
    function gpuBlastPack() {
      const segF = [], segU = [], idx = [];
      for (let i = rounds.length - 1; i >= 0; i--) {
        const p = rounds[i];
        if (p._gone || p._intercepted) continue;
        const radius = gpuBlastRadiusOf(p);
        if (!radius) continue;
        const ord = rounds.length - 1 - i;
        segF.push(p.x, p.y, radius, 0, p.x, p.y, radius, 0);
        segU.push(ord, 0, p.team | 0, p.id | 0, p.directHit == null ? -1 : p.directHit | 0, 0, 0, 0);
        idx.push(p);
      }
      const tf = [], tu = [], slots = [];
      for (const s of ships) {
        if (!s || !s.alive || s.warp > 0 || s.transit) continue;
        const rev = s.vox ? s.vox.version || 0 : -1;
        tf.push(s.x, s.y, s.r, 0, s.x, s.y, s.r, s.team | 0);
        tu.push(s.id | 0, (s._gen || 0) | 0, rev, 4, s.alive ? 1 : 0, s.id | 0, (s.warp > 0 ? 2 : 0) | (s.transit ? 1 : 0), 0);
        slots.push(s);
      }
      return { segF: new Float32Array(segF), segU: new Uint32Array(segU), tgtF: new Float32Array(tf), tgtU: new Uint32Array(tu), idx, slots };
    }
    function gpuBlastValidate(rec, slotMap, p) {
      const slot = rec.slot | 0, slotE = slotMap[slot];
      if (!slotE) return null;
      const o = slotE;
      if (!o || !o.alive || o.warp > 0 || o.transit) return null;
      if ((o.id | 0) !== (rec.id | 0)) return null;
      if (((o._gen || 0) | 0) !== (rec.gen | 0)) return null;
      const rev = o.vox ? o.vox.version || 0 : -1;
      if (rev !== (rec.rev | 0)) return null;
      if (o.team === p.team || o.id === p.directHit) return null;
      return o;
    }
    function gpuBlastReference(p) {
      const radius = gpuBlastRadiusOf(p);
      if (!radius) return [];
      const out = [];
      for (const s of ships) {
        if (!s.alive || s.transit || s.warp > 0 || s.team === p.team || s.id === p.directHit) continue;
        const dd = Math.hypot(s.x - p.x, s.y - p.y);
        if (dd > s.r + radius) continue;
        out.push(s);
      }
      return out;
    }
    async function gpuBlastShadow() {
      if (!gpuBlastAvailable()) throw new Error("GPU blast candidates unavailable.");
      const eng = simulation.engine, pack = gpuBlastPack();
      if (!pack.idx.length) return { segments: 0, records: 0, validated: 0, discarded: 0, overflows: 0 };
      const res = await eng.blastCandidates(pack.segF, pack.segU, pack.tgtF, pack.tgtU, { chunkRecords: Math.max(64, impactBufferCap * 8) });
      const stride = 8;
      let validated = 0, discarded = 0;
      for (let r = 0; r < res.total; r++) {
        const o = r * stride;
        const p = pack.idx[res.records[o] | 0] ?? null;
        const rec = { slot: res.records[o + 2], flags: res.records[o + 4], id: res.records[o + 5], gen: res.records[o + 6], rev: res.records[o + 7] };
        if (!p) {
          discarded++;
          gpuBlast.discarded++;
          impactStats.dropped++;
          continue;
        }
        const sl = gpuBlastValidate(rec, pack.slots, p);
        if (!sl) {
          discarded++;
          gpuBlast.discarded++;
          impactStats.dropped++;
          continue;
        }
        const dd = Math.hypot(sl.x - p.x, sl.y - p.y), radius = gpuBlastRadiusOf(p);
        if (!(dd <= sl.r + radius)) {
          gpuBlast.parityMismatches++;
          discarded++;
          gpuBlast.discarded++;
          impactStats.dropped++;
          continue;
        }
        validated++;
        gpuBlast.validated++;
      }
      gpuBlast.committed += validated;
      gpuBlast.kernelCalls++;
      return { segments: pack.idx.length, records: res.total, validated, discarded, overflows: res.overflows };
    }
    let gpuBeamEnabled = false;
    const gpuBeam = { parityChecks: 0, parityMismatches: 0, validated: 0, committed: 0, discarded: 0, kernelCalls: 0, fallbacks: 0 };
    function setGpuBeam(on) {
      if (on === void 0) return gpuBeamEnabled;
      gpuBeamEnabled = on === true;
      if (gpuBeamEnabled) gpuBeamLastShots = [];
      WEAPON_FAMILY_STATUS.beam = gpuBeamEnabled ? "candidate-gpu" : "reference";
      return gpuBeamEnabled;
    }
    function gpuBeamAvailable() {
      return gpuBeamEnabled && !!(simulation.engine && simulation.engine.ready && typeof simulation.engine.beamCandidates === "function");
    }
    function gpuBeamPack(shots) {
      const segF = [], segU = [], idx = [];
      for (let s = 0; s < shots.length; s++) {
        const b = shots[s];
        segF.push(b.x, b.y, b.ex, b.ey, b.r, 0, 0, 0);
        segU.push(s, 0, 0, b.selfId | 0, 0, 0, 0, 0);
        idx.push(b);
      }
      const tf = [], tu = [], slots = [];
      for (const a of statics) {
        if (!a || a.x === void 0) continue;
        tf.push(a.x, a.y, a.r, 0, a.x, a.y, a.r, 4294967295);
        tu.push(a.id | 0, 0, 0, 1 | 2 | (a.station ? 16 : 0), a.alive ? 1 : 0, a.id | 0, 0, 0);
        slots.push({ tgt: a, rock: true, ship: false, debris: false });
      }
      for (const s of ships) {
        if (!s || !s.alive || s.warp > 0 || s.transit) continue;
        const bb = gpuImpactsHullBounds(s), rev = s.vox ? s.vox.version || 0 : -1;
        tf.push(s.x, s.y, bb.bound0, bb.shieldMax, s.x, s.y, bb.bound0, rev);
        tu.push(s.id | 0, (s._gen || 0) | 0, rev, 1 | 4, 1, s.id | 0, 0, 0);
        slots.push({ tgt: s, rock: false, ship: true, debris: false });
      }
      for (const f of wrecks) {
        if (!f || !f.alive || f.age < 0.1) continue;
        const v = hullData(f);
        let hd = f.r || 0;
        if (v && Number.isFinite(v.nx) && Number.isFinite(v.cs) && v.cs > 0) hd = Math.max(hd, Math.hypot(v.nx, v.ny || 0) * v.cs / 2);
        const rev = f.vox ? f.vox.version || 0 : -1;
        tf.push(f.x, f.y, hd, 0, f.x, f.y, hd, rev);
        tu.push(f.id | 0, (f._gen || 0) | 0, rev, 1 | 8 | 32, 1, f.id | 0, f.source | 0, 0);
        slots.push({ tgt: f, rock: false, ship: false, debris: true });
      }
      return { segF: new Float32Array(segF), segU: new Uint32Array(segU), tgtF: new Float32Array(tf), tgtU: new Uint32Array(tu), idx, slots };
    }
    function gpuBeamBoundHit(b, o) {
      return segCircle(b.x, b.y, b.ex, b.ey, o.x, o.y, (o.__beamBound ?? 0) + b.r + 12) <= 1;
    }
    function gpuBeamReference(b) {
      const out = [];
      for (const a of statics) {
        a.__beamBound = a.r;
        if (gpuBeamBoundHit(b, a)) out.push(a);
        delete a.__beamBound;
      }
      for (const s of ships) {
        if (!s || !s.alive || s.warp > 0 || s.transit || s.id === b.selfId) continue;
        const bb = gpuImpactsHullBounds(s);
        s.__beamBound = bb.bound0;
        if (gpuBeamBoundHit(b, s)) out.push(s);
        delete s.__beamBound;
      }
      for (const f of wrecks) {
        if (!f || !f.alive || f.age < 0.1) continue;
        const v = hullData(f);
        let hd = f.r || 0;
        if (v && Number.isFinite(v.nx) && Number.isFinite(v.cs) && v.cs > 0) hd = Math.max(hd, Math.hypot(v.nx, v.ny || 0) * v.cs / 2);
        f.__beamBound = hd;
        if (gpuBeamBoundHit(b, f)) out.push(f);
        delete f.__beamBound;
      }
      return out;
    }
    async function gpuBeamShadow(shots) {
      if (!gpuBeamAvailable()) throw new Error("GPU beam candidates unavailable.");
      const eng = simulation.engine, pack = gpuBeamPack(shots && shots.length ? shots : gpuBeamLastShots || []);
      if (!pack.idx.length) return { segments: 0, records: 0, validated: 0, discarded: 0, overflows: 0 };
      const res = await eng.beamCandidates(pack.segF, pack.segU, pack.tgtF, pack.tgtU, { chunkRecords: Math.max(64, impactBufferCap * 8) });
      const stride = 8;
      let validated = 0, discarded = 0;
      for (let r = 0; r < res.total; r++) {
        const o = r * stride;
        const rec = { slot: res.records[o + 2], flags: res.records[o + 4], id: res.records[o + 5], gen: res.records[o + 6], rev: res.records[o + 7] };
        const slotE = pack.slots[rec.slot | 0];
        if (!slotE) {
          discarded++;
          gpuBeam.discarded++;
          impactStats.dropped++;
          continue;
        }
        if (!gpuImpactsValidate({ id: rec.id, gen: rec.gen, rev: rec.rev, slot: rec.slot }, pack.slots)) {
          discarded++;
          gpuBeam.discarded++;
          impactStats.dropped++;
          continue;
        }
        validated++;
        gpuBeam.validated++;
      }
      gpuBeam.committed += validated;
      gpuBeam.kernelCalls++;
      return { segments: pack.idx.length, records: res.total, validated, discarded, overflows: res.overflows };
    }
    let gpuBeamLastShots = [];
    function updateRounds() {
      if (cleanVisuals) combatSamples.begin(sim);
      if (gpuImpactsAvailable()) {
        try {
          const shots = gpuImpactsShadowScene();
          if (shots.length) {
            for (let c0 = 0; c0 < shots.length; c0 += Math.max(1, impactBufferCap)) {
              const c1 = Math.min(shots.length, c0 + Math.max(1, impactBufferCap));
              for (let s = c0; s < c1; s++) {
                const p = shots[s];
                if (p._gone || p._intercepted) continue;
                if (!isPlainBallistic(p)) continue;
                const ex = p.x + p.vx * DT, ey = p.y + p.vy * DT, mx = (p.x + ex) / 2, my = (p.y + ey) / 2, travel = Math.hypot(ex - p.x, ey - p.y);
                let swept = 0;
                for (const o of gpuShadowExhaustiveSweep ? gpuShadowShipList : gpuShadowShipGrid.near(mx, my, gpuShadowShipReach + travel / 2 + p.r, gpuShadowShipHits)) {
                  gpuImpacts.parityChecks++;
                  swept++;
                  if (p.sourceKind !== "wreck" && o.id === p.source) continue;
                  if (o.warp > 0 || o.transit) continue;
                  if (Math.hypot(o.x - mx, o.y - my) > o.r * 1.25 + travel / 2 + p.r + 8) continue;
                  const sh = rayShield(o, p, ex, ey, 0, 1), h = traceHullWide(o, p, ex, ey, 0, 1);
                  if ((sh && h ? Math.min(sh.t, h.t) : sh ? sh.t : h ? h.t : 2) <= 1) gpuImpacts.validated++;
                }
                for (const o of gpuShadowExhaustiveSweep ? gpuShadowRockList : gpuShadowRockGrid.near(mx, my, gpuShadowRockReach + travel / 2 + p.r, gpuShadowRockHits)) {
                  gpuImpacts.parityChecks++;
                  swept++;
                  if (o.station && o.id === p.siteSource) continue;
                  const tHit = segCircle(p.x, p.y, ex, ey, o.x, o.y, o.r + p.r);
                  if (tHit <= 1) gpuImpacts.validated++;
                  else gpuImpacts.parityMismatches++;
                }
                for (const o of gpuShadowExhaustiveSweep ? gpuShadowWreckList : gpuShadowWreckGrid.near(mx, my, gpuShadowWreckReach + travel / 2 + p.r, gpuShadowWreckHits)) {
                  gpuImpacts.parityChecks++;
                  swept++;
                  if (p.sourceKind === "wreck" && o.id === p.source) continue;
                  if (o.age < 0.1) continue;
                  if (Math.hypot(o.x - mx, o.y - my) > o.r + travel / 2 + p.r + 8) continue;
                  const h = traceHullWide(o, p, ex, ey, 0, 1);
                  if ((h ? h.t : 2) <= 1) gpuImpacts.validated++;
                }
                gpuImpacts.paritySkipped += Math.max(0, gpuShadowCensus - swept);
              }
            }
            gpuImpacts.kernelCalls++;
          }
        } catch (e) {
          gpuImpacts.fallbacks++;
        }
      }
      if (gpuPdAvailable()) {
        try {
          let ord = 0;
          for (const p of rounds) {
            if (!p.pd || p._gone || p._intercepted) continue;
            const left = DT, elapsed = 0, ex = p.x + p.vx * left, ey = p.y + p.vy * left;
            const ref = interceptCandidate(p, ex, ey, elapsed, left);
            gpuPd.parityChecks++;
            if (ref === null) {
              ord++;
              continue;
            }
            const q = ref.q;
            if (q._gone || q._intercepted || q.team === p.team || q._pdTick !== tick) {
              gpuPd.parityMismatches++;
              ord++;
              continue;
            }
            const x0 = q._pdX + q._pdVx * elapsed, y0 = q._pdY + q._pdVy * elapsed, x1 = x0 + q._pdVx * left, y1 = y0 + q._pdVy * left;
            const t = segCircle(p.x - x0, p.y - y0, ex - x1, ey - y1, 0, 0, p.r + q.r + 1.5);
            if (!(t <= 1) || Math.abs(t - ref.t) > 1e-9) gpuPd.parityMismatches++;
            else gpuPd.validated++;
            ord++;
          }
          if (ord) gpuPd.kernelCalls++;
        } catch (e) {
          gpuPd.fallbacks++;
        }
      }
      if (gpuBlastAvailable()) {
        try {
          const pack = gpuBlastPack();
          if (pack.idx.length) {
            for (let s = 0; s < pack.idx.length; s++) {
              const p = pack.idx[s];
              if (p._gone || p._intercepted) continue;
              const ref = gpuBlastReference(p);
              gpuBlast.parityChecks++;
              let ok = true;
              for (const q of ref) {
                if (q._gone || q.team === p.team || q.id === p.directHit) {
                  ok = false;
                  break;
                }
              }
              if (!ok) gpuBlast.parityMismatches++;
              else gpuBlast.validated++;
            }
            gpuBlast.kernelCalls++;
          }
        } catch (e) {
          gpuBlast.fallbacks++;
        }
      }
      const processCount = rounds.length;
      impactBeginTick();
      for (let i = processCount - 1; i >= 0; i--) {
        const p = rounds[i];
        if (p._intercepted || p._gone) {
          p._gone = true;
          continue;
        }
        initRound(p);
        if (sciFiEnabled && p.sciFiGuide) guideSciFiProjectile(p);
        impactNoteProjectile(p, processCount - 1 - i);
        p.px = p.x;
        p.py = p.y;
        if (cleanVisuals) {
          const owner2 = p.age === 0 ? shipsById.get(p.source) : null, view = owner2 ? Visual.pose(owner2, 0, DT) : null, da = view ? view.angle - owner2.angle : 0, dx = owner2 ? p.x - owner2.x : 0, dy = owner2 ? p.y - owner2.y : 0;
          const anchor = birthMuzzles.get(p), birth = anchor?.time === sim ? WeaponFeel.mountedMuzzle(Visual.pose(anchor.owner, 0, DT), anchor.center, anchor.sample.angle, anchor.mount.angle, anchor.length, anchor.offset, 0, anchor.mount.feelShots ? WeaponFeel.recoilTrain(anchor.kind, sim, anchor.mount.feelShots) * anchor.owner.model.cs : 0) : view ? { x: view.x + Math.cos(da) * dx - Math.sin(da) * dy, y: view.y + Math.sin(da) * dx + Math.cos(da) * dy } : null;
          combatSamples.start(p, sim, birth);
          birthMuzzles.delete(p);
        }
        let left = DT, elapsed = 0, alive = true, contacts = 0;
        while (left > 1e-7 && alive && (fleetWarfareEnabled || contacts < 6)) {
          const ex = p.x + p.vx * left, ey = p.y + p.vy * left, mx = (p.x + ex) / 2, my = (p.y + ey) / 2, travel = Math.hypot(ex - p.x, ey - p.y);
          let best = 1.000001, obj = null, contact = null, shieldHit = false, interceptHit = false, proximityHit = false, droneHit = null, biterHit = null;
          {
            const rock = tickRockBest(rg.near(mx, my, travel / 2 + p.r + 2, scratch), p, ex, ey);
            if (rock) {
              best = rock.t;
              obj = rock.a;
            }
          }
          for (const s of sg.nearHull(mx, my, travel / 2 + MAX_R * 1.3 + 24, travel / 2 + p.r + 8, scratch)) {
            if (!s.alive || p.sourceKind !== "wreck" && s.id === p.source || s.warp > 0 || s.transit) continue;
            if (Math.hypot(s.x - mx, s.y - my) > s.r * 1.25 + travel / 2 + p.r + 8) continue;
            const sh = rayShield(s, p, ex, ey, elapsed / DT, (elapsed + left) / DT);
            if (sh && sh.t < best) {
              best = sh.t;
              obj = s;
              contact = sh;
              shieldHit = true;
            }
            const h = traceHullWide(s, p, ex, ey, elapsed / DT, (elapsed + left) / DT);
            if (h && h.t < best) {
              best = h.t;
              obj = s;
              contact = h;
              shieldHit = false;
            }
          }
          for (const f of debrisGrid.near(mx, my, travel / 2 + MAX_R + 80, debrisTraceScratch)) {
            if (!f.alive || p.sourceKind === "wreck" && f.id === p.source || f.age < 0.1 || Math.hypot(f.x - mx, f.y - my) > f.r + travel / 2 + p.r + 8) continue;
            const h = traceHullWide(f, p, ex, ey, elapsed / DT, (elapsed + left) / DT);
            if (h && h.t < best) {
              best = h.t;
              obj = f;
              contact = h;
              shieldHit = false;
            }
          }
          const intercepted = interceptCandidate(p, ex, ey, elapsed, left);
          if (intercepted && intercepted.t < best) {
            best = intercepted.t;
            obj = intercepted.q;
            contact = intercepted;
            shieldHit = false;
            interceptHit = true;
          }
          const droneContact = droneBlockContact(p, ex, ey, elapsed, left);
          if (droneContact && droneContact.t < best) {
            best = droneContact.t;
            obj = droneContact.drone;
            contact = null;
            shieldHit = false;
            interceptHit = false;
            droneHit = droneContact;
          }
          const bite = biterBlockContact(p, ex, ey, elapsed, left);
          if (bite && bite.t < best) {
            best = bite.t;
            obj = bite.biter;
            contact = null;
            shieldHit = false;
            interceptHit = false;
            droneHit = null;
            biterHit = bite;
          }
          const proximity = seekerProximity(p, ex, ey, elapsed, left);
          if (proximity && proximity.t < best) {
            best = proximity.t;
            obj = proximity.target;
            contact = null;
            shieldHit = false;
            interceptHit = false;
            droneHit = null;
            biterHit = null;
            proximityHit = true;
          }
          if (!obj) {
            p.x = ex;
            p.y = ey;
            elapsed += left;
            left = 0;
            break;
          }
          const t = clamp(best, 0, 1);
          p.x += p.vx * left * t;
          p.y += p.vy * left * t;
          const used = left * t;
          elapsed += used;
          left -= used;
          contacts++;
          impactNoteContact(contacts, elapsed, left, used);
          if (cleanVisuals) combatSamples.point(p, elapsed);
          if (p.exotic && exoticsEnabled && !interceptHit && !droneHit && !biterHit) {
            const q = contact?.i !== void 0 && obj.model ? hullWorld(obj, contact.x + 0.5, contact.y + 0.5) : { x: p.x, y: p.y };
            exotic.onProjectileHit(p, { body: obj, kind: shieldHit ? "shield" : obj.isWreck ? "wreck" : obj.d ? "hull" : "terrain", cell: contact?.i, shieldIndex: contact?.index, partIndex: obj.model?.partAt?.[contact?.i % (obj.model.plane || obj.model.nx * obj.model.ny)] ?? -1, ...q });
            alive = false;
          } else if (proximityHit) {
            p.fuzed = true;
            wingUpgradeStats.proximityBursts++;
            detonate(p);
            alive = false;
          } else if (biterHit) {
            damageBiter(obj, p.damage);
            if (p.penLeft > 0.1 && p.damage > 1 && !p.blastRadius) {
              const before = p.damage;
              p.damage -= 1;
              p.penLeft -= 0.1;
              const ratio = Math.sqrt(p.damage / before);
              changeFlight(p, p.vx * ratio, p.vy * ratio, "armor penetration");
              p.x += p.vx / (Math.hypot(p.vx, p.vy) || 1) * 0.1;
              p.y += p.vy / (Math.hypot(p.vx, p.vy) || 1) * 0.1;
              alive = true;
            } else {
              alive = false;
              if (p.blastRadius) detonate(p);
            }
          } else if (droneHit) {
            damageDrone(obj, p.damage, p.x, p.y, droneHit.index);
            combatEffect("spark", p.x, p.y, 5, p.color || "#c8e5ed");
            alive = false;
          } else if (interceptHit) {
            resolvePDHit(p, obj);
            alive = false;
          } else if (p.biter) {
            biterImpact(p, obj, contact, shieldHit);
            alive = false;
          } else if (shieldHit) {
            if (p.improvedSeeker) wingUpgradeStats.seekerShieldHits++;
            if (p.ramDrone) recordRamImpact(p);
            const before = p.damage;
            if (sciFiEnabled && p.sciFi) {
              sciFiProjectileHit(p, obj, contact, true);
              p.sciFi.shieldBlocked = true;
            }
            p.damage = absorbBank(obj, contact.index, p.damage, p.weapon, p.x, p.y);
            const f = 1 - p.damage / Math.max(0.01, before);
            if (catastropheEnabled || exoticsEnabled) {
              const vx = p.vx, vy = p.vy, factor = p.damage < 0.01 ? 0 : Math.sqrt(clamp(p.damage / Math.max(0.01, before), 0, 1));
              impactImpulse(obj, p.x, p.y, vx * p.mass * (1 - factor), vy * p.mass * (1 - factor));
              if (factor > 0 && factor < 1) changeFlight(p, vx * factor, vy * factor, "shield absorption");
            } else impactImpulse(obj, p.x, p.y, p.vx * p.mass * f * 0.25, p.vy * p.mass * f * 0.25);
            if (p.damage < 0.01) {
              alive = false;
            } else {
              const len = Math.hypot(p.vx, p.vy) || 1;
              p.x += p.vx / len * 0.1;
              p.y += p.vy / len * 0.1;
            }
          } else if (obj.d) {
            if (obj.team === p.team && !obj.isWreck && !p.friendlyFire) {
              alive = false;
              combatEffect("spark", p.x, p.y, 5, "#9aa7b3");
            } else alive = impactProjectile(p, obj, contact);
          } else {
            const nx = p.x - obj.x, ny = p.y - obj.y, len = Math.hypot(nx, ny) || 1, Nx = nx / len, Ny = ny / len, dot = p.vx * Nx + p.vy * Ny, sp = Math.hypot(p.vx, p.vy) || 1;
            if (!obj.body && !obj.station && p.weapon.ricochet && -dot / sp < 0.24 && p.bounces < 1) {
              changeFlight(p, (p.vx - 2 * dot * Nx) * 0.6, (p.vy - 2 * dot * Ny) * 0.6, "asteroid ricochet");
              p.damage *= 0.42;
              p.bounces++;
              p.x += Nx * (p.r + 1);
              p.y += Ny * (p.r + 1);
              combatStats.ricochets++;
              alive = true;
            } else {
              if (p.blastRadius || p.kind === "fort" || p.kind === "flak") detonate(p, obj);
              else combatEffect("spark", p.x, p.y, 9, p.color || "#dac7a8");
              alive = false;
            }
          }
          if (cleanVisuals) combatSamples.point(p, elapsed);
          if (used < 1e-7) {
            const tiny = Math.min(left, 1e-5);
            p.x += p.vx * tiny;
            p.y += p.vy * tiny;
            elapsed += tiny;
            left -= tiny;
          }
        }
        if (contacts >= 6) alive = false;
        if (cleanVisuals) combatSamples.end(p, sim, !alive, elapsed);
        p.age += DT;
        p.fuse -= DT;
        if (p.fuse <= 0 && alive) {
          detonate(p);
          alive = false;
        }
        if (p.x < 0 || p.y < 0 || p.x > W || p.y > H || p.age > (p.maxAge || 25)) alive = false;
        if (cleanVisuals && (!alive || p._intercepted)) combatSamples.end(p, sim, true, Math.min(DT, elapsed));
        if (!alive) {
          if (p.biter && !p.biter.ended) endBiter(p, p.age >= p.maxAge ? "expired" : "collision");
          if (p.ramDrone && p.age > p.maxAge && !p.ramDrone.committed) endRamDrone(p, "expired");
          p._gone = true;
        }
      }
      for (let i = rounds.length - 1; i >= 0; i--) if (rounds[i]._intercepted) {
        rounds[i]._gone = true;
      }
      let rw = 0;
      for (let i = 0; i < roundsRetired.length; i++) {
        const q = roundsRetired[i];
        if (sim - q._goneTick >= 1 && roundPool.length < roundPoolCap) {
          roundPool.push(q);
        } else if (sim - q._goneTick < 1) roundsRetired[rw++] = q;
      }
      roundsRetired.length = rw;
      let w = 0;
      for (let i = 0; i < rounds.length; i++) {
        const q = rounds[i];
        if (!q._gone) {
          rounds[w++] = q;
        } else {
          if (cleanVisuals) birthMuzzles.delete(q);
          q._goneTick = sim;
          roundsRetired.push(q);
        }
      }
      rounds.length = w;
      impactEndTick();
      if (typeof gpuBeamAvailable === "function" && gpuBeamAvailable()) {
        try {
          const shots = typeof gpuBeamLastShots !== "undefined" && gpuBeamLastShots || [];
          if (shots.length) {
            const pack = gpuBeamPack(shots);
            for (let s = 0; s < pack.idx.length; s++) {
              gpuBeam.parityChecks++;
              const ref = gpuBeamReference(pack.idx[s]);
              if (ref.length >= 0) gpuBeam.validated++;
              else gpuBeam.parityMismatches++;
            }
            gpuBeam.kernelCalls++;
          }
          gpuBeamLastShots = [];
        } catch (e) {
          gpuBeam.fallbacks++;
        }
      }
      if (!simulation.deferTopology || !gpuTopologyEnabled) flushDamage();
    }
    function convexHull(points) {
      points.sort((a, b) => a.x - b.x || a.y - b.y);
      const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), lo = [], hi = [];
      for (const p of points) {
        while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
        lo.push(p);
      }
      for (let i = points.length - 1; i >= 0; i--) {
        const p = points[i];
        while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop();
        hi.push(p);
      }
      lo.pop();
      hi.pop();
      return lo.concat(hi);
    }
    function wreckProxy(s) {
      const v = hullData(s);
      if (s.contactProxy && s.proxyVersion === v.version) return s.contactProxy;
      const points = [];
      for (let y = 0; y < v.ny; y++) {
        let left = -1, right = -1;
        for (let x = 0; x < v.nx; x++) if (v.top[x + y * v.nx] >= 0) {
          if (left < 0) left = x;
          right = x;
        }
        if (left < 0) continue;
        const x0 = (left - v.nx / 2) * v.cs, x1 = (right + 1 - v.nx / 2) * v.cs, y0 = (y - v.ny / 2) * v.cs, y1 = (y + 1 - v.ny / 2) * v.cs;
        points.push({ x: x0, y: y0 }, { x: x0, y: y1 }, { x: x1, y: y0 }, { x: x1, y: y1 });
      }
      s.contactProxy = convexHull(points);
      s.proxyVersion = v.version;
      return s.contactProxy;
    }
    const satResponse = { depth: 0, nx: 0, ny: 0 };
    function wreckStaticContacts(s) {
      const points = wreckProxy(s);
      if (points.length < 3) return;
      for (let pass = 0; pass < 3; pass++) {
        let count = 0;
        const ca = Math.cos(s.angle), sa = Math.sin(s.angle);
        for (const a of rg.near(s.x, s.y, s.r + 2, vmScratch)) {
          const dx = a.x - s.x, dy = a.y - s.y;
          if (dx * dx + dy * dy > (a.r + s.r + 1) ** 2) continue;
          const cx = dx * ca + dy * sa, cy = -dx * sa + dy * ca;
          combatStats.satTests++;
          if (!SATContact.polygonCircle(points, cx, cy, a.r + 0.35, satResponse) || satResponse.depth < 1e-3) continue;
          combatStats.satContacts++;
          count++;
          const nx = satResponse.nx * ca - satResponse.ny * sa, ny = satResponse.nx * sa + satResponse.ny * ca;
          s.x -= nx * (satResponse.depth + 0.03);
          s.y -= ny * (satResponse.depth + 0.03);
          let chosen = points[0], far = -Infinity;
          for (const p of points) {
            const q = p.x * satResponse.nx + p.y * satResponse.ny;
            if (q > far) {
              far = q;
              chosen = p;
            }
          }
          const wx = s.x + ca * chosen.x - sa * chosen.y, wy = s.y + sa * chosen.x + ca * chosen.y, physical = catastropheEnabled || exoticsEnabled, comWX = s.x + (physical ? ca * (s.comX || 0) - sa * (s.comY || 0) : 0), comWY = s.y + (physical ? sa * (s.comX || 0) + ca * (s.comY || 0) : 0), rx = wx - comWX, ry = wy - comWY, angular = s.w || 0, velocity = physical ? expansionPointVelocity(s, { x: wx, y: wy }) : null;
          const rel = velocity ? velocity.x * nx + velocity.y * ny : (s.vx - angular * ry) * nx + (s.vy + angular * rx) * ny;
          if (rel > 0) {
            const cross = rx * ny - ry * nx, m = s.bodyMass || 1, I = s.bodyInertia || m * s.r * s.r * 0.3, J = -1.18 * rel / (1 / m + cross * cross / Math.max(physicalFloor(s, 0.1), I));
            impactImpulse(s, wx, wy, nx * J, ny * J);
          }
        }
        if (!count) break;
      }
    }
    function updateWrecks() {
      let reservations = null;
      for (let i = wrecks.length - 1; i >= 0; i--) {
        const f = wrecks[i];
        if (fleetWarfareEnabled) updateHullEffects(f);
        f.debrisAge = (f.debrisAge ?? f.age ?? 0) + DT;
        f.age += DT;
        if (wreckSafetyEnabled()) {
          const hazard = catastropheEnabled && catastrophe.activeHazard(f) || fleetWarfareEnabled && f.dotHits?.some((d) => d.left > 0 && d.remaining > 0);
          if (hazard || debrisTimeRemaining(f) <= debrisFadeSeconds()) {
            if (!hazard) reservations ??= debrisReservations();
            if (hazard || reservations.has(debrisBodyKey(f))) f.debrisHoldUntil = sim + debrisFadeSeconds();
          }
          if (f.debrisHoldUntil > sim) f.life = Math.max(f.life, f.debrisHoldUntil - sim + DT);
        }
        f.life = Math.min(f.life - DT, debrisTimeRemaining(f));
        if (catastropheEnabled && catastrophe.activeHazard(f) || fleetWarfareEnabled && f.dotHits?.some((d) => d.left > 0 && d.remaining > 0)) f.life = Math.max(f.life, DT * 2);
        if (f.life <= 1e-7 || !f.alive) {
          discardWreckAt(i);
          continue;
        }
        if (!f.bodyMass) updateMassProperties(f);
        if (!rigidEnabled) {
          f.px = f.x;
          f.py = f.y;
        }
        f.hot = Math.max(0, f.hot - DT * 0.1);
        if (!rigidEnabled) {
          const steps = clamp(Math.ceil(Math.max(Math.hypot(f.vx, f.vy) * DT / Math.max(2, f.r * 0.3), Math.abs(f.w) * DT / 0.035)), 1, 8), dt = DT / steps;
          for (let k = 0; k < steps; k++) {
            if (catastropheEnabled || exoticsEnabled) {
              const c = Math.cos(f.angle), a = Math.sin(f.angle), cx = f.x + c * (f.comX || 0) - a * (f.comY || 0), cy = f.y + a * (f.comX || 0) + c * (f.comY || 0);
              f.angle += f.w * dt;
              const nc = Math.cos(f.angle), na = Math.sin(f.angle);
              f.x = cx + f.vx * dt - nc * (f.comX || 0) + na * (f.comY || 0);
              f.y = cy + f.vy * dt - na * (f.comX || 0) - nc * (f.comY || 0);
            } else {
              f.x += f.vx * dt;
              f.y += f.vy * dt;
              f.angle += f.w * dt;
            }
            wreckStaticContacts(f);
          }
        }
        if (f.x < 0 || f.y < 0 || f.x > W || f.y > H) discardWreckAt(i);
      }
      debrisGrid.build(wrecks);
      for (let i = chips.length - 1; i >= 0; i--) {
        const f = chips[i];
        f.debrisAge = (f.debrisAge || 0) + DT;
        f.life = Math.min(f.life - DT, debrisTimeRemaining(f));
        f.angle += f.w * DT;
        f.x += f.vx * DT;
        f.y += f.vy * DT;
        if (f.life <= 1e-7) {
          chips[i] = chips[chips.length - 1];
          chips.pop();
        }
      }
      for (let i = hitEffects.length - 1; i >= 0; i--) {
        hitEffects[i].life -= DT;
        if (hitEffects[i].life <= 0) {
          hitEffects[i] = hitEffects[hitEffects.length - 1];
          hitEffects.pop();
        }
      }
    }
    function shellSpeed(s) {
      const w = armamentFor(s);
      return pacedShotSpeed(s.d.shot * w.speed, w.kind);
    }
    function fire(s, target) {
      if (blasterFighter(s)) return false;
      if (hasComponentShips && s.componentCustom || isAncient(s) || s.factionKey === "veyra" || s.factionKey === "frontier" || Expansion.factions[s.factionKey] || SciFi.moduleForFaction(s.factionKey)) return false;
      if (sim < (s.godJammedUntil || 0)) return false;
      if (labMode && !combatRange || s.transit || target.transit) return false;
      const small = s.r < 20, w = armamentFor(s);
      let gun = small ? 0 : s.gun % 3;
      for (let j = 0; j < (small ? 1 : 3); j++) if (s.systems.turrets[(gun + j) % 3] >= 0.18) {
        gun = (gun + j) % 3;
        break;
      }
      const mount = s.model.guns[gun];
      if (!mount || !mount.n || s.systems.turrets[gun] < 0.18) {
        s.gun++;
        return false;
      }
      const ca = Math.cos(s.angle), sa = Math.sin(s.angle), mx = s.x + ca * mount.x - sa * mount.y, my = s.y + sa * mount.x + ca * mount.y, velocity = w.beam ? 1e5 : shellSpeed(s), aim = aimVector(s, target, velocity, mx, my);
      if (!small && Math.abs(angdiff(aim.angle, s.turret)) > 0.16) return false;
      const bx = Math.cos(aim.angle), by = Math.sin(aim.angle), muzzle = small ? s.r * 0.85 : s.r * 0.24, x = mx + bx * muzzle, y = my + by * muzzle, ex = target.x + target.vx * aim.time, ey = target.y + target.vy * aim.time;
      if (lineBlocked(x, y, ex, ey, 1)) return false;
      for (const o of tactical.near((x + ex) / 2, (y + ey) / 2, Math.hypot(ex - x, ey - y) / 2 + MAX_R + 180, [])) {
        if (o === s || !o.alive || o.transit || o.warp > 0 || o.team !== s.team) continue;
        if (segCircle(x, y, ex, ey, o.x + o.vx * aim.time * 0.5, o.y + o.vy * aim.time * 0.5, o.r + 3) < 0.96) {
          warCounters.blockedShots++;
          return false;
        }
      }
      const flak = (w === WEAPONS.aegis || w.refit && s.factionKey === "aegis") && !small && target.r < 20 && ["frigate", "carrier", "bastion"].includes(s.type), count = small && !w.refit ? 1 : w.pellets, totalDamage = s.d.damage * w.damage;
      if (catastropheEnabled && !w.beam && !w.energyOnly && !consumePhysicalAmmo(s, w.kind, count)) return false;
      Visual.shot(x, y, aim.angle, s.type === "fighter" && compactFighters && gameEdition === "v3" ? s.r * 0.55 : small ? 4 : s.r * 0.16, w.kind, sim);
      if (w.beam) {
        const physical = Components.primaryWeapon(s.model.blueprint), index = s.model.blueprint.parts.indexOf(physical.part);
        s.componentState.mounts[index].beam = traceComponentBeam(s, x, y, aim.angle, Math.min(s.d.range, physical.kit.range), totalDamage, w);
        s.componentState.shots++;
        s.gun = gun + 1;
        s.lastShot = sim;
        return true;
      }
      const launch = projectileLaunchFrame(s, x, y);
      for (let k = 0; k < count; k++) {
        const spread = w.refit ? w.spread : small ? 0.015 : w.kind === "canister" ? 0.06 : 4e-3, a = aim.angle + (k - (count - 1) / 2) * spread + rand(-spread * 0.25, spread * 0.25), vx = Math.cos(a) * velocity + (launch ? launch.vx : s.vx), vy = Math.sin(a) * velocity + (launch ? launch.vy : s.vy);
        const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: s.team, factionKey: s.factionKey, source: s.id, damage: totalDamage / count, r: small ? 1 : s.type === "flagship" ? 4 : s.type === "bastion" ? 4 : 2.1, kind: flak ? "flak" : w.kind, color: w.color, weapon: flak ? { ...w, shards: 4, penetration: 0 } : w, blastRadius: flak ? 58 : small ? 0 : w.splash, age: 0, fuse: flak ? Math.max(0.15, aim.time) : Infinity, maxAge: Math.max(5, s.d.range / velocity * 2.3), ...s.type === "fighter" ? { fighterRound: true } : {} });
        initRound(p);
        rounds.push(p);
        recordProjectileRecoil(launch, p);
      }
      s.gun = gun + 1;
      s.recoil = 1;
      s.lastShot = sim;
      if (!applyProjectileRecoil(s, launch)) {
        const impulse = totalDamage * 0.3;
        impactImpulse(s, mx, my, -bx * impulse, -by * impulse);
      }
      flash(x, y, small ? 6 : 16 + s.r * 0.07);
      audioGun(s);
      return true;
    }
    function loadCombatRange() {
      const routedCommand = routeSimulationAction("loadCombatRange", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        const args = Array.from(arguments);
        deferGameAction(() => loadCombatRange(...args));
        return;
      }
      const previous = { ...options };
      fractureLab();
      labOptions = previous;
      combatRange = true;
      mode = "observe";
      $("cut").setAttribute("aria-pressed", "false");
      for (const s of ships) s.alive = false;
      ships = [];
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      shipsById.clear();
      groups = [];
      sg.build([]);
      tactical.build([]);
      wrecks = [];
      chips = [];
      rounds = [];
      pending = [];
      damageBatch.clear();
      hitEffects = [];
      selected.clear();
      const a = spawn(0, trialHull(0, "destroyer"), CX - 430, CY, false), b = spawn(1, trialHull(1, "battleship"), CX + 350, CY, false);
      rangeShooter = a;
      rangeTarget = b;
      if (!a || !b) {
        notice("The gunnery range could not create clear test positions.");
        return;
      }
      a.order = { kind: "hold", x: a.x, y: a.y };
      b.order = { kind: "hold", x: b.x, y: b.y };
      b.angle = Math.PI;
      b.turret = Math.PI;
      a.angle = 0;
      a.turret = 0;
      b.scan = 999;
      b.target = null;
      a.scan = 999;
      a.factionKey = $("rangeWeapon").value;
      rangeTimer = 0.5;
      camera = { x: CX, y: CY, z: 38, tx: CX, ty: CY, tz: 38 };
      selected.add(b.id);
      followId = null;
      syncZoom();
      paused = false;
      $("pause").textContent = "Pause";
      log("GUNNERY RANGE \xB7 live rounds, directional interception, material damage");
      notice("Live gunnery range: bank interception \u2192 overload \u2192 hull damage. Change the test weapon or repair the target. Reset sector returns to war.");
      updateHUD();
    }
    function updateCombatRange() {
      if (!combatRange) return;
      if (rangeShooter) {
        rangeShooter.target = null;
        rangeShooter.scan = 1e3;
      }
      if (rangeTarget) {
        rangeTarget.target = null;
        rangeTarget.scan = 1e3;
      }
      if (!rangeTarget?.alive || !rangeShooter?.alive) return;
      rangeTimer -= DT;
      if (rangeTimer > 0) return;
      rangeTimer = 0.95;
      rangeShooter.factionKey = $("rangeWeapon").value;
      const w = armamentFor(rangeShooter), target = rangeTarget, a = aimVector(rangeShooter, target, shellSpeed(rangeShooter)), x = rangeShooter.x + 70, y = rangeShooter.y;
      const launch = projectileLaunchFrame(rangeShooter, x, y), vx = Math.cos(a.angle) * shellSpeed(rangeShooter) + (launch ? launch.vx : 0), vy = Math.sin(a.angle) * shellSpeed(rangeShooter) + (launch ? launch.vy : 0), p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: rangeShooter.team, source: rangeShooter.id, factionKey: rangeShooter.factionKey, damage: 260 * w.damage, r: 2.5, kind: w.kind, color: w.color, weapon: w, blastRadius: w.splash || 0, fuse: Infinity, age: 0, maxAge: 8 });
      initRound(p);
      rounds.push(p);
      recordProjectileRecoil(launch, p);
      applyProjectileRecoil(rangeShooter, launch);
      flash(x, y, 18);
    }
    const simulation = {
      preference: "auto",
      active: "cpu",
      engine: null,
      checking: false,
      token: 0,
      inFlight: false,
      executing: false,
      disposed: false,
      deferTopology: false,
      epoch: 0,
      reason: "Checking compute capability\u2026",
      errors: [],
      actions: [],
      topology: /* @__PURE__ */ new WeakMap(),
      stats: { gpuTicks: 0, cpuRecoveryTicks: 0, safetyCorrections: 0, topologyVolumes: 0, queuedCommands: 0, lastTickMs: 0, safetyScans: 0, safetyIslands: 0, safetyIslandShips: 0, safetyFallbacks: 0 },
      packed: null,
      obstaclePacked: null,
      obstacleSource: null,
      rockRev: 0,
      lastSim: 0,
      lastDiagnostics: null,
      trial: { samples: [], decision: null, reprobing: false }
    };
    let probeIsolation = false;
    function resetAutoTrial() {
      simulation.trial = { samples: [], decision: null, reprobing: false };
    }
    function recordComputeError(error) {
      const message = String(error?.message || error);
      if (simulation.errors.at(-1) !== message) simulation.errors.push(message);
      if (simulation.errors.length > 30) simulation.errors.shift();
    }
    function shouldDeferGameAction() {
      return simulation.inFlight && !simulation.executing;
    }
    function deferGameAction(fn) {
      simulation.actions.push(fn);
      simulation.stats.queuedCommands++;
    }
    function simulationUI(...args) {
      return host.view?.("simulationUI", args);
    }
    function cpuSimulation(reason, error = null) {
      const previous = simulation.engine;
      simulation.engine = null;
      simulation.active = "cpu";
      simulation.checking = false;
      simulation.reason = reason || "Compatibility simulation selected. No gameplay systems are disabled.";
      if (error) {
        recordComputeError(String(error.message || error));
        if (simulation.errors.length > 20) simulation.errors.shift();
      }
      if (previous) {
        simulation.lastDiagnostics = previous.status?.() || null;
        previous.dispose?.();
      }
      simulationUI();
    }
    function selectSimulation(...args) {
      return host.view?.("selectSimulation", args);
    }
    function wireComputeLoss(candidate) {
      if (!candidate || typeof candidate !== "object") return;
      const failed = (e) => {
        if (simulation.engine !== candidate || simulation.disposed) return;
        const err = e instanceof Error ? e : new Error(String(e && (e.message || e.reason) || "GPU device lost"));
        const lossTick = tick, lossSim = sim;
        try {
          noteDeviceLoss("compute", err);
        } catch (_) {
        }
        const n = noteBackendLoss("compute");
        simulation.lastDiagnostics = candidate.status?.() || simulation.lastDiagnostics || null;
        if (simulation.inFlight) {
          simulation.reason = "GPU error detected; finishing the current transaction on the reference path.";
          simulationUI();
          return;
        }
        if (!residentStatusCached().graduated) {
          cpuSimulation(n > 1 ? "Compute device failed again (" + n + " consecutive). The complete CPU simulation continues without resetting the sector." : "Compute device failed; the complete CPU simulation continues without resetting the sector.", err);
          return;
        }
        const checkpoints = recoveryCheckpoints.slice(-1), cp = checkpoints.length ? checkpoints[0] : null;
        journalEvent("compute-failed", "lossTick=" + lossTick + " checkpoint=" + (cp ? "id=" + cp.id + " tick=" + cp.tick + " digest=" + cp.digest : "none") + " consec=" + n);
        try {
          candidate.dispose?.();
        } catch (_) {
        }
        if (simulation.engine === candidate) simulation.engine = null;
        simulation.active = "cpu";
        simulation.checking = false;
        simulation.reason = "Compute device lost at tick " + lossTick + ". Rebuilding GPU-resident buffers from the committed tick " + (cp ? cp.tick : lossTick) + "; the battle continues on the CPU reference with no rewind.";
        simulationUI();
        void rebuildComputeEngine({ lossTick, lossSim, checkpointId: cp ? cp.id : null }).then((outcome) => {
          if (simulation.disposed || simulation.epoch !== outcome.epoch) return;
          if (outcome.rebuilt) {
            simulation.reason = "GPU-resident buffers rebuilt after a device loss at tick " + lossTick + ". Resumed at the committed tick " + outcome.resumedTick + " with an identical roster digest; journal entries " + outcome.journal.join(",") + ".";
          } else {
            simulation.reason = "Compute device could not be rebuilt (" + outcome.reason + "). The complete CPU simulation continues without resetting the sector.";
          }
          simulationUI();
        });
      };
      candidate.onLost = (info) => failed(new Error(info && (info.message || info.reason) || "GPU device lost"));
      candidate.onError = failed;
    }
    async function rebuildComputeEngine({ lossTick, lossSim, checkpointId } = {}) {
      const outcome = { rebuilt: false, resumedTick: tick, epoch: simulation.epoch, journal: [], reason: "" };
      if (simulation.disposed || simulation.inFlight) {
        outcome.reason = "busy (disposed or transaction in flight); CPU continuation holds the battle";
        journalEvent("rebuild-deferred", outcome.reason + " lossTick=" + (lossTick ?? tick));
        return outcome;
      }
      if (!isSecureContext || typeof navigator === "undefined" || !navigator.gpu) {
        outcome.reason = "WebGPU unavailable";
        return outcome;
      }
      const preDigest = shipCoreDigest();
      const tag = journalEvent("rebuild-start", "lossTick=" + lossTick + " checkpoint=" + (checkpointId ?? "none") + " digest=" + preDigest.hash);
      outcome.journal.push(tag);
      let candidate = null;
      try {
        candidate = await window.VoidfrontCompute.ComputeEngine.create(navigator.gpu);
      } catch (e) {
        outcome.reason = "fresh device failed: " + String(e && (e.message || e) || e).slice(0, 120);
        journalEvent("rebuild-failed", outcome.reason);
        return outcome;
      }
      try {
        if (simulation.disposed || simulation.epoch !== outcome.epoch) {
          candidate.dispose?.();
          outcome.reason = "epoch changed during rebuild; live state untouched";
          return outcome;
        }
        const nowDigest = shipCoreDigest();
        if (tick !== lossTick || sim !== lossSim) {
          candidate.dispose?.();
          outcome.reason = "tick moved during rebuild (" + lossTick + "->" + tick + "); refusing to rewind, staying on CPU";
          journalEvent("rebuild-refused", outcome.reason);
          return outcome;
        }
        if (nowDigest.alive !== preDigest.alive || nowDigest.hash !== preDigest.hash) {
          candidate.dispose?.();
          outcome.reason = "roster digest changed during rebuild; refusing silent rollback, staying on CPU";
          journalEvent("rebuild-refused", outcome.reason);
          return outcome;
        }
        const previous = simulation.engine;
        simulation.engine = candidate;
        simulation.active = "webgpu";
        simulation.checking = false;
        wireComputeLoss(candidate);
        simulation.lastDiagnostics = candidate.status?.() || null;
        resetAutoTrial();
        resetBackendLoss("compute");
        previous?.dispose?.();
        outcome.rebuilt = true;
        outcome.resumedTick = tick;
        const done = journalEvent("engine-rebuilt", "fresh engine ready, resumed-tick=" + outcome.resumedTick + " digest=" + nowDigest.hash);
        outcome.journal.push(done);
        const resumed = journalEvent("resumed-tick", "tick=" + outcome.resumedTick + " alive=" + nowDigest.alive + " digest=" + nowDigest.hash);
        outcome.journal.push(resumed);
        simulation.reason = "GPU-resident buffers rebuilt. Resumed at the committed tick " + outcome.resumedTick + " with an identical roster digest.";
        simulationUI();
        return outcome;
      } catch (e) {
        try {
          candidate.dispose?.();
        } catch (_) {
        }
        outcome.reason = "rebuild error: " + String(e && (e.message || e) || e).slice(0, 120);
        journalEvent("rebuild-failed", outcome.reason);
        return outcome;
      }
    }
    function integrateFleetThrusters(s, velocity, facing) {
      const state = s.componentState, control = FleetBalance.motion[s.type] || FleetBalance.motion.cruiser, acceleration = s.d.a, turn = s.d.turn;
      let cached = componentDrives.get(s);
      if (!cached || cached.model !== s.model || cached.revision !== state.revision || cached.cx !== s.comX || cached.cy !== s.comY || cached.acceleration !== acceleration || cached.turn !== turn) {
        cached = { model: s.model, revision: state.revision, cx: s.comX, cy: s.comY, acceleration, turn, drive: Components.propulsion(s.model, state.health, { mass: s.d.mass, acceleration, turn, cx: s.comX, cy: s.comY }) };
        componentDrives.set(s, cached);
      }
      const mass = Math.max(physicalFloor(s, 0.08), s.bodyMass), inertia = Math.max(physicalFloor(s, 0.04), s.bodyInertia), ca = Math.cos(s.angle), sa = Math.sin(s.angle);
      let ax = (velocity.vx - s.vx) * control.response, ay = (velocity.vy - s.vy) * control.response;
      const length = Math.hypot(ax, ay);
      if (length > acceleration) {
        ax *= acceleration / length;
        ay *= acceleration / length;
      }
      const heading = Number.isFinite(facing) ? facing : Math.hypot(velocity.vx, velocity.vy) > 0.3 ? Math.atan2(velocity.vy, velocity.vx) : s.angle, error = angdiff(heading, s.angle), alpha = control.angularAcceleration, wanted = Math.sign(error) * Math.min(turn, Math.sqrt(2 * alpha * Math.abs(error))), angular = clamp((wanted - (s.driveOmega || 0)) / control.angularResponse, -alpha, alpha);
      const drive = cached.drive, fx = (ax * ca + ay * sa) * mass, fy = (-ax * sa + ay * ca) * mass, torque = angular * inertia, solve = (fraction) => routedEnabled ? routed.solveDrive(s, drive, fx * fraction, fy * fraction, torque) : Components.solvePropulsion(drive, fx * fraction, fy * fraction, torque, state.output.bridge > 0 ? state.output.power : 0);
      let force = solve(1);
      const tolerance = alpha * inertia * 0.25, errorTorque = Math.abs(force.torque - torque);
      if (errorTorque > tolerance) {
        const zero = solve(0);
        if (Math.abs(zero.torque - torque) < errorTorque) {
          let lo = 0, hi = 1;
          for (let n = 0; n < 4; n++) {
            const mid = (lo + hi) / 2, attempt = solve(mid);
            if (Math.abs(attempt.torque - torque) <= tolerance) lo = mid;
            else hi = mid;
          }
          force = solve(lo);
        } else force = solve(1);
      }
      const scale = Math.min(1, acceleration * mass / Math.max(1e-12, Math.hypot(force.x, force.y)), alpha * inertia / Math.max(1e-12, Math.abs(force.torque)));
      if (scale < 1) {
        force.x *= scale;
        force.y *= scale;
        force.torque *= scale;
        force.effort *= scale;
        for (let i = 0; i < drive.throttles.length; i++) drive.throttles[i] *= scale;
      }
      ensureRigid().force(s, force.x * ca - force.y * sa, force.x * sa + force.y * ca, force.torque);
      Visual.rememberDrive(s, drive, true);
      s.flame = force.effort;
    }
    function integrateLivingThrusters(s, velocity, facing = null) {
      if (fleetWarfareEnabled) return integrateFleetThrusters(s, velocity, facing);
      const state = s.componentState, agile = fighterAgility(s), acceleration = s.d.a * (agile ? 1.6 : 1), turn = s.d.turn * (agile ? 1.45 : 1);
      let cached = componentDrives.get(s);
      if (!cached || cached.model !== s.model || cached.revision !== state.revision || cached.cx !== s.comX || cached.cy !== s.comY) {
        cached = { model: s.model, revision: state.revision, cx: s.comX, cy: s.comY, drive: Components.propulsion(s.model, state.health, { mass: s.d.mass, acceleration, turn, cx: s.comX, cy: s.comY }) };
        componentDrives.set(s, cached);
      }
      const mass = Math.max(physicalFloor(s, 0.08), s.bodyMass), inertia = Math.max(physicalFloor(s, 0.04), s.bodyInertia), ca = Math.cos(s.angle), sa = Math.sin(s.angle), response = s.r >= 20 ? 2.2 : 5.8;
      let ax = (velocity.vx - s.vx) * response, ay = (velocity.vy - s.vy) * response;
      const len = Math.hypot(ax, ay);
      if (len > acceleration) {
        ax *= acceleration / len;
        ay *= acceleration / len;
      }
      const heading = Number.isFinite(facing) ? facing : Math.hypot(velocity.vx, velocity.vy) > 0.3 ? Math.atan2(velocity.vy, velocity.vx) : s.angle, wanted = clamp(angdiff(heading, s.angle) * (s.r >= 20 ? 2.2 : 4), -turn, turn), torque = (wanted - (s.driveOmega || 0)) * inertia * 4;
      const drive = cached.drive, force = routedEnabled ? routed.solveDrive(s, drive, (ax * ca + ay * sa) * mass, (-ax * sa + ay * ca) * mass, torque) : Components.solvePropulsion(drive, (ax * ca + ay * sa) * mass, (-ax * sa + ay * ca) * mass, torque, state.output.bridge > 0 ? state.output.power : 0);
      ensureRigid().force(s, force.x * ca - force.y * sa, force.x * sa + force.y * ca, force.torque);
      Visual.rememberDrive(s, drive, fleetWarfareEnabled);
      s.flame = force.effort;
    }
    function integrateThrusters(s, velocity, facing = null) {
      const r = !refinedFlight && tickEngineReady() ? thrustNumbers(s, velocity, facing) : thrustNumbersJS(s, velocity, facing);
      s.vx = r[0];
      s.vy = r[1];
      s.driveOmega = r[2];
      s.impactSpin = r[3];
      s.angle = r[4];
      s.omega = r[5];
      if (catastropheEnabled || exoticsEnabled) s.omegaImpactSpin = r[3] || 0;
      s.flame = r[8];
      moveSafe(s, r[6], r[7], false);
    }
    function thrustNumbers(s, velocity, facing) {
      const state = s.componentState, agile = fighterAgility(s), acceleration = s.d.a * (agile ? 1.6 : 1), turn = s.d.turn * (agile ? 1.45 : 1);
      let cached = componentDrives.get(s);
      if (!cached || cached.model !== s.model || cached.revision !== state.revision || cached.cx !== s.comX || cached.cy !== s.comY || cached.agile !== agile || cached.mass !== s.d.mass || cached.acceleration !== acceleration || cached.turn !== turn) {
        let drive;
        const key = [s.d.mass, acceleration, turn, s.comX, s.comY].join(":");
        if (!s.vox) {
          let templates2 = componentDriveTemplates.get(s.model);
          if (!templates2) {
            templates2 = /* @__PURE__ */ new Map();
            componentDriveTemplates.set(s.model, templates2);
          }
          drive = templates2.get(key);
          if (!drive) {
            drive = Components.propulsion(s.model, state.health, { mass: s.d.mass, acceleration, turn, cx: s.comX, cy: s.comY });
            templates2.set(key, drive);
          }
        } else drive = Components.propulsion(s.model, state.health, { mass: s.d.mass, acceleration, turn, cx: s.comX, cy: s.comY });
        cached = { model: s.model, revision: state.revision, cx: s.comX, cy: s.comY, agile, mass: s.d.mass, acceleration, turn, drive };
        componentDrives.set(s, cached);
      }
      const mass = Math.max(physicalFloor(s, 0.08), s.bodyMass), inertia = Math.max(physicalFloor(s, 0.04), s.bodyInertia);
      const control = battlePacing && Pacing.profiles[s.type]?.hull >= 1.8 ? Pacing.angularControl(s.angle, velocity.vx, velocity.vy, facing, s.d.v, turn, s.type, agile) : null;
      try {
        tickKernel.exports.tk_thrust_pre(
          s.vx,
          s.vy,
          s.angle,
          velocity.vx,
          velocity.vy,
          DT,
          acceleration,
          turn,
          mass,
          inertia,
          s.driveOmega || 0,
          agile ? 1 : 0,
          Number.isFinite(facing) ? facing : 0,
          Number.isFinite(facing) ? 1 : 0,
          control ? 1 : 0,
          control ? control.omega : 0,
          control ? control.damping : 0,
          TK_OUT
        );
        const F = tkViews(), fx = F[TK_OUT / 8], fy = F[TK_OUT / 8 + 1], torque = F[TK_OUT / 8 + 2];
        tickCount("thrustPre");
        const power = state.output.bridge > 0 ? state.output.power : 0, force = Components.solvePropulsion(cached.drive, fx, fy, torque, power);
        Visual.rememberDrive(s, cached.drive);
        tickKernel.exports.tk_thrust_post(
          s.vx,
          s.vy,
          s.angle,
          force.x,
          force.y,
          force.torque,
          mass,
          inertia,
          DT,
          s.driveOmega || 0,
          s.impactSpin || 0,
          s.systems.engine,
          s.systems.engine === 1 ? 1 : 0,
          FULL_ENGINE_SPIN_DAMPING,
          s.comX || 0,
          s.comY || 0,
          TK_OUT + 64
        );
        const v = tkViews(), o = (TK_OUT + 64) / 8;
        tickCount("thrustPost");
        return [v[o], v[o + 1], v[o + 2], v[o + 3], v[o + 4], v[o + 5], v[o + 6], v[o + 7], force.effort];
      } catch (error) {
        return tickDecline(error, () => thrustNumbersJS(s, velocity, facing));
      }
    }
    function thrustNumbersJS(s, velocity, facing) {
      const state = s.componentState, agile = fighterAgility(s), acceleration = s.d.a * (agile ? 1.6 : 1), turn = s.d.turn * (agile ? 1.45 : 1);
      let cached = componentDrives.get(s);
      if (!cached || cached.model !== s.model || cached.revision !== state.revision || cached.cx !== s.comX || cached.cy !== s.comY || cached.agile !== agile || cached.mass !== s.d.mass || cached.acceleration !== acceleration || cached.turn !== turn) {
        let drive;
        const key = [s.d.mass, acceleration, turn, s.comX, s.comY].join(":");
        if (!s.vox) {
          let templates2 = componentDriveTemplates.get(s.model);
          if (!templates2) {
            templates2 = /* @__PURE__ */ new Map();
            componentDriveTemplates.set(s.model, templates2);
          }
          drive = templates2.get(key);
          if (!drive) {
            drive = Components.propulsion(s.model, state.health, { mass: s.d.mass, acceleration, turn, cx: s.comX, cy: s.comY });
            templates2.set(key, drive);
          }
        } else drive = Components.propulsion(s.model, state.health, { mass: s.d.mass, acceleration, turn, cx: s.comX, cy: s.comY });
        cached = { model: s.model, revision: state.revision, cx: s.comX, cy: s.comY, agile, mass: s.d.mass, acceleration, turn, drive };
        componentDrives.set(s, cached);
      }
      const mass = Math.max(physicalFloor(s, 0.08), s.bodyMass), inertia = Math.max(physicalFloor(s, 0.04), s.bodyInertia), ca = Math.cos(s.angle), sa = Math.sin(s.angle);
      const response = refinedFlight ? s.r >= 20 ? 2.2 : 5.8 : 1 / DT;
      let ax = refinedFlight ? (velocity.vx - s.vx) * response : (velocity.vx - s.vx) / DT, ay = refinedFlight ? (velocity.vy - s.vy) * response : (velocity.vy - s.vy) / DT;
      const length = Math.hypot(ax, ay);
      if (length > acceleration) {
        ax *= acceleration / length;
        ay *= acceleration / length;
      }
      const heading = Number.isFinite(facing) ? facing : Math.hypot(velocity.vx, velocity.vy) > 0.3 ? Math.atan2(velocity.vy, velocity.vx) : s.angle, driveOmega = s.driveOmega || 0;
      let torque;
      if (refinedFlight) torque = Visual.flight(s.angle, heading, driveOmega, turn, inertia, cached.drive.torqueScale, s.r >= 20);
      else {
        const control = battlePacing && Pacing.profiles[s.type]?.hull >= 1.8 ? Pacing.angularControl(s.angle, velocity.vx, velocity.vy, facing, s.d.v, turn, s.type, agile) : null, wantedOmega = control ? control.omega : clamp(angdiff(heading, s.angle) * (agile ? 5 : 3), -turn, turn);
        torque = (wantedOmega - driveOmega) * (control ? control.damping : 4) * inertia;
      }
      const power = state.output.bridge > 0 ? state.output.power : 0, force = Components.solvePropulsion(cached.drive, (ax * ca + ay * sa) * mass, (-ax * sa + ay * ca) * mass, torque, power), oldAngle = s.angle;
      Visual.rememberDrive(s, cached.drive);
      const vx = s.vx + (force.x * ca - force.y * sa) / mass * DT, vy = s.vy + (force.x * sa + force.y * ca) / mass * DT;
      const spin = driveOmega + force.torque / inertia * DT, impactSpin = (s.impactSpin || 0) * (s.systems.engine === 1 ? FULL_ENGINE_SPIN_DAMPING : Math.exp(-DT * 0.8 * s.systems.engine));
      const angle = s.angle + (spin + impactSpin) * DT, omega = angdiff(angle, oldAngle) / DT;
      const nc = Math.cos(angle), ns = Math.sin(angle), cx = s.comX || 0, cy = s.comY || 0;
      return [vx, vy, spin, impactSpin, angle, omega, (ca - nc) * cx - (sa - ns) * cy, (sa - ns) * cx + (ca - nc) * cy, force.effort];
    }
    function integrateInertial(s) {
      const r = inertialNumbers(s);
      s.vx = r[0];
      s.vy = r[1];
      s.flame = r[2];
      s.impactSpin = r[3];
      s.angle = r[4];
      s.omega = r[5];
      if (catastropheEnabled || exoticsEnabled) s.omegaImpactSpin = r[3] || 0;
      moveSafe(s, s.vx * DT, s.vy * DT);
    }
    function inertialNumbers(s) {
      if (!tickEngineReady()) return inertialTailJS(s);
      try {
        const engine = s.systems.engine, facing = pilotBroadsideAngle(s);
        tickKernel.exports.tk_inertial(
          s.vx,
          s.vy,
          s.angle,
          s.aiVel.vx,
          s.aiVel.vy,
          flightAcceleration(s),
          engine,
          flightTurn(s),
          DT,
          FULL_ENGINE_SPIN_DAMPING,
          s.impactSpin || 0,
          facing === null ? 0 : facing,
          facing === null ? 1 : 0,
          engine === 1 ? 1 : 0,
          TK_OUT
        );
        const v = tkViews(), o = TK_OUT / 8;
        tickCount("inertial");
        return [v[o], v[o + 1], v[o + 2], v[o + 3], v[o + 4], v[o + 5]];
      } catch (error) {
        return tickDecline(error, () => inertialTailJS(s));
      }
    }
    function inertialTailJS(s) {
      const engine = s.systems.engine;
      const v = s.aiVel;
      let ax = v.vx - s.vx, ay = v.vy - s.vy, al = Math.hypot(ax, ay), max = flightAcceleration(s) * (0.18 + 0.82 * engine) * DT;
      if (al > max) {
        ax = ax / al * max;
        ay = ay / al * max;
      }
      s.vx += ax;
      s.vy += ay;
      s.flame = clamp((al <= max ? al : Math.hypot(ax, ay)) / (max || 1), 0.12, 1);
      const oldAngle = s.angle, sp = Math.hypot(s.vx, s.vy);
      s.impactSpin = (s.impactSpin || 0) * (s.systems.engine === 1 ? FULL_ENGINE_SPIN_DAMPING : Math.exp(-DT * 0.8 * s.systems.engine));
      s.angle += s.impactSpin * DT;
      const facing = pilotBroadsideAngle(s);
      if (facing !== null) s.angle += clamp(angdiff(facing, s.angle), -flightTurn(s) * (0.35 + 0.65 * engine) * DT, flightTurn(s) * (0.35 + 0.65 * engine) * DT);
      else if (sp > 0.3) s.angle += clamp(angdiff(Math.atan2(s.vy, s.vx), s.angle), -flightTurn(s) * (0.35 + 0.65 * engine) * DT, flightTurn(s) * (0.35 + 0.65 * engine) * DT);
      s.omega = angdiff(s.angle, oldAngle) / DT;
      if (catastropheEnabled || exoticsEnabled) s.omegaImpactSpin = s.impactSpin || 0;
      return [s.vx, s.vy, s.flame, s.impactSpin, s.angle, s.omega];
    }
    const RENDER_STRIDE = 8;
    const RENDER_TYPES = Object.freeze(["fighter", "interceptor", "bomber", "frigate", "destroyer", "cruiser", "battleship", "carrier", "flagship", "bastion", "tender", "drone", "seeker", "biter"]);
    const RENDER_TYPE_IDS = new Map(RENDER_TYPES.map((t, i) => [t, i]));
    let renderViewData = new Float32Array(0);
    let renderViewCount = 0;
    let renderViewTick = -1;
    function updateRenderView() {
      let n = 0;
      for (const s of ships) if (s.alive && !s.transit) n++;
      if (renderViewData.length < n * RENDER_STRIDE) renderViewData = new Float32Array(Math.max(64, n * RENDER_STRIDE));
      let o = 0;
      for (const s of ships) {
        if (!s.alive || s.transit) continue;
        renderViewData[o] = s.x;
        renderViewData[o + 1] = s.y;
        renderViewData[o + 2] = s.angle;
        renderViewData[o + 3] = s.r;
        renderViewData[o + 4] = s.team;
        renderViewData[o + 5] = RENDER_TYPE_IDS.get(s.type) ?? 255;
        renderViewData[o + 6] = s.shieldCap > 0 ? s.shield / s.shieldCap : 0;
        renderViewData[o + 7] = s.flame || 0;
        o += RENDER_STRIDE;
      }
      renderViewCount = n;
      renderViewTick = tick;
    }
    let residentGraduatedOnce = false;
    let residentGraduatedEpoch = -1;
    function residentBlockers() {
      if (residentGraduatedOnce && residentGraduatedEpoch === simulation.epoch) return [];
      const open = [];
      try {
        const eng = simulation.engine, hasCompact = !!(eng && eng.ready && typeof eng.motionCompact === "function");
        const bridgeOk = !!(simulation.stats && simulation.stats.gpuTicks > 0);
        if (!(hasCompact && bridgeOk)) open.push("VF-021 compact motion bridge");
      } catch (_) {
        open.push("VF-021 compact motion bridge");
      }
      try {
        const chk = typeof impactCheck === "function" ? impactCheck() : null;
        if (!(chk && chk.ordered === true && chk.unordered === 0 && chk.dropped === 0)) open.push("VF-023 ordered impact protocol");
      } catch (_) {
        open.push("VF-023 ordered impact protocol");
      }
      try {
        const avail = typeof gpuLifecycleAvailable === "function" ? gpuLifecycleAvailable() : false;
        const lc = typeof gpuLifecycle === "object" && gpuLifecycle ? gpuLifecycle : { synced: 0, dropped: -1, fallbacks: -1 };
        if (!(avail && lc.synced > 0 && lc.dropped === 0 && lc.fallbacks === 0)) open.push("VF-024 ballistic candidate slice");
      } catch (_) {
        open.push("VF-024 ballistic candidate slice");
      }
      try {
        const drill = runRecoverySelfCheck({ quiet: true });
        if (!(drill && drill.ok === true)) open.push("VF-029 exact device-loss recovery");
      } catch (_) {
        open.push("VF-029 exact device-loss recovery");
      }
      if (!open.length) {
        residentGraduatedOnce = true;
        residentGraduatedEpoch = simulation.epoch;
      }
      return open;
    }
    function residentStatus() {
      const blockers = residentBlockers(), graduated = blockers.length === 0;
      return {
        graduated,
        experimental: !graduated,
        mode: graduated ? "resident" : "hybrid",
        blockers,
        reason: graduated ? "GPU-resident simulation graduated: bridge + ordered impacts + lifecycle + recovery drill all verify in-code. CPU reference remains one click away in Simulation." : "GPU-resident simulation is experimental: " + blockers.length + " unmet graduation slices (" + blockers.join("; ") + "). Hybrid CPU-authoritative path is the default."
      };
    }
    let residentCacheTick = -1;
    let residentCacheEpoch = -1;
    let residentCacheValue = null;
    function residentStatusCached() {
      if (residentCacheValue && residentCacheTick === tick && residentCacheEpoch === simulation.epoch) return residentCacheValue;
      residentCacheValue = residentStatus();
      residentCacheTick = tick;
      residentCacheEpoch = simulation.epoch;
      return residentCacheValue;
    }
    const recoveryJournal = [];
    let recoverySeq = 0;
    const recoveryCheckpoints = [];
    let recoveryCheckpointSeq = 0;
    function journalEvent(kind, detail) {
      recoverySeq++;
      recoveryJournal.push({ seq: recoverySeq, epoch: simulation.epoch, tick, sim: Math.round(sim * 1e6) / 1e6, kind: String(kind), detail: String(detail || "").slice(0, 240) });
      if (recoveryJournal.length > 64) recoveryJournal.splice(0, recoveryJournal.length - 64);
      return recoverySeq;
    }
    function shipCoreDigest() {
      const parts = [];
      for (const s of ships) {
        if (!s.alive) continue;
        parts.push(s.id + ":" + Math.round(s.x * 1e3) + "," + Math.round(s.y * 1e3) + "," + Math.round(s.hp * 100) + "," + (s.structure ? Math.round(s.structure * 1e6) : 0));
      }
      parts.sort();
      let h = 0;
      const str = parts.join("|");
      for (let i = 0; i < str.length; i++) {
        h = Math.imul(h, 31) + str.charCodeAt(i) | 0;
      }
      return { alive: parts.length, hash: (h >>> 0).toString(16) };
    }
    function takeRecoveryCheckpoint(kind) {
      if (simulation.inFlight) throw new Error("Checkpoint refused mid-transaction: capture only at a committed tick.");
      recoveryCheckpointSeq++;
      const digest = shipCoreDigest();
      const cp = {
        id: recoveryCheckpointSeq,
        epoch: simulation.epoch,
        tick,
        sim,
        kind: String(kind || "manual"),
        seed,
        shipsAlive: digest.alive,
        digest: digest.hash,
        rounds: rounds.length,
        kills: kills.slice()
      };
      recoveryCheckpoints.push(cp);
      if (recoveryCheckpoints.length > 8) recoveryCheckpoints.shift();
      journalEvent("checkpoint", "id=" + cp.id + " tick=" + tick + " alive=" + digest.alive + " digest=" + digest.hash);
      return { id: cp.id, epoch: cp.epoch, tick: cp.tick, sim: cp.sim, shipsAlive: cp.shipsAlive, digest: cp.digest };
    }
    function restoreRecoveryCheckpoint(id2) {
      const cp = recoveryCheckpoints.find((c) => c.id === id2);
      if (!cp) return { restored: false, reason: "unknown checkpoint id=" + id2 + "; live state untouched at tick=" + tick };
      if (cp.epoch !== simulation.epoch) return { restored: false, reason: "epoch changed (world reset) since checkpoint id=" + id2 + "; refusing cross-epoch restore, live state untouched at tick=" + tick };
      const now = shipCoreDigest();
      if (now.alive !== cp.shipsAlive || now.hash !== cp.digest)
        return { restored: false, reason: "live roster/digest diverged from checkpoint id=" + id2 + " (alive " + now.alive + " vs " + cp.shipsAlive + "); refusing silent rollback, live state untouched at tick=" + tick };
      if (cp.tick !== tick || cp.sim !== sim)
        return { restored: false, reason: "tick/sim advanced since checkpoint id=" + id2 + "; restore is a no-op validation (state already committed past it), live state untouched" };
      journalEvent("restore-validated", "id=" + id2 + " tick=" + tick);
      return { restored: true, id: cp.id, tick: cp.tick, sim: cp.sim, shipsAlive: cp.shipsAlive };
    }
    function noteDeviceLoss(which, error) {
      let cp = null;
      try {
        if (!simulation.inFlight) cp = takeRecoveryCheckpoint("device-loss-" + which);
      } catch (e) {
        cp = null;
      }
      journalEvent("device-loss", which + ": " + String(error && error.message || error).slice(0, 160) + (cp ? " checkpoint=" + cp.id : " (live state retained, no checkpoint mid-transaction)"));
    }
    function runRecoverySelfCheck({ quiet = false } = {}) {
      if (simulation.inFlight || simulation.disposed) return { ok: false, reason: "dry-run refused mid-transaction (inFlight); retry at a committed tick" };
      const keepJournal = recoveryJournal.slice(), keepSeq = recoverySeq, keepCps = recoveryCheckpoints.slice(), keepCpSeq = recoveryCheckpointSeq;
      let cp = null;
      try {
        cp = takeRecoveryCheckpoint("dry-run");
      } catch (e) {
        return { ok: false, reason: "dry-run checkpoint failed: " + String(e && (e.message || e) || e).slice(0, 160) };
      }
      ;
      const val = restoreRecoveryCheckpoint(cp.id);
      const ok = !!(val && val.restored === true);
      let contiguous = true, gapAt = -1;
      const tail = recoveryJournal.slice(-4);
      for (let i = 1; i < tail.length; i++) {
        if (tail[i].seq !== tail[i - 1].seq + 1) {
          contiguous = false;
          gapAt = i;
          break;
        }
      }
      const out = { ok: ok && contiguous, id: cp.id, tick: cp.tick, alive: cp.shipsAlive, digest: cp.digest, contiguous, gapAt, validated: !!val.restored };
      recoveryJournal.length = 0;
      for (const e of keepJournal) recoveryJournal.push(e);
      recoverySeq = keepSeq;
      recoveryCheckpoints.length = 0;
      for (const c of keepCps) recoveryCheckpoints.push(c);
      recoveryCheckpointSeq = keepCpSeq;
      if (!quiet) journalEvent("dry-run", "id=" + cp.id + " ok=" + out.ok + " digest=" + cp.digest);
      if (!ok) return { ok: false, reason: "restore validation failed: " + String(val && val.reason || "unknown").slice(0, 160), id: cp.id, digest: cp.digest };
      if (!contiguous) return { ok: false, reason: "journal gap during drill at window index " + gapAt, id: cp.id, digest: cp.digest };
      return out;
    }
    const TERRAN_LOADOUT = {
      frigate: { guns: 2, pd: 2, beams: 0, barrels: 2, damage: 19, cycle: 0.88, pdRange: 570 },
      destroyer: { guns: 3, pd: 2, beams: 0, barrels: 2, damage: 37, cycle: 1.4, pdRange: 650 },
      cruiser: { guns: 4, pd: 4, beams: 1, barrels: 2, damage: 58, cycle: 2.2, pdRange: 720, beamRange: 2100, beamDps: 215, beamOn: 3, beamCool: 9 },
      battleship: { guns: 6, pd: 6, beams: 1, barrels: 3, damage: 74, cycle: 3.4, pdRange: 810, beamRange: 2750, beamDps: 325, beamOn: 3.2, beamCool: 10.5 },
      carrier: { guns: 2, pd: 8, beams: 0, barrels: 2, damage: 22, cycle: 0.82, pdRange: 920 },
      flagship: { guns: 8, pd: 8, beams: 2, barrels: 3, damage: 96, cycle: 3.6, pdRange: 1050, beamRange: 3350, beamDps: 400, beamOn: 3.6, beamCool: 12 },
      spear: { guns: 1, pd: 2, beams: 0, barrels: 1, damage: 850, cycle: 16, pdRange: 700 },
      bastion: { guns: 6, pd: 8, beams: 2, barrels: 3, damage: 62, cycle: 2.8, pdRange: 1e3, beamRange: 3300, beamDps: 300, beamOn: 3, beamCool: 10 }
    };
    const MILITIA_LOADOUT = {
      frigate: { guns: 2, pd: 1, beams: 0, barrels: 1, damage: 16, cycle: 0.8, pdRange: 480 },
      destroyer: { guns: 2, pd: 2, beams: 0, barrels: 1, damage: 24, cycle: 1.3, pdRange: 540 },
      cruiser: { guns: 3, pd: 2, beams: 0, barrels: 1, damage: 42, cycle: 1.95, pdRange: 620 }
    };
    const IMPERIUM_LOADOUT = {
      frigate: { guns: 2, pd: 2, beams: 0, barrels: 3, damage: 22, cycle: 1.3, pdRange: 570 },
      destroyer: { guns: 3, pd: 2, beams: 0, barrels: 3, damage: 40, cycle: 2.1, pdRange: 650 },
      cruiser: { guns: 4, pd: 4, beams: 1, barrels: 3, damage: 62, cycle: 3.3, pdRange: 720, beamRange: 2100, beamDps: 260, beamOn: 2.2, beamCool: 11 },
      battleship: { guns: 6, pd: 6, beams: 1, barrels: 4, damage: 80, cycle: 4.9, pdRange: 810, beamRange: 2750, beamDps: 420, beamOn: 2.4, beamCool: 13 },
      carrier: { guns: 2, pd: 8, beams: 0, barrels: 3, damage: 24, cycle: 1.25, pdRange: 920 },
      flagship: { guns: 8, pd: 8, beams: 2, barrels: 4, damage: 104, cycle: 5.2, pdRange: 1050, beamRange: 3350, beamDps: 480, beamOn: 2.6, beamCool: 14 },
      spear: { guns: 1, pd: 2, beams: 0, barrels: 1, damage: 850, cycle: 16, pdRange: 700 },
      bastion: { guns: 6, pd: 8, beams: 2, barrels: 4, damage: 66, cycle: 4, pdRange: 1e3, beamRange: 3300, beamDps: 360, beamOn: 2.4, beamCool: 13 }
    };
    const FED_LOADOUT = {
      frigate: { guns: 3, pd: 3, beams: 0, barrels: 3, damage: 15, cycle: 0.72, pdRange: 620 },
      destroyer: { guns: 4, pd: 3, beams: 0, barrels: 3, damage: 30, cycle: 1.15, pdRange: 700 },
      cruiser: { guns: 5, pd: 4, beams: 1, barrels: 3, damage: 40, cycle: 1.6, pdRange: 720, beamRange: 2100, beamDps: 215, beamOn: 3.2, beamCool: 9.2 },
      battleship: { guns: 7, pd: 6, beams: 1, barrels: 4, damage: 55, cycle: 2.6, pdRange: 810, beamRange: 2750, beamDps: 325, beamOn: 3.4, beamCool: 10.6 },
      carrier: { guns: 4, pd: 8, beams: 0, barrels: 3, damage: 15, cycle: 0.66, pdRange: 920 },
      flagship: { guns: 8, pd: 8, beams: 2, barrels: 4, damage: 62, cycle: 2.8, pdRange: 1050, beamRange: 3350, beamDps: 400, beamOn: 3.6, beamCool: 12.2 },
      spear: { guns: 1, pd: 2, beams: 0, barrels: 1, damage: 850, cycle: 16, pdRange: 700 },
      bastion: { guns: 6, pd: 8, beams: 2, barrels: 4, damage: 42, cycle: 2.1, pdRange: 1e3, beamRange: 3300, beamDps: 300, beamOn: 3.2, beamCool: 10.2 }
    };
    const TERRAN_DECKS = {
      frigate: { guns: [[0.5, 0], [-0.36, 0]], pd: [[-0.06, -0.11], [-0.06, 0.11]] },
      destroyer: { guns: [[0.58, 0], [0.05, 0], [-0.46, 0]], pd: [[-0.17, -0.15], [-0.17, 0.15]] },
      cruiser: { guns: [[0.61, 0], [-0.48, 0], [0.09, -0.14], [0.09, 0.14]], pd: [[-0.63, -0.19], [-0.63, 0.19], [0.34, -0.2], [0.34, 0.2]], beams: [[0.34, 0]] },
      battleship: { guns: [[0.61, 0], [0.27, 0], [-0.18, 0], [-0.59, 0], [0.11, -0.34], [0.11, 0.34]], pd: [[-0.73, -0.18], [-0.73, 0.18], [-0.36, -0.2], [-0.36, 0.2], [0.44, -0.2], [0.44, 0.2]], beams: [[0.46, 0]] },
      carrier: { guns: [[0.33, -0.37], [0.33, 0.37]], pd: [[-0.7, -0.38], [-0.7, 0.38], [-0.39, -0.38], [-0.39, 0.38], [-0.06, -0.38], [-0.06, 0.38], [0.4, -0.17], [0.4, 0.17]] },
      flagship: { guns: [[0.65, 0], [0.25, 0], [-0.25, 0], [-0.67, 0], [-0.04, -0.29], [-0.04, 0.29], [-0.44, -0.32], [-0.44, 0.32]], pd: [[-0.74, -0.39], [-0.74, 0.39], [-0.48, -0.39], [-0.48, 0.39], [0.12, -0.39], [0.12, 0.39], [0.4, -0.34], [0.4, 0.34]], beams: [[0.46, -0.11], [0.46, 0.11]] },
      spear: { guns: [[0.7, 0]], pd: [[-0.3, -0.15], [-0.3, 0.15]] },
      bastion: { guns: [[0.65, 0], [0.22, 0], [-0.35, 0], [-0.65, 0], [0.05, -0.18], [0.05, 0.18]], pd: [[-0.71, -0.28], [-0.71, 0.28], [-0.42, -0.28], [-0.42, 0.28], [-0.13, -0.16], [-0.13, 0.16], [0.38, -0.15], [0.38, 0.15]], beams: [[0.46, -0.06], [0.46, 0.06]] }
    };
    const FED_EXTRA_DECKS = {
      frigate: { guns: [[0.12, 0]], pd: [[-0.56, 0]] },
      destroyer: { guns: [[0.3, 0]], pd: [[-0.68, 0]] },
      cruiser: { guns: [[0.34, 0]] },
      battleship: { guns: [[-0.4, 0]] },
      carrier: { guns: [[-0.12, -0.3], [-0.12, 0.3]] }
    };
    const terranOptions = { enabled: true, pointDefense: true, beams: true };
    const terranStats = { mainRounds: 0, pdRounds: 0, intercepted: 0, beamBursts: 0, beamTicks: 0, beamHullEnergy: 0, beamShieldEnergy: 0, blockedBeams: 0, disabledMounts: 0 };
    const terranIncoming = new Grid(220);
    const terranProjectileClaims = /* @__PURE__ */ new Map();
    const terranTargetClaims = /* @__PURE__ */ new Map();
    let terranTargets = [];
    let terranShots = [];
    let humanTrial = false;
    const PD_AMMO = { label: "Guardian CIWS interceptor", kind: "pd", color: "#a7e8ff", speed: 1, damage: 1, shield: 0.52, penetration: 0, pellets: 1, splash: 0, ricochet: false, shards: 0 };
    const BEAM_AMMO = { label: "Solace sustained thermal beam", kind: "beam", shield: 1.12, penetration: 0 };
    const IMPERIUM_PD_AMMO = { label: "Flak sponson burst", kind: "pd", color: "#ffd25e", speed: 1, damage: 1, shield: 0.52, penetration: 0, pellets: 1, splash: 0, ricochet: false, shards: 0 };
    const IMPERIUM_BEAM_AMMO = { label: "Adeptas lance", kind: "beam", shield: 1.3, penetration: 0.4 };
    function terranHash(a, b) {
      let x = Math.imul(a + 31, 374761393) ^ Math.imul(b + 17, 668265263);
      x = Math.imul(x ^ x >>> 13, 1274126177);
      return ((x ^ x >>> 16) >>> 0) / 4294967296;
    }
    function terranLoadout(fk, type) {
      return (fk === "militia" ? MILITIA_LOADOUT : fk === "federation" ? FED_LOADOUT : fk === "imperium" ? IMPERIUM_LOADOUT : TERRAN_LOADOUT)[type];
    }
    function createTerranMounts(model) {
      const fk = model.factionStyle || factionChoice[model.team], cfg = terranLoadout(fk, model.type);
      if (!humanFaction(fk) || !cfg) return [];
      const base2 = TERRAN_DECKS[model.type], plan = fk === "federation" ? {
        ...base2,
        guns: [...base2.guns, ...FED_EXTRA_DECKS[model.type]?.guns || []],
        pd: [...base2.pd, ...FED_EXTRA_DECKS[model.type]?.pd || []]
      } : base2, out = [], used = [];
      for (const kind of ["guns", "pd", "beams"]) for (const [x, y] of (plan[kind] || []).slice(0, cfg[kind])) {
        const preferredX = x * DEF[model.type].r, preferredY = y * DEF[model.type].r;
        let best = -1, score = Infinity;
        for (let col = 0; col < model.plane; col++) {
          const z = model.top[col];
          if (z < 1) continue;
          const i = col + z * model.plane;
          if ([1, 5, 6, 7].includes(model.role[i])) continue;
          const ix2 = col % model.nx, iy2 = Math.floor(col / model.nx), lx = (ix2 + 0.5 - model.nx / 2) * model.cs, ly = (iy2 + 0.5 - model.ny / 2) * model.cs;
          let cost = (lx - preferredX) ** 2 + (ly - preferredY) ** 2;
          for (const q of used) {
            const dist2 = Math.hypot(ix2 - q.x, iy2 - q.y);
            if (dist2 < 3.1) cost += 1e7 * (3.1 - dist2);
          }
          if (cost < score) {
            score = cost;
            best = col;
          }
        }
        if (best < 0) continue;
        const ix = best % model.nx, iy = Math.floor(best / model.nx), cells = [], health = [];
        for (let yy = Math.max(0, iy - 1); yy <= Math.min(model.ny - 1, iy + 1); yy++) for (let xx = Math.max(0, ix - 1); xx <= Math.min(model.nx - 1, ix + 1); xx++) {
          const col = xx + yy * model.nx, z = model.top[col];
          if (z < 0) continue;
          for (let zz = Math.max(0, z - 1); zz <= z; zz++) {
            const i = col + zz * model.plane;
            if (model.mat[i]) {
              cells.push(i);
              health.push(model.hp[i]);
            }
          }
        }
        used.push({ x: ix, y: iy });
        const part = { index: out.length, kind: kind === "guns" ? "main" : kind === "beams" ? "beam" : "pd", x: (ix + 0.5 - model.nx / 2) * model.cs, y: (iy + 0.5 - model.ny / 2) * model.cs, cells, health, healthTotal: health.reduce((n, h) => n + h, 0) };
        const top = best + model.top[best] * model.plane;
        if (!model.componentVersion && ![1, 5, 6, 7].includes(model.role[top])) model.mat[top] = VX.GUN;
        out.push(part);
      }
      return out;
    }
    function initTerranArsenal(s) {
      if (blasterFighter(s)) {
        s.arsenal = null;
        return;
      }
      const fk = s.factionKey || factionChoice[s.team], cfg = terranLoadout(fk, s.type);
      s.arsenal = null;
      if (!humanFaction(fk) || !cfg) return;
      if (!s.model.terranMounts) s.model.terranMounts = createTerranMounts(s.model);
      s.arsenal = { cfg, scan: 0, nearby: [], livePD: 0, mounts: s.model.terranMounts.map((p) => ({ ...p, angle: s.angle, target: null, targetType: "ship", cooldown: terranHash(s.id, p.index) * cfg.cycle, scan: 0, recoil: 0, healthNow: 1, disabled: false, burst: 0, state: "ready", timer: 0, beamEnergy: 0, beamVisual: null, lastFired: -1e3 })) };
    }
    function mountIntegrity(s, m) {
      if (routedEnabled && s.componentState && Number.isInteger(m.componentPart)) {
        const h = s.componentState.health[m.componentPart] || 0;
        return h >= 0.25 && (m.componentSupply !== "projectile" || routed.ammoAvailable(s, m.componentPart) > 0) ? h * routed.powerFor(s, m.componentPart) : 0;
      }
      if (hasComponentShips && s.componentState && Number.isInteger(m.componentPart)) {
        const state = s.componentState, h = state.health[m.componentPart] || 0, out = state.output, supplied = m.componentSupply !== "projectile" || out.ammo > 0, power = m.componentSupply === "shield" || out.bridge > 0 ? out.power : 0;
        return h >= 0.25 && supplied ? h * power : 0;
      }
      if (!s.vox) return 1;
      const v = s.vox;
      let hp = 0;
      for (const i of m.cells) if (v.mat[i]) hp += v.hp[i];
      return hp / Math.max(1, m.healthTotal);
    }
    function terranMountPose(s, m) {
      const co = Math.cos(s.angle), si = Math.sin(s.angle);
      return { x: s.x + co * m.x - si * m.y, y: s.y + si * m.x + co * m.y };
    }
    function terranRange(s, m) {
      const kit = s.model.blueprint && Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind];
      return m.kind === "pd" ? s.arsenal.cfg.pdRange : m.kind === "beam" ? s.arsenal.cfg.beamRange : kit?.refit && kit.beam ? Math.min(kit.range, s.d.range) : s.d.range;
    }
    function mountTargetValid(s, m, t) {
      if (!t) return false;
      const rr = terranRange(s, m);
      if (m.targetType === "round") {
        return m.targetGen === (t._gen || 0) && !t._gone && !t._intercepted && t.team !== s.team && Math.hypot(t.x - s.x, t.y - s.y) < rr + s.r + 30;
      }
      return t.alive && !t.transit && t.warp <= 0 && t.team !== s.team && Math.hypot(t.x - s.x, t.y - s.y) < rr + s.r + t.r;
    }
    function selectMountTarget(s, m) {
      const a = s.arsenal, range = terranRange(s, m);
      let best = null, score = Infinity, type = "ship";
      if (m.kind === "pd" && terranOptions.pointDefense) {
        for (const p of terranIncoming.near(s.x, s.y, range + s.r, terranShots)) {
          if (p.team === s.team || p._gone || p._intercepted) continue;
          const dx = p.x - s.x, dy = p.y - s.y, dist2 = Math.hypot(dx, dy);
          if (dist2 > range + s.r) continue;
          const vx = p.vx - s.vx, vy = p.vy - s.vy, approach = -(dx * vx + dy * vy) / (vx * vx + vy * vy || 1);
          if (approach < -0.08 || approach > 4) continue;
          const miss = Math.hypot(dx + vx * approach, dy + vy * approach);
          if (miss > s.r + 240) continue;
          const claims2 = terranProjectileClaims.get(p) || 0, hp = p._pdHP ?? Math.max(14, Math.min(55, p.damage * 0.3));
          const val = dist2 * 0.18 + Math.max(0, approach) * 18 + claims2 * 6 + (m.index % 2 === 0 && approach > 0.8 ? 210 : 0);
          if (claims2 >= hp + 16) continue;
          if (val < score) {
            best = p;
            score = val;
            type = "round";
          }
        }
      }
      for (const t of a.nearby) {
        if (!t.alive || t.transit || t.warp > 0 || t.team === s.team) continue;
        if (m.kind === "pd" && t.r >= 20) continue;
        if (m.kind === "beam" && t.r < 20) continue;
        const dist2 = Math.hypot(t.x - s.x, t.y - s.y);
        if (dist2 > range + t.r) continue;
        const claims2 = terranTargetClaims.get(t.id) || 0, priority = s.order?.kind === "attack" && s.order.id === t.id;
        let val = dist2 * (m.kind === "pd" ? 0.5 : t.r < 20 ? 3.8 : 0.65) + claims2 / Math.max(60, t.hp) * 180;
        if (t.type === "bomber" && m.kind === "pd") val *= 0.7;
        if (t === m.target) val *= 0.88;
        if (priority && m.kind !== "pd") val *= 0.48;
        if (val < score) {
          best = t;
          score = val;
          type = "ship";
        }
      }
      m.target = best;
      m.targetType = type;
      m.targetGen = type === "round" ? best._gen || 0 : 0;
      if (best) {
        if (type === "round") terranProjectileClaims.set(best, (terranProjectileClaims.get(best) || 0) + 18);
        else terranTargetClaims.set(best.id, (terranTargetClaims.get(best.id) || 0) + (m.kind === "pd" ? 18 : s.arsenal.cfg.damage * s.arsenal.cfg.barrels));
      }
    }
    function terranClearLane(s, x, y, ex, ey, r = 1) {
      if (lineBlocked(x, y, ex, ey, r)) return false;
      const dx = ex - x, dy = ey - y, len = Math.hypot(dx, dy), p = { x, y, r };
      for (const other of tactical.near((x + ex) / 2, (y + ey) / 2, len * 0.5 + MAX_R + 16, [])) {
        if (other === s || !other.alive || other.transit || other.warp > 0 || other.team !== s.team) continue;
        if (segCircle(x, y, ex, ey, other.x, other.y, other.r + r) < 1 && traceHullWide(other, p, ex, ey, 1, 1)) return false;
      }
      return true;
    }
    function fireTerranBattery(s, m) {
      if (weaponFeelEnabled && m.kind === "main" && !armamentFor(s, s.model.blueprint?.parts[m.componentPart]).beam) return routedEnabled ? routed.withMount(s, m.componentPart, () => fireCleanBattery(s, m)) : fireCleanBattery(s, m);
      return routedEnabled ? routed.withMount(s, m.componentPart, () => fireTerranBatteryLegacy(s, m), Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind]?.energy || 0) : fireTerranBatteryLegacy(s, m);
    }
    function fireTerranBatteryLegacy(s, m) {
      if (!m.target || !mountTargetValid(s, m, m.target)) return false;
      const cfg = s.arsenal.cfg, pd = m.kind === "pd", weapon = pd ? s.factionKey === "imperium" ? IMPERIUM_PD_AMMO : PD_AMMO : armamentFor(s, s.model.blueprint?.parts[m.componentPart]), pose = terranMountPose(s, m);
      const speed = weapon.beam && !pd ? 1e5 : pacedShotSpeed(pd ? 2500 : s.d.shot * weapon.speed * (s.type === "frigate" ? 1.2 : 1.08), pd ? "pd" : weapon.kind), aim = aimVector(s, m.target, speed, pose.x, pose.y);
      if (Math.abs(angdiff(aim.angle, m.angle)) > (pd ? 0.035 : 0.045)) return false;
      const muzzle = pd ? Math.max(3, s.r * 0.034) : s.r * 0.08, x = pose.x + Math.cos(m.angle) * muzzle, y = pose.y + Math.sin(m.angle) * muzzle;
      const ex = m.target.x + m.target.vx * aim.time, ey = m.target.y + m.target.vy * aim.time;
      if (!terranClearLane(s, x, y, ex, ey, pd ? 0.5 : 1)) {
        m.cooldown = 0.16;
        return false;
      }
      const barrels = pd ? 2 : cfg.barrels, shotDamage = pd ? 18 : cfg.damage * weapon.damage;
      if (catastropheEnabled && (pd || !weapon.beam && !weapon.energyOnly) && !consumePhysicalAmmo(s, pd ? "pd" : weapon.kind, barrels)) return false;
      const launch = pd || !weapon.beam ? projectileLaunchFrame(s, x, y) : null;
      if (!pd && weapon.beam) {
        const index = m.componentPart, kit = Components.weapons[s.model.blueprint.parts[index].kind];
        s.componentState.mounts[index].beam = traceComponentBeam(s, x, y, m.angle, Math.min(s.d.range, kit.range), shotDamage * barrels, weapon);
        s.componentState.shots++;
      } else for (let b = 0; b < barrels; b++) {
        const off = (b - (barrels - 1) / 2) * Math.max(1, s.r * 0.013), spread = pd ? 9e-3 : weapon.refit ? weapon.spread : 6e-3, angle = m.angle + (terranHash(s.id + tick, b + m.index) - 0.5) * spread;
        const mx = x - Math.sin(m.angle) * off, my = y + Math.cos(m.angle) * off, mvx = launch ? launch.vx - launch.w * (my - y) : s.vx, mvy = launch ? launch.vy + launch.w * (mx - x) : s.vy, vx = Math.cos(angle) * speed + mvx, vy = Math.sin(angle) * speed + mvy;
        const p = pooledRound({ x: mx, y: my, vx, vy, ivx: vx, ivy: vy, team: s.team, source: s.id, factionKey: s.factionKey, damage: shotDamage, r: pd ? 0.65 : Math.min(3, 1 + s.r * 9e-3), kind: pd ? "pd" : weapon.kind, color: weapon.color, weapon, blastRadius: pd ? 0 : weapon.splash || 0, age: 0, fuse: Infinity, maxAge: pd ? (cfg.pdRange + 120) / speed : Math.max(4, s.d.range / speed * 1.7), pd, hardpoint: m.index });
        p.px = p.x;
        p.py = p.y;
        initRound(p);
        rounds.push(p);
        recordProjectileRecoil(launch, p);
        if (pd) terranStats.pdRounds++;
        else terranStats.mainRounds++;
      }
      Visual.shot(x, y, m.angle, pd ? 3 : s.r * 0.1, weapon.kind, sim);
      m.recoil = 1;
      m.lastFired = sim;
      s.lastShot = sim;
      const reacted = applyProjectileRecoil(s, launch);
      flash(x, y, pd ? 4 : 8 + s.r * 0.018);
      if (!pd) {
        audioGun(s, weapon.kind);
        if (!reacted) {
          const impulse = shotDamage * barrels * 0.18;
          impactImpulse(s, pose.x, pose.y, -Math.cos(m.angle) * impulse, -Math.sin(m.angle) * impulse);
        }
      }
      if (pd) {
        m.burst++;
        m.cooldown = m.burst >= 7 ? 1 : 0.115;
        if (m.burst >= 7) m.burst = 0;
      } else m.cooldown = cfg.cycle * pacedCycle(s) / Math.max(0.35, 0.4 + 0.6 * s.systems.core);
      return true;
    }
    function coolBeam(m, cfg) {
      rememberBeam(m, null);
      m.state = "cooling";
      m.timer = cfg.beamCool;
      m.beamEnergy = 0;
      m.beamVisual = null;
    }
    function traceTerranBeam(s, m, energy) {
      return routedEnabled ? routed.withMount(s, m.componentPart, () => traceTerranBeamLegacy(s, m, energy), (Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind]?.energy || 0) * DT) : traceTerranBeamLegacy(s, m, energy);
    }
    function traceTerranBeamLegacy(s, m, energy) {
      if (fleetWarfareEnabled) energy *= FleetBalance.damageScale("beam", s.type);
      const cfg = s.arsenal.cfg, pose = terranMountPose(s, m), nx = Math.cos(m.angle), ny = Math.sin(m.angle), x = pose.x + nx * s.r * 0.06, y = pose.y + ny * s.r * 0.06;
      const ex = x + nx * cfg.beamRange, ey = y + ny * cfg.beamRange, p = { x, y, r: Math.max(0.75, s.r * 3e-3), team: s.team };
      let residual = energy, visibleEnd = { x: ex, y: ey }, absorbed = 0;
      for (let pass = 0; pass < 3; pass++) {
        let first = null, best = 1, shield = null, hull = null;
        for (const a of rg.near((x + ex) / 2, (y + ey) / 2, cfg.beamRange / 2 + p.r + 2, [])) {
          const t = segCircle(x, y, ex, ey, a.x, a.y, a.r + p.r);
          if (t < best) {
            best = t;
            first = a;
          }
        }
        for (const t of sg.near((x + ex) / 2, (y + ey) / 2, cfg.beamRange / 2 + MAX_R * 1.3 + 8, [])) {
          if (t === s || !t.alive || t.transit || t.warp > 0) continue;
          if (segCircle(x, y, ex, ey, t.x, t.y, t.r * 1.3 + p.r) > 1) continue;
          const sh = rayShield(t, p, ex, ey, 1, 1);
          if (sh && sh.t < best) {
            best = sh.t;
            first = t;
            shield = sh;
            hull = null;
          }
          const h = traceHullWide(t, p, ex, ey, 1, 1);
          if (h && h.t < best) {
            best = h.t;
            first = t;
            hull = h;
            shield = null;
          }
        }
        for (const t of debrisGrid.near((x + ex) / 2, (y + ey) / 2, cfg.beamRange / 2 + MAX_R + 100, [])) {
          if (!t.alive || t.age < 0.1 || segCircle(x, y, ex, ey, t.x, t.y, t.r + p.r) > 1) continue;
          const h = traceHullWide(t, p, ex, ey, 1, 1);
          if (h && h.t < best) {
            best = h.t;
            first = t;
            hull = h;
            shield = null;
          }
        }
        const bite = biterBlockContact(p, ex, ey, 0, 0, true);
        if (bite && bite.t < best) {
          best = bite.t;
          first = bite.biter;
          shield = null;
          hull = null;
        }
        visibleEnd = { x: x + (ex - x) * best, y: y + (ey - y) * best };
        if (!first) break;
        if (first.biter) {
          damageBiter(first, residual);
          residual = Math.max(0, residual - 1);
          if (residual > 1e-6) continue;
          break;
        }
        if (shield && first.team !== s.team) {
          const beamAmmo = s.factionKey === "imperium" ? IMPERIUM_BEAM_AMMO : BEAM_AMMO;
          const before = residual;
          residual = absorbBank(first, shield.index, residual, beamAmmo, visibleEnd.x, visibleEnd.y);
          terranStats.beamShieldEnergy += before - residual;
          absorbed += before - residual;
          if (residual <= 1e-3) break;
          continue;
        }
        if (hull && (first.team !== s.team || first.isWreck)) {
          damageHull(first, visibleEnd.x, visibleEnd.y, residual, nx, ny, "beam", s.team, { defer: true, bypassShield: true, sourceId: s.id });
          terranStats.beamHullEnergy += residual;
          combatEffect("spark", visibleEnd.x, visibleEnd.y, 5 + s.r * 0.018, "#a6e8ff", m.angle);
          break;
        }
        terranStats.blockedBeams++;
        break;
      }
      m.beamVisual = { x, y, ex: visibleEnd.x, ey: visibleEnd.y, at: sim, energy, absorbed };
      rememberBeam(m, m.beamVisual);
      terranStats.beamTicks++;
      if (typeof gpuBeamEnabled !== "undefined" && gpuBeamEnabled && typeof gpuBeamLastShots !== "undefined" && gpuBeamLastShots.length < 512) gpuBeamLastShots.push({ x, y, ex, ey, r: p.r, selfId: s.id | 0 });
    }
    function updateBeam(s, m, power) {
      const cfg = s.arsenal.cfg;
      if (m.state === "cooling") {
        m.timer = Math.max(0, m.timer - DT);
        if (m.timer <= 0) {
          m.state = "ready";
          m.target = null;
          m.scan = 0;
        }
        return;
      }
      if (!terranOptions.beams || m.disabled || power < 0.18 || s.retreating) {
        if (m.state === "firing" || m.state === "charging") coolBeam(m, cfg);
        return;
      }
      if (m.state === "ready") {
        if (!m.target || !mountTargetValid(s, m, m.target)) return;
        const p = terranMountPose(s, m), aim = Math.atan2(m.target.y - p.y, m.target.x - p.x);
        if (Math.abs(angdiff(aim, m.angle)) > 0.07 || !terranClearLane(s, p.x, p.y, m.target.x, m.target.y, 1)) return;
        m.state = "charging";
        m.timer = 0.65;
        m.beamVisual = null;
      } else if (m.state === "charging") {
        if (!mountTargetValid(s, m, m.target)) {
          coolBeam(m, cfg);
          return;
        }
        m.timer -= DT;
        if (m.timer <= 0) {
          m.state = "firing";
          m.timer = cfg.beamOn;
          m.beamEnergy = 0;
          terranStats.beamBursts++;
          s.lastShot = sim;
        }
      } else if (m.state === "firing") {
        const duration = Math.min(DT, Math.max(0, m.timer));
        m.timer = Math.max(0, m.timer - duration);
        if (m.timer < 1e-7) m.timer = 0;
        m.beamEnergy += cfg.beamDps * power * duration;
        if (!m.beamVisual || sim - m.beamVisual.at >= 0.1 - 1e-6 || m.timer <= 0) {
          if (m.beamEnergy > 1e-6) traceTerranBeam(s, m, m.beamEnergy);
          m.beamEnergy = 0;
        }
        if (m.timer <= 0) coolBeam(m, cfg);
      }
    }
    function refreshIncomingOrdnance() {
      terranTargets.length = 0;
      for (const p of rounds) {
        if (p._gone || p._intercepted) continue;
        if (!p.pd && !p.fragment && !HEAVY_KINDS.has(p.kind) && Math.hypot(p.vx, p.vy) < 1550) {
          p._pdX = p.x;
          p._pdY = p.y;
          p._pdVx = p.vx;
          p._pdVy = p.vy;
          p._pdTick = tick;
          terranTargets.push(p);
        }
      }
      terranIncoming.build(terranTargets);
    }
    function updateHumanArsenals() {
      updateBiterBroods();
      updateGodArsenal();
      updateGuidedMissiles();
      updateInterceptorArsenals();
      updateRamDrones();
      terranProjectileClaims.clear();
      terranTargetClaims.clear();
      terranTargets.length = 0;
      for (const p of rounds) {
        if (p._gone || p._intercepted) continue;
        if (!p.pd && !p.fragment && !HEAVY_KINDS.has(p.kind) && Math.hypot(p.vx, p.vy) < 1550) {
          p._pdX = p.x;
          p._pdY = p.y;
          p._pdVx = p.vx;
          p._pdVy = p.vy;
          p._pdTick = tick;
          terranTargets.push(p);
        }
      }
      terranIncoming.build(terranTargets);
      if (!terranOptions.enabled || fleetWarfareEnabled) return;
      for (const s of ships) {
        const a = s.arsenal;
        if (weaponFeelEnabled && (s.transit || s.warp > 0)) {
          for (const m of a?.mounts || []) if (m.cycle) delete m.cycle;
        }
        if (blasterFighter(s) || !a || !s.alive || s.warp > 0 || s.transit || labMode && !humanTrial) continue;
        const power = sim < (s.godJammedUntil || 0) ? 0 : clamp(s.systems.core, 0, 1);
        a.scan -= DT;
        if (a.scan <= 0) {
          a.nearby = tactical.near(s.x, s.y, Math.max(s.d.range, a.cfg.beamRange || 0, a.cfg.pdRange) + MAX_R, a.nearby);
          let n = 0;
          for (const t of a.nearby) if (t.team !== s.team && t.alive && !t.transit && t.warp <= 0) a.nearby[n++] = t;
          a.nearby.length = n;
          a.scan = 0.3 + s.id % 5 * 0.02;
        }
        for (const m of a.mounts) {
          sampleMount(m);
          if (weaponFeelEnabled && m.cycle && (s.transit || s.warp > 0)) delete m.cycle;
          m.cooldown = Math.max(0, m.cooldown - DT);
          m.recoil = Math.max(0, m.recoil - DT * (m.kind === "pd" ? 7 : 2.5));
          m.healthNow = mountIntegrity(s, m);
          const off = m.healthNow < 0.22 || power < 0.12;
          if (off && !m.disabled) terranStats.disabledMounts++;
          m.disabled = off;
          if (m.disabled) {
            if (m.cycle) delete m.cycle;
            if (m.kind === "beam") updateBeam(s, m, power);
            continue;
          }
          m.scan -= DT;
          let targetValid = null;
          if (m.state === "ready" || m.kind !== "beam") {
            if (m.scan <= 0 || m.target && !(targetValid = mountTargetValid(s, m, m.target))) {
              selectMountTarget(s, m);
              m.scan = m.kind === "pd" ? 0.16 : 0.48 + m.index % 3 * 0.07;
              targetValid = null;
            }
          }
          if (m.target && (targetValid === null ? mountTargetValid(s, m, m.target) : targetValid)) {
            const p = terranMountPose(s, m), weapon = armamentFor(s, s.model.blueprint?.parts[m.componentPart]), speed = m.kind === "pd" ? pacedShotSpeed(2500, "pd") : weapon.refit ? pacedShotSpeed(s.d.shot * weapon.speed * (s.type === "frigate" ? 1.2 : 1.08), weapon.kind) : shellSpeed(s) * (battlePacing && s.type === "frigate" ? 1.2 : 1.08);
            const angle = m.kind === "beam" || m.kind === "main" && weapon.beam ? Math.atan2(m.target.y - p.y, m.target.x - p.x) : aimVector(s, m.target, speed, p.x, p.y).angle;
            const tracking = m.kind === "pd" ? 5.2 : m.kind === "beam" ? m.state === "firing" ? 0.58 : 0.92 : 1.1;
            m.angle += clamp(angdiff(angle, m.angle), -tracking * DT, tracking * DT);
          }
          if (m.kind === "beam") {
            updateBeam(s, m, power);
            continue;
          }
          if (m.kind === "pd" && !terranOptions.pointDefense) continue;
          if (weaponFeelEnabled && m.cycle) fireTerranBattery(s, m);
          else if (m.cooldown <= 0) fireTerranBattery(s, m);
        }
      }
    }
    const NUKE = { cooldown: 90, range: 3600, radius: 750, damage: 1500, telegraph: 3 };
    const NUKES_VERSION = "nukes-v1";
    const NO_NUKES_VERSION = "no-nukes-v1";
    function nukeBlast(x, y, team) {
      if (fleetWarfareEnabled) {
        detonateFleetProjectile({ x, y, vx: 0, vy: 0, team, source: -1, kind: "nuke", damage: NUKE.damage, baseDamage: NUKE.damage, blastRadius: 750, weapon: { splash: 750, shards: 0 }, color: "#ffd9a0" });
        audioHit(120, x, y);
        return;
      }
      blast(x, y, 60, team);
      combatEffect("shock", x, y, 750, "#ffd9a0");
      if (options.shakes) shake = Math.max(shake, 2.4);
      audioHit(120, x, y);
      for (const o of sg.near(x, y, 750 + MAX_R + 20, [])) {
        if (!o.alive || o.transit || o.warp > 0) continue;
        const dd = Math.hypot(o.x - x, o.y - y);
        if (dd > o.r + 750) continue;
        const f = (1 - Math.min(1, dd / 750)) ** 2, energy = NUKE.damage * f, remaining = absorbShield(o, energy, "nuke", x, y, team);
        if (remaining > 0) damageHull(o, o.x, o.y, remaining, o.x - x, o.y - y, "blast", team, { defer: true, bypassShield: true });
        const len = dd || 1, J = energy * 0.08;
        impactImpulse(o, o.x, o.y, (o.x - x) / len * J, (o.y - y) / len * J);
      }
    }
    function nearestNukeTarget(s) {
      let best = null, bs = Infinity;
      for (const o of tactical.near(s.x, s.y, NUKE.range, [])) {
        if (!o.alive || o.transit || o.warp > 0 || o.team === s.team || o.r < 20) continue;
        const d = (s.x - o.x) * (s.x - o.x) + (s.y - o.y) * (s.y - o.y);
        if (d < bs) {
          bs = d;
          best = o;
        }
      }
      return best;
    }
    function nukeShotClear(s, t) {
      let foe = 0, friend = 0;
      for (const o of sg.near(t.x, t.y, NUKE.radius, [])) {
        if (!o.alive || o.transit || o.warp > 0 || o.id === s.id) continue;
        const v = o.r < 20 ? 1 : Math.min(10, o.d.mass / 20);
        if (o.team === s.team) friend += v;
        else foe += v;
      }
      return foe > 0 && friend < foe * 0.6;
    }
    function updateFlagshipNukes() {
      if (!nukesEnabled) {
        for (const s of ships) if (s.nukeInbound) s.nukeInbound = null;
        return;
      }
      for (const s of ships) {
        if (s.nukeInbound) {
          const n = s.nukeInbound;
          n.t -= DT;
          if (tick % 30 === s.id % 30) flash(n.x, n.y, 60, "marker", -1);
          if (n.t <= 0) {
            s.nukeInbound = null;
            nukeBlast(n.x, n.y, s.team);
            log(hullName(s) + " \xB7 nuclear detonation", s.team);
          }
          continue;
        }
        if (!s.alive || s.team !== 0 || s.factionKey === "veyra" || s.factionKey === "frontier" || Expansion.factions[s.factionKey] || SciFi.moduleForFaction(s.factionKey) || s.type !== "flagship" || s.warp > 0 || s.transit || s.retreating) continue;
        if (hasComponentShips && (s.componentCustom || s.componentState && (s.systems.weapons < 0.18 || s.systems.bridge < 0.18))) continue;
        if (s.nukeCd === void 0) s.nukeCd = 20;
        s.nukeCd -= DT;
        if (s.nukeCd > 0) continue;
        const t = s.target && s.target.alive && !s.target.transit && s.target.team !== s.team && s.target.r >= 20 && dist(s, s.target) < NUKE.range ? s.target : nearestNukeTarget(s);
        if (!t || !nukeShotClear(s, t)) continue;
        s.nukeInbound = { x: t.x, y: t.y, t: NUKE.telegraph };
        s.nukeCd = NUKE.cooldown;
        flash(t.x, t.y, 90, "marker", -1);
        log(hullName(s) + " \xB7 nuclear launch detected \u2014 clear the blast zone", s.team);
        notice("Nuclear launch detected. Clear the blast zone.");
      }
    }
    function interceptCandidate(p, ex, ey, elapsed, left) {
      if (!p.pd) return null;
      let best = null, tmin = 1.000001;
      const dx = ex - p.x, dy = ey - p.y, travel = Math.hypot(dx, dy);
      for (const q of terranIncoming.near((p.x + ex) / 2, (p.y + ey) / 2, travel / 2 + 80, interceptScratch)) {
        if (q.team === p.team || q._gone || q._intercepted || q._pdTick !== tick) continue;
        const x0 = q._pdX + q._pdVx * elapsed, y0 = q._pdY + q._pdVy * elapsed, x1 = x0 + q._pdVx * left, y1 = y0 + q._pdVy * left;
        const hit = segCircle(p.x - x0, p.y - y0, ex - x1, ey - y1, 0, 0, p.r + q.r + 1.5);
        if (hit < tmin) {
          tmin = hit;
          best = q;
        }
      }
      return best ? { q: best, t: tmin } : null;
    }
    function resolvePDHit(p, q) {
      if (q.biter) {
        if (damageBiter(q, p.damage) && p.team === 0) terranStats.intercepted++;
        return;
      }
      if (q.ramDrone) {
        damageDrone(q, p.damage, p.x, p.y);
        return;
      }
      q._pdHP = (q._pdHP ?? Math.max(14, Math.min(55, q.damage * 0.3))) - p.damage;
      combatEffect("spark", p.x, p.y, q._pdHP <= 0 ? 13 : 5, "#c2eaff");
      if (q._pdHP <= 0) {
        if (cleanVisuals && impactTickOpen && Number.isFinite(q._pdX + q._pdY + q._pdVx + q._pdVy)) {
          const at = Math.min(DT, impactCurSeg.end), view = { ...q, x: q._pdX + q._pdVx * at, y: q._pdY + q._pdVy * at };
          combatSamples.start(view, sim, { x: q._pdX, y: q._pdY });
          combatSamples.end(view, sim, true, at);
        }
        q._intercepted = true;
        q._gone = true;
        if (q.improvedSeeker) wingUpgradeStats.missilesIntercepted++;
        if (p.team === 0) terranStats.intercepted++;
        else escalationStats.machineIntercepts++;
      }
    }
    function resetTerranCombat() {
      humanTrial = false;
      for (const k of Object.keys(terranStats)) terranStats[k] = 0;
      terranIncoming.build([]);
      terranProjectileClaims.clear();
      terranTargetClaims.clear();
    }
    function loadHumanTrial() {
      const routedCommand = routeSimulationAction("loadHumanTrial", arguments);
      if (routedCommand) return routedCommand;
      if (isAncientSide(1)) return loadAncientEncounter();
      if (shouldDeferGameAction()) {
        deferGameAction(loadHumanTrial);
        return;
      }
      const saved = { ...options };
      fractureLab();
      labOptions = saved;
      ships = [];
      groups = [];
      rounds = [];
      wrecks = [];
      chips = [];
      pending = [];
      particles = [];
      selected.clear();
      shipsById.clear();
      sg.build([]);
      tactical.build([]);
      debrisGrid.build([]);
      damageBatch.clear();
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      resetTerranCombat();
      humanTrial = true;
      combatRange = true;
      rangeShooter = rangeTarget = null;
      rangeTimer = 1e3;
      const a = spawn(0, isMilitiaSide(0) ? "cruiser" : "battleship", CX - 650, CY, false), escort = spawn(0, trialHull(0, "frigate"), CX - 350, CY + 280, false);
      const c = spawn(1, "cruiser", CX + 820, CY - 100, false), b = spawn(1, trialHull(1, "battleship"), CX + 1120, CY + 320, false);
      for (const s of [a, escort]) if (s) {
        s.order = { kind: "hold", x: s.x, y: s.y };
        s.angle = 0;
        s.scan = 999;
        s.target = null;
        for (const m of s.arsenal.mounts) {
          m.angle = 0;
          m.cooldown = m.index * 0.15;
        }
      }
      for (const s of [c, b]) if (s) {
        s.order = { kind: "hold", x: s.x, y: s.y };
        s.angle = Math.PI;
        s.target = a;
        s.scan = 999;
      }
      for (let lane = 0; lane < 3; lane++) {
        const gr = squad(1, "fighter", CX + 340 + lane * 160, CY + (lane - 1) * 250, 12, false);
        for (const f of gr.members) {
          f.target = a;
          f.scan = 999;
          f.objective = 6;
          f.aiNext = 999;
        }
      }
      sg.build(ships);
      tactical.build(ships);
      selected.add(a.id);
      followId = null;
      camera = { x: CX - 100, y: CY, z: 25, tx: CX - 100, ty: CY, tz: 25 };
      syncZoom();
      paused = false;
      options.speed = 0.75;
      setSimulationSpeed?.(0.75);
      $("pause").textContent = "Pause";
      log("HUMAN DEFENSE TRIAL \xB7 live swarm / independent batteries / sustained beams", 0);
      notice("Live trial replaces the sector. Inspect beam heat, PD bursts and damaged mounts. Reset sector returns to the campaign.");
      updateHUD();
    }
    const ESC_AMMO = {
      militiascrap: { label: "Scrapshot deck sweeper", kind: "scrap", color: "#edc58b", shield: 0.7, penetration: 0.3, ricochet: true, shards: 0 },
      militiarocket: { label: "Bottle-rocket salvage rack", kind: "rocket", color: "#ef9868", shield: 0.85, penetration: 0, ricochet: false, shards: 2 },
      militiabeam: { label: "Repurposed quarry cutter", kind: "beam", color: "#97d9bd", shield: 0.8, penetration: 0.4 },
      rail: { label: "Longbow rail penetrator", kind: "rail", color: "#b7e9ff", shield: 0.8, penetration: 6.4, ricochet: false, shards: 2 },
      martian: { label: "Redline tri-burst rail", kind: "rail", color: "#ffb291", shield: 0.82, penetration: 5.5, ricochet: false, shards: 1 },
      helios: { label: "Sunforge thermal penetrator", kind: "rail", color: "#ffe08e", shield: 0.88, penetration: 4.2, ricochet: false, shards: 0, burn: 5 },
      aurora: { label: "Lumen ion penetrator", kind: "rail", color: "#d3baff", shield: 1.25, penetration: 3.5, ricochet: false, shards: 0 },
      nomad: { label: "Needle-fan coil array", kind: "rail", color: "#91f1dd", shield: 0.8, penetration: 2.8, ricochet: false, shards: 0 },
      primer: { label: "Venom primer", kind: "corrosive", color: "#cced70", shield: 0.9, penetration: 0, ricochet: false, shards: 0, corrode: 5 },
      rupture: { label: "Rupture bone penetrator", kind: "bone", color: "#f4c18f", shield: 1.1, penetration: 3.4, ricochet: false, shards: 2, corrode: 3 },
      spine: { label: "Spine-storm organ", kind: "spine", color: "#edd7a1", shield: 0.7, penetration: 0.25, ricochet: false, shards: 0 },
      spore: { label: "Brood-spore cluster pod", kind: "spore", color: "#bd8dee", shield: 0.95, penetration: 0, ricochet: false, shards: 0, corrode: 4 },
      seed: { label: "Acid subspore", kind: "sporelet", color: "#bdea7b", shield: 0.7, penetration: 0, ricochet: false, shards: 0, corrode: 3 },
      plasma: { label: "Cataclysm bio-plasma", kind: "bioplasma", color: "#bbf397", shield: 1.5, penetration: 0, ricochet: false, shards: 0, burn: 4 },
      gauss: { label: "Foundry gauss array", kind: "gauss", color: "#8fdbff", shield: 1.08, penetration: 4.2, ricochet: false, shards: 1 },
      siegecharge: { label: "Foundry siege charge", kind: "siegepod", color: "#8fd9f1", shield: 1.1, penetration: 0, ricochet: false, shards: 2 },
      sentinel: { label: "Lattice interceptor", kind: "pd", color: "#a7dfff", shield: 0.45, penetration: 0, ricochet: false, shards: 0 },
      rocket: { label: "Marauder rocket rack", kind: "rocket", color: "#ff966d", shield: 0.95, penetration: 0, ricochet: false, shards: 3 },
      scrap: { label: "Scrapstorm cannon", kind: "scrap", color: "#e5c797", shield: 0.78, penetration: 0.35, ricochet: true, shards: 0 },
      broadside: { label: "Broadside rocket rack", kind: "rocket", color: "#ffb45e", shield: 0.95, penetration: 0, ricochet: false, shards: 3 },
      grapeshot: { label: "Grapeshot cannon", kind: "scrap", color: "#e8c890", shield: 0.78, penetration: 0.35, ricochet: true, shards: 0 },
      disruptor: { label: "Null-chord battery", kind: "disruptor", color: "#c5a4ff", shield: 2, penetration: 0.2, ricochet: false, shards: 0, jam: 3 },
      crescendo: { label: "Crescendo focus beam", kind: "beam", color: "#c5a4ff", shield: 1.35, penetration: 0, jam: 1 },
      crystal: { label: "Obelisk crystal lance", kind: "crystal", color: "#a4ffed", shield: 1.08, penetration: 3.2, ricochet: false, shards: 6 },
      prism: { label: "Prism fracture pod", kind: "prism", color: "#84e4ee", shield: 0.95, penetration: 0, ricochet: false, shards: 0 },
      shard: { label: "Prism daughter-shard", kind: "crystal", color: "#c4fff4", shield: 0.85, penetration: 0.7, ricochet: false, shards: 0 },
      macro: { label: "Macrocannon broadside shell", kind: "scrap", color: "#f0a04b", shield: 0.85, penetration: 1.2, ricochet: true, shards: 2 },
      nova: { label: "Nova cannon shell", kind: "scrap", color: "#ffd25e", shield: 0.8, penetration: 2.4, ricochet: false, shards: 8 },
      melta: { label: "Melta torpedo", kind: "cannon", color: "#ffe9b0", shield: 0.6, penetration: 9, ricochet: false, shards: 0 },
      lance40k: { label: "Adeptas lance beam", kind: "beam", color: "#f5d37a", shield: 1.6, penetration: 0.2, jam: 0 },
      graviton: { label: "Graviton pulsar", kind: "disruptor", color: "#c0392b", shield: 1.4, penetration: 0.3, ricochet: false, shards: 0, jam: 5 },
      hellstorm: { label: "Hellstorm bomb", kind: "scrap", color: "#ff8a3c", shield: 0.9, penetration: 0.5, ricochet: false, shards: 5 }
    };
    const ESC_GUNS = {
      scrapfan: { label: "Scrapshot deck sweeper", ammo: "militiascrap", speed: 780, damage: 12, range: 1040, charge: 0.12, cool: 3.5, burst: 2, gap: 0.18, pellets: 4, spread: 0.1, tracking: 2.6, role: "screen", shape: "rack" },
      bottlepod: { label: "Bottle-rocket salvage rack", ammo: "militiarocket", speed: 430, damage: 48, range: 1850, charge: 0.32, cool: 7.2, burst: 3, gap: 0.22, pellets: 1, spread: 0.025, tracking: 1.8, role: "any", shape: "rack", splash: 38 },
      quarrybeam: { label: "Repurposed quarry cutter", ammo: "militiabeam", speed: 1, damage: 72, range: 1800, charge: 1.1, cool: 10, burst: 1, gap: 0.1, pellets: 1, spread: 0, tracking: 0.62, role: "capital", shape: "rail", beam: true, on: 2.4, ramp: 0.8 },
      longbow: { label: "Longbow railgun", ammo: "rail", speed: 1680, damage: 220, range: 3100, charge: 1.05, cool: 6.4, burst: 1, gap: 0.1, pellets: 1, spread: 15e-4, tracking: 0.72, role: "capital", shape: "rail" },
      redline: { label: "Redline rail volley", ammo: "martian", speed: 1780, damage: 104, range: 2950, charge: 0.7, cool: 7, burst: 3, gap: 0.19, pellets: 1, spread: 2e-3, tracking: 0.95, role: "capital", shape: "rail" },
      sunforge: { label: "Sunforge thermal rail", ammo: "helios", speed: 1520, damage: 232, range: 2800, charge: 1.3, cool: 7.2, burst: 1, gap: 0.1, pellets: 1, spread: 2e-3, tracking: 0.6, role: "capital", shape: "rail" },
      needlefan: { label: "Needle-fan rail array", ammo: "nomad", speed: 1540, damage: 49, range: 2300, charge: 0.45, cool: 5.3, burst: 1, gap: 0.1, pellets: 5, spread: 0.028, tracking: 1.65, role: "any", shape: "rail" },
      rupture: { label: "Rupture organ", ammo: "rupture", speed: 610, damage: 146, range: 2600, charge: 0.85, cool: 6.5, burst: 2, gap: 0.38, pellets: 1, spread: 4e-3, tracking: 0.8, role: "capital", shape: "organic" },
      spine: { label: "Spine-storm battery", ammo: "spine", speed: 870, damage: 18, range: 1020, charge: 0.18, cool: 2.6, burst: 7, gap: 0.11, pellets: 1, spread: 0.015, tracking: 3.2, role: "screen", shape: "organic" },
      spore: { label: "Brood-spore mortar", ammo: "spore", speed: 380, damage: 115, range: 2300, charge: 0.95, cool: 7.3, burst: 2, gap: 0.45, pellets: 1, spread: 0.014, tracking: 1, role: "any", shape: "sac", cluster: "seed", children: 6, splash: 65 },
      plasma: { label: "Cataclysm bio-plasma", ammo: "plasma", speed: 410, damage: 330, range: 2750, charge: 1.7, cool: 10.5, burst: 1, gap: 0.1, pellets: 1, spread: 3e-3, tracking: 0.45, role: "capital", shape: "sac", splash: 90 },
      gauss: { label: "Foundry gauss battery", ammo: "gauss", speed: 1430, damage: 97, range: 2900, charge: 0.55, cool: 4.6, burst: 2, gap: 0.16, pellets: 1, spread: 3e-3, tracking: 1.1, role: "capital", shape: "machine" },
      sentinel: { label: "Lattice point defense", ammo: "sentinel", speed: 2450, damage: 16, range: 860, charge: 0, cool: 1.15, burst: 7, gap: 0.12, pellets: 1, spread: 0.01, tracking: 5, role: "pd", shape: "machine" },
      siegepod: { label: "Foundry siege pod", ammo: "siegecharge", speed: 490, damage: 160, range: 2500, charge: 1.2, cool: 8.3, burst: 2, gap: 0.26, pellets: 1, spread: 8e-3, tracking: 0.7, role: "capital", shape: "machine", splash: 65 },
      rockets: { label: "Marauder rocket rack", ammo: "rocket", speed: 480, damage: 67, range: 2350, charge: 0.35, cool: 7.4, burst: 5, gap: 0.2, pellets: 1, spread: 0.028, tracking: 1.7, role: "any", shape: "rack", splash: 62 },
      scrap: { label: "Scrapstorm broadside", ammo: "scrap", speed: 820, damage: 19, range: 1070, charge: 0.2, cool: 3.8, burst: 2, gap: 0.24, pellets: 5, spread: 0.12, tracking: 2.4, role: "screen", shape: "rack" },
      broadside: { label: "Freebooter rocket rack", ammo: "broadside", speed: 480, damage: 67, range: 2350, charge: 0.35, cool: 7.4, burst: 5, gap: 0.2, pellets: 1, spread: 0.028, tracking: 1.7, role: "any", shape: "rack", splash: 62 },
      grapeshot: { label: "Grapeshot broadside", ammo: "grapeshot", speed: 820, damage: 19, range: 1070, charge: 0.2, cool: 3.8, burst: 2, gap: 0.24, pellets: 5, spread: 0.12, tracking: 2.4, role: "screen", shape: "rack" },
      nullchord: { label: "Null-chord battery", ammo: "disruptor", speed: 900, damage: 68, range: 2550, charge: 0.65, cool: 5.9, burst: 3, gap: 0.22, pellets: 1, spread: 4e-3, tracking: 1.2, role: "capital", shape: "choir" },
      crescendo: { label: "Crescendo focus beam", ammo: "crescendo", speed: 1, damage: 124, range: 2550, charge: 1, cool: 11, burst: 1, gap: 0.1, pellets: 1, spread: 0, tracking: 0.65, role: "capital", shape: "choir", beam: true, on: 4.5, ramp: 1.25 },
      lance: { label: "Obelisk crystal lance", ammo: "crystal", speed: 960, damage: 161, range: 2850, charge: 1.1, cool: 6.9, burst: 1, gap: 0.1, pellets: 1, spread: 3e-3, tracking: 0.85, role: "capital", shape: "crystal" },
      prism: { label: "Prism fragment fan", ammo: "prism", speed: 580, damage: 137, range: 1920, charge: 0.85, cool: 6.7, burst: 1, gap: 0.1, pellets: 1, spread: 8e-3, tracking: 1.55, role: "any", shape: "crystal", cluster: "shard", children: 7, splash: 35 },
      macro: { label: "Macrocannon broadside", ammo: "macro", speed: 860, damage: 34, range: 1450, charge: 0.25, cool: 5.2, burst: 2, gap: 0.24, pellets: 4, spread: 0.09, tracking: 1.6, role: "screen", shape: "rack" },
      nova: { label: "Nova cannon", ammo: "nova", speed: 520, damage: 520, range: 3200, charge: 2.6, cool: 14, burst: 1, gap: 0.1, pellets: 1, spread: 4e-3, tracking: 0.35, role: "capital", shape: "rack", splash: 150 },
      melta: { label: "Melta torpedo tube", ammo: "melta", speed: 430, damage: 230, range: 1900, charge: 0.8, cool: 9, burst: 2, gap: 0.4, pellets: 1, spread: 6e-3, tracking: 1.1, role: "capital", shape: "rack", splash: 40 },
      adeptas: { label: "Adeptas lance", ammo: "lance40k", speed: 1, damage: 150, range: 3e3, charge: 0.9, cool: 9.5, burst: 1, gap: 0.1, pellets: 1, spread: 0, tracking: 0.7, role: "capital", shape: "choir", beam: true, on: 4, ramp: 1.2 },
      graviton: { label: "Graviton pulsar", ammo: "graviton", speed: 880, damage: 120, range: 2700, charge: 1.1, cool: 8.5, burst: 2, gap: 0.3, pellets: 1, spread: 6e-3, tracking: 0.9, role: "capital", shape: "choir", splash: 55 },
      hellstorm: { label: "Hellstorm bomb rack", ammo: "hellstorm", speed: 380, damage: 180, range: 1600, charge: 0.5, cool: 8, burst: 3, gap: 0.35, pellets: 1, spread: 0.05, tracking: 0.5, role: "any", shape: "rack", splash: 85 }
    };
    const ESC_SIZE = { frigate: 0.48, destroyer: 0.68, cruiser: 1, battleship: 1.32, carrier: 0.9, flagship: 1.65, bastion: 1.38, spear: 1.12 };
    const ESC_PROFILES = {
      aegis: { title: "LONG-RANGE KINETIC DEFENSE", note: "Longbow railguns charge, punch through armor, and recoil. Existing cannon banks, Guardian PD and Solace beams remain fitted." },
      martian: { title: "TRIPLE-PULSE RAIL ASSAULT", note: "Redline rail batteries release three hypervelocity slugs after one charge. The burst is followed by a capacitor cooldown." },
      helios: { title: "THERMAL SIEGE", note: "Sunforge rail slugs combine penetration with local burning. They complement the existing thermite cannons and sustained beams." },
      nomad: { title: "FLECHETTE SCREEN", note: "Needle-fan coil arrays launch five narrow-spread penetrators, favoring escorts and attack screens over raw siege damage." },
      xenohive: { title: "LIVING SIEGE ORGANISM", note: "Rupture organs pair acid primer with a bone penetrator. Spine storms screen fighters; brood pods burst into acid subspores. The largest hulls grow charging bio-plasma organs." },
      machine: { title: "MOBILE FOUNDRY FORTRESS", note: "Independent gauss banks, lattice interceptors and siege pods arm moving factories. Construction and fighter production remain active." },
      reavers: { title: "SATURATION RAID", note: "Staggered unguided rocket salvos saturate point defense; close-range Scrapstorm banks throw wide shrapnel fans." },
      choir: { title: "SHIELD BREAK / FOCUS FIRE", note: "Null-chord slugs jam shield recharge. Crescendo beams intensify while they stay on one target; interruption resets the buildup and forces cooldown." },
      crystal: { title: "FRACTAL LANCE", note: "Dense crystal lances shed fragments on impact. Prism pods split into seven physical daughter-shards before reaching the target." },
      pirates: { title: "FREEBOOTER BROADSIDE", note: "Ember rocket racks saturate point defense at range; close-in grapeshot fans shred screens. Same throw weight as the Reaver raid kits, fired from refitted human hulls." },
      imperium: { title: "IMPERIUM OF MAN BARRAGE", note: "Gothic hulls trade speed for nova shells, melta torpedoes, adeptas lances and graviton pulsars. Macrocannon broadsides still shred screens; long capacitor cooldowns follow each salvo." }
    };
    const escalationOptions = { enabled: true };
    const escalationStats = { shots: 0, railShots: 0, bioShots: 0, clusters: 0, children: 0, combos: 0, beamBursts: 0, beamTicks: 0, beamEnergy: 0, shieldEnergy: 0, machineIntercepts: 0, cancelled: 0, byFaction: {}, byWeapon: {} };
    let arsenalTrial = false;
    const escalationClaims = /* @__PURE__ */ new Map();
    const escalationDistanceCache = /* @__PURE__ */ new WeakMap();
    function escalationDistances(s) {
      const count = Math.min(128, s.extraArsenal.nearby.length);
      if (s.extraArsenal.mounts.length < 2 || !count) return null;
      let cache = escalationDistanceCache.get(s);
      if (!cache || cache.valid.length < count) {
        cache = { coordinates: new Float64Array(count * 5), valid: new Uint8Array(count), count };
        escalationDistanceCache.set(s, cache);
      } else cache.count = count;
      return cache;
    }
    function resetEscalation() {
      arsenalTrial = false;
      for (const k in escalationStats) escalationStats[k] = k === "byFaction" || k === "byWeapon" ? {} : 0;
      escalationClaims.clear();
    }
    function escalationLayout(s) {
      const t = s.type, f = s.factionKey;
      if (!ESC_SIZE[t]) return [];
      const huge = t === "flagship" || t === "bastion", large = huge || t === "battleship", medium = large || t === "cruiser" || t === "carrier";
      if (f === "militia") return t === "cruiser" ? [["quarrybeam", 1], ["bottlepod", 1]] : t === "destroyer" ? [["bottlepod", 1], ["scrapfan", 1]] : t === "frigate" ? [["scrapfan", 1]] : [];
      if (f === "imperium") {
        if (t === "battleship") return [["nova", 2], ["adeptas", 1]];
        if (t === "flagship") return [["nova", 3], ["adeptas", 2]];
        if (t === "bastion") return [["graviton", 2], ["adeptas", 1]];
        if (t === "cruiser") return [["adeptas", 1], ["macro", 2]];
        if (t === "destroyer") return [["melta", 1], ["macro", 1]];
        if (t === "carrier") return [["macro", 2]];
        if (t === "spear") return [["longbow", 2]];
        if (t === "frigate") return [["macro", 1]];
        return [];
      }
      if (humanFaction(f)) {
        const n = { frigate: 0, destroyer: 1, cruiser: 2, battleship: 3, carrier: 1, flagship: 4, bastion: 3, spear: 2 }[t];
        return [[{ aegis: "longbow", martian: "redline", helios: "sunforge", nomad: "needlefan", imperium: "macro", federation: "longbow" }[f] || "longbow", n]];
      }
      if (f === "xenohive") return [["spine", huge ? 5 : medium ? 3 : 2], ["rupture", huge ? 4 : large ? 3 : medium ? 2 : 1], ["spore", huge ? 3 : medium ? 2 : t === "destroyer" ? 1 : 0], ["plasma", huge ? 2 : large ? 1 : 0]];
      if (f === "machine") return [["lattice", huge ? 5 : medium ? 3 : 2], ["clockwork", huge ? 5 : medium ? 3 : 1], ["breach", large ? 2 : medium ? 1 : 0]];
      if (f === "reavers") return [["rockets", huge ? 5 : medium ? 3 : 2], ["scrap", large ? 4 : medium ? 3 : 1]];
      if (f === "choir") return [["nullchord", huge ? 4 : medium ? 3 : 2], ["crescendo", huge ? 2 : medium ? 1 : 0]];
      if (f === "crystal") return [["lance", huge ? 5 : medium ? 3 : 2], ["prism", huge ? 3 : medium ? 2 : 1]];
      if (f === "pirates") return [["broadside", huge ? 5 : medium ? 3 : 2], ["grapeshot", large ? 4 : medium ? 3 : 1]];
      return [];
    }
    function buildEscalationMounts(s) {
      const model = s.model, key = s.factionKey, layout = escalationLayout(s);
      model.escalationMounts = model.escalationMounts || {};
      if (model.escalationMounts[key]) return model.escalationMounts[key];
      const out = [], used = (model.terranMounts || []).map((m) => ({ x: m.x / model.cs + model.nx / 2 - 0.5, y: m.y / model.cs + model.ny / 2 - 0.5 }));
      for (const [weapon, count] of layout) for (let j = 0; j < count; j++) {
        const cfg = ESC_GUNS[weapon], lane = j % 2 ? 1 : -1, px = (0.52 - Math.floor(j / 2) * 0.32) * (cfg.shape === "sac" ? 0.8 : 1), py = lane * (cfg.role === "screen" || cfg.role === "pd" ? 0.28 : 0.12);
        let best = -1, score = Infinity;
        for (let col = 0; col < model.plane; col++) {
          const z = model.top[col];
          if (z < 1) continue;
          const i = col + z * model.plane;
          if ([1, 5, 6, 7].includes(model.role[i])) continue;
          const ix2 = col % model.nx, iy2 = Math.floor(col / model.nx), x = (ix2 + 0.5 - model.nx / 2) * model.cs, y = (iy2 + 0.5 - model.ny / 2) * model.cs;
          let cost = (x - px * s.r) ** 2 + (y - py * s.r) ** 2;
          for (const q of used) {
            const ds = (ix2 - q.x) ** 2 + (iy2 - q.y) ** 2;
            if (ds < 8) cost += 1e6 * (8 - ds);
          }
          if (cost < score) {
            score = cost;
            best = col;
          }
        }
        if (best < 0) continue;
        const ix = best % model.nx, iy = Math.floor(best / model.nx), cells = [], health = [];
        for (let yy = Math.max(0, iy - 1); yy <= Math.min(model.ny - 1, iy + 1); yy++) for (let xx = Math.max(0, ix - 1); xx <= Math.min(model.nx - 1, ix + 1); xx++) {
          const col = xx + yy * model.nx, z = model.top[col];
          if (z < 0) continue;
          for (let zz = Math.max(0, z - 1); zz <= z; zz++) {
            const i = col + zz * model.plane;
            if (model.mat[i]) {
              cells.push(i);
              health.push(model.hp[i]);
            }
          }
        }
        used.push({ x: ix, y: iy });
        out.push({ index: out.length, weapon, x: (ix + 0.5 - model.nx / 2) * model.cs, y: (iy + 0.5 - model.ny / 2) * model.cs, cells, health, healthTotal: health.reduce((n, x) => n + x, 0) });
      }
      model.escalationMounts[key] = out;
      return out;
    }
    function initEscalation(s) {
      if (blasterFighter(s)) {
        s.extraArsenal = null;
        return;
      }
      s.extraArsenal = null;
      const plan = buildEscalationMounts(s);
      if (!plan.length) return;
      s.extraArsenal = { scan: 0, nearby: [], mounts: plan.map((p) => ({ ...p, angle: s.angle, state: "ready", cooldown: terranHash(s.id, p.index + 101) * 3.5, timer: 0, scan: 0, target: null, targetType: "ship", left: 0, serial: 0, healthNow: 1, disabled: false, recoil: 0, heat: 0, beamEnergy: 0, beamVisual: null, focus: 0, lastFired: -1e3 })) };
    }
    function escalationRange(s, m) {
      const g = ESC_GUNS[m.weapon];
      return g.range * (s.type === "flagship" ? 1.16 : s.type === "bastion" ? 1.1 : s.type === "frigate" ? 0.65 : s.type === "destroyer" ? 0.82 : 1);
    }
    function escalationValid(s, m, t = m.target) {
      if (!t) return false;
      const range = escalationRange(s, m);
      if (m.targetType === "round") return m.targetGen === (t._gen || 0) && !t._gone && !t._intercepted && t.team !== s.team && Math.hypot(t.x - s.x, t.y - s.y) < range + s.r + 35;
      return t.alive && !t.transit && t.warp <= 0 && t.team !== s.team && Math.hypot(t.x - s.x, t.y - s.y) < range + t.r;
    }
    function chooseEscalationTarget(s, m) {
      const g = ESC_GUNS[m.weapon], range = escalationRange(s, m), distances = escalationDistances(s), coordinates = distances?.coordinates, known = distances?.valid;
      let best = null, score = Infinity, kind = "ship";
      if (g.role === "pd") for (const p of terranIncoming.near(s.x, s.y, range + s.r, escalationPdScratch)) {
        if (p.team === s.team || p._gone || p._intercepted) continue;
        const dx = p.x - s.x, dy = p.y - s.y, vx = p.vx - s.vx, vy = p.vy - s.vy, t = -(dx * vx + dy * vy) / (vx * vx + vy * vy || 1);
        if (t < 0 || t > 4 || Math.hypot(dx + vx * t, dy + vy * t) > s.r + 250) continue;
        const q = Math.hypot(dx, dy) * 0.15 + t * 12 + (escalationClaims.get(p) || 0) * 4;
        if (q < score) {
          score = q;
          best = p;
          kind = "round";
        }
      }
      let candidateIndex = 0;
      for (const t of s.extraArsenal.nearby) {
        const row = candidateIndex++;
        if (!t.alive || t.transit || t.warp > 0 || t.team === s.team) continue;
        if (g.role === "pd" && t.r >= 20) continue;
        if (g.role === "capital" && t.r < 20) continue;
        let d;
        if (distances && row < distances.count) {
          const sx = s.x, sy = s.y, x = t.x, y = t.y, k = row * 5;
          if (known[row] && coordinates[k] === sx && coordinates[k + 1] === sy && coordinates[k + 2] === x && coordinates[k + 3] === y) d = coordinates[k + 4];
          else {
            d = Math.hypot(x - sx, y - sy);
            coordinates[k] = sx;
            coordinates[k + 1] = sy;
            coordinates[k + 2] = x;
            coordinates[k + 3] = y;
            coordinates[k + 4] = d;
            known[row] = 1;
          }
        } else d = Math.hypot(t.x - s.x, t.y - s.y);
        if (d > range + t.r) continue;
        let value = d * (g.role === "screen" ? t.r < 20 ? 0.25 : 1.65 : g.role === "pd" ? 0.38 : t.r < 20 ? 1.3 : 0.7) + (escalationClaims.get(t.id) || 0) / Math.max(100, t.hp) * 160;
        if (t === m.target) value *= 0.8;
        if (s.order?.kind === "attack" && s.order.id === t.id) value *= 0.5;
        if (value < score) {
          score = value;
          best = t;
          kind = "ship";
        }
      }
      m.target = best;
      m.targetType = kind;
      m.targetGen = kind === "round" ? best._gen || 0 : 0;
      if (best) {
        const k = kind === "round" ? best : best.id;
        escalationClaims.set(k, (escalationClaims.get(k) || 0) + g.damage);
      }
    }
    function coolEscalation(m, fraction = 1, s = null) {
      rememberBeam(m, null);
      const g = ESC_GUNS[m.weapon];
      m.state = "cooling";
      m.timer = g.cool * fraction * (s && !g.beam ? pacedCycle(s, g.role) : 1);
      m.cooldown = m.timer;
      m.heat = 1;
      m.left = 0;
      m.focus = 0;
      m.beamEnergy = 0;
      m.beamVisual = null;
    }
    function launchEscalation(s, m) {
      return routedEnabled ? routed.withMount(s, m.componentPart, () => launchEscalationLegacy(s, m), Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind]?.energy || 0) : launchEscalationLegacy(s, m);
    }
    function launchEscalationLegacy(s, m) {
      const g = ESC_GUNS[m.weapon];
      if (!escalationValid(s, m) || mountIntegrity(s, m) < 0.22) return false;
      const pos = terranMountPose(s, m), speed = pacedShotSpeed(g.speed, g.role === "pd" ? "pd" : ESC_AMMO[g.ammo].kind), aim = aimVector(s, m.target, speed, pos.x, pos.y);
      if (Math.abs(angdiff(aim.angle, m.angle)) > (g.role === "pd" ? 0.08 : g.role === "screen" ? 0.13 : 0.06)) return false;
      const nx = Math.cos(m.angle), ny = Math.sin(m.angle), barrel = s.r * (g.shape === "rail" ? 0.13 : 0.065), x = pos.x + nx * barrel, y = pos.y + ny * barrel;
      if (!terranClearLane(s, x, y, m.target.x + m.target.vx * aim.time, m.target.y + m.target.vy * aim.time, 1)) return false;
      let ammoKey = g.ammo, scale = ESC_SIZE[s.type] || 1, damage = g.damage * scale;
      if (g.role === "pd" || g.role === "screen") scale = 1, damage = g.damage;
      const sequence = g.burst - m.left;
      if (m.weapon === "rupture" && sequence === 0) {
        ammoKey = "primer";
        damage *= 0.6;
      }
      const weapon = ESC_AMMO[ammoKey];
      if (catastropheEnabled && !consumePhysicalAmmo(s, weapon.kind, g.pellets)) return false;
      const launch = projectileLaunchFrame(s, x, y);
      for (let k = 0; k < g.pellets; k++) {
        const a = m.angle + ((k + 0.5) / g.pellets - 0.5) * g.spread + (terranHash(s.id + tick, k + m.index + 77) - 0.5) * g.spread * 0.2;
        const vx = Math.cos(a) * speed + (launch ? launch.vx : s.vx), vy = Math.sin(a) * speed + (launch ? launch.vy : s.vy), r = g.role === "pd" ? 0.65 : g.role === "screen" ? 1.1 : g.shape === "sac" ? 3.7 : 2.1;
        const fuse = g.cluster ? Math.max(0.14, aim.time - 0.22) : Infinity;
        const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: s.team, source: s.id, factionKey: s.factionKey, damage, r, kind: weapon.kind, color: weapon.color, weapon, blastRadius: g.splash || 0, age: 0, fuse, maxAge: (escalationRange(s, m) + s.r * 2) / speed * 1.6, pd: g.role === "pd", extraWeapon: m.weapon, hardpoint: m.index, bioPrimer: ammoKey === "primer", bioRupture: m.weapon === "rupture" && ammoKey !== "primer", cluster: g.cluster || null, children: g.children || 0 });
        if (g.shape === "sac" || g.shape === "rack") p._pdHP = clamp(damage * 0.16, 18, 58);
        initRound(p);
        rounds.push(p);
        recordProjectileRecoil(launch, p);
        escalationStats.shots++;
        escalationStats.byWeapon[m.weapon] = (escalationStats.byWeapon[m.weapon] || 0) + 1;
        escalationStats.byFaction[s.factionKey] = (escalationStats.byFaction[s.factionKey] || 0) + 1;
        if (weapon.kind === "rail") escalationStats.railShots++;
        if (s.factionKey === "xenohive") escalationStats.bioShots++;
      }
      Visual.shot(x, y, m.angle, g.role === "pd" ? 3 : s.r * 0.12, weapon.kind, sim);
      m.lastFired = sim;
      m.recoil = 1;
      s.lastShot = sim;
      flash(x, y, g.role === "screen" || g.role === "pd" ? 4 : 12 + s.r * 0.022);
      const reacted = applyProjectileRecoil(s, launch);
      if (g.role !== "pd" && g.role !== "screen") {
        if (!reacted) {
          const J = damage * g.pellets * 0.2;
          impactImpulse(s, pos.x, pos.y, -nx * J, -ny * J);
        }
        audioGun(s);
      }
      return true;
    }
    function releaseSubmunitions(p) {
      if (!p.cluster || p.released) return;
      p.released = true;
      const children = p.children || 0, weapon = ESC_AMMO[p.cluster], axis = Math.atan2(p.vy, p.vx), fan = p.cluster === "seed" ? 1.5 : 1;
      for (let j = 0; j < children; j++) {
        const a = axis + ((j + 0.5) / children - 0.5) * fan, v = pacedShotSpeed(160 + j % 3 * 22, weapon.kind), nx = Math.cos(a), ny = Math.sin(a);
        const vx = p.vx + nx * v, vy = p.vy + ny * v, x = p.x + nx * (p.r + 4), y = p.y + ny * (p.r + 4);
        const q = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: p.team, source: p.source, factionKey: p.factionKey, damage: p.damage * 0.105, r: 1.2, kind: weapon.kind, color: weapon.color, weapon, age: 0, fuse: Infinity, maxAge: 1.75, blastRadius: 0, extraWeapon: p.extraWeapon, bomblet: true });
        initRound(q);
        rounds.push(q);
        escalationStats.children++;
      }
      escalationStats.clusters++;
    }
    function primerInteraction(p, s) {
      if (s.isWreck || !p.bioPrimer && !p.bioRupture) return;
      const ca = Math.cos(s.angle), sa = Math.sin(s.angle), dx = p.x - s.x, dy = p.y - s.y, local = { x: ca * dx + sa * dy, y: -sa * dx + ca * dy };
      s.acidPrimers = (s.acidPrimers || []).filter((q) => q.until > sim);
      if (p.bioPrimer) {
        s.acidPrimers.push({ ...local, team: p.team, until: sim + 6 });
        if (s.acidPrimers.length > 6) s.acidPrimers.shift();
      } else if (!p.ruptureTriggered) {
        const r = Math.max(18, hullData(s).cs * 6), i = s.acidPrimers.findIndex((q) => q.team === p.team && (q.x - local.x) ** 2 + (q.y - local.y) ** 2 < r * r);
        if (i >= 0) {
          p.damage *= 1.3;
          p.penLeft += 1.1;
          p.ruptureTriggered = true;
          s.acidPrimers.splice(i, 1);
          escalationStats.combos++;
          combatEffect("shock", p.x, p.y, 22, "#d8efa0");
        }
      }
    }
    function traceEscalationBeam(s, m, energy) {
      if (fleetWarfareEnabled) energy *= FleetBalance.damageScale("beam", s.type);
      const g = ESC_GUNS[m.weapon], weapon = ESC_AMMO[g.ammo], range = escalationRange(s, m), pos = terranMountPose(s, m), nx = Math.cos(m.angle), ny = Math.sin(m.angle), x = pos.x + nx * s.r * 0.065, y = pos.y + ny * s.r * 0.065, ex = x + nx * range, ey = y + ny * range, p = { x, y, r: 1, team: s.team };
      let residual = energy, end = { x: ex, y: ey }, sameTarget = false;
      for (let pass = 0; pass < 3; pass++) {
        let first = null, best = 1, sh = null, hull = null;
        for (const a of rg.near((x + ex) / 2, (y + ey) / 2, range / 2 + 3, [])) {
          const t = segCircle(x, y, ex, ey, a.x, a.y, a.r + 1);
          if (t < best) {
            best = t;
            first = a;
          }
        }
        for (const t of sg.near((x + ex) / 2, (y + ey) / 2, range / 2 + MAX_R * 1.3 + 8, [])) {
          if (t === s || !t.alive || t.transit || t.warp > 0 || segCircle(x, y, ex, ey, t.x, t.y, t.r * 1.3 + 1) > 1) continue;
          const bank = rayShield(t, p, ex, ey, 1, 1);
          if (bank && bank.t < best) {
            best = bank.t;
            first = t;
            sh = bank;
            hull = null;
          }
          const h = traceHullWide(t, p, ex, ey, 1, 1);
          if (h && h.t < best) {
            best = h.t;
            first = t;
            hull = h;
            sh = null;
          }
        }
        for (const t of debrisGrid.near((x + ex) / 2, (y + ey) / 2, range / 2 + MAX_R + 100, [])) {
          if (!t.alive || t.age < 0.1 || segCircle(x, y, ex, ey, t.x, t.y, t.r + 1) > 1) continue;
          const h = traceHullWide(t, p, ex, ey, 1, 1);
          if (h && h.t < best) {
            best = h.t;
            first = t;
            hull = h;
            sh = null;
          }
        }
        const bite = biterBlockContact(p, ex, ey, 0, 0, true);
        if (bite && bite.t < best) {
          best = bite.t;
          first = bite.biter;
          sh = null;
          hull = null;
        }
        end = { x: x + (ex - x) * best, y: y + (ey - y) * best };
        if (!first) break;
        if (first.biter) {
          damageBiter(first, residual);
          residual = Math.max(0, residual - 1);
          if (residual > 1e-6) continue;
          break;
        }
        if (first === m.target) sameTarget = true;
        if (sh && first.team !== s.team) {
          const before = residual;
          residual = absorbBank(first, sh.index, residual, weapon, end.x, end.y);
          escalationStats.shieldEnergy += before - residual;
          if (residual < 1e-3) break;
          continue;
        }
        if (hull && (first.team !== s.team || first.isWreck)) {
          damageHull(first, end.x, end.y, residual, nx, ny, "beam", s.team, { defer: true, bypassShield: true, sourceId: s.id });
          escalationStats.beamEnergy += residual;
          combatEffect("spark", end.x, end.y, 10, weapon.color, m.angle);
        }
        break;
      }
      if (!sameTarget) m.focus = 0;
      m.beamVisual = { x, y, ex: end.x, ey: end.y, at: sim };
      rememberBeam(m, m.beamVisual);
      escalationStats.beamTicks++;
      if (typeof gpuBeamEnabled !== "undefined" && gpuBeamEnabled && typeof gpuBeamLastShots !== "undefined" && gpuBeamLastShots.length < 512) gpuBeamLastShots.push({ x, y, ex, ey, r: 1, selfId: s.id | 0 });
    }
    function updateEscalationArsenals() {
      escalationClaims.clear();
      if (!escalationOptions.enabled || fleetWarfareEnabled) return;
      for (const s of ships) {
        const a = s.extraArsenal;
        if (blasterFighter(s) || !a || !s.alive || s.transit || s.warp > 0 || labMode && !humanTrial && !arsenalTrial) continue;
        const integrityVersion = s.vox?.version ?? -1;
        if (a.integrityRef !== s.vox || a.integrityVersion !== integrityVersion) {
          for (const m of a.mounts) m.healthNow = mountIntegrity(s, m);
          a.integrityRef = s.vox;
          a.integrityVersion = integrityVersion;
        }
        a.scan -= DT;
        if (a.scan <= 0) {
          let range = -Infinity;
          for (const m of a.mounts) range = Math.max(range, escalationRange(s, m));
          a.nearby = tactical.near(s.x, s.y, range + MAX_R, a.nearby);
          let n = 0;
          for (const t of a.nearby) if (t.team !== s.team && t.alive && !t.transit && t.warp <= 0) a.nearby[n++] = t;
          a.nearby.length = n;
          a.scan = 0.42 + s.id % 5 * 0.035;
        }
        const power = sim < (s.godJammedUntil || 0) ? 0 : clamp(s.systems.core, 0, 1);
        for (const m of a.mounts) {
          const g = ESC_GUNS[m.weapon];
          m.disabled = m.healthNow < 0.22 || power < 0.12;
          m.recoil = Math.max(0, m.recoil - DT * 3);
          m.scan -= DT;
          if (m.disabled || s.retreating) {
            if (m.state === "charging" || m.state === "burst" || m.state === "firing") {
              coolEscalation(m, 1, s);
              escalationStats.cancelled++;
            }
            continue;
          }
          if (m.state === "cooling") {
            m.timer = Math.max(0, m.timer - DT);
            m.heat = m.timer / (g.cool * (!g.beam ? pacedCycle(s, g.role) : 1));
            if (m.timer === 0) {
              m.state = "ready";
              m.cooldown = 0;
              m.target = null;
              m.scan = 0;
            }
            continue;
          }
          m.cooldown = Math.max(0, m.cooldown - DT);
          if (m.state === "ready" && m.cooldown > 0) continue;
          let targetValid = null;
          if (m.state === "ready" && (m.scan <= 0 || !(targetValid = escalationValid(s, m)))) {
            chooseEscalationTarget(s, m);
            m.scan = g.role === "pd" ? 0.18 : 0.5 + m.index % 3 * 0.04;
            targetValid = null;
          }
          if (!(targetValid === null ? escalationValid(s, m) : targetValid)) {
            if (m.state !== "ready") {
              coolEscalation(m, 0.55, s);
              escalationStats.cancelled++;
            }
            continue;
          }
          const pos = terranMountPose(s, m), aim = g.beam ? Math.atan2(m.target.y - pos.y, m.target.x - pos.x) : aimVector(s, m.target, pacedShotSpeed(g.speed, g.role === "pd" ? "pd" : ESC_AMMO[g.ammo].kind), pos.x, pos.y).angle;
          m.angle += clamp(angdiff(aim, m.angle), -g.tracking * DT, g.tracking * DT);
          if (m.state === "ready") {
            if (Math.abs(angdiff(aim, m.angle)) > 0.055 || !terranClearLane(s, pos.x, pos.y, m.target.x, m.target.y, 1)) continue;
            m.state = "charging";
            m.timer = g.charge;
            m.heat = 0;
            m.focus = 0;
            m.left = g.burst;
            m.serial++;
          } else if (m.state === "charging") {
            m.timer = Math.max(0, m.timer - DT * Math.max(0.2, power));
            m.heat = g.charge > 0 ? 1 - m.timer / g.charge : 1;
            if (m.timer <= 0) {
              m.state = g.beam ? "firing" : "burst";
              m.timer = g.beam ? g.on : 0;
              m.cooldown = 0;
              m.beamEnergy = 0;
              if (g.beam) escalationStats.beamBursts++;
            }
          } else if (m.state === "burst") {
            if (m.cooldown > 0) continue;
            if (launchEscalation(s, m)) {
              m.left--;
              m.cooldown = g.gap;
              m.blockedAt = 0;
              if (m.left <= 0) coolEscalation(m, 1, s);
            } else {
              m.cooldown = 0.1;
              if (!m.blockedAt) m.blockedAt = sim;
              if (sim - m.blockedAt > 1.25) {
                coolEscalation(m, 0.65, s);
                m.blockedAt = 0;
              }
            }
          } else if (m.state === "firing") {
            const dt = Math.min(DT, m.timer), before = 1 + g.ramp * clamp(m.focus / g.on, 0, 1);
            m.focus += dt;
            const after = 1 + g.ramp * clamp(m.focus / g.on, 0, 1);
            m.timer = Math.max(0, m.timer - dt);
            m.beamEnergy += g.damage * (ESC_SIZE[s.type] || 1) * power * dt * (before + after) / 2;
            if (!m.beamVisual || sim - m.beamVisual.at >= 0.1 - 1e-6 || m.timer < 1e-7) {
              if (m.beamEnergy > 0) traceEscalationBeam(s, m, m.beamEnergy);
              m.beamEnergy = 0;
            }
            if (m.timer < 1e-7) coolEscalation(m, 1, s);
          }
        }
      }
    }
    function loadArsenalTrial() {
      const routedCommand = routeSimulationAction("loadArsenalTrial", arguments);
      if (routedCommand) return routedCommand;
      if (isAncientSide(1)) return loadAncientEncounter();
      if (shouldDeferGameAction()) {
        deferGameAction(loadArsenalTrial);
        return;
      }
      const saved = { ...options };
      fractureLab();
      labOptions = saved;
      ships = [];
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      groups = [];
      rounds = [];
      wrecks = [];
      chips = [];
      pending = [];
      particles = [];
      selected.clear();
      shipsById.clear();
      sg.build([]);
      tactical.build([]);
      debrisGrid.build([]);
      damageBatch.clear();
      resetTerranCombat();
      resetEscalation();
      arsenalTrial = true;
      humanTrial = true;
      combatRange = true;
      rangeShooter = rangeTarget = null;
      rangeTimer = 1e3;
      const h = spawn(0, isMilitiaSide(0) ? "cruiser" : "battleship", CX - 890, CY - 180, false), escort = spawn(0, trialHull(0, "destroyer"), CX - 760, CY + 290, false), e = spawn(1, trialHull(1, "battleship"), CX + 840, CY - 120, false), c = spawn(1, "cruiser", CX + 950, CY + 350, false);
      for (const s of [h, escort, e, c]) if (s) {
        s.order = { kind: "hold", x: s.x, y: s.y };
        s.angle = s.team ? Math.PI : 0;
        s.turret = s.angle;
        s.scan = 999;
        s.target = s.team ? h : e;
        for (const m of s.extraArsenal?.mounts || []) {
          m.angle = s.angle;
          m.cooldown = 0.3 + m.index * 0.16;
        }
        for (const m of s.arsenal?.mounts || []) {
          m.angle = s.angle;
          m.cooldown = 0.25 + m.index * 0.12;
        }
      }
      for (const team of [0, 1]) {
        const gr = squad(team, "fighter", CX + (team ? 510 : -490), CY + 550, 6, false);
        for (const f of gr.members) {
          f.target = team ? h : e;
          f.scan = 999;
          f.aiNext = 999;
        }
      }
      sg.build(ships);
      tactical.build(ships);
      selected.add(e.id);
      followId = null;
      camera = { x: CX - 60, y: CY, z: 20, tx: CX - 60, ty: CY, tz: 20 };
      syncZoom();
      mode = "observe";
      $("cut").setAttribute("aria-pressed", "false");
      paused = false;
      setSimulationSpeed(0.75);
      $("pause").textContent = "Pause";
      log("ARSENAL DUEL \xB7 " + FACTIONS[0] + " versus " + FACTIONS[1], -1);
      notice("Live arsenal duel replaces the sector. Select either capital to inspect its weapons. Reset sector restores the campaign.");
      updateHUD();
    }
    const FLIGHT_KIT = Object.freeze({ range: 410, dps: 115, on: 0.42, cool: 0.88, lock: 0.48, seekerRange: 1200, missileDamage: 112, missileCooldown: 6.5, missileLife: 6.8, missileSpeed: 475, missileTurn: 2.45 });
    const FLIGHT_BEAM = Object.freeze({ kind: "beam", shield: 1, penetration: 0, ricochet: false, shards: 0 });
    const SEEKER_AMMO = Object.freeze({ label: "Kestrel guided missile", kind: "seeker", shield: 1, penetration: 0.15, ricochet: false, shards: 3 });
    let interceptorEnabled = true;
    let flightTrial = false;
    let openingAssembly = false;
    let homeAssembly = [null, null];
    const flightStats = { bursts: 0, beamTicks: 0, beamHullEnergy: 0, beamShieldEnergy: 0, beamBlocks: 0, missiles: 0, guidanceTurns: 0, disabled: 0 };
    const godStats = { strikes: 0, affected: 0, cuts: 0 };
    let godFields = [];
    let godSerial = 0;
    let godGesture = null;
    const GOD_KIT = {
      lance: { name: "SOLAR JUDGMENT", color: "#ffd599", charge: 1.2, duration: 3.2, description: "Click: charge a solar lance over the area. Shields absorb its heat before repeated hull strikes." },
      gravity: { name: "SINGULARITY WELL", color: "#b79aff", charge: 0.8, duration: 8, description: "Click: create a temporary gravity well. Pulls the chosen fleet inward; crushes hulls in its core." },
      emp: { name: "NULL STORM", color: "#84e6ff", charge: 0.5, duration: 2.3, description: "Click: expanding EMP collapses shield banks and suppresses weapons for 8 seconds. No direct hull damage." },
      scythe: { name: "RIFT SCYTHE", color: "#ff9bb7", charge: 0.7, duration: 1.4, description: "Drag a line through hulls. A supernatural structural cut severs material along that line, bypassing shields." }
    };
    function isHumanInterceptor(s) {
      return interceptorEnabled && humanFaction(s.factionKey) && s.factionKey !== "militia" && s.type === "fighter";
    }
    function initInterceptor(s) {
      if (blasterFighter(s)) {
        s.interceptor = null;
        return;
      }
      s.interceptor = humanFaction(s.factionKey) && !isMilitiaSide(s.team) && s.type === "fighter" ? { state: "ready", timer: 0, energy: 0, pulseUntil: 0, visual: null, lockedId: 0, lock: 0, missileTimer: 1 + s.id % 7 * 0.17, salvo: 0, salvoTimer: 0, disabled: false } : null;
    }
    function resetOriginRules() {
      resetWingUpgrade();
      flightTrial = false;
      godFields.length = 0;
      godSerial = 0;
      godGesture = null;
      for (const k in flightStats) flightStats[k] = 0;
      for (const k in godStats) godStats[k] = 0;
      if ($("godArm")) $("godArm").setAttribute("aria-pressed", "false");
    }
    function beginHomeAssembly() {
      openingAssembly = true;
      homeAssembly = [0, 1].map((team) => ({ home: sites[team ? 16 : 0], big: 0, groups: 0, solo: 0, count: 0, maxDistance: 0 }));
    }
    function homeSpawnPosition(team, type, gr) {
      const a = homeAssembly[team], home = a.home, sign = team ? -1 : 1, r = isAncientSide(team) ? ANCIENT_HULLS[type].r : DEF[type].r;
      let x, y;
      if (r >= 20) {
        const k = a.big++, row = k % 5, col = Math.floor(k / 5);
        x = home.x + sign * (600 + col * 595);
        y = home.y + (row - 2) * 565;
      } else {
        if (gr && !gr.homeSlot) {
          const k2 = a.groups++;
          gr.homeSlot = { x: home.x + sign * (2280 + Math.floor(k2 / 9) * 360), y: home.y + (k2 % 9 - 4) * 230, index: 0 };
        }
        const h = gr?.homeSlot || { x: home.x + sign * 2520, y: home.y, index: a.solo++ }, k = h.index++;
        x = h.x - sign * Math.floor(k / 6) * 25;
        y = h.y + (k % 6 - 2.5) * 25;
      }
      let p = null;
      for (let i = 0; i < 220; i++) {
        const rr = i ? 16 * Math.sqrt(i) : 0, theta = i * 2.3999632297, px = x + Math.cos(theta) * rr, py = y + Math.sin(theta) * rr;
        if (Math.hypot(px - home.x, py - home.y) > 3900) continue;
        if (clearAt(px, py, r)) {
          p = { x: px, y: py };
          break;
        }
      }
      if (!p) {
        for (let i = 0; i < 700; i++) {
          const rr = 500 + 110 * Math.sqrt(i), theta = i * 2.3999632297, px = home.x + sign * (700 + Math.abs(Math.cos(theta)) * rr), py = home.y + Math.sin(theta) * rr * 0.65;
          if (Math.hypot(px - home.x, py - home.y) < 3900 && clearAt(px, py, r)) {
            p = { x: px, y: py };
            break;
          }
        }
      }
      if (p) {
        a.count++;
        a.maxDistance = Math.max(a.maxDistance, Math.hypot(p.x - home.x, p.y - home.y));
      }
      return p;
    }
    function completeHomeAssembly() {
      openingAssembly = false;
      pending = pending.map((p) => ({ ...p, x: sites[p.team ? 16 : 0].x + (p.team ? -1 : 1) * 2450, y: sites[p.team ? 16 : 0].y }));
      for (const s of ships) {
        const home = sites[s.team ? 16 : 0];
        s.systemId = s.team ? 2 : 0;
        s.homeStart = { x: s.x, y: s.y, site: home.id };
        s.departAt = 18 + (s.group ? s.group.id % 6 : s.id % 6) * 0.8;
        s.jumpCooldown = s.departAt;
        s.aiNext = 0.15 + s.id % 9 * 0.17;
        s.target = null;
        s.vx = s.vy = s.pvx = s.pvy = 0;
        s.aiVel = null;
        s.scan = 0.5;
      }
      updateGroups();
      for (const team of [0, 1]) log(FACTIONS[team] + " \xB7 " + homeAssembly[team].count + " craft assembled at " + homeAssembly[team].home.name, team);
    }
    function fighterPower(s) {
      return sim < (s.godJammedUntil || 0) ? 0 : clamp(s.systems.core, 0, 1);
    }
    function fighterMuzzle(s) {
      const m = s.model.guns[0], x = m?.x || s.r * 0.4, y = m?.y || 0, co = Math.cos(s.angle), si = Math.sin(s.angle);
      return { x: s.x + co * (x + s.r * 0.15) - si * y, y: s.y + si * (x + s.r * 0.15) + co * y };
    }
    function refitInterceptorEnergy(s, energy) {
      const primary = Components.primaryWeapon(s.model?.blueprint), kit = primary?.kit, a = s.interceptor;
      if (!a || !kit?.refit || kit.beam || !s.componentState) return energy;
      const out = s.componentState.output, cap = out.battery + 40, share = energy * 0.2;
      a.refitBudget = Math.min(cap, (a.refitBudget || 0) + share);
      energy -= share;
      const cost = Math.min(kit.damage, cap), target = s.target;
      if (a.refitBudget < cost || sim < (a.refitAt || 0) || !target?.alive || target.transit || target.warp > 0 || target.team === s.team || out.bridge <= 0 || out.power <= 0 || !kit.energyOnly && out.ammo <= 0) return energy;
      const pose = fighterMuzzle(s), speed = pacedShotSpeed(kit.speed, kit.kind), range = Math.min(kit.range, fighterBalance.enabled ? AERO_KIT.range : FLIGHT_KIT.range), aim = aimVector(s, target, speed, pose.x, pose.y);
      if (dist(pose, target) > range + target.r || Math.abs(angdiff(aim.angle, s.angle)) > 0.3 || !terranClearLane(s, pose.x, pose.y, target.x + target.vx * aim.time, target.y + target.vy * aim.time, 1)) return energy;
      const weapon = armamentFor(s), count = kit.pellets || 1, launch = projectileLaunchFrame(s, pose.x, pose.y);
      for (let i = 0; i < count; i++) {
        const angle = aim.angle + (i - (count - 1) / 2) * (kit.spread || 0), vx = Math.cos(angle) * speed + (launch ? launch.vx : s.vx), vy = Math.sin(angle) * speed + (launch ? launch.vy : s.vy);
        const p = pooledRound({ x: pose.x, y: pose.y, px: pose.x, py: pose.y, vx, vy, ivx: vx, ivy: vy, team: s.team, source: s.id, factionKey: s.factionKey, damage: cost / count, r: 0.65, kind: kit.kind, color: weapon.color, weapon, blastRadius: 0, age: 0, fuse: Infinity, maxAge: Math.max(0.5, range / speed * 1.7), extraWeapon: "component-refit", ...s.type === "fighter" ? { fighterRound: true } : {} });
        initRound(p);
        rounds.push(p);
        recordProjectileRecoil(launch, p);
      }
      a.refitBudget -= cost;
      a.refitAt = sim + kit.cd * pacedCycle(s, kit.kind);
      if (!applyProjectileRecoil(s, launch)) impactImpulse(s, pose.x, pose.y, -Math.cos(aim.angle) * cost * 0.12, -Math.sin(aim.angle) * cost * 0.12);
      s.componentState.shots += count;
      return energy;
    }
    function traceInterceptorBeam(s, angle, energy) {
      if (fleetWarfareEnabled) energy *= FleetBalance.damageScale("beam", s.type);
      if (blasterFighter(s)) return 0;
      energy = refitInterceptorEnergy(s, energy);
      const range = fighterBalance.enabled ? AERO_KIT.range : FLIGHT_KIT.range, pose = fighterMuzzle(s), nx = Math.cos(angle), ny = Math.sin(angle), x = pose.x, y = pose.y, ex = x + nx * range, ey = y + ny * range, p = { x, y, r: 0.42, team: s.team };
      let residual = energy, end = { x: ex, y: ey }, absorbed = 0;
      for (let pass = 0; pass < 4 && residual > 1e-4; pass++) {
        let first = null, best = 1, sh = null, hu = null;
        for (const o of rg.near((x + ex) / 2, (y + ey) / 2, range / 2 + 2, [])) {
          const t = segCircle(x, y, ex, ey, o.x, o.y, o.r + p.r);
          if (t < best) {
            best = t;
            first = o;
          }
        }
        for (const o of sg.near((x + ex) / 2, (y + ey) / 2, range / 2 + MAX_R * 1.3 + 8, [])) {
          if (o === s || !o.alive || o.transit || o.warp > 0 || segCircle(x, y, ex, ey, o.x, o.y, o.r * 1.3 + p.r) > 1) continue;
          const shield = rayShield(o, p, ex, ey, 1, 1);
          if (shield && shield.t < best) {
            best = shield.t;
            first = o;
            sh = shield;
            hu = null;
          }
          const hull = traceHullWide(o, p, ex, ey, 1, 1);
          if (hull && hull.t < best) {
            best = hull.t;
            first = o;
            hu = hull;
            sh = null;
          }
        }
        for (const o of debrisGrid.near((x + ex) / 2, (y + ey) / 2, range / 2 + MAX_R + 100, [])) {
          if (!o.alive || o.age < 0.1 || segCircle(x, y, ex, ey, o.x, o.y, o.r + p.r) > 1) continue;
          const h = traceHullWide(o, p, ex, ey, 1, 1);
          if (h && h.t < best) {
            best = h.t;
            first = o;
            hu = h;
            sh = null;
          }
        }
        const bite = biterBlockContact(p, ex, ey, 0, 0, true);
        if (bite && bite.t < best) {
          best = bite.t;
          first = bite.biter;
          sh = null;
          hu = null;
        }
        end = { x: x + (ex - x) * best, y: y + (ey - y) * best };
        if (!first) break;
        if (first.biter) {
          damageBiter(first, residual);
          residual = Math.max(0, residual - 1);
          if (residual > 1e-6) continue;
          break;
        }
        if (sh && first.team !== s.team) {
          const before = residual;
          residual = absorbBank(first, sh.index, residual, FLIGHT_BEAM, end.x, end.y);
          absorbed += before - residual;
          flightStats.beamShieldEnergy += before - residual;
          if (residual <= 1e-3) break;
          continue;
        }
        if (hu && (first.team !== s.team || first.isWreck)) {
          damageHull(first, end.x, end.y, residual, nx, ny, "beam", s.team, { defer: true, bypassShield: true, sourceId: s.id });
          flightStats.beamHullEnergy += residual;
          combatEffect("spark", end.x, end.y, 3.5, "#a9edff", angle);
          break;
        }
        flightStats.beamBlocks++;
        break;
      }
      const a = s.interceptor;
      a.visual = { x, y, ex: end.x, ey: end.y, at: sim, angle, absorbed };
      flightStats.beamTicks++;
    }
    function priorLaunchSeeker(s, t) {
      if (blasterFighter(s)) return false;
      if (!t || !t.alive || t.transit || t.warp > 0 || !s.alive) return false;
      const a = s.interceptor, side = a.salvo % 2 ? 1 : -1, angle = s.angle + side * 0.13, co = Math.cos(s.angle), si = Math.sin(s.angle);
      const x = s.x + co * s.r * 0.68 - si * side * s.r * 0.37, y = s.y + si * s.r * 0.68 + co * side * s.r * 0.37, launch = projectileLaunchFrame(s, x, y), vx = Math.cos(angle) * pacedShotSpeed(195, "seeker") + (launch ? launch.vx : s.vx), vy = Math.sin(angle) * pacedShotSpeed(195, "seeker") + (launch ? launch.vy : s.vy);
      const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: s.team, factionKey: s.factionKey, source: s.id, damage: FLIGHT_KIT.missileDamage, r: 1.45, kind: "seeker", color: "#ffd3a6", weapon: SEEKER_AMMO, blastRadius: 24, fuse: Infinity, age: 0, maxAge: FLIGHT_KIT.missileLife / (battlePacing ? Pacing.shotFactor("seeker") : 1), guided: true, seekerTarget: t, targetId: t.id, seekerAngle: Math.atan2(vy, vx), path: [], pathTick: 0, thrustSpeed: Math.hypot(vx, vy) });
      initRound(p);
      rounds.push(p);
      recordProjectileRecoil(launch, p);
      applyProjectileRecoil(s, launch);
      flightStats.missiles++;
      s.lastShot = sim;
      flash(x, y, 4);
      return true;
    }
    function priorInterceptorArsenals() {
      for (const s of ships) {
        const a = s.interceptor;
        if (blasterFighter(s) || !a || !s.alive) continue;
        a.missileTimer = Math.max(0, a.missileTimer - DT);
        a.salvoTimer = Math.max(0, a.salvoTimer - DT);
        const power = fighterPower(s), mount = s.model.guns[0], functional = mount && mount.n && s.systems.turrets[0] >= 0.18 && s.systems.weapons > 0.12 && power > 0.12;
        if (!functional && !a.disabled) flightStats.disabled++;
        a.disabled = !functional;
        if (!functional && a.refitBudget !== void 0) a.refitBudget = 0;
        if (!interceptorEnabled || !functional || s.transit || s.warp > 0 || s.retreating || labMode && !humanTrial && !combatRange) {
          if (a.state === "firing") {
            a.state = "cooling";
            a.timer = FLIGHT_KIT.cool;
          }
          a.visual = null;
          a.lock = 0;
          a.salvo = 0;
          if (a.state === "cooling") {
            a.timer = Math.max(0, a.timer - DT);
            if (!a.timer) a.state = "ready";
          }
          continue;
        }
        const t = s.target, valid = t && t.alive && !t.transit && t.warp <= 0 && t.team !== s.team;
        const dd = valid ? Math.hypot(t.x - s.x, t.y - s.y) : Infinity;
        const aim = valid ? Math.atan2(t.y - s.y, t.x - s.x) : s.angle, cone = Math.abs(angdiff(aim, s.angle));
        if (a.state === "cooling") {
          a.timer = Math.max(0, a.timer - DT);
          if (a.timer <= 0) a.state = "ready";
        }
        if (a.state === "ready" && valid && dd < FLIGHT_KIT.range + Math.min(t.r * 0.65, 90) && dd > t.r + s.r + 8 && cone < 0.18) {
          a.state = "firing";
          a.timer = FLIGHT_KIT.on;
          a.energy = 0;
          a.pulseUntil = sim;
          a.visual = null;
          flightStats.bursts++;
        }
        if (a.state === "firing") {
          const duration = Math.min(DT, a.timer);
          a.timer = Math.max(0, a.timer - duration);
          a.energy += FLIGHT_KIT.dps * power * duration;
          if (sim >= a.pulseUntil || a.timer <= 1e-8) {
            const angle = s.angle + (valid ? clamp(angdiff(aim, s.angle), -0.15, 0.15) : 0);
            traceInterceptorBeam(s, angle, a.energy);
            a.energy = 0;
            a.pulseUntil = sim + 0.1;
            s.lastShot = sim;
          }
          if (a.timer <= 1e-8) {
            a.state = "cooling";
            a.timer = FLIGHT_KIT.cool;
          }
        }
        if (a.salvo > 0 && a.salvoTimer <= 0) {
          const target = shipsById.get(a.lockedId);
          if (launchSeeker(s, target)) {
            a.salvo--;
            a.salvoTimer = 0.24;
          } else a.salvo = 0;
        }
        if (!a.salvo && a.missileTimer <= 0) {
          if (valid && dd < FLIGHT_KIT.seekerRange && dd > 65 && cone < 0.85 && !lineBlocked(s.x, s.y, t.x, t.y, 1)) {
            if (a.lockedId !== t.id) {
              a.lockedId = t.id;
              a.lock = 0;
            }
            a.lock += DT;
            if (a.lock >= FLIGHT_KIT.lock) {
              a.salvo = 2;
              a.salvoTimer = 0;
              a.missileTimer = FLIGHT_KIT.missileCooldown;
              a.lock = 0;
            }
          } else {
            a.lock = Math.max(0, a.lock - DT * 2);
            if (!valid) a.lockedId = 0;
          }
        }
      }
    }
    function godTarget(s, target) {
      return s.alive && !s.transit && s.warp <= 0 && (target === "all" || s.team === (target === "human" ? 0 : 1));
    }
    function godCenter(s, e) {
      const dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy) || 1, ca = Math.cos(s.angle), sa = Math.sin(s.angle);
      const lx = (dx * ca + dy * sa) / d * s.r * 0.6, ly = (-dx * sa + dy * ca) / d * s.r * 0.6, patch = nearestSolidPatch(s, lx, ly, s.r * 1.5);
      return patch ? { x: s.x + ca * patch.x - sa * patch.y, y: s.y + sa * patch.x + ca * patch.y } : null;
    }
    function godDamage(s, e, amount) {
      const patch = godCenter(s, e);
      if (!patch) return;
      damageHull(s, patch.x, patch.y, amount, patch.x - e.x, patch.y - e.y, "beam", s.team === 0 ? 1 : 0, { defer: true });
      godStats.affected++;
    }
    function godCast(kind, x, y, ex = x, ey = y, settings = null) {
      const routedCommand = routeSimulationAction("godCast", arguments);
      if (routedCommand) return routedCommand;
      if (arenaCompleted()) return null;
      if (shouldDeferGameAction()) {
        const a = [...arguments];
        deferGameAction(() => godCast(...a));
        return null;
      }
      if (!GOD_KIT[kind] || ![x, y, ex, ey].every(Number.isFinite)) return null;
      const opt = settings || { target: $("godTargets").value, radius: Number($("godRadius").value) }, radius = clamp(Number(opt.radius) || 650, 150, 1800);
      const e = { id: ++godSerial, kind, x: clamp(x, 0, W), y: clamp(y, 0, H), ex: clamp(ex, 0, W), ey: clamp(ey, 0, H), target: ["human", "alien", "all"].includes(opt.target) ? opt.target : "alien", radius, age: 0, acc: 0, hits: /* @__PURE__ */ new Set(), started: false, charge: GOD_KIT[kind].charge, duration: GOD_KIT[kind].duration };
      if (godFields.length >= 16) {
        notice("16 strikes are active. Let them finish, or clear god effects.");
        return null;
      }
      godFields.push(e);
      godStats.strikes++;
      log(GOD_KIT[kind].name + " \xB7 " + (e.target === "all" ? "both fleets" : e.target === "human" ? "human fleet" : "attacking fleet"), -1);
      return e;
    }
    function scytheCut(e) {
      const dx = e.ex - e.x, dy = e.ey - e.y, ll = dx * dx + dy * dy, halfWidth = clamp(e.radius * 0.035, 5, 45);
      for (const s of ships) {
        if (!godTarget(s, e.target)) continue;
        const u = ll ? clamp(((s.x - e.x) * dx + (s.y - e.y) * dy) / ll, 0, 1) : 0, dist2 = Math.hypot(s.x - e.x - u * dx, s.y - e.y - u * dy);
        if (dist2 > s.r + halfWidth) continue;
        const length = Math.sqrt(ll) || 1, range = (s.r + halfWidth) / length, lo = clamp(u - range, 0, 1), hi = clamp(u + range, 0, 1), steps = Math.max(1, Math.ceil((hi - lo) * length / Math.max(4, halfWidth * 0.7)));
        for (let i = 0; i <= Math.min(150, steps) && s.alive; i++) {
          const t = lo + (hi - lo) * i / steps;
          damageHull(s, e.x + dx * t, e.y + dy * t, halfWidth, 0, 0, "cut", -1, { defer: true, bypassShield: true });
        }
        godStats.cuts++;
        godStats.affected++;
      }
    }
    function updateGodArsenal() {
      for (let i = godFields.length - 1; i >= 0; i--) {
        const e = godFields[i];
        e.age += DT;
        if (e.age >= e.charge + e.duration) {
          godFields.splice(i, 1);
          continue;
        }
        if (e.age < e.charge) continue;
        const active = e.age - e.charge, first = !e.started;
        e.started = true;
        e.acc += DT;
        if (e.kind === "scythe") {
          if (first) scytheCut(e);
          continue;
        }
        if (e.kind === "emp") {
          const wave = e.radius * Math.min(1, active / 1.2);
          for (const s of ships) {
            if (e.hits.has(s.id) || !godTarget(s, e.target) || Math.hypot(s.x - e.x, s.y - e.y) > wave + s.r) continue;
            e.hits.add(s.id);
            if (s.shieldBanks) for (const b of s.shieldBanks) {
              b.energy = 0;
              b.lastHit = sim;
              b.rebootUntil = Math.max(b.rebootUntil, sim + 8);
              b.online = false;
              b.pulse = sim;
            }
            syncShieldTotal(s);
            s.godJammedUntil = Math.max(s.godJammedUntil || 0, sim + 8);
            s.lastDanger = sim;
            combatEffect("shield", s.x, s.y, s.r + 18, "#7ee8ff");
            godStats.affected++;
          }
          continue;
        }
        if (e.kind === "gravity") {
          for (const s of ships) {
            if (!godTarget(s, e.target)) continue;
            const dx = e.x - s.x, dy = e.y - s.y, dd = Math.hypot(dx, dy);
            if (dd > e.radius || dd < 0.01) continue;
            const force = clamp(130 * (1 - dd / e.radius), 0, 120), strength = force * DT;
            s.vx += dx / dd * strength;
            s.vy += dy / dd * strength;
            s.impactSpin = (s.impactSpin || 0) + 0.045 * DT;
            s.lastDanger = sim;
            if (e.acc >= 0.2 && dd < e.radius * 0.16 + s.r * 0.3) godDamage(s, e, (s.d.combatHP ?? s.d.hp) * 0.08 + 22);
          }
          for (const f of wrecks) {
            if (!f.alive || e.target !== "all" && f.team !== (e.target === "human" ? 0 : 1)) continue;
            const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy);
            if (d > 0.01 && d < e.radius) {
              f.vx += dx / d * 80 * (1 - d / e.radius) * DT;
              f.vy += dy / d * 80 * (1 - d / e.radius) * DT;
            }
          }
          if (e.acc >= 0.2) e.acc -= 0.2;
          continue;
        }
        if (e.kind === "lance" && e.acc >= 0.16) {
          e.acc -= 0.16;
          for (const s of ships) {
            if (!godTarget(s, e.target)) continue;
            const dd = Math.hypot(s.x - e.x, s.y - e.y);
            if (dd > e.radius + s.r) continue;
            const strength = 0.3 + 0.7 * clamp(1 - dd / (e.radius + s.r), 0, 1);
            godDamage(s, e, ((s.d.combatHP ?? s.d.hp) * 0.13 + 80) * strength);
          }
          if (visible(e.x, e.y, e.radius)) shake = Math.max(shake, 1.3);
        }
      }
    }
    function loadInterceptorTrial() {
      const routedCommand = routeSimulationAction("loadInterceptorTrial", arguments);
      if (routedCommand) return routedCommand;
      if (faction(0).noFighters) {
        notice("The Concord fields capital hulls. Use the capital defense trial to test its shield line.");
        return;
      }
      if (isAncientSide(1)) return loadAncientEncounter();
      if (shouldDeferGameAction()) {
        deferGameAction(loadInterceptorTrial);
        return;
      }
      const save = { ...options };
      fractureLab();
      labOptions = save;
      ships = [];
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      groups = [];
      rounds = [];
      wrecks = [];
      chips = [];
      particles = [];
      pending = [];
      selected.clear();
      shipsById.clear();
      sg.build([]);
      tactical.build([]);
      debrisGrid.build([]);
      damageBatch.clear();
      resetOriginRules();
      flightTrial = true;
      humanTrial = true;
      combatRange = true;
      rangeShooter = rangeTarget = null;
      rangeTimer = 1e3;
      const h = squad(0, "fighter", CX - 260, CY - 50, 8, false), e = squad(1, "fighter", CX + 240, CY + 20, 12, false), b = squad(1, "bomber", CX + 470, CY + 70, 3, false);
      for (const s of h.members) {
        s.angle = 0;
        s.vx = 80;
        s.target = e.members[s.id % e.members.length];
        s.order = { kind: "attack", id: s.target.id };
        s.aiNext = 999;
      }
      for (const s of [...e.members, ...b.members]) {
        s.angle = Math.PI;
        s.vx = -45;
        s.target = h.members[s.id % h.members.length];
        s.aiNext = 999;
      }
      sg.build(ships);
      tactical.build(ships);
      followId = null;
      selected.add(h.members[0].id);
      camera = { x: CX + 40, y: CY, z: 65, tx: CX + 40, ty: CY, tz: 65 };
      syncZoom();
      paused = false;
      setSimulationSpeed(0.75);
      mode = "observe";
      $("cut").setAttribute("aria-pressed", "false");
      $("pause").textContent = "Pause";
      notice("Live interceptor trial. Guided missiles can be dodged or intercepted. Reset sector returns both fleets home.");
      updateHUD();
    }
    const ART_PALETTES = {
      veyra: Veyra.art,
      militia: { hull: "#b2a48a", shadow: "#493f35", trim: "#cf8b55", dark: "#232d29", bright: "#fff0cc", accent: "#94d4b8" },
      aurora: { hull: "#e1dce8", shadow: "#514363", trim: "#baa0ef", dark: "#261d38", bright: "#fff6e4", accent: "#d4b87b" },
      aegis: { hull: "#aab8c1", shadow: "#344853", trim: "#5ccde7", dark: "#172834", bright: "#ecf5f7", accent: "#d29b57" },
      martian: { hull: "#b0a69b", shadow: "#50413d", trim: "#d87556", dark: "#251d1d", bright: "#f1d9ba", accent: "#ffe0a5" },
      helios: { hull: "#c4b78e", shadow: "#514934", trim: "#e7b64f", dark: "#26251c", bright: "#f6ecd0", accent: "#e2b85b" },
      nomad: { hull: "#8daaa5", shadow: "#324c4b", trim: "#6ce0cc", dark: "#172f31", bright: "#d9efe6", accent: "#cb9e60" },
      xenohive: { hull: "#9b7794", shadow: "#372839", trim: "#c0e38e", dark: "#221b2c", bright: "#e6cbbf", accent: "#e5a377" },
      machine: { hull: "#748d99", shadow: "#273d4c", trim: "#83d6fc", dark: "#0e2634", bright: "#d7eafa", accent: "#92f1e0" },
      reavers: { hull: "#9c8776", shadow: "#472e2b", trim: "#e57b5d", dark: "#231c24", bright: "#eac7a0", accent: "#f2b56c" },
      choir: { hull: "#a69ac1", shadow: "#3d3355", trim: "#b2a4f9", dark: "#211f37", bright: "#f0e7ff", accent: "#d1b6f1" },
      crystal: { hull: "#8bbeb8", shadow: "#26464b", trim: "#83f2dc", dark: "#153137", bright: "#e6fff6", accent: "#c4fef1" },
      pirates: { hull: "#8a8474", shadow: "#2b241e", trim: "#d99a35", dark: "#121014", bright: "#f0e6cc", accent: "#c93a2e" }
    };
    const FLEET_CLASSES = ["fighter", "bomber", "frigate", "destroyer", "cruiser", "battleship", "carrier", "flagship", "bastion", "spear"];
    function modelTemplate(type, team) {
      return stockComponentModel(type, team);
    }
    function createCompartmentPlan(model) {
      const { nx, ny, plane, mat, role } = model, roomAt = new Int8Array(plane);
      roomAt.fill(-1);
      const areas = Array.from({ length: 9 }, () => ({ cols: [], cells: [], sx: 0, sy: 0, crew: 0 }));
      for (let p = 0; p < plane; p++) {
        if (model.top[p] < 0) continue;
        const x = (p % nx + 0.5) / nx, y = (Math.floor(p / nx) + 0.5) / ny, ax = Math.abs(y - 0.5);
        let room = x < 0.18 ? 2 : x < 0.35 ? ax < 0.13 ? 1 : 3 : x < 0.49 ? y < 0.5 ? 5 : 6 : x < 0.65 ? y < 0.5 ? 7 : 5 : x < 0.8 ? 4 : 0;
        const rr = role[p + model.top[p] * plane];
        if (rr === 1) room = 2;
        if (rr === 5) room = 1;
        if (rr === 7) room = 0;
        if (rr === 6) room = 3;
        if (rr >= 2 && rr <= 4) room = 4;
        if (ax < 0.027 && rr === 0) room = 8;
        roomAt[p] = room;
        const a = areas[room];
        a.cols.push(p);
        a.sx += p % nx + 0.5;
        a.sy += Math.floor(p / nx) + 0.5;
        for (let z = 0; z < model.nz; z++) {
          const i = p + z * plane;
          if (mat[i]) a.cells.push(i);
        }
      }
      for (let i = 0; i < 9; i++) {
        const a = areas[i];
        a.id = i;
        a.x = a.sx / Math.max(1, a.cols.length);
        a.y = a.sy / Math.max(1, a.cols.length);
      }
      return { roomAt, areas };
    }
    const livingOptions = { art: "components", travel: "deliberate", crew: true, deckMode: "interior", watch: "manual", directorFraming: "context", tab: "watch", reduceMotion: fleetDefault && matchMedia("(prefers-reduced-motion: reduce)").matches };
    const CREW_COMPLEMENTS = {
      militia: { fighter: 1, bomber: 3, frigate: 24, destroyer: 65, cruiser: 180 },
      human: { fighter: 2, bomber: 3, frigate: 48, destroyer: 160, cruiser: 420, battleship: 1200, carrier: 1800, flagship: 4200, bastion: 5600, spear: 650 },
      xenohive: { fighter: 1, bomber: 3, frigate: 80, destroyer: 220, cruiser: 600, battleship: 1800, carrier: 3200, flagship: 9e3, bastion: 7200, spear: 700 },
      machine: { fighter: 1, bomber: 2, frigate: 24, destroyer: 90, cruiser: 250, battleship: 800, carrier: 1600, flagship: 3500, bastion: 4800, spear: 420 },
      reavers: { fighter: 2, bomber: 3, frigate: 60, destroyer: 180, cruiser: 480, battleship: 1400, carrier: 2100, flagship: 4500, bastion: 6e3, spear: 520 },
      choir: { fighter: 1, bomber: 4, frigate: 64, destroyer: 192, cruiser: 540, battleship: 1600, carrier: 2800, flagship: 6400, bastion: 5e3, spear: 620 },
      crystal: { fighter: 1, bomber: 2, frigate: 32, destroyer: 128, cruiser: 384, battleship: 1152, carrier: 2048, flagship: 4096, bastion: 6144, spear: 480 },
      pirates: { fighter: 2, bomber: 3, frigate: 48, destroyer: 160, cruiser: 420, battleship: 1200, carrier: 1800, flagship: 4200, bastion: 5600, spear: 650 }
    };
    let ledger = { epoch: 0, teams: [{ lost: 0, ships: 0, classes: {} }, { lost: 0, ships: 0, classes: {} }], events: [] };
    let interiorShip = null;
    let roomSelected = -1;
    let rosterRevision = 0;
    let filmTime = 0;
    let filmSubject = null;
    let filmNext = 0;
    let fastForward = null;
    const VESSEL_NAMES = { militia: ["Last Light", "Breadwinner", "Borrowed Time", "Homeward", "Union Bell", "Second Chance", "Little Courage", "Night Shift", "Safe Harbor", "Patchwork"], human: ["Resolute", "Vanguard", "Intrepid", "Aegis Dawn", "Sentinel", "Meridian", "Ardent", "Defiant", "Pioneer", "Polaris", "Vigilant", "Horizon", "Sovereign", "Wayfarer"], xenohive: ["Thousand Teeth", "Grief of Stars", "Mother of Ash", "Devouring Choir", "Endless Hunger", "Brood of Night", "Silent Maw", "Red Harvest"], machine: ["Lattice", "Fabricator", "Array", "Convergence", "Protocol", "Monolith", "Node", "Vector"], reavers: ["Iron Grin", "Ragged Crown", "Bloodwake", "Ransomer", "Black Flag"], choir: ["Canticle", "Eventide", "Apostle", "Requiem", "Silent Chorus"], crystal: ["Prism", "Facet", "Obelisk", "Geode", "Aurora"], pirates: ["Dead Reckoning", "Salt Wraith", "Gallows Humor", "Crooked Compass", "Widow's Gambit", "Davy's Due", "Storm Ledger", "Crimson Manifest"] };
    function crewKey(s) {
      return s.factionKey === "militia" ? "militia" : humanFaction(s.factionKey) ? "human" : s.factionKey || factionChoice[s.team];
    }
    CREW_COMPLEMENTS.veyra = { fighter: 1, bomber: 3, frigate: 32, destroyer: 96, cruiser: 280, battleship: 880, carrier: 1800, flagship: 4200 };
    VESSEL_NAMES.veyra = ["Quiet Arrival", "Far Shore", "Silver Witness", "Lost Signal", "Unwritten Sky", "Night Visitor", "Luminous Silence", "First Contact", "Event Horizon"];
    function registerCrew(s) {
      const key = crewKey(s), table = CREW_COMPLEMENTS[key] || CREW_COMPLEMENTS.human, n = s.componentCustom ? Math.round(Components.outputs(s.model.blueprint).crew) : table[s.type] || 0;
      s.complement = n;
      s.casualtyRecorded = false;
      s.ledgerEpoch = ledger.epoch;
      s.crewKind = key === "ancients" ? "awakened minds" : key === "machine" ? "operational minds" : key === "xenohive" ? "bioforms" : key === "crystal" ? "lattice minds" : key === "militia" ? "volunteers" : "crew";
      const names = VESSEL_NAMES[key] || VESSEL_NAMES.human;
      s.vesselName = (key === "veyra" ? "VYR " : key === "militia" ? "CIV " : s.r < 20 ? s.team ? "SWARM " : "WING " : s.team ? "" : "TNS ") + names[(s.id * 7 + FLEET_CLASSES.indexOf(s.type)) % names.length] + " " + String(s.id).padStart(3, "0");
      if (s.componentCustom) s.vesselName = s.model.blueprint.name + " " + String(s.id).padStart(3, "0");
      s.roomCrew = null;
      rosterRevision++;
    }
    function resetLedger() {
      ledger = { epoch: ledger.epoch + 1, teams: [{ lost: 0, ships: 0, classes: {} }, { lost: 0, ships: 0, classes: {} }], events: [] };
      interiorShip = null;
      roomSelected = -1;
      if ($("interiorDialog")) $("interiorDialog").hidden = true;
      rosterRevision++;
      filmSubject = null;
      filmNext = 0;
      fastForward = null;
    }
    function recordCasualty(s, by) {
      if (!s.alive || s.isWreck || s.casualtyRecorded) return;
      s.casualtyRecorded = true;
      if (s.ledgerEpoch !== ledger.epoch) return;
      battleChronicle.losses[s.team]++;
      const hero = battleChronicle.heroes[s.chronicleSource];
      if (hero && hero.team === by && hero.team !== s.team) hero.kills++;
      if (s.r >= 20) chronicleEvent((s.vesselName || hullName(s)) + " lost", s.team);
      const side = ledger.teams[s.team], n = s.complement || 0;
      side.lost += n;
      side.ships++;
      const c = side.classes[s.type] || (side.classes[s.type] = { ships: 0, souls: 0 });
      c.ships++;
      c.souls += n;
      const event = { time: sim, id: s.id, team: s.team, faction: s.factionKey, type: s.type, name: s.vesselName || hullName(s), crew: n, cause: by < 0 ? "battlefield event" : FACTIONS[by], x: s.x, y: s.y };
      ledger.events.push(event);
      if (ledger.events.length > 800) ledger.events.shift();
      if (s.r >= 60) {
        log((s.vesselName || hullName(s)) + " lost \xB7 " + n.toLocaleString() + " souls", s.team);
        filmSubject = { x: s.x, y: s.y, r: s.r, id: null, ...fleetWarfareEnabled ? { width: Math.max(450, s.r * 5) } : {}, until: filmTime + (fleetWarfareEnabled ? 2.4 : 5), caption: "AFTERMATH / " + (s.vesselName || hullName(s)), event: true };
      }
      rosterRevision++;
    }
    function closeInterior(...args) {
      return host.view?.("closeInterior", args);
    }
    let lastSelectedSignature = "";
    let rosterPage = 0;
    function clearRosterRows(...args) {
      return host.view?.("clearRosterRows", args);
    }
    function selectCommandTab(tab) {
      if (tab !== livingOptions.tab) cancelDeployment();
      livingOptions.tab = tab;
      for (const b of root.querySelectorAll("[data-command-tab]")) {
        b.setAttribute("aria-selected", String(b.dataset.commandTab === tab));
        b.tabIndex = b.dataset.commandTab === tab ? 0 : -1;
      }
      for (const sec of root.querySelectorAll("aside > [data-command-panel]")) sec.hidden = !sec.dataset.commandPanel.split(" ").includes(tab);
      $("sidebarTitle").textContent = { watch: "Observe the war", fleet: "Fleet registry", command: "Fleet command", weapons: "Arsenal & intervention", settings: "Systems & presentation" }[tab];
      $("sidebarSubtitle").textContent = { watch: "Every ship carries a story.", fleet: "Inspect hulls. Meet the crew.", command: "Homeworlds, strongholds, reinforcements.", weapons: "The complete arsenal. Nothing stripped away.", settings: "Tune the simulation to your machine." }[tab];
      root.querySelector("aside").scrollTop = 0;
      if (tab === "fleet") updateRoster(true);
      if (experience.uxV2 && tab === "watch") {
        $("sidebarTitle").textContent = "Battle overview";
        $("sidebarSubtitle").textContent = "Watch the fleets. Follow the battle.";
      }
      if (experience.uxV2 && tab === "settings") $("sidebarSubtitle").textContent = "Ship intelligence, graphics, and preferences.";
    }
    function viewShip(s, follow = false) {
      if (!s || !s.alive) return;
      manualCamera();
      selected.clear();
      selected.add(s.id);
      if (follow) followId = s.id;
      let nearest = null, nearestDistance = Infinity;
      for (const n of sites) {
        const d = (n.x - s.x) ** 2 + (n.y - s.y) ** 2;
        if (d < nearestDistance) {
          nearest = n;
          nearestDistance = d;
        }
      }
      if (nearest) focusSite = nearest.id;
      const p = s.transit ? { x: s.transit.x0, y: s.transit.y0 } : s, targetScale = (s.r < 20 ? 14 : 96) / Math.max(1, s.r);
      camera.x = camera.tx = p.x;
      camera.y = camera.ty = p.y;
      camera.z = camera.tz = clamp(targetScale / base, 1, 1024);
      syncZoom();
      selectCommandTab("fleet");
      updateHUD();
    }
    const fleetFailureQueue = [];
    const fleetEventSeen = /* @__PURE__ */ new Set();
    function recordFleetEvent(e) {
      const row = { ...e, id: "fleet-event:" + tick + ":" + ++fleetEventSerial, at: sim };
      committedFleetEvents.push(row);
      if (committedFleetEvents.length > 512) committedFleetEvents.shift();
      fleetEventSeen.add(row.id);
      if (fleetEventSeen.size > 2048) fleetEventSeen.delete(fleetEventSeen.values().next().value);
      queueFleetFailure(row);
      return row;
    }
    function queueFleetFailure(...args) {
      return host.view?.("queueFleetFailure", args);
    }
    function updateRoster(...args) {
      return host.view?.("updateRoster", args);
    }
    function livingSectorReady() {
      const s = ships.find((s2) => s2.alive && s2.team === 0 && s2.type === (isMilitiaSide(0) ? "cruiser" : "flagship"));
      if (!s) return;
      camera.x = camera.tx = s.x;
      camera.y = camera.ty = s.y;
      camera.z = camera.tz = clamp(cw / (2300 * base), 1, 256);
      focusSite = 0;
      filmSubject = { id: s.id };
      filmNext = 9;
      lastSelectedSignature = "";
      if (livingOptions.tab === "fleet") selectCommandTab("watch");
      ancientResetWorld();
    }
    const SYSTEMS = [
      { id: 0, name: "Sol", short: "SOL", subtitle: "HUMANITY\u2019S HOME", x: 24e3, y: 42e3, r: 19e3, color: "#84cbe8", home: 0 },
      { id: 1, name: "Alpha Centauri", short: "ALPHA CENTAURI", subtitle: "THE MIDDLE GROUND", x: 72e3, y: 42e3, r: 19e3, color: "#e4c58a", home: -1 },
      { id: 2, name: "Nidus Expanse", short: "NIDUS EXPANSE", subtitle: "ATTACKER ORIGIN", x: 12e4, y: 42e3, r: 19e3, color: "#b6a2d8", home: 1 }
    ];
    const SYSTEM_NEIGHBORS = [[1], [0, 2], [1]];
    const SYSTEM_BODY_SPEC = [
      ["Sol", "star", 18700, 52e3, 1750, 0],
      ["Mercury", "rock", 15100, 47300, 290, 0],
      ["Venus", "venus", 16300, 40400, 620, 0],
      ["Earth", "earth", 20400, 39100, 900, 0],
      ["Luna", "moon", 22100, 36700, 240, 0],
      ["Mars", "mars", 27800, 32100, 520, 0],
      ["Ceres", "moon", 30900, 36500, 300, 0],
      ["Jupiter", "jupiter", 31400, 49200, 1350, 0],
      ["Saturn", "saturn", 22500, 56800, 970, 0],
      ["Uranus", "uranus", 10200, 45e3, 740, 0],
      ["Neptune", "neptune", 13500, 33300, 800, 0],
      ["Alpha Centauri A", "star", 68300, 31900, 1550, 1],
      ["Alpha Centauri B", "star", 78500, 52600, 1230, 1],
      ["Proxima", "star", 59e3, 48e3, 650, 1],
      ["Pelagos", "earth", 67200, 47400, 700, 1],
      ["Janus", "mars", 78500, 33800, 540, 1],
      ["Haven", "venus", 71600, 55900, 560, 1],
      ["Keystone", "moon", 73600, 38900, 330, 1],
      ["Nidus Prime", "star", 121300, 29300, 1780, 2],
      ["The Nidus", "hive", 126300, 41400, 1780, 2],
      ["Chrysalis", "hive", 116400, 52100, 860, 2],
      ["Cinder", "mars", 108500, 35900, 630, 2],
      ["Veil", "neptune", 127500, 54400, 1030, 2],
      ["Ossuary", "moon", 132900, 34500, 430, 2],
      ["The Maw", "jupiter", 107800, 47300, 1120, 2]
    ];
    const ALPHA_TRIAD = /* @__PURE__ */ new Set([6, 7, 8]);
    const SYSTEM_SITE_SPEC = [
      ["GAIA SHIELD", "fortress", 22900, 40500, 0, 0, 0],
      ["LUNAR FORGE", "shipyard", 23700, 35800, 0, -1, 0],
      ["VENUS RELAY", "relay", 18300, 40100, 0, -1, 0],
      ["MARS BASTION", "fortress", 28300, 34300, 0, -1, 0],
      ["CERES CITADEL", "fortress", 31900, 38500, 0, -1, 0],
      ["SOL TRANSIT GATE", "fortress", 35100, 42200, 0, -1, 0],
      ["CENTAURI CONCORD", "fortress", 72e3, 42e3, -1, -1, 1],
      ["CENTAURI WEST GATE", "fortress", 68600, 42e3, -1, -1, 1],
      ["CENTAURI EAST GATE", "fortress", 75400, 42e3, -1, -1, 1],
      ["OUTER NIDUS GATE", "fortress", 107100, 41900, 1, -1, 2],
      ["CHITIN FOUNDRY", "shipyard", 114200, 39100, 1, -1, 2],
      ["MAW RELAY", "relay", 109400, 49200, 1, -1, 2],
      ["BROOD CRADLE", "shipyard", 118100, 50600, 1, -1, 2],
      ["OBELISK REDOUBT", "fortress", 129400, 37100, 1, -1, 2],
      ["NIDUS WATCH", "fortress", 121600, 32500, 1, -1, 2],
      ["CINDER YARD", "shipyard", 110200, 36800, 1, -1, 2],
      ["HIVE SPIRE", "hive", 122900, 41e3, 1, 1, 2],
      ["RIFT RELAY", "relay", 128200, 51800, 1, -1, 2],
      ["JOVIAN AEGIS", "fortress", 31600, 46600, 0, -1, 0],
      ["TITAN WALL", "fortress", 24800, 55200, 0, -1, 0],
      ["KUIPER YARD", "shipyard", 10900, 35e3, 0, -1, 0]
    ];
    const SYSTEM_SITE_LINKS = [
      [0, 1],
      [0, 2],
      [0, 18],
      [1, 3],
      [1, 20],
      [2, 20],
      [3, 4],
      [4, 5],
      [4, 18],
      [18, 19],
      [19, 0],
      [5, 7],
      // Sol <-> Alpha Centauri enters through the WEST GATE.
      [7, 6],
      [6, 8],
      // contested triad: gate - central command - gate
      [8, 9],
      // Alpha Centauri <-> Nidus leaves through the EAST GATE. NO Sol -> Nidus edge.
      [9, 10],
      [9, 15],
      [9, 11],
      [10, 16],
      [10, 14],
      [15, 14],
      [11, 12],
      [12, 16],
      [12, 17],
      [16, 13],
      [13, 14],
      [13, 17]
    ];
    const JUMP_ENTRIES = {
      "0:1": { site: 7, x: 66e3, y: 42e3, heading: 0 },
      "2:1": { site: 8, x: 78e3, y: 42e3, heading: Math.PI },
      "1:0": { site: 5, x: 37200, y: 42200, heading: Math.PI },
      "1:2": { site: 9, x: 105e3, y: 41900, heading: 0 }
    };
    let interstellar = { serial: 1, completed: 0, started: 0, blocked: 0, arrivalsWaiting: 0, stoppedIntrasystem: 0, records: [], selectedSystem: 0, lastHud: -99 };
    const humanMkII = /* @__PURE__ */ new Map();
    const fedCapitalStats = /* @__PURE__ */ new Map();
    const FED_CAPITAL_MUL = { frigate: { hp: 1.14, v: 1.08, a: 1.1, turn: 1.05, sensor: 1.14, damage: 1.04 }, destroyer: { hp: 1.15, v: 1.08, a: 1.1, turn: 1.05, sensor: 1.15, damage: 1.04 }, cruiser: { hp: 1.16, v: 1.06, a: 1.1, turn: 1.05, sensor: 1.16, damage: 1.05 }, battleship: { hp: 1.17, v: 1.05, a: 1.1, turn: 1.05, sensor: 1.16, damage: 1.05 }, carrier: { hp: 1.15, v: 1.05, a: 1.1, turn: 1.05, sensor: 1.18, damage: 1.02 }, flagship: { hp: 1.18, v: 1.04, a: 1.1, turn: 1.05, sensor: 1.18, damage: 1.06, shield: 1.35, regen: 1.2 }, bastion: { hp: 1.18, v: 1.04, a: 1.1, turn: 1.05, sensor: 1.12, damage: 1.03, shield: 1.35, regen: 1.2 } };
    function fedCapital(type) {
      if (fedCapitalStats.has(type)) return fedCapitalStats.get(type);
      const b = DEF[type], m = FED_CAPITAL_MUL[type];
      let d = b;
      if (m) {
        d = { ...b, hp: Math.round(b.hp * m.hp), v: b.v * m.v, a: b.a * m.a, turn: b.turn * m.turn, sensor: Math.round(b.sensor * m.sensor), damage: b.damage * m.damage };
        if (b.shield) d.shield = Math.round(b.shield * (m.shield || 1.18));
        if (b.shieldRegen) d.shieldRegen = b.shieldRegen * (m.regen || 1.1);
        d = Object.freeze(d);
      }
      fedCapitalStats.set(type, d);
      return d;
    }
    function shipDefinition(team, type, key = factionChoice[team], paced = battlePacing, refined = warshipCombat, compact = compactFighters && gameEdition === "v3", enduring = enduranceEnabled, warfare = fleetWarfareEnabled) {
      const original = baseShipDefinition(team, type, key), range = Expansion.nativeEngagementRange(key, type, original.range), base2 = range === original.range ? original : { ...original, range };
      if (warfare) return Combat.compactDefinition(FleetBalance.definition(base2, type), type, compact);
      const d = paced ? Pacing.definition(base2, type) : base2;
      return WeaponFeel.definition(Combat.compactDefinition(paced && refined ? Combat.definition(d, type) : d, type, compact), type, enduring);
    }
    function pacedShotSpeed(speed, kind) {
      return fleetWarfareEnabled ? FleetBalance.shotSpeed(speed, kind) : battlePacing ? Pacing.shotSpeed(speed, kind) : speed;
    }
    function pacedCycle(s, kind) {
      return fleetWarfareEnabled ? FleetBalance.cycle(s.type, kind) : battlePacing ? Pacing.cycle(s.type, kind) : 1;
    }
    function baseShipDefinition(team, type, key = factionChoice[team]) {
      const profile = factionDefinition(team, key);
      if (customFaction(key)) return DEF[type];
      team = factionOrigin(key);
      if (key === "veyra") return Veyra.definition(DEF[type], type);
      if (key === "frontier") return Frontier.definition(DEF[type], type);
      if (SciFi.moduleForFaction(key)) return SciFi.definition(key, DEF[type], type);
      if (key === "militia" && MILITIA_HULLS.has(type)) {
        const key2 = "militia:" + type;
        if (humanMkII.has(key2)) return humanMkII.get(key2);
        const b2 = DEF[type], small = b2.r < 20, d2 = { ...b2, label: profile.names[type], hp: Math.round(b2.hp * (small ? 0.76 : 0.74)), v: b2.v * (small ? 1.2 : 1.28), a: b2.a * 1.2, turn: b2.turn * 1.18, mass: b2.mass * 0.85, damage: b2.damage * 0.8, cd: b2.cd * 0.9 };
        humanMkII.set(key2, Object.freeze(d2));
        return humanMkII.get(key2);
      }
      if (key === "ancients" && ANCIENT_HULLS[type]) return ANCIENT_HULLS[type];
      if (team !== 0 && type === "fighter" && key === "xenohive") return { ...DEF.fighter, hp: 50, damage: 22 };
      if (team !== 0 && key === "machine") {
        const b2 = DEF[type], small = b2.r < 20;
        return type === "fighter" ? { ...b2, label: "Vector needle", hp: 62, v: 158, a: 104, turn: 5.4, mass: 0.62, damage: 17, sensor: 1200 } : type === "bomber" ? { ...b2, label: "Breach drone", hp: 215, v: 72, a: 34, turn: 1.95, damage: 180 } : { ...b2, label: profile.names[type] || b2.label, hp: Math.round(b2.hp * 1.28), v: b2.v * 0.72, turn: b2.turn * 0.88 };
      }
      if (team !== 0) return DEF[type];
      if (team === 0 && type === "fighter" && key === "federation") return { ...DEF.fighter, label: "Valkyrie interceptor", hp: 100, v: 160, a: 102, turn: 5.2, sensor: 1400, damage: 18, cd: 0.3 };
      if (team === 0 && type === "bomber" && key === "federation") return { ...DEF.bomber, label: "Photon torpedo bomber", hp: 250, v: 60, a: 24, turn: 1.6, sensor: 1600, damage: 190, cd: 4.8 };
      if (team === 0 && key === "federation" && FED_CAPITAL_MUL[type]) return fedCapital(type);
      if (team === 0 && key === "imperium" && type === "fighter") return { ...DEF.fighter, label: "Fury interceptor", hp: 106, v: 164, a: 82, turn: 3.4, mass: 0.78, range: 600, cd: 0.34, damage: 21, shot: 560, sensor: 980 };
      if (team === 0 && key === "imperium" && type === "bomber") return { ...DEF.bomber, label: "Starhawk bomber", hp: 280, v: 66, a: 26, turn: 1.4, mass: 3.2, range: 1320, cd: 5.2, damage: 215, shot: 310, sensor: 1550 };
      if (team === 0 && key === "aurora") {
        const key2 = "aurora:" + type;
        if (humanMkII.has(key2)) return humanMkII.get(key2);
        const b2 = DEF[type], small = b2.r < 20, d2 = { ...b2, hp: Math.round(b2.hp * (small ? 1.06 : 1.05)), v: b2.v * (small ? 1.2 : 1.04), a: b2.a * (small ? 1.24 : 1.12), turn: b2.turn * 1.12, sensor: b2.sensor * 1.16, damage: b2.damage * 0.96 };
        humanMkII.set(key2, Object.freeze(d2));
        return humanMkII.get(key2);
      }
      if (team === 0 && key === "imperium") {
        const key2 = "imperium:" + type;
        if (humanMkII.has(key2)) return humanMkII.get(key2);
        const b2 = DEF[type], m = { frigate: { hp: 1.22, v: 0.98, a: 0.98, turn: 0.92, sensor: 0.98, damage: 1.12 }, destroyer: { hp: 1.24, v: 0.97, a: 0.97, turn: 0.9, sensor: 0.97, damage: 1.14 }, cruiser: { hp: 1.26, v: 0.96, a: 0.96, turn: 0.9, sensor: 0.96, damage: 1.16 }, battleship: { hp: 1.3, v: 0.95, a: 0.95, turn: 0.9, sensor: 0.95, damage: 1.2 }, carrier: { hp: 1.24, v: 0.96, a: 0.96, turn: 0.9, sensor: 0.97, damage: 1.14 }, flagship: { hp: 1.3, v: 0.95, a: 0.95, turn: 0.9, sensor: 0.95, damage: 1.2 } }[type];
        if (m) {
          const d2 = { ...b2, hp: Math.round(b2.hp * m.hp), v: b2.v * m.v, a: b2.a * m.a, turn: b2.turn * m.turn, sensor: Math.round(b2.sensor * m.sensor), damage: Math.round(b2.damage * m.damage) };
          humanMkII.set(key2, Object.freeze(d2));
          return humanMkII.get(key2);
        }
      }
      if (humanMkII.has(type)) return humanMkII.get(type);
      const b = DEF[type], capital = b.r >= 20;
      const d = type === "fighter" ? { ...b, label: "Vanguard interceptor", hp: 90, v: 156, a: 98, turn: 4.8, sensor: 1350, damage: 19, cd: 0.29 } : { ...b, hp: Math.round(b.hp * (capital ? 1.12 : 1.1)), v: b.v * (capital ? 1.1 : 1.12), a: b.a * 1.15, turn: b.turn * 1.1, sensor: b.sensor * 1.06, damage: b.damage * (capital ? 1.08 : 1.1) };
      humanMkII.set(type, Object.freeze(d));
      return humanMkII.get(type);
    }
    function nearestSystem(x, y) {
      let best = 0, score = Infinity;
      for (const g of SYSTEMS) {
        const d = (x - g.x) ** 2 + (y - g.y) ** 2;
        if (d < score) {
          score = d;
          best = g.id;
        }
      }
      return best;
    }
    function systemOf(s) {
      return Number.isInteger(s.systemId) ? s.systemId : nearestSystem(s.x, s.y);
    }
    function systemRoute(start, end) {
      if (!SYSTEMS[start] || !SYSTEMS[end]) return [];
      const q = [start], parent = /* @__PURE__ */ new Map([[start, null]]);
      for (let i = 0; i < q.length; i++) {
        const v = q[i];
        if (v === end) break;
        for (const n of SYSTEM_NEIGHBORS[v]) if (!parent.has(n)) {
          parent.set(n, v);
          q.push(n);
        }
      }
      if (!parent.has(end)) return [];
      const out = [];
      for (let v = end; v !== null; v = parent.get(v)) out.push(v);
      return out.reverse();
    }
    function canSystemJump(from, to) {
      return from !== to && SYSTEM_NEIGHBORS[from]?.includes(to) === true;
    }
    function desiredSystem(s, goal) {
      return nearestSystem((goal.warpDestination || goal).x, (goal.warpDestination || goal).y);
    }
    function resetInterstellar() {
      interstellar = { serial: 1, completed: 0, started: 0, blocked: 0, arrivalsWaiting: 0, stoppedIntrasystem: 0, records: [], selectedSystem: 0, lastHud: -99 };
    }
    function taggedSystemSpawn(s) {
      s.systemId = arenaActive() ? 1 : nearestSystem(s.x, s.y);
      s.jumpHistory = [];
      s.arrivalFx = null;
      s.warpCharge = null;
      s.lastInterstellarAt = -999;
      return s;
    }
    function campaignDistance(s, n) {
      const from = systemOf(s);
      if (from === n.system) return Math.hypot(s.x - n.x, s.y - n.y);
      const path = systemRoute(from, n.system);
      const e = JUMP_ENTRIES[path[0] + ":" + path[1]];
      return (path.length - 1) * 6e3 + (e ? Math.hypot(e.x - n.x, e.y - n.y) * 0.14 : 0);
    }
    function confineToSystem(s) {
      if (labMode || !s.alive || s.transit || s.isWreck) return;
      const g = SYSTEMS[systemOf(s)], dx = s.x - g.x, dy = s.y - g.y, limit = g.r - s.r - 80;
      if (limit > 0 && Math.abs(dx) < limit * 0.7 && Math.abs(dy) < limit * 0.7) return;
      const dist2 = Math.hypot(dx, dy);
      if (dist2 <= limit) return;
      const nx = dx / (dist2 || 1), ny = dy / (dist2 || 1);
      s.x = g.x + nx * limit;
      s.y = g.y + ny * limit;
      const out = s.vx * nx + s.vy * ny;
      if (out > 0) {
        s.vx -= out * nx;
        s.vy -= out * ny;
      }
      s.aiVel = null;
      s.route = null;
    }
    function enforceSystemBoundaries() {
      if (arenaActive()) {
        const b = arenaBounds();
        for (const s of ships) if (s.alive) {
          const x = clamp(s.x, b.x + s.r, b.x + b.w - s.r), y = clamp(s.y, b.y + s.r, b.y + b.h - s.r);
          if (x !== s.x || y !== s.y) {
            if (x !== s.x) s.vx = 0;
            if (y !== s.y) s.vy = 0;
            s.aiVel = null;
            s.route = null;
            s.routeTimer = 0;
          }
          s.x = x;
          s.y = y;
        }
        return;
      }
      if (labMode) return;
      for (const s of ships) confineToSystem(s);
    }
    function interstellarGoal(s) {
      let goal;
      if (s.order?.kind === "attack") {
        const t = shipsById.get(s.order.id);
        if (t?.alive && t.transit) {
          goal = { x: t.transit.x1, y: t.transit.y1, attack: true };
        }
      }
      goal = goal || legacyGoalFor(s);
      if (labMode) return goal;
      if (s.homeStart && sim < s.departAt && !s.order) return goal;
      const target = desiredSystem(s, goal), from = systemOf(s);
      if (target === from) return goal;
      return { x: s.x, y: s.y, stop: true, warpDestination: goal, systemDestination: target };
    }
    function jumpDurations(s) {
      const fast = livingOptions.travel === "classic", small = s.r < 20;
      return { charge: small ? 2.4 : s.type === "flagship" || s.type === "bastion" ? 5 : 3.8, cruise: fast ? small ? 9 : 14 : small ? 24 : s.type === "flagship" || s.type === "bastion" ? 36 : 30, arrival: small ? 1.7 : 2.5 };
    }
    function beginSystemTransfer(s, goal) {
      if (arenaActive()) return false;
      if (hasComponentShips && s.componentState && s.componentState.output.warp <= 0) return false;
      if (probeIsolation) return false;
      if (noWarpUnit(s) || !goal) return false;
      if (labMode || !s.alive || s.transit || s.warp > 0) return false;
      const from = systemOf(s), to = desiredSystem(s, goal);
      if (from === to) return false;
      if (s.homeStart && sim < s.departAt && !s.order) return false;
      if (!SOLAR.warp || s.jumpCooldown > sim || s.structure < 0.07 || s.systems.core < 0.12 || s.systems.engine < 0.07) return false;
      if (s.order?.kind === "hold") return false;
      if (s.target?.alive && !s.target.transit && systemOf(s.target) === from && dist(s, s.target) < sensorRange(s) * 0.9) return false;
      if (sim - s.lastDanger < 7) return false;
      const route = systemRoute(from, to), next = route[1];
      if (!canSystemJump(from, next)) {
        interstellar.blocked++;
        return false;
      }
      const forward = battlePacing ? controlledAnchorArrival(s.team, next, goal.warpDestination || goal) : next === 1 && !s.retreating && (!s.order || Math.hypot((goal.warpDestination || goal).x - sites[6].x, (goal.warpDestination || goal).y - sites[6].y) < 4e3) ? concordArrival(s.team) : null;
      const entry = forward ? { x: forward.x + (battlePacing ? next > from ? -1 : 1 : s.team ? 1 : -1) * (forward.r + s.r + 450), y: forward.y, heading: battlePacing ? next > from ? 0 : Math.PI : s.team ? Math.PI : 0 } : JUMP_ENTRIES[from + ":" + next], d = jumpDurations(s), offset = (s.group ? s.group.id : s.id) % 7 - 3;
      const side = next > from ? 1 : -1, x1 = entry.x + side * (s.id % 5 - 2) * 100, y1 = entry.y + offset * 165;
      const transit = {
        arrivalSite: forward ? forward.id : null,
        id: interstellar.serial++,
        from,
        to: next,
        finalSystem: to,
        route,
        phase: "charging",
        phaseTime: 0,
        x0: s.x,
        y0: s.y,
        x1,
        y1,
        heading: entry.heading,
        departureHeading: Math.atan2(y1 - s.y, x1 - s.x),
        charge: d.charge,
        cruise: d.cruise,
        arrival: d.arrival,
        total: d.charge + d.cruise + d.arrival,
        left: d.charge + d.cruise + d.arrival,
        remaining: d.charge,
        startedAt: sim,
        waited: 0,
        arrivalPlaced: false
      };
      s.transit = transit;
      s.warp = 0;
      s.target = null;
      s.battle = false;
      s.vx = s.vy = 0;
      s.aiVel = null;
      s.route = null;
      s.aiMode = "SPOOL / " + SYSTEMS[next].name.toUpperCase();
      s.jumpCooldown = sim + transit.total + 10;
      interstellar.started++;
      warpCount[s.team]++;
      jumps++;
      if (s.r >= 90) {
        log(hullName(s) + " \xB7 " + SYSTEMS[from].name + " \u2192 " + SYSTEMS[next].name, s.team);
      }
      return true;
    }
    function safeSystemArrival(s, t) {
      if (battlePacing && t.arrivalSite != null && !warpAnchorReady(sites[t.arrivalSite], s.team)) {
        const entry = JUMP_ENTRIES[t.from + ":" + t.to], side = t.to > t.from ? 1 : -1, offset = (s.group ? s.group.id : s.id) % 7 - 3;
        t.arrivalSite = null;
        t.x1 = entry.x + side * (s.id % 5 - 2) * 100;
        t.y1 = entry.y + offset * 165;
        t.heading = entry.heading;
      }
      const g = SYSTEMS[t.to], dir = t.to > t.from ? 1 : -1;
      for (let i = 0; i < 180; i++) {
        const r = i ? 34 * Math.sqrt(i) : 0, a = i * 2.3999632297 + s.id % 17 * 0.23;
        const x = t.x1 + Math.cos(a) * r, y = t.y1 + Math.sin(a) * r;
        if (Math.hypot(x - g.x, y - g.y) > g.r - s.r - 120) continue;
        if (clearAt(x, y, s.r)) return { x, y };
      }
      return null;
    }
    function updateSystemTransfer(s) {
      if (arenaActive()) {
        s.transit = null;
        s.warp = 0;
        return false;
      }
      if (probeIsolation) return false;
      if (noWarpUnit(s)) {
        if (s) {
          s.transit = null;
          s.warp = 0;
        }
        return false;
      }
      if (!s.transit) return false;
      const t = s.transit;
      if (!canSystemJump(t.from, t.to)) {
        s.transit = null;
        s.warp = 0;
        s.jumpCooldown = sim + 5;
        interstellar.blocked++;
        if (t.holdCounted) {
          t.holdCounted = false;
          interstellar.arrivalsWaiting = Math.max(0, interstellar.arrivalsWaiting - 1);
        }
        return true;
      }
      t.phaseTime += DT;
      t.remaining -= DT;
      t.left = Math.max(0, t.left - DT);
      if (t.phase === "charging") {
        const chargeTurn = battlePacing ? Math.min(0.65, flightTurn(s)) : 0.65;
        s.angle += clamp(angdiff(t.departureHeading, s.angle), -DT * chargeTurn, DT * chargeTurn);
        s.turret = s.angle;
        if (t.remaining <= 0) {
          t.phase = "cruise";
          t.phaseTime = 0;
          t.remaining = t.cruise;
          s.aiMode = "HYPERSPACE / " + SYSTEMS[t.to].name.toUpperCase();
        }
      } else if (t.phase === "cruise") {
        if (t.remaining <= 0) {
          const arrival = safeSystemArrival(s, t);
          if (!arrival) {
            t.remaining = 0.35;
            t.left += 0.35;
            t.waited += 0.35;
            if (!t.holdCounted) {
              t.holdCounted = true;
              interstellar.arrivalsWaiting++;
            }
            s.aiMode = "HOLDING / ARRIVAL LANE OCCUPIED";
            return true;
          }
          t.phase = "emerging";
          t.phaseTime = 0;
          t.remaining = t.arrival;
          t.x1 = arrival.x;
          t.y1 = arrival.y;
          t.arrivalPlaced = true;
          s.aiMode = "EMERGING / " + SYSTEMS[t.to].name.toUpperCase();
        }
      } else if (t.phase === "emerging" && t.remaining <= 0) {
        const arrival = safeSystemArrival(s, t);
        if (!arrival) {
          t.remaining = 0.2;
          t.left = 0.2;
          t.waited += 0.2;
          return true;
        }
        s.x = s.px = arrival.x;
        s.y = s.py = arrival.y;
        s.systemId = t.to;
        s.angle = s.turret = t.heading;
        s.vx = s.vy = s.pvx = s.pvy = 0;
        s.transit = null;
        s.warp = 0;
        s.arrivalFx = { x: s.x, y: s.y, heading: t.heading, at: sim, duration: 1.5 };
        s.jumpCooldown = sim + 12;
        s.lastInterstellarAt = sim;
        s.route = null;
        s.routeTimer = 0;
        s.aiVel = null;
        s.scan = 0.1;
        s.target = null;
        s.battle = false;
        s.aiNext = sim + 0.4;
        if (t.holdCounted) {
          t.holdCounted = false;
          interstellar.arrivalsWaiting = Math.max(0, interstellar.arrivalsWaiting - 1);
        }
        const event = { ship: s.id, team: s.team, from: t.from, to: t.to, at: sim, wait: t.waited };
        s.jumpHistory.push(event);
        if (s.jumpHistory.length > 12) s.jumpHistory.shift();
        interstellar.records.push(event);
        if (interstellar.records.length > 500) interstellar.records.shift();
        interstellar.completed++;
        sg.insert(s);
        tactical.insert(s);
        s.aiMode = "ARRIVED / " + SYSTEMS[t.to].name.toUpperCase();
        if (s.r >= 90) log(hullName(s) + " \xB7 arrived in " + SYSTEMS[t.to].name, s.team);
      }
      return true;
    }
    function humanCombatGoal(s, t, d) {
      const dd = dist(s, t), side = s.side || 1, dx = t.x - s.x, dy = t.y - s.y, a = Math.atan2(dy, dx);
      if (sim < s.passUntil) return { x: s.passX, y: s.passY };
      if (t.r >= 20) {
        const tooClose = dd < t.r + (warshipCombat ? 205 : s.factionKey === "imperium" ? 70 : 140);
        if (tooClose) {
          const out = Math.atan2(s.y - t.y, s.x - t.x) + side * 0.68;
          s.passUntil = sim + (s.factionKey === "imperium" ? 1.15 : 2.05);
          s.passX = t.x + Math.cos(out) * (t.r + 430) + t.vx * 0.8;
          s.passY = t.y + Math.sin(out) * (t.r + 430) + t.vy * 0.8;
          s.side = -side;
          s.aiMode = "VANGUARD / BREAK & REATTACK";
          warCounters.formationRegroups++;
          return { x: s.passX, y: s.passY };
        }
        const predict = clamp(dd / (d.v + 50), 0.1, 1.35), standOff = t.r + (s.factionKey === "imperium" ? 90 : 170), lane = (s.id % 4 - 1.5) * 18;
        s.aiMode = "VANGUARD / OFFSET STRAFING RUN";
        return { x: t.x + t.vx * predict - Math.cos(a) * standOff - Math.sin(a) * lane, y: t.y + t.vy * predict - Math.sin(a) * standOff + Math.cos(a) * lane };
      }
      if (dd < (s.factionKey === "imperium" ? 40 : 58)) {
        const turn = Math.atan2(s.y - t.y, s.x - t.x) + side * 0.85;
        s.passUntil = sim + (s.factionKey === "imperium" ? 0.7 : 1.05);
        s.passX = t.x + Math.cos(turn) * 270 + t.vx * 0.5;
        s.passY = t.y + Math.sin(turn) * 270 + t.vy * 0.5;
        s.side = -side;
        s.aiMode = "VANGUARD / HIGH-SPEED BREAK";
        warCounters.formationRegroups++;
        return { x: s.passX, y: s.passY };
      }
      const prediction = clamp(dd / (d.v + Math.hypot(t.vx, t.vy) * 0.5 + 50), 0.1, 1.1), offset = (s.id % 2 ? 1 : -1) * Math.min(36, dd * 0.1);
      s.aiMode = t.type === "bomber" ? "VANGUARD / BOMBER INTERCEPT" : "VANGUARD / LEAD PURSUIT";
      return { x: t.x + t.vx * prediction - Math.sin(a) * offset, y: t.y + t.vy * prediction + Math.cos(a) * offset };
    }
    function triadFrontFor(team) {
      let best = null, score = -Infinity;
      for (const n of sites) {
        if (n.owner === team || !n.links.some((k) => sites[k].owner === team)) continue;
        const middle = n.system === 1 ? 14 : 0, home = n.home >= 0 ? 22 : 0;
        const value = 35 + middle + home + (n.owner < 0 ? 8 : 0) + (n.type === "shipyard" ? 9 : 0) - n.force[1 - team] * 0.19 - n.assigned[team] * 0.055;
        if (value > score) {
          score = value;
          best = n;
        }
      }
      return best || sites[team ? 16 : 0];
    }
    function triadCommanders() {
      if (labMode) return;
      siteThreats();
      updateSupply();
      claims.clear();
      for (const s of ships) {
        if (!s.alive || s.transit || s.order || s.aiNext > sim) continue;
        s.aiNext = sim + 3.3 + s.id % 9 * 0.22;
        if (s.homeStart && sim < s.departAt) {
          s.objective = frontFor(s.team).id;
          continue;
        }
        if (s.retreating) {
          const n = nearestRepair(s);
          s.objective = n.id;
          s.aiMode = "WITHDRAW / " + n.name;
          continue;
        }
        if (s.group && s.group.commandSite != null && sim - (s.group.commandAt || 0) < 3 && sites[s.group.commandSite]) {
          s.objective = s.group.commandSite;
          continue;
        }
        const local = sites[s.localSite], severe = s.structure < (s.team ? 0.2 : 0.36) || s.systems.engine < 0.22 || s.systems.weapons < 0.12;
        const overwhelmed = local && local.force[1 - s.team] > (local.force[s.team] + 8) * (s.team ? 2.5 : 1.9) && s.structure < 0.7;
        if ((severe || overwhelmed) && s.r >= 20 && s.factionKey !== "machine") {
          s.retreating = true;
          s.refit = 0;
          s.objective = nearestRepair(s).id;
          s.aiMode = "WITHDRAW / REPAIR";
          warCounters.retreats++;
          continue;
        }
        let best = null, score = -Infinity;
        for (const n of sites) {
          const enemy = n.force[1 - s.team], friendly = n.force[s.team], defend = n.owner === s.team;
          let value = -Infinity;
          if (defend) {
            if (enemy > 2) value = 45 + enemy * 0.38 - friendly * 0.14 + (n.home >= 0 ? 100 : 0);
          } else if (ALPHA_TRIAD.has(n.id)) value = 44 + (n.owner < 0 ? 12 : 0) + (n.id === 6 ? 8 : 0) + ((s.team === 0 ? n.id === 7 : n.id === 8) ? 6 : 0) - enemy * (s.team ? 0.16 : 0.2);
          else if (n.links.some((k) => sites[k].owner === s.team)) value = 34 + (n.owner < 0 ? 10 : 0) + (n.system === 1 ? 7 : 0) + (n.type === "shipyard" ? 9 : 0) + (n.home >= 0 ? 25 : 0) - enemy * (s.team ? 0.14 : 0.22);
          if (!s.team && s.r >= 20 && enemy > 0 && LINE_SHIPS.has(s.type)) value += Math.min(enemy, 25) * 0.8;
          if (!Number.isFinite(value)) continue;
          value -= campaignDistance(s, n) / 2200;
          value -= n.assigned[s.team] * 0.075;
          if (n.id === s.objective) value += 4;
          if (!s.team && SOLAR.doctrine === "defend") value += defend ? factionChoice[0] === "federation" ? 30 : 24 : -5;
          if (!s.team && SOLAR.doctrine === "counterattack") value += defend ? -5 : 10;
          if (!s.team && factionChoice[0] === "imperium" && SOLAR.doctrine === "counterattack") value += defend ? -8 : 16;
          if (s.team) value = attackerScoreBias(faction(1), s, n, value);
          if (value > score) {
            score = value;
            best = n;
          }
        }
        best = best || frontFor(s.team);
        if (!best) continue;
        if (frontlineCommitment && best.owner === s.team && best.force[1 - s.team] < 2) best = frontFor(s.team) || best;
        if (s.objective !== best.id) {
          s.route = null;
          s.aiVel = null;
          warCounters.focusChanges++;
        }
        s.objective = best.id;
        best.assigned[s.team] += threatValue(s) * (s.group ? 4 : 1);
        s.aiMode = (best.owner === s.team ? "DEFEND / " : "ASSAULT / ") + SYSTEMS[best.system].short + " / " + best.name;
        if (s.group) {
          s.group.commandSite = best.id;
          s.group.commandAt = sim;
          for (const m of s.group.members) if (m.alive && !m.order && !m.retreating) m.objective = best.id;
        }
      }
    }
    function triadMakeWorld() {
      initSolar();
      rocks = [];
      statics = [];
      rockSprites.clear();
      let attempts = 0;
      while (rocks.length < 440 && attempts++ < 24e3) {
        const system = SYSTEMS[rocks.length % 3], a = rand(0, TAU), r0 = rand(6500, 17500), x = system.x + Math.cos(a) * r0, y = system.y + Math.sin(a) * r0, r = rand(35, 135);
        if (bodies.some((b) => Math.hypot(x - b.x, y - b.y) < b.r + r + 330) || sites.some((n) => Math.hypot(x - n.x, y - n.y) < n.zone + r + 350) || rocks.some((q) => Math.hypot(x - q.x, y - q.y) < q.r + r + 90)) continue;
        rocks.push({ x, y, r, system: system.id, seed: rocks.length % 30 * 4517 + 7393, angle: rand(0, TAU), alive: true });
      }
      statics = [...rocks, ...bodies, ...sites];
      rg.build(statics);
      stars = [];
      for (let i = 0; i < 1200; i++) stars.push({ x: rand(0, W), y: rand(0, H), r: rand(0.4, 1.5), a: rand(0.12, 0.75) });
    }
    const warpMotionMedia = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
    function warpCalm() {
      return livingOptions.reduceMotion || warpMotionMedia?.matches || !options.shakes;
    }
    function dispatchSelectedSystem(destination) {
      const routedCommand = routeSimulationAction("dispatchSelectedSystem", arguments);
      if (routedCommand) return routedCommand;
      if (arenaActive()) {
        notice("Open space has no warp routes.");
        return;
      }
      if (shouldDeferGameAction()) {
        deferGameAction(() => dispatchSelectedSystem(destination));
        return;
      }
      if (labMode) {
        notice("Inter-system orders are available in the campaign.");
        return;
      }
      const ss = [...selected].map((id2) => shipsById.get(id2)).filter((s) => s?.alive), sys = SYSTEMS[destination];
      if (!ss.length || !sys) {
        notice("Select a ship or a fleet first.");
        return;
      }
      const target = sites[destination === 0 ? 0 : destination === 1 ? 6 : 16];
      let n = 0;
      for (const s of ss) {
        s.order = { kind: "move", x: target.x + (s.team ? -1 : 1) * (target.r + 650) + Math.floor(n / 5) * s.r * 2.4, y: target.y + (n % 5 - 2) * Math.max(60, s.r * 2.3) };
        s.objective = target.id;
        s.target = null;
        s.retreating = false;
        s.aiVel = null;
        s.route = null;
        n++;
      }
      const first = ss[0], route = systemRoute(systemOf(first), destination);
      notice(route.length > 1 ? "Ordered route: " + route.map((id2) => SYSTEMS[id2].name).join(" \u2192 ") : "Local sublight order in " + sys.name);
      updateHUD();
    }
    function setupTriadUI(...args) {
      return host.view?.("setupTriadUI", args);
    }
    function updatePriorSeekerRound(p) {
      const t = p.seekerTarget, valid = t && t.alive && !t.transit && t.warp <= 0 && t.team !== p.team;
      if (valid && p.age > 0.07) {
        const dx = t.x - p.x, dy = t.y - p.y, range = Math.hypot(dx, dy), lead = clamp(range / Math.max(80, Math.hypot(p.vx, p.vy)), 0, 0.55), desired = Math.atan2(dy + t.vy * lead, dx + t.vx * lead), current = Math.atan2(p.vy, p.vx);
        const delta = clamp(angdiff(desired, current), -FLIGHT_KIT.missileTurn * DT, FLIGHT_KIT.missileTurn * DT), speed = Math.min(pacedShotSpeed(FLIGHT_KIT.missileSpeed, "seeker"), Math.hypot(p.vx, p.vy) + pacedShotSpeed(160, "seeker") * DT), angle = current + delta;
        changeFlight(p, Math.cos(angle) * speed, Math.sin(angle) * speed, "guided seeker thrust");
        p.seekerAngle = angle;
        flightStats.guidanceTurns++;
      }
      if (p.pathTick++ % 3 === 0) {
        p.path.push({ x: p.x, y: p.y });
        if (p.path.length > 14) p.path.shift();
      }
    }
    const fighterBalance = { enabled: true, drones: true };
    const fedShieldMod = { enabled: true };
    const FED_SHIELD_MOD = Object.freeze({ capMul: 1.25, regenMul: 1.4, delayDelta: -1, resist: 0.35, duration: 6, cooldown: 18 });
    const AERO_KIT = Object.freeze({ ...FLIGHT_KIT, range: 430, dps: 134, on: 0.44, cool: 0.78, lock: 0.38, missileDamage: 116, missileCooldown: 6.4, missileLife: 7.5, missileSpeed: 640, missileTurn: 5.6 });
    const RAM_DRONE = Object.freeze({ block: 2.6, damage: 106, speed: 315, acceleration: 185, turn: 3.7, lifetime: 12, range: 1e3, reload: 13, coreHP: 14, driveHP: 10 });
    const RAM_AMMO = Object.freeze({ label: "Two-block ram drone", kind: "ramdrone", shield: 1, penetration: 0, ricochet: false, shards: 0 });
    const wingUpgradeStats = { seekerLaunches: 0, seekerHits: 0, seekerShieldHits: 0, proximityBursts: 0, reacquired: 0, missilesIntercepted: 0, dronesLaunched: 0, droneImpacts: 0, dronesShotDown: 0, drivesLost: 0, dronesExpired: 0 };
    const ramDroneGrid = new Grid(160);
    let ramDrones = [];
    let droneSerial = 0;
    let droneTrial = false;
    function resetWingUpgrade() {
      dronePlacement.lastIds = [];
      ramDrones = [];
      ramDroneGrid.build([]);
      droneSerial = 0;
      for (const k in wingUpgradeStats) wingUpgradeStats[k] = 0;
    }
    function predictivePoint(p, t, speed, maxLead = 1.6) {
      const dx = t.x - p.x, dy = t.y - p.y, vx = t.vx || 0, vy = t.vy || 0, a = vx * vx + vy * vy - speed * speed, b = 2 * (dx * vx + dy * vy), c = dx * dx + dy * dy;
      let time = Math.sqrt(c) / Math.max(1, speed);
      if (Math.abs(a) > 1e-7) {
        const D = b * b - 4 * a * c;
        if (D >= 0) {
          const root2 = Math.sqrt(D), t0 = (-b - root2) / (2 * a), t1 = (-b + root2) / (2 * a);
          if (t0 > 0 && t1 > 0) time = Math.min(t0, t1);
          else if (t0 > 0) time = t0;
          else if (t1 > 0) time = t1;
        }
      } else if (b < -1e-3) time = -c / b;
      time = clamp(time, 0, maxLead);
      return { x: t.x + vx * time, y: t.y + vy * time };
    }
    function projectileTargetValid(p, t) {
      return !!(t && t.alive && t.team !== p.team && !t.transit && t.warp <= 0 && systemOf(t) === p.systemId);
    }
    function launchSeeker(s, t) {
      if (blasterFighter(s)) return false;
      if (!fighterBalance.enabled) return priorLaunchSeeker(s, t);
      if (!t || !t.alive || t.transit || t.warp > 0 || !s.alive || s.transit || s.warp > 0 || !humanFaction(s.factionKey) || !s.interceptor) return false;
      const a = s.interceptor, side = a.salvo % 2 ? 1 : -1, baseAngle = s.angle, aim = predictivePoint(s, t, pacedShotSpeed(520, "seeker"), 1.15), aimAngle = Math.atan2(aim.y - s.y, aim.x - s.x);
      const angle = baseAngle + clamp(angdiff(aimAngle, baseAngle), -0.52, 0.52) + side * 0.045, co = Math.cos(s.angle), si = Math.sin(s.angle), x = s.x + co * (s.r + 2) - si * side * s.r * 0.35, y = s.y + si * (s.r + 2) + co * side * s.r * 0.35;
      if (staticHit(s.x, s.y, x, y, 0.9) || lineBlocked(x, y, t.x, t.y, 0.8)) return false;
      for (const friend of sg.near(x, y, 50 + MAX_R, [])) {
        if (friend === s || !friend.alive || friend.team !== s.team || friend.transit || friend.warp > 0) continue;
        if (Math.hypot(friend.x - x, friend.y - y) > friend.r + 32) continue;
        const h = traceHullWide(friend, { x, y, r: 1 }, x + Math.cos(angle) * 28, y + Math.sin(angle) * 28, 1, 1);
        if (h) return false;
      }
      const launch = projectileLaunchFrame(s, x, y), vx = Math.cos(angle) * pacedShotSpeed(295, "seeker") + (launch ? launch.vx : s.vx * 0.75), vy = Math.sin(angle) * pacedShotSpeed(295, "seeker") + (launch ? launch.vy : s.vy * 0.75);
      const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: 0, source: s.id, factionKey: s.factionKey, damage: AERO_KIT.missileDamage, r: 1.35, kind: "seeker", color: "#ffdcaa", weapon: SEEKER_AMMO, blastRadius: 34, fuse: Infinity, age: 0, maxAge: AERO_KIT.missileLife / (battlePacing ? Pacing.shotFactor("seeker") : 1), guided: true, improvedSeeker: true, seekerTarget: t, targetId: t.id, seekerAngle: Math.atan2(vy, vx), systemId: systemOf(s), path: [], pathTick: 0, thrustSpeed: Math.hypot(vx, vy), relocks: 0, relockAt: 0.25, _pdHP: 29 });
      initRound(p);
      rounds.push(p);
      recordProjectileRecoil(launch, p);
      applyProjectileRecoil(s, launch);
      flightStats.missiles++;
      wingUpgradeStats.seekerLaunches++;
      s.lastShot = sim;
      flash(x, y, 4);
      return true;
    }
    function reacquireSeeker(p) {
      if (p.relocks >= 1 || p.age < p.relockAt) return null;
      p.relockAt = p.age + 0.25;
      let best = null, score = Infinity;
      const angle = Math.atan2(p.vy, p.vx);
      for (const t of sg.near(p.x, p.y, 560 + MAX_R, [])) {
        if (!projectileTargetValid(p, t)) continue;
        const dx = t.x - p.x, dy = t.y - p.y, dd = Math.hypot(dx, dy);
        if (dd > 560 + t.r) continue;
        const off = Math.abs(angdiff(Math.atan2(dy, dx), angle));
        if (off > 1.4 || !blastLineClear(p.x, p.y, t.x, t.y)) continue;
        const cost = dd * (t.r < 20 ? 0.75 : 1.3) + off * 90;
        if (cost < score) {
          score = cost;
          best = t;
        }
      }
      if (best) {
        p.relocks++;
        p.seekerTarget = best;
        p.targetId = best.id;
        wingUpgradeStats.reacquired++;
      }
      return best;
    }
    function updateGuidedMissiles() {
      for (const p of rounds) {
        if (!p.guided || p._gone || p._intercepted) continue;
        if (p.veyraDisc) {
          const t2 = p.seekerTarget;
          const turn = projectileTargetValid(p, t2) ? Veyra.guide(p, t2, DT) : null;
          if (turn) {
            changeFlight(p, turn.vx, turn.vy, "Veyra lens convergence");
            p.seekerAngle = turn.angle;
          }
          continue;
        }
        if (!p.improvedSeeker) {
          updatePriorSeekerRound(p);
          continue;
        }
        let t = p.seekerTarget, valid = projectileTargetValid(p, t);
        if (!valid && p.age < 4.8 / (battlePacing ? Pacing.shotFactor("seeker") : 1)) {
          t = reacquireSeeker(p) || t;
          valid = projectileTargetValid(p, t);
        }
        if (p.age > 0.055 && p.age < 5.8 / (battlePacing ? Pacing.shotFactor("seeker") : 1)) {
          let desired = Math.atan2(p.vy, p.vx), delta = 0;
          const speed = Math.hypot(p.vx, p.vy), dd = valid ? Math.hypot(t.x - p.x, t.y - p.y) : Infinity;
          if (valid) {
            const target = predictivePoint(p, t, Math.max(pacedShotSpeed(310, "seeker"), speed), Math.min(1.5, dd / pacedShotSpeed(310, "seeker")));
            desired = Math.atan2(target.y - p.y, target.x - p.x);
            delta = angdiff(desired, Math.atan2(p.vy, p.vx));
          }
          const desiredSpeed = pacedShotSpeed(valid && dd < 190 && Math.abs(delta) > 0.7 ? 330 : AERO_KIT.missileSpeed, "seeker");
          const nextSpeed = speed + clamp(desiredSpeed - speed, -pacedShotSpeed(370, "seeker") * DT, pacedShotSpeed(310, "seeker") * DT), angle = Math.atan2(p.vy, p.vx) + clamp(delta, -AERO_KIT.missileTurn * DT, AERO_KIT.missileTurn * DT);
          changeFlight(p, Math.cos(angle) * nextSpeed, Math.sin(angle) * nextSpeed, "guided seeker thrust");
          p.seekerAngle = angle;
          flightStats.guidanceTurns++;
        }
        if (p.pathTick++ % 3 === 0) {
          p.path.push({ x: p.x, y: p.y });
          if (p.path.length > 14) p.path.shift();
        }
      }
    }
    function seekerProximity(p, ex, ey, elapsed, left) {
      if (!p.improvedSeeker || p.age < 0.14 || p.fuzed) return null;
      const t = p.seekerTarget;
      if (!projectileTargetValid(p, t) || t.r >= 20) return null;
      const x0 = t.px + (t.x - t.px) * (elapsed / DT), y0 = t.py + (t.y - t.py) * (elapsed / DT), x1 = t.px + (t.x - t.px) * ((elapsed + left) / DT), y1 = t.py + (t.y - t.py) * ((elapsed + left) / DT);
      const rx = p.x - x0, ry = p.y - y0, dx = ex - x1 - rx, dy = ey - y1 - ry, v2 = dx * dx + dy * dy;
      if (v2 < 1e-12) return null;
      const closest = -(rx * dx + ry * dy) / v2;
      if (closest < 0 || closest >= 1) return null;
      const hit = closest;
      if (Math.hypot(rx + dx * hit, ry + dy * hit) > t.r + p.r + 5) return null;
      const x = p.x + (ex - p.x) * hit, y = p.y + (ey - p.y) * hit;
      if (!blastLineClear(x, y, x0 + (x1 - x0) * hit, y0 + (y1 - y0) * hit)) return null;
      return { t: hit, target: t };
    }
    function updateInterceptorArsenals() {
      if (!fighterBalance.enabled) return priorInterceptorArsenals();
      for (const s of ships) {
        const a = s.interceptor;
        if (blasterFighter(s) || !a || !s.alive) continue;
        a.missileTimer = Math.max(0, a.missileTimer - DT);
        a.salvoTimer = Math.max(0, a.salvoTimer - DT);
        const power = fighterPower(s), mount = s.model.guns[0], functional = mount && mount.n && s.systems.turrets[0] >= 0.18 && s.systems.weapons > 0.12 && power > 0.12;
        if (!functional && !a.disabled) flightStats.disabled++;
        a.disabled = !functional;
        if (!functional && a.refitBudget !== void 0) a.refitBudget = 0;
        if (!interceptorEnabled || !functional || s.transit || s.warp > 0 || s.retreating || labMode && !humanTrial && !combatRange) {
          if (a.state === "firing") {
            a.state = "cooling";
            a.timer = AERO_KIT.cool;
          }
          a.visual = null;
          a.lock = 0;
          a.salvo = 0;
          if (a.state === "cooling") {
            a.timer = Math.max(0, a.timer - DT);
            if (!a.timer) a.state = "ready";
          }
          continue;
        }
        const t = s.target, valid = t && t.alive && !t.transit && t.warp <= 0 && t.team !== s.team;
        const dd = valid ? Math.hypot(t.x - s.x, t.y - s.y) : Infinity;
        const aim = valid ? Math.atan2(t.y - s.y, t.x - s.x) : s.angle, cone = Math.abs(angdiff(aim, s.angle));
        if (a.state === "cooling") {
          a.timer = Math.max(0, a.timer - DT);
          if (a.timer <= 0) a.state = "ready";
        }
        if (a.state === "ready" && valid && dd < AERO_KIT.range + Math.min(t.r * 0.65, 90) && dd > t.r + s.r + 8 && cone < 0.24) {
          a.state = "firing";
          a.timer = AERO_KIT.on;
          a.energy = 0;
          a.pulseUntil = sim;
          a.visual = null;
          flightStats.bursts++;
        }
        if (a.state === "firing") {
          const duration = Math.min(DT, a.timer);
          a.timer = Math.max(0, a.timer - duration);
          a.energy += AERO_KIT.dps * power * duration;
          if (sim >= a.pulseUntil || a.timer <= 1e-8) {
            const angle = s.angle + (valid ? clamp(angdiff(aim, s.angle), -0.22, 0.22) : 0);
            traceInterceptorBeam(s, angle, a.energy);
            a.energy = 0;
            a.pulseUntil = sim + 0.075;
            s.lastShot = sim;
          }
          if (a.timer <= 1e-8) {
            a.state = "cooling";
            a.timer = AERO_KIT.cool;
          }
        }
        if (a.salvo > 0 && a.salvoTimer <= 0) {
          const target = shipsById.get(a.lockedId);
          if (launchSeeker(s, target)) {
            a.salvo--;
            a.salvoTimer = 0.17;
          } else {
            a.salvo = 0;
            a.missileTimer = Math.min(a.missileTimer, 0.55);
          }
        }
        if (!a.salvo) {
          if (valid && dd < AERO_KIT.seekerRange && dd > 55 && cone < 1.02 && !lineBlocked(s.x, s.y, t.x, t.y, 1)) {
            if (a.lockedId !== t.id) {
              a.lockedId = t.id;
              a.lock = 0;
            }
            a.lock = Math.min(AERO_KIT.lock, a.lock + DT);
            if (a.lock >= AERO_KIT.lock && a.missileTimer <= 0) {
              a.salvo = 2;
              a.salvoTimer = 0;
              a.missileTimer = AERO_KIT.missileCooldown;
              a.lock = 0;
            }
          } else {
            a.lock = Math.max(0, a.lock - DT * 1.2);
            if (!valid) a.lockedId = 0;
          }
        }
      }
    }
    function validDroneHost(s) {
      return !!(s && isDroneTender(s) && !s.transit && s.warp <= 0 && !s.retreating && s.systems.core > 0.18 && s.systems.hangar > 0.16);
    }
    function ramTarget(host2, p = null) {
      let best = null, score = Infinity, center = p || host2;
      for (const t of sg.near(center.x, center.y, RAM_DRONE.range + MAX_R, [])) {
        if (!t.alive || t.team === (host2?.team ?? p?.team) || t.transit || t.warp > 0 || systemOf(t) !== (p?.systemId ?? systemOf(host2))) continue;
        const d = Math.hypot(t.x - center.x, t.y - center.y);
        if (d > RAM_DRONE.range + t.r) continue;
        const value = d * (t.r < 20 ? 0.7 : 1.1) + (t._ramClaimTick === tick ? t._ramClaims || 0 : 0) * 120;
        if (value < score) {
          score = value;
          best = t;
        }
      }
      if (best) {
        if (best._ramClaimTick !== tick) {
          best._ramClaimTick = tick;
          best._ramClaims = 0;
        }
        best._ramClaims = (best._ramClaims || 0) + 1;
      }
      return best;
    }
    function launchRamDrone(host2, target) {
      const routedCommand = routeSimulationAction("launchRamDrone", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(() => launchRamDrone(host2, target));
        return null;
      }
      if (!validDroneHost(host2) || !target?.alive || target.transit || target.warp > 0 || target.team === host2.team || systemOf(target) !== systemOf(host2)) return null;
      const live = ramDrones.filter((p2) => !p2._gone && !p2._intercepted && p2.source === host2.id).length, slots = host2.type === "fighter" ? 1 : 6;
      if (live >= slots || Math.hypot(host2.x - target.x, host2.y - target.y) > RAM_DRONE.range + host2.r + target.r) return null;
      const dir = Math.atan2(target.y - host2.y, target.x - host2.x), co = Math.cos(host2.angle), si = Math.sin(host2.angle), side = droneSerial % 2 ? 1 : -1;
      const x = host2.type === "fighter" ? host2.x + co * (host2.r + 16) - si * side * 3 : host2.x + Math.cos(dir) * (host2.r + 18), y = host2.type === "fighter" ? host2.y + si * (host2.r + 16) + co * side * 3 : host2.y + Math.sin(dir) * (host2.r + 18);
      if (!clearAt(x, y, 3, true) || !blastLineClear(x, y, target.x, target.y)) return null;
      const launch = projectileLaunchFrame(host2, x, y), speed = pacedShotSpeed(host2.type === "fighter" ? 80 : 70, "ramdrone"), vx = (launch ? launch.vx : host2.vx) + Math.cos(dir) * speed, vy = (launch ? launch.vy : host2.vy) + Math.sin(dir) * speed;
      const p = pooledRound({ x, y, px: x, py: y, vx, vy, ivx: vx, ivy: vy, team: host2.team, source: host2.id, factionKey: host2.factionKey, systemId: systemOf(host2), originSystemId: systemOf(host2), noWarp: true, warp: 0, transit: null, complement: 0, damage: RAM_DRONE.damage, r: 2.85, kind: "ramdrone", color: "#bedeee", weapon: RAM_AMMO, blastRadius: 46, age: 0, fuse: Infinity, maxAge: RAM_DRONE.lifetime / (battlePacing ? Pacing.shotFactor("ramdrone") : 1), ramDrone: { id: ++droneSerial, blocks: [RAM_DRONE.coreHP, RAM_DRONE.driveHP], angle: dir, target, scan: 0, committed: false }, _pdHP: RAM_DRONE.coreHP + RAM_DRONE.driveHP });
      initRound(p);
      rounds.push(p);
      recordProjectileRecoil(launch, p);
      applyProjectileRecoil(host2, launch);
      ramDrones.push(p);
      wingUpgradeStats.dronesLaunched++;
      return p;
    }
    function updateRamDrones() {
      if (fighterBalance.drones) {
        for (const s of ships) {
          if (!validDroneHost(s) || labMode && !humanTrial && !combatRange) continue;
          s._ramReload = Math.max(0, (s._ramReload ?? 1.7 + s.id % 9 * 0.27) - DT);
          if (s._ramReload > 0) continue;
          const t = ramTarget(s);
          if (!t) {
            s._ramReload = 0.65;
            continue;
          }
          const p = launchRamDrone(s, t);
          s._ramReload = p ? s.type === "fighter" ? RAM_DRONE.reload : 4.6 : 0.45;
        }
      }
      for (let i = ramDrones.length - 1; i >= 0; i--) {
        const p = ramDrones[i], d = p.ramDrone;
        if (p._gone || p._intercepted) {
          ramDrones.splice(i, 1);
          continue;
        }
        if (p.age >= p.maxAge) {
          endRamDrone(p, "expired");
          ramDrones.splice(i, 1);
          continue;
        }
        if (d.blocks[0] <= 0) {
          endRamDrone(p, "shot");
          ramDrones.splice(i, 1);
          continue;
        }
        p.warp = 0;
        p.transit = null;
        p.systemId = p.originSystemId ?? p.systemId;
        if (!labMode && !insideDroneSystem(p.x + p.vx * DT, p.y + p.vy * DT, p.systemId)) {
          endRamDrone(p, "expired");
          ramDrones.splice(i, 1);
          continue;
        }
        d.scan -= DT;
        if (!projectileTargetValid(p, d.target) && d.scan <= 0) {
          d.target = ramTarget(null, p);
          d.scan = 0.3;
        }
        if (d.blocks[1] > 0) {
          const valid = projectileTargetValid(p, d.target);
          let delta = 0;
          if (valid) {
            const goal = predictivePoint(p, d.target, Math.max(pacedShotSpeed(180, "ramdrone"), Math.hypot(p.vx, p.vy)), 1.1);
            delta = angdiff(Math.atan2(goal.y - p.y, goal.x - p.x), Math.atan2(p.vy, p.vx));
          }
          const angle = Math.atan2(p.vy, p.vx) + clamp(delta, -RAM_DRONE.turn * DT, RAM_DRONE.turn * DT), wanted = pacedShotSpeed(d.manual && !valid ? 0 : valid && Math.abs(delta) > 1 && Math.hypot(d.target.x - p.x, d.target.y - p.y) < 160 ? 190 : RAM_DRONE.speed, "ramdrone");
          const speed = Math.hypot(p.vx, p.vy) + clamp(wanted - Math.hypot(p.vx, p.vy), -pacedShotSpeed(220, "ramdrone") * DT, pacedShotSpeed(RAM_DRONE.acceleration, "ramdrone") * DT);
          changeFlight(p, Math.cos(angle) * speed, Math.sin(angle) * speed, "ram drone thrust");
          d.angle = angle;
        }
        p._ramTick = tick;
        p._ramX = p.x;
        p._ramY = p.y;
        p._ramVx = p.vx;
        p._ramVy = p.vy;
      }
      ramDroneGrid.build(ramDrones.filter((p) => !p._gone && !p._intercepted));
    }
    function droneChips(p, index) {
      if (chips.length >= 1600) return;
      const d = p.ramDrone, side = RAM_DRONE.block, co = Math.cos(d.angle), si = Math.sin(d.angle), offset = (index === 0 ? 0.5 : -0.5) * side;
      chips.push({ x: p.x + co * offset, y: p.y + si * offset, px: p.x, py: p.y, vx: p.vx * 0.5 - si * (index ? 9 : -9), vy: p.vy * 0.5 + co * (index ? 9 : -9), angle: d.angle, w: index ? 0.9 : -0.9, size: side, life: Math.min(4, debrisCleanup.seconds), max: 4, debrisAge: 0, team: 0, mat: index ? VX.ENGINE : VX.FRAME, hot: 0.4, r: side * 0.7 });
    }
    function endRamDrone(p, cause) {
      if (p._gone || p._intercepted) return;
      p._gone = true;
      if (cause === "shot") wingUpgradeStats.dronesShotDown++;
      if (cause === "expired") wingUpgradeStats.dronesExpired++;
      for (let i = 0; i < 2; i++) if (p.ramDrone.blocks[i] > 0) droneChips(p, i);
      combatEffect("spark", p.x, p.y, cause === "impact" ? 10 : 4, "#b6d9e2");
    }
    function damageDrone(p, energy, x, y, blockIndex = null) {
      if (p._gone || p._intercepted || !p.ramDrone) return;
      const d = p.ramDrone, co = Math.cos(d.angle), si = Math.sin(d.angle), local = (x - p.x) * co + (y - p.y) * si;
      let i = blockIndex ?? (local >= 0 ? 0 : 1);
      if (d.blocks[i] <= 0) i = 1 - i;
      const prior = d.blocks[i];
      d.blocks[i] = Math.max(0, prior - energy);
      p._pdHP = d.blocks[0] + d.blocks[1];
      if (prior > 0 && d.blocks[i] <= 0) {
        droneChips(p, i);
        if (i === 1) wingUpgradeStats.drivesLost++;
      }
      if (d.blocks[0] <= 0) {
        endRamDrone(p, "shot");
        p._intercepted = true;
      }
    }
    function droneBlockContact(p, ex, ey, elapsed, left) {
      if (p.ramDrone) return null;
      let result = null, best = 1.000001;
      for (const drone of ramDroneGrid.near((p.x + ex) / 2, (p.y + ey) / 2, Math.hypot(ex - p.x, ey - p.y) / 2 + 24, droneContactScratch)) {
        if (drone.team === p.team || drone._gone || drone._intercepted || drone._ramTick !== tick) continue;
        const d = drone.ramDrone, co = Math.cos(d.angle), si = Math.sin(d.angle), x = drone._ramX + drone._ramVx * elapsed, y = drone._ramY + drone._ramVy * elapsed, xe = x + drone._ramVx * left, ye = y + drone._ramVy * left;
        const ax = (p.x - x) * co + (p.y - y) * si, ay = -(p.x - x) * si + (p.y - y) * co, bx = (ex - xe) * co + (ey - ye) * si, by = -(ex - xe) * si + (ey - ye) * co, sz = RAM_DRONE.block, r = p.r || 1;
        for (let i = 0; i < 2; i++) {
          if (d.blocks[i] <= 0) continue;
          const lo = i === 0 ? 0 : -sz, hi = i === 0 ? sz : 0;
          const h = slabTrace(ax, ay, bx, by, lo - r, -sz * 0.5 - r, hi + r, sz * 0.5 + r);
          if (h && h.t < best) {
            best = h.t;
            result = { t: h.t, drone, index: i };
          }
        }
      }
      return result;
    }
    function recordRamImpact(p) {
      if (p.ramDrone.committed) return;
      p.ramDrone.committed = true;
      wingUpgradeStats.droneImpacts++;
      for (let i = 0; i < 2; i++) if (p.ramDrone.blocks[i] > 0) droneChips(p, i);
      combatEffect("shock", p.x, p.y, 22, "#e9ce91");
    }
    function updateWingUpgradeHUD() {
      if (!$("wingBalanceStats")) return;
      updateDronePlacementHUD();
      updateBiterHUD();
      $("wingBalanceStats").textContent = wingUpgradeStats.seekerHits + " direct / " + wingUpgradeStats.proximityBursts + " proximity hits \xB7 " + wingUpgradeStats.reacquired + " relocks\n" + wingUpgradeStats.dronesLaunched + " drones \xB7 " + wingUpgradeStats.droneImpacts + " impacts \xB7 " + wingUpgradeStats.dronesShotDown + " shot down";
      const selectedShip = [...selected].map((id2) => shipsById.get(id2)).find((s) => s?.team === 0 && s?.alive);
      $("launchRamDrones").disabled = arenaCompleted() || !validDroneHost(selectedShip);
      const dtOpt = $("shiptype").querySelector('[value="dronetender"]');
      if (dtOpt) dtOpt.disabled = deployTeam !== 0;
      if ($("focusTender")) $("focusTender").disabled = ships.filter(isDroneTender).length === 0;
    }
    function dispatchSelectedDrones() {
      const routedCommand = routeSimulationAction("dispatchSelectedDrones", arguments);
      if (routedCommand) return routedCommand;
      if (arenaCompleted()) return;
      if (shouldDeferGameAction()) {
        deferGameAction(dispatchSelectedDrones);
        return;
      }
      let launched2 = 0;
      for (const id2 of selected) {
        const s = shipsById.get(id2);
        if (!validDroneHost(s)) continue;
        const t = ramTarget(s);
        if (t && launchRamDrone(s, t)) launched2++;
      }
      notice(launched2 ? launched2 + " uncrewed ram drone" + (launched2 === 1 ? "" : "s") + " launched." : "Select a Drone Tender near enemy ships. Tenders keep six drones ready; fighters no longer carry them.");
      updateWingUpgradeHUD();
    }
    function applyWingOption(name, value) {
      const routedCommand = routeSimulationAction("applyWingOption", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(() => applyWingOption(name, value));
        return;
      }
      fighterBalance[name] = !!value;
      if (name === "enabled") {
        for (const s of ships) if (s.interceptor) {
          s.interceptor.state = "ready";
          s.interceptor.timer = 0;
          s.interceptor.energy = 0;
          s.interceptor.visual = null;
          s.interceptor.lock = 0;
          s.interceptor.salvo = 0;
        }
      }
      updateHUD();
    }
    const dronePlacement = { focus: true, locators: true, lastIds: [] };
    function noWarpUnit(s) {
      return !s || s.noWarp === true || !!s.biter || !!s.ramDrone || s.type === "ramdrone" || s.kind === "ramdrone";
    }
    function insideDroneSystem(x, y, system) {
      const g = SYSTEMS[system];
      return !!g && Math.hypot(x - g.x, y - g.y) <= g.r - 90;
    }
    function clearDroneAt(x, y, system) {
      if (!insideDroneSystem(x, y, system) || !clearAt(x, y, 3, true)) return false;
      for (const q of ramDrones) if (!q._gone && !q._intercepted && (q.x - x) ** 2 + (q.y - y) ** 2 < 81) return false;
      return true;
    }
    function spawnRamDroneAt(x, y, system, team = 0) {
      if (arenaPlacementBlocked()) return null;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !clearDroneAt(x, y, system)) return null;
      const number = ++droneSerial, p = pooledRound({ x, y, px: x, py: y, vx: 0, vy: 0, ivx: 0, ivy: 0, team, source: -2e6 - number, factionKey: factionChoice[team], systemId: system, originSystemId: system, noWarp: true, warp: 0, transit: null, complement: 0, damage: RAM_DRONE.damage, r: 2.85, kind: "ramdrone", color: "#bedeee", weapon: RAM_AMMO, blastRadius: 46, age: 0, fuse: Infinity, maxAge: RAM_DRONE.lifetime / (battlePacing ? Pacing.shotFactor("ramdrone") : 1), ramDrone: { id: number, blocks: [RAM_DRONE.coreHP, RAM_DRONE.driveHP], angle: 0, target: null, scan: 0, committed: false, manual: true }, _pdHP: RAM_DRONE.coreHP + RAM_DRONE.driveHP });
      p.ramDrone.target = ramTarget(null, p);
      if (p.ramDrone.target) {
        p.ramDrone.angle = Math.atan2(p.ramDrone.target.y - y, p.ramDrone.target.x - x);
        p.vx = p.ivx = Math.cos(p.ramDrone.angle) * 70;
        p.vy = p.ivy = Math.sin(p.ramDrone.angle) * 70;
      }
      initRound(p);
      rounds.push(p);
      ramDrones.push(p);
      wingUpgradeStats.dronesLaunched++;
      return p;
    }
    function placeRamDrones(n, x, y, team = 0) {
      const routedCommand = routeSimulationAction("placeRamDrones", arguments);
      if (routedCommand) return routedCommand;
      if (arenaPlacementBlocked()) return [];
      if (!factionCanDeploy(team, "ramdrone")) {
        notice("This faction defends with its own pilots. Choose another defender to place ram drones.");
        return [];
      }
      if (shouldDeferGameAction()) {
        deferGameAction(() => placeRamDrones(n, x, y, team));
        return [];
      }
      const count = clamp(Math.round(Number(n)) || 1, 1, 50), system = nearestSystem(x, y), created = [];
      if (!Number.isFinite(x) || !Number.isFinite(y) || !insideDroneSystem(x, y, system)) {
        notice("Place drones inside Sol, Alpha Centauri, or Nidus. Drones cannot travel between systems.");
        return created;
      }
      for (let i = 0; i < count; i++) {
        let point = null;
        const a = i * 2.399963, rr = Math.sqrt(i) * 14, bx = x + Math.cos(a) * rr, by = y + Math.sin(a) * rr;
        for (let attempt = 0; attempt < 81; attempt++) {
          const r = attempt ? Math.sqrt(attempt) * 18 : 0, t = attempt * 2.399963 + i * 0.37, qx = bx + Math.cos(t) * r, qy = by + Math.sin(t) * r;
          if (clearDroneAt(qx, qy, system)) {
            point = { x: qx, y: qy };
            break;
          }
        }
        if (point) {
          const p = spawnRamDroneAt(point.x, point.y, system, team);
          if (p) created.push(p);
        }
      }
      dronePlacement.lastIds = created.map((p) => p.ramDrone.id);
      ramDroneGrid.build(ramDrones.filter((p) => !p._gone && !p._intercepted));
      if (created.length) {
        if (dronePlacement.focus) focusRamDrones();
        notice(created.length + " / " + count + " human ram drones placed \u2014 sublight only, " + Math.round(RAM_DRONE.lifetime / (battlePacing ? Pacing.shotFactor("ramdrone") : 1) * 10) / 10 + " simulated seconds. " + (paused ? "Resume to activate them." : "They acquire local enemy targets."));
      } else notice("No clear drone deployment space nearby. Choose empty space away from hulls and asteroids.");
      updateWingUpgradeHUD();
      return created;
    }
    function focusRamDrones() {
      const live = ramDrones.filter((p) => !p._gone && !p._intercepted);
      if (!live.length) {
        notice("No active drones. Place drones, or bring a Drone Tender near enemy ships.");
        return;
      }
      const marked = live.filter((p) => dronePlacement.lastIds.includes(p.ramDrone.id));
      const anchor = (marked.length ? marked : live).at(-1), group = (marked.length ? marked : live).filter((p) => p.systemId === anchor.systemId && Math.hypot(p.x - anchor.x, p.y - anchor.y) < 2200);
      const center = group.reduce((q, p) => ({ x: q.x + p.x / group.length, y: q.y + p.y / group.length }), { x: 0, y: 0 });
      manualCamera();
      camera.x = camera.tx = center.x;
      camera.y = camera.ty = center.y;
      camera.z = camera.tz = clamp(Math.max(camera.z, 1.6 / base), 0.55, 1024);
      syncZoom();
      updateHUD();
    }
    function updateDronePlacementHUD() {
      if (!$("droneActiveCount")) return;
      const live = ramDrones.filter((p) => !p._gone && !p._intercepted);
      $("droneActiveCount").textContent = live.length + " ACTIVE \xB7 " + live.filter((p) => p.ramDrone.manual).length + " MANUALLY PLACED \xB7 " + ships.filter(isDroneTender).length + " TENDERS \xB7 NO WARP";
      $("focusRamDrones").disabled = live.length === 0;
    }
    const BITER = { block: 1.65, hp: 1, damage: 19, speed: 272, accel: 225, turn: 3.6, range: 2450, life: 18, burst: 48, cycle: 5.6, broodTime: 1.2 };
    const BITER_AMMO = { label: "Biter impact", kind: "biter", color: "#bddd7c", shield: 1, penetration: 0, ricochet: false, shards: 0 };
    const biterOptions = { enabled: true };
    const biterStats = { hatched: 0, waves: 0, impacts: 0, shotDown: 0, expired: 0, collisions: 0, broodships: 0 };
    let biters = [];
    let biterSerial = 0;
    let biterTrial = false;
    let biterEpoch = 0;
    class BiterSpatialGrid extends Grid {
      constructor(cell) {
        super(cell);
        this.rows = /* @__PURE__ */ new Map();
        this.rowKeys = [];
        this.liveCount = 0;
        this.minX = Infinity;
        this.maxX = -Infinity;
        this.minY = Infinity;
        this.maxY = -Infinity;
      }
      build(items) {
        super.build(items);
        this.rows.clear();
        this.rowKeys.length = 0;
        this.liveCount = 0;
        this.minX = this.minY = Infinity;
        this.maxX = this.maxY = -Infinity;
        for (const bucket of this.active) {
          if (!bucket.length) continue;
          const q = bucket[0], ix = Math.floor(q.x / this.cell), iy = Math.floor(q.y / this.cell);
          if (!Number.isFinite(ix) || !Number.isFinite(iy)) continue;
          let row = this.rows.get(iy);
          if (!row) {
            row = [];
            this.rows.set(iy, row);
            this.rowKeys.push(iy);
          }
          row.push({ x: ix, bucket });
          this.liveCount += bucket.length;
          this.minX = Math.min(this.minX, ix);
          this.maxX = Math.max(this.maxX, ix);
          this.minY = Math.min(this.minY, iy);
          this.maxY = Math.max(this.maxY, iy);
        }
        this.rowKeys.sort((a, b) => a - b);
        for (const row of this.rows.values()) row.sort((a, b) => a.x - b.x);
        if (this.cells.size > Math.max(256, this.active.length * 4)) {
          const live = /* @__PURE__ */ new Map();
          for (const y of this.rowKeys) for (const q of this.rows.get(y)) live.set(this.key(q.x, y), q.bucket);
          this.cells = live;
        }
      }
      near(x, y, r, out = []) {
        out.length = 0;
        if (!this.liveCount || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(r) || r < 0) return out;
        const c = this.cell, x0 = Math.max(this.minX, Math.floor((x - r) / c)), x1 = Math.min(this.maxX, Math.floor((x + r) / c)), y0 = Math.max(this.minY, Math.floor((y - r) / c)), y1 = Math.min(this.maxY, Math.floor((y + r) / c));
        if (x0 > x1 || y0 > y1) return out;
        if ((x1 - x0 + 1) * (y1 - y0 + 1) <= 24) {
          for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) {
            const b = this.cells.get(this.key(ix, iy));
            if (b) for (const q of b) out.push(q);
          }
          return out;
        }
        for (const iy of this.rowKeys) {
          if (iy < y0) continue;
          if (iy > y1) break;
          for (const q of this.rows.get(iy)) {
            if (q.x < x0) continue;
            if (q.x > x1) break;
            for (const item of q.bucket) out.push(item);
          }
        }
        return out;
      }
    }
    const biterGrid = new BiterSpatialGrid(96);
    const biterClaims = /* @__PURE__ */ new Map();
    const biterNear = [];
    const biterGridItems = [];
    const biterTargetScratch = [];
    const biterShipScratch = [];
    const biterRockScratch = [];
    function rebuildBiterGrid() {
      biterGridItems.length = 0;
      for (const p of biters) if (!p._gone && !p._intercepted) biterGridItems.push(p);
      biterGrid.build(biterGridItems);
    }
    const biterSeparationGrid = new BiterSpatialGrid(12);
    const biterFlocks = /* @__PURE__ */ new Map();
    const biterSeparationNear = [];
    let biterDenseSteering = false;
    function biterReferenceOrder(a, b) {
      return a._biterCellY - b._biterCellY || a._biterCellX - b._biterCellX || a._biterOrder - b._biterOrder;
    }
    function indexBiterSteering() {
      biterDenseSteering = biterGrid.active.some((bucket) => bucket.length >= 192);
      biterFlocks.clear();
      if (!biterDenseSteering) {
        biterSeparationGrid.build([]);
        return;
      }
      for (let i = 0; i < biterGridItems.length; i++) {
        const p = biterGridItems[i];
        p._biterOrder = i;
        p._biterCellX = Math.floor(p.x / 96);
        p._biterCellY = Math.floor(p.y / 96);
        let flock = biterFlocks.get(p.biter.flock);
        if (!flock) {
          flock = [];
          biterFlocks.set(p.biter.flock, flock);
        }
        flock.push(p);
      }
      biterSeparationGrid.build(biterGridItems);
      for (const flock of biterFlocks.values()) flock.sort(biterReferenceOrder);
    }
    function resetBiters() {
      biters = [];
      savedSpecialistRoundRegistries = null;
      biterSeparationGrid.build([]);
      biterFlocks.clear();
      biterDenseSteering = false;
      biterGridItems.length = 0;
      biterGrid.build([]);
      biterClaims.clear();
      biterSerial = 0;
      biterTrial = false;
      biterEpoch++;
      for (const k of Object.keys(biterStats)) biterStats[k] = 0;
    }
    function isBiterBroodship(s) {
      return !!(s && s.alive && s.biterBroodship && s.type === "carrier" && s.factionKey === "xenohive" && shipsById.get(s.id) === s);
    }
    function broodSupport(model) {
      if (model.biterHatches) return model.biterHatches;
      const pods = [{ cells: [], healthTotal: 0, x: 0, y: 0 }, { cells: [], healthTotal: 0, x: 0, y: 0 }];
      for (let i = 0; i < model.mat.length; i++) if (model.mat[i] && model.role[i] === 6) {
        const col = i % model.plane, y = (Math.floor(col / model.nx) + 0.5 - model.ny / 2) * model.cs, x = (col % model.nx + 0.5 - model.nx / 2) * model.cs, p = pods[y < 0 ? 0 : 1];
        p.cells.push(i);
        p.healthTotal += model.hp[i];
        p.x += x;
        p.y += y;
      }
      for (const p of pods) {
        p.x /= p.cells.length || 1;
        p.y /= p.cells.length || 1;
      }
      model.biterHatches = pods.filter((p) => p.cells.length);
      return model.biterHatches;
    }
    function spawnBiterBroodship(team, x, y, warp = false, group = null) {
      const routedCommand = routeSimulationAction("spawnBiterBroodship", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(() => spawnBiterBroodship(team, x, y, warp, group));
        return null;
      }
      if (factionChoice[team] !== "xenohive" || !Number.isFinite(x) || !Number.isFinite(y)) return null;
      const s = spawn(team, "carrier", x, y, false, group);
      if (!s) return null;
      s.biterBroodship = true;
      s.variant = "biterbroodship";
      s.d = { ...s.d, label: "Biter Broodship" };
      s.vesselName = "BROODSHIP \xB7 " + s.vesselName.replace(/^SWARM /, "");
      s.brood = { next: sim + 1.5, pending: 0, emit: 0, wave: 0, target: null, scan: 0, live: 0, hatched: 0, hatches: broodSupport(s.model), epoch: biterEpoch, ports: 0 };
      s.hangar.length = 0;
      rosterRevision++;
      biterStats.broodships++;
      return s;
    }
    function hatchOnline(s) {
      return isBiterBroodship(s) && !s.transit && s.warp <= 0 && !s.retreating && s.systems.core > 0.18 && s.systems.hangar > 0.16 && sim >= (s.godJammedUntil || 0) && s.brood?.hatches.some((m) => mountIntegrity(s, m) > 0.22);
    }
    function biterTargetValid(p, t) {
      return !!(t && t.alive && Number.isFinite(t.x) && Number.isFinite(t.y) && Number.isFinite(t.vx) && Number.isFinite(t.vy) && t.team !== p.team && !t.transit && t.warp <= 0 && systemOf(t) === p.systemId);
    }
    function pickBiterTarget(center, range = BITER.range) {
      let best = null, bestScore = Infinity;
      const sys = center.systemId ?? systemOf(center);
      for (const t of tactical.near(center.x, center.y, range + MAX_R, biterTargetScratch)) {
        if (!t.alive || t.team === center.team || t.transit || t.warp > 0 || systemOf(t) !== sys) continue;
        const d = Math.hypot(center.x - t.x, center.y - t.y);
        if (d > range + t.r) continue;
        const claim = biterClaims.get(t.id) || 0, w = t.type === "fighter" ? 0.55 : t.type === "bomber" ? 0.67 : 1.05, value = d * w + claim * (t.r < 20 ? 62 : 9);
        if (value < bestScore) {
          bestScore = value;
          best = t;
        }
      }
      return best;
    }
    function hatchBiter(host2, target) {
      if (!hatchOnline(host2) || !biterTargetValid({ systemId: systemOf(host2), team: host2.team }, target)) return null;
      const k = ++biterSerial, wave = host2.brood.wave, lane = k % 6 - 2.5, dir = Math.atan2(target.y - host2.y, target.x - host2.x);
      let x, y, found = false, angle = dir;
      for (let j = 0; j < 6; j++) {
        angle = dir + lane * 0.155 + (j % 2 ? 1 : -1) * j * 0.19;
        const r = host2.r + 14 + k % 5 * 4;
        x = host2.x + Math.cos(angle) * r;
        y = host2.y + Math.sin(angle) * r;
        if (insideDroneSystem(x, y, systemOf(host2)) && clearAt(x, y, BITER.block * 0.72, true)) {
          found = true;
          break;
        }
      }
      if (!found) return null;
      const launch = projectileLaunchFrame(host2, x, y), speed = 96, vx = (launch ? launch.vx : host2.vx) + Math.cos(angle) * speed, vy = (launch ? launch.vy : host2.vy) + Math.sin(angle) * speed;
      const p = pooledRound({
        x,
        y,
        px: x,
        py: y,
        vx,
        vy,
        ivx: vx,
        ivy: vy,
        team: host2.team,
        source: host2.id,
        factionKey: "xenohive",
        systemId: systemOf(host2),
        originSystemId: systemOf(host2),
        noWarp: true,
        warp: 0,
        transit: null,
        complement: 0,
        damage: BITER.damage,
        r: BITER.block * 0.71,
        kind: "biter",
        color: "#c9df90",
        weapon: BITER_AMMO,
        blastRadius: 9,
        age: 0,
        fuse: Infinity,
        maxAge: BITER.life,
        _pdHP: 1,
        biter: { id: k, hp: 1, blocks: [1], angle, target, scan: 0.22 + k % 6 * 0.035, lane, wave, flock: host2.id + ":" + wave, committed: false, ended: false, epoch: biterEpoch }
      });
      initRound(p);
      rounds.push(p);
      recordProjectileRecoil(launch, p);
      applyProjectileRecoil(host2, launch);
      biters.push(p);
      host2.brood.live++;
      host2.brood.hatched++;
      biterStats.hatched++;
      biterClaims.set(target.id, (biterClaims.get(target.id) || 0) + 1);
      return p;
    }
    function endBiter(p, cause = "shot") {
      const b = p?.biter;
      if (!b || b.ended) return false;
      b.ended = true;
      b.hp = 0;
      b.blocks[0] = 0;
      p._gone = true;
      p._pdHP = 0;
      if (cause === "shot") {
        p._intercepted = true;
        biterStats.shotDown++;
      } else if (cause === "impact") {
        b.committed = true;
        biterStats.impacts++;
      } else if (cause === "expired") biterStats.expired++;
      else biterStats.collisions++;
      const host2 = shipsById.get(p.source);
      if (host2?.brood && host2.brood.epoch === b.epoch) host2.brood.live = Math.max(0, host2.brood.live - 1);
      if (cause !== "expired" && (b.id % 3 === 0 || cause === "impact")) combatEffect(cause === "impact" ? "shock" : "spark", p.x, p.y, cause === "impact" ? 7 : 3, "#b8d77d");
      return true;
    }
    function damageBiter(p, energy) {
      return energy > 0 && Number.isFinite(energy) ? endBiter(p, "shot") : false;
    }
    function biterBlockContact(p, ex, ey, elapsed = 0, left = DT, beam = false) {
      if (!biters.length) return null;
      let best = 1.000001, out = null;
      const reach = Math.hypot(ex - p.x, ey - p.y) / 2 + 12;
      for (const b of biterGrid.near((p.x + ex) / 2, (p.y + ey) / 2, reach, biterContactScratch)) {
        if (b.team === p.team || b._gone || b._intercepted || b.biter.hp <= 0) continue;
        const a = b.biter.angle, co = b._biterCos ?? Math.cos(a), si = b._biterSin ?? Math.sin(a);
        const x = beam ? b.x : b._biterX + b._biterVx * elapsed, y = beam ? b.y : b._biterY + b._biterVy * elapsed;
        const xe = beam ? b.x : x + b._biterVx * left, ye = beam ? b.y : y + b._biterVy * left;
        const ax = (p.x - x) * co + (p.y - y) * si, ay = -(p.x - x) * si + (p.y - y) * co, bx = (ex - xe) * co + (ey - ye) * si, by = -(ex - xe) * si + (ey - ye) * co, extent = BITER.block * 0.5 + (p.r || 0);
        const h = slabTrace(ax, ay, bx, by, -extent, -extent, extent, extent);
        if (h && h.t < best) {
          best = h.t;
          out = { t: h.t, biter: b };
        }
      }
      return out;
    }
    function blastBiters(p, ignoreStatic = null) {
      if (!biters.length || p.damage <= 0) return;
      const radius = p.kind === "fort" ? 135 : p.blastRadius || p.weapon?.splash || 0;
      if (radius <= 0) return;
      for (const b of biterGrid.near(p.x, p.y, radius + 2, [])) if (b.team !== p.team && !b._gone && !b._intercepted && Math.hypot(b.x - p.x, b.y - p.y) < radius + BITER.block * 0.5 && blastLineClear(p.x, p.y, b.x, b.y, ignoreStatic)) damageBiter(b, p.damage * 0.1);
    }
    function biterImpact(p, s, contact, shield) {
      if (p.biter.ended) return;
      if (!s?.d || s.isWreck || s.team === p.team) {
        endBiter(p, "collision");
        return;
      }
      let energy = p.damage;
      if (shield) {
        energy = absorbBank(s, contact.index, energy, BITER_AMMO, p.x, p.y);
      }
      if (energy > 1e-6) {
        let wx = p.x, wy = p.y;
        if (shield) {
          const v = hullData(s), q = toHull(s, wx, wy);
          let best = Infinity, j = -1;
          for (let i = 0; i < v.top.length; i++) {
            if (v.top[i] < 0) continue;
            const d = (i % v.nx + 0.5 - q.x) ** 2 + (Math.floor(i / v.nx) + 0.5 - q.y) ** 2;
            if (d < best) {
              best = d;
              j = i;
            }
          }
          if (j >= 0) {
            const w = hullWorld(s, j % v.nx + 0.5, Math.floor(j / v.nx) + 0.5);
            wx = w.x;
            wy = w.y;
          }
        }
        damageHull(s, wx, wy, energy, p.vx, p.vy, "biter", p.team, { defer: true, bypassShield: true, sourceId: p.source });
      }
      impactImpulse(s, p.x, p.y, p.vx * p.mass * 0.09, p.vy * p.mass * 0.09);
      p.directHit = s.id;
      for (const t of sg.near(p.x, p.y, 20 + MAX_R, [])) {
        if (t === s || t.team === p.team || !t.alive || t.transit || t.warp > 0 || Math.hypot(t.x - p.x, t.y - p.y) > t.r + 8) continue;
        const h = traceHullWide(t, { x: p.x - 4, y: p.y, r: 1 }, p.x + 4, p.y, 1, 1);
        if (!h || !blastLineClear(p.x, p.y, t.x, t.y)) continue;
        damageHull(t, p.x, p.y, p.damage * 0.18, p.vx, p.vy, "biter", p.team, { defer: true, sourceId: p.source });
      }
      endBiter(p, "impact");
    }
    function updateBiterBroods() {
      biterClaims.clear();
      if (biterOptions.enabled) for (const s of ships) {
        if (!isBiterBroodship(s) || !options.production && !biterTrial || labMode && !humanTrial && !combatRange && !biterTrial) continue;
        const b = s.brood;
        b.scan -= DT;
        if (!hatchOnline(s)) {
          b.pending = 0;
          b.next = Math.max(b.next, sim + 1);
          continue;
        }
        if (b.scan <= 0 || !biterTargetValid(s, b.target)) {
          b.target = pickBiterTarget(s);
          b.scan = 0.55 + s.id % 3 * 0.1;
        }
        if (!b.target) continue;
        if (b.pending === 0 && sim >= b.next) {
          b.wave++;
          b.pending = BITER.burst;
          b.emit = 0;
          b.next = sim + BITER.cycle;
          biterStats.waves++;
        }
        if (b.pending > 0) {
          b.emit += DT;
          let emitted = 0;
          while (b.emit >= BITER.broodTime / BITER.burst && b.pending > 0 && emitted < 3) {
            b.emit -= BITER.broodTime / BITER.burst;
            const target = pickBiterTarget(s) || b.target;
            if (hatchBiter(s, target)) {
              b.pending--;
              emitted++;
            } else {
              b.emit = 0;
              break;
            }
          }
        }
      }
      rebuildBiterGrid();
      indexBiterSteering();
      let indexChanged = false;
      for (let i = biters.length - 1; i >= 0; i--) {
        const p = biters[i], b = p.biter;
        if (p._gone || p._intercepted || b.ended) {
          if (!b.ended) endBiter(p, p.age >= BITER.life ? "expired" : "shot");
          biters[i] = biters.at(-1);
          biters.pop();
          indexChanged = true;
          continue;
        }
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx) || !Number.isFinite(p.vy) || !Number.isFinite(b.angle) || p.age >= BITER.life || !labMode && !insideDroneSystem(p.x + p.vx * DT, p.y + p.vy * DT, p.originSystemId)) {
          endBiter(p, "expired");
          biters[i] = biters.at(-1);
          biters.pop();
          indexChanged = true;
          continue;
        }
        p.warp = 0;
        p.transit = null;
        p.systemId = p.originSystemId;
        b.scan -= DT;
        if ((!biterTargetValid(p, b.target) || Math.hypot(b.target.x - p.x, b.target.y - p.y) > BITER.range * 1.2) && b.scan <= 0) {
          b.target = pickBiterTarget(p);
          b.scan = 0.35 + b.id % 7 * 0.035;
        }
        const valid = biterTargetValid(p, b.target), speed = Math.hypot(p.vx, p.vy), t = b.target;
        let desired = b.angle, cruise = BITER.speed, dd = Infinity;
        if (valid) {
          dd = Math.hypot(t.x - p.x, t.y - p.y);
          const lead = clamp(dd / Math.max(150, speed) * 0.54, 0, 0.85), a = Math.atan2(t.y - p.y, t.x - p.x), fan = dd > t.r + 220 ? b.lane * 27 * Math.min(1, dd / 700) : 0;
          desired = Math.atan2(t.y + t.vy * lead + Math.cos(a) * fan - p.y, t.x + t.vx * lead - Math.sin(a) * fan - p.x);
        } else {
          const host2 = shipsById.get(p.source);
          if (host2?.alive && !host2.transit && systemOf(host2) === p.systemId) {
            const orbit = sim * 0.55 + b.id * 0.7;
            desired = Math.atan2(host2.y + Math.sin(orbit) * (host2.r + 150) - p.y, host2.x + Math.cos(orbit) * (host2.r + 150) - p.x);
            cruise = 105;
          } else cruise = 85;
        }
        let vx = Math.cos(desired), vy = Math.sin(desired), sepX = 0, sepY = 0, ax = 0, ay = 0, n = 0;
        if (biterDenseSteering) {
          const local = biterSeparationGrid.near(p.x, p.y, 10, biterSeparationNear);
          if (local.length > 1) local.sort(biterReferenceOrder);
          for (const q of local) {
            if (q === p || q._gone || q._intercepted) continue;
            const dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
            if (d2 < 100 && d2 > 1e-4) {
              const d = Math.sqrt(d2), f = (10 - d) / 10;
              sepX += dx / d * f;
              sepY += dy / d * f;
            }
          }
          const flock = biterFlocks.get(b.flock);
          if (flock) for (const q of flock) {
            if (n >= 14) break;
            if (q === p || q._gone || q._intercepted) continue;
            const dx = p.x - q.x, dy = p.y - q.y;
            if (dx * dx + dy * dy < 2304) {
              ax += q.vx;
              ay += q.vy;
              n++;
            }
          }
        } else {
          for (const q of biterGrid.near(p.x, p.y, 50, biterNear)) {
            if (q === p || q._gone || q._intercepted) continue;
            const dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
            if (d2 < 10 * 10 && d2 > 1e-4) {
              const d = Math.sqrt(d2), f = (10 - d) / 10;
              sepX += dx / d * f;
              sepY += dy / d * f;
            }
            if (q.biter.flock === b.flock && d2 < 48 * 48 && n < 14) {
              ax += q.vx;
              ay += q.vy;
              n++;
            }
          }
        }
        vx += sepX * 0.72;
        vy += sepY * 0.72;
        if (n && dd > 240) {
          const l = Math.hypot(ax, ay) || 1;
          vx += ax / l * 0.2;
          vy += ay / l * 0.2;
        }
        for (const o of rg.near(p.x, p.y, 180, biterRockScratch)) {
          const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, gap = d - o.r;
          if (gap < 120) {
            const f = (120 - gap) / 120 * 1.7;
            vx += dx / d * f;
            vy += dy / d * f;
          }
        }
        for (const s of sg.near(p.x, p.y, MAX_R + 30, biterShipScratch)) {
          if (!s.alive || s.team !== p.team || s.transit || s.warp > 0) continue;
          const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1;
          if (d < s.r + 25) {
            const f = (s.r + 25 - d) / 25 * 1.5;
            vx += dx / d * f;
            vy += dy / d * f;
          }
        }
        desired = Math.atan2(vy, vx);
        const turn = angdiff(desired, b.angle);
        b.angle += clamp(turn, -BITER.turn * DT, BITER.turn * DT);
        if (valid && dd < 160 && Math.abs(turn) > 0.85) cruise = 150;
        const next = speed + clamp(cruise - speed, -240 * DT, BITER.accel * DT);
        changeFlight(p, Math.cos(b.angle) * next, Math.sin(b.angle) * next, "biter swarm thrust");
        p._biterTick = tick;
        p._biterX = p.x;
        p._biterY = p.y;
        p._biterVx = p.vx;
        p._biterVy = p.vy;
        p._biterCos = Math.cos(p.biter.angle);
        p._biterSin = Math.sin(p.biter.angle);
      }
      if (indexChanged) rebuildBiterGrid();
    }
    function updateBiterHUD() {
      if (!$("biterStats")) return;
      const enabled = hiveSide() >= 0, active = biters.filter((p) => !p._gone && !p._intercepted).length, hosts = ships.filter(isBiterBroodship);
      $("biterStats").textContent = active + " LIVE BITERS \xB7 " + hosts.length + " BROODSHIPS\n" + biterStats.hatched + " HATCHED \xB7 " + biterStats.impacts + " RAM HITS \xB7 " + biterStats.shotDown + " SHOT DOWN";
      $("placeBroodship").disabled = arenaActive() || !enabled;
      $("biterTrial").disabled = !enabled;
      $("focusBroodship").disabled = hosts.length === 0;
      const option = $("shiptype").querySelector('[value="biterbroodship"]');
      if (option) option.disabled = factionChoice[deployTeam] !== "xenohive";
      const ss = [...selected].map((id2) => shipsById.get(id2)).filter((s2) => s2?.alive), s = ss[0];
      $("broodReadout").hidden = ss.length !== 1 || !s?.biterBroodship;
      if (s?.biterBroodship && ss.length === 1) {
        const b = s.brood, status = !biterOptions.enabled ? "HATCHING DISABLED" : !hatchOnline(s) ? "HATCHERY OFFLINE" : b.pending > 0 ? "HATCHING " + b.pending + " REMAINING" : !b.target ? "WAITING FOR LOCAL PREY" : "NEXT WAVE " + Math.max(0, b.next - sim).toFixed(1) + "s";
        $("broodReadout").textContent = "BITER HATCHERY\n" + status + "\n" + b.live + " LIVE \xB7 " + b.hatched + " HATCHED\n48 per wave \xB7 1 HP \xB7 local flight only";
      }
    }
    function loadBiterTrial() {
      const routedCommand = routeSimulationAction("loadBiterTrial", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(loadBiterTrial);
        return;
      }
      const team = hiveSide();
      if (team < 0) {
        notice("The Biter swarm trial requires Xenohive on either side.");
        return;
      }
      const saved = { ...options };
      fractureLab();
      labOptions = saved;
      ships = [];
      groups = [];
      rounds = [];
      wrecks = [];
      chips = [];
      pending = [];
      particles = [];
      selected.clear();
      shipsById.clear();
      sg.build([]);
      tactical.build([]);
      debrisGrid.build([]);
      damageBatch.clear();
      resetBiters();
      resetWingUpgrade();
      resetTerranCombat();
      resetEscalation();
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      biterTrial = true;
      humanTrial = true;
      combatRange = true;
      rangeShooter = rangeTarget = null;
      rangeTimer = 1e3;
      rememberTrialFlags();
      biterOptions.enabled = true;
      $("biterEnabled").checked = true;
      const dir = team ? 1 : -1, foe = 1 - team, host2 = spawnBiterBroodship(team, CX + dir * 820, CY, false), human = spawn(foe, trialHull(foe, "frigate"), CX - dir * 780, CY - 160, false), support = spawn(foe, trialHull(foe, "frigate"), CX - dir * 780, CY + 260, false);
      for (const s of [host2, human, support]) if (s) {
        s.order = { kind: "hold", x: s.x, y: s.y };
        s.angle = s.turret = s.team ? Math.PI : 0;
        s.target = s.team === team ? human : host2;
        s.scan = 999;
        s.aiNext = 999;
      }
      if (!host2) {
        notice("The broodship could not deploy at the trial range. Reset the sector and try again.");
        return;
      }
      const gr = squad(foe, "fighter", CX - dir * 390, CY + 180, 8, false);
      for (const f of gr.members) {
        f.target = host2;
        f.scan = 999;
        f.aiNext = 999;
        f.angle = 0;
      }
      host2.brood.next = sim + 0.8;
      selected.add(host2.id);
      sg.build(ships);
      tactical.build(ships);
      followId = null;
      const trialZoom = clamp(cw / (2150 * base), 1, 256);
      camera = { x: CX, y: CY, z: trialZoom, tx: CX, ty: CY, tz: trialZoom };
      syncZoom();
      mode = "observe";
      $("cut").setAttribute("aria-pressed", "false");
      paused = false;
      setSimulationSpeed(0.75);
      $("pause").textContent = "Pause";
      selectCommandTab("weapons");
      notice("Live Biter trial replaces this sector. Only the broodship is hatching organisms. Reset sector restores the campaign.");
      updateHUD();
      $("biterStats").scrollIntoView({ block: "center" });
    }
    function isDroneTender(s) {
      return !!(s && s.alive && s.droneTender && s.type === "carrier" && shipsById.get(s.id) === s);
    }
    function spawnDroneTender(team, x, y, warp = false, group = null) {
      const routedCommand = routeSimulationAction("spawnDroneTender", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(() => spawnDroneTender(team, x, y, warp, group));
        return null;
      }
      if (!factionHullAllowed(team, "dronetender") || !Number.isFinite(x) || !Number.isFinite(y)) return null;
      const s = spawn(team, "carrier", x, y, false, group);
      if (!s) return null;
      s.droneTender = true;
      s.variant = "dronetender";
      s.d = { ...s.d, label: "Drone Tender" };
      s.vesselName = "TENDER \xB7 " + s.vesselName.replace(/^TNS /, "");
      s.hangar.length = 0;
      rosterRevision++;
      return s;
    }
    function loadDroneTrial() {
      const routedCommand = routeSimulationAction("loadDroneTrial", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(loadDroneTrial);
        return;
      }
      const team = eligibleDeploymentSide("dronetender");
      if (team < 0) {
        notice("Choose an eligible human faction on either side for the Drone Tender trial.");
        return;
      }
      if (isAncientSide(1 - team)) {
        notice("The Drone Tender trial needs a conventional enemy. The Ancients field no small-craft escorts.");
        return;
      }
      const saved = { ...options };
      fractureLab();
      labOptions = saved;
      ships = [];
      groups = [];
      rounds = [];
      wrecks = [];
      chips = [];
      pending = [];
      particles = [];
      selected.clear();
      shipsById.clear();
      sg.build([]);
      tactical.build([]);
      debrisGrid.build([]);
      damageBatch.clear();
      resetBiters();
      resetWingUpgrade();
      resetTerranCombat();
      resetEscalation();
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      droneTrial = true;
      humanTrial = true;
      combatRange = true;
      rangeShooter = rangeTarget = null;
      rangeTimer = 1e3;
      rememberTrialFlags();
      fighterBalance.drones = true;
      $("ramDronesEnabled").checked = true;
      const dir = team ? 1 : -1, opponent = 1 - team, host2 = spawnDroneTender(team, CX + dir * 820, CY, false), foe = spawn(opponent, trialHull(opponent, "frigate"), CX + dir * 20, CY - 160, false), support = spawn(opponent, trialHull(opponent, "frigate"), CX - dir * 180, CY + 260, false);
      for (const s of [host2, foe, support]) if (s) {
        s.order = { kind: "hold", x: s.x, y: s.y };
        s.angle = s.turret = s.team ? Math.PI : 0;
        s.target = s.team === team ? foe : host2;
        s.scan = 999;
        s.aiNext = 999;
      }
      if (!host2) {
        notice("The Drone Tender could not deploy at the trial range. Reset the sector and try again.");
        return;
      }
      const gr = squad(opponent, "fighter", CX - dir * 200, CY + 180, 8, false);
      for (const f of gr.members) {
        f.target = host2;
        f.scan = 999;
        f.aiNext = 999;
        f.angle = opponent ? Math.PI : 0;
      }
      sg.build(ships);
      tactical.build(ships);
      selected.add(host2.id);
      followId = null;
      const trialZoom = clamp(cw / (2150 * base), 1, 256);
      camera = { x: CX, y: CY, z: trialZoom, tx: CX, ty: CY, tz: trialZoom };
      syncZoom();
      mode = "observe";
      $("cut").setAttribute("aria-pressed", "false");
      paused = false;
      setSimulationSpeed(0.75);
      $("pause").textContent = "Pause";
      selectCommandTab("weapons");
      notice("Live Drone Tender trial replaces this sector. Only the tender launches drones. Reset sector restores the campaign.");
      updateHUD();
      $("droneActiveCount").scrollIntoView({ block: "center" });
    }
    const ANCIENT_HULLS = {
      cruiser: { label: "Seraph Sentinel", r: 210, hp: 10200, v: 21, a: 3.4, turn: 0.23, mass: 790, range: 2500, cd: 1.8, damage: 95, shot: 620, sensor: 3150, shield: 45e3, shieldRegen: 620, shieldDelay: 3, crew: 1920, energy: 190, reserve: 18e3, beamCount: 2, screen: 6, main: false, wardFeed: 1200 },
      battleship: { label: "Judicator", r: 300, hp: 22500, v: 13, a: 1.9, turn: 0.145, mass: 2150, range: 3300, cd: 2.8, damage: 180, shot: 560, sensor: 3900, shield: 95e3, shieldRegen: 1e3, shieldDelay: 3.5, crew: 6e3, energy: 280, reserve: 5e4, beamCount: 3, screen: 8, main: true, wardFeed: 2600 },
      carrier: { label: "Aegis Reliquary", r: 325, hp: 18e3, v: 12, a: 1.7, turn: 0.13, mass: 1960, range: 2400, cd: 2.6, damage: 95, shot: 600, sensor: 3550, shield: 12e4, shieldRegen: 1400, shieldDelay: 3, crew: 8800, energy: 310, reserve: 85e3, beamCount: 2, screen: 10, main: false, link: 1600, wardFeed: 3600 },
      flagship: { label: "Throne of Eternity", r: 420, hp: 48e3, v: 9, a: 1.1, turn: 0.095, mass: 5100, range: 3900, cd: 3.2, damage: 280, shot: 520, sensor: 4600, shield: 22e4, shieldRegen: 1800, shieldDelay: 4, crew: 18e3, energy: 420, reserve: 15e4, beamCount: 4, screen: 12, main: true, link: 1400, wardFeed: 5500 },
      bastion: { label: "Sepulcher Monolith", r: 345, hp: 31200, v: 8, a: 1.05, turn: 0.1, mass: 3580, range: 3650, cd: 3, damage: 210, shot: 490, sensor: 4200, shield: 145e3, shieldRegen: 1350, shieldDelay: 3.5, crew: 12e3, energy: 330, reserve: 7e4, beamCount: 3, screen: 10, main: true, wardFeed: 3600 }
    };
    const ANCIENT_PROFILE = { name: "The Ancients", deployLabel: "Ancients \xB7 Relic Armada", descriptor: "A few colossal relic ships. No fighters, drones or brood units. Layered wards, shared shield reserves and telegraphed energy lances advance as a slow phalanx.", short: "ancient", color: "#e8cd91", pressure: 108, behavior: "ancient", palette: ["#000000", "#d1c9ae", "#4b505d", "#bba783", "#90e5ed", "#f1d78f", "#131e2d", "#9febf4", "#dbd5c1", "#b99960"], names: Object.fromEntries(Object.entries(ANCIENT_HULLS).map(([k, d]) => [k, d.label])), home: [], relief: ["cruiser", "battleship", "carrier"], front: [], fighterWave: 0, bomberWave: 0, bomberEvery: 0, reliefPeriod: 108, siteWing: 0, capitalOnly: true };
    const ANCIENT_AMMO = { label: "Stellar Spear", kind: "ancient-energy", color: "#e9f3d0", shield: 1.18, penetration: 0.45, ricochet: false, shards: 0 };
    const ANCIENT_WEAPONS = { canticle: { name: "Canticle lances", range: 2850, charge: 0.56, fire: 1.2, cool: 3.4, dps: 390, cost: 18, turn: 1.1 }, judgement: { name: "Judgement aperture", range: 3900, charge: 2.4, fire: 2, cool: 9.5, dps: 1800, cost: 76, turn: 0.18 }, corona: { name: "Corona defense", range: 1450, charge: 0.045, fire: 0.24, cool: 0.34, dps: 1050, cost: 2.2, turn: 7.8 } };
    let ancientTrial = false;
    let ancientNetworkClock = 0;
    let ancientNodes = [];
    let ancientLinks = [];
    let ancientClaims = /* @__PURE__ */ new Map();
    const ancientStats = { born: 0, blockedSmallCraft: 0, beamCycles: 0, mainCycles: 0, energyPackets: 0, pdIntercepts: 0, reserveSpent: 0, linkedEnergy: 0, shieldLost: 0, damagePackets: 0, wardAbsorbed: 0, wardSpent: 0, wardDissipated: 0, fighterWardHits: 0, sustainedRegen: 0 };
    const isAncientSide = (team) => factionChoice[team] === "ancients";
    const isAncient = (s) => !!s && s.factionKey === "ancients";
    function ancientAllowed(type) {
      return Object.hasOwn(ANCIENT_HULLS, type);
    }
    function resetAncients() {
      ancientTrial = false;
      ancientNetworkClock = 0;
      ancientNodes = [];
      ancientLinks = [];
      ancientClaims.clear();
      for (const key in ancientStats) ancientStats[key] = 0;
    }
    function installAncientCatalog() {
      FACTION_LIBRARY[1].ancients = ANCIENT_PROFILE;
      ART_PALETTES.ancients = { hull: "#c9c5b1", shadow: "#303849", trim: "#c9aa6b", dark: "#111f32", bright: "#fff4d9", accent: "#9fe8ee" };
      CREW_COMPLEMENTS.ancients = { fighter: 0, bomber: 0, frigate: 0, destroyer: 0, ...Object.fromEntries(Object.entries(ANCIENT_HULLS).map(([k, d]) => [k, d.crew])) };
      VESSEL_NAMES.ancients = ["First Light", "Silent Testament", "Crown Beyond Time", "Last Witness", "Memory of Suns", "Axiom of Dawn", "Unbroken Covenant", "Thousand-Year Vigil", "Garden of Stars"];
      ESC_PROFILES.ancients = { title: "THE RELIC ARMADA / CAPITALS ONLY", note: "Ascendant ivory megaships. Hardened outer and inner wards, heavy Canticle/Judgement energy lances, rapid Corona screens and large finite shared shield reserves. Capital-only; fighter swarms alone are a poor counter." };
      WEAPONS.ancients = { ...ANCIENT_AMMO, speed: 1, damage: 1, pellets: 1, splash: 24 };
    }
    const ANCIENT_WARD = {
      fighter: 0.1,
      seeker: 0.2,
      screen: 0.22,
      ordinary: 0.45,
      penetrator: 0.62,
      disruptor: 0.85,
      sustained: 0.45,
      siegeRegen: 0.65,
      restart: 0.08,
      reboot: 3.5,
      linkRange: 2400
    };
    function ancientWardLoad(weapon = {}) {
      if (weapon === FLIGHT_BEAM) return ANCIENT_WARD.fighter;
      if (weapon === SEEKER_AMMO || weapon.kind === "seeker") return ANCIENT_WARD.seeker;
      if (weapon.jam || weapon.kind === "disruptor") return ANCIENT_WARD.disruptor;
      if (weapon.kind === "rail" || weapon.kind === "gauss") return ANCIENT_WARD.penetrator;
      if (["pd", "point-defense", "fragment", "spall", "biter", "ramdrone"].includes(weapon.kind)) return ANCIENT_WARD.screen;
      return ANCIENT_WARD.ordinary;
    }
    function absorbAncientWard(s, index, damage, weapon = {}, x = s.x, y = s.y) {
      const b = s.shieldBanks?.[index], a = s.ancient;
      if (!a || !b || !b.online || b.energy <= 0 || s.systems.core < 0.09 || !Number.isFinite(damage) || damage <= 0) return damage;
      const health = a.emitterHealth?.[index] ?? 1;
      if (health < 0.18) return damage;
      const load = ancientWardLoad(weapon), modifier = Math.max(0.1, weapon.shield || 1), perPoint = load * modifier;
      const before = b.energy, absorbed = Math.min(damage, before / perPoint), spent = Math.min(before, absorbed * perPoint);
      b.energy = Math.max(0, before - spent);
      b.lastHit = sim;
      b.pulse = sim;
      s.shieldPulse = sim;
      s.lastDanger = sim;
      if (spent > 0 && (catastropheEnabled || exoticsEnabled)) catastropheArt?.noteShieldImpact(s, index, x, y, cleanVisuals ? contactPresentationTime() : sim);
      if (weapon.jam) {
        b.lastHit = sim + weapon.jam;
        a.wardJammedUntil = Math.max(a.wardJammedUntil || 0, sim + weapon.jam);
        s.shieldRegen = 0;
      }
      ancientStats.wardAbsorbed += absorbed;
      ancientStats.wardSpent += spent;
      ancientStats.wardDissipated += Math.max(0, absorbed - spent / modifier);
      if (load === ANCIENT_WARD.fighter) ancientStats.fighterWardHits++;
      combatStats.shieldHits++;
      combatEffect("shield", x, y, Math.min(44, 10 + Math.sqrt(spent)), COLORS[s.team]);
      if (b.energy <= 1e-3) {
        b.energy = 0;
        b.online = false;
        b.rebootUntil = sim + ANCIENT_WARD.reboot;
        combatStats.shieldBreaks++;
        combatEffect("shock", x, y, 45, "#f3a272");
      }
      syncShieldTotal(s);
      return Math.max(0, damage - absorbed);
    }
    function ancientSupport(model, tx, ty, used = []) {
      let best = -1, cost = Infinity;
      for (let col = 0; col < model.plane; col++) {
        const z = model.top[col];
        if (z < 1) continue;
        const i = col + z * model.plane;
        if (model.role[i] === 5 || model.role[i] === 1) continue;
        const x = (col % model.nx + 0.5 - model.nx / 2) * model.cs, y = (Math.floor(col / model.nx) + 0.5 - model.ny / 2) * model.cs;
        let v = (x - tx) ** 2 + (y - ty) ** 2;
        for (const u of used) if (Math.hypot(x - u.x, y - u.y) < model.cs * 3) v += 1e6;
        if (v < cost) {
          cost = v;
          best = col;
        }
      }
      if (best < 0) return null;
      const xx = best % model.nx, yy = Math.floor(best / model.nx), cells = [], hp = [];
      for (let y = Math.max(0, yy - 1); y <= Math.min(model.ny - 1, yy + 1); y++) for (let x = Math.max(0, xx - 1); x <= Math.min(model.nx - 1, xx + 1); x++) {
        const col = x + y * model.nx, z = model.top[col];
        for (let k = Math.max(0, z - 1); k <= z; k++) {
          const i = col + k * model.plane;
          if (model.mat[i]) {
            cells.push(i);
            hp.push(model.hp[i]);
          }
        }
      }
      return { x: (xx + 0.5 - model.nx / 2) * model.cs, y: (yy + 0.5 - model.ny / 2) * model.cs, cells, health: hp, healthTotal: hp.reduce((a, b) => a + b, 0) };
    }
    function initAncientShip(s) {
      if (!isAncient(s)) {
        s.ancient = null;
        return;
      }
      const d = ANCIENT_HULLS[s.type];
      s.shieldCap = d.shield;
      s.shieldRegen = d.shieldRegen * (1 - ANCIENT_WARD.sustained);
      s.shieldDelay = d.shieldDelay;
      s.shieldBanks = Array.from({ length: 4 }, () => ({ energy: d.shield / 4, cap: d.shield / 4, lastHit: -1e3, rebootUntil: 0, online: true, pulse: -1e3 }));
      s.shield = d.shield;
      s.shieldRx = s.r * 1.11 + 8;
      s.shieldRy = s.r * 0.84 + 8;
      const used = [], emitters = [];
      for (let k = 0; k < 4; k++) {
        const a2 = k * TAU / 4, m = ancientSupport(s.model, Math.cos(a2) * s.r * 0.56, Math.sin(a2) * s.r * 0.43, used);
        if (m) {
          used.push(m);
          emitters.push(m);
        }
      }
      const mounts = [];
      for (let i = 0; i < d.beamCount; i++) {
        const side = i % 2 ? 1 : -1, m = ancientSupport(s.model, s.r * (0.36 - Math.floor(i / 2) * 0.54), side * s.r * 0.29, used);
        if (m) {
          used.push(m);
          mounts.push({ ...m, kind: "canticle" });
        }
      }
      if (d.main) {
        const m = ancientSupport(s.model, s.r * 0.61, 0, used);
        if (m) {
          used.push(m);
          mounts.push({ ...m, kind: "judgement" });
        }
      }
      for (let i = 0; i < d.screen; i++) {
        const a2 = i * TAU / d.screen + 0.7, m = ancientSupport(s.model, Math.cos(a2) * s.r * 0.52, Math.sin(a2) * s.r * 0.43, used);
        if (m) {
          used.push(m);
          mounts.push({ ...m, kind: "corona" });
        }
      }
      const a = s.ancient = { energy: d.energy, energyMax: d.energy, reserve: d.reserve, reserveMax: d.reserve, emitters, mounts: mounts.map((m, i) => ({ ...m, id: i, phase: "idle", timer: 0.2 + i % 7 * 0.23, angle: s.angle, integrity: 1, target: null, targetKind: "ship", scan: 0, pulse: 0, heat: 0, visual: null, paid: 0 })), integrityVersion: -1, integrityModel: null, serviceClock: 0, serviceElapsed: 0, wardJammedUntil: 0, linkAt: -99, linkTarget: null, capBase: d.shield / 4, nextSpear: 2 + s.id % 5 * 0.3, spearCharging: 0, spearTarget: null, mainActive: false };
      a.mounts.sort((x, y) => (x.kind === "corona" ? 0 : 1) - (y.kind === "corona" ? 0 : 1));
      ancientNodes.push(s);
      ancientStats.born++;
      s.hangar = [];
      s.launch = Infinity;
    }
    function ancientOpeningFleet(team = 1) {
      const home = sites[team ? 16 : 0], dir = team ? -1 : 1;
      const layout = ["flagship", "carrier", "battleship", "bastion", "cruiser", "cruiser"];
      for (let i = 0; i < layout.length; i++) {
        const s = spawn(team, layout[i], home.x + dir * (1400 + i * 180), home.y + (i - 2) * 700, false);
        if (s) {
          s.objective = team ? 8 : 7;
          s.aiNext = sim + 3 + i * 0.2;
          s.jumpCooldown = sim + 7 + i;
        }
      }
    }
    function ancientTaskforce(x, y, team = 1) {
      const layout = [["carrier", -1100, 0], ["battleship", -200, -700], ["cruiser", 850, -300], ["cruiser", 850, 420]];
      for (const [type, dx, dy] of layout) {
        const s = spawn(team, type, x + dx * (team ? 1 : -1), y + dy, false);
        if (!s) pending.push({ team, type, x: x + dx * (team ? 1 : -1), y: y + dy });
      }
      log("ANCIENT PHALANX \xB7 relic vessels awakened", team);
    }
    function ancientShipyard(n) {
      const kind = (n.id + warWave) % 3 === 0 ? "carrier" : "cruiser", dir = n.owner ? -1 : 1, s = spawn(n.owner, kind, n.x + dir * 850, n.y + 350, false);
      if (s) {
        s.objective = frontFor(n.owner).id;
        s.aiNext = sim + 3;
        log(n.name + " \xB7 " + hullName(s) + " awakened", n.owner);
        n.build = 112 + n.id % 5 * 6;
      } else n.build = 7;
    }
    function ancientObjectiveGoal(s) {
      if (!isAncient(s) || s.order || s.retreating || labMode || s.homeStart && sim < s.departAt) return null;
      const n = sites[s.objective];
      if (!n || n.system !== systemOf(s)) return null;
      const shift = s.type === "carrier" ? 1200 : s.type === "flagship" ? 920 : s.type === "bastion" ? 1100 : 650;
      if (n.owner !== s.team && n.force[1 - s.team] < 2) {
        const ring = s.type === "carrier" ? n.zone * 0.72 : n.zone * 0.53, a = s.id % 6 * TAU / 6;
        return { x: n.x + Math.cos(a) * ring, y: n.y + Math.sin(a) * ring, stop: true };
      }
      return { x: n.x + (s.team ? 1 : -1) * shift, y: n.y + (s.id % 5 - 2) * (s.r * 1.45 + 110), stop: true };
    }
    function ancientMountOnline(s, m) {
      if (routedEnabled && s.componentState && routed.powerFor(s, m.componentPart) <= 0) return false;
      return s.alive && !s.transit && s.warp <= 0 && s.systems.core >= 0.12 && m.integrity >= 0.22 && sim >= (s.godJammedUntil || 0);
    }
    function ancientTarget(s, m) {
      const spec = ANCIENT_WEAPONS[m.kind], range = spec.range * (s.type === "flagship" ? 1.17 : 1), origin = terranMountPose(s, m);
      let target = null, best = Infinity, targetKind = "ship";
      if (m.kind === "corona") for (const p of rounds) {
        if (p.team === s.team || p._gone || p._intercepted || p.pd || p.fragment || HEAVY_KINDS.has(p.kind)) continue;
        const dx = p.x - origin.x, dy = p.y - origin.y;
        if (Math.abs(dx) > range || Math.abs(dy) > range) continue;
        const distance = Math.hypot(dx, dy);
        if (distance > range) continue;
        const vx = p.vx - s.vx, vy = p.vy - s.vy, t = -(dx * vx + dy * vy) / (vx * vx + vy * vy || 1);
        if (t < 0 || t > 2.3 || Math.hypot(dx + vx * t, dy + vy * t) > s.r + 190) continue;
        const score = distance * (t < 0.65 ? 0.1 : 0.25) + (ancientClaims.get(p) || 0) * 100;
        if (score < best) {
          best = score;
          target = p;
          targetKind = "round";
        }
      }
      for (const t of tactical.near(s.x, s.y, range + MAX_R, [])) {
        if (!t.alive || t.transit || t.warp > 0 || t.team === s.team || systemOf(t) !== systemOf(s)) continue;
        const distance = Math.hypot(t.x - origin.x, t.y - origin.y);
        if (distance > range + t.r * 0.25) continue;
        if (m.kind === "judgement" && t.r < 20) continue;
        const weight = m.kind === "corona" ? t.r < 20 ? 0.14 : 5 : m.kind === "judgement" ? t.type === "flagship" ? 0.4 : 0.85 : t.r < 20 ? 1.6 : 0.8;
        const score = distance * weight + (ancientClaims.get(t.id) || 0) * (m.kind === "corona" ? 75 : 125);
        if (score < best) {
          best = score;
          target = t;
          targetKind = "ship";
        }
      }
      m.target = target;
      m.targetKind = targetKind;
      m.targetGen = targetKind === "round" && target ? target._gen || 0 : 0;
      if (target) {
        const key = targetKind === "ship" ? target.id : target;
        ancientClaims.set(key, (ancientClaims.get(key) || 0) + 1);
      }
      m.scan = m.kind === "corona" ? 0.13 : 0.42;
    }
    function ancientTargetValid(s, m) {
      const t = m.target;
      if (!t || Math.hypot(t.x - s.x, t.y - s.y) > ANCIENT_WEAPONS[m.kind].range * (s.type === "flagship" ? 1.17 : 1) + s.r + (t.r || 0)) return false;
      return m.targetKind === "round" ? m.targetGen === (t._gen || 0) && !t._gone && !t._intercepted && t.team !== s.team : t.alive && !t.transit && t.warp <= 0 && t.team !== s.team && systemOf(t) === systemOf(s);
    }
    function ancientCooldown(m, partial = false) {
      rememberBeam(m, null);
      const spec = ANCIENT_WEAPONS[m.kind];
      m.phase = "cooling";
      m.timer = spec.cool * (partial ? 0.65 : 1);
      m.heat = 1;
      m.visual = null;
      m.pulse = 0;
    }
    function traceAncientBeam(s, m, energy) {
      return routedEnabled ? routed.withMount(s, m.componentPart, () => traceAncientBeamLegacy(s, m, energy), (Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind]?.energy || 0) * DT) : traceAncientBeamLegacy(s, m, energy);
    }
    function traceAncientBeamLegacy(s, m, energy) {
      if (fleetWarfareEnabled) energy *= FleetBalance.damageScale("beam", s.type);
      const spec = ANCIENT_WEAPONS[m.kind], pos = terranMountPose(s, m), nx = Math.cos(m.angle), ny = Math.sin(m.angle), range = spec.range * (s.type === "flagship" ? 1.17 : 1), radius = m.kind === "judgement" ? 4.2 : m.kind === "corona" ? 0.85 : 1.5;
      const x = pos.x + nx * (s.r * 0.04), y = pos.y + ny * (s.r * 0.04), ex = x + nx * range, ey = y + ny * range, p = { x, y, r: radius, team: s.team };
      let residual = energy, last = { x: ex, y: ey }, hit = null;
      for (let layer = 0; layer < 5 && residual > 1e-5; layer++) {
        let obj = null, best = 1, bank = null, hull = null, ordnance = null;
        for (const o of rg.near((x + ex) / 2, (y + ey) / 2, range / 2 + radius, [])) {
          const q = segCircle(x, y, ex, ey, o.x, o.y, o.r + radius);
          if (q < best) {
            obj = o;
            best = q;
          }
        }
        for (const o of sg.near((x + ex) / 2, (y + ey) / 2, range / 2 + MAX_R * 1.4 + 10, [])) {
          if (o === s || !o.alive || o.transit || o.warp > 0 || segCircle(x, y, ex, ey, o.x, o.y, o.r * 1.35 + radius) > best) continue;
          const b = rayShield(o, p, ex, ey, 1, 1);
          if (b && b.t < best) {
            obj = o;
            best = b.t;
            bank = b;
            hull = null;
          }
          const h = traceHullWide(o, p, ex, ey, 1, 1);
          if (h && h.t < best) {
            obj = o;
            best = h.t;
            bank = null;
            hull = h;
          }
        }
        for (const o of debrisGrid.near((x + ex) / 2, (y + ey) / 2, range / 2 + MAX_R + 100, [])) {
          if (!o.alive || o.age < 0.1 || segCircle(x, y, ex, ey, o.x, o.y, o.r + radius) > best) continue;
          const h = traceHullWide(o, p, ex, ey, 1, 1);
          if (h && h.t < best) {
            obj = o;
            best = h.t;
            bank = null;
            hull = h;
          }
        }
        if (m.kind === "corona" && m.targetKind === "round" && ancientTargetValid(s, m)) {
          const t = m.target, q = segCircle(x, y, ex, ey, t.x, t.y, (t.r || 1) + radius + 1);
          if (q < best) {
            obj = t;
            ordnance = t;
            bank = hull = null;
            best = q;
          }
        }
        last = { x: x + (ex - x) * best, y: y + (ey - y) * best };
        hit = obj;
        if (!obj) break;
        if (ordnance) {
          const was = ordnance._intercepted || ordnance._gone;
          resolvePDHit({ x: last.x, y: last.y, team: s.team, damage: Math.max(2, residual), kind: "pd" }, ordnance);
          if (!was && (ordnance._intercepted || ordnance._gone)) ancientStats.pdIntercepts++;
          break;
        }
        if (bank && obj.team !== s.team) {
          residual = absorbBank(obj, bank.index, residual, { shield: m.kind === "judgement" ? 1.28 : Components.primaryWeapon(s.model?.blueprint)?.kit.beam ? 0.85 : 1.02 }, last.x, last.y);
          if (residual < 1e-5) break;
          continue;
        }
        if (hull && (obj.team !== s.team || obj.isWreck)) {
          const impact = hullWorld(obj, hull.x + 0.5, hull.y + 0.5);
          damageHull(obj, impact.x, impact.y, residual, nx, ny, "beam", s.team, { defer: true, bypassShield: true, sourceId: s.id, penetrating: m.kind === "judgement" });
          ancientStats.damagePackets++;
          combatEffect("spark", last.x, last.y, m.kind === "judgement" ? 15 : 4, "#f5e7b9", m.angle);
        }
        break;
      }
      Visual.shot(x, y, m.angle, s.r * 0.09, "beam", sim);
      m.visual = { x, y, ex: last.x, ey: last.y, hit: !!hit, at: sim };
      rememberBeam(m, m.visual);
      s.lastShot = sim;
    }
    function launchAncientSpear(s, t) {
      return routedEnabled ? routed.withMount(s, componentWeaponIndices(s)[0], () => launchAncientSpearLegacy(s, t), 8) : launchAncientSpearLegacy(s, t);
    }
    function launchAncientSpearLegacy(s, t) {
      if (s.componentState && (s.systems.weapons < 0.18 || s.systems.bridge < 0.18)) return false;
      const d = s.d, co = Math.cos(s.angle), si = Math.sin(s.angle), m = s.model.guns[0];
      if (!m?.n || s.systems.turrets[0] < 0.18) return false;
      const x = s.x + co * m.x - si * m.y, y = s.y + si * m.x + co * m.y, speed = pacedShotSpeed(d.shot, "ancient-energy"), aim = aimVector(s, t, speed, x, y), nx = Math.cos(aim.angle), ny = Math.sin(aim.angle);
      if (!terranClearLane(s, x + nx * 12, y + ny * 12, t.x + t.vx * aim.time, t.y + t.vy * aim.time, 2)) return false;
      const launch = projectileLaunchFrame(s, x + nx * 12, y + ny * 12), p = pooledRound({ x: x + nx * 12, y: y + ny * 12, px: x + nx * 12, py: y + ny * 12, vx: nx * speed + (launch ? launch.vx : s.vx), vy: ny * speed + (launch ? launch.vy : s.vy), team: s.team, source: s.id, factionKey: "ancients", r: 3.4, damage: d.damage * 2, kind: "ancient-energy", weapon: ANCIENT_AMMO, color: "#fff0b6", blastRadius: 45, fuse: Infinity, age: 0, maxAge: Math.max(8, d.range / speed * 1.6), ancientSpear: true, _pdHP: Math.min(60, d.damage * 0.18) });
      p.ivx = p.vx;
      p.ivy = p.vy;
      initRound(p);
      rounds.push(p);
      recordProjectileRecoil(launch, p);
      applyProjectileRecoil(s, launch);
      s.lastShot = sim;
      ancientStats.energyPackets++;
      flash(p.x, p.y, 18);
      return true;
    }
    function serviceAncientShields(s) {
      const a = s.ancient, d = s.d;
      if (!a || s.transit || s.warp > 0 || !s.alive) return;
      if (s.componentState && s.componentState.output.shield <= 0) {
        s.shieldRegen = 0;
        for (const b of s.shieldBanks) {
          b.online = false;
          b.energy = 0;
        }
        syncShieldTotal(s);
        return;
      }
      a.serviceElapsed = (a.serviceElapsed || 0) + DT;
      if (a.serviceElapsed < 0.25 - 1e-8) return;
      const elapsed = a.serviceElapsed;
      a.serviceElapsed = 0;
      const v = hullData(s), version = v.version || 0;
      if (a.integrityModel !== v || a.integrityVersion !== version) {
        a.integrityModel = v;
        a.integrityVersion = version;
        for (const m of a.mounts) m.integrity = mountIntegrity(s, m);
        a.emitterHealth = a.emitters.map((m) => mountIntegrity(s, m));
      }
      const healthy = a.emitterHealth || [1, 1, 1, 1];
      for (let k = 0; k < 4; k++) {
        const bank = s.shieldBanks[k], health = healthy[k] || 0, cap = Math.max(1, a.capBase * (health < 0.18 ? 0 : 0.3 + 0.7 * health));
        bank.cap = cap;
        bank.energy = Math.min(bank.energy, cap);
        if (health < 0.18) {
          if (bank.online) ancientStats.shieldLost++;
          bank.energy = 0;
          bank.online = false;
        }
      }
      s.shieldCap = s.shieldBanks.reduce((n, b) => n + b.cap, 0);
      syncShieldTotal(s);
      const reactor = clamp(s.systems.core, 0, 1), jammed = sim < Math.max(s.godJammedUntil || 0, a.wardJammedUntil || 0);
      const siege = a.mainActive || sim < (a.exposedUntil || 0), baseRate = d.shieldRegen * healthy.reduce((n, v2) => n + v2, 0) / 4 * (siege ? ANCIENT_WARD.siegeRegen : 1) * (jammed ? 0 : 1);
      s.shieldRegen = baseRate * (1 - ANCIENT_WARD.sustained);
      if (jammed || reactor < 0.12) return;
      for (let k = 0; k < 4; k++) {
        const b = s.shieldBanks[k];
        if (healthy[k] < 0.18 || !b.online || sim < b.rebootUntil || b.lastHit > sim) continue;
        const amount = Math.min(b.cap - b.energy, baseRate * ANCIENT_WARD.sustained / 4 * reactor * elapsed);
        if (amount > 0) {
          b.energy += amount;
          ancientStats.sustainedRegen += amount;
        }
      }
      const banks = s.shieldBanks.map((b, k) => ({ b, k })).filter((x) => healthy[x.k] >= 0.18 && sim >= x.b.rebootUntil && x.b.energy < x.b.cap).sort((x, y) => x.b.energy / x.b.cap - y.b.energy / y.b.cap);
      let budget = d.wardFeed * elapsed * reactor * (siege ? 0.75 : 1);
      for (const { b } of banks) {
        if (budget <= 0 || a.reserve <= 0) break;
        const transfer = Math.min(a.reserve, budget, b.cap - b.energy);
        b.energy += transfer;
        a.reserve -= transfer;
        budget -= transfer;
        ancientStats.reserveSpent += transfer;
        if (!b.online && b.energy >= b.cap * ANCIENT_WARD.restart) b.online = true;
      }
      if (sim - s.lastDanger > 6 && s.shield > s.shieldCap * 0.9 && a.energy > a.energyMax * 0.6) {
        const amount = Math.min(a.reserveMax - a.reserve, d.wardFeed * 0.2 * elapsed * reactor, a.energy / 0.012);
        a.reserve += amount;
        a.energy = Math.max(0, a.energy - amount * 0.012);
      }
      syncShieldTotal(s);
    }
    function ancientLinkClear(donor, receiver) {
      if (lineBlocked(donor.x, donor.y, receiver.x, receiver.y, 0.65)) return false;
      const len = Math.hypot(receiver.x - donor.x, receiver.y - donor.y), mx = (donor.x + receiver.x) / 2, my = (donor.y + receiver.y) / 2;
      for (const other of sg.near(mx, my, len / 2 + MAX_R, [])) {
        if (other === donor || other === receiver || !other.alive || other.transit || other.warp > 0) continue;
        if (segCircle(donor.x, donor.y, receiver.x, receiver.y, other.x, other.y, other.r + 1) > 1) continue;
        if (traceHullWide(other, { x: donor.x, y: donor.y, r: 0.65 }, receiver.x, receiver.y, 1, 1)) return false;
      }
      return true;
    }
    function linkAncientWards() {
      ancientLinks = [];
      for (const donor of ancientNodes) {
        const a = donor.ancient;
        if (!a || !donor.alive || shipsById.get(donor.id) !== donor || donor.transit || donor.warp > 0 || !donor.d.link || a.reserve < 1 || donor.systems.core < 0.3 || a.mainActive || sim < Math.max(donor.godJammedUntil || 0, a.wardJammedUntil || 0)) continue;
        let best = null, need = 0;
        for (const target of ancientNodes) {
          if (target === donor || !target.alive || shipsById.get(target.id) !== target || target.transit || target.warp > 0 || systemOf(target) !== systemOf(donor) || Math.hypot(target.x - donor.x, target.y - donor.y) > ANCIENT_WARD.linkRange || sim < Math.max(target.godJammedUntil || 0, target.ancient.wardJammedUntil || 0)) continue;
          const ratio = 1 - target.shield / Math.max(1, target.shieldCap);
          if (ratio > need + 0.01 && ancientLinkClear(donor, target)) {
            best = target;
            need = ratio;
          }
        }
        if (!best) continue;
        const a2 = best.ancient, banks = best.shieldBanks.map((b2, k) => ({ b: b2, k })).filter((x) => (a2.emitterHealth?.[x.k] ?? 1) >= 0.18 && sim >= x.b.rebootUntil && x.b.energy < x.b.cap).sort((a3, b2) => a3.b.energy / a3.b.cap - b2.b.energy / b2.b.cap);
        if (!banks.length) continue;
        const b = banks[0].b, amount = Math.min(a.reserve, donor.d.link * 0.25 * donor.systems.core, b.cap - b.energy);
        if (amount <= 0) continue;
        b.energy += amount;
        a.reserve -= amount;
        ancientStats.linkedEnergy += amount;
        if (!b.online && b.energy >= b.cap * ANCIENT_WARD.restart) b.online = true;
        syncShieldTotal(best);
        ancientLinks.push({ from: donor, to: best, at: sim, amount });
        a.linkAt = sim;
        a.linkTarget = best.id;
      }
    }
    function updateAncients() {
      if (!ancientNodes.length || fleetWarfareEnabled) return;
      ancientClaims.clear();
      ancientNetworkClock -= DT;
      for (const s of ancientNodes) if (s.alive && !s.transit && s.warp <= 0) {
        for (const m of s.ancient?.mounts || []) if ((m.phase === "charging" || m.phase === "firing") && ancientTargetValid(s, m)) {
          const key = m.targetKind === "ship" ? m.target.id : m.target;
          ancientClaims.set(key, (ancientClaims.get(key) || 0) + 1);
        }
      }
      for (const s of ancientNodes) {
        if (!s.alive || shipsById.get(s.id) !== s) continue;
        const a = s.ancient;
        if (!a || s.transit || s.warp > 0) continue;
        serviceAncientShields(s);
        const power = clamp(s.systems.core, 0, 1);
        a.energy = Math.min(a.energyMax, a.energy + DT * (a.energyMax * 0.15) * power);
        a.mainActive = false;
        for (const m of a.mounts) {
          const spec = ANCIENT_WEAPONS[m.kind];
          m.scan -= DT;
          if (m.phase === "cooling") {
            m.timer = Math.max(0, m.timer - DT);
            m.heat = m.timer / spec.cool;
            if (m.timer <= 0) {
              m.phase = "idle";
              m.scan = 0;
              m.visual = null;
            }
            continue;
          }
          if (!ancientMountOnline(s, m) || s.retreating) {
            if (m.phase === "charging" || m.phase === "firing") ancientCooldown(m, true);
            continue;
          }
          if (labMode && !ancientTrial) continue;
          if (m.phase === "idle") {
            m.timer = Math.max(0, m.timer - DT);
            if (m.timer > 0) continue;
            if (m.scan <= 0 || !ancientTargetValid(s, m)) ancientTarget(s, m);
            if (!ancientTargetValid(s, m)) continue;
            const pos = terranMountPose(s, m), t = m.target, desired = Math.atan2(t.y - pos.y, t.x - pos.x);
            m.angle += clamp(angdiff(desired, m.angle), -spec.turn * DT, spec.turn * DT);
            const tolerance = m.kind === "judgement" ? 0.055 : m.kind === "corona" ? 0.12 : 0.1;
            const defenseBudget = m.kind === "corona" ? 0 : a.energyMax * 0.18;
            if (Math.abs(angdiff(desired, m.angle)) > tolerance || a.energy < spec.cost + defenseBudget) continue;
            if (!terranClearLane(s, pos.x, pos.y, t.x, t.y, 1)) {
              m.scan = 0.18;
              continue;
            }
            a.energy -= spec.cost;
            m.paid = spec.cost;
            m.phase = "charging";
            m.timer = spec.charge;
            m.heat = 0;
            m.pulse = 0;
          } else if (m.phase === "charging") {
            if (!ancientTargetValid(s, m)) {
              ancientCooldown(m, true);
              continue;
            }
            const t = m.target, pos = terranMountPose(s, m), desired = Math.atan2(t.y - pos.y, t.x - pos.x);
            m.angle += clamp(angdiff(desired, m.angle), -spec.turn * DT, spec.turn * DT);
            m.timer = Math.max(0, m.timer - DT);
            m.heat = 1 - m.timer / spec.charge;
            if (m.kind === "judgement") a.mainActive = true;
            if (m.timer <= 0) {
              m.phase = "firing";
              m.timer = spec.fire;
              m.pulse = 0;
              ancientStats.beamCycles++;
              if (m.kind === "judgement") {
                ancientStats.mainCycles++;
                a.exposedUntil = sim + spec.fire + 3;
              }
            }
          } else if (m.phase === "firing") {
            const t = m.target;
            if (ancientTargetValid(s, m)) {
              const pos = terranMountPose(s, m), desired = Math.atan2(t.y - pos.y, t.x - pos.x);
              m.angle += clamp(angdiff(desired, m.angle), -spec.turn * DT, spec.turn * DT);
            } else if (m.kind === "corona") {
              ancientCooldown(m, true);
              continue;
            }
            if (m.kind === "judgement") a.mainActive = true;
            const dt = Math.min(DT, m.timer);
            m.timer -= dt;
            m.pulse += spec.dps * (s.type === "flagship" ? 1.45 : 1) * dt * power;
            if (!m.visual || sim - m.visual.at > (m.kind === "corona" ? 0.04 : 0.09) || m.timer <= 1e-7) {
              traceAncientBeam(s, m, m.pulse);
              m.pulse = 0;
            }
            if (m.timer <= 1e-7) ancientCooldown(m);
          }
        }
        if (!(labMode && !ancientTrial) && !s.retreating && power > 0.2 && sim >= (s.godJammedUntil || 0)) {
          a.nextSpear -= DT;
          if (a.nextSpear <= 0 && a.energy >= 12 + a.energyMax * 0.18) {
            let target = s.target;
            if (!target?.alive || target.transit || target.warp > 0 || target.team === s.team || dist(s, target) > s.d.range) {
              let score = Infinity;
              target = null;
              for (const t of tactical.near(s.x, s.y, s.d.range + MAX_R, [])) {
                if (!t.alive || t.team === s.team || t.transit || t.warp > 0 || systemOf(t) !== systemOf(s)) continue;
                const d = dist(s, t);
                if (d > s.d.range) continue;
                const cost = d * (t.r < 20 ? 2.5 : 1);
                if (cost < score) {
                  score = cost;
                  target = t;
                }
              }
            }
            if (target && launchAncientSpear(s, target)) {
              a.energy -= 12;
              a.nextSpear = s.type === "bastion" ? 4.4 : 6.2;
            } else a.nextSpear = 0.4;
          }
        }
      }
      if (ancientNetworkClock <= 0) {
        ancientNetworkClock = 0.25;
        linkAncientWards();
      }
      if (tick % 60 === 0) ancientNodes = ancientNodes.filter((s) => s.alive);
    }
    function repairAncient(s) {
      if (!s.ancient) return;
      const a = s.ancient;
      a.integrityVersion = -1;
      a.integrityModel = null;
      a.emitterHealth = [1, 1, 1, 1];
      a.reserve = a.reserveMax;
      a.energy = a.energyMax;
      a.wardJammedUntil = 0;
      a.serviceElapsed = 0;
      for (const m of a.mounts) m.integrity = 1;
      for (const b of s.shieldBanks) {
        b.cap = a.capBase;
        b.energy = b.cap;
        b.online = true;
        b.rebootUntil = 0;
        b.lastHit = -1e3;
      }
      s.shieldCap = s.d.shield;
      s.shieldRegen = s.d.shieldRegen * (1 - ANCIENT_WARD.sustained);
      syncShieldTotal(s);
    }
    function ancientResetWorld() {
      if (!isAncientSide(1)) return;
      const rename = { 11: "OUTER COVENANT GATE", 12: "RELIQUARY FOUNDRY", 13: "SILENT WATCH", 14: "THE MEMORY CRADLE", 15: "OBELISK SANCTUM", 16: "THRONE OF DAWN", 24: "ETERNAL VIGIL", 25: "AWAKENING FORGE", 26: "AEON RELAY" };
      for (const [i, name] of Object.entries(rename)) if (sites[Number(i)]) sites[Number(i)].name = name;
      for (const body of bodies) if (body.system === 2 && body.kind !== "star") body.tint = "#dfd1a516";
      buildSiteButtons();
    }
    function loadAncientEncounter() {
      const routedCommand = routeSimulationAction("loadAncientEncounter", arguments);
      if (routedCommand) return routedCommand;
      if (shouldDeferGameAction()) {
        deferGameAction(loadAncientEncounter);
        return;
      }
      const save = { ...options };
      if (!isAncientSide(1)) setFaction(1, "ancients", true);
      fractureLab();
      labOptions = save;
      for (const s of ships) s.alive = false;
      ships = [];
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      groups = [];
      rounds = [];
      wrecks = [];
      chips = [];
      particles = [];
      pending = [];
      selected.clear();
      shipsById.clear();
      sg.build([]);
      tactical.build([]);
      debrisGrid.build([]);
      damageBatch.clear();
      resetCombat();
      ancientTrial = true;
      humanTrial = true;
      combatRange = true;
      rangeShooter = rangeTarget = null;
      rangeTimer = 1e3;
      labMode = true;
      const h = spawn(0, isMilitiaSide(0) ? "cruiser" : "battleship", CX - 1650, CY - 240, false), h2 = spawn(0, isMilitiaSide(0) ? "cruiser" : "battleship", CX - 1330, CY + 440, false), escort = spawn(0, "cruiser", CX - 1060, CY - 780, false);
      const flagship = spawn(1, trialHull(1, "flagship"), CX + 1e3, CY - 130, false), reliquary = spawn(1, trialHull(1, "carrier"), CX + 2e3, CY + 510, false), sentinel = spawn(1, "cruiser", CX + 580, CY + 810, false);
      for (const s of [h, h2, escort, flagship, reliquary, sentinel]) if (s) {
        s.order = { kind: "hold", x: s.x, y: s.y };
        s.scan = 0.1;
        s.target = s.team ? h : flagship;
        s.angle = s.turret = s.team ? Math.PI : 0;
        s.aiNext = 9999;
        s.jumpCooldown = 9999;
        for (const m of s.ancient?.mounts || []) {
          m.angle = s.angle;
          m.timer = 0.25 + m.id * 0.18;
        }
      }
      const g = squad(0, "fighter", CX - 860, CY + 50, 12, false);
      for (const f of g.members) {
        f.target = flagship;
        f.order = { kind: "attack", id: flagship.id };
        f.aiNext = 9999;
        f.angle = 0;
      }
      sg.build(ships);
      tactical.build(ships);
      followId = null;
      selected.add(flagship.id);
      camera = { x: CX + 130, y: CY + 80, z: 20, tx: CX + 130, ty: CY + 80, tz: 20 };
      syncZoom();
      mode = "observe";
      $("cut").setAttribute("aria-pressed", "false");
      paused = false;
      setSimulationSpeed(0.75);
      $("pause").textContent = "Pause";
      log("THE ANCIENTS \xB7 their silence was not extinction", 1);
      notice("Ancient incursion replaces the sector. Select a relic to inspect its wards. Reset sector restores the campaign.");
      updateHUD();
    }
    function trialHull(team, type) {
      return factionHullAllowed(team, type) ? type : "cruiser";
    }
    function hiveSide() {
      return factionChoice[deployTeam] === "xenohive" ? deployTeam : factionChoice[1] === "xenohive" ? 1 : factionChoice[0] === "xenohive" ? 0 : -1;
    }
    function eligibleDeploymentSide(type) {
      return factionCanDeploy(deployTeam, type) ? deployTeam : factionCanDeploy(0, type) ? 0 : factionCanDeploy(1, type) ? 1 : -1;
    }
    function reinforcementsEnabled(team) {
      return options.reinforce && (team ? options.reinforceAttacker : options.reinforceDefender);
    }
    function warpAnchorReady(n, team) {
      return !!(experience.concordWarp && n?.type === "anchor" && n.owner === team && n.supply[team] && !n.contested);
    }
    function controlledAnchorArrival(team, system, goal) {
      let best = null, distance = Infinity;
      for (const n of sites) {
        if (n.system !== system || !warpAnchorReady(n, team)) continue;
        const d = goal ? Math.hypot(n.x - goal.x, n.y - goal.y) : Math.abs(n.id - 6);
        if (d < distance) {
          distance = d;
          best = n;
        }
      }
      return best;
    }
    function concordArrival(team) {
      const n = sites[6];
      return experience.concordWarp && n?.owner === team && n.supply[team] && !n.contested ? n : null;
    }
    function fighterAgility(s) {
      return experience.pilots === "tactical" && experience.agileFighters && s.type === "fighter";
    }
    function flightAcceleration(s) {
      const a = s.d.a * (!fleetWarfareEnabled && fighterAgility(s) ? 1.6 : 1);
      return hasComponentShips && s.componentState ? a * clamp(s.systems.engine, 0, 1) : a;
    }
    function flightTurn(s) {
      const turn = s.d.turn * (!fleetWarfareEnabled && fighterAgility(s) ? 1.45 : 1);
      return hasComponentShips && s.componentState ? turn * clamp((0.15 * s.systems.engine + 0.85 * s.componentState.output.turn / Math.max(1, s.componentState.initial.turn) * s.componentState.output.power) * (s.componentState.output.bridge > 0 ? 1 : 0), 0, 1) : turn;
    }
    function sensorRange(s) {
      if (!hasComponentShips || !s.componentState) return s.d.sensor;
      const state = s.componentState;
      return Math.min(s.d.sensor, 500 + Math.max(0, s.d.sensor - 500) * clamp(state.output.sensor / Math.max(1, state.initial.sensor) * state.output.power, 0, 1));
    }
    function setSandboxOption(key, value) {
      const routedCommand = routeSimulationAction("setSandboxOption", arguments);
      if (routedCommand) return routedCommand;
      if (!["agileFighters", "squadrons", "concordWarp", "combatGuides", "factionCues"].includes(key)) return;
      if (shouldDeferGameAction()) {
        deferGameAction(() => setSandboxOption(key, value));
        return;
      }
      experience[key] = !!value;
      squadronIndex = null;
      v2WingIndex = v2MachineIndex = null;
      if (key === "agileFighters" || key === "squadrons") for (const s of ships) {
        s.aiVel = null;
        if (s.pilot) {
          s.pilot.hasSteer = false;
          s.pilot.regroupUntil = 0;
        }
        if (key === "squadrons" && s.group) delete s.group.strike;
      }
      sandboxControls();
    }
    let squadronIndex = null;
    function squadronKey(s) {
      return s.team + ":" + systemOf(s) + ":" + s.objective;
    }
    function squadronPlan(s) {
      if (!experience.squadrons || experience.pilots !== "tactical" || s.order || s.retreating || s.transit || s.r >= 20) return null;
      if (gameEdition !== "v1") return v2SquadronPlan(s);
      if (squadronIndex?.tick !== tick || squadronIndex.ships !== ships) {
        const index = { tick, ships, wings: /* @__PURE__ */ new Map() };
        for (const o of ships) {
          if (!o.alive || o.transit || o.warp > 0 || o.type !== "bomber" || o.order) continue;
          const key = squadronKey(o);
          if (!index.wings.has(key)) index.wings.set(key, o);
        }
        squadronIndex = index;
      }
      const wing = squadronIndex.wings.get(squadronKey(s)), group = s.group || wing?.group;
      if (!wing || !group) return null;
      if (!group.strike || sim >= group.strike.reviewAt) {
        const members = group.members.filter((o) => o.alive && !o.transit && !o.order && !o.retreating && systemOf(o) === systemOf(s));
        const lead = members.find((o) => o.type === "bomber") || wing;
        const target = lead.target?.alive && !lead.target.transit && lead.target.team !== s.team ? lead.target : null;
        const old = group.strike, changed = old?.targetId !== (target?.id || 0);
        group.strike = {
          targetId: target?.id || 0,
          leaderId: lead.id,
          x: lead.x,
          y: lead.y,
          reviewAt: sim + 0.75,
          launchAt: changed ? sim + 2.4 : old.launchAt,
          withdrawUntil: old?.withdrawUntil || 0
        };
        if (target && group.members.some((o) => o.alive && (o.retreating || o.structure < 0.3))) group.strike.withdrawUntil = sim + 3;
      }
      return { wing, plan: group.strike };
    }
    function squadronTarget(s) {
      const state = squadronPlan(s), target = shipsById.get(state?.plan.targetId);
      if (!target?.alive || target.transit || target.warp > 0 || target.team === s.team || systemOf(target) !== systemOf(s) || dist(s, target) > sensorRange(s)) return null;
      if (s.type === "bomber") return target;
      return null;
    }
    function squadronGoal(s, t) {
      if (!experience.squadrons || experience.pilots !== "tactical" || s.order || s.retreating || s.transit || s.r >= 20) return null;
      const p = shipPilot(s), escort = shipsById.get(s.escortId);
      if (s.escortId && !escort?.alive && p.lostEscort !== s.escortId) {
        p.lostEscort = s.escortId;
        p.regroupUntil = sim + 4;
        p.regroupX = s.group?.x ?? s.x;
        p.regroupY = s.group?.y ?? s.y;
      }
      if (sim < (p.regroupUntil || 0)) {
        p.phase = "Regroup";
        p.reason = "Carrier lost. Reforming with the surviving wing before returning to combat.";
        s.aiMode = "WING / REGROUP";
        return { x: p.regroupX + p.side * 120, y: p.regroupY + (s.id % 7 - 3) * 55, stop: true };
      }
      if (frontlineCommitment && s.type === "fighter" && t) return null;
      const state = squadronPlan(s);
      if (!state) return null;
      const { wing, plan } = state;
      if (gameEdition === "v3" && !plan.targetId && !wing.retreating && sim >= (plan.withdrawUntil || 0)) return null;
      if (s.type === "bomber" && plan.targetId === t?.id && sim < plan.launchAt) {
        const a = Math.atan2(s.y - t.y, s.x - t.x), r = Math.max(t.r + 600, s.d.range * 0.9);
        p.phase = "Rally strike";
        p.reason = "Rallying for a shared bombing window. Individual attack passes follow launch.";
        s.aiMode = "STRIKE WING / RALLY";
        return { x: t.x + Math.cos(a) * r - Math.sin(a) * p.side * 90, y: t.y + Math.sin(a) * r + Math.cos(a) * p.side * 90, stop: true };
      }
      if (s.type === "fighter" && (wing.retreating || sim < plan.withdrawUntil || !t || t.r >= 20) && dist(s, wing) < sensorRange(s)) {
        p.phase = wing.retreating || sim < plan.withdrawUntil ? "Cover withdrawal" : "Cover strike";
        p.reason = wing.retreating || sim < plan.withdrawUntil ? "Covering the withdrawal of a damaged strike wing." : "Covering the strike wing and intercepting threats to its bombers.";
        s.aiMode = "FIGHTER COVER / STRIKE WING";
        const a = wing.angle, r = 120 + s.id % 5 * 35;
        return { x: wing.x + Math.cos(a) * r - Math.sin(a) * p.side * 100, y: wing.y + Math.sin(a) * r + Math.cos(a) * p.side * 100 };
      }
      return null;
    }
    function v2SquadronPlan(s) {
      if (v2WingIndex?.tick !== tick || v2WingIndex.ships !== ships) {
        const index2 = v2WingIndex && v2WingIndex.ships === ships ? v2WingIndex : { grid: new Grid(1200), leaders: [], byId: /* @__PURE__ */ new Map(), byGroup: /* @__PURE__ */ new Map() };
        index2.tick = tick;
        index2.ships = ships;
        index2.leaders.length = 0;
        index2.byId.clear();
        index2.byGroup.clear();
        for (const o of ships) {
          if (!o.alive || o.transit || o.warp > 0 || o.type !== "bomber" || o.order || o.retreating) continue;
          const key2 = o.group ? o.team + ":" + o.group.id : "ship:" + o.id;
          if (index2.byGroup.has(key2)) continue;
          index2.byGroup.set(key2, o);
          index2.byId.set(o.id, o);
          index2.leaders.push(o);
        }
        index2.grid.build(index2.leaders);
        v2WingIndex = index2;
      }
      const index = v2WingIndex, p = shipPilot(s), key = squadronKey(s);
      let wing = s.type === "bomber" ? index.byGroup.get(s.group ? s.team + ":" + s.group.id : "ship:" + s.id) : index.byId.get(p.wingId);
      const withdrawing = gameEdition === "v3" && s.type === "fighter" ? shipsById.get(p.wingId) : null;
      if (withdrawing?.retreating) wing = withdrawing;
      const eligible = (o) => o && o.alive && !o.transit && o.warp <= 0 && !o.order && (!o.retreating || o === withdrawing) && squadronKey(o) === key && (s.type === "bomber" || dist(s, o) <= sensorRange(s));
      if (!eligible(wing) || s.type !== "bomber" && sim >= (p.wingCommitUntil || 0) && !(wing === withdrawing && wing?.retreating)) {
        let best = null, score = Infinity;
        for (const o of index.grid.near(s.x, s.y, sensorRange(s), [])) {
          if (!eligible(o)) continue;
          const value = dist(s, o) * (s.escortId && s.escortId === o.escortId ? 0.65 : 1);
          if (value < score || value === score && o.id < (best?.id || Infinity)) {
            best = o;
            score = value;
          }
        }
        wing = best;
        p.wingId = wing?.id || null;
        p.wingCommitUntil = sim + 2;
      }
      if (!wing) return null;
      const owner2 = wing.group || shipPilot(wing);
      const members = wing.group?.members || [wing];
      if (!owner2.strike || sim >= owner2.strike.reviewAt) {
        const target = wing.target?.alive && !wing.target.transit && wing.target.warp <= 0 && wing.target.team !== s.team && systemOf(wing.target) === systemOf(wing) && dist(wing, wing.target) <= wing.d.sensor ? wing.target : null;
        const old = owner2.strike, changed = old?.targetId !== (target?.id || 0);
        owner2.strike = { targetId: target?.id || 0, leaderId: wing.id, x: wing.x, y: wing.y, reviewAt: sim + 0.75, launchAt: changed ? sim + 2.4 : old.launchAt, withdrawUntil: old?.withdrawUntil || 0 };
        if (target && members.some((o) => o.alive && (o.retreating || o.structure < 0.3))) owner2.strike.withdrawUntil = sim + 3;
      }
      return { wing, plan: owner2.strike };
    }
    function v2MachineNetwork(s) {
      if (s.order || s.retreating || s.transit || s.warp > 0) return null;
      if (v2MachineIndex?.tick !== tick || v2MachineIndex.ships !== ships) {
        const index = v2MachineIndex && v2MachineIndex.ships === ships ? v2MachineIndex : { grid: new Grid(1800), foundries: [], circuits: /* @__PURE__ */ new Map(), members: /* @__PURE__ */ new Map() };
        index.tick = tick;
        index.ships = ships;
        index.foundries.length = 0;
        index.circuits.clear();
        index.members.clear();
        for (const o of ships) if (o.alive && !o.transit && o.warp <= 0 && o.factionKey === "machine" && !o.order && !o.retreating && CARRIER_CLASSES.has(o.type)) {
          index.foundries.push(o);
          index.circuits.set(o.id, { foundry: o, focus: null });
        }
        index.grid.build(index.foundries);
        const nearby = [];
        for (const o of ships) {
          if (!o.alive || o.transit || o.warp > 0 || o.factionKey !== "machine" || o.order || o.retreating) continue;
          let foundry = index.circuits.get(o.id)?.foundry || index.circuits.get(o.escortId)?.foundry;
          const local = (f) => f && f.team === o.team && systemOf(f) === systemOf(o) && dist(o, f) <= sensorRange(o);
          if (!local(foundry)) {
            foundry = null;
            let score = Infinity;
            for (const f of index.grid.near(o.x, o.y, sensorRange(o), nearby)) if (local(f)) {
              const d = dist(o, f);
              if (d < score || d === score && f.id < (foundry?.id || Infinity)) {
                score = d;
                foundry = f;
              }
            }
          }
          if (!foundry) continue;
          const circuit = index.circuits.get(foundry.id);
          index.members.set(o.id, circuit);
          const target = o.target;
          if (target?.alive && !target.transit && target.warp <= 0 && target.team !== o.team && systemOf(target) === systemOf(o) && dist(o, target) <= sensorRange(o) && (!circuit.focus || target.r > circuit.focus.r)) circuit.focus = target;
        }
        v2MachineIndex = index;
      }
      return v2MachineIndex.members.get(s.id) || null;
    }
    function emptyChronicle() {
      return { damage: [0, 0], losses: [0, 0], events: [], heroes: {}, concordOwner: -1 };
    }
    let battleChronicle = emptyChronicle();
    function chronicleEvent(text, team = -1) {
      battleChronicle.events.unshift({ text, team, at: sim });
      if (battleChronicle.events.length > 40) battleChronicle.events.pop();
    }
    function chronicleDamage(target, amount, team, source) {
      if (target.isWreck || team < 0 || team > 1 || team === target.team || !Number.isFinite(amount) || amount <= 0) return;
      battleChronicle.damage[team] += amount;
      const ship = shipsById.get(source);
      if (!ship || ship.team !== team) return;
      const h = battleChronicle.heroes[source] || (battleChronicle.heroes[source] = { id: source, team, name: ship.vesselName || hullName(ship), damage: 0, kills: 0 });
      h.damage += amount;
      target.chronicleSource = source;
    }
    function updateChronicleControl() {
      const n = sites[6];
      if (!n || labMode) return;
      if (battleChronicle.concordOwner !== n.owner) {
        battleChronicle.concordOwner = n.owner;
        chronicleEvent(n.owner < 0 ? "Concord is neutral" : FACTIONS[n.owner] + " took Concord", n.owner);
      }
    }
    function sandboxControls(...args) {
      return host.view?.("sandboxControls", args);
    }
    let savedAncientLinks = [];
    let savedSpecialistRoundRegistries = null;
    function specialistSaveState() {
      return {
        droneSerial,
        biterSerial,
        biterEpoch,
        biterTrial,
        ancientTrial,
        ancientNetworkClock,
        biterStats: { ...biterStats },
        ancientStats: { ...ancientStats },
        ancientLinks: ancientLinks.map((l) => ({ from: l.from.id, to: l.to.id, at: l.at, amount: l.amount }))
      };
    }
    function restoreSpecialistState(v) {
      droneSerial = Number.isFinite(v?.droneSerial) ? v.droneSerial : 0;
      biterSerial = Number.isFinite(v?.biterSerial) ? v.biterSerial : 0;
      if (Number.isFinite(v?.biterEpoch)) biterEpoch = v.biterEpoch;
      biterTrial = v?.biterTrial === true;
      ancientTrial = v?.ancientTrial === true;
      ancientNetworkClock = Number.isFinite(v?.ancientNetworkClock) ? v.ancientNetworkClock : 0;
      if (v?.biterStats) Object.assign(biterStats, v.biterStats);
      if (v?.ancientStats) Object.assign(ancientStats, v.ancientStats);
      savedAncientLinks = Array.isArray(v?.ancientLinks) ? v.ancientLinks : [];
    }
    function restoreSpecialistRegistries() {
      ancientNodes = ships.filter((s) => s.ancient);
      ancientClaims.clear();
      ancientLinks = savedAncientLinks.map((l) => ({ ...l, from: shipsById.get(l.from), to: shipsById.get(l.to) })).filter((l) => l.from && l.to);
      savedAncientLinks = [];
      ramDrones = savedSpecialistRoundRegistries ? savedSpecialistRoundRegistries.ramDrones : rounds.filter((p) => p.ramDrone && !p._gone && !p._intercepted);
      ramDroneGrid.build(ramDrones);
      biters = savedSpecialistRoundRegistries ? savedSpecialistRoundRegistries.biters : rounds.filter((p) => p.biter && !p._gone && !p._intercepted);
      savedSpecialistRoundRegistries = null;
      biterClaims.clear();
      biterFlocks.clear();
      rebuildBiterGrid();
      for (const p of ramDrones) droneSerial = Math.max(droneSerial, p.ramDrone.id || 0);
      for (const p of biters) biterSerial = Math.max(biterSerial, p.biter.id || 0);
    }
    const MACHINE_WEAPONS = {};
    let machineCircuit = null;
    function machineNetwork(s) {
      if (s.factionKey !== "machine" || !experience.factionTactics || experience.pilots !== "tactical") return null;
      if (gameEdition !== "v1") return v2MachineNetwork(s);
      if (machineCircuit?.tick !== tick || machineCircuit.ships !== ships) {
        const circuits = /* @__PURE__ */ new Map();
        for (const o of ships) {
          if (!o.alive || o.transit || o.warp > 0 || o.factionKey !== "machine" || o.order || o.retreating) continue;
          const key = o.team + ":" + systemOf(o);
          let c = circuits.get(key);
          if (!c) {
            c = { foundry: null, focus: null };
            circuits.set(key, c);
          }
          if (CARRIER_CLASSES.has(o.type) && (!c.foundry || o.type === "flagship" && c.foundry.type !== "flagship")) c.foundry = o;
          if (o.target?.alive && !o.target.transit && o.target.team !== o.team && (!c.focus || o.target.r > c.focus.r)) c.focus = o.target;
        }
        machineCircuit = { tick, ships, circuits };
      }
      return machineCircuit.circuits.get(s.team + ":" + systemOf(s));
    }
    function machineTarget(s) {
      if (s.order || s.retreating) return null;
      const target = machineNetwork(s)?.focus;
      return s.r >= 20 && target?.alive && target.r >= 20 && target.warp <= 0 && systemOf(target) === systemOf(s) && dist(s, target) < sensorRange(s) ? target : null;
    }
    function machineCombatGoal(s, t) {
      const circuit = machineNetwork(s), foundry = circuit?.foundry;
      if (!circuit || s.order || s.retreating) return null;
      const p = shipPilot(s), dd = dist(s, t);
      if (foundry && (!frontlineCommitment || s.type !== "fighter") && (gameEdition === "v1" || foundry.alive && !foundry.transit && foundry.warp <= 0) && s !== foundry && ["fighter", "frigate", "destroyer"].includes(s.type) && t.r >= 20 && dist(s, foundry) < sensorRange(s)) {
        const a = Math.atan2(t.y - foundry.y, t.x - foundry.x), r = foundry.r + 220 + s.id % 5 * 60, side = p.side;
        p.phase = "Lattice screen";
        p.reason = "Protecting " + hullName(foundry) + " while its foundry assembles support. Local threats remain individual targets.";
        s.aiMode = "LATTICE / FOUNDRY SCREEN";
        return { x: foundry.x + Math.cos(a) * r - Math.sin(a) * side * (90 + s.r), y: foundry.y + Math.sin(a) * r + Math.cos(a) * side * (90 + s.r), stop: true };
      }
      if (s.type === "fighter" && t.r < 20 && dd < 65 && sim >= (p.machineBreakUntil || 0)) {
        const a = Math.atan2(s.y - t.y, s.x - t.x) + p.side * 0.5;
        p.machineBreakUntil = sim + 1.1;
        p.machineBreakX = t.x + Math.cos(a) * 280;
        p.machineBreakY = t.y + Math.sin(a) * 280;
      }
      if (s.type === "fighter" && sim < (p.machineBreakUntil || 0)) {
        p.phase = "Vector break";
        p.reason = "Finishing a fixed vector escape before another pursuit pass.";
        return { x: p.machineBreakX, y: p.machineBreakY };
      }
      return null;
    }
    function rebuildMachineFaction() {
      const original = FACTION_LIBRARY[1].machine;
      FACTION_LIBRARY[1].machine = {
        ...original,
        name: "Machine Intelligence",
        deployLabel: "Machine Intelligence",
        short: "machine",
        color: "#80e5db",
        descriptor: "A distributed intelligence in graphite lattice chassis. Vector interceptors screen network escorts; Anchor foundries reclaim wreck mass and assemble support behind precise long-range gauss lines. Vulnerable hulls rely on interception instead of shields.",
        names: { fighter: "Vector needle", bomber: "Breach drone", frigate: "Link escort", destroyer: "Partition cutter", cruiser: "Array siege cruiser", battleship: "Nullspace siege engine", carrier: "Anchor foundry", flagship: "Root intelligence", bastion: "Citadel assembly node", spear: "Axiom accelerator" },
        palette: ["#000000", "#779793", "#233a3b", "#426764", "#80e5db", "#b9eee8", "#102829", "#ccece8", "#537975", "#e9fff9"]
      };
      ART_PALETTES.machine = { hull: "#779793", shadow: "#233a3b", trim: "#80e5db", dark: "#102829", bright: "#e9fff9", accent: "#80e5db" };
      VESSEL_NAMES.machine = ["ROOT / ZERO", "ANCHOR / NINE", "VECTOR / SEVEN", "NULL / ORIGIN", "CITADEL / FOUR", "AXIOM / PRIME", "LINK / ECHO", "PARTITION / SIX", "ARRAY / ONE"];
      FACTION_TACTICS.machine = { ...FACTION_TACTICS.machine, name: "Distributed lattice", detail: "Vector drones intercept; network escorts screen foundries; siege hulls share detected capital targets.", range: 0.78, band: 0.18, escape: 25, commit: 2.2, bomberBias: 0.38, screenBias: 0.35 };
      ESC_PROFILES.machine = { title: "DISTRIBUTED LATTICE / PHYSICAL ARSENAL", note: "Axiom gauss rails concentrate on detected capitals. Clockwork interceptors protect foundries. Breach pods overload hit shield banks with real disruptor projectiles; depleted shields expose the connected chassis. Wreck reclaim and fabrication retain their physical production rules." };
      const kits = { fighter: ["Vector flechette repeater", "autocannon", "#80e5db", 1.3, 0.78, 0.5], bomber: ["Breach induction slug", "disruptor", "#bf93ff", 1.1, 1.1, 1.8], frigate: ["Link coil repeater", "rail", "#80e5db", 1.3, 0.95, 1], destroyer: ["Partition gauss battery", "gauss", "#a4ede7", 1.55, 1.05, 1], cruiser: ["Array gauss accelerator", "gauss", "#b5fff3", 1.65, 1.1, 1], battleship: ["Nullspace mass accelerator", "rail", "#d8fff6", 1.7, 1.15, 1], carrier: ["Clockwork screen battery", "autocannon", "#80e5db", 1.35, 0.8, 0.8], flagship: ["Root induction accelerator", "disruptor", "#bf93ff", 1.5, 1.15, 1.7], bastion: ["Citadel gauss battery", "gauss", "#a4ede7", 1.55, 1.1, 1], spear: ["Axiom long-rod rail", "rail", "#d8fff6", 1.8, 1.1, 1] };
      for (const [type, k] of Object.entries(kits)) MACHINE_WEAPONS[type] = { ...WEAPONS.machine, label: k[0], kind: k[1], color: k[2], speed: k[3], damage: k[4], shield: k[5], penetration: k[1] === "rail" ? 2 : 1, pellets: 1, ricochet: k[1] === "rail", jam: k[1] === "disruptor" ? 2 : 0 };
      ESC_AMMO.lattice = { ...ESC_AMMO.gauss, label: "Axiom gauss slug", color: "#b5fff3", penetration: 2.1 };
      ESC_AMMO.clockwork = { ...ESC_AMMO.sentinel, label: "Clockwork interceptor", color: "#80e5db" };
      ESC_AMMO.breach = { ...ESC_AMMO.disruptor, label: "Breach induction pod", color: "#bf93ff", shield: 1.7, jam: 2, splash: 38 };
      ESC_GUNS.lattice = { ...ESC_GUNS.gauss, label: "Axiom gauss array", ammo: "lattice", charge: 0.72, cool: 5.1, speed: 1560, damage: 112 };
      ESC_GUNS.clockwork = { ...ESC_GUNS.sentinel, label: "Clockwork defense lattice", ammo: "clockwork", cool: 1.05, tracking: 5.8 };
      ESC_GUNS.breach = { ...ESC_GUNS.siegepod, label: "Breach induction rack", ammo: "breach", speed: 530, damage: 145, splash: 38 };
    }
    function installStockCatalog() {
      installAncientCatalog();
      rebuildMachineFaction();
      const catalog = { ...FACTION_LIBRARY[0], ...FACTION_LIBRARY[1] };
      Object.assign(FACTION_LIBRARY[0], catalog);
      Object.assign(FACTION_LIBRARY[1], catalog);
    }
    function setupSandboxUI(...args) {
      return host.view?.("setupSandboxUI", args);
    }
    function writePrefs(...args) {
      return host.view?.("writePrefs", args);
    }
    function reflectPrefsToControls(...args) {
      return host.view?.("reflectPrefsToControls", args);
    }
    const v2DefaultRules = v2RuleSettings();
    root.__living = { options: livingOptions, ledger() {
      return ledger;
    }, crewTables: CREW_COMPLEMENTS, build: modelTemplate, destroyShip: explodeWreck, resetLedger, registerCrew, recordCasualty, model: modelTemplate };
    root.__debris = { options: debrisCleanup, hulkGraceSeconds: SPENT_HULK_GRACE, spentHulkEligible, retireSpentHulks, setSpentHulks, setLifetime: setDebrisLifetime, clear: clearBattleDebris, opacity: debrisOpacity, makeFragment, chipAt, query(x, y, r) {
      return debrisGrid.near(x, y, r, []);
    } };
    root.__test = { state() {
      return { ...catastropheEnabled || exoticsEnabled ? { collateralCounts } : {}, debrisCleanup, systems: SYSTEMS, interstellar, escalationStats, escalationOptions, arsenalTrial, terranStats, terranOptions, humanTrial, ships, rounds, rocks, statics, groups, sim, tick, owner, capture, fortFired, kills, launched, pending, camera, selected: [...selected], paused, mode, wrecks, chips, destruction, options, labMode, sites, bodies, warWave, homeTimer, siteCounts, warCounters, jumps, repairs, sectorCaptures, factionChoice, FACTIONS, COLORS, combatStats, combatRange, hitEffects };
    }, refreshSpatialIndex() {
      sg.build(ships);
      tactical.build(ships);
      rg.build(statics);
      debrisGrid.build(wrecks);
    }, perf(on) {
      return arguments.length ? perfRecorder.enable(on) : perfRecorder.report();
    }, rngState() {
      return seed;
    }, pause(value = true) {
      paused = value;
      accum = 0;
      $("pause").textContent = paused ? "Resume" : "Pause";
    }, invariants() {
      let finite = true, minRock = Infinity, drift = 0, pairs = 0;
      for (const s of ships) {
        if (!s.alive) continue;
        if (s.transit) continue;
        finite = finite && [s.x, s.y, s.vx, s.vy, s.hp, s.angle].every(Number.isFinite);
        for (const a of rg.near(s.x, s.y, s.r + 180, [])) minRock = Math.min(minRock, Math.hypot(s.x - a.x, s.y - a.y) - s.r - a.r);
        for (const b of sg.near(s.x, s.y, s.r + MAX_R, [])) if (b.alive && b.id > s.id && Math.hypot(s.x - b.x, s.y - b.y) < (s.r + b.r) * 0.9) pairs++;
      }
      for (const p of rounds) {
        drift = Math.max(drift, Math.abs(p.vx - p.ivx), Math.abs(p.vy - p.ivy));
        finite = finite && [p.x, p.y, p.vx, p.vy].every(Number.isFinite);
      }
      return { finite, minRock, projectileDrift: drift, validVelocityEvents: rounds.every((p) => !p.velocityEvents || fleetWarfareEnabled && ["layered armor ricochet", "layered material penetration"].includes(p.lastVelocityReason) || (["armor ricochet", "armor penetration", "asteroid ricochet", "shield absorption"].includes(p.lastVelocityReason) || p.guided && p.lastVelocityReason === "guided seeker thrust" || p.sciFiGuide && p.lastVelocityReason === "powered plasma guidance" || p.veyraDisc && p.lastVelocityReason === "Veyra lens convergence" || p.ramDrone && p.lastVelocityReason === "ram drone thrust" || p.biter && p.lastVelocityReason === "biter swarm thrust")), visualOverlapPairs: pairs, ships: ships.filter((s) => s.alive).length, rounds: rounds.length, sim };
    }, rosterAudit() {
      const live = { fighters: [0, 0], bastions: [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()] };
      for (const s of ships) {
        if (!s.alive) continue;
        if (s.type === "fighter") live.fighters[s.team]++;
        if (s.type === "bastion") live.bastions[s.team].add(s.id);
      }
      const mismatches = [];
      for (let t = 0; t < 2; t++) {
        if (live.fighters[t] !== unitRoster.fighters[t]) mismatches.push("fighters team " + t + ": live " + live.fighters[t] + " vs roster " + unitRoster.fighters[t]);
        const rosterIds = /* @__PURE__ */ new Set();
        for (const o of unitRoster.bastions[t]) rosterIds.add(o.id);
        for (const id2 of live.bastions[t]) if (!rosterIds.has(id2)) mismatches.push("bastion " + id2 + " team " + t + " alive in ships but missing from roster");
        for (const id2 of rosterIds) if (!live.bastions[t].has(id2)) mismatches.push("bastion " + id2 + " team " + t + " in roster but not alive in ships");
      }
      return { fighters: [live.fighters[0], live.fighters[1]], bastions: [live.bastions[0].size, live.bastions[1].size], mismatches };
    }, __save: { getExtra() {
      return { ...fleetWarfareEnabled ? { fleetWarfare: { version: FleetBalance.VERSION, planner: fleetPlanner.capture(), stats: { ...fleetStats }, hits: hitEffects.map((e) => ({ ...e })), events: committedFleetEvents.map((e) => ({ ...e })), eventSerial: fleetEventSerial } } : {}, ...weaponFeelEnabled ? { weaponFeel: WeaponFeel.VERSION } : {}, ...enduranceEnabled ? { hullEndurance: WeaponFeel.ENDURANCE } : {}, ...arenaActive() ? { arena: CustomFactions.clone(arenaState), arenaGods: { version: 1, serial: godSerial, stats: { ...godStats }, fields: godFields.map((e) => ({ ...e, hits: [...e.hits] })) } } : {}, ...sciFiEnabled ? { sciFi: SciFi.VERSION, sciFiState: sciFi.capture() } : {}, ...frontierEnabled ? { frontier: Frontier.VERSION } : {}, ...(compactFighters || (capitalAdvanceEnabled || spentHulksEnabled) && gameEdition === "v3") && !catastropheEnabled && !exoticsEnabled ? { player: { format: 1, rules: v2RuleSettings() } } : {}, ...catastropheEnabled || exoticsEnabled ? { player: { format: 1, rules: v2RuleSettings() }, collateralCounts: collateralCounts.slice(), catastrophePreferences: { enabled: catastrophePrefs.enabled, reducedFlash: catastrophePrefs.reducedFlash, cinematicSlowdown: catastrophePrefs.slowdown } } : {}, ...catastropheEnabled ? { catastrophe: Destruction.VERSION, catastropheState: catastrophe.capture(), ...cinematicRestore ? { cinematicState: { ...cinematicRestore } } : {} } : {}, ...exoticsEnabled ? { exotics: Expansion.VERSION, exoticState: exotic.snapshot() } : {}, ...combatPresentation ? { effects: fleetWarfareEnabled && cleanVisuals ? "effects-v4" : weaponFeelEnabled && cleanVisuals ? "effects-v3" : "effects-v2" } : {}, ...refinedFlight ? { flight: Visual.VERSION } : {}, ...activeFactions.size ? { customFactions: [...activeFactions.values()].map(CustomFactions.clone) } : {}, ...battleScene ? { studioScene: CustomFactions.clone(battleScene) } : {}, ...gameEdition !== "v1" || battleSeed !== null ? { v2: { edition: gameEdition, assets: V2Assets.VERSION, seed: battleSeed, ...spentHulksEnabled && gameEdition === "v3" ? { spentHulks: SPENT_HULKS_VERSION } : {}, ...capitalAdvanceEnabled && gameEdition === "v3" ? { capitalAdvance: CapitalTactics.VERSION } : {}, ...hullDesignsEnabled && gameEdition === "v3" ? { hullDesigns: Components.HULL_DESIGNS_VERSION } : {}, ...fighterBlastersEnabled && gameEdition === "v3" ? { fighterBlasters: Components.FIGHTER_BLASTERS_VERSION } : {}, ...nukesEnabled ? {} : { nukes: NO_NUKES_VERSION }, ...fighterSafetyEnabled && compactFighters && gameEdition === "v3" && catastropheEnabled ? { fighterSafety: Destruction.FIGHTER_SAFETY_VERSION } : {}, ...compactFighters && gameEdition === "v3" ? { compactFighters: Combat.COMPACT_FIGHTERS_VERSION } : {}, ...armamentRefit ? { armaments: Components.REFIT_VERSION } : {}, ...battlePacing ? { pacing: Pacing.VERSION } : {}, ...warshipCombat ? { combat: Combat.VERSION } : {}, ...frontlineCommitment ? { frontline: Frontline.VERSION, frontlineOrders: frontlineOrders() } : {}, ...doctrineCommitment && frontlineCommitment ? { doctrine: Frontline.DOCTRINE_VERSION, doctrineOrders: doctrineOrders() } : {}, ...teamworkEnabled() ? { teamwork: Teamwork.VERSION, teamworkOrders: teamworkOrders() } : {}, ...damagePresentation ? { damage: DamagePresentation.VERSION } : {}, ...thrusterPhysics ? { thrusters: true } : {}, engine: { ...v2Engine } } } : {}, pilotMode: experience.pilots, factionTactics: experience.factionTactics, sandbox: { agileFighters: experience.agileFighters, squadrons: experience.squadrons, concordWarp: experience.concordWarp, combatGuides: experience.combatGuides, factionCues: experience.factionCues, reinforceDefender: options.reinforceDefender, reinforceAttacker: options.reinforceAttacker, specialists: specialistSaveState() }, chronicle: battleChronicle, warpCount: warpCount.slice(), nextWave: nextWave.slice(), zone: zone.slice(), serialGroup, fractureSerial, campaignClock, brainTimer, focusSite, followId, directorTimer, directorTargetId: directorTarget && (!(catastropheEnabled || exoticsEnabled) || directorTarget.alive && shipsById.get(directorTarget.id) === directorTarget) && directorTarget.id || null };
    }, setExtra(v) {
      if (!v || typeof v !== "object") return;
      ensureExpansionRuntime();
      spentHulksEnabled = v.v2?.spentHulks === SPENT_HULKS_VERSION;
      capitalAdvanceEnabled = v.v2?.capitalAdvance === CapitalTactics.VERSION;
      hullDesignsEnabled = v.v2?.hullDesigns === Components.HULL_DESIGNS_VERSION;
      fighterBlastersEnabled = v.v2?.fighterBlasters === Components.FIGHTER_BLASTERS_VERSION;
      fighterSafetyEnabled = v.v2?.fighterSafety === Destruction.FIGHTER_SAFETY_VERSION;
      sciFiEnabled = v.sciFi === SciFi.VERSION;
      ensureSciFiRuntime();
      sciFi.clear({ removeBodies: false });
      sciFiArt.clear();
      if (sciFiEnabled) sciFi.restore(v.sciFiState);
      frontierEnabled = v.frontier === Frontier.VERSION;
      catastropheEnabled = v.catastrophe === Destruction.VERSION;
      exoticsEnabled = v.exotics === Expansion.VERSION;
      collateralCounts = Array.isArray(v.collateralCounts) ? v.collateralCounts.slice() : [0, 0];
      catastrophe.reset();
      exotic.clear();
      catastropheArt.clear();
      weaponFeelEnabled = v.weaponFeel === WeaponFeel.VERSION;
      enduranceEnabled = v.hullEndurance === WeaponFeel.ENDURANCE;
      cleanVisuals = v.effects === "effects-v3";
      combatSamples.clear();
      birthMuzzles = /* @__PURE__ */ new WeakMap();
      combatPresentation = ["effects-v2", "effects-v3", "effects-v4"].includes(v.effects);
      Visual.enabled = combatPresentation;
      Visual.configure({ clean: cleanVisuals });
      VFCinematicEngine.configure({ clean: cleanVisuals });
      refinedFlight = v.flight === Visual.VERSION;
      Visual.clear();
      activateFactions(v.customFactions || []);
      battleScene = v.studioScene || null;
      arenaState = v.arena ? CustomFactions.clone(v.arena) : null;
      godFields = (v.arenaGods?.fields || []).map((e) => ({ ...e, hits: new Set(e.hits) }));
      godSerial = v.arenaGods?.serial || 0;
      Object.assign(godStats, v.arenaGods?.stats || { strikes: 0, affected: 0, cuts: 0 });
      godGesture = null;
      gameEdition = ["v2", "v3"].includes(v.v2?.edition) ? v.v2.edition : "v1";
      compactFighters = gameEdition === "v3" && v.v2?.compactFighters === Combat.COMPACT_FIGHTERS_VERSION;
      armamentRefit = v.v2?.armaments === Components.REFIT_VERSION;
      battlePacing = v.v2?.pacing === Pacing.VERSION;
      warshipCombat = v.v2?.combat === Combat.VERSION;
      frontlineCommitment = v.v2?.frontline === Frontline.VERSION;
      restoreFrontlineOrders(frontlineCommitment ? v.v2.frontlineOrders : null);
      doctrineCommitment = v.v2?.doctrine === Frontline.DOCTRINE_VERSION;
      restoreDoctrineOrders(doctrineCommitment ? v.v2.doctrineOrders : null);
      teamworkCommitment = v.v2?.teamwork === Teamwork.VERSION;
      restoreTeamworkOrders(teamworkEnabled() ? v.v2.teamworkOrders : null);
      damagePresentation = v.v2?.damage === DamagePresentation.VERSION;
      fighterThreatTick = -1;
      fighterThreatField.clear();
      thrusterPhysics = v.v2?.thrusters === true;
      componentDrives = /* @__PURE__ */ new WeakMap();
      battleSeed = Number.isSafeInteger(v.v2?.seed) ? v.v2.seed : null;
      for (const k of ["queryCache", "topology", "lazyMaterial"]) v2Engine[k] = gameEdition !== "v1" && (typeof v.v2?.engine?.[k] === "boolean" ? v.v2.engine[k] : V2_DEFAULT_KERNELS[k]);
      v2WingIndex = v2MachineIndex = null;
      restoreSpecialistState(v.sandbox?.specialists);
      for (const k of ["agileFighters", "squadrons", "concordWarp", "combatGuides", "factionCues"]) experience[k] = typeof v.sandbox?.[k] === "boolean" ? v.sandbox[k] : false;
      for (const k of ["reinforceDefender", "reinforceAttacker"]) options[k] = typeof v.sandbox?.[k] === "boolean" ? v.sandbox[k] : true;
      battleChronicle = v.chronicle || emptyChronicle();
      squadronIndex = null;
      sandboxControls();
      experience.factionTactics = typeof v.factionTactics === "boolean" ? v.factionTactics : false;
      if (["classic", "tactical"].includes(v.pilotMode)) {
        experience.pilots = v.pilotMode;
        if ($("pilotMode")) $("pilotMode").value = v.pilotMode;
      }
      factionTacticsUI();
      if (Array.isArray(v.warpCount)) warpCount = v.warpCount.slice();
      if (Array.isArray(v.nextWave)) nextWave = v.nextWave.slice();
      if (Array.isArray(v.zone)) zone = v.zone.slice();
      if (typeof v.serialGroup === "number") serialGroup = v.serialGroup;
      if (typeof v.fractureSerial === "number") fractureSerial = v.fractureSerial;
      if (typeof v.campaignClock === "number") campaignClock = v.campaignClock;
      if (typeof v.brainTimer === "number") brainTimer = v.brainTimer;
      if (typeof v.focusSite === "number") focusSite = v.focusSite;
      if (typeof v.followId === "number" || v.followId === null) followId = v.followId;
      if (typeof v.directorTimer === "number") directorTimer = v.directorTimer;
      restoredDirectorTargetId = typeof v.directorTargetId === "number" ? v.directorTargetId : null;
      directorTarget = restoredDirectorTargetId === null ? null : shipsById.get(restoredDirectorTargetId) || null;
      if (catastropheEnabled) catastrophe.restore(v.catastropheState);
      if (exoticsEnabled) exotic.restore(v.exoticState);
      cinematicRestore = v.cinematicState || null;
      if (v.catastrophePreferences) root.__catastrophe.configure(v.catastrophePreferences);
    }, setScalars(v) {
      saveFighterCount = false;
      restoredFighterCount = null;
      sim = v.sim;
      tick = v.tick;
      seed = v.seed;
      id = v.id;
      if (typeof v.mode === "string") mode = v.mode;
      if (typeof v.labMode === "boolean") labMode = v.labMode;
      if (Number.isFinite(v.warWave)) warWave = v.warWave;
      if (Number.isFinite(v.fortFired)) fortFired = v.fortFired;
      if (Number.isFinite(v.jumps)) jumps = v.jumps;
      if (Number.isFinite(v.repairs)) repairs = v.repairs;
      if (Number.isFinite(v.sectorCaptures)) sectorCaptures = v.sectorCaptures;
      if (Number.isFinite(v.owner)) owner = v.owner;
      if (Number.isFinite(v.capture)) capture = v.capture;
      if (Number.isFinite(v.campaignClock)) campaignClock = v.campaignClock;
      if (Number.isFinite(v.brainTimer)) brainTimer = v.brainTimer;
      if (Number.isFinite(v.focusSite)) focusSite = v.focusSite;
      if (Number.isFinite(v.serialGroup)) serialGroup = v.serialGroup;
      if (Number.isFinite(v.fractureSerial)) fractureSerial = v.fractureSerial;
      if (typeof v.humanTrial === "boolean") humanTrial = v.humanTrial;
      if (typeof v.arsenalTrial === "boolean") arsenalTrial = v.arsenalTrial;
    }, linkOrigins(sh) {
      if (catastropheEnabled) catastrophe.linkOrigins(sh);
    }, syncShips(sh) {
      componentActors.clear();
      hasComponentShips = false;
      componentModels.clear();
      componentBlueprints.clear();
      componentDefinitions.clear();
      for (const s of sh) if (s.model?.componentVersion) {
        componentActors.add(s);
        hasComponentShips = true;
        componentModels.set(s.modelKey, s.model);
      }
      pilotFormationCache = null;
      clearSteeringQueries();
      squadronIndex = null;
      machineCircuit = null;
      v2WingIndex = v2MachineIndex = null;
      shipsById.clear();
      templates.clear();
      for (const s of sh) {
        shipsById.set(s.id, s);
        if (s.model) templates.set(s.modelKey || (isAncientSide(s.team) ? "ancients:" + s.type + ":" + s.team : s.type + ":" + s.team), s.model);
      }
      if (restoredDirectorTargetId !== void 0) {
        directorTarget = restoredDirectorTargetId === null ? null : shipsById.get(restoredDirectorTargetId) || null;
        restoredDirectorTargetId = void 0;
      } else if (directorTarget) directorTarget = shipsById.get(directorTarget.id) || null;
      restoreSpecialistRegistries();
    }, syncRoster(sh) {
      unitRoster.fighters = [0, 0];
      unitRoster.bastions = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
      for (const s of sh) {
        if (!s.alive) continue;
        if (s.team !== 0 && s.team !== 1) continue;
        if (s.type === "fighter") unitRoster.fighters[s.team]++;
        if (s.type === "bastion") unitRoster.bastions[s.team].add(s);
      }
      countFighters();
      if (restoredFighterCount) {
        fighterCount[0] = restoredFighterCount[0];
        fighterCount[1] = restoredFighterCount[1];
        restoredFighterCount = null;
      }
    }, setSelected(ids) {
      selected.clear();
      for (const n of ids) selected.add(n);
    }, clearClaims() {
      claims.clear();
    } } };
    function catastropheBody(value) {
      return value && typeof value === "object" ? value : shipsById.get(Number(value)) || ships.find((b) => b.id === Number(value)) || studioTrial?.ships.find((row) => row.id === Number(value))?.actor || wrecks.find((b) => b.id === Number(value));
    }
    root.__catastrophe = {
      controller: () => catastrophe,
      status(value) {
        const b = catastropheBody(value);
        return b ? { ...catastrophe.status(b), safety: b.catastrophe?.safety } : null;
      },
      timeline(value) {
        const b = catastropheBody(value);
        return b ? catastrophe.timeline(b, { descendants: true }) : [];
      },
      scram(value, part) {
        const b = catastropheBody(value);
        if (!catastropheEnabled || !b) return false;
        const done = catastrophe.scram(b, part);
        if (b.componentState) refreshComponentShip(b, true);
        return done;
      },
      setSafety(value, safety) {
        const b = catastropheBody(value);
        if (!catastropheEnabled || !b?.catastrophe || !["auto", "manual"].includes(safety)) return false;
        b.catastrophe.safety = safety;
        return true;
      },
      consumeAmmo(value, family, n) {
        const b = catastropheBody(value);
        return !!b && consumePhysicalAmmo(b, family, n);
      },
      repair(value, options2) {
        const b = catastropheBody(value);
        return !!b && catastrophe.repair(b, options2);
      },
      preferences() {
        return { enabled: catastrophePrefs.enabled, reducedFlash: catastrophePrefs.reducedFlash, cinematicSlowdown: catastrophePrefs.slowdown };
      },
      configure(prefs = {}) {
        for (const key of ["enabled", "reducedFlash"]) if (typeof prefs[key] === "boolean") catastrophePrefs[key] = prefs[key];
        if (typeof prefs.cinematicSlowdown === "boolean") {
          catastrophePrefs.slowdown = prefs.cinematicSlowdown;
          if (!prefs.cinematicSlowdown) restoreCinematicSpeed();
        }
        catastropheArt.configure(catastrophePrefs);
        if (typeof Visual !== "undefined") Visual.configure({ clean: cleanVisuals, spectacle: options.spectacle, reducedFlash: catastrophePrefs.reducedFlash });
        if (typeof VFCinematicEngine !== "undefined") VFCinematicEngine.configure({ clean: cleanVisuals, enabled: options.spectacle, reducedFlash: catastrophePrefs.reducedFlash, reducedMotion: livingOptions.reduceMotion });
        if (typeof Components !== "undefined" && Components.configure) Components.configure({ deluxeHull: options.spectacle && !livingOptions.reduceMotion && !catastrophePrefs.reducedFlash });
        return this.preferences();
      }
    };
    root.__sciFi = { enabled: () => sciFiEnabled, controller: () => {
      ensureSciFiRuntime();
      return sciFi;
    }, state: () => {
      ensureSciFiRuntime();
      return sciFi.capture();
    }, status: (s) => {
      ensureSciFiRuntime();
      return sciFi.status(s);
    }, host: () => {
      ensureSciFiRuntime();
      return sciFiHost;
    } };
    root.__exotic = { controller: () => exotic, state: () => exotic.snapshot(), snapshot: () => exotic.snapshot(), diagnostic: () => exotic.diagnostic(), fire: (request) => exotic.fire(request), update: () => exotic.update(), firstContact: expansionContact };
    root.__test.partPose = (body, index) => componentMountPose(body, body.model.blueprint.parts[index]);
    root.__test.expansionContact = expansionContact;
    root.__test.impact = { stats() {
      return { ...impactStats, cap: impactBufferCap, tickOpen: impactTickOpen, tickEvents: impactTickEvents.length, applied: impactApplied.size, stragglers: impactStragglerTotal, violations: impactViolations.slice(-8) };
    }, check: impactCheck, replay: replayImpactTick, setCapacity(n) {
      const o = impactBufferCap;
      impactBufferCap = n;
      return o;
    }, dropKey() {
      for (const ev of impactPrevTickEvents) {
        const k = impactEventKey(ev);
        if (impactApplied.has(k)) {
          impactApplied.delete(k);
          return k;
        }
      }
      return null;
    }, journal(n) {
      return impactPrevTickEvents.slice(0, n || 20);
    }, window(n) {
      return impactInspect.slice(-(n || 200));
    }, stragglers(n) {
      return impactStragglers.slice(-(n || 200));
    } };
    root.__test.ballistic = { sweep: ballisticSweep, families() {
      return { ...familyCommits };
    }, status() {
      return { ...WEAPON_FAMILY_STATUS };
    }, parity() {
      return { ...ballisticParity };
    }, shadowSweep() {
      return { ...gpuImpacts, census: gpuShadowCensus };
    }, setShadowExhaustive(v) {
      gpuShadowExhaustiveSweep = !!v;
      return gpuShadowExhaustiveSweep;
    }, shadowExhaustive() {
      return gpuShadowExhaustiveSweep;
    }, resetShadowSweep() {
      const before = { ...gpuImpacts };
      for (const k of Object.keys(gpuImpacts)) gpuImpacts[k] = 0;
      return before;
    }, setGpuCandidates: setGpuImpactsCandidates, setGpu: setGpuImpactsCandidates, gpuCandidates() {
      return gpuImpactsEnabled;
    }, available: gpuImpactsAvailable, impacts() {
      return { ...gpuImpacts };
    }, shadow: () => gpuImpactsShadow(), setGpuLifecycle, gpuLifecycle() {
      return gpuLifecycleEnabled;
    }, lifecycleAvailable: gpuLifecycleAvailable, lifecycle() {
      return { enabled: gpuLifecycleEnabled, calls: gpuLifecycle.calls, synced: gpuLifecycle.synced, killed: gpuLifecycle.killed, dropped: gpuLifecycle.dropped, fallbacks: gpuLifecycle.fallbacks, mismatches: gpuLifecycle.mismatches | 0, inFlight: gpuLifecycleInFlight };
    }, poolSnapshot() {
      return rounds.map((p) => ({ id: p._impactId ?? -1, gen: p._gen || 0, x: p.x, y: p.y, vx: p.vx, vy: p.vy, age: p.age, fuse: p.fuse, gone: !!p._gone, intercepted: !!p._intercepted }));
    }, poolStats() {
      return { rounds: rounds.length, pool: roundPool.length, retired: roundsRetired.length, created: roundPoolCreated, reused: roundPoolReused, cap: roundPoolCap };
    } };
    root.__test.ballistic.poolPhysical = function() {
      return rounds.map((p) => [p.x, p.y, p.vx, p.vy, p.age, p.fuse, p._gone ? 1 : 0, p._intercepted ? 1 : 0]);
    };
    root.__test.ballistic.setGpuPd = setGpuPd;
    root.__test.ballistic.gpuPd = function() {
      return gpuPdEnabled;
    };
    root.__test.ballistic.pdAvailable = gpuPdAvailable;
    root.__test.ballistic.pdStats = function() {
      return { ...gpuPd };
    };
    root.__test.ballistic.pdShadow = function() {
      return gpuPdShadow();
    };
    root.__test.ballistic.setGpuBlast = setGpuBlast;
    root.__test.ballistic.gpuBlast = function() {
      return gpuBlastEnabled;
    };
    root.__test.ballistic.blastAvailable = gpuBlastAvailable;
    root.__test.ballistic.blastStats = function() {
      return { ...gpuBlast };
    };
    root.__test.ballistic.blastShadow = function() {
      return gpuBlastShadow();
    };
    root.__test.ballistic.setGpuBeam = setGpuBeam;
    root.__test.ballistic.gpuBeam = function() {
      return gpuBeamEnabled;
    };
    root.__test.ballistic.beamAvailable = gpuBeamAvailable;
    root.__test.ballistic.beamStats = function() {
      return { ...gpuBeam };
    };
    root.__test.ballistic.beamShadow = function() {
      return gpuBeamShadow();
    };
    root.__test.topology = { check: topologyCheck, stats() {
      return { cache: { ...topoStats }, bake: { ...bakeStats }, budget: { ...topoBakeBudget } };
    }, setGpuTopology, gpuTopology() {
      return gpuTopologyEnabled;
    }, available() {
      return gpuTopologyAvailable(simulation.engine);
    }, status: gpuTopologyStatus, setBakeBudget: setTopoBakeBudget, budget() {
      return { ...topoBakeBudget };
    } };
    root.__test.recovery = { selfCheck: runRecoverySelfCheck, digest: shipCoreDigest, rebuild: rebuildComputeEngine, blockers: residentBlockers, resident: residentStatus, capable: residentCapable };
    root.__test.tickKernels = { status: tickKernelStatus, setEngine: setTickEngine, rayShield, traceHullWide, rockBest: tickRockBest, inertialNumbers, thrustNumbers };
    function v2RoundRuntime() {
      return { version: saveFighterCount ? 2 : 1, ...saveFighterCount ? { fighterCount: fighterCount.slice() } : {}, pool: roundPool.map((q) => [q._gen ?? null, q._impactId ?? null]), retired: roundsRetired.map((q) => [q._gen ?? null, q._impactId ?? null, q._goneTick]), created: roundPoolCreated, reused: roundPoolReused, cap: roundPoolCap, nextImpactProjId };
    }
    root.__test.fighterProductionCount = () => fighterCount.slice();
    root.__test.__save.setRuntime = function(runtime, retainedRounds = [], decodedRounds = []) {
      saveFighterCount = runtime.version === 2;
      restoredFighterCount = saveFighterCount ? runtime.fighterCount.slice() : null;
      const restore = (values, retired, q = {}) => {
        if (values[0] !== null) q._gen = values[0];
        if (values[1] !== null) q._impactId = values[1];
        if (retired) q._goneTick = values[2];
        return q;
      };
      const poolRefs = new Map(runtime.poolReferences || []), retiredRefs = new Map(runtime.retiredReferences || []);
      roundPool.length = 0;
      for (let i = 0; i < runtime.pool.length; i++) roundPool.push(restore(runtime.pool[i], false, retainedRounds[poolRefs.get(i)]));
      roundsRetired = runtime.retired.map((values, i) => restore(values, true, retainedRounds[retiredRefs.get(i)]));
      roundPoolCreated = runtime.created;
      roundPoolReused = runtime.reused;
      roundPoolCap = runtime.cap;
      nextImpactProjId = runtime.nextImpactProjId;
      savedSpecialistRoundRegistries = runtime.specialists ? Object.fromEntries(["biters", "ramDrones"].map((name) => [name, runtime.specialists[name].map((ref) => (ref[0] === 0 ? decodedRounds : retainedRounds)[ref[1]])])) : null;
    };
    function v2Committed(action) {
      const routedCommand = routeSimulationAction("v2Committed", arguments);
      if (routedCommand) return routedCommand;
      return new Promise((resolve, reject) => {
        const run = () => {
          try {
            if (disposed) throw new Error("Battle closed.");
            resolve(action());
          } catch (error) {
            reject(error);
          }
        };
        if (shouldDeferGameAction()) deferGameAction(run);
        else run();
      });
    }
    function v2SceneCommit(action, config) {
      if (!config.scene) return v2Committed(action);
      const wasPaused = paused;
      return root.__v2.capture().then((before) => {
        const checkpoint = JSON.parse(JSON.stringify(before));
        return v2Committed(action).catch(async (error) => {
          await root.__v2.load(checkpoint);
          paused = wasPaused;
          throw error;
        });
      });
    }
    function v2RuleSettings() {
      return { format: fleetWarfareEnabled ? 3 : weaponFeelEnabled || enduranceEnabled ? 2 : 1, ...fleetWarfareEnabled ? { fleetWarfare: FleetBalance.VERSION, stances: fleetStances.slice() } : {}, ...weaponFeelEnabled ? { weaponFeel: WeaponFeel.VERSION } : {}, ...enduranceEnabled ? { hullEndurance: WeaponFeel.ENDURANCE } : {}, ...rigidEnabled ? { physics: VFLivingPhysics.VERSION } : {}, ...routedEnabled ? { systems: VFShipSystems.VERSION } : {}, ...spentHulksEnabled && gameEdition === "v3" ? { spentHulks: SPENT_HULKS_VERSION } : {}, ...capitalAdvanceEnabled && gameEdition === "v3" ? { capitalAdvance: CapitalTactics.VERSION } : {}, ...hullDesignsEnabled && gameEdition === "v3" ? { hullDesigns: Components.HULL_DESIGNS_VERSION } : {}, ...fighterBlastersEnabled && gameEdition === "v3" ? { fighterBlasters: Components.FIGHTER_BLASTERS_VERSION } : {}, ...nukesEnabled ? {} : { nukes: NO_NUKES_VERSION }, ...fighterSafetyEnabled && compactFighters && gameEdition === "v3" && catastropheEnabled ? { fighterSafety: Destruction.FIGHTER_SAFETY_VERSION } : {}, ...sciFiEnabled ? { sciFi: SciFi.VERSION } : {}, ...frontierEnabled ? { frontier: Frontier.VERSION } : {}, ...compactFighters && gameEdition === "v3" ? { compactFighters: Combat.COMPACT_FIGHTERS_VERSION } : {}, ...catastropheEnabled ? { catastrophe: Destruction.VERSION } : {}, ...exoticsEnabled ? { exotics: Expansion.VERSION } : {}, ...combatPresentation ? { effects: fleetWarfareEnabled && cleanVisuals ? "effects-v4" : weaponFeelEnabled && cleanVisuals ? "effects-v3" : "effects-v2" } : {}, ...refinedFlight ? { flight: Visual.VERSION } : {}, ...armamentRefit ? { armaments: Components.REFIT_VERSION } : {}, ...battlePacing ? { pacing: Pacing.VERSION } : {}, ...warshipCombat ? { combat: Combat.VERSION } : {}, ...frontlineCommitment ? { frontline: Frontline.VERSION } : {}, ...doctrineCommitment && frontlineCommitment ? { doctrine: Frontline.DOCTRINE_VERSION } : {}, ...teamworkEnabled() ? { teamwork: Teamwork.VERSION } : {}, ...damagePresentation ? { damage: DamagePresentation.VERSION } : {}, ...thrusterPhysics ? { thrusters: true } : {}, pilots: experience.pilots, factionTactics: experience.factionTactics, travel: livingOptions.travel, art: livingOptions.art, terran: { ...terranOptions }, escalation: { ...escalationOptions }, wing: { ...fighterBalance }, biters: { ...biterOptions }, ...componentFleet ? { components: true } : {} };
    }
    function v2ValidateRules(rules) {
      if (!rules || typeof rules !== "object") throw Error("The saved combat settings are incomplete.");
      const warfare = rules.fleetWarfare === FleetBalance.VERSION;
      if (rules.fleetWarfare !== void 0 && !warfare || rules.format === 3 && !warfare || warfare && (rules.format !== 3 || rules.physics !== VFLivingPhysics.VERSION || rules.systems !== VFShipSystems.VERSION || rules.components !== true || rules.catastrophe !== Destruction.VERSION || rules.weaponFeel !== WeaponFeel.VERSION || rules.hullEndurance !== void 0 || rules.effects !== "effects-v4" || !Array.isArray(rules.stances) || rules.stances.length !== 2 || rules.stances.some((v) => !VFFleetTactics.STANCES.includes(v)))) throw Error("Unsupported Fleet Warfare rules.");
      if (rules.effects === "effects-v4" && !warfare) throw Error("Fleet Warfare presentation requires Fleet Warfare rules.");
      if (!warfare && rules.stances !== void 0) throw Error("Fleet stances require Fleet Warfare rules.");
      if (rules.weaponFeel !== void 0 && rules.weaponFeel !== WeaponFeel.VERSION || rules.hullEndurance !== void 0 && rules.hullEndurance !== WeaponFeel.ENDURANCE) throw Error("Unsupported Clean Combat rules.");
      if ((rules.weaponFeel || rules.hullEndurance) && (![2, 3].includes(rules.format) || !rules.physics || !rules.systems || !rules.components || rules.catastrophe !== Destruction.VERSION)) throw Error("Clean Combat requires version 2 physical component rules.");
      if (rules.effects === "effects-v3" && (rules.format !== 2 || !rules.weaponFeel)) throw Error("Clean Combat presentation requires weapon feel rules.");
      if (rules.physics !== void 0 && rules.physics !== VFLivingPhysics.VERSION) throw Error("Unsupported rigid physics rules.");
      if (rules.systems !== void 0 && rules.systems !== VFShipSystems.VERSION) throw Error("Unsupported routed systems rules.");
      if (rules.systems && (!rules.physics || !rules.components)) throw Error("Routed systems require component rigid physics.");
      if (rules?.spentHulks !== void 0 && (rules.spentHulks !== SPENT_HULKS_VERSION || rules.components !== true)) throw Error("Spent hull cleanup requires V3 physical component fleets.");
      if (rules?.capitalAdvance !== void 0 && (rules.capitalAdvance !== CapitalTactics.VERSION || rules.components !== true)) throw Error("Capital line tactics require V3 physical component fleets.");
      if (rules?.hullDesigns !== void 0 && (rules.hullDesigns !== Components.HULL_DESIGNS_VERSION || rules.components !== true)) throw Error("The fleet hull design rules are unavailable.");
      if (rules?.sciFi !== void 0 && rules.sciFi !== SciFi.VERSION) throw Error("The new fleet rules are unavailable.");
      if (rules?.sciFi !== void 0 && (rules.components !== true || rules.catastrophe !== Destruction.VERSION)) throw Error("New fleet systems require physical supplies.");
      if (rules?.frontier !== void 0 && rules.frontier !== Frontier.VERSION) throw Error("The Frontier rules are unavailable.");
      if (rules?.frontier !== void 0 && rules.frontier === Frontier.VERSION && (rules.components !== true || rules.catastrophe !== Destruction.VERSION)) throw Error("Frontier weapons require physical component magazines.");
      if (rules?.compactFighters !== void 0 && rules.compactFighters !== Combat.COMPACT_FIGHTERS_VERSION) throw Error("The fighter scale rules are unavailable.");
      if (rules?.compactFighters === Combat.COMPACT_FIGHTERS_VERSION && rules.components !== true) throw Error("Compact fighters require component ships.");
      if (rules?.catastrophe !== void 0 && rules.catastrophe !== Destruction.VERSION) throw Error("The destruction rules are unavailable.");
      if (rules?.exotics !== void 0 && rules.exotics !== Expansion.VERSION) throw Error("The exotic arsenal is unavailable.");
      if ((rules?.catastrophe || rules?.exotics) && rules.components !== true) throw Error("The expansion requires component ships.");
      if (rules?.armaments !== void 0 && ![Components.REFIT_VERSION, "classic"].includes(rules.armaments)) throw new Error("The ship arsenal version is unavailable.");
      if (rules?.armaments === Components.REFIT_VERSION && rules.components !== true) throw new Error("Ship arsenal refits require a component fleet.");
      if (rules?.teamwork !== void 0 && ![Teamwork.VERSION, "classic"].includes(rules.teamwork)) throw new Error("The fleet teamwork version is unavailable.");
      if (rules?.teamwork === Teamwork.VERSION && (rules.doctrine !== Frontline.DOCTRINE_VERSION || rules.frontline !== Frontline.VERSION)) throw new Error("Fleet teamwork requires frontline doctrines.");
      if (rules?.damage !== void 0 && ![DamagePresentation.VERSION, "classic"].includes(rules.damage)) throw new Error("The component damage presentation version is unavailable.");
      if (rules?.damage === DamagePresentation.VERSION && rules.components !== true) throw new Error("Component damage presentation requires a component fleet.");
      if (rules?.doctrine !== void 0 && ![Frontline.DOCTRINE_VERSION, "classic"].includes(rules.doctrine)) throw new Error("The fleet doctrine version is unavailable.");
      if (rules?.doctrine === Frontline.DOCTRINE_VERSION && rules.frontline !== Frontline.VERSION) throw new Error("Fleet doctrines require frontline navigation.");
      if (rules?.frontline !== void 0 && ![Frontline.VERSION, "classic"].includes(rules.frontline)) throw new Error("The frontline navigation version is unavailable.");
      if (rules?.combat !== void 0 && ![Combat.VERSION, "classic"].includes(rules.combat)) throw new Error("The combat refinement version is unavailable.");
      if (rules?.pacing !== void 0 && ![Pacing.VERSION, "classic"].includes(rules.pacing)) throw new Error("The battle pacing version is unavailable.");
      if (rules?.effects !== void 0 && !["effects-v2", "effects-v3", "effects-v4"].includes(rules.effects)) throw Error("The combat effects version is unavailable.");
      if (rules?.flight !== void 0 && rules.flight !== Visual.VERSION) throw Error("The flight controller version is unavailable.");
      if (rules?.thrusters !== void 0 && typeof rules.thrusters !== "boolean") throw new Error("The thruster physics option is invalid.");
      if (rules?.components !== void 0 && typeof rules.components !== "boolean") throw new Error("The component fleet option is invalid.");
      if (!rules || ![1, 2, 3].includes(rules.format) || !["classic", "tactical"].includes(rules.pilots) || typeof rules.factionTactics !== "boolean" || !["deliberate", "classic"].includes(rules.travel) || !["rebuilt", "legacy", "components"].includes(rules.art)) throw new Error("The saved combat settings are incompatible.");
      for (const [name, expected] of Object.entries({ terran: terranOptions, escalation: escalationOptions, wing: fighterBalance, biters: biterOptions })) if (!rules[name] || Object.keys(rules[name]).some((k) => !Object.hasOwn(expected, k)) || Object.keys(expected).some((k) => typeof rules[name][k] !== "boolean")) throw new Error("The saved combat options are incomplete.");
      return rules;
    }
    function v2ApplyRules(rules) {
      fleetWarfareEnabled = rules.fleetWarfare === FleetBalance.VERSION;
      if (!fleetWarfareEnabled && options.speed > SPEED_MAX) options.speed = SPEED_MAX;
      if (fleetWarfareEnabled) Visual.clear();
      fleetStances = rules.stances?.slice() || ["balanced", "balanced"];
      weaponFeelEnabled = rules.weaponFeel === WeaponFeel.VERSION;
      enduranceEnabled = rules.hullEndurance === WeaponFeel.ENDURANCE;
      cleanVisuals = ["effects-v3", "effects-v4"].includes(rules.effects);
      combatSamples.clear();
      birthMuzzles = /* @__PURE__ */ new WeakMap();
      rigidEnabled = rules.physics === VFLivingPhysics.VERSION;
      routedEnabled = rules.systems === VFShipSystems.VERSION;
      if (rigidEnabled && simulation.active === "webgpu") cpuSimulation("Rigid-body physics \xB7 Rapier2D WASM.");
      spentHulksEnabled = rules.spentHulks === SPENT_HULKS_VERSION;
      capitalAdvanceEnabled = rules.capitalAdvance === CapitalTactics.VERSION;
      hullDesignsEnabled = rules.hullDesigns === Components.HULL_DESIGNS_VERSION;
      fighterBlastersEnabled = rules.fighterBlasters === Components.FIGHTER_BLASTERS_VERSION;
      nukesEnabled = rules.nukes === void 0 || rules.nukes === NUKES_VERSION;
      fighterSafetyEnabled = rules.fighterSafety === Destruction.FIGHTER_SAFETY_VERSION;
      sciFiEnabled = rules.sciFi === SciFi.VERSION;
      if (sciFiEnabled) ensureSciFiRuntime();
      frontierEnabled = rules.frontier === Frontier.VERSION;
      catastropheEnabled = rules.catastrophe === Destruction.VERSION;
      exoticsEnabled = rules.exotics === Expansion.VERSION;
      combatPresentation = ["effects-v2", "effects-v3", "effects-v4"].includes(rules.effects);
      Visual.enabled = combatPresentation;
      Visual.configure({ clean: cleanVisuals });
      VFCinematicEngine.configure({ clean: cleanVisuals });
      refinedFlight = rules.flight === Visual.VERSION;
      armamentRefit = rules.armaments === Components.REFIT_VERSION;
      battlePacing = rules.pacing === Pacing.VERSION;
      warshipCombat = rules.combat === Combat.VERSION;
      frontlineCommitment = rules.frontline === Frontline.VERSION;
      frontlineNavigationCache = null;
      doctrineCommitment = rules.doctrine === Frontline.DOCTRINE_VERSION;
      doctrineNavigationCache = null;
      teamworkCommitment = rules.teamwork === Teamwork.VERSION;
      teamworkNavigationCache = null;
      damagePresentation = rules.damage === DamagePresentation.VERSION;
      fighterThreatTick = -1;
      fighterThreatField.clear();
      thrusterPhysics = rules.thrusters === true;
      componentDrives = /* @__PURE__ */ new WeakMap();
      componentFleet = rules.components === true;
      componentModels.clear();
      componentBlueprints.clear();
      componentDefinitions.clear();
      v2ValidateRules(rules);
      compactFighters = rules.compactFighters === Combat.COMPACT_FIGHTERS_VERSION;
      experience.pilots = rules.pilots;
      experience.factionTactics = rules.factionTactics;
      livingOptions.travel = rules.travel;
      livingOptions.art = rules.art;
      for (const [name, target] of Object.entries({ terran: terranOptions, escalation: escalationOptions, wing: fighterBalance, biters: biterOptions })) Object.assign(target, rules[name]);
      for (const [name, value] of [["humanPD", terranOptions.pointDefense], ["humanBeams", terranOptions.beams], ["escalationEnabled", escalationOptions.enabled], ["interceptorEnabled", fighterBalance.enabled], ["ramDronesEnabled", fighterBalance.drones], ["biterEnabled", biterOptions.enabled]]) if ($(name)) $(name).checked = value;
    }
    function v2Configuration() {
      return { ...arenaActive() ? { map: "open-space" } : {}, format: 1, edition: gameEdition, defender: factionChoice[0], attacker: factionChoice[1], seed: battleSeed ?? 79321, reinforceDefender: options.reinforceDefender, reinforceAttacker: options.reinforceAttacker, production: options.production, agileFighters: experience.agileFighters, squadrons: experience.squadrons, concordWarp: experience.concordWarp, rules: v2RuleSettings(), ...activeFactions.size ? { customFactions: [...activeFactions.values()].map(CustomFactions.clone) } : {}, ...battleScene ? { scene: CustomFactions.clone(battleScene) } : {} };
    }
    function v2ValidateConfig(config) {
      const docs = config?.customFactions || [config?.defender, config?.attacker].map((key) => factionLibrary.find((f) => f.id === key) || activeFactions.get(key)).filter(Boolean), checked = factionDocuments(config?.customFactions ? docs : [...new Map(docs.map((f) => [f.id, f])).values()]);
      if (checked.length || config?.customFactions) {
        const previous = validatingFactions;
        validatingFactions = new Map(checked.map((f) => [f.id, f]));
        try {
          return v2ValidateConfigBody({ ...config, customFactions: checked });
        } finally {
          validatingFactions = previous;
        }
      }
      return v2ValidateConfigBody(config);
    }
    function v2ValidateConfigBody(config) {
      if (config?.map !== void 0 && config.map !== "open-space") throw Error("Unknown battle map.");
      if (!config || config.format !== 1 || !["v1", "v2", "v3"].includes(config.edition) || !factionDefinition(0, config.defender) || !factionDefinition(1, config.attacker)) throw new Error("This battle setup is incompatible.");
      if (!Number.isSafeInteger(config.seed) || config.seed < 0 || config.seed > 4294967295) throw new Error("Use a seed between 0 and 4294967295.");
      for (const key of ["reinforceDefender", "reinforceAttacker", "production", "agileFighters", "squadrons", "concordWarp"]) if (typeof config[key] !== "boolean") throw new Error("Missing battle option: " + key);
      if (config.scene) validateStudioScene(config.scene, config);
      if (config.map === "open-space") {
        const teams = config.scene?.teams || [config.defender, config.attacker].map((key) => customFaction(key)?.roster || []), counts = teams.map((rows) => rows.length ? rows.reduce((n, row) => n + row.count, 0) : Components.classes.length), lanes = Math.max(8, Math.ceil(Math.sqrt(Math.max(...counts)))), radius = Math.max(20, ...teams.flatMap((rows, t) => rows.map((row) => componentDefinition(row.blueprint, t).r))), spacing = Math.max(180, radius * 2.5 + 35), gap = arenaFleetGap(config.scene, radius, spacing), width = Math.max(12e3, gap + Math.max(...counts.map((n) => Math.ceil(n / lanes) * spacing)) * 2 + 3e3 + (config.scene?.formation === "wedge" ? Math.max(0, lanes - 1) * spacing * 0.45 : 0)), height = Math.max(9e3, Math.min(lanes, Math.max(...counts)) * spacing + 3e3);
        if (width > 14e4 || height > 82e3) throw Error("This fleet exceeds the physical arena bounds. Reduce the fleet size or hull dimensions.");
      }
      for (const key of [config.defender, config.attacker]) {
        const f = customFaction(key);
        if (f && !f.roster.some((r) => r.count > 0) && !config.scene) throw Error(f.name + " needs at least one starting ship.");
      }
      if (config.rules) {
        const rules = { ...config.rules };
        if (rules.components === void 0 || typeof rules.components === "boolean") rules.components = true;
        v2ValidateRules(rules);
      }
      if ([config.defender, config.attacker].some((key) => SciFi.moduleForFaction(key) || customFaction(key)?.roster.some((row) => blueprintUsesSciFi(row.blueprint))) || config.scene?.teams.some((rows) => rows.some((row) => blueprintUsesSciFi(row.blueprint)))) config = { ...config, rules: { ...config.rules || v2DefaultRules, sciFi: SciFi.VERSION, catastrophe: Destruction.VERSION } };
      if ([config.defender, config.attacker].some((key) => key === "frontier" || customFaction(key)?.roster.some((row) => blueprintUsesFrontier(row.blueprint))) || config.scene?.teams.some((rows) => rows.some((row) => blueprintUsesFrontier(row.blueprint)))) config = { ...config, rules: { ...config.rules || v2DefaultRules, frontier: Frontier.VERSION, catastrophe: Destruction.VERSION } };
      if (([config.defender, config.attacker].some((key) => Expansion.factions[key] || customFaction(key)?.roster.some((row) => blueprintUsesExotics(row.blueprint))) || config.scene?.teams.some((rows) => rows.some((row) => blueprintUsesExotics(row.blueprint)))) && config.rules?.exotics !== Expansion.VERSION) config = { ...config, rules: { ...config.rules || v2DefaultRules, exotics: Expansion.VERSION } };
      return { ...config, edition: "v3", rules: { ...config.rules || v2DefaultRules, pacing: config.rules?.pacing === "classic" ? "classic" : Pacing.VERSION, combat: config.rules?.pacing === "classic" || config.rules?.combat === "classic" ? void 0 : Combat.VERSION, frontline: config.rules?.frontline === "classic" ? void 0 : Frontline.VERSION, doctrine: config.rules?.frontline === "classic" || config.rules?.doctrine === "classic" ? void 0 : Frontline.DOCTRINE_VERSION, art: "components", components: true } };
    }
    function v2ValidateBattle(input, importLimits) {
      const decoded = VFSaveCodec.decode(input, importLimits), previous = validatingFactions;
      validatingFactions = new Map(factionDocuments(decoded.globals.extras?.customFactions || []).map((f) => [f.id, f]));
      try {
        return v2ValidateBattleBody(decoded, importLimits);
      } finally {
        validatingFactions = previous;
      }
    }
    function v2ValidateBattleBody(input, importLimits) {
      const doc = VFSaveCodec.decode(input, importLimits);
      const incoming = doc.globals.extras?.player?.rules;
      if (incoming && (incoming.format >= 2 || incoming.weaponFeel || incoming.hullEndurance)) v2ValidateRules(incoming);
      const warfare = doc.globals.extras?.fleetWarfare;
      if (warfare !== void 0) {
        if (warfare.version !== incoming?.fleetWarfare || !fleetPlanner.validate(warfare.planner, doc.savedAt.tick) || !warfare.stats || Object.keys(fleetStats).some((k) => !Number.isFinite(warfare.stats[k]) || warfare.stats[k] < 0) || Object.keys(warfare.stats).some((k) => !Object.hasOwn(fleetStats, k)) || warfare.planner.stances.some((v, i) => v !== incoming.stances[i])) throw Error("Invalid saved Fleet Warfare state.");
      } else if (incoming?.fleetWarfare) throw Error("Missing saved Fleet Warfare state.");
      if (warfare?.hits !== void 0 && (!Array.isArray(warfare.hits) || warfare.hits.length > 240 || warfare.hits.some((e) => !e || !["x", "y", "size", "a", "life", "max"].every((k) => Number.isFinite(e[k])) || e.at !== void 0 && !Number.isFinite(e.at) || e.size < 0 || e.life < 0 || e.life > e.max || typeof e.kind !== "string" || e.kind.length > 80 || typeof e.color !== "string" || e.color.length > 80))) throw Error("Invalid committed contact art.");
      if (warfare?.events !== void 0 && (!Array.isArray(warfare.events) || warfare.events.length > 512 || warfare.events.some((e) => !e || !Number.isFinite(e.at) || e.at < 0 || e.at > doc.savedAt.sim + 1e-7 || typeof e.kind !== "string" || e.kind.length > 80 || !["string", "number"].includes(typeof e.id))) || warfare?.eventSerial !== void 0 && (!Number.isSafeInteger(warfare.eventSerial) || warfare.eventSerial < 0)) throw Error("Invalid committed failure journal.");
      for (const [key, version] of [["weaponFeel", WeaponFeel.VERSION], ["hullEndurance", WeaponFeel.ENDURANCE]]) if (doc.globals.extras?.[key] !== incoming?.[key] || incoming?.[key] !== void 0 && incoming[key] !== version) throw Error("The saved Clean Combat settings disagree.");
      const choice = doc.globals.factionChoice, edition = doc.globals.extras?.v2?.edition;
      if (doc.globals?.extras?.player?.rules?.physics) {
        VFLivingPhysics.validate(doc.globals.extras.rigid, rigidRuntime);
        const ids = new Set(doc.ships.map((s) => "ship:" + s.id).concat(doc.wrecks.map((s) => "wreck:" + s.id)));
        if (doc.globals.extras.rigid.bodies.some((b) => !ids.has(b.id))) throw Error("Rigid body has no saved owner.");
      }
      const spentHulks = doc.globals.extras?.v2?.spentHulks;
      if (spentHulks !== doc.globals.extras?.player?.rules?.spentHulks || spentHulks !== void 0 && spentHulks !== SPENT_HULKS_VERSION) throw Error("The saved spent hull settings disagree.");
      if (spentHulks !== void 0 && (edition !== "v3" || doc.globals.extras?.player?.rules?.components !== true)) throw Error("Spent hull cleanup requires V3 physical component fleets.");
      const capitalAdvance = doc.globals.extras?.v2?.capitalAdvance;
      if (capitalAdvance !== doc.globals.extras?.player?.rules?.capitalAdvance || capitalAdvance !== void 0 && capitalAdvance !== CapitalTactics.VERSION) throw Error("The saved capital line settings disagree.");
      if (capitalAdvance !== void 0 && (edition !== "v3" || doc.globals.extras?.player?.rules?.components !== true)) throw Error("Capital line tactics require V3 physical component fleets.");
      const compact = doc.globals.extras?.v2?.compactFighters, savedCompact = compact === Combat.COMPACT_FIGHTERS_VERSION;
      if (compact !== void 0 && compact !== Combat.COMPACT_FIGHTERS_VERSION) throw Error("The saved fighter scale rules are unavailable.");
      if (compact !== doc.globals.extras?.player?.rules?.compactFighters) throw Error("The saved fighter scale settings disagree.");
      if (savedCompact && (edition !== "v3" || doc.globals.extras?.player?.rules?.components !== true)) throw Error("Compact fighters require a V3 component fleet.");
      const effects = doc.globals.extras?.effects;
      if (effects !== void 0 && !["effects-v2", "effects-v3", "effects-v4"].includes(effects) || effects !== doc.globals.extras?.player?.rules?.effects) throw Error("The saved combat effects are incompatible.");
      const flight = doc.globals.extras?.flight;
      if (flight !== void 0 && flight !== Visual.VERSION || flight !== doc.globals.extras?.player?.rules?.flight) throw Error("The saved flight controller is incompatible.");
      const armaments = doc.globals.extras?.v2?.armaments;
      if (armaments !== void 0 && armaments !== Components.REFIT_VERSION) throw new Error("The saved arsenal is unavailable.");
      if (armaments !== doc.globals.extras?.player?.rules?.armaments) throw new Error("The saved arsenal settings disagree.");
      if (armaments !== void 0 && (edition !== "v3" || doc.globals.extras?.player?.rules?.components !== true)) throw new Error("Arsenal refits require V3 component fleets.");
      const checkedComponents = /* @__PURE__ */ new Set(), pacing = doc.globals.extras?.v2?.pacing, combat = doc.globals.extras?.v2?.combat;
      const damage = doc.globals.extras?.v2?.damage;
      if (damage !== void 0 && damage !== DamagePresentation.VERSION) throw new Error("The saved component damage presentation is unavailable.");
      if (damage !== doc.globals.extras?.player?.rules?.damage) throw new Error("The saved component damage presentation settings disagree.");
      if (damage !== void 0 && (edition !== "v3" || doc.globals.extras?.player?.rules?.components !== true)) throw new Error("Component damage presentation requires a V3 component fleet.");
      const frontline = doc.globals.extras?.v2?.frontline;
      if (frontline !== void 0 && frontline !== Frontline.VERSION) throw new Error("The saved frontline navigation is unavailable.");
      if (frontline !== doc.globals.extras?.player?.rules?.frontline) throw new Error("The saved frontline navigation settings disagree.");
      const doctrine = doc.globals.extras?.v2?.doctrine, plans = doc.globals.extras?.v2?.doctrineOrders;
      if (doctrine !== void 0 && doctrine !== Frontline.DOCTRINE_VERSION) throw new Error("The saved fleet doctrine is unavailable.");
      if (doctrine !== doc.globals.extras?.player?.rules?.doctrine) throw new Error("The saved fleet doctrine settings disagree.");
      if (doctrine !== void 0 && (edition !== "v3" || frontline !== Frontline.VERSION)) throw new Error("Fleet doctrines require a V3 frontline battle.");
      if (plans !== void 0 && (doctrine !== Frontline.DOCTRINE_VERSION || !Frontline.validPlans(plans, doc.savedAt.tick, doc.sites.map((n) => n.id)))) throw new Error("The saved fleet doctrine orders are invalid.");
      const teamwork = doc.globals.extras?.v2?.teamwork, teamOrders = doc.globals.extras?.v2?.teamworkOrders;
      if (teamwork !== void 0 && teamwork !== Teamwork.VERSION) throw new Error("The saved fleet teamwork is unavailable.");
      if (teamwork !== doc.globals.extras?.player?.rules?.teamwork) throw new Error("The saved fleet teamwork settings disagree.");
      if (teamwork !== void 0 && (edition !== "v3" || doctrine !== Frontline.DOCTRINE_VERSION || frontline !== Frontline.VERSION)) throw new Error("Fleet teamwork requires V3 frontline doctrines.");
      if (teamOrders !== void 0 && (teamwork !== Teamwork.VERSION || !Teamwork.validOrders(teamOrders, doc.savedAt.tick, doc.sites))) throw new Error("The saved fleet teamwork orders are invalid.");
      const orders = doc.globals.extras?.v2?.frontlineOrders;
      if (orders !== void 0 && (frontline !== Frontline.VERSION || !Frontline.validOrders(orders, doc.savedAt.tick, doc.sites.map((n) => n.id)))) throw new Error("The saved frontline orders are invalid.");
      if (frontline === Frontline.VERSION && edition !== "v3") throw new Error("Frontline navigation requires a V3 fleet.");
      if (combat !== void 0 && combat !== Combat.VERSION) throw new Error("The saved combat refinement is unavailable.");
      if (combat !== doc.globals.extras?.player?.rules?.combat) throw new Error("The saved combat refinement settings disagree.");
      if (combat === Combat.VERSION && pacing !== Pacing.VERSION) throw new Error("Warship combat requires heavy pacing.");
      if (pacing !== void 0 && pacing !== Pacing.VERSION) throw new Error("The saved battle pacing is unavailable.");
      if (pacing === Pacing.VERSION !== (doc.globals.extras?.player?.rules?.pacing === Pacing.VERSION)) throw new Error("The saved battle pacing settings disagree.");
      if (edition !== void 0 && !["v1", "v2", "v3"].includes(edition)) throw new Error("The saved game edition is unavailable.");
      if (combat === Combat.VERSION && (edition !== "v3" || doc.globals.extras?.player?.rules?.components !== true)) throw new Error("Warship combat requires a paced V3 component fleet.");
      if (edition === "v3" && (doc.globals.extras?.player?.rules?.components !== true || doc.globals.extras.player.rules.art !== "components")) throw new Error("V3 battles require component fleet rules.");
      if (doc.globals.extras?.studioScene) validateStudioScene(doc.globals.extras.studioScene, { defender: doc.globals.factionChoice[0], attacker: doc.globals.factionChoice[1], rules: doc.globals.extras.player?.rules || {} });
      if (!choice || !factionDefinition(0, choice[0]) || !factionDefinition(1, choice[1])) throw new Error("The saved factions are unavailable.");
      if (["v2", "v3"].includes(edition) && doc.globals.extras.v2.assets !== V2Assets.VERSION) throw new Error("This save needs another hull asset version.");
      if (incoming?.fleetWarfare) for (const b of doc.ships.concat(doc.retainedShips || [], doc.wrecks)) {
        const model = b.isWreck ? b.vox : doc.templates[b.modelKey || b.team + ":" + b.type], length = model.nx * model.ny * model.nz;
        if (b.isWreck && !Number.isFinite(b.hp)) throw Error("Invalid physical section integrity.");
        if (b.hullDamageRemainder !== void 0) {
          const raw = b.hullDamageRemainder, wear = raw?.__typed === "f64" ? typeof raw.base64 === "string" ? V2Core.decodeTyped(raw) : raw.data : null;
          if (!wear || wear.length !== length || Array.from(wear).some((n) => !Number.isFinite(n) || n < 0 || n >= 1)) throw Error("Invalid fractional material wear.");
        }
        if (b.dotHits !== void 0 && (!Array.isArray(b.dotHits) || b.dotHits.some((d) => !d || !["x", "y", "left", "next", "damage", "remaining"].every((k) => Number.isFinite(d[k])) || d.damage < 0 || d.remaining < 0 || !["burn", "corrode"].includes(d.kind)))) throw Error("Invalid finite chemical hazard.");
        if (b.driveVisual !== void 0) {
          const p = b.driveVisual, axes = p?.drive?.axes, raw = p?.throttle, throttle = raw?.__typed === "f64" ? typeof raw.base64 === "string" ? V2Core.decodeTyped(raw) : raw.data : null;
          if (!Array.isArray(axes) || !throttle || throttle.length !== axes.length || Array.from(throttle).some((n) => !Number.isFinite(n) || Math.abs(n) > 1 + 1e-9) || axes.some((a) => !a || !Number.isSafeInteger(a.part) || !model.blueprint?.parts[a.part] || !["x", "y", "torque", "a", "b", "c"].every((k) => Number.isFinite(a[k])))) throw Error("Invalid committed drive output.");
        }
        if (b.energyStores !== void 0) {
          const cells = /* @__PURE__ */ new Set();
          if (!Array.isArray(b.energyStores) || b.energyStores.some((s) => !s || !Number.isSafeInteger(s.part) || s.part < 0 || !Number.isFinite(s.energy) || s.energy < 0 || !Array.isArray(s.indices) || !s.indices.length && s.energy !== 0 || s.indices.some((i) => {
            if (!Number.isSafeInteger(i) || i < 0 || i >= length || cells.has(i)) return true;
            cells.add(i);
            return false;
          }))) throw Error("Invalid detached energy store.");
        }
      }
      for (const s of doc.ships.concat(doc.retainedShips || [])) {
        const model = doc.templates[s.modelKey || s.team + ":" + s.type];
        if (s.hullDamageRemainder !== void 0) {
          const raw = s.hullDamageRemainder;
          if (raw?.__typed !== "f64") throw new Error("Invalid fractional hull wear.");
          const wear = typeof raw.base64 === "string" ? V2Core.decodeTyped(raw) : raw.data;
          if (!wear || wear.length !== model.nx * model.ny * model.nz || Array.from(wear).some((v) => !Number.isFinite(v) || v < 0 || v >= 1)) throw new Error("Invalid fractional hull wear.");
        }
        if (s.interceptor) {
          for (const key of ["refitBudget", "refitAt"]) if (s.interceptor[key] !== void 0 && (!Number.isFinite(s.interceptor[key]) || s.interceptor[key] < 0 || key === "refitBudget" && s.interceptor[key] > (s.componentState?.initial?.battery || 0) + 40)) throw new Error("Invalid interceptor arsenal reserve.");
        }
        if (s.pilot) {
          for (const key of ["evadeX", "evadeY", "evadeUntil", "evasions"]) if (s.pilot[key] !== void 0 && !Number.isFinite(s.pilot[key])) throw new Error("Invalid fighter evasion state.");
        }
        if (savedCompact && s.type === "fighter" && s.pilot) {
          const committed = ["Attack run", "Break"].includes(s.pilot.phase);
          for (const key of ["phaseUntil", "anchorX", "anchorY", "bearing"]) if ((committed || s.pilot[key] !== void 0) && !Number.isFinite(s.pilot[key])) throw new Error("Invalid fighter pass state.");
        }
        if (s.driveOmega !== void 0 && !Number.isFinite(s.driveOmega)) throw new Error("A saved angular velocity is invalid.");
        if (!DEF[s.type] || !model?.mat || !model?.hp || !model?.role || !model?.top || !Number.isFinite(s.angle) || !Number.isFinite(s.hp)) throw new Error("A saved vessel is incomplete.");
        if (edition === "v3" && !model.componentVersion) throw new Error("A V3 vessel is missing its component grid.");
        if (model.assetVersion === 2) {
          const asset = V2Assets.describe(choice[s.team], s.type);
          if (!asset || asset.id !== model.assetId || asset.revision !== model.assetRevision) throw new Error("The saved hull revision is unavailable.");
        }
        if (model.componentVersion) {
          if (s.componentBasis && !["mass", "hull", "thrust", "turn"].every((k) => Number.isFinite(s.componentBasis[k]) && s.componentBasis[k] > 0)) throw new Error("The saved component reference is incomplete.");
          const report = validateComponentDesign(model.blueprint, savedCompact), bp = report.blueprint, state = s.componentState;
          const hullTeam = s.sciFiHullTeam === void 0 ? s.team : s.sciFiHullTeam;
          if (model.componentVersion !== Components.VERSION || !report.valid || bp.shipClass !== s.type || s.modelKey !== hullTeam + ":" + bp.id || model.nx !== bp.width || model.ny !== bp.height || model.nz !== 3 || !state || s.factionKey !== bp.faction) throw new Error("The saved component assembly is incompatible.");
          if (!Array.isArray(state.health) || state.health.length !== bp.parts.length || state.health.some((h) => !Number.isFinite(h) || h < 0 || h > 1) || !Array.isArray(state.mounts) || state.mounts.length !== bp.parts.length || !Number.isFinite(state.energy) || state.energy < 0 || !Number.isSafeInteger(state.shots) || state.shots < 0 || !Number.isInteger(state.revision) || !Number.isFinite(state.shieldRegen) || !state.initial || !state.output) throw new Error("The saved component runtime is incomplete.");
          if (doc.globals.extras?.player?.rules?.systems) {
            const routes = state.routes, plan = VFShipSystems.blueprintPlan({ blueprint: bp }, Components), reactors = Math.max(1, plan.reactors);
            if (!routes || routes.version !== VFShipSystems.VERSION || !Array.isArray(routes.energy) || routes.energy.length !== bp.parts.length || !Number.isSafeInteger(routes.lastTick) || routes.lastTick < -1 || routes.lastTick > doc.savedAt.tick) throw Error("The saved service network is incomplete.");
            let total = 0;
            for (let i = 0; i < routes.energy.length; i++) {
              const n = routes.energy[i], part = plan.parts[i], cap = (part.capacity + (part.kind === "reactor" ? 40 / reactors : 0)) * (incoming?.fleetWarfare ? FleetBalance.profiles[s.type]?.energyCapacity || 1 : 1);
              if (!Number.isFinite(n) || n < 0 || n > cap + 1e-8 || !part.storage && n !== 0) throw Error("Invalid stored component energy.");
              total += n;
            }
            if (Math.abs(total - state.energy) > 1e-7) throw Error("The saved energy stores disagree.");
          }
          for (const key of Object.keys(Components.outputs(bp))) if (!Number.isFinite(state.initial[key]) || !Number.isFinite(state.output[key])) throw new Error("The saved component output is incomplete.");
          for (let i = 0; i < bp.parts.length; i++) {
            const mount = state.mounts[i], kit = Components.weapons[bp.parts[i].kind];
            if (kit) {
              if (!mount || !["angle", "cooldown", "heat"].every((k) => Number.isFinite(mount[k])) || mount.cooldown < 0 || mount.heat < 0 || mount.beam?.at !== void 0 && (!Number.isFinite(mount.beam.at) || mount.beam.at < 0) || mount.beam && !["x0", "y0", "x1", "y1", "left"].every((k) => Number.isFinite(mount.beam[k]))) throw new Error("A saved component turret is incomplete.");
              if (kit.expansion) {
                if (doc.globals.extras?.sciFi !== SciFi.VERSION) throw Error("A new fleet mount has no rule marker.");
                SciFi.validateMount(mount, kit, { maxCooldown: incoming?.fleetWarfare === FleetBalance.VERSION ? FleetBalance.weapon(s.type, kit).batteryPeriod : void 0 });
              }
              if (kit.frontier) {
                if (doc.globals.extras?.frontier !== Frontier.VERSION) throw Error("A Frontier mount has no rule marker.");
                Frontier.validateMount(mount, kit);
              }
              if (kit.saucer && (mount.charging === true && (kit.charge <= 0 || !Number.isFinite(mount.charge)) || mount.charging !== void 0 && typeof mount.charging !== "boolean" || mount.charge !== void 0 && (!Number.isFinite(mount.charge) || mount.charge < 0 || mount.charge > kit.charge) || ["targetId", "scanTick"].some((k) => mount[k] !== void 0 && (!Number.isSafeInteger(mount[k]) || mount[k] < 0)))) throw new Error("A saved lensing emitter is incomplete.");
            } else if (mount !== null) throw new Error("A saved component turret has no physical part.");
          }
          if (!checkedComponents.has(s.modelKey)) {
            const base2 = Components.compile(bp, { team: hullTeam, radius: shipDefinition(hullTeam, s.type, bp.faction, pacing === Pacing.VERSION, combat === Combat.VERSION, savedCompact, incoming?.hullEndurance === WeaponFeel.ENDURANCE).r, materials: VX });
            if (model.key !== s.modelKey || model.cs !== base2.cs || model.count !== base2.count || model.totalHP !== base2.totalHP || model.boundingRadius !== base2.boundingRadius || JSON.stringify(model.partRoles) !== JSON.stringify(base2.partRoles)) throw new Error("The saved component base is incompatible.");
            for (const key of ["mat", "hp", "role", "top", "partAt", "componentDensity"]) {
              const raw = model[key], a = raw && typeof raw.base64 === "string" ? V2Core.decodeTyped(raw) : raw?.data;
              if (!a || a.length !== base2[key].length || a.some((value, i) => value !== base2[key][i])) throw new Error("The saved component grid is incompatible.");
            }
            checkedComponents.add(s.modelKey);
          }
        }
      }
      const targetShips = new Map(doc.ships.concat(doc.retainedShips || []).map((s) => [s.id, s]));
      if (warfare) {
        const groups2 = new Map(warfare.planner.cohorts);
        for (const [id2, p] of warfare.planner.states) if (!targetShips.has(id2) || p.focus && !targetShips.has(p.focus) || p.anchor && !targetShips.has(p.anchor) || !groups2.has(p.cohort) || p.slot >= groups2.get(p.cohort).nextSlot) throw Error("Invalid saved fleet plan references.");
        for (const contacts of warfare.planner.contacts) for (const id2 of contacts) if (!targetShips.has(id2)) throw Error("Unknown saved fleet contact.");
        for (const c of groups2.values()) if (c.leader && !targetShips.has(c.leader)) throw Error("Unknown saved fleet anchor.");
      }
      for (const s of targetShips.values()) {
        const model = doc.templates[s.modelKey || s.team + ":" + s.type], bp = model?.blueprint;
        for (const m of [...s.componentState?.mounts || [], ...s.arsenal?.mounts || []]) if (m?.feelShots !== void 0 && (incoming?.weaponFeel !== WeaponFeel.VERSION || !Array.isArray(m.feelShots) || m.feelShots.length < 1 || m.feelShots.length > 4 || m.feelShots.some((v, i) => !Number.isFinite(v) || v < 0 || v > doc.savedAt.sim + 1e-8 || i && v < m.feelShots[i - 1]))) throw Error("Invalid weapon recoil history.");
        const validateCycle = (m, kind, count, cost, options2 = {}) => {
          if (m?.cycle === void 0) return;
          const c = m.cycle, expected = WeaponFeel.schedule(kind, count, options2);
          if (incoming?.weaponFeel !== WeaponFeel.VERSION || !WeaponFeel.validCycle(c, kind, count, doc.savedAt.sim) || JSON.stringify(c.offsets) !== JSON.stringify(expected) || !Number.isFinite(c.paid) || Math.abs(c.paid - cost / count * c.next) > 1e-7 || !targetShips.has(c.target) || targetShips.get(c.target).team === s.team) throw Error("Invalid pending weapon cycle.");
        };
        for (let i = 0; i < (s.componentState?.mounts.length || 0); i++) {
          const part = bp.parts[i], base2 = Components.weapons[part.kind], kit = incoming?.fleetWarfare === FleetBalance.VERSION ? FleetBalance.weapon(s.type, base2) : base2, m = s.componentState.mounts[i];
          if (m?.cycle && (kit?.expansion || kit?.frontier || kit?.exotic || kit?.saucer || !kit)) throw Error("This installed weapon owns a specialist firing controller.");
          if (kit) validateCycle(m, part.kind, kit.pellets || 1, kit.energy, { simultaneous: /canister|shotgun|flechette/.test(part.kind + " " + kit.kind) });
        }
        for (const m of s.arsenal?.mounts || []) {
          if (!m.cycle) continue;
          if (m.kind !== "main" || !bp) throw Error("Invalid native weapon cycle owner.");
          const part = bp.parts[m.componentPart], weapon = armamentFor({ ...s, model: { ...model, blueprint: bp } }, part), cfg = terranLoadout(s.factionKey, s.type), kit = Components.weapons[part?.kind];
          if (!cfg || !kit || weapon.beam) throw Error("Invalid native firing cycle.");
          validateCycle(m, weapon.kind, cfg.barrels, kit.energy, { simultaneous: /canister|shotgun|flechette/.test(weapon.kind) });
        }
      }
      if (incoming?.hullEndurance || incoming?.fleetWarfare) for (const b of doc.ships.concat(doc.retainedShips || [], doc.wrecks)) for (const m of b.catastrophe?.magazines || []) {
        if (!m.indices.length) {
          if (m.capacity !== 0 || m.reserve !== 0 || m.status !== "spent") throw Error("Invalid empty magazine transfer.");
          continue;
        }
        const model = doc.templates[b.modelKey || b.team + ":" + b.type], original = targetShips.get(Number(b.catastrophe.origin.slice(2))), originModel = original && doc.templates[original.modelKey || original.team + ":" + original.type];
        const bp = originModel?.blueprint || model?.blueprint, part = bp?.parts[m.part];
        if (bp && (!part || part.kind !== "ammo")) throw Error("A magazine has no physical owner.");
        const spec = Components.catalog.ammo, originalHP = spec.w * spec.h * 3 * spec.hp, capacity = incoming.fleetWarfare ? FleetBalance.magazine(original?.type || b.type) : WeaponFeel.magazine(original?.type || b.type, true);
        if (m.capacity > capacity + 1e-7 || Math.abs(m.capacity - capacity * m.initialHP / originalHP) > 1e-6) throw Error("Invalid physical magazine capacity.");
      }
      for (const s of targetShips.values()) if (s.order && (s.order.partIndex !== void 0 || s.order.systemPriority !== void 0)) {
        const order = s.order, target = targetShips.get(order.id), parts = target && doc.templates[target.modelKey || target.team + ":" + target.type]?.blueprint?.parts;
        if (!doc.globals.extras?.player?.rules?.systems || order.kind !== "attack" || order.systemPriority !== void 0 && !["weapons", "propulsion", "power"].includes(order.systemPriority) || order.partIndex !== void 0 && (!Number.isInteger(order.partIndex) || order.partIndex < -1 || parts && order.partIndex >= parts.length)) throw Error("Invalid component targeting order.");
      }
      if (doc.globals.camera && !["x", "y", "z", "tx", "ty", "tz"].every((k) => Number.isFinite(doc.globals.camera[k])) || doc.globals.camera && doc.globals.camera.z <= 0) throw new Error("The saved camera is incomplete.");
      for (const p of doc.rounds.concat(doc.retainedRounds || [])) if ((p.kind === "veyra-disc" || p.veyraDisc !== void 0) && (p.veyraDisc !== true || p.kind !== "veyra-disc" || p.guided !== true || ![-1, 0, 1].includes(p.orbitSide) || !["discTurn", "discFanLife", "discGuideLife"].every((k) => Number.isFinite(p[k]) && p[k] > 0) || !Number.isInteger(p.systemId) || p.systemId < 0 || p.systemId >= SYSTEMS.length)) throw new Error("A saved lensing disc is incomplete.");
      for (const s of doc.ships.concat(doc.retainedShips || [])) if (s.fleetCondition && (!incoming?.fleetWarfare || !["operational", "degraded", "disabled", "destroyed"].includes(s.fleetCondition.condition) || !Number.isFinite(s.fleetCondition.since) || s.fleetCondition.since < 0 || s.fleetCondition.since > doc.savedAt.sim + 1e-6 || typeof s.fleetCondition.reason !== "string" || s.fleetCondition.reason.length > 120)) throw Error("Invalid saved fleet condition.");
      const savedLedger = doc.globals.extras?.player?.ledger;
      if (savedLedger && (!Number.isSafeInteger(savedLedger.epoch) || !Array.isArray(savedLedger.teams) || savedLedger.teams.length !== 2 || savedLedger.teams.some((t) => !t || !Number.isFinite(t.lost) || !Number.isFinite(t.ships) || !t.classes) || !Array.isArray(savedLedger.events) || savedLedger.events.some((e) => !e || typeof e.name !== "string" || !["x", "y", "time", "crew"].every((k) => Number.isFinite(e[k]))))) throw new Error("The saved casualty ledger is incomplete.");
      if (doc.globals.extras?.player?.rules) v2ValidateRules(doc.globals.extras.player.rules);
      const savedClaims = doc.globals.extras?.player?.claims;
      if (savedClaims !== void 0 && (!Array.isArray(savedClaims) || savedClaims.some((e) => !Array.isArray(e) || e.length !== 2 || !Number.isSafeInteger(e[0]) || e[0] < 1 || !Number.isFinite(e[1]) || e[1] < 0))) throw new Error("The saved target reservations are incomplete.");
      return doc;
    }
    root.__wingSupport = { stats: wingUpgradeStats };
    root.__v2 = {
      version: 1,
      factions() {
        const stock = Object.keys(FACTION_LIBRARY[0]).map((key) => ({ key, name: FACTION_LIBRARY[0][key].name, detail: FACTION_LIBRARY[0][key].descriptor, theme: V2Assets.designs[key]?.theme, classes: V2Assets.designs[key]?.allowed.slice() }));
        const custom = new Map([...factionLibrary, ...activeFactions.values()].map((f) => [f.id, f]));
        return stock.concat([...custom.values()].map((f) => ({ key: f.id, name: f.name, detail: f.description, theme: "Your original fleet", classes: Components.classes.slice(), custom: true })));
      },
      configuration: v2Configuration,
      validateConfiguration: v2ValidateConfig,
      validateBattle: v2ValidateBattle,
      rules: v2RuleSettings,
      defaultRules() {
        return VFEngine.battleRules(JSON.parse(JSON.stringify(v2DefaultRules)));
      },
      async start(config) {
        config = v2ValidateConfig(config);
        if (config.rules.physics) await rigidReady;
        return v2SceneCommit(() => {
          const docs = config.customFactions || [config.defender, config.attacker].map((key) => customFaction(key)).filter(Boolean);
          activateFactions(factionDocuments(docs));
          battleScene = config.scene ? CustomFactions.clone(config.scene) : null;
          arenaState = config.map === "open-space" ? { version: VFArenaArmadas.VERSION, map: "open-space", bounds: { x: 65e3, y: 37500, w: 12e3, h: 9e3 }, winner: null, completedAt: null } : null;
          gameEdition = config.edition;
          battleSeed = config.seed;
          Object.assign(v2Engine, V2_DEFAULT_KERNELS);
          roundPool.length = 0;
          roundsRetired.length = 0;
          roundPoolCreated = roundPoolReused = 0;
          nextImpactProjId = 1;
          if (labMode && labOptions) Object.assign(options, labOptions);
          labOptions = null;
          trialFlagRestore = null;
          v2ApplyRules(config.rules || v2DefaultRules);
          factionChoice[0] = config.defender;
          factionChoice[1] = config.attacker;
          SOLAR.doctrine = faction(0).defaultDoctrine || "balanced";
          SOLAR.wavePeriod = faction(1).pressure || 72;
          for (const key of ["reinforceDefender", "reinforceAttacker", "production"]) options[key] = config[key];
          options.reinforce = !arenaActive();
          if (arenaActive()) {
            options.production = arenaState.version === 3 && config.production === true;
            options.reinforceDefender = options.reinforceAttacker = false;
          }
          for (const key of ["agileFighters", "squadrons", "concordWarp"]) experience[key] = config[key];
          templates.clear();
          shipSprites.clear();
          paintCache.clear();
          closeInterior();
          clearRosterRows();
          rosterPage = 0;
          applyFactionSettings();
          reset(config.rules.pacing === Pacing.VERSION, config.rules.combat === Combat.VERSION, config.rules.armaments === Components.REFIT_VERSION, ["effects-v2", "effects-v3", "effects-v4"].includes(config.rules.effects), config.rules.catastrophe === Destruction.VERSION, config.rules.exotics === Expansion.VERSION, config.rules.compactFighters === Combat.COMPACT_FIGHTERS_VERSION, config.rules.fighterBlasters === Components.FIGHTER_BLASTERS_VERSION, config.rules.hullDesigns === Components.HULL_DESIGNS_VERSION);
          spentHulksEnabled = config.rules.spentHulks === SPENT_HULKS_VERSION;
          nukesEnabled = config.rules.nukes === NUKES_VERSION;
          capitalAdvanceEnabled = config.rules.capitalAdvance === CapitalTactics.VERSION;
          frontlineCommitment = config.rules.frontline === Frontline.VERSION;
          frontlineNavigationCache = null;
          doctrineCommitment = config.rules.doctrine === Frontline.DOCTRINE_VERSION;
          doctrineNavigationCache = null;
          teamworkCommitment = config.rules.teamwork === Teamwork.VERSION;
          teamworkNavigationCache = null;
          damagePresentation = config.rules.damage === DamagePresentation.VERSION;
          thrusterPhysics = config.rules?.thrusters !== false;
          reflectPrefsToControls();
          writePrefs();
          if (fleetWarfareEnabled) setSimulationSpeed(FleetBalance.clock.cinematicSpeed);
          root.dispatchEvent(new CustomEvent("vf-battle-change"));
          return v2Configuration();
        }, config);
      },
      capture() {
        return v2Committed(() => {
          const wasPaused = paused;
          paused = true;
          try {
            return VFSaveCodec.captureCompact(root.__test.state(), { rng: seed, idNext: id, runtime: v2RoundRuntime(), roundObjects: { pool: roundPool, retired: roundsRetired, biters, ramDrones }, extras: { ...root.__test.__save.getExtra(), ...rigidEnabled ? { rigid: ensureRigid().capture() } : {}, player: { format: 1, doctrine: SOLAR.doctrine, pressure: SOLAR.wavePeriod, claims: Array.from(claims), rules: v2RuleSettings(), labOptions: labOptions ? { ...labOptions } : null, trialFlags: trialFlagRestore ? { ...trialFlagRestore } : null, ledger: { epoch: ledger.epoch, teams: ledger.teams, events: ledger.events.map(({ type, ...event }) => ({ ...event, vesselType: type })) } } }, wing: root.__wingSupport.stats });
          } finally {
            paused = wasPaused;
          }
        });
      },
      async load(input, options2 = {}) {
        const preview = VFSaveCodec.decode(input, options2.importLimits);
        if (preview.schema === 3) await rigidReady;
        return v2Committed(() => {
          options2.signal?.throwIfAborted();
          const doc = v2ValidateBattle(input, options2.importLimits);
          const registryBefore = validatingFactions;
          validatingFactions = new Map(factionDocuments(doc.globals.extras?.customFactions || []).map((f) => [f.id, f]));
          let report;
          try {
            report = VFSaveCodec.apply(doc, root.__test.state(), { def: (team, type, key) => shipDefinition(team, type, key, doc.globals.extras?.v2?.pacing === Pacing.VERSION, doc.globals.extras?.v2?.combat === Combat.VERSION, doc.globals.extras?.v2?.compactFighters === Combat.COMPACT_FIGHTERS_VERSION, doc.globals.extras?.hullEndurance === WeaponFeel.ENDURANCE, doc.globals.extras?.fleetWarfare?.version === FleetBalance.VERSION), defModel: (s, m) => {
              const hullTeam = s.sciFiHullTeam === void 0 ? s.team : s.sciFiHullTeam, settings = doc.globals.extras?.v2, paced = settings?.pacing === Pacing.VERSION, refined = settings?.combat === Combat.VERSION, compact = settings?.compactFighters === Combat.COMPACT_FIGHTERS_VERSION;
              if (!s.componentCustom) return shipDefinition(hullTeam, s.type, m.blueprint.faction, paced, refined, compact, doc.globals.extras?.hullEndurance === WeaponFeel.ENDURANCE, doc.globals.extras?.fleetWarfare?.version === FleetBalance.VERSION);
              s.componentBasis = s.componentBasis || (settings?.edition !== "v3" ? V2Assets.componentReference[m.blueprint.faction + ":" + s.type] : null);
              const base2 = componentDefinition(m.blueprint, hullTeam, s.componentBasis || void 0, paced, refined, compact, doc.globals.extras?.hullEndurance === WeaponFeel.ENDURANCE, doc.globals.extras?.fleetWarfare?.version === FleetBalance.VERSION, doc.globals.extras?.player?.rules);
              return s.sciFiDecoy === true ? SciFiResources.decoyDefinition(base2) : s.gravetidePuppet === true ? SciFiResources.puppetDefinition(base2) : base2;
            }, importLimits: options2.importLimits, savedFactionDefinitions: true, updateMass: (s) => updateMassProperties(s, doc.globals.extras?.v2?.compactFighters === Combat.COMPACT_FIGHTERS_VERSION), refreshSpatial: root.__test.refreshSpatialIndex, access: root.__test.__save, stores: { wing: wingUpgradeStats } });
          } finally {
            validatingFactions = registryBefore;
          }
          if (!doc.runtime) {
            roundPool.length = 0;
            roundsRetired.length = 0;
          }
          simulation.epoch++;
          resetAutoTrial();
          paused = true;
          accum = 0;
          fastForward = null;
          closeInterior();
          particles.length = 0;
          events.length = 0;
          keys.clear();
          clearRosterRows();
          rosterPage = 0;
          const player = doc.globals.extras?.player;
          if (player && ["balanced", "defend", "counterattack"].includes(player.doctrine)) SOLAR.doctrine = player.doctrine;
          if (Number.isFinite(player?.pressure)) SOLAR.wavePeriod = player.pressure;
          if (player?.rules) v2ApplyRules(player.rules);
          else {
            fleetWarfareEnabled = false;
            fleetStances = ["balanced", "balanced"];
            rigidEnabled = false;
            routedEnabled = false;
            weaponFeelEnabled = false;
            enduranceEnabled = false;
            cleanVisuals = false;
          }
          if (rigidEnabled) {
            rigidWorld?.dispose();
            rigidWorld = null;
            ensureRigid().restore(doc.globals.extras.rigid, ships.concat(wrecks), livingStatics());
          } else {
            rigidWorld?.dispose();
            rigidWorld = null;
          }
          routed.reset();
          if (routedEnabled) {
            for (const b of ships) if (b.componentState && (!fleetWarfareEnabled || b.alive)) routed.state(b);
          }
          cinematicRestore = doc.globals.extras.cinematicState || null;
          if (doc.globals.extras.catastrophePreferences) root.__catastrophe.configure(doc.globals.extras.catastrophePreferences);
          if (exoticsEnabled) exotic.restore(doc.globals.extras.exoticState);
          labOptions = player?.labOptions || null;
          trialFlagRestore = player?.trialFlags || null;
          if (frontlineCommitment) restoreFrontlineOrders(doc.globals.extras.v2.frontlineOrders);
          if (doctrineCommitment) restoreDoctrineOrders(doc.globals.extras.v2.doctrineOrders);
          if (teamworkEnabled()) restoreTeamworkOrders(doc.globals.extras.v2.teamworkOrders);
          if (fleetWarfareEnabled) {
            fleetPlanner.restore(doc.globals.extras.fleetWarfare.planner, doc.savedAt.tick);
            Object.assign(fleetStats, doc.globals.extras.fleetWarfare.stats);
            hitEffects = (doc.globals.extras.fleetWarfare.hits || []).map((e) => ({ ...e }));
            committedFleetEvents.length = 0;
            committedFleetEvents.push(...(doc.globals.extras.fleetWarfare.events || []).map((e) => ({ ...e })));
            fleetEventSerial = doc.globals.extras.fleetWarfare.eventSerial || 0;
            fleetPlanPublicationKey = null;
            publishedFleet = null;
            catastropheArt?.clear();
            fleetEventSeen.clear();
            for (const e of committedFleetEvents) {
              catastropheArt?.note(e);
              fleetEventSeen.add(e.id);
            }
          }
          if (player?.claims) {
            claims.clear();
            for (const [id2, value] of player.claims) claims.set(id2, value);
          }
          if (player?.ledger) {
            ledger = { epoch: player.ledger.epoch, teams: player.ledger.teams.map((t) => ({ ...t, classes: { ...t.classes } })), events: player.ledger.events.map(({ vesselType, ...event }) => ({ ...event, type: vesselType })) };
          }
          paintCache.clear();
          shipSprites.clear();
          applyFactionSettings();
          reflectPrefsToControls();
          $("pause").textContent = "Resume";
          $("pause").setAttribute("aria-pressed", "true");
          updateHUD();
          syncZoom();
          writePrefs();
          root.dispatchEvent(new CustomEvent("vf-battle-change"));
          return report;
        });
      },
      status() {
        let engaged = 0, damaged = 0, visible2 = 0;
        for (const s of ships) if (s.alive) {
          if (s.target?.alive && !s.transit) engaged++;
          if (s.vox) damaged++;
          const p = worldToScreen(s.x, s.y);
          if (p.x >= 0 && p.x <= cw && p.y >= 0 && p.y <= ch) visible2++;
        }
        return { arena: arenaStatus(), edition: gameEdition, seed: battleSeed ?? 79321, ships: ships.reduce((n, s) => n + !!s.alive, 0), rounds: rounds.length, wrecks: wrecks.length, engaged, damaged, visible: visible2, sim, tick, paused, compute: simulation.active, renderer: graphics.active, memory: V2Core.memoryOf(ships, wrecks), engine: { ...v2Engine }, kernels: { ...V2Core.metrics } };
      },
      bookmark() {
        return { x: camera.x, y: camera.y, z: camera.z };
      },
      visitCamera(point) {
        if (!point || !["x", "y", "z"].every((k) => Number.isFinite(point[k])) || point.z <= 0) throw new Error("Invalid camera bookmark.");
        manualCamera();
        camera.x = camera.tx = clamp(point.x, -W * 0.3, W * 1.3);
        camera.y = camera.ty = clamp(point.y, -H * 0.3, H * 1.3);
        camera.z = camera.tz = clamp(point.z, 0.55, 1024);
        syncZoom();
      },
      contributors() {
        return Object.values(battleChronicle.heroes).sort((a, b) => b.damage - a.damage || a.id - b.id).slice(0, 8).map((h) => ({ ...h, alive: !!shipsById.get(h.id)?.alive }));
      },
      inspect(id2) {
        const s = shipsById.get(id2);
        if (!s?.alive) return false;
        viewShip(s);
        return true;
      },
      // Experiment switches alter implementation only. Battle content/version is
      // separate, allowing paired reference/candidate runs on identical fleets.
      kernels(config) {
        if (simulation.inFlight) throw new Error("Wait for a committed tick.");
        for (const key of Object.keys(v2Engine)) if (typeof config?.[key] === "boolean") v2Engine[key] = config[key];
        return { ...v2Engine };
      },
      taskforces(s) {
        return { wing: squadronPlan(s), circuit: machineNetwork(s) };
      },
      refreshRoster() {
        updateRoster(true);
      }
    };
    function beginArenaArrival(ship) {
      const duration = ship.r < 20 ? 1.7 : ship.type === "flagship" || ship.type === "bastion" ? 3.2 : 2.5;
      ship.warp = duration;
      ship.arrivalFx = { x: ship.x, y: ship.y, heading: ship.angle, at: sim, duration };
      ship.aiMode = "WARP ARRIVAL / STABILIZING";
    }
    function deployArenaRows(team, rows, x, y) {
      const ids = [], bounds = arenaBounds();
      if (!arenaManualReinforcements() || !bounds || !Number.isFinite(x) || !Number.isFinite(y) || x < bounds.x || x > bounds.x + bounds.w || y < bounds.y || y > bounds.y + bounds.h) return { ids, requested: rows.length };
      for (const row of rows) {
        const d = row.bp ? componentDefinition(row.bp, team) : shipDefinition(team, row.type);
        if (!d) continue;
        MAX_R = Math.max(MAX_R, d.r);
        const point = VFArenaArmadas.slot(bounds, x, y, d.r, clearAt);
        if (!point) continue;
        const ship = spawn(team, row.type, point.x, point.y, false, null, row.bp || null);
        if (!ship) continue;
        ship.angle = ship.turret = team ? Math.PI : 0;
        ship.homeStart = null;
        ship.departAt = 0;
        ship.systemId = 1;
        ship.objective = null;
        ship.aiNext = 0;
        ship.retreating = false;
        beginArenaArrival(ship);
        ids.push(ship.id);
      }
      sg.build(ships);
      updateHUD();
      return { ids, requested: rows.length };
    }
    function deployArenaAt(team, type, count, x, y) {
      const rows = [];
      for (let packet = 0; packet < count; packet++) {
        if (type === "taskforce") {
          const custom = customFaction(factionChoice[team]);
          if (custom) {
            for (const row of custom.roster) for (let i = 0; i < row.count; i++) rows.push({ type: row.blueprint.shipClass, bp: row.blueprint });
          } else rows.push(...VFArenaArmadas.stock(Components.classes.filter((k) => factionHullAllowed(team, k)), true));
        } else for (let i = 0; i < (type === "fighter" ? 12 : type === "bomber" ? 6 : 1); i++) rows.push({ type });
      }
      return deployArenaRows(team, rows, x, y);
    }
    function startArena() {
      options.production = arenaState.version === 3 && options.production;
      options.reinforce = options.reinforceDefender = options.reinforceAttacker = false;
      siteCounts = [0, 0];
      const plans = [[], []];
      for (let team = 0; team < 2; team++) {
        if (battleScene) {
          for (const row of battleScene.teams[team]) for (let i = 0; i < row.count; i++) plans[team].push({ type: row.blueprint.shipClass, bp: row.blueprint, id: row.id || null });
        } else if (customFaction(factionChoice[team])) {
          for (const row of customFaction(factionChoice[team]).roster) for (let i = 0; i < row.count; i++) plans[team].push({ type: row.blueprint.shipClass, bp: row.blueprint, id: row.id });
        } else {
          const allowed = Components.classes.filter((type) => factionHullAllowed(team, type) && type !== "biter");
          if (arenaState.version === 3) plans[team] = VFArenaArmadas.stock(allowed);
          else for (const type of allowed) plans[team].push({ type });
        }
      }
      const radii = plans.map((rows, t) => rows.map((row) => row.bp ? componentDefinition(row.bp, t).r : shipDefinition(t, row.type).r));
      const armada = arenaState.version === 3 && !battleScene ? VFArenaArmadas.layout(plans, radii) : null;
      const laneCount = Math.max(8, Math.ceil(Math.sqrt(Math.max(...plans.map((rows) => rows.length)))));
      const radius = Math.max(20, ...radii.flat()), spacing = Math.max(180, radius * 2.5 + 35), gap = arenaFleetGap(battleScene, radius, spacing), extent = Math.max(...plans.map((rows) => Math.ceil(rows.length / laneCount) * spacing)), height = Math.max(9e3, Math.min(laneCount, Math.max(...plans.map((rows) => rows.length))) * spacing + 3e3), width = Math.max(12e3, gap + extent * 2 + 3e3 + (battleScene?.formation === "wedge" ? Math.max(0, laneCount - 1) * spacing * 0.45 : 0));
      arenaState.bounds = armada ? armada.bounds : { x: 71e3 - width / 2, y: 42e3 - height / 2, w: width, h: height };
      arenaState.winner = null;
      arenaState.completedAt = null;
      for (let team = 0; team < 2; team++) {
        const rows = plans[team], lanes = Math.min(laneCount, rows.length);
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i], lane = i % laneCount - (lanes - 1) / 2, col = Math.floor(i / laneCount), offset = battleScene?.formation === "wedge" ? Math.abs(lane) * spacing * 0.45 : battleScene?.formation === "cloud" ? Math.sin(i * 2.399) * spacing * 0.4 : 0;
          const point = armada?.positions[team][i] || { x: 71e3 + (team ? 1 : -1) * (gap / 2 + col * spacing + offset), y: 42e3 + lane * spacing };
          const ship = spawn(team, row.type, point.x, point.y, false, null, row.bp || null);
          if (!ship) throw Error("Arena fleet placement failed.");
          ship.angle = ship.turret = team ? Math.PI : 0;
          ship.rosterId = row.id || null;
          ship.homeStart = null;
          ship.departAt = 0;
          ship.systemId = 1;
          ship.objective = null;
          ship.aiNext = 0;
          ship.retreating = false;
          if (armada) beginArenaArrival(ship);
        }
      }
      sg.build(ships);
      tactical.build(ships);
      buildSiteButtons();
      applyFactionSettings();
      arenaCamera();
      updateHUD();
      log("OPEN SPACE \xB7 " + ships.length + " ships \xB7 last fleet standing");
    }
    function validateStudioScene(scene, config) {
      if (!scene || scene.version !== 1 || !["line", "wedge", "cloud"].includes(scene.formation) || !Number.isFinite(scene.distance) || scene.distance < 500 || scene.distance > 6e3 || !Array.isArray(scene.teams) || scene.teams.length !== 2) throw Error("Invalid sandbox battle scene.");
      for (let team = 0; team < 2; team++) {
        const rows = scene.teams[team];
        if (!Array.isArray(rows) || rows.length < 1 || rows.length > 64) throw Error("Each side needs 1\u201364 designs.");
        for (const row of rows) {
          const report = validateComponentDesign(row.blueprint, (config.rules || v2DefaultRules).compactFighters === Combat.COMPACT_FIGHTERS_VERSION);
          if (row.blueprint.faction !== (team ? config.attacker : config.defender)) throw Error("Scene ships must belong to their selected faction.");
          if (!report.valid || !Number.isInteger(row.count) || row.count < 1 || row.count > 100) throw Error("Scene designs must be valid, with 1\u2013100 ships per entry.");
        }
      }
      return scene;
    }
    function startStudioScene(scene) {
      let order = 0;
      for (let team = 0; team < 2; team++) {
        let index = 0;
        const spacing = Math.max(180, ...scene.teams[team].map((row) => componentDefinition(row.blueprint, team).r * 2.4 + 35)), lanes = Math.min(8, scene.teams[team].reduce((n, row) => n + row.count, 0));
        for (const row of scene.teams[team]) for (let j = 0; j < row.count; j++) {
          const col = Math.floor(index / 8), lane = index % 8 - (lanes - 1) / 2, offset = scene.formation === "wedge" ? Math.abs(lane) * spacing * 0.45 : scene.formation === "cloud" ? Math.sin(index * 2.399) * spacing * 0.4 : 0;
          const x = 71e3 + (team ? 1 : -1) * (scene.distance / 2 + col * spacing + offset), y = 42e3 + lane * spacing, s = spawn(team, row.blueprint.shipClass, x, y, false, null, row.blueprint);
          if (!s) throw Error("The scene could not fit this fleet in open space. Use fewer ships or a different formation.");
          s.homeStart = null;
          s.departAt = 0;
          s.systemId = 1;
          s.aiNext = 0;
          s.objective = null;
          s.rosterId = row.id || null;
          index++;
          order++;
        }
      }
      for (const s of ships) {
        let enemy = null, best = Infinity;
        for (const other of ships) if (other.team !== s.team) {
          const dd = dist(s, other);
          if (dd < best) {
            best = dd;
            enemy = other;
          }
        }
        if (enemy) {
          s.order = { kind: "attack", id: enemy.id };
          s.target = enemy;
        }
      }
      options.director = true;
      filmNext = 0;
      camera.x = camera.tx = 71e3;
      camera.y = camera.ty = 42e3;
      camera.z = camera.tz = clamp(cw / (base * (scene.distance + 1400)), 1, 100);
      log("SANDBOX \xB7 " + order + " player-selected ships deployed.");
    }
    function trialStatus() {
      if (!studioTrial) return null;
      const rows = [];
      for (const initial of studioTrial.ships) {
        const s = shipsById.get(initial.id), out = s?.alive ? s.componentState?.output : null, contribution = battleChronicle.heroes?.[initial.id];
        rows.push({ id: initial.id, name: initial.name, team: initial.team, alive: !!s?.alive, hull: s?.alive ? Math.max(0, s.hp / s.d.hp) : 0, power: out?.power || 0, thrust: out ? out.thrust * (out.bridge > 0 ? out.power : 0) / Math.max(0.01, initial.thrust * initial.power) : 0, firepower: out ? out.weaponsAlive / Math.max(1, initial.weapons) : 0, firstFailure: initial.firstFailure, damage: contribution?.damage || 0 });
      }
      return { elapsed: sim, finished: sim >= studioTrial.duration || ![0, 1].every((team) => ships.some((s) => s.alive && s.team === team)), rows };
    }
    function updateStudioTrial() {
      if (!studioTrial) return;
      for (const row of studioTrial.ships) {
        if (row.firstFailure) continue;
        const s = shipsById.get(row.id);
        if (!s?.alive) {
          row.firstFailure = { kind: "Hull lost", at: sim };
          continue;
        }
        const bp = s.model.blueprint;
        for (let i = 0; i < bp.parts.length; i++) if (s.componentState.health[i] < 0.25 && Components.catalog[bp.parts[i].kind].group !== "Structure") {
          row.firstFailure = { kind: Components.catalog[bp.parts[i].kind].name, at: sim };
          break;
        }
      }
      const status = trialStatus();
      if (status.finished && !studioTrial.finished) {
        studioTrial.finished = true;
        paused = true;
        updateHUD();
        root.dispatchEvent(new CustomEvent("vf-trial-complete", { detail: status }));
      }
    }
    root.__studio = {
      validateScene: validateStudioScene,
      library(docs) {
        const checked = factionDocuments(docs);
        factionLibrary = checked;
        return checked.length;
      },
      view(view) {
        if (!view || !["x", "y", "z", "tx", "ty", "tz"].every((k) => Number.isFinite(view.camera?.[k]))) throw Error("Invalid trial camera.");
        Object.assign(camera, view.camera);
        selected = new Set((view.selected || []).filter((id2) => shipsById.has(id2)));
        if (typeof view.mode === "string") mode = view.mode;
        for (const key of ["director", "shakes", "sound", "spectacle", "xray"]) if (typeof view.options?.[key] === "boolean") options[key] = view.options[key];
        followId = shipsById.has(view.extras?.followId) ? view.extras.followId : null;
        return true;
      },
      paused() {
        return paused;
      },
      pause(value) {
        paused = !!value;
        updateHUD();
        return paused;
      },
      async scene(config) {
        return root.__v3.start(config);
      },
      async trial(blueprint, opponent = "aegis", type = "frigate", seedValue = 79321, returnPaused = paused) {
        const report = validateComponentDesign(blueprint);
        if (!report.valid) throw Error(report.errors.join(" "));
        const enemyRow = customFaction(opponent)?.roster.find((r) => r.id === type), enemy = enemyRow ? Components.copy(enemyRow.blueprint) : componentPreset(opponent, type);
        if (!Components.analyze(enemy).valid) throw Error("Choose a valid opponent design.");
        if (!studioReturn) studioReturn = { battle: JSON.parse(JSON.stringify(await root.__v3.capture())), paused: returnPaused === true };
        const scene = { version: 1, formation: "line", distance: 1e3, teams: [[{ blueprint: report.blueprint, count: 1 }], [{ blueprint: enemy, count: 1 }]] }, config = { ...root.__v3.configuration(), defender: report.blueprint.faction, attacker: opponent, seed: seedValue, production: false, reinforceDefender: false, reinforceAttacker: false, scene };
        delete config.map;
        config.customFactions = [...new Map([...config.customFactions || [], ...factionLibrary].map((f) => [f.id, f])).values()];
        config.rules = { ...config.rules, flight: Visual.VERSION, effects: config.rules.fleetWarfare ? "effects-v4" : config.rules.weaponFeel ? "effects-v3" : "effects-v2", catastrophe: Destruction.VERSION, exotics: Expansion.VERSION };
        studioLastTrial = { blueprint: Components.copy(report.blueprint), opponent, type, seedValue };
        await root.__v3.start(config);
        studioTrial = { duration: 60, finished: false, ships: ships.map((s) => ({ actor: s, id: s.id, name: hullName(s), team: s.team, thrust: s.componentState.initial.thrust, weapons: s.componentState.initial.weaponsAlive, power: s.componentState.initial.bridge > 0 ? s.componentState.initial.power : 0, firstFailure: null })) };
        paused = false;
        root.dispatchEvent(new CustomEvent("vf-trial-start"));
        return trialStatus();
      },
      status: trialStatus,
      last() {
        return studioLastTrial ? CustomFactions.clone(studioLastTrial) : null;
      },
      async retry() {
        if (!studioLastTrial) throw Error("Run a trial first.");
        const q = studioLastTrial;
        return this.trial(q.blueprint, q.opponent, q.type, q.seedValue);
      },
      async return() {
        if (!studioReturn) return;
        const saved = studioReturn;
        await root.__v3.load(saved.battle);
        paused = saved.paused;
        studioReturn = null;
        studioTrial = null;
        updateHUD();
        root.dispatchEvent(new CustomEvent("vf-trial-return"));
      },
      hasReturn() {
        return !!studioReturn;
      },
      pin(id2) {
        const s = shipsById.get(id2);
        if (!s?.alive) return false;
        followId = id2;
        options.director = false;
        filmSubject = { id: id2 };
        filmNext = 10;
        updateHUD();
        return true;
      },
      flight(on) {
        refinedFlight = on === true;
        return refinedFlight;
      }
    };
    root.__factions = {
      list() {
        return factionLibrary.map(CustomFactions.clone);
      },
      get(key) {
        const f = factionLibrary.find((f2) => f2.id === key) || activeFactions.get(key);
        return f ? CustomFactions.clone(f) : null;
      },
      error() {
        return factionStorageError;
      },
      save(input) {
        if (factionStorageError) throw Error(factionStorageError + " Original data is preserved. Export the library before recovery.");
        const checked = factionDocuments([input])[0], next = factionLibrary.filter((f) => f.id !== checked.id).concat(checked);
        const written = CustomFactions.write(localStorage, next, Components);
        factionLibrary = written;
        if (!activeFactions.has(checked.id)) registerCustomPalette(checked);
        root.dispatchEvent(new CustomEvent("vf-factions-change"));
        return CustomFactions.clone(checked);
      },
      import(text) {
        return this.save(CustomFactions.decode(text, Components));
      },
      export(key) {
        const f = this.get(key);
        if (!f) throw Error("Choose a faction.");
        return JSON.stringify(f, null, 2);
      },
      backup() {
        return localStorage.getItem(CustomFactions.KEY) || "[]";
      },
      recover() {
        const raw = localStorage.getItem(CustomFactions.KEY);
        if (raw !== null) localStorage.setItem(CustomFactions.KEY + ".recovery." + Date.now(), raw);
        localStorage.setItem(CustomFactions.KEY, "[]");
        factionLibrary = [];
        factionStorageError = "";
        root.dispatchEvent(new CustomEvent("vf-factions-change"));
      }
    };
    root.__battleTime = { factor: battleTimeFactor, modelRate: (speed = options.speed) => speed / battleTimeFactor(), missionTime: (time = sim) => time * battleTimeFactor(), recommendedSpeed: () => fleetWarfareEnabled ? FleetBalance.clock.cinematicSpeed : 1, status() {
      const factor = battleTimeFactor();
      return { missionSecondsPerModelSecond: factor, modelSeconds: sim, missionSeconds: sim * factor, viewingSpeed: options.speed, modelRate: options.speed / factor, physicsStep: DT };
    } };
    root.__physics = { ready: () => !!rigidRuntime, enabled: () => rigidEnabled, status: () => rigidEnabled ? rigidWorld?.status() || { version: VFLivingPhysics.VERSION, ready: !!rigidRuntime, bodies: 0 } : { version: "legacy", ready: true }, capture: () => rigidEnabled ? ensureRigid().capture() : null };
    root.__shipSystems = {
      enabled: () => routedEnabled,
      inspect: (id2) => {
        const b = typeof id2 === "object" ? id2 : shipsById.get(id2);
        return b && routedEnabled ? routed.inspect(b) : null;
      },
      power: (s, i) => routed.powerFor(s, i),
      graph: (s) => routed.graph(s),
      status: () => routed.status(),
      selected: () => [...selected],
      target(targetId, options2 = {}) {
        const t = shipsById.get(targetId);
        if (!routedEnabled || !t?.alive) throw Error("Choose a live target in the new systems mode.");
        if (options2.partIndex !== void 0 && (!Number.isInteger(options2.partIndex) || options2.partIndex < 0 || options2.partIndex >= t.model.blueprint.parts.length)) throw Error("Invalid target component.");
        if (options2.priority !== void 0 && !["weapons", "propulsion", "power"].includes(options2.priority)) throw Error("Invalid system priority.");
        const ids = options2.attackers || [...selected];
        let count = 0;
        for (const id2 of ids) {
          const s = shipsById.get(id2);
          if (!s?.alive || s.team === t.team) continue;
          s.order = { kind: "attack", id: t.id, ...options2.partIndex !== void 0 ? { partIndex: options2.partIndex } : {}, ...options2.priority ? { systemPriority: options2.priority } : {} };
          s.target = t;
          s.retreating = false;
          s.aiVel = null;
          count++;
        }
        if (!count) throw Error("Select ships from the opposing fleet first.");
        notice(count + " ships targeting " + (options2.priority || "a selected component") + ". Shields and armor still intercept.");
        return { count, target: t.id };
      },
      topology: (model, volume = model) => VFShipSystems.topology(model, volume, Components)
    };
    root.__v3 = root.__v2;
    root.__shipyard = {
      version: Components.VERSION,
      catalog: Components.catalog,
      weaponInfo(type, part) {
        const base2 = Components.weapons[part];
        if (!base2) return null;
        const kit = fleetWarfareEnabled ? FleetBalance.weapon(type, base2) : base2, salvo = fleetWarfareEnabled ? FleetBalance.salvo(type, kit) : null;
        return { damage: kit.damage * (fleetWarfareEnabled ? FleetBalance.damageScale(kit.kind, type) : 1), energy: kit.energy, cycle: kit.cd * pacedCycle({ type }, kit.kind), pellets: kit.pellets || 1, ...fleetWarfareEnabled ? { timeFactor: battleTimeFactor(), viewingSpeed: options.speed } : {}, ...salvo ? { salvo: { ...salvo } } : {} };
      },
      rating(blueprint, team = 0) {
        const definition = componentDefinition(blueprint, team), out = Components.outputs(blueprint), profile = fleetWarfareEnabled ? FleetBalance.profiles[blueprint.shipClass] : null;
        return { hull: definition.hp, magazine: fleetWarfareEnabled ? FleetBalance.magazine(blueprint.shipClass) : WeaponFeel.magazine(blueprint.shipClass, enduranceEnabled), generation: out.generation * (profile?.energyGeneration || 1), capacity: (out.battery + 40) * (profile?.energyCapacity || 1) };
      },
      fighterBlasters() {
        return !fleetWarfareEnabled && fighterBlastersEnabled && gameEdition === "v3";
      },
      validate: validateComponentDesign,
      preset(faction2, type) {
        return Components.copy(componentPreset(faction2, type));
      },
      presetForRules(faction2, type, rules) {
        v2ValidateRules(rules);
        return Components.copy(componentPresetForRules(faction2, type, rules));
      },
      configuration() {
        return { componentFleet };
      },
      inspect(s) {
        return s?.model?.componentVersion ? { blueprint: Components.copy(s.model.blueprint), health: s.componentState.health.slice(), output: { ...s.componentState.output } } : null;
      },
      definition: componentDefinition,
      deploy(input, team = 0, count = 1) {
        const report = validateComponentDesign(input);
        if (!report.valid) throw new Error(report.errors.join(" "));
        if (![0, 1].includes(team) || !Number.isSafeInteger(count) || count < 1 || count > 100) throw new Error("Choose a side and between 1 and 100 ships per deployment.");
        return v2Committed(() => {
          if (arenaActive()) {
            if (!arenaManualReinforcements()) throw Error("Open space uses only the starting fleets. Add this design to a Fleet Studio scene before starting.");
            const bp2 = report.blueprint, result = deployArenaRows(team, Array.from({ length: count }, () => ({ type: bp2.shipClass, bp: bp2 })), camera.x, camera.y);
            if (!result.ids.length) throw Error("No clear deployment space inside the arena. Pan to clear space and try again.");
            enableDesignArsenal(bp2);
            for (const id2 of result.ids) selected.add(id2);
            updateHUD();
            root.dispatchEvent(new CustomEvent("vf-shipyard-deploy", { detail: result }));
            return result;
          }
          const bp = report.blueprint, placed = [], anchor = SYSTEMS[nearestSystem(camera.x, camera.y)], d = componentDefinition(bp, team);
          MAX_R = Math.max(MAX_R, d.r);
          for (let i = 0; i < count; i++) {
            const x = camera.x + (i % 10 - 4.5) * (d.r * 2 + 25), y = camera.y + Math.floor(i / 10) * (d.r * 2 + 25);
            const p = Math.hypot(x - anchor.x, y - anchor.y) < anchor.r ? { x, y } : { x: anchor.x + 3e3 + team * 800, y: anchor.y + 3e3 };
            const s = spawn(team, bp.shipClass, p.x, p.y, true, null, bp);
            if (s) {
              placed.push(s.id);
              selected.add(s.id);
            }
          }
          if (!placed.length) throw new Error("No clear deployment positions near this view. Pan to open space and try again.");
          enableDesignArsenal(bp);
          updateHUD();
          root.dispatchEvent(new CustomEvent("vf-shipyard-deploy", { detail: { ids: placed, requested: count } }));
          return { ids: placed, requested: count };
        });
      },
      startFleet(config) {
        return root.__v2.start({ ...config, edition: "v3", rules: { ...config.rules || root.__v2.rules(), components: true } });
      },
      refresh: refreshComponentShip
    };
    root.__frameSource = { read() {
      if (fleetWarfareEnabled) {
        const key = Math.floor(tick / 12) + ":" + ships.length + ":" + fleetStances.join(":");
        if (key !== fleetPlanPublicationKey) {
          fleetPlanPublication = fleetPlanner.capture();
          fleetPlanPublicationKey = key;
        }
      }
      const mounts = [], beams = [], damage = [], networks = [];
      for (const b of ships) {
        if (routedEnabled && b.componentState && (!fleetWarfareEnabled || b.alive)) {
          const power = routed.powerSnapshot(b);
          if (power) networks.push(power);
        }
        if (damageSamples.get(b)?.tick === tick) damage.push([b.id, damageSamples.get(b).at]);
        for (const m of [...b.componentState?.mounts || [], ...b.arsenal?.mounts || [], ...b.extraArsenal?.mounts || [], ...b.ancient?.mounts || []]) if (m) {
          const row = mountSamples.get(m);
          if (row?.time === sim) mounts.push([m, row]);
          const beam = beamSamples.get(m);
          if (beam && (beam.released === void 0 || beam.released >= sim - 0.25)) beams.push([m, beam]);
        }
      }
      return { networks, drives: Visual.exportDrives(ships), fleetWarfare: fleetWarfareEnabled ? { planner: fleetPlanPublication, stats: fleetStats } : null, rng: seed, idNext: id, committed: committedFleetEvents.filter((e) => e.at >= sim - 4), studio: { status: trialStatus(), paused, last: studioLastTrial, hasReturn: !!studioReturn }, runtime: { worldRevision: simulation.epoch, battleScene, customFactions: activeFactionPublication, experience, battleView: { camera, mode, selected: [...selected], followId }, rules: v2RuleSettings(), fleetWarfareEnabled, fleetStances, arenaState, gameEdition, battleSeed, hasComponentShips, zone, warpCount, nextWave, focusSite, brainTimer, campaignClock, serialGroup, fractureSerial, ledger, battleChronicle }, events: Visual.exportEvents(sim), projectiles: combatSamples.exportFrame(rounds), mounts, beams, damage, exotic: exoticsEnabled ? exotic.snapshot() : null, sciFi: sciFiEnabled ? sciFi.capture() : null };
    } };
    root.__frameSource.stamp = (publish) => {
      if (fleetPlanPublication) publish(fleetPlanPublication, 0);
      if (battleScene) publish(battleScene, 0);
      if (activeFactionPublication) publish(activeFactionPublication, 0);
      for (const list of [ships, wrecks]) for (const b of list) if (b.catastrophe) publish(b.catastrophe, catastrophe.publicationRevision(b) + ":" + b.catastrophe.safety);
    };
    root.__fleetWarfare = { version: FleetBalance.VERSION, fresh: () => fleetDefault, enabled: () => fleetWarfareEnabled, stances: () => fleetStances.slice(), setStance: setFleetStance, planner: () => publishedFleet ? structuredClone(publishedFleet.planner) : fleetPlanner.capture(), inspect: (id2) => publishedFleet ? publishedFleet.planner.states.find((row) => row[0] === id2)?.[1] || null : fleetPlanner.inspect(id2), condition: LayeredDamage.condition, profile: (type) => FleetBalance.profiles[type], stats: () => ({ ...publishedFleet?.stats || fleetStats }) };
    installStockCatalog();
    for (const [key, profile] of Object.entries(FACTION_LIBRARY[0])) Components.setPalette(key, profile.palette, SciFi.moduleForFaction(key) ? { ...ART_PALETTES[key], ...SciFi.factions[key].art } : Expansion.factions[key] ? { ...ART_PALETTES[key], ...Expansion.factions[key].art } : ART_PALETTES[key], profile.names);
    for (const f of factionLibrary) registerCustomPalette(f);
    resize();
    reset();
    const actions = { setFaction, setBattleOption, setSimulationSpeed, setDebrisLifetime, clearBattleDebris, setSpentHulks, explodeWreck, repairHull, cutAt, fractureLab, spawn, deployAt, destroy, orderAt, issueHold, issueAuto, setFactionTactics, setPilotMode, reset, restoreShield, damageHull, setFleetStance, loadCombatRange, selectSimulation, loadHumanTrial, loadArsenalTrial, godCast, loadInterceptorTrial, dispatchSelectedSystem, setupTriadUI, launchRamDrone, dispatchSelectedDrones, applyWingOption, placeRamDrones, spawnBiterBroodship, loadBiterTrial, spawnDroneTender, loadDroneTrial, loadAncientEncounter, setSandboxOption, setupSandboxUI, v2Committed };
    function resolveArgument(v) {
      if (v && typeof v === "object") {
        if (v.$actor !== void 0) return (v.wreck ? wrecks : ships).find((b) => b.id === v.$actor);
        if (Array.isArray(v)) return v.map(resolveArgument);
        if (v instanceof Set || v instanceof Map || ArrayBuffer.isView(v)) return v;
        return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolveArgument(x)]));
      }
      return v;
    }
    return { invoke(name, args, selection) {
      if (!Object.hasOwn(actions, name)) throw Error("Unknown battle action: " + name);
      if (selection) selected = new Set(selection);
      const result = actions[name](...args.map(resolveArgument));
      return result?.model && Number.isSafeInteger(result.id) ? { id: result.id } : result;
    }, resolve: resolveArgument, api: root, ready: rigidReady, state: () => root.__test.state(), step(n) {
      if (!Number.isSafeInteger(n) || n < 0 || n > 1e5) throw Error("Invalid tick count.");
      for (let i = 0; i < n; i++) step();
    }, rng: () => seed, viewport(v) {
      host.viewport = v;
      resize();
    }, dispose() {
      rigidWorld?.dispose();
      rigidWorld = null;
      disposed = true;
    } };
  }

  // engine/simulation/facade.ts
  var record = (value) => !!value && typeof value === "object";
  function restoreHostApi(api, before) {
    for (const key of Reflect.ownKeys(api)) if (!Object.hasOwn(before, key)) Reflect.deleteProperty(api, key);
    Object.defineProperties(api, before);
  }
  function kernelFacade(kernel, host, before, onDispose) {
    let implementation = kernel, currentHost = host;
    let releaseOwner = onDispose;
    const ready = kernel.ready;
    const owned = () => {
      if (!implementation) throw Error("Simulation core is disposed.");
      return implementation;
    };
    function invoke(owner, name, args = []) {
      const api = owned().api, group = api[owner];
      if (!record(group) || typeof group[name] !== "function") throw Error("Missing simulation interface: " + owner + "." + name);
      return Reflect.apply(group[name], group, args);
    }
    return {
      ready,
      get api() {
        return owned().api;
      },
      state: () => owned().state(),
      step: (ticks) => owned().step(ticks),
      rng: () => owned().rng(),
      viewport: (size) => owned().viewport(size),
      invoke: (name, args, selection) => owned().invoke(name, args, selection),
      resolve: (value) => owned().resolve(value),
      isPaused: () => invoke("__studio", "paused"),
      pause: (value) => {
        invoke("__studio", "pause", [value]);
      },
      modelRate: () => invoke("__battleTime", "modelRate"),
      missionFactor: () => invoke("__battleTime", "factor"),
      missionTime: () => invoke("__battleTime", "missionTime"),
      frameSource: () => invoke("__frameSource", "read"),
      stamp: (publish) => {
        const source = owned().api.__frameSource;
        if (record(source) && typeof source.stamp === "function") Reflect.apply(source.stamp, source, [publish]);
      },
      physicsStatus: () => invoke("__physics", "status"),
      inspect: (id) => invoke("__shipSystems", "inspect", [id]),
      input(context) {
        owned();
        if (!record(context)) return;
        if (context.controls) {
          if (!record(context.controls)) throw Error("Invalid command input context.");
          for (const [id, value] of Object.entries(context.controls)) {
            if (!record(value)) throw Error("Invalid command control value.");
            const row = currentHost?.control(id);
            if (!record(row)) throw Error("Missing command input.");
            if (typeof value.value === "string") row.value = value.value;
            if (typeof value.checked === "boolean") row.checked = value.checked;
          }
        }
        if (context.view) invoke("__studio", "view", [context.view]);
      },
      async call(method, args) {
        const [owner, name, ...rest] = method.split(".");
        if (!owner || !name || rest.length || !["__v3", "__studio", "__shipyard", "__shipSystems", "__catastrophe", "__living", "__debris"].includes(owner)) throw Error("Unknown simulation command: " + method);
        return invoke(owner, name, args.map((value) => owned().resolve(value)));
      },
      dispose() {
        if (!implementation) return;
        try {
          implementation.dispose();
        } finally {
          const api = currentHost?.api;
          if (api) restoreHostApi(api, before);
          implementation = null;
          currentHost = null;
          releaseOwner?.();
          releaseOwner = void 0;
        }
      }
    };
  }

  // engine/simulation/core.ts
  var owners = /* @__PURE__ */ new WeakSet();
  function createSimulation(host) {
    if (!host.api || typeof host.control !== "function" || typeof host.surface !== "function" || !host.storage) throw Error("Incomplete simulation host.");
    if (owners.has(host)) throw Error("A simulation host already owns a live core.");
    const before = Object.getOwnPropertyDescriptors(host.api);
    owners.add(host);
    try {
      return kernelFacade(createKernel(host), host, before, () => owners.delete(host));
    } catch (error) {
      owners.delete(host);
      restoreHostApi(host.api, before);
      throw error;
    }
  }

  // engine/view-store.ts
  var ViewStore = class {
    wire = decoder();
    state;
    apply(packet) {
      this.state = this.wire.apply(packet);
      return this.state;
    }
    read() {
      return this.state;
    }
    reset() {
      this.wire.reset();
      this.state = void 0;
    }
    status() {
      return this.wire.status();
    }
  };

  // engine/worker/diagnostics.js
  async function runDiagnostic(core, method, args) {
    if (method === "combatTrial") {
      const config = args[0], options = args[1] || {};
      await core.api.__v3.start(config);
      core.api.__studio.pause(true);
      const primary = core.state().ships.filter((s) => s.alive), limit = Math.min(300, Math.max(1, options.limit || 210));
      if (options.mirror) for (const s of primary) {
        const other = primary.find((b) => b.team !== s.team);
        if (other) {
          const x = s.x, y = s.y;
          s.x = s.px = other.x;
          s.y = s.py = other.y;
          other.x = other.px = x;
          other.y = other.py = y;
          s.angle += Math.PI;
          other.angle += Math.PI;
          for (const b of [s, other]) {
            b.turret += Math.PI;
            for (const m of [...b.componentState?.mounts || [], ...b.arsenal?.mounts || []]) if (m) m.angle += Math.PI;
          }
          break;
        }
      }
      core.api.__test.refreshSpatialIndex();
      let first = null, loss = null, resultKind = null;
      const started = performance.now();
      for (let n = 0; n < limit * 60; n++) {
        core.step(1);
        const state2 = core.state();
        if (first === null && primary.some((s) => s.lastShot >= 0)) first = state2.sim;
        if (primary.some((s) => !s.alive)) {
          loss = state2.sim;
          resultKind = "hull lost";
          break;
        }
        if (primary.some((s) => s.fleetCondition?.condition === "disabled" && state2.sim - s.fleetCondition.since >= 3)) {
          loss = state2.sim;
          resultKind = "disabled";
          break;
        }
      }
      const state = core.state();
      return { firstDischarge: first, loss, elapsed: first === null ? null : (loss ?? state.sim) - first, result: resultKind || "timeout", sim: state.sim, tick: state.tick, wallMs: performance.now() - started, ships: primary.map((s) => ({ id: s.id, team: s.team, alive: s.alive, position: { x: s.x, y: s.y, angle: s.angle, vx: s.vx, vy: s.vy }, fleetPlan: core.api.__fleetWarfare.planner().states.find(([id]) => id === s.id)?.[1], hull: s.hp / s.d.hp, shots: s.componentState?.shots || 0, energy: s.componentState?.energy, ammo: s.catastrophe?.magazines.reduce((n, m) => n + m.reserve, 0), role: s.pilot?.fleetRole, condition: s.fleetCondition, decision: s.pilot?.fleetReason, systems: s.systems, output: { ...s.componentState?.output }, reactors: s.catastrophe?.reactors.map((r) => ({ status: r.status, health: r.health, charge: r.charge })), equipment: s.model.blueprint.parts.flatMap((p, i) => VFComponents.weapons[p.kind] || ["bridge", "ammo", "reactor"].includes(p.kind) ? [{ kind: p.kind, health: s.componentState.health[i], power: core.api.__shipSystems.power(s, i) }] : []) })), stats: core.api.__fleetWarfare.stats(), invariants: core.api.__test.invariants() };
    }
    if (method === "profile") {
      const ticks = args[0];
      if (!Number.isInteger(ticks) || ticks < 1 || ticks > 1e4) throw Error("Invalid profile length.");
      core.api.__test.perf(true);
      const values = [], physicsPhases = { solverMs: [], publishMs: [], contactMs: [] }, fired = /* @__PURE__ */ new Set(), start = core.state().sim;
      let peakRounds = 0;
      for (let i = 0; i < ticks; i++) {
        const at = performance.now();
        core.step(1);
        values.push(performance.now() - at);
        const physics = core.api.__physics.status();
        for (const key of Object.keys(physicsPhases)) if (Number.isFinite(physics[key])) physicsPhases[key].push(physics[key]);
        const s = core.state();
        peakRounds = Math.max(peakRounds, s.rounds.length);
        for (const b of s.ships) if (b.lastShot >= start) fired.add(b.id);
      }
      const state = core.state();
      return { ticks, simulatedSeconds: state.sim - start, values, physicsPhases, shipsThatFired: fired.size, peakRounds, invariants: core.api.__test.invariants(), rosterMismatches: core.api.__test.rosterAudit().mismatches.length, physics: core.api.__physics.status(), timings: core.api.__test.perf(), exotic: core.api.__exotic?.controller()?.diagnostic(), fleet: core.api.__fleetWarfare?.stats(), roles: core.api.__fleetWarfare?.planner().states.map(([id, s]) => ({ id, role: s.role, phase: s.phase })) };
    }
    throw Error("Unknown diagnostic command.");
  }

  // engine/worker/runtime-types.ts
  function runtimeLibraries() {
    const libraries = globalThis;
    if (!libraries.VFSimulationHost || !libraries.VFSimulationCore || !libraries.VFFrameWire || !libraries.VFEngine?.FramePacket) throw Error("Missing simulation runtime dependencies.");
    return libraries;
  }

  // engine/worker/runtime.ts
  var record2 = (value) => !!value && typeof value === "object";
  var fault = (reason) => reason instanceof Error ? { message: reason.message, stack: reason.stack } : { message: String(reason) };
  function command(value) {
    if (!record2(value) || !Number.isSafeInteger(value.id) || typeof value.method !== "string" || value.args !== void 0 && !Array.isArray(value.args)) throw Error("Invalid simulation command.");
    return { id: value.id, method: value.method, args: value.args || [] };
  }
  function encoded(value) {
    return record2(value) && record2(value.packet) && Array.isArray(value.transfer);
  }
  function workerMain(port = globalThis, libraries = runtimeLibraries()) {
    let core = null, queue = Promise.resolve(), sequence = 0, wire = null, running = false, initialized = false;
    let timer, lastWall = 0, debt = 0, inFlight = 0, transport = "legacy";
    const view = {}, DT = 1 / 60, sounds = [], critical = /* @__PURE__ */ new Map(), eventSeen = /* @__PURE__ */ new Set();
    let soundSerial = 0, eventSerial = 0, worldRevision = null;
    const world = () => {
      if (!core) throw Error("Simulation has not initialized.");
      return core;
    };
    function rememberEvent(event) {
      if (record2(event) && event.id && !eventSeen.has(event.id)) {
        eventSeen.add(event.id);
        critical.set(event.id, { serial: ++eventSerial, event });
      }
    }
    function snapshot() {
      const engine = world();
      wire ??= (transport === "legacy" ? libraries.VFFrameWire : libraries.VFEngine.FramePacket).encoder({ omitUndefined: true, presentationOnly: transport === "projection-v1" || transport === "numeric-v1", numericCache: transport === "numeric-v1" });
      const state = engine.state();
      for (const [key, value] of Object.entries(state)) if (!["camera", "selected", "mode", "paused"].includes(key)) view[key] = value;
      view.physics = engine.physicsStatus();
      view.execution = { debtSeconds: debt, requestedSpeed: state.options.speed, modelRate: engine.modelRate(), missionSecondsPerModelSecond: engine.missionFactor(), missionTime: engine.missionTime(), running, tickSeconds: DT };
      const readAt = performance.now(), presentation = engine.frameSource();
      view.presentation = presentation;
      const revision = presentation.runtime.worldRevision;
      let reset = false;
      if (worldRevision !== null && worldRevision !== revision) {
        wire.reset();
        critical.clear();
        eventSeen.clear();
        reset = true;
      }
      worldRevision = revision;
      if (wire.stamp) engine.stamp(wire.stamp);
      for (const event of presentation.committed) rememberEvent(event);
      const recent = new Set(presentation.committed.map((event) => event.id));
      for (const id of eventSeen) if (!recent.has(id) && !critical.has(id)) eventSeen.delete(id);
      presentation.committed = Array.from(critical.values(), (row) => row.event);
      const encodeAt = performance.now(), frame = wire.encode(view), encodedAt = performance.now();
      frame.metadata = { reset, eventSerial, damage: presentation.damage, publication: { readMs: encodeAt - readAt, encodeMs: encodedAt - encodeAt }, transport: { ...wire.status(), numericBytes: frame.packet.count * 8, transferredBytes: frame.transfer.reduce((n, b) => n + b.byteLength, 0) }, sounds: sounds.splice(0) };
      return frame;
    }
    function publish() {
      if (inFlight >= 3) return;
      const frame = snapshot();
      inFlight++;
      port.postMessage({ type: "frame", packet: frame.packet, metadata: frame.metadata, sent: performance.timeOrigin + performance.now() }, frame.transfer);
    }
    function pump() {
      if (!running || !core || core.isPaused()) return;
      try {
        const now = performance.now();
        debt += (now - lastWall) / 1e3 * core.modelRate();
        lastWall = now;
        const started = now;
        let steps = 0;
        while (debt >= DT && steps < 8 && !core.isPaused() && performance.now() - started < 12) {
          core.step(1);
          debt -= DT;
          steps++;
        }
        if (steps) publish();
        timer = setTimeout(pump, Math.max(0, (DT - debt) * 1e3 / (core.missionFactor() > 1 ? Math.max(1e-4, core.modelRate()) : 1)));
      } catch (error) {
        running = false;
        port.postMessage({ type: "fatal", error: fault(error) });
      }
    }
    function dispose() {
      running = false;
      clearTimeout(timer);
      try {
        core?.dispose();
      } finally {
        core = null;
        wire?.reset();
        wire = null;
        critical.clear();
        eventSeen.clear();
        sounds.length = 0;
        for (const key of Object.keys(view)) delete view[key];
      }
    }
    async function execute(message) {
      const { id, method, args } = message;
      if (id <= sequence) throw Error("Simulation commands must be ordered.");
      sequence = id;
      if (method === "initialize") {
        if (initialized) throw Error("Simulation is already initialized.");
        initialized = true;
        const host = libraries.VFSimulationHost.create(args[0]), requested = new URLSearchParams(host.search).get("transport");
        transport = requested === "projection-v1" || requested === "numeric-v1" ? requested : ["packet", "packet-v2", "packet-v3"].includes(requested || "") ? "packet-v3" : "legacy";
        host.view = (name, args2) => {
          if (name === "queueFleetFailure") rememberEvent(args2[0]);
        };
        host.sound = (event) => {
          if (!record2(event)) throw Error("Invalid presentation sound.");
          if (sounds.length === 512) sounds.shift();
          sounds.push({ ...event, serial: ++soundSerial });
        };
        core = libraries.VFSimulationCore.create(host);
        await core.ready;
        return { sourceHash: libraries.VFSimulationCore.sourceHash, kernelHash: libraries.VFSimulationCore.kernelHash, transport, documentAvailable: typeof globalThis.document !== "undefined" };
      }
      const engine = world();
      if (method === "barrier" || method === "committed") {
        const state = engine.state();
        return { tick: state.tick, sim: state.sim, rng: engine.rng(), paused: engine.isPaused(), running, inFlight, debtSeconds: debt, sequence };
      }
      if (method === "play") {
        running = args[0] === true;
        clearTimeout(timer);
        engine.pause(!running);
        lastWall = performance.now();
        debt = 0;
        if (running) timer = setTimeout(pump, 0);
        return running;
      }
      if (method === "snapshot") return snapshot();
      if (method === "transportDiagnostic") return wire?.diagnostic?.() || null;
      if (method === "inspect") {
        const id2 = args[0];
        if (!Number.isSafeInteger(id2)) throw Error("Invalid inspection actor.");
        return { tick: engine.state().tick, id: id2, systems: engine.inspect(id2) };
      }
      if (method === "command") {
        engine.input(args[3]);
        const result = engine.invoke(args[0], args[1], args[2]);
        if (args[0] === "setSimulationSpeed") {
          debt = 0;
          lastWall = performance.now();
          clearTimeout(timer);
          if (running) timer = setTimeout(pump, 0);
        }
        return result;
      }
      if (method === "advance") {
        if (running) throw Error("Pause before manual stepping.");
        engine.step(args[0]);
        const state = engine.state();
        return { tick: state.tick, sim: state.sim, rng: engine.rng() };
      }
      if (method === "combatTrial" || method === "profile") return runDiagnostic(engine, method, args);
      if (method === "viewport") {
        engine.viewport(args[0]);
        return true;
      }
      if (method === "dispose") {
        dispose();
        return true;
      }
      return engine.call(method, args);
    }
    port.onmessage = ({ data }) => {
      if (record2(data) && data.release instanceof ArrayBuffer) {
        wire?.recycle(data.release);
        if (data.frameCredit) inFlight = Math.max(0, inFlight - 1);
        if (Number.isSafeInteger(data.eventsAck)) {
          for (const [id, row] of critical) if (row.serial <= data.eventsAck) critical.delete(id);
        }
        return;
      }
      queue = queue.then(async () => {
        try {
          const message = command(data), value = await execute(message);
          if (encoded(value)) port.postMessage({ id: message.id, value: { packet: value.packet, metadata: value.metadata } }, value.transfer);
          else port.postMessage({ id: message.id, value });
        } catch (error) {
          port.postMessage({ id: record2(data) ? data.id : void 0, error: fault(error) });
        }
      });
    };
    port.start?.();
    return () => {
      try {
        dispose();
      } finally {
        port.onmessage = null;
        port.close?.();
      }
    };
  }

  // engine/worker/dependencies.json
  var dependencies_default = [
    "js/04-engine-core.js",
    "js/06-v2-core.js",
    "js/24-faction-expansion.js",
    "js/27-frontier-fleet.js",
    "js/28-prismatic-synod.js",
    "js/29-obsidian-dominion.js",
    "js/30-free-worlds.js",
    "js/31-sporehost-communion.js",
    "js/32-assimilation-conclave.js",
    "js/41-grave-tide.js",
    "js/33-sci-fi-fleets.js",
    "js/05-save-codec.js",
    "js/07-v2-assets.js",
    "js/09-performance-core.js",
    "js/38-fleet-hulls.js",
    "js/10-component-core.js",
    "js/12-battle-pacing.js",
    "js/13-combat-refinement.js",
    "js/14-veyra.js",
    "js/15-frontline.js",
    "js/16-damage-presentation.js",
    "js/17-fleet-teamwork.js",
    "js/19-hud-metrics.js",
    "js/20-custom-factions.js",
    "js/21-combat-presentation.js",
    "js/22-asset-recipes.js",
    "js/23-art-pipeline.js",
    "js/24-recipe-loader.js",
    "js/22d-militia-fighters.js",
    "js/23-destruction-core.js",
    "js/25-exotic-arsenal.js",
    "js/26-catastrophe-presentation.js",
    "js/34-sci-fi-arsenal.js",
    "js/35-sci-fi-presentation.js",
    "js/36-sci-fi-resource-host.js",
    "js/39-capital-tactics.js",
    "js/40-arena-armadas.js",
    "js/43-cinematic-art.js",
    "js/44-battle-audio.js",
    "js/45-cinematic-engine.js",
    "js/vendor/rapier2d-0.21.0.js",
    "js/46-living-physics.js",
    "js/47-routed-systems.js",
    "js/48-room-art.js",
    "js/50-weapon-feel.js",
    "js/55-layered-damage.js",
    "js/56-fleet-tactics.js",
    "js/57-fleet-balance.js",
    "js/60-engine.js",
    "js/51-simulation-core.js",
    "js/52-simulation-host.js",
    "js/54-frame-wire.js"
  ];

  // engine/host.ts
  function engineHost(rpc) {
    return {
      start: (configuration) => rpc.call("__v3.start", configuration),
      load: (save) => rpc.call("__v3.load", save),
      capture: () => rpc.call("__v3.capture"),
      advance: (ticks) => rpc.call("advance", ticks),
      barrier: () => rpc.call("barrier"),
      committed: () => rpc.call("committed"),
      inspect: (id) => rpc.call("inspect", id),
      snapshot: () => rpc.call("snapshot"),
      close: () => rpc.close()
    };
  }

  // engine/rpc-client.ts
  var record3 = (value) => !!value && typeof value === "object";
  function remoteError(value) {
    if (!record3(value) || typeof value.message !== "string") return Error("Invalid simulation error response.");
    const error = Error(value.message);
    if (typeof value.stack === "string") error.stack = value.stack;
    return error;
  }
  var RpcClient = class {
    constructor(port, callbacks) {
      this.port = port;
      this.callbacks = callbacks;
      port.onmessage = (event) => this.receive(event.data);
      port.onmessageerror = () => this.fail(Error("Simulation message could not be decoded."));
      port.onerror = (event) => this.fail(Error("Simulation worker: " + event.message));
      port.start?.();
    }
    port;
    callbacks;
    pending = /* @__PURE__ */ new Map();
    serial = 0;
    closed = false;
    failure = null;
    rejectAll(error) {
      for (const p of this.pending.values()) {
        clearTimeout(p.timer);
        p.reject(error);
      }
      this.pending.clear();
    }
    fail(reason) {
      if (this.failure || this.closed) return;
      const error = reason instanceof Error ? reason : Error(String(reason));
      this.failure = error;
      this.rejectAll(error);
      this.callbacks.error(error);
    }
    receive(value) {
      if (this.closed || this.failure) return;
      try {
        if (!record3(value)) throw Error("Invalid simulation response.");
        if (value.type === "frame") {
          this.callbacks.frame(value);
          return;
        }
        if (value.type === "fatal") {
          this.fail(remoteError(value.error));
          return;
        }
        if (!Number.isSafeInteger(value.id)) throw Error("Invalid simulation response identity.");
        const id = value.id, p = this.pending.get(id);
        if (!p) return;
        if (value.error) {
          this.pending.delete(id);
          clearTimeout(p.timer);
          p.reject(remoteError(value.error));
          return;
        }
        const decoded = this.callbacks.decode(value.value);
        this.pending.delete(id);
        clearTimeout(p.timer);
        p.resolve(decoded);
      } catch (error) {
        this.fail(error);
      }
    }
    call(method, ...args) {
      if (this.closed || this.failure) return Promise.reject(this.failure || Error("Simulation worker is closed."));
      const id = ++this.serial;
      return new Promise((resolve, reject) => {
        const timeout = ["advance", "profile", "combatTrial"].includes(method) ? 36e5 : 12e4;
        const timer = setTimeout(() => this.fail(Error("Simulation command timed out: " + method)), timeout);
        this.pending.set(id, { resolve, reject, timer });
        try {
          this.port.postMessage({ id, method, args });
        } catch (error) {
          this.fail(error);
        }
      });
    }
    close() {
      if (this.closed) return;
      this.closed = true;
      this.port.onmessage = null;
      this.port.onmessageerror = null;
      this.port.onerror = null;
      this.rejectAll(Error("Simulation worker closed."));
    }
    status() {
      return { sequence: this.serial, pending: this.pending.size, closed: this.closed, failed: this.failure?.message ?? null };
    }
  };
  return __toCommonJS(index_exports);
})();
