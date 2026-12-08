// Messages d'enfant vers une autre personne (proche, tiers), par tranche d'âge.
// {prenom} = prénom du destinataire
import type { FromChildMessage } from './fromChildMessages';

type Band = 'tout_petit' | 'petit' | 'preado' | 'ado';
type Row = [emoji: string, label: string, text: string];

function build(prefix: string, occasion: 'birthday' | 'nameday', rows: Row[]): FromChildMessage[] {
  return rows.map(([emoji, label, text], i) => ({
    id: `${prefix}_${String(i + 1).padStart(2, '0')}`,
    emoji,
    label,
    occasion,
    text,
  }));
}

export const OTHER_BIRTHDAY_BY_AGE: Record<Band, FromChildMessage[]> = {
  tout_petit: build('fco_b_tp', 'birthday', [
    ['🥰', 'Le petit câlin', `Joyeux anniversaire {prenom} ! Je te souhaite plein de belles choses et un très gros gâteau. Gros bisous !`],
    ['🎈', 'Les ballons magiques', `Je voudrais t'offrir plein de ballons de toutes les couleurs. Joyeux anniversaire {prenom} ! Plein de bisous !`],
    ['🎨', 'Le petit dessin', `Pour ton anniversaire, je voudrais te faire un dessin avec plein de couleurs. Joyeux anniversaire {prenom} ! Gros bisous !`],
    ['🍰', 'Le petit gourmand', `Joyeux anniversaire {prenom} ! J'espère que ton gâteau sera aussi gros qu'une maison. Gros bisous !`],
    ['☀️', 'Le rayon de soleil', `J'espère que tu vas beaucoup rigoler aujourd'hui. Joyeux anniversaire {prenom} ! Plein de bisous !`],
    ['🦋', 'Les bisous volants', `Je t'envoie des bisous qui volent comme des papillons. Joyeux anniversaire {prenom} ! Encore des bisous !`],
    ['🎁', 'Le cadeau magique', `Si j'avais une baguette magique, je te ferais plein de cadeaux. Joyeux anniversaire {prenom} ! Gros bisous !`],
    ['🐘', 'Le bisou géant', `Joyeux anniversaire {prenom} ! Je t'envoie un bisou aussi gros qu'un éléphant. Plein de petits bisous aussi !`],
    ['🌈', 'Toutes les couleurs', `Je te souhaite une journée avec plein de jolies couleurs et de sourires. Joyeux anniversaire {prenom} ! Gros bisous !`],
    ['⭐', 'La petite étoile', `Joyeux anniversaire {prenom} ! Je te souhaite plein de bonheur jusqu'aux étoiles. Bisous tout doux !`],
  ]),
  petit: build('fco_b_pe', 'birthday', [
    ['🍰', 'Le goûteur officiel', `Joyeux anniversaire {prenom} ! J'espère que ton gâteau sera délicieux. Si tu as besoin de quelqu'un pour vérifier, je veux bien t'aider. Gros bisous !`],
    ['🪄', 'La baguette magique', `Si j'avais une baguette magique, je ferais apparaître une montagne de cadeaux pour toi. Malheureusement, je n'ai pas encore trouvé le bon sort. Joyeux anniversaire {prenom} ! Plein de bisous !`],
    ['🎁', 'La tirelire', `Je voulais t'offrir un cadeau énorme, mais ma tirelire est encore un peu petite. Alors je t'envoie plein de bonnes choses avec ce message. Joyeux anniversaire {prenom} ! Gros bisous !`],
    ['🚀', 'Le message spatial', `Je t'envoie mes souhaits d'anniversaire à la vitesse d'une fusée. Normalement, ils devraient arriver avant la fin de la journée ! Joyeux anniversaire {prenom} ! Mille bisous !`],
    ['🏆', 'La journée des champions', `Aujourd'hui, tu as gagné le droit de faire tout ce qui te plaît. Enfin, c'est moi qui ai inventé cette règle ! Joyeux anniversaire {prenom} ! Gros bisous !`],
    ['🎈', 'La pluie de ballons', `Je voudrais remplir toute une pièce de ballons pour ton anniversaire. Mais je crois que je manquerais de souffle pour tous les gonfler ! Passe une super journée, {prenom}. Plein de bisous !`],
    ['🍀', 'Le bonheur en réserve', `Je te souhaite tellement de bonheur qu'il faudra une grande boîte pour tout ranger. Et peut-être même une deuxième ! Joyeux anniversaire {prenom} ! Gros bisous !`],
    ['📝', 'Le message sans faute', `J'ai essayé d'écrire un très beau message sans faire de faute. Le plus important, c'est de te souhaiter un super anniversaire, {prenom}. J'espère que tu vas bien t'amuser ! Plein de bisous !`],
    ['🦄', `L'anniversaire fantastique`, `Je te souhaite des surprises, des rires et plein de choses merveilleuses. Même une licorne, si j'arrive à en trouver une ! Joyeux anniversaire {prenom} ! Gros bisous !`],
    ['💝', 'Le petit bonheur', `Je pense à toi aujourd'hui et j'espère que tu vas passer une très belle journée. Je te souhaite plein de bonnes surprises. Joyeux anniversaire {prenom} ! Je t'envoie plein de bisous.`],
  ]),
  preado: build('fco_b_pr', 'birthday', [
    ['📱', 'La notification du jour', `Notification importante : aujourd'hui, c'est ton anniversaire ! Je te souhaite un maximum de bonheur et un minimum de choses ennuyeuses. Avec plein de surprises en bonus. Joyeux anniversaire {prenom} ! Gros bisous.`],
    ['🎮', 'Le niveau bonus', `Aujourd'hui, tu débloques un niveau spécial avec des cadeaux, du gâteau et de la bonne humeur. J'espère que tu vas profiter de tous les bonus. Pour le gâteau, je peux éventuellement t'aider. Joyeux anniversaire {prenom} ! Plein de bisous.`],
    ['💰', 'Le budget catastrophe', `J'avais imaginé un cadeau absolument incroyable. Malheureusement, mon budget n'était pas du même avis. Alors je t'envoie un message rempli de bonnes choses, et celui-là est gratuit ! Joyeux anniversaire {prenom} ! Gros bisous.`],
    ['🍰', 'La mission gâteau', `Pour ton anniversaire, je te confie une mission très importante : passer une excellente journée. Il faudra aussi vérifier la qualité du gâteau. C'est une mission que je serais capable de réussir sans entraînement. Joyeux anniversaire {prenom} ! Plein de bisous.`],
    ['📋', 'Le programme officiel', `Voici le programme de ta journée : sourire, profiter et recevoir plein de bonnes surprises. Toute activité ennuyeuse est fortement déconseillée. C'est un programme que j'aimerais bien avoir tous les jours. Joyeux anniversaire {prenom} ! Gros bisous.`],
    ['🧠', 'Le message presque parfait', `J'ai réfléchi longtemps pour trouver un message d'anniversaire original. Enfin, quelques minutes, mais j'ai vraiment réfléchi ! Le plus important, c'est que je te souhaite une journée géniale. Joyeux anniversaire {prenom} ! Plein de bisous.`],
    ['🌍', 'Le bonheur XXL', `Je te souhaite une quantité énorme de bonheur. Tellement énorme qu'il faudrait probablement plusieurs camions pour tout transporter. Heureusement, ça tient aussi dans un petit message. Joyeux anniversaire {prenom} ! Gros bisous.`],
    ['🥹', 'Le sincère', `Je voulais profiter de ton anniversaire pour t'envoyer une petite pensée. J'espère que cette journée sera remplie de moments qui te feront plaisir. Et que les prochains jours seront tout aussi beaux. Joyeux anniversaire {prenom} ! Je t'embrasse.`],
    ['😎', 'La journée exceptionnelle', `Aujourd'hui, je te conseille de ne faire que des choses agréables. C'est un conseil très sérieux venant de quelqu'un qui adore les vacances. J'espère que tu vas bien en profiter. Joyeux anniversaire {prenom} ! Gros bisous.`],
    ['🎁', 'La surprise virtuelle', `Je t'envoie un cadeau virtuel rempli de bonheur, de rires et de bonnes surprises. Il ne prend pas de place et il n'y a même pas besoin de papier cadeau. Plutôt pratique, non ? Joyeux anniversaire {prenom} ! Plein de bisous.`],
  ]),
  ado: build('fco_b_ad', 'birthday', [
    ['🥹', 'Le sincère', `Joyeux anniversaire {prenom} ! Je ne suis pas forcément très à l'aise avec les grands discours, mais je voulais quand même t'écrire quelques mots. J'espère que tu vas passer une excellente journée, avec plein de bonnes surprises. Je te souhaite plein de belles choses pour la suite. Je t'embrasse.`],
    ['📱', 'Le message sans abréviation', `Pour ton anniversaire, j'ai décidé de faire un effort exceptionnel : écrire un vrai message avec des phrases complètes. Comme quoi, tout est possible ! Plus sérieusement, je te souhaite une journée pleine de bonheur et de bons moments. Joyeux anniversaire {prenom} ! Gros bisous.`],
    ['😎', `L'autodérision`, `J'avais prévu de trouver une formule d'anniversaire incroyablement originale. Après quelques minutes de réflexion, je me suis dit que la sincérité ferait très bien l'affaire. Je te souhaite beaucoup de bonheur et une journée vraiment agréable. Joyeux anniversaire {prenom} ! Je t'embrasse.`],
    ['🎁', 'Le cadeau sans emballage', `Je t'envoie plein de bonnes choses pour ton anniversaire. L'avantage, c'est que ça ne nécessite ni papier cadeau ni livraison. Et surtout, c'est sincère. Passe une excellente journée, {prenom}. Gros bisous.`],
    ['🌟', 'Les beaux moments', `J'espère que cette nouvelle année t'apportera plein de belles surprises. Des projets qui se réalisent, des moments agréables et beaucoup de raisons de sourire. C'est tout ce que je te souhaite aujourd'hui. Joyeux anniversaire {prenom} ! Je t'embrasse.`],
    ['🍰', 'Le conseil du jour', `Pour ton anniversaire, je te recommande une journée sans stress, avec un maximum de bonnes choses. C'est un programme que j'approuve personnellement à 100 %. J'espère que tu vas pouvoir en profiter pleinement. Joyeux anniversaire {prenom} ! Gros bisous.`],
    ['💬', 'Sans grand discours', `Je ne vais pas faire un discours interminable, ce n'est pas vraiment mon style. Je voulais simplement prendre un moment pour te souhaiter un très bel anniversaire. J'espère que cette journée te laissera de bons souvenirs. Profite bien, {prenom}. Je t'embrasse.`],
    ['✨', 'Le bonheur au quotidien', `Je te souhaite évidemment un excellent anniversaire, mais aussi plein de belles journées après celle-ci. Des moments simples, des fous rires et de bonnes surprises quand tu ne t'y attends pas. Après tout, le bonheur ne devrait pas être réservé aux occasions spéciales. Joyeux anniversaire {prenom} ! Gros bisous.`],
    ['😂', `L'inspiration en panne`, `J'ai cherché une idée de message original, mais mon cerveau semble avoir pris quelques jours de vacances. Heureusement, je sais au moins ce que je veux te souhaiter. Beaucoup de bonheur, de belles surprises et une journée géniale. Joyeux anniversaire {prenom} ! Je t'embrasse.`],
    ['💝', 'La petite attention', `Même si je ne pense pas toujours à envoyer des messages, aujourd'hui, je tenais à le faire. C'est une belle occasion de te souhaiter tout ce qu'il y a de meilleur. J'espère que tu vas passer une journée qui te ressemble et qui te fait plaisir. Joyeux anniversaire {prenom} ! Gros bisous.`],
  ]),
};

