-- OCCIVO supplier hardening: block supplier-controlled retail pricing and self-review.
begin;
create or replace function occivo_supplier.guard_commercial_fields()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    if new.retail_price is not null then
      raise exception 'Retail pricing is reserved for OCCIVO';
    end if;
  elsif not occivo_supplier.is_operator() then
    if new.retail_price is distinct from old.retail_price then
      raise exception 'Retail pricing is reserved for OCCIVO';
    end if;
  end if;
  return new;
end $$;
create trigger occivo_guard_commercial_fields
before insert or update on public.occivo_supplier_products
for each row execute function occivo_supplier.guard_commercial_fields();

create or replace function public.occivo_review_supplier(
 target_supplier uuid, target_product uuid, next_status text, note text, publish_gift boolean default false
) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid; prior_status text;
begin
 if not occivo_supplier.is_operator() then raise exception 'Verified operator MFA required'; end if;
 if target_supplier=auth.uid() then raise exception 'Self-review is prohibited'; end if;
 if next_status not in ('under_review','needs_information','approved','declined') then raise exception 'Invalid review decision'; end if;
 if note is null or length(btrim(note))<1 or length(note)>5000 then raise exception 'Review message required'; end if;
 if target_product is null then
   select status into prior_status from public.occivo_suppliers where id=target_supplier for update;
   if prior_status is null then raise exception 'Supplier not found'; end if;
   if prior_status not in ('submitted','under_review','needs_information') then raise exception 'Supplier is not pending review'; end if;
   update public.occivo_suppliers set status=next_status where id=target_supplier;
 else
   select supplier_id,status into owner_id,prior_status from public.occivo_supplier_products where id=target_product for update;
   if owner_id is null or owner_id<>target_supplier then raise exception 'Product not found for supplier'; end if;
   if prior_status not in ('submitted','under_review','needs_information') then raise exception 'Product is not pending review'; end if;
   if publish_gift and next_status<>'approved' then raise exception 'Only approved products can be gift eligible'; end if;
   update public.occivo_supplier_products set status=next_status,gift_eligible=(next_status='approved' and publish_gift)
   where id=target_product;
 end if;
 insert into public.occivo_supplier_reviews(supplier_id,product_id,decision,message,reviewer_id)
 values(target_supplier,target_product,next_status,note,auth.uid());
end $$;
revoke all on function public.occivo_review_supplier(uuid,uuid,text,text,boolean) from public,anon;
grant execute on function public.occivo_review_supplier(uuid,uuid,text,text,boolean) to authenticated;
commit;