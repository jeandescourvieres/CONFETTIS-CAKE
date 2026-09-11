import type { UnbirthdayMessage } from '../types/unbirthday';

/**
 * Remplace le littéral "{{firstName}}" par le prénom du destinataire, et
 * resserre les paragraphes (les textes sources utilisent "\n\n", ce qui
 * donne une ligne vide complète entre chaque paragraphe une fois affiché).
 */
export function renderMessage(message: UnbirthdayMessage, firstName: string): string {
  return message.texte
    .split('{{firstName}}').join(firstName)
    .replace(/\n{2,}/g, '\n');
}
