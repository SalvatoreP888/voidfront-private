/* VF-019 TypeScript-first boundary: engine/state/command interfaces.
 * Companion to modular/js/04-engine-core.js (runtime). The live entrypoint
 * modular/js/03-main.js stays the compatibility facade; these types describe
 * the command/snapshot/resource surface its __test hooks satisfy.
 * No DOM types appear here: the extracted core MUST stay DOM-free.
 */

export type Team = 0 | 1;

export type ShipType =
  | 'fighter' | 'bomber' | 'frigate' | 'destroyer' | 'cruiser'
  | 'battleship' | 'carrier' | 'flagship' | 'bastion' | 'spear';

export type CommandKind = 'move' | 'attack' | 'spawn' | 'deploy';

export interface MoveCommand { kind: 'move'; x: number; y: number; }
export interface AttackCommand { kind: 'attack'; id: number; }
export interface SpawnCommand { kind: 'spawn'; team: Team; type: ShipType; x: number; y: number; }
export interface DeployCommand { kind: 'deploy'; team: Team; type: ShipType; x: number; y: number; }
export type Command = MoveCommand | AttackCommand | SpawnCommand | DeployCommand;

/** Stable cross-boundary reference: re-linked by id on load, else nulled. */
export interface EntityRef { __ref: 'ship' | 'group' | 'site'; id: number; }

/** Static definition data is never serialized by value; this key re-resolves it. */
export type ShipResourceKey = string; // `${team}:${type}`

/** Minimal committed-tick descriptor: snapshots are captured between fixed ticks. */
export interface CommittedTick { sim: number; tick: number; paused: boolean; }

/** Subset of the live __test.state() surface the SaveCodec consumes. */
export interface EngineSnapshotSource {
  sim: number;
  tick: number;
  paused: boolean;
  ships: unknown[];
  rounds: unknown[];
  wrecks: unknown[];
  chips: unknown[];
  groups: unknown[];
  sites: unknown[];
  bodies: unknown[];
  rocks: unknown[];
  statics: unknown[];
  pending: unknown[];
  [key: string]: unknown;
}

export interface EngineCoreApi {
  COMMAND_KINDS: CommandKind[];
  SHIP_TYPES: ShipType[];
  moveCommand(x: number, y: number): MoveCommand;
  attackCommand(id: number): AttackCommand;
  spawnCommand(team: Team, type: ShipType, x: number, y: number): SpawnCommand;
  deployCommand(team: Team, type: ShipType, x: number, y: number): DeployCommand;
  /** Null when valid, else a machine-readable reason. Pure: no world access. */
  validateCommand(cmd: unknown): string | null;
  canonicalize<T>(value: T): T;
  committedTickInfo(state: EngineSnapshotSource): CommittedTick;
  shipResourceKey(team: Team, type: ShipType): ShipResourceKey;
  parseShipResourceKey(key: ShipResourceKey): { team: number; type: string };
  entityRef(kind: EntityRef['__ref'], id: number): EntityRef;
  isEntityRef(v: unknown): v is EntityRef;
}

declare const VFEngineCore: EngineCoreApi;
export default VFEngineCore;
