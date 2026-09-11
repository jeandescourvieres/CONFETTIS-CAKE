-- Ajoute "whatsapp" comme canal de communication préféré possible pour un contact
DO $$
DECLARE
  constraint_name text;
BEGIN
  SELECT con.conname INTO constraint_name
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  WHERE rel.relname = 'contacts'
    AND con.contype = 'c'
    AND pg_get_constraintdef(con.oid) LIKE '%preferred_channel%';

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE contacts DROP CONSTRAINT %I', constraint_name);
  END IF;
END $$;

ALTER TABLE contacts
  ADD CONSTRAINT contacts_preferred_channel_check
    CHECK (preferred_channel IN ('sms', 'email', 'whatsapp'));
