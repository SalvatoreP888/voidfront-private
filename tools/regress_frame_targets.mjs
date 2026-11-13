import assert from 'node:assert/strict';
import {evaluateFrameTargets,frameTargetPolicy} from './frame_targets.mjs';
const summary=p95=>({count:20,p95}),assess=(callback,presented,overrides={})=>evaluateFrameTargets({callbackSummary:summary(callback),trace:{presentationSupported:true,presentedIntervalsMs:summary(presented)},simulationBudgetPass:true,nativeCanvasPass:true,...overrides});
assert.equal(frameTargetPolicy.physicalTicksPerSecond,60);assert.equal(frameTargetPolicy.legacyBudgetFieldsFPS,60);
const thirty=assess(30,30);assert(thirty.fps30.completeFrameBudgetPass);assert(!thirty.fps60.completeFrameBudgetPass);
assert(assess(16,16).fps60.completeFrameBudgetPass);
assert(assess(1000/30,1000/30).fps30.completeFrameBudgetPass);assert(!assess(1000/30+1e-7,30).fps30.completeFrameBudgetPass);
assert(assess(1000/60,1000/60).fps60.completeFrameBudgetPass);assert(!assess(16,1000/60+1e-7).fps60.completeFrameBudgetPass);
// Smooth compositor feedback must not qualify a stale game or slow authority.
assert(!assess(200,16).fps30.completeFrameBudgetPass);
for(const flag of ['simulationBudgetPass','nativeCanvasPass'])assert(!assess(16,16,{[flag]:false}).fps30.completeFrameBudgetPass);
assert(!assess(16,16,{samplingTruncated:true}).fps30.completeFrameBudgetPass);
for(const trace of [undefined,{presentationSupported:false,presentedIntervalsMs:summary(16)},{presentationSupported:true,presentedIntervalsMs:{count:0,p95:0}}])assert(!assess(16,16,{trace}).fps30.completeFrameBudgetPass);
for(const p95 of [undefined,null,NaN,Infinity,-1,0])assert(!assess(16,16,{callbackSummary:{count:20,p95}}).fps30.completeFrameBudgetPass);
console.log('PASS explicit 30/60 Hz boundaries, complete game callbacks, presented feedback, real-time simulation, native resolution and sampling integrity');
