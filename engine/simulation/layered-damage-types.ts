/** Occupied material and a finite impact budget; the host commits the result. */
export interface MaterialVolume {
    nx: number;
    ny: number;
    nz: number;
    plane: number;
    mat: ArrayLike<number>;
    hp: ArrayLike<number>;
}
export interface ImpactOptions {
    energy: number;
    x: number;
    y: number;
    dx?: number;
    dy?: number;
    units?: number;
    wear?: ArrayLike<number>;
    allowed?: ReadonlySet<number>;
    resistance?: readonly number[];
    penetration?: number;
    mode?: 'ray' | 'contact' | 'blast' | 'internal';
    maxColumns?: number;
    spall?: boolean;
}
export interface EscapeRay {
    x: number;
    y: number;
    dx: number;
    dy: number;
    energy: number;
}
export interface MaterialResponse {
    version: string;
    input: number;
    spent: number;
    dissipated: number;
    escaped: number;
    residual: number;
    losses: [
        number,
        number
    ][];
    rays: EscapeRay[];
    columns: number;
    visited: number;
    armor: boolean;
}
