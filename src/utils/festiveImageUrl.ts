const SUPABASE_URL = 'https://rlwxcbnsqokpirhzzurj.supabase.co';
const BUCKET = 'festive-images';

export interface FestiveImageOption {
  slug: string;
  label: string;
}

export const FESTIVE_IMAGES: Record<string, FestiveImageOption[]> = {
  birthday: [
    { slug: 'gateau1',  label: '🎂 Gâteau 1'  },
    { slug: 'gateau2',  label: '🎂 Gâteau 2'  },
    { slug: 'gateau3',  label: '🎂 Gâteau 3'  },
    { slug: 'cadeau1',  label: '🎁 Cadeau'    },
    { slug: 'ballon1',  label: '🎈 Ballon'    },
  ],
  nameday: [
    { slug: 'gateau1',  label: '🎂 Gâteau 1'  },
    { slug: 'gateau2',  label: '🎂 Gâteau 2'  },
    { slug: 'gateau3',  label: '🎂 Gâteau 3'  },
    { slug: 'gateau4',  label: '🎂 Gâteau 4'  },
    { slug: 'gateau5',  label: '🎂 Gâteau 5'  },
    { slug: 'ballon1',  label: '🎈 Ballon'    },
  ],
  unbirthday: [
    { slug: 'fr', label: '🇫🇷 Français'  },
    { slug: 'en', label: '🇬🇧 English'   },
    { slug: 'de', label: '🇩🇪 Deutsch'   },
    { slug: 'es', label: '🇪🇸 Español'   },
    { slug: 'it', label: '🇮🇹 Italiano'  },
    { slug: 'pt', label: '🇵🇹 Português' },
  ],
  baptism: [
    { slug: 'bapteme1', label: '🕊️ Colombe 1'  },
    { slug: 'bapteme2', label: '🕊️ Cœur'       },
    { slug: 'bapteme3', label: '🕊️ Colombe 2'  },
    { slug: 'bapteme4', label: '🕊️ Croix'      },
    { slug: 'bapteme5', label: '🕊️ Colombe 3'  },
  ],
};

// Slugs de FESTIVE_IMAGES.unbirthday : un slug par code langue (fr/en/de/es/it/pt).
// Sert à choisir automatiquement le bon visuel selon la langue de l'appli ou de traduction.
export function unbirthdaySlugForLang(lang: string): string {
  const code = lang.split('-')[0];
  return FESTIVE_IMAGES.unbirthday.some((img) => img.slug === code) ? code : 'fr';
}

export const FESTIVE_OVERLAY: Record<string, string> = {
  birthday: 'Joyeux anniversaire',
  nameday:  'Bonne fête',
};

export function getFestiveImageUrl(occasion: string, slug: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${occasion}/${slug}.png`;
}

export function hasFestiveImages(occasion: string): boolean {
  return !!(FESTIVE_IMAGES[occasion]?.length);
}
