-- 一隅 Corner 数据库结构
-- 用法：Supabase 控制台 → SQL Editor → New query → 粘贴全部内容 → Run
-- 可以重复运行（已存在的表、策略会先删除再建）。

-- ============ 表 ============

-- 用户资料：每个浏览器一个匿名身份，只有昵称和头像颜色
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(trim(nickname)) between 1 and 20),
  avatar_color text not null default '#B07A57',
  created_at timestamptz not null default now()
);

-- 帖子
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 60),
  body text not null default '' check (char_length(body) <= 5000),
  tags text[] not null default '{}' check (cardinality(tags) <= 3),
  images text[] not null check (cardinality(images) between 1 and 9),
  cover_aspect real not null default 1 check (cover_aspect between 0.2 and 5), -- 封面 高/宽，用于瀑布流
  created_at timestamptz not null default now()
);
create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_author_idx on public.posts (author_id);
create index if not exists posts_tags_idx on public.posts using gin (tags);

-- 点赞
create table if not exists public.likes (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  post_id bigint not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists likes_post_idx on public.likes (post_id);

-- 收藏
create table if not exists public.favorites (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  post_id bigint not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists favorites_post_idx on public.favorites (post_id);

-- 评论（parent_id 不为空时是对某条评论的回复，只有一层）
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  parent_id bigint references public.comments (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

-- ============ 首页用的视图：帖子 + 作者 + 计数 + 热度 ============

drop view if exists public.post_feed;
create view public.post_feed with (security_invoker = true) as
select
  p.*,
  pr.nickname as author_nickname,
  pr.avatar_color as author_color,
  c.like_count,
  c.favorite_count,
  c.comment_count,
  -- 推荐排序：互动越多越靠前，时间越久越往后
  (c.like_count + c.favorite_count * 2 + c.comment_count * 2 + 1)
    / power(extract(epoch from (now() - p.created_at)) / 3600 + 2, 1.3) as hot_score
from public.posts p
join public.profiles pr on pr.id = p.author_id
cross join lateral (
  select
    (select count(*) from public.likes l where l.post_id = p.id)::int as like_count,
    (select count(*) from public.favorites f where f.post_id = p.id)::int as favorite_count,
    (select count(*) from public.comments m where m.post_id = p.id)::int as comment_count
) c;

-- ============ 权限（行级安全） ============
-- 所有人都能看；只能以自己的身份写；只能删改自己的内容。

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.favorites enable row level security;
alter table public.comments enable row level security;

drop policy if exists "profiles readable" on public.profiles;
drop policy if exists "profiles insert self" on public.profiles;
drop policy if exists "profiles update self" on public.profiles;
create policy "profiles readable" on public.profiles for select using (true);
create policy "profiles insert self" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles update self" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "posts readable" on public.posts;
drop policy if exists "posts insert own" on public.posts;
drop policy if exists "posts update own" on public.posts;
drop policy if exists "posts delete own" on public.posts;
create policy "posts readable" on public.posts for select using (true);
create policy "posts insert own" on public.posts for insert to authenticated with check (author_id = auth.uid());
create policy "posts update own" on public.posts for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "posts delete own" on public.posts for delete to authenticated using (author_id = auth.uid());

drop policy if exists "likes readable" on public.likes;
drop policy if exists "likes insert own" on public.likes;
drop policy if exists "likes delete own" on public.likes;
create policy "likes readable" on public.likes for select using (true);
create policy "likes insert own" on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes delete own" on public.likes for delete to authenticated using (user_id = auth.uid());

drop policy if exists "favorites readable" on public.favorites;
drop policy if exists "favorites insert own" on public.favorites;
drop policy if exists "favorites delete own" on public.favorites;
create policy "favorites readable" on public.favorites for select using (true);
create policy "favorites insert own" on public.favorites for insert to authenticated with check (user_id = auth.uid());
create policy "favorites delete own" on public.favorites for delete to authenticated using (user_id = auth.uid());

drop policy if exists "comments readable" on public.comments;
drop policy if exists "comments insert own" on public.comments;
drop policy if exists "comments delete own" on public.comments;
create policy "comments readable" on public.comments for select using (true);
create policy "comments insert own" on public.comments for insert to authenticated with check (author_id = auth.uid());
create policy "comments delete own" on public.comments for delete to authenticated using (author_id = auth.uid());

-- 明确授予 Data API 访问权限（即使创建项目时没勾选“自动授权新表”也能用）
-- 具体谁能读写哪一行，仍由上面的行级安全规则决定
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.posts, public.likes, public.favorites, public.comments to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.posts to authenticated;
grant insert, delete on public.likes, public.favorites to authenticated;
grant insert, delete on public.comments to authenticated;
grant select on public.post_feed to anon, authenticated;

-- ============ 图片存储 ============
-- 公开读取；每人只能往以自己 id 命名的文件夹里上传、删除；单张最大 5MB

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "post images readable" on storage.objects;
drop policy if exists "post images upload own folder" on storage.objects;
drop policy if exists "post images delete own folder" on storage.objects;
create policy "post images readable" on storage.objects for select
  using (bucket_id = 'post-images');
create policy "post images upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "post images delete own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);
