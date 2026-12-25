import {routeSecondary} from './secondary-routing.mjs';
// Server-only adapter contract. Repository must authenticate provenance, resolve
// canonical evidence and persist the assessment atomically under a candidate lock.
export function createOpportunityService({repository,authenticate,clock=Date.now}){
 if(typeof repository?.withCandidateTransaction!=='function'||typeof authenticate!=='function')throw new TypeError('Trusted adapters required');
 return {async assess({opportunityId,runId,session}){
 const actor=await authenticate(session);
 if(!actor?.id||actor.role!=='founder'||actor.aal!=='aal2')throw new Error('Forbidden');
 if(typeof opportunityId!=='string'||!opportunityId||typeof runId!=='string'||!runId)throw new Error('Missing identifiers');
 return repository.withCandidateTransaction({opportunityId,runId},async tx=>{
 const input=await tx.loadVerifiedSnapshot();
 if(!input||input.opportunityId!==opportunityId||input.runId!==runId||input.runOwner!=='occivo')throw new Error('Invalid provenance');
 const result=routeSecondary({...input,now:clock()});
 if(result.status==='not_routed')return result;
 const saved=await tx.appendAssessment({result,rejectionReasons:input.premium.reasons,reviewerId:actor.id,snapshotId:input.snapshotId});
 return {...result,assessmentId:saved.id};
 });
 }};
}
