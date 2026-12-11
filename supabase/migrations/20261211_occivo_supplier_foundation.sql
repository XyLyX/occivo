-- OCCIVO supplier foundation, adapted from Zarbaft's reviewed partner workflow.
-- Run ONLY against OCCIVO's dedicated Supabase project after review.
-- No payment, public catalogue, or cross-project access is created.
begin;
create schema if not exists occivo_supplier;
revoke all on schema occivo_supplier from public, anon;
create table if not exists public.occivo_suppliers (
 id uuid primary key references auth.users(id) on delete cascade,
 business_name text not null check (length(trim(business_name)) between 2 and 150),
 contact_name text not null check (length(trim(contact_name)) between 2 and 120),
 contact_email text not null check (length(contact_email) between 5 and 254),
 country text not null check (length(trim(country)) between 2 and 100),
 website text not null default '',
 business_description text not null check (length(trim(business_description)) between 20 and 5000),
 supplier_type text not null check (supplier_type in ('gift_brand','artisan','packaging','fulfilment','fashion_label','other')),
 status text not null default 'submitted' check (status in ('submitted','under_review','needs_information','approved','declined')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.occivo_supplier_products (
 id uuid primary key default gen_random_uuid(),
 supplier_id uuid not null references public.occivo_suppliers(id) on delete cascade,
 sku text not null check (length(trim(sku)) between 1 and 100),
 title text not null check (length(trim(title)) between 3 and 180),
 description text not null check (length(trim(description)) between 15 and 5000),
 category text not null check (length(trim(category)) between 2 and 120),
 currency text not null default 'AED' check (currency ~ '^[A-Z]{3}$'),
 supplier_price numeric(14,2) not null check (supplier_price > 0),
 retail_price numeric(14,2) check (retail_price > 0),
 lead_time_days integer not null check (lead_time_days between 0 and 365),
 delivery_countries text[] not null default '{}',
 occasions text[] not null default '{}',
 recipient_types text[] not null default '{}',
 personalization_available boolean not null default false,
 gift_packaging_available boolean not null default false,
 packaging_details text not null default '',
 image_urls text[] not null default '{}',
 image_rights_confirmed boolean not null default false,
 status text not null default 'draft' check (status in ('draft','submitted','under_review','needs_information','approved','declined')),
 gift_eligible boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(supplier_id,sku),
 check(cardinality(image_urls) <= 5),
 check(cardinality(delivery_countries) <= 50),
 check(cardinality(occasions) <= 30),
 check(cardinality(recipient_types) <= 30),
 check(length(packaging_details) <= 2000)
);
create table if not exists public.occivo_supplier_reviews (
 id uuid primary key default gen_random_uuid(),
 supplier_id uuid not null references public.occivo_suppliers(id) on delete cascade,
 product_id uuid references public.occivo_supplier_products(id) on delete cascade,
 decision text not null check(decision in ('under_review','needs_information','approved','declined')),
 message text not null check(length(trim(message)) between 1 and 5000),
 reviewer_id uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table if not exists occivo_supplier.operators (
 user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on occivo_supplier.operators from public,anon,authenticated;
create or replace function occivo_supplier.is_operator() returns boolean
 language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists
 (select 1 from occivo_supplier.operators where user_id=auth.uid());
 $$;
revoke all on function occivo_supplier.is_operator() from public,anon;
grant usage on schema occivo_supplier to authenticated;
grant execute on function occivo_supplier.is_operator() to authenticated;
alter table public.occivo_suppliers enable row level security;
alter table public.occivo_supplier_products enable row level security;
alter table public.occivo_supplier_reviews enable row level security;
alter table occivo_supplier.operators enable row level security;
revoke all on public.occivo_suppliers,public.occivo_supplier_products,public.occivo_supplier_reviews from anon,authenticated;
grant select,insert,update on public.occivo_suppliers to authenticated;
grant select,insert,update,delete on public.occivo_supplier_products to authenticated;
grant select on public.occivo_supplier_reviews to authenticated;
create policy supplier_self_read on public.occivo_suppliers for select to authenticated
 using(id=(select auth.uid()) or occivo_supplier.is_operator());
create policy supplier_self_create on public.occivo_suppliers for insert to authenticated
 with check(id=(select auth.uid()) and status='submitted');
create policy supplier_self_update on public.occivo_suppliers for update to authenticated
 using(id=(select auth.uid()) or occivo_supplier.is_operator())
 with check(id=(select auth.uid()) or occivo_supplier.is_operator());
create policy product_self_read on public.occivo_supplier_products for select to authenticated
 using(supplier_id=(select auth.uid()) or occivo_supplier.is_operator());
create policy product_self_create on public.occivo_supplier_products for insert to authenticated
 with check(supplier_id=(select auth.uid()) and status='draft' and gift_eligible=false);
create policy product_self_update on public.occivo_supplier_products for update to authenticated
 using(supplier_id=(select auth.uid()) or occivo_supplier.is_operator())
 with check(supplier_id=(select auth.uid()) or occivo_supplier.is_operator());
create policy product_self_delete on public.occivo_supplier_products for delete to authenticated
 using(supplier_id=(select auth.uid()) and status='draft');
create policy review_self_read on public.occivo_supplier_reviews for select to authenticated
 using(supplier_id=(select auth.uid()) or occivo_supplier.is_operator());
-- Triggers enforce status transitions and immutable supplier ownership even if a client submits extra fields.
create or replace function occivo_supplier.guard_supplier() returns trigger
 language plpgsql security definer set search_path='' as $$
 begin
 if tg_op='INSERT' then
   if new.id<>auth.uid() or new.status<>'submitted' then raise exception 'Invalid supplier submission'; end if;
 else
   if new.id<>old.id or new.created_at<>old.created_at then raise exception 'Supplier ownership is immutable'; end if;
   if not occivo_supplier.is_operator() then
     if old.id<>auth.uid() or old.status<>'needs_information' or new.status<>'submitted' then
       raise exception 'Supplier introduction is locked for review';
     end if;
   end if;
 end if;
 new.updated_at=now();return new;
 end $$;
create trigger occivo_guard_supplier before insert or update on public.occivo_suppliers
 for each row execute function occivo_supplier.guard_supplier();
create or replace function occivo_supplier.guard_product() returns trigger
 language plpgsql security definer set search_path='' as $$
 declare n integer;
 begin
 if tg_op='DELETE' then
   if old.supplier_id<>auth.uid() or old.status<>'draft' then raise exception 'Only own drafts may be deleted'; end if;
   return old;
 end if;
 if tg_op='INSERT' then
   if new.supplier_id<>auth.uid() or new.status<>'draft' or new.gift_eligible then raise exception 'Invalid product draft'; end if;
   perform pg_advisory_xact_lock(hashtextextended(new.supplier_id::text,0));
   select count(*) into n from public.occivo_supplier_products where supplier_id=new.supplier_id;
   if n>=5 then raise exception 'Initial selection is limited to five products'; end if;
 else
   if new.id<>old.id or new.supplier_id<>old.supplier_id or new.created_at<>old.created_at then
     raise exception 'Product ownership cannot change';
   end if;
   if not occivo_supplier.is_operator() then
     if old.supplier_id<>auth.uid() or old.status not in ('draft','needs_information')
       or (old.status='draft' and new.status not in ('draft','submitted'))
       or (old.status='needs_information' and new.status not in ('needs_information','submitted'))
       or new.gift_eligible<>old.gift_eligible then
       raise exception 'Product locked for review';
     end if;
   end if;
 end if;
 if new.status<>'draft' and (not new.image_rights_confirmed or cardinality(new.image_urls)<1) then
   raise exception 'Product submission requires authorised imagery';
 end if;
 -- A path string alone does not prove the image was uploaded to private storage.
 if new.status in ('submitted','under_review','approved') and exists (
   select 1 from unnest(new.image_urls) image_path
   where not exists(select 1 from storage.objects o
     where o.bucket_id='occivo-supplier-images' and o.name=image_path)
 ) then raise exception 'Upload each image before submitting'; end if;
 if new.status='approved' and not exists(select 1 from public.occivo_suppliers
     where id=new.supplier_id and status='approved') then
   raise exception 'Supplier must be approved first';
 end if;
 if new.gift_eligible and (new.status<>'approved' or not occivo_supplier.is_operator()) then
   raise exception 'Gift eligibility requires operator approval';
 end if;
 -- Prevent any supplier from injecting external URLs or another supplier's image paths.
 if exists (select 1 from unnest(new.image_urls) u
            where u !~ ('^' || new.supplier_id::text || '/' || new.id::text || '/[1-5]\\.(jpg|jpeg|png|webp) before insert or update or delete on public.occivo_supplier_products
 for each row execute function occivo_supplier.guard_product();
-- No public read policies, no payment capability, and no direct partner approval rights.
commit;
)) then
   raise exception 'Use only your private supplier image paths';
 end if;
 new.updated_at=now();return new;
 end $;
create trigger occivo_guard_product before insert or update or delete on public.occivo_supplier_products
 for each row execute function occivo_supplier.guard_product();
-- No public read policies, no payment capability, and no direct partner approval rights.
commit;
