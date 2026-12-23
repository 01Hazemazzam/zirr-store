-- The demo admin login is shared by every visitor, so nobody may change the account itself,
-- not even by calling the database or the auth server directly instead of using the site.
do $$ declare t text; begin
  foreach t in array array['profiles','addresses','wishlists','wishlist_items'] loop
    execute format('create policy demo_no_insert on public.%I as restrictive for insert to authenticated with check (not (select private.has_role(''demo_admin'')))', t);
    execute format('create policy demo_no_update on public.%I as restrictive for update to authenticated using (not (select private.has_role(''demo_admin'')))', t);
    execute format('create policy demo_no_delete on public.%I as restrictive for delete to authenticated using (not (select private.has_role(''demo_admin'')))', t);
  end loop; end $$;

-- The auth server makes user changes and admin changes with the same database role, so this refuses both.
-- To set a new password, take the demo_admin role away first and give it back after (scripts/staff.ts does).
create or replace function private.lock_demo_login() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.user_roles where user_id = old.id and role = 'demo_admin') then
    raise exception 'the shared demo account cannot be changed' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.lock_demo_login() from public;
create trigger lock_demo_login before update on auth.users for each row
  when (new.encrypted_password is distinct from old.encrypted_password or new.email is distinct from old.email
    or new.email_change is distinct from old.email_change or new.phone is distinct from old.phone
    or new.phone_change is distinct from old.phone_change or new.raw_user_meta_data is distinct from old.raw_user_meta_data)
  execute function private.lock_demo_login();
