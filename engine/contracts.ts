/** Authoritative state never shares ownership with a presentation buffer. */
export type EntityId = number;
export type Generation = number;
export interface CommittedTick { tick: number; sim: number; rng: number }
export interface ExecutionStatus extends CommittedTick {
 paused:boolean;running:boolean;inFlight:number;debtSeconds:number;sequence:number;
}
export interface SimulationCore<State = unknown, Save = unknown> {
 readonly ready: Promise<unknown>;
 state(): State;
 step(ticks: number): void;
 rng(): number;
 viewport(size: {width: number; height: number}): void;
 dispose(): void;
}
export interface EngineHost<State = unknown, Save = unknown> {
 start(configuration: unknown): Promise<unknown>;
 load(save: Save): Promise<unknown>;
 capture(): Promise<Save>;
 advance(ticks: number): Promise<CommittedTick>;
 barrier(): Promise<ExecutionStatus>;
 committed(): Promise<ExecutionStatus>;
 inspect(id: EntityId): Promise<unknown>;
 snapshot(): Promise<State>;
 close(): void;
}
export interface RenderBackend<Published = unknown> {
 readonly backend: string;
 consume(snapshot: Published): void;
 resize(width: number, height: number, resolution: number): void;
 render(interpolation: number): void;
 dispose(): void;
}
export type Stance = 'balanced' | 'aggressive' | 'defensive';
export type BattleRules =
 | ({format: 1; effects?: string; fleetWarfare?: never} & Record<string, unknown>)
 | ({format: 2; effects?: string; fleetWarfare?: never} & Record<string, unknown>)
 | ({format: 3; effects: 'effects-v4'; fleetWarfare: 'fleet-warfare-v1'; stances: [Stance, Stance]} & Record<string, unknown>);
export function battleRules(input: Record<string, unknown>): BattleRules {
 const format=input.format ?? 3;
 if(format!==1&&format!==2&&format!==3)throw Error('Unsupported battle rules format.');
 if(format!==3){const result:Record<string,unknown>={...input,format};delete result.fleetWarfare;return result as BattleRules;}
 const stances=input.stances??['balanced','balanced'];
 if(!Array.isArray(stances)||stances.length!==2||stances.some(s=>!['balanced','aggressive','defensive'].includes(s)))throw Error('Invalid fleet stances.');
 const result:Record<string,unknown>={...input,format,effects:'effects-v4',fleetWarfare:'fleet-warfare-v1',stances};delete result.hullEndurance;
 return result as BattleRules;
}
