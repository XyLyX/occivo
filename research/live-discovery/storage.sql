-- Development-only SQL prototype; not a production migration.
begin;
create schema occivo_intelligence;
revoke all on schema occivo_intelligence from public, anon, authenticated;
create table occivo_intelligence.opportunities (
 id uuid primary key default gen_random_uuid(),
 division text not null check (division in ('ai','curated')),
 market text not null check (market in ('AE','IN')),
 title text not null,
 created_at timestamptz not null default now()
);
create table occivo_intelligence.sources (
 id uuid primary key default gen_random_uuid(),
 canonical_origin text not null unique check (canonical_origin=lower(trim(canonical_origin)) and length(canonical_origin)>0)
);
create table occivo_intelligence.evidence (
 id uuid primary key default gen_random_uuid(),
 opportunity_id uuid not null references occivo_intelligence.opportunities(id),
 source_id uuid not null references occivo_intelligence.sources(id),
 source_url text not null check (source_url like 'https://%'),
 measurement text not null check (measurement in ('observed','estimated','self-reported','inferred')),
 verification text not null default 'unverified' check (verification in ('unverified','verified','contradictory','partially_verified')),
 observed_at timestamptz not null,
 expires_at timestamptz not null check (expires_at>observed_at),
 retention_allowed boolean not null check (retention_allowed),
 metric text not null,
 unique(id,opportunity_id)
);
create table occivo_intelligence.credit_budget (
 provider text primary key,
 available bigint not null check (available>=0)
);
create table occivo_intelligence.credit_reservations (
 request_id uuid primary key,
 provider text not null references occivo_intelligence.credit_budget(provider),
 credits bigint not null check (credits>0),
 operation text not null,
 created_at timestamptz not null default now()
);
create function occivo_intelligence.reserve_credit(p_request uuid,p_provider text,p_credits bigint,p_operation text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_credits is null or p_credits<=0 then raise exception 'Invalid credits'; end if;
 insert into occivo_intelligence.credit_reservations(request_id,provider,credits,operation)
 values(p_request,p_provider,p_credits,p_operation) on conflict(request_id) do nothing;
 if not found then return false; end if;
 update occivo_intelligence.credit_budget set available=available-p_credits where provider=p_provider and available>=p_credits;
 if not found then raise exception 'Insufficient credits'; end if;
 return true;
end $$;
alter table occivo_intelligence.opportunities enable row level security;
alter table occivo_intelligence.sources enable row level security;
alter table occivo_intelligence.evidence enable row level security;
alter table occivo_intelligence.credit_budget enable row level security;
alter table occivo_intelligence.credit_reservations enable row level security;
revoke all on all tables in schema occivo_intelligence from public, anon, authenticated;
revoke all on all functions in schema occivo_intelligence from public, anon, authenticated;
commit;
