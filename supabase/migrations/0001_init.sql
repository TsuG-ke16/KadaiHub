-- KadaiHub 初期スキーマ。全テーブルでRLSを有効にし、グループ非メンバーを全面拒否する。
create extension if not exists pgcrypto;

-- ---------- テーブル ----------
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 30),
  created_at timestamptz not null default now()
);

create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  created_by uuid not null references auth.users,
  created_at timestamptz not null default now()
);

create table group_members (
  group_id uuid not null references groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('admin','member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table invite_codes (
  code text primary key,
  group_id uuid not null references groups on delete cascade,
  expires_at timestamptz,
  max_uses int,
  used_count int not null default 0,
  revoked boolean not null default false,
  created_by uuid not null references auth.users,
  created_at timestamptz not null default now()
);

create table join_attempts (            -- 招待コードの総当たり対策
  user_id uuid not null,
  at timestamptz not null default now()
);

create table courses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  color text not null default '#6366f1',
  archived boolean not null default false,
  created_by uuid not null references auth.users,
  created_at timestamptz not null default now()
);

create table assignments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  course_id uuid not null references courses on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  due_at timestamptz,
  file_path text,                         -- storage: assignments/<group_id>/<uuid>.<ext>
  split_method text not null default 'rule' check (split_method in ('rule','ai','manual')),
  uploaded_by uuid not null references auth.users,
  created_at timestamptz not null default now()
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  assignment_id uuid not null references assignments on delete cascade,
  label text not null,
  body text not null,
  sort_order int not null,
  status text not null default 'open' check (status in ('open','solved')),
  created_at timestamptz not null default now()
);

create table posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  question_id uuid not null references questions on delete cascade,
  author_id uuid references auth.users on delete set null,   -- null = AI
  kind text not null check (kind in ('question','answer','comment','ai')),
  body text not null check (char_length(body) between 1 and 8000),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);

create table completions (
  assignment_id uuid not null references assignments on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  done_at timestamptz not null default now(),
  primary key (assignment_id, user_id)
);

-- AIのヒント/答え。同じ設問は再利用して費用を抑える(読み取りはグループ内)
create table ai_cache (
  question_id uuid not null references questions on delete cascade,
  group_id uuid not null references groups on delete cascade,
  kind text not null check (kind in ('hint','answer')),
  body text not null,
  created_at timestamptz not null default now(),
  primary key (question_id, kind)
);

create table ai_usage (                  -- 1日あたりの利用回数制限
  user_id uuid not null references auth.users on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (user_id, day)
);

create index on questions (assignment_id, sort_order);
create index on posts (question_id, created_at);
create index on assignments (group_id, created_at desc);
create index on assignments (group_id, due_at);

-- ---------- 権限ヘルパー ----------
create function is_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = gid and user_id = auth.uid());
$$;

create function is_admin(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = gid and user_id = auth.uid() and role = 'admin');
$$;

-- ---------- RLS ----------
alter table profiles enable row level security;
alter table groups enable row level security;
alter table group_members enable row level security;
alter table invite_codes enable row level security;
alter table join_attempts enable row level security;
alter table courses enable row level security;
alter table assignments enable row level security;
alter table questions enable row level security;
alter table posts enable row level security;
alter table completions enable row level security;
alter table ai_cache enable row level security;
alter table ai_usage enable row level security;

