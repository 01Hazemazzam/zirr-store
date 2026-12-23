-- Roles, triggers, grants and row level security.
create or replace function private.has_role(p_role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()) and role = p_role);
$$;
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$ select private.has_role('admin'); $$;
create or replace function private.is_staff() returns boolean language sql stable security definer set search_path = '' as $$ select private.has_role('admin') or private.has_role('demo_admin'); $$;
-- True when this user may read a row that is, or is not, demo data.
create or replace function private.can_read_row(p_is_demo boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('admin') or (p_is_demo and private.has_role('demo_admin'));
$$;
create or replace function private.can_read_order(p_order uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.orders o where o.id = p_order and (o.user_id = (select auth.uid()) or private.can_read_row(o.is_demo)));
$$;
grant usage on schema private to anon, authenticated, service_role;
revoke all on all functions in schema private from public;
grant execute on function private.has_role(public.app_role), private.is_admin(), private.is_staff(), private.can_read_row(boolean), private.can_read_order(uuid) to anon, authenticated, service_role;

create or replace function private.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['profiles','categories','products','product_variants','inventory','addresses','coupons','carts','orders','payments','conversations','store_settings'] loop
    execute format('create trigger touch before update on public.%I for each row execute function private.touch_updated_at()', t);
  end loop; end $$;

create or replace function private.product_search_text() returns trigger language plpgsql set search_path = '' as $$
begin
  new.search_text = public.normalize_text(concat_ws(' ', new.name_ar, new.name_en, new.tagline_ar, new.tagline_en, new.attributes->>'keywords',
    (select concat_ws(' ', c.name_ar, c.name_en, c.slug) from public.categories c where c.id = new.category_id)));
  return new;
end $$;
create trigger search_text before insert or update of name_ar, name_en, tagline_ar, tagline_en, attributes, category_id on public.products
  for each row execute function private.product_search_text();

create or replace function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, full_name, locale)
  values (new.id, nullif(left(new.raw_user_meta_data->>'full_name', 120), ''), case when new.raw_user_meta_data->>'locale' = 'en' then 'en' else 'ar' end);
  insert into public.user_roles(user_id, role) values (new.id, 'customer');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

create or replace function private.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end; n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end; d jsonb; r jsonb := coalesce(n, o);
begin
  if (select auth.uid()) is null then return coalesce(new, old); end if;   -- seeds and system jobs
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(e.key, jsonb_build_object('from', o->e.key, 'to', e.value)), '{}') into d
    from jsonb_each(n) e where e.value is distinct from o->e.key and e.key not in ('updated_at','search_text','sold_count');
    if d = '{}' then return new; end if;
  else d := r - 'search_text'; end if;
  insert into public.audit_log(actor, action, entity, entity_id, changes)
  values ((select auth.uid()), lower(tg_op), tg_table_name, coalesce(r->>'id', r->>'variant_id', r->>'key', ''), d);
  return coalesce(new, old);
end $$;
do $$ declare t text; begin
  foreach t in array array['categories','products','product_images','product_variants','inventory','product_cost_history','coupons','store_settings','user_roles'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function private.audit()', t);
  end loop; end $$;

-- Start from nothing, then grant only what each role needs.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on function public.normalize_text(text) to anon, authenticated, service_role;

grant select on public.categories, public.products, public.product_images, public.product_variants, public.store_settings, public.reviews to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_images, public.product_variants, public.coupons, public.store_settings to authenticated;
grant select on public.coupons, public.inventory, public.product_cost_history, public.inventory_movements, public.audit_log, public.customer_events to authenticated;
grant insert on public.product_cost_history to authenticated;
grant update (low_stock_threshold) on public.inventory to authenticated;
grant select on public.profiles, public.user_roles, public.addresses, public.wishlists, public.wishlist_items, public.conversations, public.messages to authenticated;
grant update (full_name, phone, locale) on public.profiles to authenticated;
grant insert, update, delete on public.addresses to authenticated;
grant insert on public.wishlists to authenticated;
grant insert, delete on public.wishlist_items to authenticated;
grant select on public.orders, public.order_items, public.order_item_costs, public.order_events, public.payments, public.refunds to authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop execute format('alter table public.%I enable row level security', t); end loop; end $$;
alter table private.rate_limits enable row level security;

-- Catalog: public reads active rows, staff read all, admin writes.
create policy read_all on public.categories for select to anon, authenticated using (true);
create policy read_active on public.products for select to anon, authenticated using (is_active or (select private.is_staff()));
create policy read_visible on public.product_images for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id));
create policy read_visible on public.product_variants for select to anon, authenticated using ((is_active or (select private.is_staff())) and exists (select 1 from public.products p where p.id = product_id));
create policy read_public on public.store_settings for select to anon, authenticated using (is_public or (select private.is_staff()));
create policy read_approved on public.reviews for select to anon, authenticated using (is_approved or user_id = (select auth.uid()) or (select private.is_admin()));
do $$ declare t text; begin
  foreach t in array array['categories','products','product_images','product_variants','coupons','store_settings'] loop
    execute format('create policy admin_insert on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy admin_update on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy admin_delete on public.%I for delete to authenticated using ((select private.is_admin()))', t);
  end loop; end $$;
