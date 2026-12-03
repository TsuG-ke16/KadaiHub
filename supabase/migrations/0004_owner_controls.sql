-- グループのオーナー(作成者)だけが、メンバーのキックとグループ削除を行える
create function is_owner(gid uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from groups where id = gid and created_by = auth.uid());
$$;
revoke all on function is_owner(uuid) from public, anon;
grant execute on function is_owner(uuid) to authenticated;

create policy groups_delete on groups for delete using (is_owner(id));

-- キック: オーナーが他人を外せる。退会: 自分だけ(オーナーは退会不可=削除のみ)
drop policy members_delete on group_members;
create policy members_delete on group_members for delete using (
  (is_owner(group_id) and user_id <> auth.uid())
  or (user_id = auth.uid() and not is_owner(group_id)));

-- グループ削除時にファイルも消せるよう、オーナーのみ削除可
create policy assignments_files_delete on storage.objects for delete using (
  bucket_id = 'assignments' and is_owner(((storage.foldername(name))[1])::uuid));
