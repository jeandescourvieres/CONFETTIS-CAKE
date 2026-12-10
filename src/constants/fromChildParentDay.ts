// Messages d'un enfant à son parent pour la fête des Mères / des Pères, par tranche d'âge.
// Le même jeu sert aux deux fêtes : {role} = Maman ou Papa, {le_la} / {meilleur_e} = accords selon le parent.
import type { FromChildMessage } from './fromChildMessages';

type Band = 'tout_petit' | 'petit' | 'preado' | 'ado';
type Row = [emoji: string, label: string, text: string];

function build(prefix: string, rows: Row[]): FromChildMessage[] {
  return rows.map(([emoji, label, text], i) => ({
    id: `${prefix}_${String(i + 1).padStart(2, '0')}`,
    emoji,
    label,
    occasion: 'parentday' as const,
    text,
  }));
}

export const FROM_CHILD_PARENTDAY_BY_AGE: Record<Band, FromChildMessage[]> = {
  tout_petit: build('fcd_tp', [
    ['🥰', 'Le gros câlin', `Bonne fête {role} ! Je t'aime plus gros que le plus gros des câlins. Plein de bisous !`],
    ['🌸', 'Le bouquet de bisous', `Bonne fête {role} ! Je t'ai fait un bouquet de bisous, il est tout rond et il sent bon. Je t'aime fort !`],
    ['🌙', 'Jusqu\'à la lune', `{role}, tu es {le_la} {meilleur_e} du monde ! Bonne fête, je t'aime jusqu'à la lune et encore plus loin.`],
    ['🎨', 'Le dessin', `Bonne fête {role} ! J'ai fait un dessin rien que pour toi. C'est toi, c'est moi, et c'est plein d'amour. Gros bisous !`],
    ['🧸', 'Le doudou prêté', `Bonne fête {role} ! Aujourd'hui, je te prête mon doudou si tu es triste. Je t'aime très très fort !`],
  ]),
  petit: build('fcd_pe', [
    ['🏆', 'Le titre officiel', `Bonne fête {role} ! Je te décerne le titre de {le_la} {meilleur_e} du monde. Pas de concours, pas de concurrence : tu gagnes d'office !`],
    ['😇', 'La promesse', `Bonne fête {role} ! Aujourd'hui, je promets d'être très sage... au moins jusqu'au goûter. Je t'aime fort !`],
    ['🎁', 'Le cadeau gratuit', `Ma tirelire n'était pas d'accord pour un gros cadeau, alors je t'offre mille bisous gratuits. Bonne fête {role} !`],
    ['🛋️', 'Le jour de repos', `Bonne fête {role} ! Aujourd'hui, tu as le droit de te reposer. Enfin... sauf pour me faire un câlin !`],
    ['🚀', 'Jusqu\'aux étoiles', `Je t'aime jusqu'aux étoiles et encore plus loin. Bonne fête {role} ! Merci d'être toujours là pour moi.`],
  ]),
  preado: build('fcd_pr', [
    ['🙈', 'Les mots pas faciles', `Bonne fête {role} ! Je ne le dis pas assez souvent, mais j'ai vraiment de la chance de t'avoir. Merci pour tout, même pour les rappels de ranger ma chambre !`],
    ['💛', 'Le grand merci', `Merci d'être là quand tout va bien, et surtout quand ça va moins bien. Bonne fête {role} !`],
    ['🏅', 'La médaille', `Je te décerne la médaille de {le_la} {meilleur_e} du monde. Elle est imaginaire, mais elle vaut une fortune. Bonne fête {role} !`],
    ['🤝', 'Les complices', `On se dispute parfois, mais tu restes {le_la} {meilleur_e} du monde. Bonne fête {role}, je t'aime !`],
    ['🌟', 'Le modèle', `Tu m'apprends plein de choses sans même t'en rendre compte. Bonne fête {role}, et merci d'être comme tu es !`],
  ]),
  ado: build('fcd_ad', [
    ['💛', 'Les mots vrais', `Bonne fête {role}. Je ne suis pas très fort pour dire ces choses-là, mais merci d'être toujours là, même quand je suis pénible.`],
    ['🛡️', 'Merci pour tout', `Merci de m'avoir supporté, soutenu et poussé quand il le fallait. Bonne fête {role}, tu comptes énormément pour moi.`],
    ['😅', 'Les excuses', `Bonne fête {role} ! Pour les fois où j'ai claqué la porte et oublié de répondre : pardon, et merci de rester malgré tout. Je t'aime.`],
    ['🌱', 'Ce que j\'ai appris', `Une grande partie de ce que je suis, c'est grâce à toi. Bonne fête {role}, et merci pour tout ce que tu fais, vu et invisible.`],
    ['☕', 'Le grand jour', `Bonne fête {role} ! Aujourd'hui, c'est moi qui m'occupe de tout : tu ne lèves pas le petit doigt. Je t'aime.`],
  ]),
};

/** Modèles utilisés quand l'âge de l'enfant n'est pas connu. */
export const FROM_CHILD_PARENTDAY: FromChildMessage[] = [
  ...FROM_CHILD_PARENTDAY_BY_AGE.tout_petit.slice(0, 2),
  ...FROM_CHILD_PARENTDAY_BY_AGE.petit.slice(0, 2),
  ...FROM_CHILD_PARENTDAY_BY_AGE.preado.slice(0, 2),
  ...FROM_CHILD_PARENTDAY_BY_AGE.ado.slice(0, 2),
];
