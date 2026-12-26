// Dependencies must be server-owned authenticated session and persistent repository adapters.
// Never accept these dependencies or reviewer identities from browser request bodies.
export function createReviewService({authenticate,repository,clock=()=>Date.now()}){
 if(typeof authenticate!=='function'||!repository)throw new Error('Trusted adapters required');
 async function actor(session){
 const a=await authenticate(session);
 if(!a||a.aal!=='aal2'||a.role!=='founder'||typeof a.id!=='string'||!a.id)throw new Error('Forbidden');
 return a;
 }
 return {async approve({session,opportunityId,criterion,evidenceIds}){
 const a=await actor(session);
 if(typeof opportunityId!=='string'||!opportunityId||!['occasionRelevance','recipientSuitability','distinctiveness','productQuality','presentation','fulfilment','emotionalValue','customerExperience','compliance'].includes(criterion)||!Array.isArray(evidenceIds)||!evidenceIds.length||evidenceIds.some(id=>typeof id!=='string'||!id))throw new Error('Invalid review');
 const ids=[...new Set(evidenceIds)], now=clock();
 const records=await repository.getEvidence(ids);
 if(!Array.isArray(records)||ids.some(id=>!records.some(e=>e.id===id&&e.opportunityId===opportunityId&&e.mode==='live'&&e.verification==='verified'&&e.retentionAllowed===true&&Date.parse(e.expiresAt)>now)))throw new Error('Evidence unavailable');
 const expiresAt=new Date(Math.min(...records.filter(e=>ids.includes(e.id)).map(e=>Date.parse(e.expiresAt)))).toISOString();
 return repository.appendReview({opportunityId,criterion,evidenceIds:ids,reviewerId:a.id,status:'approved',reviewedAt:new Date(now).toISOString(),expiresAt});
 }};
}
