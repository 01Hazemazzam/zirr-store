-- Metrics. Every figure on the dashboard and every figure given to the AI comes from here.
-- Days are Cairo days. p_from and p_to are both included.
create or replace function private.day_start(d date) returns timestamptz language sql immutable set search_path = '' as $$ select d::timestamp at time zone 'Africa/Cairo'; $$;

-- demo_admin is always limited to demo rows. An admin sees everything unless they ask for one side.
create or replace function private.analytics_scope(p_scope text) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if private.is_admin() then return case when p_scope in ('all','demo','real') then p_scope else 'all' end; end if;
  if private.is_staff() then return 'demo'; end if;
  raise exception 'not_allowed' using errcode = '42501';
end $$;

create or replace function private.scoped_orders(p_scope text) returns setof public.orders language sql stable security definer set search_path = '' as $$
  select * from public.orders o where case p_scope when 'demo' then o.is_demo when 'real' then not o.is_demo when 'all' then true else false end;
$$;

create or replace function private.period_metrics(p_from date, p_to date, p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with b as (select private.day_start(p_from) f, private.day_start(p_to + 1) t),
  o as materialized (select * from private.scoped_orders(p_scope)),
  placed as (select o.* from o, b where o.placed_at >= b.f and o.placed_at < b.t),
  live as (select * from placed where status <> 'cancelled'),
  delivered as (select o.* from o, b where o.delivered_at >= b.f and o.delivered_at < b.t),
  ref as (select r.amount, r.restocked, r.order_id from public.refunds r join o on o.id = r.order_id, b where r.created_at >= b.f and r.created_at < b.t),
  cost as (select coalesce(sum(c.unit_cost * i.quantity), 0) c, count(*) filter (where c.unit_cost is null) missing
    from delivered d join public.order_items i on i.order_id = d.id left join public.order_item_costs c on c.order_item_id = i.id),
  back as (select coalesce(sum(c.unit_cost * i.quantity), 0) c from ref r join public.order_items i on i.order_id = r.order_id join public.order_item_costs c on c.order_item_id = i.id where r.restocked),
  buyers as (select coalesce(user_id::text, phone) who, min(placed_at) first_in from live group by 1),
  ret as (select count(*) n from buyers y where exists (select 1 from o, b where coalesce(o.user_id::text, o.phone) = y.who and o.status <> 'cancelled' and o.placed_at < b.f)),
  s as (select
    (select count(*) from placed) orders_all, (select count(*) from live) orders, (select coalesce(sum(total), 0) from live) placed_value,
    (select count(*) from delivered) delivered_orders, (select coalesce(sum(subtotal - discount), 0) from delivered) gross, (select coalesce(sum(discount), 0) from delivered) discounts,
    (select coalesce(sum(delivery_fee), 0) from delivered) delivery_fees,
    (select coalesce(sum(amount), 0) from ref) refunds, (select count(*) from ref) refund_count,
    (select coalesce(sum(i.quantity), 0) from live l join public.order_items i on i.order_id = l.id) units,
    (select count(*) from buyers) customers, (select n from ret) returning_customers,
    (select count(*) from placed where shipped_at is not null) shipped, (select count(*) from placed where status = 'cancelled' and shipped_at is not null) refused,
    (select count(*) from placed where status = 'cancelled') cancelled, (select c from cost) - (select c from back) cogs, (select missing from cost) lines_without_cost)
  select jsonb_build_object('orders', orders, 'orders_all', orders_all, 'placed_value', placed_value, 'aov', case when orders > 0 then round(placed_value / orders, 2) end,
    'delivered_orders', delivered_orders, 'net_revenue', gross - refunds, 'gross_profit', gross - refunds - cogs,
    'gross_margin_pct', case when gross - refunds > 0 then round(100 * (gross - refunds - cogs) / (gross - refunds), 1) end, 'cost_of_goods', cogs, 'lines_without_cost', lines_without_cost,
    'discounts', discounts, 'delivery_fees', delivery_fees, 'refunds', refunds, 'refund_count', refund_count, 'units', units, 'customers', customers,
    'returning_customers', returning_customers, 'new_customers', customers - returning_customers, 'returning_rate_pct', case when customers > 0 then round(100.0 * returning_customers / customers, 1) end,
    'cancelled', cancelled, 'shipped', shipped, 'refused_after_shipping', refused, 'refusal_rate_pct', case when shipped >= 10 then round(100.0 * refused / shipped, 1) end) from s;
$$;

create or replace function public.analytics_overview(p_from date, p_to date, p_scope text default 'all') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s text := private.analytics_scope(p_scope); len int := p_to - p_from + 1; first_day date;
begin
  if p_from is null or p_to is null or p_to < p_from or len > 400 then raise exception 'bad_period' using errcode = 'P0001'; end if;
  select min((placed_at at time zone 'Africa/Cairo')::date) into first_day from private.scoped_orders(s);
  return jsonb_build_object('scope', s, 'from', p_from, 'to', p_to, 'previous_from', p_from - len, 'previous_to', p_from - 1,
    'current', private.period_metrics(p_from, p_to, s), 'previous', private.period_metrics(p_from - len, p_from - 1, s),
    'previous_complete', coalesce(first_day <= p_from - len, false), 'first_order_day', first_day,
    'has_real', private.is_admin() and exists (select 1 from public.orders where not is_demo));
end $$;

create or replace function public.analytics_daily(p_from date, p_to date, p_scope text default 'all')
returns table (day date, orders int, placed_value numeric, net_revenue numeric) language plpgsql stable security definer set search_path = '' as $$
declare s text := private.analytics_scope(p_scope);
begin
  if p_to < p_from or p_to - p_from > 400 then raise exception 'bad_period' using errcode = 'P0001'; end if;
  return query
  with o as materialized (select * from private.scoped_orders(s)),
  pl as (select (o.placed_at at time zone 'Africa/Cairo')::date d, count(*)::int n, sum(total) v from o where status <> 'cancelled' group by 1),
  dl as (select (o.delivered_at at time zone 'Africa/Cairo')::date d, sum(subtotal - discount) v from o where delivered_at is not null group by 1),
  rf as (select (r.created_at at time zone 'Africa/Cairo')::date d, sum(r.amount) v from public.refunds r join o on o.id = r.order_id group by 1)
  select g::date, coalesce(pl.n, 0), coalesce(pl.v, 0), coalesce(dl.v, 0) - coalesce(rf.v, 0) from generate_series(p_from, p_to, interval '1 day') g
    left join pl on pl.d = g::date left join dl on dl.d = g::date left join rf on rf.d = g::date order by 1;
end $$;

create or replace function public.analytics_breakdown(p_from date, p_to date, p_by text, p_scope text default 'all', p_limit int default 20)
returns table (key text, label_ar text, label_en text, units bigint, orders bigint, value numeric, gross_profit numeric, previous_value numeric) language plpgsql stable security definer set search_path = '' as $$
declare s text := private.analytics_scope(p_scope); len int := p_to - p_from + 1;
begin
  if p_by not in ('product','category','governorate','coupon','status') then raise exception 'bad_dimension' using errcode = 'P0001'; end if;
  return query
  with o as materialized (select o.*, case when placed_at >= private.day_start(p_from) then 'now' else 'prev' end per from private.scoped_orders(s) o
      where placed_at >= private.day_start(p_from - len) and placed_at < private.day_start(p_to + 1) and (p_by = 'status' or status <> 'cancelled')),
  r as (
    select case p_by when 'product' then p.slug when 'category' then c.slug when 'governorate' then o.governorate when 'coupon' then o.coupon_code else o.status::text end k,
      case p_by when 'product' then coalesce(p.name_ar, i.name_ar) when 'category' then c.name_ar when 'governorate' then o.governorate when 'coupon' then o.coupon_code else o.status::text end a,
      case p_by when 'product' then coalesce(p.name_en, i.name_en) when 'category' then c.name_en when 'governorate' then o.governorate when 'coupon' then o.coupon_code else o.status::text end e,
      o.id, o.per, i.quantity q, i.line_total - i.discount_share v, i.line_total - i.discount_share - ic.unit_cost * i.quantity gp
    from o join public.order_items i on i.order_id = o.id left join public.order_item_costs ic on ic.order_item_id = i.id
      left join public.products p on p.id = i.product_id left join public.categories c on c.id = p.category_id)
  select r.k, max(r.a), max(r.e), coalesce(sum(r.q) filter (where per = 'now'), 0)::bigint, count(distinct r.id) filter (where per = 'now'),
    coalesce(sum(r.v) filter (where per = 'now'), 0), sum(r.gp) filter (where per = 'now'), coalesce(sum(r.v) filter (where per = 'prev'), 0)
  from r where r.k is not null group by r.k order by 6 desc limit least(p_limit, 100);
end $$;

create or replace function public.analytics_inventory(p_scope text default 'all')
returns table (variant_id uuid, product_id uuid, slug text, sku text, name_ar text, name_en text, variant_ar text, variant_en text, quantity int, low_stock_threshold int,
  units_30d bigint, daily_rate numeric, days_left numeric, state text, stock_cost numeric, last_sold_at timestamptz) language plpgsql stable security definer set search_path = '' as $$
declare s text := private.analytics_scope(p_scope);
begin
  return query
  with o as materialized (select id, placed_at from private.scoped_orders(s) where status <> 'cancelled'),
  sold as (select i.variant_id vid, sum(i.quantity) filter (where o.placed_at >= now() - interval '30 days') u30, max(o.placed_at) last_at from o join public.order_items i on i.order_id = o.id group by 1)
  select v.id, p.id, p.slug, v.sku, p.name_ar, p.name_en, v.name_ar, v.name_en, n.quantity, n.low_stock_threshold, coalesce(d.u30, 0)::bigint,
    case when d.u30 >= 5 then round(d.u30 / 30.0, 2) end, case when d.u30 >= 5 then round(n.quantity / (d.u30 / 30.0), 0) end,
    case when n.quantity = 0 then 'out' when n.quantity <= n.low_stock_threshold then 'low' when d.u30 >= 5 and n.quantity / (d.u30 / 30.0) < 14 then 'soon'
      when coalesce(d.u30, 0) = 0 and v.created_at < now() - interval '30 days' then 'slow' else 'ok' end,
    n.quantity * (select h.unit_cost from public.product_cost_history h where h.variant_id = v.id and h.effective_from <= now() order by h.effective_from desc limit 1), d.last_at
  from public.product_variants v join public.products p on p.id = v.product_id join public.inventory n on n.variant_id = v.id left join sold d on d.vid = v.id
  where v.is_active and p.is_active
  order by case when n.quantity = 0 then 0 when n.quantity <= n.low_stock_threshold then 1 when d.u30 >= 5 and n.quantity / (d.u30 / 30.0) < 14 then 2 else 3 end, 13 nulls last, p.name_en;
end $$;

create or replace function public.analytics_customers(p_scope text default 'all') returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s text := private.analytics_scope(p_scope);
begin
  return (with b as (select coalesce(user_id::text, phone) who, count(*) n, coalesce(sum(subtotal - discount) filter (where status = 'delivered'), 0) paid, min(placed_at) f, max(placed_at) l
      from private.scoped_orders(s) where status <> 'cancelled' group by 1)
    select jsonb_build_object('customers', count(*), 'repeat_customers', count(*) filter (where n > 1), 'repeat_rate_pct', case when count(*) > 0 then round(100.0 * count(*) filter (where n > 1) / count(*), 1) end,
      'orders_per_customer', round(avg(n), 2), 'avg_delivered_value', round(avg(paid), 2),
      'one_order', count(*) filter (where n = 1), 'two_three', count(*) filter (where n between 2 and 3), 'four_plus', count(*) filter (where n >= 4)) from b);
end $$;

revoke all on function private.day_start(date), private.analytics_scope(text), private.scoped_orders(text), private.period_metrics(date, date, text) from public, anon, authenticated;
revoke all on function public.analytics_overview(date, date, text), public.analytics_daily(date, date, text), public.analytics_breakdown(date, date, text, text, int), public.analytics_inventory(text), public.analytics_customers(text) from public, anon;
grant execute on function public.analytics_overview(date, date, text), public.analytics_daily(date, date, text), public.analytics_breakdown(date, date, text, text, int), public.analytics_inventory(text), public.analytics_customers(text) to authenticated;
