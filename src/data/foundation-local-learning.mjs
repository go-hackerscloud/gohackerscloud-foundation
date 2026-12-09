// Browser-independent state validation; only canonical module identifiers are stored.
import {foundationModules} from './foundation-modules.mjs';
export const learningStorageKey='ghc-foundation-module-learning-v1';
const ids=new Set(foundationModules.map(module=>module.id));
export const emptyLearning=()=>({version:1,reviewed:[],next:'00'});
export function normalizeLearning(value){
 if(!value||value.version!==1)return emptyLearning();
 return {version:1,reviewed:[...new Set(Array.isArray(value.reviewed)?value.reviewed.filter(id=>ids.has(id)):[])].sort(),next:ids.has(value.next)?value.next:'00'};
}
export function reviewModule(value,id,reviewed){
 const state=normalizeLearning(value);
 if(!ids.has(id))return state;
 return normalizeLearning({...state,reviewed:reviewed?[...state.reviewed,id]:state.reviewed.filter(item=>item!==id)});
}
export function chooseModule(value,id){
 const state=normalizeLearning(value);
 return ids.has(id)?{...state,next:id}:state;
}
export function learningSummary(value){
 const state=normalizeLearning(value);
 const total=foundationModules.length;
 return {reviewed:state.reviewed.length,total,percent:Math.round(state.reviewed.length/total*100),next:foundationModules.find(module=>module.id===state.next)};
}
