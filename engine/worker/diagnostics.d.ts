import type {LegacyKernel} from '../simulation/core';
export function runDiagnostic(core:LegacyKernel,method:'profile'|'combatTrial',args:unknown[]):Promise<unknown>;
