export const weights=Object.freeze({purchase:25,search:20,salesEstimate:15,reviews:15,competition:10,pricing:10,social:5});
export function usable(e,market,now=Date.now()){
 return !!e && e.market===market && e.mode==='live' && typeof e.origin==='string' && !!e.origin.trim() && typeof e.source==='string' && /^https:\/\//.test(e.source) && ['observed','estimated','self-reported','inferred'].includes(e.measurement) && e.verification==='verified' && e.retentionAllowed===true && Number.isFinite(Date.parse(e.observedAt)) && Date.parse(e.observedAt)<=now && Date.parse(e.expiresAt)>now && Number.isFinite(e.score) && e.score>=0 && e.score<=100;
}
// Scores are reviewer-assigned hypotheses, not predicted sales.
// Select at most one signal per underlying origin to avoid double counting.
export function demandReview(records=[],market='AE',now=Date.now()){
 const candidates=records.filter(e=>usable(e,market,now)&&Object.hasOwn(weights,e.signal)).sort((a,b)=>weights[b.signal]-weights[a.signal]||Date.parse(b.observedAt)-Date.parse(a.observedAt));
 const origins=new Set(),signals=new Set(),selected=[];
 let coverage=0,score=0;
 for(const e of candidates){if(origins.has(e.origin)||signals.has(e.signal))continue;origins.add(e.origin);signals.add(e.signal);selected.push(e);coverage+=weights[e.signal];score+=weights[e.signal]*e.score/100;}
 return {coverage,score,selected,missing:Object.keys(weights).filter(k=>!signals.has(k)),status:coverage>=50&&origins.size>=2?'human_review':'insufficient_evidence',commercialActionAuthorized:false};
}
