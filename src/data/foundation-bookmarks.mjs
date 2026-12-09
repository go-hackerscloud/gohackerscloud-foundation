// Independent opt-in bookmark state. Only identifiers from the current syllabus are allowed.
export const bookmarkStorageKey='ghc-foundation-bookmarks-v1';
export function normalizeBookmarks(value,validIds){
 const current=value?.version===1?value:null;
 return {version:1,bookmarks:[...new Set(Array.isArray(current?.bookmarks)?current.bookmarks.filter(id=>typeof id==='string'&&validIds.has(id)):[])],next:validIds.has(current?.next)?current.next:null};
}
export function editBookmark(value,id,checked,validIds){
 const state=normalizeBookmarks(value,validIds);
 if(!validIds.has(id))return state;
 const bookmarks=new Set(state.bookmarks);
 if(checked)bookmarks.add(id);else bookmarks.delete(id);
 return {...state,bookmarks:[...bookmarks]};
}
export function selectNextResource(value,id,validIds){
 const state=normalizeBookmarks(value,validIds);
 return id===null||validIds.has(id)?{...state,next:id}:state;
}
export function mergeBookmarkEdits(saved,edits,nextEdit,validIds){
 let state=normalizeBookmarks(saved,validIds);
 for(const [id,checked] of edits)state=editBookmark(state,id,checked,validIds);
 if(nextEdit!==undefined)state=selectNextResource(state,nextEdit,validIds);
 return state;
}