create policy staff_read on public.coupons for select to authenticated using ((select private.is_staff()));
create policy staff_read on public.inventory for select to authenticated using ((select private.is_staff()));
create policy admin_update on public.inventory for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy staff_read on public.product_cost_history for select to authenticated using ((select private.is_staff()));
create policy admin_insert on public.product_cost_history for insert to authenticated with check ((select private.is_admin()));
create policy staff_read on public.inventory_movements for select to authenticated
  using ((select private.is_admin()) or ((select private.is_staff()) and (order_id is null or private.can_read_order(order_id))));
create policy admin_read on public.audit_log for select to authenticated using ((select private.is_admin()));
create policy staff_read on public.customer_events for select to authenticated using (private.can_read_row(is_demo));

-- People see their own rows. Staff see customers within their demo scope.
create policy own_or_staff on public.profiles for select to authenticated using (id = (select auth.uid()) or private.can_read_row(is_demo));
create policy own_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy own_read on public.user_roles for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy own_all on public.addresses for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_read on public.wishlists for select to authenticated using (user_id = (select auth.uid()));
create policy own_insert on public.wishlists for insert to authenticated with check (user_id = (select auth.uid()));
create policy own_all on public.wishlist_items for all to authenticated
  using (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = (select auth.uid())))
  with check (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = (select auth.uid())));
create policy own_read on public.conversations for select to authenticated using (user_id = (select auth.uid()));
create policy own_read on public.messages for select to authenticated using (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));

-- Orders: read only. Every write goes through a function.
create policy own_or_staff on public.orders for select to authenticated using (user_id = (select auth.uid()) or private.can_read_row(is_demo));
create policy via_order on public.order_items for select to authenticated using (private.can_read_order(order_id));
create policy via_order on public.order_events for select to authenticated using (private.can_read_order(order_id));
create policy via_order on public.payments for select to authenticated using (private.can_read_order(order_id));
create policy via_order on public.refunds for select to authenticated using (private.can_read_order(order_id));
create policy staff_read on public.order_item_costs for select to authenticated
  using ((select private.is_staff()) and exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id where i.id = order_item_id and private.can_read_row(o.is_demo)));
-- carts, cart_items and rate_limits have no policy: only the server's secret key reaches them.

-- What shoppers may know about stock: never the exact count above 10.
create view public.variant_availability with (security_barrier = true) as
  select i.variant_id, i.quantity > 0 as in_stock, i.quantity between 1 and i.low_stock_threshold as is_low, least(i.quantity, 10) as max_quantity
  from public.inventory i join public.product_variants v on v.id = i.variant_id join public.products p on p.id = v.product_id
  where v.is_active and p.is_active;
revoke all on public.variant_availability from anon, authenticated;
grant select on public.variant_availability to anon, authenticated, service_role;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/webp','image/avif','image/jpeg','image/png']) on conflict (id) do nothing;
create policy admin_upload on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and (select private.is_admin()));
create policy admin_change on storage.objects for update to authenticated using (bucket_id = 'product-images' and (select private.is_admin()));
create policy admin_remove on storage.objects for delete to authenticated using (bucket_id = 'product-images' and (select private.is_admin()));
create policy admin_list on storage.objects for select to authenticated using (bucket_id = 'product-images' and (select private.is_admin()));
