type Source = Record<string, unknown>;
const pose = ['x','y','px','py','vx','vy','pvx','pvy','angle','pa','omega','flame','turret','warp','shield','structure'];
const bank = ['energy','cap','lastHit','rebootUntil','pulse'];
const mount = ['angle','cd','cooldown','recoil','heat','reload','lastShot'];

/** Semantic registrations are separate from authority. Aliases resolve to the
 * same decoded record regardless of where a mount or body is first reached. */
export class FleetChannels {
 private readonly throttleFields = new Map<number,readonly string[]>();
 private programs = new WeakMap<object,readonly string[]>();
 body(body:Source) {
  this.programs.set(body,pose);
  if(Array.isArray(body.shieldBanks)){
   for(const value of body.shieldBanks)if(value)this.programs.set(value,bank);
  }
  const throttle=(body.driveVisual as {throttle?:unknown}|undefined)?.throttle;
  if(throttle instanceof Float64Array && throttle.length){
   let fields=this.throttleFields.get(throttle.length);
   if(!fields){fields=Array.from({length:throttle.length},(_,i)=>String(i));this.throttleFields.set(throttle.length,fields);}
   this.programs.set(throttle,fields);
  }
 }
 mount(value:object){this.programs.set(value,mount);}
 fields(value:object){return this.programs.get(value);}
 reset(){this.programs=new WeakMap();this.throttleFields.clear();}
}
