// Reporting only. Simulation remains 60 physical ticks/s at cinematic 30x.
export const frameTargetPolicy=Object.freeze({nextFPS:30,stretchFPS:60,physicalTicksPerSecond:60,simulationToleranceFraction:.01,legacyBudgetFieldsFPS:60});
const valid=summary=>Number.isInteger(summary?.count)&&summary.count>0&&Number.isFinite(summary.p95)&&summary.p95>0;
export function evaluateFrameTargets({callbackSummary,trace,simulationBudgetPass,nativeCanvasPass,samplingTruncated=false}){
 const result={};
 for(const fps of [30,60]){
  const p95BudgetMs=1000/fps,callbackBudgetPass=valid(callbackSummary)&&callbackSummary.p95<=p95BudgetMs;
  const presentedBudgetPass=trace?.presentationSupported===true&&valid(trace.presentedIntervalsMs)&&trace.presentedIntervalsMs.p95<=p95BudgetMs;
  const samplingComplete=samplingTruncated===false;
  result['fps'+fps]={fps,p95BudgetMs,callbackBudgetPass,presentedBudgetPass,samplingComplete,simulationBudgetPass:simulationBudgetPass===true,nativeCanvasPass:nativeCanvasPass===true,completeFrameBudgetPass:callbackBudgetPass&&presentedBudgetPass&&samplingComplete&&simulationBudgetPass===true&&nativeCanvasPass===true};
 }
 return result;
}

// The operator confirms dual-channel installation and current stable Chrome.
// Use reported hardware and observed playback for everything Chromium exposes.
export function grandArmadaQualification(report,referenceAttested=false){
 const runs=report.cases;
 return {
  referenceAttested,
  cpu:/i5-1135G7/i.test(report.host.cpu),
  memory:report.host.memory>=14*2**30&&report.host.memory<=17*2**30,
  graphics:/iris.*xe/i.test(JSON.stringify(report.gpu?.devices?.[0]||{}))&&report.gpu?.featureStatus?.gpu_compositing==='enabled',
  chrome:report.headed&&/^Chrome\//.test(report.browserRuntime.product),
  runs:runs.length===3,
  workload:report.fixtureKind==='armada'&&runs.every(r=>r.complete&&r.wallSeconds>=300&&r.setup.scenario==='armada'&&r.setup.seed===1048576&&
   r.initial.alive===1024&&r.initial.tick===0&&[r.initial,...r.samples,r.final].every(s=>s.clock.viewingSpeed===30&&s.clock.modelRate===1&&
    s.clock.missionSecondsPerModelSecond===30&&s.quality.mode==='high'&&s.quality.detail&&s.execution.active&&s.execution.execution==='worker')),
  publication:runs.every(r=>r.samples.length>0&&r.samples.every(s=>s.progress.publishedTicks>0&&s.progress.committedTicks>0)),
  frameBudget:runs.every(r=>r.frameTargets.fps30.completeFrameBudgetPass)
 };
}
