-- Development-only extension after opportunity-bank.sql.
begin;
alter table occivo_intelligence.secondary_assessments add column reviewer_id text;
alter table occivo_intelligence.secondary_assessments add column snapshot_id text;
alter table occivo_intelligence.secondary_assessments add constraint assessment_audit_pair check ((reviewer_id is null and snapshot_id is null) or (reviewer_id is not null and snapshot_id is not null and length(trim(reviewer_id))>0 and length(trim(snapshot_id))>0));
commit;
