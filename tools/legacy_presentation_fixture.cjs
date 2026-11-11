'use strict';
// These extraction suites explicitly qualify the archived rule path. Supply
// its new version gates without replacing any shipping simulation function.
// Current firing/resource/restore behavior is exercised by clean-combat.
module.exports=function legacyPresentationFixture(context){
 let fleetBalance=null;try{fleetBalance=require('../modular/js/57-fleet-balance.js');}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;}
 context.mountGeometryCache??=new WeakMap();context.mountBodyPoseCache??=new WeakMap();
 Object.assign(context,{routeSimulationAction(){return null;},fleetWarfareEnabled:false,FleetBalance:fleetBalance,weaponFeelEnabled:false,enduranceEnabled:false,cleanVisuals:false,WeaponFeel:require('../modular/js/50-weapon-feel.js'),sampleMount(){},rememberBeam(){},damageVisible(){return true;},presentedMount:m=>m,presentedBeam:(_m,e)=>e,presentedHealth:(s,i)=>s.componentState.health[i]});
 Object.defineProperty(context,'presentationTime',{configurable:true,get(){return context.sim;}});
 return context;
};
