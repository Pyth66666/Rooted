-- The 5 December 2026 catalogue records retailer-published snapshots, not hand-reviewed
-- formulations. Allow that status and expose it alongside reviewed records. Apply after
-- 202609230002_shampoo_catalogue.sql and before seeding seed_shampoos.sql.
begin;
alter table public.catalogue_formulations drop constraint if exists catalogue_formulations_status_check;
alter table public.catalogue_formulations add constraint catalogue_formulations_status_check check (status in ('source-reviewed', 'retailer-listing', 'pending', 'withdrawn'));

drop policy if exists "read reviewed formulations" on public.catalogue_formulations;
drop policy if exists "read reviewed products" on public.catalogue_products;
drop policy if exists "read reviewed listings" on public.catalogue_listings;

create policy "read published formulations" on public.catalogue_formulations for select to anon, authenticated using (status in ('source-reviewed', 'retailer-listing'));
create policy "read published products" on public.catalogue_products for select to anon, authenticated using (exists (select 1 from public.catalogue_formulations f where f.product_id = catalogue_products.id and f.status in ('source-reviewed', 'retailer-listing')));
create policy "read published listings" on public.catalogue_listings for select to anon, authenticated using (exists (select 1 from public.catalogue_formulations f where f.id = catalogue_listings.formulation_id and f.status in ('source-reviewed', 'retailer-listing')));
commit;
