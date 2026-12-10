import { Alert } from 'react-native';
import i18n from '../i18n';

/**
 * Affiche un pop-up qui liste ce qu'il manque pour valider un formulaire.
 * Renvoie true si un pop-up a été affiché (il faut alors s'arrêter), false si rien ne manque.
 */
export function alertMissing(missing: string[]): boolean {
  if (missing.length === 0) return false;
  Alert.alert(
    i18n.t('validation.missingTitle'),
    i18n.t('validation.missingMsg') + missing.map((m) => `• ${m}`).join('\n'),
    [{ text: i18n.t('validation.ok') }],
  );
  return true;
}