export const OTHER_NAMEDAY_BY_AGE: Record<Band, FromChildMessage[]> = {
  tout_petit: build('fco_n_tp', 'nameday', [
    ['🌸', 'La petite fleur', `Bonne fête {prenom} ! Je voudrais t'offrir une jolie fleur. Gros bisous !`],
    ['🐻', 'Le petit ourson', `Je t'envoie un gros câlin d'ourson. Bonne fête {prenom} ! Plein de bisous !`],
    ['☀️', 'Le petit soleil', `Bonne fête {prenom} ! Je te souhaite une journée pleine de soleil. Gros bisous !`],
    ['🐞', 'Le porte-bonheur', `Je t'envoie une petite coccinelle pour te porter bonheur. Bonne fête {prenom} ! Plein de bisous !`],
    ['🎨', 'Le dessin du cœur', `Je voudrais te faire un dessin avec plein de petits cœurs. Bonne fête {prenom} ! Gros bisous !`],
    ['🍬', 'Les mots sucrés', `Bonne fête {prenom} ! Je te souhaite une journée aussi douce que des bonbons. Bisous tout doux !`],
    ['🪄', 'La formule magique', `Abracadabra, plein de bonheur pour toi ! Bonne fête {prenom} ! Gros bisous !`],
    ['🐰', 'Les bisous du lapin', `Je t'envoie des bisous qui sautent comme des petits lapins. Bonne fête {prenom} ! Encore plein de bisous !`],
    ['😊', 'Le grand sourire', `Bonne fête {prenom} ! J'espère que tu vas sourire toute la journée. Gros bisous !`],
    ['💌', 'Le petit message', `Je pense à toi aujourd'hui, {prenom}. Je te souhaite une très bonne fête. Plein de bisous !`],
  ]),
  petit: build('fco_n_pe', 'nameday', [
    ['🪄', 'La journée enchantée', `Si je pouvais faire de la magie, je remplirais ta journée de bonnes surprises. Je vais encore m'entraîner un peu ! Bonne fête {prenom} ! Gros bisous !`],
    ['📦', 'Le colis de bonheur', `Je t'envoie un énorme colis rempli de sourires et de bonne humeur. Il est invisible, mais je te promets qu'il est bien rempli ! Bonne fête {prenom} ! Plein de bisous !`],
    ['🐦', 'Le petit messager', `J'aurais bien demandé à un oiseau de venir te souhaiter ta fête. Mais je ne parle pas encore la langue des oiseaux ! Alors je te le dis moi-même : bonne fête {prenom} ! Gros bisous !`],
    ['🏅', 'La médaille du jour', `Aujourd'hui, je te donne une médaille spéciale pour ta fête. Elle est faite de bonheur, de sourires et de bonnes surprises. Bonne fête {prenom} ! Mille bisous !`],
    ['🍀', 'Le trèfle magique', `Si je trouve un trèfle à quatre feuilles, je le garderai pour toi. En attendant, je te souhaite beaucoup de chance et de bonheur. Bonne fête {prenom} ! Gros bisous !`],
    ['🌼', 'Le jardin des sourires', `Je voudrais faire pousser des fleurs qui donnent le sourire. Je t'en offrirais un énorme bouquet aujourd'hui. Bonne fête {prenom} ! Plein de bisous !`],
    ['📢', `L'annonce importante`, `Attention, j'ai une annonce très importante à faire ! Aujourd'hui, c'est la fête de {prenom}. Alors je te souhaite une journée géniale ! Gros bisous !`],
    ['🧸', 'La réserve de câlins', `J'ai une grande réserve de câlins et de bisous. Aujourd'hui, je t'en envoie une bonne partie. Bonne fête {prenom} ! Bisous tout doux !`],
    ['🌟', 'La pluie de bonheur', `Je te souhaite une pluie de bonheur, mais sans avoir besoin de parapluie. Et aussi plein de choses qui te font sourire. Bonne fête {prenom} ! Gros bisous !`],
    ['💌', 'La petite pensée', `Je voulais simplement te dire que je pense à toi aujourd'hui. J'espère que tu vas passer une journée remplie de jolies surprises. Bonne fête {prenom} ! Plein de bisous !`],
  ]),
  preado: build('fco_n_pr', 'nameday', [
    ['📢', `L'information essentielle`, `Attention, information de la plus haute importance : aujourd'hui, c'est ta fête ! Je te souhaite une journée pleine de bonne humeur. Les soucis peuvent attendre demain, ou même après-demain. Bonne fête {prenom} ! Gros bisous.`],
    ['🔋', 'La recharge de bonheur', `Je t'envoie une recharge complète de bonne humeur. Normalement, elle devrait durer toute la journée. Et si elle fonctionne bien, je peux même t'en envoyer une autre demain. Bonne fête {prenom} ! Plein de bisous.`],
    ['🏆', 'Le diplôme imaginaire', `Je t'offre aujourd'hui un diplôme très spécial : celui de la personne à qui je souhaite une excellente fête. Il n'est reconnu par aucune école, mais il est fait avec beaucoup de gentillesse. Et c'est déjà pas mal ! Bonne fête {prenom} ! Gros bisous.`],
    ['📱', 'Le message sans devoir', `Pour une fois, j'écris un texte qui n'est pas un devoir pour l'école. Et franchement, c'est beaucoup plus agréable ! Je voulais simplement te souhaiter une très belle journée. Bonne fête {prenom} ! Plein de bisous.`],
    ['🍀', 'La chance illimitée', `Je te souhaite plein de chance, de bonheur et de bonnes surprises. Si je pouvais, je t'offrirais un abonnement illimité à tout ça. Ce serait sûrement le meilleur abonnement du monde. Bonne fête {prenom} ! Gros bisous.`],
    ['🥹', 'La pensée sincère', `Je ne trouve pas toujours les mots les plus originaux. Mais aujourd'hui, j'avais simplement envie de penser à toi et de te souhaiter de belles choses. J'espère que ta journée sera aussi agréable que possible. Bonne fête {prenom} ! Je t'embrasse.`],
    ['😇', `L'effort exceptionnel`, `J'ai décidé de faire un effort pour écrire un joli message aujourd'hui. Sans abréviation et sans répondre juste par un emoji ! J'espère qu'il te fera sourire. Bonne fête {prenom} ! Gros bisous.`],
    ['🌈', 'La météo idéale', `Je prévois aujourd'hui beaucoup de sourires, quelques surprises et un grand soleil de bonne humeur. Aucun nuage de mauvaise humeur n'est prévu. Enfin, c'est ma météo personnelle ! Bonne fête {prenom} ! Plein de bisous.`],
    ['🎉', 'Le jour spécial', `Je trouve que toutes les occasions de passer une bonne journée sont bonnes à prendre. Aujourd'hui, tu en as une excellente. Alors j'espère que tu vas en profiter au maximum. Bonne fête {prenom} ! Gros bisous.`],
    ['✨', 'Les petites choses', `Je te souhaite plein de petits moments qui font du bien. Des surprises, des sourires et de bonnes nouvelles. Parfois, il ne faut pas grand-chose pour passer une super journée. Bonne fête {prenom} ! Je t'embrasse.`],
  ]),
  ado: build('fco_n_ad', 'nameday', [
    ['💬', 'Tout simplement', `Je voulais simplement prendre un moment pour te souhaiter une très belle fête. Pas besoin d'un grand discours pour envoyer une pensée sincère. J'espère que tu vas passer une journée agréable, avec plein de raisons de sourire. Bonne fête {prenom} ! Je t'embrasse.`],
    ['📱', 'La notification inhabituelle', `Pour une fois, je ne me contente pas d'envoyer un emoji ou deux mots. J'ai même pris le temps d'écrire plusieurs phrases ! Tout ça pour te souhaiter une excellente journée. Bonne fête {prenom} ! Gros bisous.`],
    ['🍀', 'Les bonnes choses', `Je te souhaite plein de petits bonheurs, de bonnes nouvelles et de moments agréables. Et surtout, le temps d'en profiter. C'est parfois ce qui manque le plus. Bonne fête {prenom} ! Je t'embrasse.`],
    ['😏', `L'effort rédactionnel`, `Aujourd'hui, j'ai décidé de faire travailler mon imagination en dehors des heures de cours. Le résultat n'est peut-être pas un chef-d'œuvre littéraire, mais l'intention est sincère. Je te souhaite une très belle journée. Bonne fête {prenom} ! Gros bisous.`],
    ['🌿', 'La journée tranquille', `Je te souhaite une journée sans stress, sans complications et avec beaucoup de bonnes surprises. Un programme plutôt simple, mais qui me paraît excellent. J'espère que tu pourras en profiter pleinement. Bonne fête {prenom} ! Je t'embrasse.`],
    ['✨', 'La petite pensée', `Il y a des occasions qui permettent de penser un peu plus particulièrement aux autres. Aujourd'hui en fait partie. Alors je voulais t'envoyer quelques mots et te souhaiter plein de belles choses. Bonne fête {prenom} ! Gros bisous.`],
    ['😄', 'Le message presque original', `J'aurais pu chercher une citation très profonde pour te souhaiter ta fête. Mais je préfère écrire quelque chose qui vient de moi, même si c'est moins impressionnant. J'espère que tu vas passer une excellente journée. Bonne fête {prenom} ! Je t'embrasse.`],
    ['☀️', 'La bonne humeur', `Je te souhaite une journée remplie de bonne humeur et de moments qui font plaisir. Avec, si possible, quelques bonnes surprises supplémentaires. On n'en a jamais trop ! Bonne fête {prenom} ! Gros bisous.`],
    ['🫶', 'La sincérité', `Je ne suis pas forcément du genre à écrire de longs messages. Mais je trouve important de prendre le temps de souhaiter de belles choses aux personnes que je connais. Aujourd'hui, c'est à toi que j'adresse cette petite pensée. Bonne fête {prenom} ! Je t'embrasse.`],
    ['🌈', 'Le meilleur pour la suite', `Je te souhaite une très belle fête, mais aussi plein de bonnes choses pour les jours qui viennent. Des projets qui avancent, des moments qui font sourire et de belles découvertes. J'espère que la journée d'aujourd'hui sera un bon début. Bonne fête {prenom} ! Gros bisous.`],
  ]),
};
