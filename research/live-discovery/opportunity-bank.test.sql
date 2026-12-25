begin;
do $$
declare
 p uuid := gen_random_uuid(); q uuid := gen_random_uuid(); r uuid := gen_random_uuid(); s uuid := gen_random_uuid(); a uuid; e uuid;
begin
 if (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='occivo_intelligence' and c.relkind='r' and c.relrowsecurity) <> 9 then raise exception 'RLS missing'; end if;
 if has_table_privilege('anon','occivo_intelligence.secondary_assessments','SELECT') or has_table_privilege('authenticated','occivo_intelligence.secondary_assessments','INSERT') then raise exception 'Unexpected privileges'; end if;
 insert into occivo_intelligence.opportunities(id,division,market,title) values(p,'ai','AE','fixture'),(q,'ai','AE','other');
 insert into occivo_intelligence.discovery_runs(id,owner) values(r,'occivo');
 begin
 insert into occivo_intelligence.discovery_runs(id,owner) values(gen_random_uuid(),'vault');
 raise exception 'Independent run accepted';
 exception when check_violation then null; end;
 insert into occivo_intelligence.secondary_candidates(opportunity_id,run_id) values(p,r);
 begin
 insert into occivo_intelligence.secondary_candidates(opportunity_id,run_id) values(p,r);
 raise exception 'Duplicate accepted';
 exception when unique_violation then null; end;
 insert into occivo_intelligence.secondary_assessments(opportunity_id,run_id,version,rejection_reasons,status,categories,contribution_aed) values(p,r,1,array['mass_market'],'secondary_review',array['bulk'],20) returning id into a;
 begin
 insert into occivo_intelligence.secondary_assessments(opportunity_id,run_id,version,rejection_reasons,status,discovery_credits) values(p,r,2,array['mass_market'],'pending_evidence',1);
 raise exception 'Extra credits accepted';
 exception when check_violation then null; end;
 begin
 insert into occivo_intelligence.secondary_assessments(opportunity_id,run_id,version,rejection_reasons,status,categories,contribution_aed) values(p,r,2,array['mass_market'],'secondary_review',array['bulk'],-1);
 raise exception 'Loss accepted';
 exception when check_violation then null; end;
 insert into occivo_intelligence.sources(id,canonical_origin) values(s,'fixture');
 insert into occivo_intelligence.evidence(opportunity_id,source_id,source_url,measurement,observed_at,expires_at,retention_allowed,metric) values(q,s,'https://example.com','observed',now(),now()+interval '1 day',true,'fixture') returning id into e;
 begin
 insert into occivo_intelligence.secondary_assessment_evidence values(a,p,e);
 raise exception 'Foreign evidence accepted';
 exception when foreign_key_violation then null; end;
end $$;
rollback;
