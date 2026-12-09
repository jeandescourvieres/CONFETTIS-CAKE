-- ═══════════════════════════════════════════════
--  20261209 — Contact : prénom du (futur) conjoint
--  Sert aux messages de mariage / fiançailles : l'IA cite les deux prénoms.
-- ═══════════════════════════════════════════════

alter table public.contacts
  add column if not exists spouse_name text;
