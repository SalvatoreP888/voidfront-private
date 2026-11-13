/** Planner inputs are observed ships, not physics ownership or UI objects. */
export type FleetStance = 'balanced' | 'aggressive' | 'defensive';
export type FleetRole = 'line' | 'screen' | 'flank' | 'artillery' | 'carrier' | 'interceptor' | 'strike';
export type FleetPhase = 'formation' | 'withdraw' | 'rear guard';
export interface Weapon {
    kind?: string;
    range: number;
    damage?: number;
    batteryPeriod?: number;
    cd?: number;
    arc?: number;
    pd?: boolean;
}
export interface Ship {
    id: number;
    team: 0 | 1;
    systemId?: number;
    type: string;
    factionKey: string;
    alive: boolean;
    transit?: unknown;
    warp: number;
    x: number;
    y: number;
    r: number;
    angle: number;
    structure?: number;
    hp: number;
    d: {
        range?: number;
        hp: number;
    };
    model?: {
        blueprint?: {
            parts?: {
                kind: string;
            }[];
        };
    };
    componentState?: {
        health: ArrayLike<number>;
        output: {
            hangar?: number;
        };
    };
    target?: Ship | null;
    order?: unknown;
    systems?: {
        weapons?: number;
        core?: number;
    };
    fleetCondition?: {
        condition: string;
    };
    droneTender?: boolean;
    biterBroodship?: boolean;
    pilot?: {
        phase?: string;
        fleetRole?: FleetRole;
        fleetPhase?: FleetPhase;
        fleetReason?: string;
        reason?: string;
    };
}
export type Available = (ship: Ship, index: number) => boolean;
export type SensorRange = (ship: Ship) => number;
export interface PlannerOptions {
    weapon?(ship: Ship, weapon: Weapon): Weapon;
}
export interface PlanState {
    role: FleetRole;
    cohort: string;
    slot: number;
    anchor: number;
    focus: number;
    commitUntil: number;
    withdrawUntil: number;
    nextWithdraw: number;
    phase: FleetPhase;
    approachBearing?: number;
    range?: number;
    withdrawX?: number;
    withdrawY?: number;
}
export interface Cohort {
    leader: number;
    nextSlot: number;
}
export interface Goal {
    x: number;
    y: number;
    stop?: boolean;
    [key: string]: unknown;
}
export interface PlannerSnapshot {
    version: string;
    stances: FleetStance[];
    frame: number;
    clock: number;
    contacts: number[][];
    states: [
        number,
        PlanState
    ][];
    cohorts: [
        string,
        Cohort
    ][];
}
