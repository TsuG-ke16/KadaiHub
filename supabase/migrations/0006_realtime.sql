-- 新しい投稿・課題をリアルタイムでアプリへ届ける(RLSが効くので、自分のグループの分だけ届く)
alter publication supabase_realtime add table public.posts;
alter publication supabase_realtime add table public.assignments;
