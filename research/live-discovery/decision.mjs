import {demandReview,usable} from './evidence.mjs';
import {brandGate} from './occasion.mjs';
export function decide({brief={},evidence=[],reviews={},costs={},compliance='unknown',now=new Date()}={}){
 const market=brief.market, t=now.getTime();
 const demand=demandReview(evidence,market,t);
 const valid=evidence.filter(e=>usable(e,market,t));
 const reasons=[];
 if(demand.status!=='human_review')reasons.push('Insufficient independent demand coverage');
 for(const metric of ['supplier_quote','retail_price'])if(!valid.some(e=>e.metric===metric))reasons.push('Missing current verified '+metric);
 if(compliance!=='verified_clear')reasons.push('Compliance not cleared');
 const fields=['saleRevenue','unit','freight','duty','tax','packaging','fulfilment','fees','returns','marketing'];
 const complete=fields.every(k=>Number.isFinite(costs[k])&&costs[k]>=0)&&costs.saleRevenue>0&&costs.currency===brief.currency&&market==='AE'&&costs.currency==='AED';
 const contribution=complete?costs.saleRevenue-fields.slice(1).reduce((s,k)=>s+costs[k],0):null;
 const gate=brandGate({brief,reviews,contribution,now});
 reasons.push(...gate.reasons);
 return {status:reasons.length?'blocked':'founder_review',reasons,demand,contribution,publicationAuthorized:false,purchaseAuthorized:false,commercialActionAuthorized:false};
}
