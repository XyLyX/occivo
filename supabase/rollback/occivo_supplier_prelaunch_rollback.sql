-- OCCIVO supplier-only rollback (PRE-LAUNCH ONLY).
-- CAUTION: destructive to supplier submissions and supplier images metadata.
-- Never execute after real supplier onboarding without first exporting the data.
-- This does not revert existing OCCIVO concierge, Atelier Neuf, or supplier-bank data.
begin;
drop policy if exists occivo_supplier_image_upload on storage.objects;
drop policy if exists occivo_supplier_image_read on storage.objects;
drop function if exists public.occivo_review_supplier(uuid,uuid,text,text,boolean);
drop table if exists public.occivo_supplier_reviews;
drop table if exists public.occivo_supplier_products;
drop table if exists public.occivo_suppliers;
drop table if exists occivo_supplier.operators;
drop function if exists occivo_supplier.guard_product();
drop function if exists occivo_supplier.guard_supplier();
drop function if exists occivo_supplier.is_operator();
drop schema if exists occivo_supplier;
-- Intentionally leave storage bucket and objects untouched to avoid destroying files.
commit;
