// Server-only PostgreSQL pool adapter. Snapshot loader must read verified,
// rights-cleared records using the supplied transaction client.
export function createOpportunityRepository({pool,loadSnapshot}){
 if(typeof pool?.connect!=='function'||typeof loadSnapshot!=='function')throw new TypeError('Trusted pool and snapshot loader required');
 return {async withCandidateTransaction({opportunityId,runId},work){
 const client=await pool.connect();
 try{
 await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');
 const lock=await client.query('SELECT c.opportunity_id FROM occivo_intelligence.secondary_candidates c JOIN occivo_intelligence.discovery_runs r ON r.id=c.run_id WHERE c.opportunity_id=$1 AND c.run_id=$2 AND r.owner=$3 FOR UPDATE OF c',[opportunityId,runId,'occivo']);
 if(lock.rowCount!==1)throw new Error('Candidate not found');
 let snapshot, appended=false;
 const value=await work({
 async loadVerifiedSnapshot(){snapshot=await loadSnapshot(client,{opportunityId,runId});return snapshot;},
 async appendAssessment({result,rejectionReasons,reviewerId,snapshotId}){
 if(appended||!snapshot||!snapshotId||snapshot.snapshotId!==snapshotId||!reviewerId||result.opportunityId!==opportunityId||result.runId!==runId)throw new Error('Invalid assessment');
 const saved=await client.query(`INSERT INTO occivo_intelligence.secondary_assessments(opportunity_id,run_id,version,rejection_reasons,status,categories,contribution_aed,discovery_credits,reviewer_id,snapshot_id)
 SELECT $1,$2,coalesce(max(version),0)+1,$3,$4,$5,$6,0,$7,$8 FROM occivo_intelligence.secondary_assessments WHERE opportunity_id=$1 RETURNING id`,[opportunityId,runId,rejectionReasons,result.status,result.categories,result.contribution,reviewerId,snapshotId]);
 const id=saved.rows[0].id;
 for(const evidenceId of new Set(snapshot.evidenceIds??[]))await client.query('INSERT INTO occivo_intelligence.secondary_assessment_evidence(assessment_id,opportunity_id,evidence_id) VALUES($1,$2,$3)',[id,opportunityId,evidenceId]);
 appended=true;return {id};
 }});
 await client.query('COMMIT');return value;
 }catch(error){try{await client.query('ROLLBACK')}catch{}throw error;}finally{client.release();}
 }};
}
