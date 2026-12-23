-- Cart, coupon, order and stock functions. Only these may change orders or stock.
create or replace function private.setting(p_key text, p_default jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select value from public.store_settings where key = p_key), p_default);
$$;

create or replace function private.delivery_fee(p_method public.delivery_method, p_net numeric) returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare s jsonb := private.setting('delivery', '{"standard":75,"express":150,"free_from":5000}');
begin
  if p_method = 'express' then return (s->>'express')::numeric; end if;
  if p_net >= (s->>'free_from')::numeric then return 0; end if;
  return (s->>'standard')::numeric;
end $$;

-- Returns {ok, code, discount, coupon_id} or {ok:false, error}.
create or replace function private.check_coupon(p_code text, p_subtotal numeric, p_user uuid, p_phone text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.coupons; d numeric; n int;
begin
  select * into c from public.coupons where code = upper(trim(p_code));
  if not found or not c.is_active then return jsonb_build_object('ok', false, 'error', 'coupon_invalid'); end if;
  if c.starts_at > now() then return jsonb_build_object('ok', false, 'error', 'coupon_invalid'); end if;
  if c.ends_at <= now() then return jsonb_build_object('ok', false, 'error', 'coupon_expired'); end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then return jsonb_build_object('ok', false, 'error', 'coupon_used_up'); end if;
  if p_subtotal < c.min_order then return jsonb_build_object('ok', false, 'error', 'coupon_min_order', 'min_order', c.min_order); end if;
  if c.per_customer_limit is not null and (p_user is not null or p_phone is not null) then
    select count(*) into n from public.orders o where o.coupon_id = c.id and o.status <> 'cancelled'
      and ((p_user is not null and o.user_id = p_user) or (p_phone is not null and o.phone = p_phone));
    if n >= c.per_customer_limit then return jsonb_build_object('ok', false, 'error', 'coupon_already_used'); end if;
  end if;
  d := case when c.type = 'percent' then round(p_subtotal * c.value / 100, 2) else c.value end;
  if c.max_discount is not null then d := least(d, c.max_discount); end if;
  return jsonb_build_object('ok', true, 'code', c.code, 'discount', least(d, p_subtotal), 'coupon_id', c.id);
end $$;

create or replace function private.normalize_phone(p text) returns text language sql immutable set search_path = '' as $$
  select case when x ~ '^01[0-9]{9}$' then '+2' || x when x ~ '^00[0-9]+$' then '+' || substr(x, 3) else x end
  from (select regexp_replace(translate(coalesce(p,''), '٠١٢٣٤٥٦٧٨٩', '0123456789'), '[^0-9+]', '', 'g') x) t;
$$;

-- Priced view of a cart. Prices always come from the variants table.
create or replace function public.cart_summary(p_token uuid, p_method public.delivery_method default 'standard') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.carts; lines jsonb; sub numeric; cp jsonb; disc numeric := 0; fee numeric; cnt int;
begin
  select * into c from public.carts where token = p_token;
  select coalesce(jsonb_agg(jsonb_build_object(
      'variant_id', v.id, 'product_id', p.id, 'slug', p.slug, 'sku', v.sku,
      'name_ar', p.name_ar, 'name_en', p.name_en, 'variant_ar', v.name_ar, 'variant_en', v.name_en,
      'image', (select path from public.product_images i where i.product_id = p.id order by i.sort limit 1),
      'price', v.price, 'compare_at_price', v.compare_at_price, 'quantity', ci.quantity,
      'available', case when v.is_active and p.is_active then least(inv.quantity, 10) else 0 end,
      'line_total', v.price * ci.quantity) order by ci.added_at, v.id), '[]'),
    coalesce(sum(v.price * ci.quantity), 0), coalesce(sum(ci.quantity), 0)
  into lines, sub, cnt
  from public.cart_items ci join public.product_variants v on v.id = ci.variant_id
    join public.products p on p.id = v.product_id join public.inventory inv on inv.variant_id = v.id
  where ci.cart_id = c.id;
  if c.coupon_code is not null and sub > 0 then
    cp := private.check_coupon(c.coupon_code, sub, c.user_id, null) - 'coupon_id';
    if (cp->>'ok')::boolean then disc := (cp->>'discount')::numeric; end if;
  end if;
  fee := case when cnt = 0 then 0 else private.delivery_fee(p_method, sub - disc) end;
  return jsonb_build_object('lines', lines, 'count', cnt, 'subtotal', sub, 'discount', disc, 'delivery_fee', fee, 'total', sub - disc + fee,
    'coupon', case when c.coupon_code is null then null else coalesce(cp, '{}'::jsonb) || jsonb_build_object('code', c.coupon_code) end);
end $$;

create or replace function public.cart_set_item(p_token uuid, p_variant uuid, p_quantity int, p_add boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cid uuid; av int; cur int := 0; want int;
begin
  select id into cid from public.carts where token = p_token for update;
  if cid is null then raise exception 'cart_not_found' using errcode = 'P0001'; end if;
  if p_quantity is null or p_quantity < 0 or p_quantity > 10 then raise exception 'bad_quantity' using errcode = 'P0001'; end if;
  if p_add then select quantity into cur from public.cart_items where cart_id = cid and variant_id = p_variant; end if;
  want := least(p_quantity + coalesce(cur, 0), 10);
  if want = 0 then delete from public.cart_items where cart_id = cid and variant_id = p_variant; return jsonb_build_object('ok', true, 'quantity', 0); end if;
  select i.quantity into av from public.inventory i join public.product_variants v on v.id = i.variant_id join public.products p on p.id = v.product_id
    where v.id = p_variant and v.is_active and p.is_active;
  if coalesce(av, 0) = 0 then return jsonb_build_object('ok', false, 'error', 'out_of_stock', 'available', 0); end if;
  insert into public.cart_items(cart_id, variant_id, quantity) values (cid, p_variant, least(want, av))
    on conflict (cart_id, variant_id) do update set quantity = excluded.quantity;
  update public.carts set updated_at = now() where id = cid;
  if want > av then return jsonb_build_object('ok', false, 'error', 'limited_stock', 'available', av, 'quantity', av); end if;
  return jsonb_build_object('ok', true, 'quantity', want);
end $$;

create or replace function public.cart_set_coupon(p_token uuid, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.carts; sub numeric; r jsonb;
begin
  select * into c from public.carts where token = p_token for update;
  if not found then raise exception 'cart_not_found' using errcode = 'P0001'; end if;
  if nullif(trim(p_code), '') is null then update public.carts set coupon_code = null where id = c.id; return jsonb_build_object('ok', true); end if;
  select coalesce(sum(v.price * ci.quantity), 0) into sub from public.cart_items ci join public.product_variants v on v.id = ci.variant_id where ci.cart_id = c.id;
  r := private.check_coupon(p_code, sub, c.user_id, null) - 'coupon_id';
  if (r->>'ok')::boolean then update public.carts set coupon_code = r->>'code' where id = c.id; end if;
  return r;
end $$;

-- Joins a guest cart to the signed-in customer's cart and returns the token to keep.
create or replace function public.cart_claim(p_token uuid, p_user uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g public.carts; m public.carts;
begin
  select * into m from public.carts where user_id = p_user for update;
  select * into g from public.carts where token = p_token for update;
  if g.id is null then
    if m.id is null then insert into public.carts(user_id) values (p_user) returning * into m; end if;
    return m.token;
  end if;
  if g.user_id = p_user then return g.token; end if;
  if g.user_id is not null then   -- somebody else's cart: never touch it
    if m.id is null then insert into public.carts(user_id) values (p_user) returning * into m; end if;
    return m.token;
  end if;
  if m.id is null then update public.carts set user_id = p_user where id = g.id; return g.token; end if;
  insert into public.cart_items(cart_id, variant_id, quantity) select m.id, variant_id, quantity from public.cart_items where cart_id = g.id
    on conflict (cart_id, variant_id) do update set quantity = greatest(public.cart_items.quantity, excluded.quantity);
  update public.carts set coupon_code = coalesce(coupon_code, g.coupon_code) where id = m.id;
  delete from public.carts where id = g.id;
  return m.token;
end $$;

-- One transaction: lock stock, re-price, check the coupon, write the order, take the stock, empty the cart.
create or replace function public.place_order(p_token uuid, p_user uuid, p_contact jsonb, p_method public.delivery_method, p_payment text,
  p_idempotency uuid, p_locale text, p_expected_total numeric) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.carts; o public.orders; r record; sub numeric := 0; disc numeric := 0; fee numeric; cp jsonb; cid uuid; ph text; problems jsonb := '[]';
  n int := 0; share numeric; given numeric := 0; k int := 0; item uuid;
begin
  if p_idempotency is null then raise exception 'idempotency_required' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_idempotency::text, 0));
  select * into o from public.orders where idempotency_key = p_idempotency;
  if found then
    if o.user_id is distinct from p_user then raise exception 'idempotency_conflict' using errcode = 'P0001'; end if;
    return jsonb_build_object('ok', true, 'id', o.id, 'number', o.number, 'access_token', o.access_token, 'total', o.total, 'replayed', true);
  end if;
  if p_payment <> 'cod' then return jsonb_build_object('ok', false, 'error', 'payment_unavailable'); end if;
  select * into c from public.carts where token = p_token for update;
  if not found or (c.user_id is not null and c.user_id is distinct from p_user) then return jsonb_build_object('ok', false, 'error', 'cart_empty'); end if;
  ph := private.normalize_phone(p_contact->>'phone');
  if ph !~ '^\+?[0-9]{8,15}$' or char_length(coalesce(trim(p_contact->>'full_name'), '')) < 2 or char_length(coalesce(trim(p_contact->>'governorate'), '')) < 2
     or char_length(coalesce(trim(p_contact->>'city'), '')) < 2 or char_length(coalesce(trim(p_contact->>'street'), '')) < 3 then
    return jsonb_build_object('ok', false, 'error', 'contact_invalid'); end if;

  -- Lock in a fixed order so two orders can never deadlock.
  perform 1 from public.inventory i join public.cart_items ci on ci.variant_id = i.variant_id where ci.cart_id = c.id order by i.variant_id for update of i;
  for r in select ci.quantity, i.quantity stock, v.price, v.is_active and p.is_active active, v.id, p.name_ar, p.name_en
    from public.cart_items ci join public.product_variants v on v.id = ci.variant_id join public.products p on p.id = v.product_id join public.inventory i on i.variant_id = v.id
    where ci.cart_id = c.id order by v.id loop
    n := n + 1; sub := sub + r.price * r.quantity;
    if not r.active or r.stock < r.quantity then
      problems := problems || jsonb_build_object('variant_id', r.id, 'name_ar', r.name_ar, 'name_en', r.name_en, 'available', case when r.active then r.stock else 0 end); end if;
  end loop;
  if n = 0 then return jsonb_build_object('ok', false, 'error', 'cart_empty'); end if;
  if jsonb_array_length(problems) > 0 then return jsonb_build_object('ok', false, 'error', 'stock_changed', 'items', problems); end if;

  if c.coupon_code is not null then
    perform 1 from public.coupons where code = c.coupon_code for update;
    cp := private.check_coupon(c.coupon_code, sub, p_user, ph);
    if not (cp->>'ok')::boolean then return cp; end if;
    disc := (cp->>'discount')::numeric; cid := (cp->>'coupon_id')::uuid;
  end if;
  fee := private.delivery_fee(p_method, sub - disc);
  if p_expected_total is not null and p_expected_total <> sub - disc + fee then
    return jsonb_build_object('ok', false, 'error', 'price_changed', 'total', sub - disc + fee); end if;

  insert into public.orders(idempotency_key, user_id, contact_name, phone, email, governorate, city, street, address_notes, delivery_method, payment_method,
      subtotal, discount, delivery_fee, total, coupon_id, coupon_code, locale)
    values (p_idempotency, p_user, left(trim(p_contact->>'full_name'), 120), ph, nullif(left(trim(p_contact->>'email'), 200), ''), left(trim(p_contact->>'governorate'), 60),
      left(trim(p_contact->>'city'), 80), left(trim(p_contact->>'street'), 240), left(coalesce(trim(p_contact->>'notes'), ''), 240), p_method, p_payment,
      sub, disc, fee, sub - disc + fee, cid, cp->>'code', case when p_locale = 'en' then 'en' else 'ar' end) returning * into o;
  for r in select ci.quantity, v.*, p.name_ar p_ar, p.name_en p_en, (select path from public.product_images i where i.product_id = p.id order by i.sort limit 1) img,
      (select h.unit_cost from public.product_cost_history h where h.variant_id = v.id and h.effective_from <= now() order by h.effective_from desc limit 1) cost
    from public.cart_items ci join public.product_variants v on v.id = ci.variant_id join public.products p on p.id = v.product_id where ci.cart_id = c.id order by v.id loop
    k := k + 1;
    share := case when k = n then disc - given else round(disc * r.price * r.quantity / sub, 2) end;  -- last line takes the rounding
    given := given + share;
    insert into public.order_items(order_id, product_id, variant_id, sku, name_ar, name_en, variant_ar, variant_en, image, unit_price, quantity, discount_share)
      values (o.id, r.product_id, r.id, r.sku, r.p_ar, r.p_en, r.name_ar, r.name_en, r.img, r.price, r.quantity, greatest(share, 0)) returning id into item;
    if r.cost is not null then insert into public.order_item_costs values (item, r.cost); end if;
    update public.inventory set quantity = quantity - r.quantity where variant_id = r.id;
    insert into public.inventory_movements(variant_id, delta, reason, order_id, actor) values (r.id, -r.quantity, 'order', o.id, p_user);
    update public.products set sold_count = sold_count + r.quantity where id = r.product_id;
  end loop;
  if cid is not null then update public.coupons set used_count = used_count + 1 where id = cid; end if;
  insert into public.payments(order_id, provider, amount) values (o.id, p_payment, o.total);
  insert into public.order_events(order_id, to_status, actor) values (o.id, 'pending', p_user);
  delete from public.cart_items where cart_id = c.id;
  update public.carts set coupon_code = null where id = c.id;
  return jsonb_build_object('ok', true, 'id', o.id, 'number', o.number, 'access_token', o.access_token, 'total', o.total, 'replayed', false);
end $$;

create or replace function private.return_stock(p_order uuid, p_reason public.stock_reason) returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  perform 1 from public.inventory i join public.order_items oi on oi.variant_id = i.variant_id where oi.order_id = p_order order by i.variant_id for update of i;
  for r in select variant_id, product_id, sum(quantity)::int q from public.order_items where order_id = p_order and variant_id is not null group by 1, 2 order by 1 loop
    update public.inventory set quantity = quantity + r.q where variant_id = r.variant_id;
    insert into public.inventory_movements(variant_id, delta, reason, order_id, actor) values (r.variant_id, r.q, p_reason, p_order, (select auth.uid()));
    update public.products set sold_count = greatest(sold_count - r.q, 0) where id = r.product_id;
  end loop;
end $$;

create or replace function public.allowed_next_status(p public.order_status) returns public.order_status[]
language sql immutable set search_path = '' as $$
  select case p when 'pending' then '{confirmed,cancelled}' when 'confirmed' then '{processing,cancelled}' when 'processing' then '{shipped,cancelled}'
    when 'shipped' then '{delivered,cancelled}' when 'delivered' then '{refunded}' else '{}' end::public.order_status[];
$$;

create or replace function public.admin_set_order_status(p_order uuid, p_to public.order_status, p_note text default '', p_restock boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  if not private.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'order_not_found'); end if;
  if not (p_to = any (public.allowed_next_status(o.status))) then return jsonb_build_object('ok', false, 'error', 'status_not_allowed', 'status', o.status); end if;
  update public.orders set status = p_to,
    confirmed_at = case when p_to = 'confirmed' then now() else confirmed_at end, shipped_at = case when p_to = 'shipped' then now() else shipped_at end,
    delivered_at = case when p_to = 'delivered' then now() else delivered_at end, cancelled_at = case when p_to = 'cancelled' then now() else cancelled_at end,
    refunded_at = case when p_to = 'refunded' then now() else refunded_at end where id = p_order;
  if p_to = 'delivered' then update public.payments set status = 'collected', collected_at = now() where order_id = p_order;   -- cash handed over at the door
  elsif p_to = 'cancelled' then
    perform private.return_stock(p_order, 'cancel');
    update public.payments set status = 'void' where order_id = p_order;
    if o.coupon_id is not null then update public.coupons set used_count = greatest(used_count - 1, 0) where id = o.coupon_id; end if;
  elsif p_to = 'refunded' then
    insert into public.refunds(order_id, amount, restocked, reason) values (p_order, o.subtotal - o.discount, p_restock, left(coalesce(p_note, ''), 500));
    update public.payments set status = 'refunded' where order_id = p_order;
    if p_restock then perform private.return_stock(p_order, 'refund'); end if;
  end if;
  insert into public.order_events(order_id, from_status, to_status, actor, note) values (p_order, o.status, p_to, (select auth.uid()), left(coalesce(p_note, ''), 500));
  insert into public.audit_log(actor, action, entity, entity_id, changes) values ((select auth.uid()), 'status', 'orders', p_order::text, jsonb_build_object('from', o.status, 'to', p_to));
  return jsonb_build_object('ok', true, 'status', p_to);
end $$;

create or replace function public.admin_adjust_stock(p_variant uuid, p_delta int, p_reason public.stock_reason, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare q int;
begin
  if not private.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_reason not in ('restock','correction','damage') or p_delta = 0 or abs(p_delta) > 10000 then return jsonb_build_object('ok', false, 'error', 'bad_adjustment'); end if;
  select quantity into q from public.inventory where variant_id = p_variant for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'variant_not_found'); end if;
  if q + p_delta < 0 then return jsonb_build_object('ok', false, 'error', 'below_zero', 'quantity', q); end if;
  update public.inventory set quantity = quantity + p_delta where variant_id = p_variant;
  insert into public.inventory_movements(variant_id, delta, reason, actor, note) values (p_variant, p_delta, p_reason, (select auth.uid()), left(coalesce(p_note, ''), 240));
  return jsonb_build_object('ok', true, 'quantity', q + p_delta);
end $$;

-- A customer may cancel only before the order is being prepared.
create or replace function public.cancel_my_order(p_order uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order and user_id = (select auth.uid()) for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'order_not_found'); end if;
  if o.status not in ('pending','confirmed') then return jsonb_build_object('ok', false, 'error', 'too_late_to_cancel'); end if;
  update public.orders set status = 'cancelled', cancelled_at = now() where id = o.id;
  perform private.return_stock(o.id, 'cancel');
  update public.payments set status = 'void' where order_id = o.id;
  if o.coupon_id is not null then update public.coupons set used_count = greatest(used_count - 1, 0) where id = o.coupon_id; end if;
  insert into public.order_events(order_id, from_status, to_status, actor, note) values (o.id, o.status, 'cancelled', (select auth.uid()), 'customer');
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.set_default_address(p_address uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.addresses set is_default = false where user_id = (select auth.uid()) and is_default and id <> p_address;
  update public.addresses set is_default = true where user_id = (select auth.uid()) and id = p_address;
end $$;

-- Storefront listing with filters, sort and total count.
create or replace function public.catalog(p_query text default null, p_category text default null, p_min numeric default null, p_max numeric default null,
  p_in_stock boolean default false, p_on_sale boolean default false, p_sort text default 'popular', p_limit int default 12, p_offset int default 0)
returns table (id uuid, slug text, name_ar text, name_en text, tagline_ar text, tagline_en text, category text, category_ar text, category_en text, attributes jsonb, specs jsonb,
  image text, image_2 text, price numeric, compare_at_price numeric, variant_id uuid, variant_count int, in_stock boolean, is_low boolean, is_featured boolean, created_at timestamptz, total_count bigint)
language sql stable security invoker set search_path = '' as $$
  with words as (select w from unnest(string_to_array(trim(regexp_replace(public.normalize_text(left(p_query, 100)), '[%_\\\s]+', ' ', 'g')), ' ')) w where w <> ''),
  base as (
    select p.id, p.slug, p.name_ar, p.name_en, p.tagline_ar, p.tagline_en, c.slug cat, c.name_ar c_ar, c.name_en c_en, p.attributes, p.specs,
      (select i.path from public.product_images i where i.product_id = p.id order by i.sort limit 1) img,
      (select i.path from public.product_images i where i.product_id = p.id order by i.sort offset 1 limit 1) img2,
      v.price, v.compare_at_price, v.id vid, a.cnt, a.ok, a.low, p.is_featured, p.created_at, p.sold_count
    from public.products p join public.categories c on c.id = p.category_id
    join lateral (select v.* from public.product_variants v left join public.variant_availability s on s.variant_id = v.id where v.product_id = p.id and v.is_active
      order by coalesce(s.in_stock, false) desc, v.price, v.sort limit 1) v on true
    join lateral (select count(*)::int cnt, coalesce(bool_or(s.in_stock), false) ok, coalesce(bool_and(s.is_low or not s.in_stock), false) low
      from public.product_variants x left join public.variant_availability s on s.variant_id = x.id where x.product_id = p.id and x.is_active) a on true
    where p.is_active and (p_category is null or c.slug = p_category)
      and not exists (select 1 from words where p.search_text not like '%' || words.w || '%'))
  select id, slug, name_ar, name_en, tagline_ar, tagline_en, cat, c_ar, c_en, attributes, specs, img, img2, price, compare_at_price, vid, cnt, ok, ok and low, is_featured, created_at, count(*) over ()
  from base where (p_min is null or price >= p_min) and (p_max is null or price <= p_max) and (not p_in_stock or ok) and (not p_on_sale or compare_at_price is not null)
  order by case when p_sort = 'price_asc' then price end, case when p_sort = 'price_desc' then price end desc, case when p_sort = 'newest' then created_at end desc,
    ok desc, sold_count desc, created_at desc, id
  limit least(greatest(p_limit, 1), 48) offset greatest(p_offset, 0);
$$;

create or replace function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds); n int;
begin
  insert into private.rate_limits(key, window_start) values (p_key, w) on conflict (key, window_start) do update set hits = private.rate_limits.hits + 1 returning hits into n;
  if n = 1 then delete from private.rate_limits where window_start < now() - interval '2 days'; end if;
  return n <= p_limit;
end $$;

revoke all on all functions in schema public from public, anon, authenticated;
revoke all on function private.setting(text, jsonb), private.delivery_fee(public.delivery_method, numeric), private.check_coupon(text, numeric, uuid, text), private.return_stock(uuid, public.stock_reason), private.normalize_phone(text) from public, anon, authenticated;
grant execute on function public.normalize_text(text), public.allowed_next_status(public.order_status),
  public.catalog(text, text, numeric, numeric, boolean, boolean, text, int, int) to anon, authenticated, service_role;
grant execute on function public.admin_set_order_status(uuid, public.order_status, text, boolean), public.admin_adjust_stock(uuid, int, public.stock_reason, text),
  public.cancel_my_order(uuid), public.set_default_address(uuid) to authenticated;
-- Cart and checkout take a user id as input, so only the server may call them.
grant execute on function public.cart_summary(uuid, public.delivery_method), public.cart_set_item(uuid, uuid, int, boolean), public.cart_set_coupon(uuid, text), public.cart_claim(uuid, uuid),
  public.place_order(uuid, uuid, jsonb, public.delivery_method, text, uuid, text, numeric), public.hit_rate_limit(text, int, int) to service_role;
