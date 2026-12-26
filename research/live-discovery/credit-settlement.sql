alter table occivo_intelligence.credit_reservations add column settlement_status text not null default 'reserved' check(settlement_status in ('reserved','uncertain','confirmed'));
alter table occivo_intelligence.credit_reservations add column charged bigint check(charged>=0 and charged<=credits);
alter table occivo_intelligence.credit_reservations add constraint settlement_charge_check check((settlement_status='confirmed')=(charged is not null));
create function occivo_intelligence.settle_credit(p_request uuid,p_status text,p_charged bigint)
returns boolean language plpgsql security invoker set search_path='' as $$
declare r occivo_intelligence.credit_reservations%rowtype;
begin
 select * into strict r from occivo_intelligence.credit_reservations where request_id=p_request for update;
 if p_status is null or p_status not in ('uncertain','confirmed') then raise exception 'Invalid settlement'; end if;
 if p_status='uncertain' and p_charged is not null then raise exception 'Unknown charge must remain null'; end if;
 if p_status='confirmed' and (p_charged is null or p_charged<0 or p_charged>r.credits) then raise exception 'Charge outside reservation; manual reconciliation required'; end if;
 if r.settlement_status='confirmed' then
 if p_status='confirmed' and p_charged=r.charged then return false; end if;
 raise exception 'Already settled';
 end if;
 if p_status='uncertain' then
 update occivo_intelligence.credit_reservations set settlement_status='uncertain' where request_id=p_request;
 return true;
 end if;
 update occivo_intelligence.credit_budget set available=available+r.credits-p_charged where provider=r.provider;
 update occivo_intelligence.credit_reservations set settlement_status='confirmed',charged=p_charged where request_id=p_request;
 return true;
end $$;
revoke all on function occivo_intelligence.settle_credit(uuid,text,bigint) from public,anon,authenticated;
