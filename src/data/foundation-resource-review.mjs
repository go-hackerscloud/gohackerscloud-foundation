// Separate, versioned resource review state; no browser APIs in these helpers.
export const resourceReviewKey='ghc-foundation-resource-review-v1';
export function normalizeResourceReview(value,validIds){
 const reviewed=value?.version===1&&Array.isArray(value.reviewed)?value.reviewed:[];
 return {version:1,reviewed:[...new Set(reviewed.filter(id=>typeof id==='string'&&validIds.has(id)))].sort()};
}
export function setResourceReviewed(value,id,checked,validIds){
 const state=normalizeResourceReview(value,validIds);
 if(!validIds.has(id))return state;
 const reviewed=new Set(state.reviewed);
 if(checked)reviewed.add(id);else reviewed.delete(id);
 return {version:1,reviewed:[...reviewed].sort()};
}
export function mergeResourceEdits(saved,edits,validIds){
 let state=normalizeResourceReview(saved,validIds);
 for(const [id,checked] of edits)state=setResourceReviewed(state,id,checked,validIds);
 return state;
}
