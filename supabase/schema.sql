-- =====================================================================
-- TACTICAL LOADOUT LAB — SUPABASE POSTGRESQL + REALTIME + RLS SCHEMA
-- Enable Anonymous Sign-Ins in Supabase Dashboard:
-- Authentication -> Providers -> Anonymous Sign-Ins -> Enable
-- =====================================================================

create extension if not exists "pgcrypto";

-- 1. PLAYER PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 28),
  riot_id text default '' check (char_length(riot_id) <= 20),
  tagline text default '' check (char_length(tagline) <= 8),
  region text not null default 'NA' check (region in ('NA','EU','AP','KR','LATAM','BR')),
  rank text not null default 'Unranked',
  favourite_agents text[] not null default '{}',
  looking_for_team boolean not null default false,
  preferred_squad_size text not null default 'Duo' check (preferred_squad_size in ('Solo','Duo','Trio','Five-Stack')),
  play_style text not null default 'Support / Flex',
  language text not null default 'English' check (char_length(language) between 2 and 24),
  updated_at timestamptz not null default now()
);

-- 2. CHAT ROOMS
create table if not exists public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text not null default '',
  room_type text not null default 'public' check (room_type in ('public','recruitment','private')),
  is_private boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

insert into public.chat_rooms (slug, name, description, room_type, is_private)
values
  ('general-tactics', 'General Tactics', 'Agent synergy, patch discussion & live strategy talk.', 'public', false),
  ('lft-recruitment', 'Squad Recruitment (LFT)', 'Find Solo, Duo, Trio, or 5-Stack teammates by rank and region.', 'recruitment', false),
  ('lineups-strats', 'Lineups & Map Setups', 'Share map callouts, post-plant spots & utility combos.', 'public', false)
on conflict (slug) do nothing;

-- 3. CHAT MESSAGES (with length & anti-spam checks)
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null check (char_length(sender_name) between 2 and 28),
  sender_riot_id text default '',
  sender_region text default 'NA',
  sender_rank text default 'Unranked',
  content text not null check (char_length(trim(content)) between 1 and 400),
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_room_created on public.chat_messages (room_id, created_at desc);

-- 4. USER REPORTS & BLOCKS
create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_user_id uuid not null,
  reported_user_name text not null,
  reason text not null check (char_length(reason) between 3 and 120),
  details text default '' check (char_length(details) <= 500),
  created_at timestamptz not null default now()
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_user_id)
);

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.chat_messages enable row level security;
alter table public.user_reports enable row level security;
alter table public.user_blocks enable row level security;

-- Profiles: anyone authenticated (incl. anonymous) can read; users write only their own
create policy "Public read profiles" on public.profiles
  for select using (true);

create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Chat rooms: public read; authenticated users may create private rooms
create policy "Read chat rooms" on public.chat_rooms
  for select using (true);

create policy "Create private room" on public.chat_rooms
  for insert with check (auth.role() = 'authenticated');

-- Messages: authenticated read/insert own messages only, excluding self-blocked senders
create policy "Read room messages" on public.chat_messages
  for select using (
    not exists (
      select 1 from public.user_blocks b
      where b.blocker_id = auth.uid() and b.blocked_user_id = chat_messages.sender_id
    )
  );

create policy "Insert own message with rate check" on public.chat_messages
  for insert with check (
    auth.uid() = sender_id
    and not exists (
      select 1 from public.chat_messages m
      where m.sender_id = auth.uid()
      and m.created_at > now() - interval '2 seconds'
    )
  );

create policy "Delete own message" on public.chat_messages
  for delete using (auth.uid() = sender_id);

-- Reports & Blocks: strictly private to the submitting user
create policy "Submit report" on public.user_reports
  for insert with check (auth.uid() = reporter_id);

create policy "Read own reports" on public.user_reports
  for select using (auth.uid() = reporter_id);

create policy "Manage own blocks" on public.user_blocks
  for all using (auth.uid() = blocker_id) with check (auth.uid() = blocker_id);

-- Enable Realtime on chat_messages & profiles
alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.profiles;

-- 5. OPTIONAL AUTHORIZED LINEUP & SENTINEL CONTENT STORE (FOR CLOUD ADMIN SYNC)
create table if not exists public.tactical_content_entries (
  id text primary key,
  kind text not null check (kind in ('lineup', 'setup')),
  agent_name text not null,
  map_name text not null,
  site text not null,
  payload jsonb not null,
  source_url text default '',
  creator_attribution text not null,
  license_info text not null,
  verification_date date,
  verified boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.tactical_content_entries enable row level security;

create policy "Public read tactical content" on public.tactical_content_entries
  for select using (true);

create policy "Authenticated insert own tactical content" on public.tactical_content_entries
  for insert with check (auth.uid() = created_by);

create policy "Author update own tactical content" on public.tactical_content_entries
  for update using (auth.uid() = created_by);

create policy "Author delete own tactical content" on public.tactical_content_entries
  for delete using (auth.uid() = created_by);
