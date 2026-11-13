/** Explicit DOM-free ports for the historical connected-room systems. */
export interface Part {
    kind: string;
    x: number;
    y: number;
    rotation: number;
}
export interface Blueprint {
    id: string;
    width: number;
    height: number;
    parts: Part[];
    [key: string]: unknown;
}
export interface HullGrid {
    plane: number;
    nx: number;
    ny: number;
    top: ArrayLike<number>;
    version?: number;
}
export interface HullModel extends HullGrid {
    blueprint: Blueprint;
    partAt: ArrayLike<number>;
}
export interface ComponentCatalogEntry {
    power?: number;
    generation?: number;
}
export interface ComponentApi {
    readonly catalog: Record<string, ComponentCatalogEntry>;
    size(part: Part): {
        w: number;
        h: number;
    };
    copy(blueprint: Blueprint): Blueprint;
    analyze(blueprint: Blueprint): {
        cells: Int32Array;
    };
    normalize(blueprint: Blueprint): Blueprint;
}
export interface PlannedPart {
    kind: string;
    x: number;
    y: number;
    demand: number;
    generation: number;
    capacity: number;
    storage: boolean;
}
export interface BlueprintPlan {
    parts: PlannedPart[];
    reactors: number;
    storage: number[];
    equipment: number[];
    byKind: Record<string, number[]>;
}
export interface Network {
    id: number;
    cells: number;
}
export interface NetworkOutput extends Network {
    generation: number;
    demand: number;
    energy: number;
    power: number;
    stores: number;
}
export interface Topology {
    model: HullModel;
    revision: number;
    walk: Uint8Array;
    labels: Int32Array;
    partNet: Int32Array;
    networks: Network[];
    plan: BlueprintPlan;
    firstPart: Int32Array;
    storageByNet: number[][];
}
export interface Routes {
    version: string;
    energy: number[];
    lastTick: number;
}
export interface EquipmentOutput extends Record<string, number> {
    power: number;
    core: number;
    ammo: number;
    bridge: number;
}
export interface ComponentState {
    energy: number;
    routes?: Routes;
    health: number[];
    output: EquipmentOutput;
}
export interface Magazine {
    status: string;
    part: number;
    reserve?: number;
}
export interface Ship {
    model?: HullModel;
    vox?: HullGrid;
    componentState?: ComponentState;
    catastrophe?: {
        magazines?: Magazine[];
    };
}
export interface Host {
    hull?(ship: Ship): HullGrid;
    published?(ship: Ship): Float64Array | undefined;
    ammoStores?(ship: Ship): Magazine[];
    reactorScale?(ship: Ship, index: number): number;
    capacityScale?(ship: Ship): number;
    livePower?(ship: Ship): boolean;
    refreshPowerOnDamage?(ship: Ship): boolean;
}
export interface StateRow {
    component: ComponentState;
    graph: Topology;
    networks: NetworkOutput[];
    out: EquipmentOutput | null;
    base?: EquipmentOutput;
    energyDirty: boolean;
    scales: number[];
    checking: boolean;
    overall?: number;
    scratchNetworks?: NetworkOutput[];
    axisPower?: Float64Array;
}
export interface DriveAxis {
    part: number;
    a: number;
    b: number;
    c: number;
    positive: boolean;
}
export interface DriveResult {
    x: number;
    y: number;
    torque: number;
    effort: number;
}
export interface Drive {
    axes: DriveAxis[];
    inverse: number[];
    throttles: Float64Array;
    forceScale: number;
    torqueScale: number;
    result: DriveResult;
}

