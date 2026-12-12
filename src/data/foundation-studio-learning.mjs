import {missions,initialProgress,score} from './foundation-studio-missions.mjs';
export const STORAGE_KEY='ghc-studio-learning-v1';
export function decode(raw){
 if(typeof raw!=='string'||raw.length>16384)return null;
 try{
  const p=JSON.parse(raw);
  if(!p||p.version!==1||p.optIn!==true||!p.states||Object.keys(p.states).length!==missions.length)return null;
  const clean=initialProgress();
  for(const m of missions){
   const s=p.states[m.id];
   if(!s||!Number.isInteger(s.stage)||s.stage<0||s.stage>3||
      !(s.answer===null||(s.stage===3&&Number.isInteger(s.answer)&&s.answer>=0&&s.answer<3)))return null;
   clean[m.id]={stage:s.stage,answer:s.answer};
  }
  return clean;
 }catch{return null;}
}
export function encode(states){return JSON.stringify({version:1,optIn:true,states});}
export function summarize(states){
 const rows=missions.map(m=>({id:m.id,title:m.title,objectives:states[m.id].stage,assessed:states[m.id].answer!==null,correct:score(m,states[m.id])}));
 const assessed=rows.filter(r=>r.assessed).length, objectives=rows.reduce((a,r)=>a+r.objectives,0),correct=rows.reduce((a,r)=>a+r.correct,0);
 return {rows,assessed,objectives,correct,total:rows.length,next:rows.find(r=>!r.assessed)?.id??null,
 achievement:assessed===rows.length?'DevSecOps Foundation Explorer':assessed>0?'First Mission Assessed':'Not yet earned'};
}
export function completionText(states){
 const s=summarize(states);
 return ['GHC Studio — Simulation learning summary','Self-reported browser simulation; not a certificate or verified credential.',
 'No live runtime execution or professional qualification.', 'Missions assessed: '+s.assessed+'/'+s.total,'Objectives: '+s.objectives+'/'+s.total*3,'Correct answers: '+s.correct+'/'+s.total,
 ...s.rows.map(r=>r.title+': '+r.objectives+'/3 objectives; '+(r.assessed?(r.correct?'correct':'review needed'):'not assessed')),
 'Achievement: '+s.achievement].join('\n');
}
