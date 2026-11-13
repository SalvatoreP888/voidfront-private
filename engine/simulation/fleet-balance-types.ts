/** The existing expansion tuning and immutable design/refit contracts. */
export interface HullProfile {
    hull: number;
    speed: number;
    acceleration: number;
    turn: number;
    damage: number;
    cycle: number;
    magazine: number;
    energyGeneration: number;
    energyCapacity: number;
    shieldCapacity: number;
    shieldRecovery: number;
}
export interface MotionProfile {
    response: number;
    angularAcceleration: number;
    angularResponse: number;
    tracking: number;
}
export interface SalvoProfile {
    period: number;
    window: number;
    concentrationLimit: number;
}
export interface WeaponKit {
    kind: string;
    cd: number;
    damage: number;
    energy: number;
    penetration?: number;
    charge?: number;
    exotic?: boolean;
    noRound?: boolean;
    beam?: boolean;
    pd?: boolean;
    saucer?: boolean;
    frontier?: boolean;
    expansion?: boolean;
    arc?: number;
    batteryPeriod?: number;
    [key: string]: unknown;
}
export interface Definition {
    hp: number;
    v: number;
    a: number;
    turn: number;
    damage: number;
    cd: number;
    shield?: number;
    shieldRegen?: number;
    combatHP?: number;
    [key: string]: unknown;
}
export interface Part {
    kind: string;
    x: number;
    y: number;
    rotation: number;
    [key: string]: unknown;
}
export interface Blueprint {
    width: number;
    height: number;
    shipClass: string;
    parts: Part[];
    [key: string]: unknown;
}
export interface ComponentApi {
    copy(blueprint: Blueprint): Blueprint;
    analyze(blueprint: Blueprint): {
        cells: Int32Array;
    };
    size(part: Part): {
        w: number;
        h: number;
    };
    normalize(blueprint: Blueprint): Blueprint;
    weapons: Record<string, WeaponKit>;
}
