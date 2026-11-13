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
