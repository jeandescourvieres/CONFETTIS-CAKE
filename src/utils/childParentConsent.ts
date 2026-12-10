import { Alert } from 'react-native';
import i18n from '../i18n';
import { getItemAsync } from './storage';

// Ancienne confirmation (avant la liaison au profil) mémorisée seulement sur le téléphone.
const legacyKey = (childId: string) => `child_parent_ok_${childId}`;

type ChildLike = { id: string; name: string; child_is_mine?: boolean | null };

/**
 * Les messages écrits "de la part de l'enfant" sont réservés à ses parents :
 * l'enfant doit être lié au profil de l'utilisateur (« C'est mon enfant »).
 * `link` enregistre ce lien en base.
 */
export async function confirmIsParent(child: ChildLike, link: (childId: string) => Promise<unknown>): Promise<boolean> {
  if (child.child_is_mine) return true;
  // Ancienne déclaration faite sur ce téléphone : on la reprend et on l'enregistre en base
  if (await getItemAsync(legacyKey(child.id)) === '1') {
    try { await link(child.id); } catch { /* non bloquant */ }
    return true;
  }
  const first = child.name.trim().split(/\s+/).filter((w) => !(w.length > 1 && w === w.toUpperCase() && /[A-ZÀ-Ý]/.test(w)))[0] ?? child.name;
  return new Promise((resolve) => {
    Alert.alert(
      i18n.t('childConsent.title', { name: first }),
      i18n.t('childConsent.body', { name: first }),
      [
        { text: i18n.t('childConsent.cancel'), style: 'cancel', onPress: () => resolve(false) },
        {
          text: i18n.t('childConsent.confirm'),
          onPress: async () => {
            try { await link(child.id); resolve(true); } catch { resolve(false); }
          },
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
