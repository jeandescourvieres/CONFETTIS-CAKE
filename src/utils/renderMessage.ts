import type { UnbirthdayMessage } from '../types/unbirthday';

/** Remplace le littéral "{{firstName}}" par le prénom du destinataire. */
export function renderMessage(message: UnbirthdayMessage, firstName: string): string {
  return message.texte.split('{{firstName}}').join(firstName);
}
