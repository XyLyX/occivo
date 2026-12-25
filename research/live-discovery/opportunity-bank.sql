-- Development-only PostgreSQL extension; apply after storage.sql in isolated CI.
begin;
create table occivo_intelligence.discovery_runs (
 id uuid primary key, created_at timestamptz not null default now(),
 owner text not null check(owner='occivo')
);
create table occivo_intelligence.secondary_candidates (
 opportunity_id uuid primary key references occivo_intelligence.opportunities(id),
 run_id uuid not null references occivo_intelligence.discovery_runs(id),
 created_at timestamptz not null default now(),
 unique(opportunity_id,run_id)
);
create table occivo_intelligence.secondary_assessments (
 id uuid primary key default gen_random_uuid(),
 opportunity_id uuid not null, run_id uuid not null,
 version integer not null check(version>0),
 rejection_reasons text[] not null check(cardinality(rejection_reasons)>0 and rejection_reasons <@ array['mass_market','insufficient_exclusivity','incompatible_moq','incompatible_presentation']::text[] and array_position(rejection_reasons,null) is null),
 status text not null check(status in ('pending_evidence','secondary_review','blocked','archived')),
 categories text[] not null default '{}' check(categories <@ array['bulk','hdlp','limited','clearance','direct','corporate']::text[] and array_position(categories,null) is null),
 contribution_aed numeric,
 discovery_credits integer not null default 0 check(discovery_credits=0),
 created_at timestamptz not null default now(),
 foreign key(opportunity_id,run_id) references occivo_intelligence.secondary_candidates(opportunity_id,run_id),
 unique(opportunity_id,version), unique(id,opportunity_id),
 check(status<>'secondary_review' or (contribution_aed is not null and contribution_aed>0 and cardinality(categories)>0))
);
create table occivo_intelligence.secondary_assessment_evidence (
 assessment_id uuid not null, opportunity_id uuid not null, evidence_id uuid not null,
 primary key(assessment_id,evidence_id),
 foreign key(assessment_id,opportunity_id) references occivo_intelligence.secondary_assessments(id,opportunity_id),
 foreign key(evidence_id,opportunity_id) references occivo_intelligence.evidence(id,opportunity_id)
);
alter table occivo_intelligence.discovery_runs enable row level security;
alter table occivo_intelligence.secondary_candidates enable row level security;
alter table occivo_intelligence.secondary_assessments enable row level security;
alter table occivo_intelligence.secondary_assessment_evidence enable row level security;
revoke all on all tables in schema occivo_intelligence from public,anon,authenticated;
commit;