-- プロフィール: 自分のものは編集可、同じグループのメンバーは閲覧可
create policy profiles_read on profiles for select using (
  id = auth.uid() or exists (
    select 1 from group_members a join group_members b on a.group_id = b.group_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy profiles_write on profiles for insert with check (id = auth.uid());
create policy profiles_update on profiles for update using (id = auth.uid());

create policy groups_read on groups for select using (is_member(id));
create policy groups_update on groups for update using (is_admin(id));
-- groups/group_members への挿入は下の関数(create_group / join_group)だけが行う

create policy members_read on group_members for select using (is_member(group_id));
create policy members_delete on group_members for delete using (is_admin(group_id) or user_id = auth.uid());

create policy invites_read on invite_codes for select using (is_admin(group_id));
create policy invites_update on invite_codes for update using (is_admin(group_id));

create policy courses_read on courses for select using (is_member(group_id));
create policy courses_insert on courses for insert with check (is_member(group_id) and created_by = auth.uid());
create policy courses_update on courses for update using (is_member(group_id));

create policy assignments_read on assignments for select using (is_member(group_id));
create policy assignments_insert on assignments for insert with check (is_member(group_id) and uploaded_by = auth.uid());
create policy assignments_update on assignments for update using (uploaded_by = auth.uid() or is_admin(group_id));
create policy assignments_delete on assignments for delete using (uploaded_by = auth.uid() or is_admin(group_id));

create policy questions_read on questions for select using (is_member(group_id));
create policy questions_insert on questions for insert with check (is_member(group_id));
create policy questions_update on questions for update using (is_member(group_id));
create policy questions_delete on questions for delete using (is_member(group_id));

create policy posts_read on posts for select using (is_member(group_id));
create policy posts_insert on posts for insert with check (
  is_member(group_id) and author_id = auth.uid() and kind <> 'ai');
create policy posts_update on posts for update using (author_id = auth.uid());
create policy posts_delete on posts for delete using (author_id = auth.uid() or is_admin(group_id));

create policy completions_all on completions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy ai_cache_read on ai_cache for select using (is_member(group_id));
-- ai_cache / ai_usage の書き込みはサーバー(service role)のみ

-- ---------- 関数(RPC) ----------
create function gen_invite_code() returns text language sql as $$
  -- 紛らわしい文字(0/O,1/I)を除いた10文字
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random()*32)::int, 1), '')
  from generate_series(1, 10);
$$;

create function create_group(group_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  insert into groups(name, created_by) values (group_name, uid) returning id into gid;
  insert into group_members(group_id, user_id, role) values (gid, uid, 'admin');
  insert into invite_codes(code, group_id, created_by) values (gen_invite_code(), gid, uid);
  return gid;
end $$;

create function join_group(invite text) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); inv invite_codes;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  -- 10分で10回まで(総当たり対策)
  delete from join_attempts where at < now() - interval '1 day';
  if (select count(*) from join_attempts where user_id = uid and at > now() - interval '10 minutes') >= 10 then
    raise exception 'too many attempts';
  end if;
  insert into join_attempts(user_id) values (uid);

  select * into inv from invite_codes where code = upper(trim(invite)) for update;
  if not found or inv.revoked
     or (inv.expires_at is not null and inv.expires_at < now())
     or (inv.max_uses is not null and inv.used_count >= inv.max_uses) then
    raise exception 'invalid invite code';
  end if;
  if not exists (select 1 from group_members where group_id = inv.group_id and user_id = uid) then
    insert into group_members(group_id, user_id) values (inv.group_id, uid);
    update invite_codes set used_count = used_count + 1 where code = inv.code;
  end if;
  return inv.group_id;
end $$;

revoke all on function create_group(text), join_group(text) from public;
grant execute on function create_group(text), join_group(text) to authenticated;

-- 新規ユーザー登録時にプロフィールを自動作成
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, nickname)
  values (new.id, coalesce(nullif(left(new.raw_user_meta_data->>'nickname', 30), ''), split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- ストレージ(課題ファイル。非公開) ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('assignments', 'assignments', false, 20971520) on conflict do nothing;

-- パスは <group_id>/<uuid>.<ext>。グループのメンバーのみ読み書き可
create policy assignments_files_read on storage.objects for select using (
  bucket_id = 'assignments' and is_member(((storage.foldername(name))[1])::uuid));
create policy assignments_files_write on storage.objects for insert with check (
  bucket_id = 'assignments' and is_member(((storage.foldername(name))[1])::uuid));
