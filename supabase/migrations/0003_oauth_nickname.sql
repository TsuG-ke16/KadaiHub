-- Google等でログインした場合、表示名(name)があればニックネームの初期値に使う
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, nickname)
  values (new.id, coalesce(
    nullif(left(new.raw_user_meta_data->>'nickname', 30), ''),
    nullif(left(new.raw_user_meta_data->>'name', 30), ''),
    nullif(left(split_part(new.email, '@', 1), 30), ''),
    'user'));
  return new;
end $$;
revoke all on function handle_new_user() from public, anon, authenticated;
