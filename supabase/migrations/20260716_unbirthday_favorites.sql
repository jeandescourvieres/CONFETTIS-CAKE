-- ═══════════════════════════════════════════════════════════
--  Non-Anniversaire — Favoris
-- ═══════════════════════════════════════════════════════════

create table if not exists public.unbirthday_favorites (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  contact_id     uuid references public.contacts(id) on delete cascade,
  message_id     text not null,
  inspiration    text not null,
  langue         text not null,
  longueur       text not null,
  texte_snapshot text not null,
  created_at     timestamptz not null default now(),
  unique (user_id, message_id, contact_id)
);

alter table public.unbirthday_favorites enable row level security;

create policy "owner_all_unbirthday_favorites"
  on public.unbirthday_favorites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists unbirthday_favorites_user_idx on public.unbirthday_favorites(user_id);
