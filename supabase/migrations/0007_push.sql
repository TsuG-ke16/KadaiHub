-- Web Push(PWA通知)の購読情報。端末ごとに1行。本人だけが読み書きできる
create table push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  mode text not null default 'mine' check (mode in ('all', 'mine', 'off')),
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on push_subscriptions (user_id);
alter table push_subscriptions enable row level security;
create policy push_own on push_subscriptions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 同じ投稿・課題の通知を二重に送らない記録。サーバー(service role)だけが読み書きする
create table push_sent (
  ref_id uuid primary key,
  sent_at timestamptz not null default now()
);
alter table push_sent enable row level security;
