import {usable,demandReview} from './evidence.mjs';
const reasonsAllowed=new Set(['mass_market','insufficient_exclusivity','incompatible_moq','incompatible_presentation']);
const shared=['quality','safety','authenticity','compliance','supplier_reliability','fulfilment'];
// Trusted server inputs only. This pure function does not authenticate or fetch.
export function routeSecondary({opportunityId,runId,premium={},evidence=[],costs={},now=Date.now()}={}){
 const result=(status,reasons=[],categories=[],contribution=null)=>({opportunityId,runId,status,reasons,categories,contribution,discoveryCredits:0,publicationAuthorized:false,purchaseAuthorized:false});
 if(!opportunityId||!runId||!Number.isFinite(now))return result('pending_evidence',['Missing provenance']);
 const records=evidence.filter(e=>e.opportunityId===opportunityId&&e.runId===runId&&e.secondaryReuseAllowed===true&&usable(e,'AE',now));
 const checks=metric=>records.filter(e=>e.metric===metric);
 if(shared.some(k=>checks(k).some(e=>e.outcome==='fail')))return result('blocked',['Shared eligibility failure']);
 if(premium.status!=='premium_positioning_rejected'||!Array.isArray(premium.reasons)||!premium.reasons.length||!premium.reasons.every(r=>reasonsAllowed.has(r)))return result('not_routed',['No qualifying premium rejection']);
 if(shared.some(k=>!checks(k).some(e=>e.outcome==='pass')))return result('pending_evidence',['Shared eligibility incomplete']);
 const demand=demandReview(records.map(e=>({...e,origin:e.origin.trim().toLowerCase()})),'AE',now);
 const fields=['saleRevenue','unit','freight','duty','tax','packaging','fulfilment','fees','returns','marketing'];
 if(demand.status!=='human_review'||!['supplier_quote','retail_price','availability','moq'].every(k=>checks(k).length)||costs.currency!=='AED'||!fields.every(k=>Number.isFinite(costs[k])&&costs[k]>=0)||costs.saleRevenue<=0)return result('pending_evidence',['Commercial evidence or costs incomplete']);
 const contribution=costs.saleRevenue-fields.slice(1).reduce((s,k)=>s+costs[k],0);
 if(contribution<=0)return result('blocked',['Nonpositive contribution'],[],contribution);
 const categories=[];
 for(const [tag,metric] of Object.entries({bulk:'volume_pricing',hdlp:'high_demand_low_price',limited:'limited_stock',clearance:'overstock',direct:'manufacturer_direct',corporate:'corporate_fit'})){
 const claims=checks(metric);if(claims.some(e=>e.outcome==='pass')&&!claims.some(e=>e.outcome==='fail'))categories.push(tag);
 }
 return result(categories.length?'secondary_review':'pending_evidence',categories.length?[]:['No verified category fit'],categories,contribution);
}
