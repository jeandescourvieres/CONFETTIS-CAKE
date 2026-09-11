-- ═══════════════════════════════════════════════════════════
--  Non-Anniversaire — Historique des envois (anti-répétition)
-- ═══════════════════════════════════════════════════════════

create table if not exists public.unbirthday_sends (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  contact_id  uuid not null references public.contacts(id) on delete cascade,
  message_id  text not null,
  inspiration text not null,
  langue      text not null,
  longueur    text not null,
  channel     text,  -- 'whatsapp' | 'sms' | 'email' | 'copy' | null (généré sans envoi)
  sent_at     timestamptz not null default now()
);

alter table public.unbirthday_sends enable row level security;

create policy "owner_all_unbirthday_sends"
  on public.unbirthday_sends for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists unbirthday_sends_lookup_idx
  on public.unbirthday_sends(user_id, contact_id, inspiration, langue, longueur, sent_at desc);
