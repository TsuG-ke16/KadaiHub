-- メール通知の設定(本人だけが読み書きできる。初期値はオフ)
create table notification_settings (
  user_id uuid primary key references auth.users on delete cascade,
  email_enabled boolean not null default false,
  remind_days int not null default 1 check (remind_days in (1, 2, 3, 7)),
  updated_at timestamptz not null default now()
);
alter table notification_settings enable row level security;
create policy notif_own on notification_settings for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 送信済みの記録(同じ課題を二重に通知しない)。サーバー(service role)だけが読み書きする
create table reminder_log (
  user_id uuid not null references auth.users on delete cascade,
  assignment_id uuid not null references assignments on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (user_id, assignment_id)
);
alter table reminder_log enable row level security;

-- オーナーの交代: 現オーナーが、同じグループのメンバーへ譲る
create function transfer_ownership(gid uuid, new_owner uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from groups where id = gid and created_by = auth.uid()) then
    raise exception 'オーナーだけが実行できます';
  end if;
  if new_owner = auth.uid() then
    raise exception '自分自身には譲れません';
  end if;
  if not exists (select 1 from group_members where group_id = gid and user_id = new_owner) then
    raise exception '譲る相手はグループのメンバーである必要があります';
  end if;
  update groups set created_by = new_owner where id = gid;
  update group_members set role = 'admin' where group_id = gid and user_id = new_owner;
  update group_members set role = 'member' where group_id = gid and user_id = auth.uid();
end $$;
revoke all on function transfer_ownership(uuid, uuid) from public, anon;
grant execute on function transfer_ownership(uuid, uuid) to authenticated;
