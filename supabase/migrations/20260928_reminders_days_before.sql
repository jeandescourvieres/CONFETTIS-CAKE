-- ═══════════════════════════════════════════════
--  20260928 — Rappels : notification en avance (J-N)
-- ═══════════════════════════════════════════════

alter table reminders
  add column if not exists days_before int not null default 0
    check (days_before between 0 and 14);
