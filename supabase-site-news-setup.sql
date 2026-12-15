-- บ้านจิ๋วแจ๋ว: ตารางข่าวสารหน้าแรก
create table if not exists public.site_news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'ประกาศ',
  summary text,
  content text,
  image_url text,
  is_pinned boolean not null default false,
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_news enable row level security;

drop policy if exists "Public can read published site news" on public.site_news;
create policy "Public can read published site news"
on public.site_news for select
to anon, authenticated
using (is_published = true);

drop policy if exists "Admins can read all site news" on public.site_news;
create policy "Admins can read all site news"
on public.site_news for select
to authenticated
using (
  exists (
    select 1 from public.user_roles
    where user_roles.user_id = auth.uid()
      and user_roles.is_admin = true
  )
);

drop policy if exists "Admins can insert site news" on public.site_news;
create policy "Admins can insert site news"
on public.site_news for insert
to authenticated
with check (
  exists (
    select 1 from public.user_roles
    where user_roles.user_id = auth.uid()
      and user_roles.is_admin = true
  )
);

drop policy if exists "Admins can update site news" on public.site_news;
create policy "Admins can update site news"
on public.site_news for update
to authenticated
using (
  exists (
    select 1 from public.user_roles
    where user_roles.user_id = auth.uid()
      and user_roles.is_admin = true
  )
)
with check (
  exists (
    select 1 from public.user_roles
    where user_roles.user_id = auth.uid()
      and user_roles.is_admin = true
  )
);

drop policy if exists "Admins can delete site news" on public.site_news;
create policy "Admins can delete site news"
on public.site_news for delete
to authenticated
using (
  exists (
    select 1 from public.user_roles
    where user_roles.user_id = auth.uid()
      and user_roles.is_admin = true
  )
);

grant select on public.site_news to anon, authenticated;
grant insert, update, delete on public.site_news to authenticated;
