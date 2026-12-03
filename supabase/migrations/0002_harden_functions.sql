-- 0001 適用後の追加分(Supabaseのセキュリティ警告への対応)
create index if not exists group_members_user_id_idx on group_members (user_id);
revoke all on function is_member(uuid), is_admin(uuid) from public, anon;
grant execute on function is_member(uuid), is_admin(uuid) to authenticated;
revoke all on function handle_new_user() from public, anon, authenticated;
alter function gen_invite_code() set search_path = public;
revoke all on function create_group(text), join_group(text) from public, anon;
grant execute on function create_group(text), join_group(text) to authenticated;
revoke all on function gen_invite_code() from public, anon, authenticated;
