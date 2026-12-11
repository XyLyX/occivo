-- OCCIVO supplier hardening. Review and apply after foundation, OCCIVO database only.
begin;
-- Operators must have Supabase Auth aal2; browser-side checks are not authorization.
create or replace function occivo_supplier.is_operator() returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null
 and coalesce(auth.jwt()->>'aal','')='aal2'
 and exists(select 1 from occivo_supplier.operators where user_id=auth.uid());
$$;
-- Operator audit records are inserted through a SECURITY DEFINER RPC only.
create or replace function public.occivo_review_supplier(
 target_supplier uuid, target_product uuid, next_status text, note text, publish_gift boolean default false
) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid;
begin
 if not occivo_supplier.is_operator() then raise exception 'Verified operator MFA required'; end if;
 if next_status not in ('under_review','needs_information','approved','declined') then raise exception 'Invalid review decision'; end if;
 if length(btrim(note))<1 or length(note)>5000 then raise exception 'Review message required'; end if;
 if target_product is null then
   update public.occivo_suppliers set status=next_status where id=target_supplier;
   if not found then raise exception 'Supplier not found'; end if;
 else
   select supplier_id into owner_id from public.occivo_supplier_products where id=target_product for update;
   if owner_id is null or owner_id<>target_supplier then raise exception 'Product not found for supplier'; end if;
   if publish_gift and next_status<>'approved' then raise exception 'Only approved products can be gift eligible'; end if;
   update public.occivo_supplier_products set status=next_status,gift_eligible=(next_status='approved' and publish_gift)
   where id=target_product;
 end if;
 insert into public.occivo_supplier_reviews(supplier_id,product_id,decision,message,reviewer_id)
 values(target_supplier,target_product,next_status,note,auth.uid());
end $$;
revoke all on function public.occivo_review_supplier(uuid,uuid,text,text,boolean) from public,anon;
grant execute on function public.occivo_review_supplier(uuid,uuid,text,text,boolean) to authenticated;
-- Private object storage; signed URLs must be issued by an authorized server endpoint.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('occivo-supplier-images','occivo-supplier-images',false,10485760,
array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
create policy occivo_supplier_image_read on storage.objects for select to authenticated
 using(bucket_id='occivo-supplier-images'
   and (split_part(name,'/',1)=(select auth.uid())::text or occivo_supplier.is_operator()));
create policy occivo_supplier_image_upload on storage.objects for insert to authenticated
 with check(bucket_id='occivo-supplier-images'
   and split_part(name,'/',1)=(select auth.uid())::text
   and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}/[1-5]\\.(jpg|jpeg|png|webp)$')
   and exists(select 1 from public.occivo_supplier_products p
       where p.id::text=split_part(name,'/',2)
       and p.supplier_id=(select auth.uid()) and p.status in ('draft','needs_information')));
-- No update or delete policies: immutable submitted assets, operator-managed cleanup later.
commit;
