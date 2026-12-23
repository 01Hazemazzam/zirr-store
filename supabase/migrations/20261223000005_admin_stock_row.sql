-- An admin who adds a product version starts it at zero stock. Real quantities still go through admin_adjust_stock.
grant insert on public.inventory to authenticated;
create policy admin_insert on public.inventory for insert to authenticated with check ((select private.is_admin()) and quantity = 0);
