export const criteria=Object.freeze(['occasionRelevance','recipientSuitability','distinctiveness','productQuality','presentation','fulfilment','emotionalValue','customerExperience','compliance']);
export function occasionBrief(input={}){
 const required=['occasion','relationship','intent','market','currency'];
 const missing=required.filter(k=>typeof input[k]!=='string'||!input[k].trim());
 if(!Number.isFinite(input.budget)||input.budget<=0)missing.push('budget');
 return {status:missing.length?'incomplete':'ready',missing,context:Object.fromEntries([...required,'budget','preferences','deliveryDeadline','culturalConstraints'].filter(k=>input[k]!==undefined).map(k=>[k,input[k]]))};
}
// Review records must be supplied by an authorized evidence-review workflow.
// This pure function does not authenticate reviewers or verify external sources.
export function brandGate({brief={},reviews={},contribution=null,now=new Date()}={}){
 const reasons=[];
 if(occasionBrief(brief).status!=='ready')reasons.push('Incomplete occasion context');
 for(const k of criteria){
 const r=reviews[k];
 if(!r||r.status!=='approved'||!Array.isArray(r.evidenceIds)||!r.evidenceIds.length||!r.reviewerId||!Number.isFinite(Date.parse(r.expiresAt))||Date.parse(r.expiresAt)<=now.getTime())reasons.push(k+': current approved evidence required');
 }
 if(!Number.isFinite(contribution)||contribution<=0)reasons.push('Positive contribution not established');
 return {status:reasons.length?'blocked':'founder_review',reasons,publicationAuthorized:false,purchaseAuthorized:false};
}
