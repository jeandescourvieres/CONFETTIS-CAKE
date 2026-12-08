// Messages écrits de la part d'un enfant à un proche (autre que son parent) — anniversaire ou fête
// {prenom} = prénom du destinataire
import type { FromChildMessage } from './fromChildMessages';

export const FROM_CHILD_OTHER_BIRTHDAY: FromChildMessage[] = [
  {
    id: 'fco_b01', emoji: '🎂', label: 'Le classique',
    occasion: 'birthday',
    text: `Joyeux anniversaire {prenom} ! 🎂 J'espère que tu auras plein de cadeaux, plein de gâteau et plein de câlins. Je pense fort à toi aujourd'hui. Bisous ! 💛`,
  },
  {
    id: 'fco_b02', emoji: '🎈', label: 'Le gourmand',
    occasion: 'birthday',
    text: `{prenom}, c'est ton anniversaire ! 🎈 Je te souhaite une journée magnifique, avec le plus gros gâteau du monde. Et si tu veux, je t'aide à goûter... juste pour vérifier que c'est bon. 😄 Gros bisous !`,
  },
  {
    id: 'fco_b03', emoji: '🥹', label: 'Le tendre',
    occasion: 'birthday',
    text: `Bon anniversaire {prenom} ! 🎂 Je voulais te dire que tu comptes beaucoup pour moi. Je te souhaite plein de belles choses cette année. Je t'envoie un énorme câlin ! 🤗`,
  },
  {
    id: 'fco_b04', emoji: '🎁', label: 'Le dessin imaginaire',
    occasion: 'birthday',
    text: `{prenom}, joyeux anniversaire ! 🎁 J'avais prévu de te faire un super dessin, mais il est encore en préparation. En attendant, je te l'envoie par la pensée, avec plein de coeurs et de paillettes. ✨ Bisous !`,
  },
  {
    id: 'fco_b05', emoji: '🎉', label: 'Le fêtard',
    occasion: 'birthday',
    text: `Hip hip hip hourra {prenom} ! 🎉 Aujourd'hui c'est ton anniversaire, alors on danse, on rigole et on mange du gâteau ! Je te souhaite une journée géniale. Je t'aime fort ! 💃`,
  },
  {
    id: 'fco_b06', emoji: '⭐', label: 'Le voeu',
    occasion: 'birthday',
    text: `Joyeux anniversaire {prenom} ! ⭐ J'ai fait un voeu pour toi quand j'ai soufflé sur une bougie dans ma tête : que tu sois heureux ou heureuse toute l'année. J'espère qu'il se réalisera ! Bisous 💛`,
  },
];

export const FROM_CHILD_OTHER_NAMEDAY: FromChildMessage[] = [
  {
    id: 'fco_n01', emoji: '🌸', label: 'Le classique',
    occasion: 'nameday',
    text: `Bonne fête {prenom} ! 🌸 Je te souhaite une très belle journée, pleine de sourires et de bonnes surprises. Je pense fort à toi. Bisous ! 💛`,
  },
  {
    id: 'fco_n02', emoji: '💐', label: 'Le bouquet',
    occasion: 'nameday',
    text: `{prenom}, c'est ta fête aujourd'hui ! 💐 Je t'offre un énorme bouquet imaginaire, avec toutes les fleurs que tu préfères. Bonne fête et gros bisous ! 🌷`,
  },
  {
    id: 'fco_n03', emoji: '🤗', label: 'Le câlin',
    occasion: 'nameday',
    text: `Bonne fête {prenom} ! 🤗 Aujourd'hui, c'est ton jour. Je t'envoie un grand câlin et plein de gentilles pensées. J'espère que tu passeras une super journée ! 💛`,
  },
  {
    id: 'fco_n04', emoji: '🎉', label: 'Le joyeux',
    occasion: 'nameday',
    text: `Youhou {prenom} ! 🎉 Bonne fête ! Je te souhaite une journée remplie de rires, de gourmandises et de belles surprises. Fais la fête comme il se doit ! Bisous ! 🥳`,
  },
  {
    id: 'fco_n05', emoji: '🌟', label: 'Le gentil mot',
    occasion: 'nameday',
    text: `Bonne fête {prenom} ! 🌟 Je voulais te faire un petit mot tout doux pour te dire que je pense à toi. Passe une belle journée. À bientôt pour un gros bisou ! 💌`,
  },
  {
    id: 'fco_n06', emoji: '🍰', label: 'Le gâteau',
    occasion: 'nameday',
    text: `{prenom}, bonne fête ! 🍰 Je te souhaite une journée toute douce comme un gâteau au chocolat. Et si tu en as un, garde-moi une part ! 😄 Gros bisous !`,
  },
];
