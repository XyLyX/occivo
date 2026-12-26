create function public.intelligence_summary() returns jsonb language sql stable security invoker set search_path='' as $$ select jsonb_build_object('discoveryRuns',(select count(*) from occivo_intelligence.discovery_runs),'opportunities',(select count(*) from occivo_intelligence.opportunities),'creditBalance',(select available from occivo_intelligence.credit_budget where provider='nexscope')) $$;
revoke all on function public.intelligence_summary() from public,anon,authenticated;
grant execute on function public.intelligence_summary() to service_role;
grant usage on schema occivo_intelligence to service_role;
grant select on occivo_intelligence.discovery_runs,occivo_intelligence.opportunities,occivo_intelligence.credit_budget to service_role;