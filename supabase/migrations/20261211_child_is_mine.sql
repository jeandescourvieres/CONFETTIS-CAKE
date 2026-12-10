-- Enfant lié au profil de l'utilisateur ("C'est mon enfant") :
-- seul le parent peut faire écrire un message au nom de l'enfant.
ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS child_is_mine boolean NOT NULL DEFAULT false;
