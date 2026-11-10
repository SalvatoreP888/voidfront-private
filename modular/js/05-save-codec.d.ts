/* VF-020 TypeScript-first boundary: SaveCodec format + operations.
 * Companion to modular/js/05-save-codec.js (runtime). DOM-free.
 */

import type { EngineSnapshotSource } from './04-engine-core';

export const MAGIC: 'VF-SAVE';
export const SCHEMA_VERSION: 1;
export const RIGID_SCHEMA_VERSION: 3;
export const GAME_VERSION: 'Voidfront Terran Bulwark 1.0';

export type SaveDecodeErrorCode =
  | 'VF_SAVE_JSON' | 'VF_SAVE_MAGIC' | 'VF_SAVE_SCHEMA'
  | 'VF_SAVE_SECTION' | 'VF_SAVE_ENTITY' | 'VF_SAVE_FINITE' | 'VF_SAVE_TYPED';

export interface SaveGlobals {
  kills: number[]; launched: number[];
  warpCount: number[] | null; nextWave: number[] | null;
  fortFired: number; warWave: number;
  campaignClock?: number; brainTimer?: number;
  homeTimer: number[]; siteCounts: number[];
  warCounters: Record<string, number>;
  jumps: number; repairs: number; sectorCaptures: number;
  owner: number; capture: number; focusSite?: number;
  serialGroup?: number; fractureSerial?: number;
  factionChoice: Record<string, string>;
  options: Record<string, unknown>;
  debris: Record<string, unknown>;
  destruction: Record<string, unknown>;
  combat: Record<string, unknown>;
  escalation: unknown;
  terran: Record<string, unknown>;
  humanTrial: boolean; arsenalTrial: boolean;
  mode?: string; labMode: boolean;
  selected: number[];
  camera: { x: number; y: number; z: number; tx: number; ty: number; tz: number } | null;
  interstellar: unknown;
  extras: SaveExtras | null;
  wing: unknown;
}

export interface SaveProjectileRuntime {
  version: 1 | 2;
  /** Version 2 preserves the production governor's last scheduled count. */
  fighterCount?: [number, number];
  pool: Array<[number | null, number | null]>;
  retired: Array<[number | null, number | null, number]>;
  created: number; reused: number; cap: number; nextImpactProjId: number;
  poolReferences?: Array<[number, number]>;
  retiredReferences?: Array<[number, number]>;
  specialists?: unknown;
}

export interface SaveDocument {
  magic: 'VF-SAVE';
  schema: 1 | 2 | 3;
  game: string;
  savedAt: { tick: number; sim: number };
  rng: number;
  idNext: number;
  globals: SaveGlobals;
  templates: Record<string, unknown>;
  ships: Record<string, unknown>[];
  rounds: Record<string, unknown>[];
  wrecks: Record<string, unknown>[];
  chips: Record<string, unknown>[];
  groups: Record<string, unknown>[];
  sites: Record<string, unknown>[];
  bodies: unknown[];
  rocks: unknown[];
  statics: unknown[];
  pending: Record<string, unknown>[];
  runtime?: SaveProjectileRuntime;
}

export interface MigrationResult { doc: SaveDocument; migrated: boolean; migrations: string[]; }

/** Closure-side accessors (03-main.js __test.__save hunk): reach `let`
 *  bindings and closure maps that live state refs cannot touch. */
export interface SaveExtras {
  warpCount: number[]; nextWave: number[]; zone: number[];
  serialGroup: number; fractureSerial: number;
  campaignClock: number; brainTimer: number; focusSite: number;
  followId: number | null; directorTimer: number; directorTargetId: number | null;
}
export interface SaveAccess {
  getExtra(): SaveExtras | null;
  setExtra(v: SaveExtras | null | undefined): void;
  setScalars(v: { sim: number; tick: number; seed: number; id: number; mode?: string; labMode?: boolean }): void;
  syncShips(ships: unknown[]): void;
  syncRoster(ships: unknown[]): void;
  setRuntime?(runtime: SaveProjectileRuntime, retainedRounds?: unknown[], decodedRounds?: unknown[]): void;
  setSelected(ids: number[]): void;
  clearClaims(): void;
}
export interface SaveWorldApi {
  def?(team: number, type: string): unknown;
  updateMass?(ship: unknown): void;
  refreshSpatial?(): void;
  access?: SaveAccess;
  stores?: { wing?: Record<string, unknown> };
}

export interface ApplyReport {
  ships: number; rounds: number; wrecks: number;
  resolved: number; missing: number; scalars: boolean;
}

export interface SaveCodecApi {
  MAGIC: 'VF-SAVE';
  SCHEMA_VERSION: 1;
  GAME_VERSION: string;
  capture(st: EngineSnapshotSource, aux?: { rng?: number; idNext?: number; extras?: SaveExtras | null; wing?: unknown }): SaveDocument;
  encode(doc: SaveDocument): string;
  decode(input: string | object): SaveDocument;
  validate(doc: SaveDocument): SaveDocument;
  migrate(doc: Record<string, unknown>): MigrationResult;
  apply(doc: SaveDocument, st: EngineSnapshotSource, api?: SaveWorldApi): ApplyReport;
}

declare const VFSaveCodec: SaveCodecApi;
export default VFSaveCodec;
