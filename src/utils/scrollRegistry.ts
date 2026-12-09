const _registry = new Map<string, () => void>();

export const scrollToTopRegistry = {
  register(key: string, fn: () => void) {
    _registry.set(key, fn);
  },
  unregister(key: string) {
    _registry.delete(key);
  },
  trigger(key: string) {
    _registry.get(key)?.();
  },
};

// Retour sur l'accueil : si on revient d'un écran ouvert depuis un bouton de l'accueil,
// on garde la position de défilement (au lieu de remonter tout en haut).
export const homeReturn = { keep: false, y: 0 };

// Parcours « Message vocal » : à l'arrivée dans l'aperçu, la section voix s'ouvre toute seule.
export const vocalIntent = { pending: false };
