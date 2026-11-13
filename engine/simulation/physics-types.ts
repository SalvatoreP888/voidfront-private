/** Numeric body/solver ports. No document, renderer or UI state. */
export type Runtime = typeof import('../../tools/node_modules/@dimforge/rapier2d-compat');
export type World = import('../../tools/node_modules/@dimforge/rapier2d-compat').World;
export type EventQueue = import('../../tools/node_modules/@dimforge/rapier2d-compat').EventQueue;
type RigidBody = import('../../tools/node_modules/@dimforge/rapier2d-compat').RigidBody;
export interface HullGrid {
    nx: number;
    ny: number;
    cs: number;
    top: ArrayLike<number>;
    version?: number;
}
export interface Owner {
    id?: number;
    x: number;
    y: number;
    r?: number;
    isWreck?: boolean;
    alive?: boolean;
    angle?: number;
    vx?: number;
    vy?: number;
    bodyMass?: number;
    d?: {
        mass?: number;
    };
}
export interface Body extends Owner {
    id: number;
    r: number;
    angle: number;
    vx: number;
    vy: number;
    alive: boolean;
    transit?: unknown;
    warp?: number;
    model: HullGrid;
    vox?: HullGrid;
    bodyInertia?: number;
    comX?: number;
    comY?: number;
    w?: number;
    driveOmega?: number;
    impactSpin?: number;
    omega?: number;
    omegaImpactSpin?: number;
    px?: number;
    py?: number;
}
export interface Geometry {
    revision: number;
    hash: number;
    mask: Uint8Array;
    rects: {
        x: number;
        y: number;
        w: number;
        h: number;
    }[];
}
export interface BodyRow {
    owner: Body;
    body: RigidBody;
    handles: number[];
    hash: number;
    static?: false;
    x?: number;
    y?: number;
    angle?: number;
    vx?: number;
    vy?: number;
    w?: number;
    mass?: number;
    inertia?: number;
    cx?: number;
    cy?: number;
    cs?: number;
    volume?: HullGrid;
    revision?: number;
}
interface StaticRow {
    owner: Owner;
    body?: null;
    handles: number[];
    static: true;
}
export type WorldRow = BodyRow | StaticRow;
export interface CollisionHit {
    h1: number;
    h2: number;
    a: WorldRow;
    b: WorldRow;
}
export interface PreStep {
    x: number;
    y: number;
    vx: number;
    vy: number;
    w: number;
}
interface SavedBody {
    id: string;
    handle: number;
    hash: number;
    handles: number[];
    mass: number;
    inertia: number;
    cx: number;
    cy: number;
    [key: string]: unknown;
}
export interface Snapshot {
    version: string;
    runtime: string;
    serial: number;
    world: string;
    bodies: SavedBody[];
    staticHandles: number[];
    contactTimes: [
        string,
        number
    ][];
}
export interface PhysicsHost {
    hull?(body: Body): HullGrid;
    metrics?(): boolean;
    deferGeometry?(): boolean;
    damage?(body: Owner, point: {
        x: number;
        y: number;
    }, damage: number, other: Owner, normal: {
        x: number;
        y: number;
    }): void;
}
export interface Vector {
    x: number;
    y: number;
}
