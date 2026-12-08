// Messages d'enfant vers son parent, par tranche d'âge.
// {role} = Maman ou Papa, {le_la} / {meilleur_e} = accords selon le parent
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

export const PARENT_BIRTHDAY_BY_AGE: Record<Band, FromChildMessage[]> = {
  tout_petit: build('fcp_b_tp', 'birthday', [
    ['🥰', 'Le gros câlin', `Joyeux anniversaire {role} ! Je t'aime plus gros que le plus gros des gâteaux. Plein de bisous !`],
    ['🎂', 'Le petit gourmand', `C'est ton anniversaire, {role} ! On va manger du gâteau et faire des câlins. Je t'aime fort !`],
    ['🦸', 'Mon super-héros', `Tu sais tout faire, même les câlins magiques ! Joyeux anniversaire {role}. Gros bisous d'amour !`],
    ['🌈', 'Le petit rayon de soleil', `Aujourd'hui, je veux que tu rigoles toute la journée. Joyeux anniversaire {role} ! Je t'aime jusqu'au ciel !`],
    ['🤗', 'La montagne de bisous', `Pour ton anniversaire, je te donne mille bisous. Et encore mille après ! Je t'aime fort, {role}.`],
    ['🧸', 'Le petit trésor', `Joyeux anniversaire {role} ! Je te prête même mon doudou aujourd'hui. Gros câlins d'amour !`],
    ['🌙', `Jusqu'à la lune`, `Je t'aime jusqu'à la lune et encore plus loin. Joyeux anniversaire {role} ! Plein de bisous tout doux !`],
    ['🎁', 'Le plus beau cadeau', `Ton cadeau, c'est moi et tous mes bisous ! Joyeux anniversaire {role}. Je t'aime très fort !`],
    ['🦋', 'Le petit bonheur', `J'aime quand tu me fais rire et quand tu me prends dans tes bras. Joyeux anniversaire {role} ! Gros bisous !`],
    ['🍰', 'La petite négociation', `Joyeux anniversaire {role} ! Je peux avoir deux morceaux de gâteau pour te faire plaisir ? Je t'aime fort !`],
  ]),
  petit: build('fcp_b_pe', 'birthday', [
    ['😇', 'La promesse presque impossible', `Joyeux anniversaire {role} ! Aujourd'hui, je vais essayer de ranger ma chambre sans que tu me le demandes. Mais je ne promets rien pour demain ! Gros bisous, je t'aime.`],
    ['🎁', 'Le cadeau gratuit', `Je voulais t'acheter un énorme cadeau, mais ma tirelire n'était pas d'accord. Alors je t'offre plein de bisous gratuits. Joyeux anniversaire {role} ! Je t'aime très fort.`],
    ['🏆', 'Le championnat des parents', `Si on faisait un concours des meilleurs parents du monde, tu gagnerais la coupe. Et moi, je pourrais la mettre dans ma chambre ! Joyeux anniversaire {role} ! Plein de bisous.`],
    ['🍰', 'Le spécialiste du gâteau', `Joyeux anniversaire {role} ! Je veux bien t'aider à manger ton gâteau, même si c'est beaucoup de travail. Tu peux toujours compter sur moi ! Gros bisous d'amour.`],
    ['🪄', 'Le pouvoir magique', `Si j'avais une baguette magique, je te donnerais plein de bonheur et des vacances sans fin. Et je viendrais avec toi, évidemment ! Joyeux anniversaire {role} ! Je t'aime fort.`],
    ['🤫', 'Le secret', `Je vais te dire un secret : j'ai beaucoup de chance de t'avoir. Même quand tu me demandes d'aller me coucher. Joyeux anniversaire {role} ! Gros câlins.`],
    ['🧹', 'Le jour de repos', `Aujourd'hui, tu as le droit de ne rien faire. Enfin, sauf me faire des câlins ! Joyeux anniversaire {role} ! Je t'aime très fort.`],
    ['🚀', `L'amour intergalactique`, `Je t'aime jusqu'à la Lune, jusqu'à Mars et jusqu'à toutes les planètes que je ne connais pas. Ça fait vraiment beaucoup ! Joyeux anniversaire {role} ! Mille bisous.`],
    ['📝', 'Le devoir préféré', `Si je devais écrire une rédaction sur {role}, j'aurais plein de belles choses à raconter. Et pour une fois, je n'aurais même pas besoin d'aide ! Joyeux anniversaire {role} ! Gros bisous.`],
    ['🥹', 'Le petit merci', `Merci de me faire rire, de m'aider et de me consoler quand ça ne va pas. J'adore tous les moments qu'on passe ensemble. Joyeux anniversaire {role} ! Je t'aime de tout mon cœur.`],
  ]),
  preado: build('fcp_b_pr', 'birthday', [
    ['😎', `L'enfant presque parfait`, `Joyeux anniversaire {role} ! Je voulais t'offrir un cadeau exceptionnel, mais j'ai pensé que tu m'avais déjà. Difficile de faire mieux, non ? Plus sérieusement, merci pour tout ce que tu fais pour moi. Gros bisous, je t'aime.`],
    ['📱', 'La notification importante', `Attention, notification très importante : c'est ton anniversaire ! Aujourd'hui, tu as droit à une journée spéciale. Je vais même essayer de poser mon téléphone un peu plus longtemps que d'habitude. Profite bien de ta journée, {role} ! Je t'aime fort.`],
    ['🧹', 'Le miracle annoncé', `Pour ton anniversaire, je vais peut-être ranger ma chambre. Oui, tu as bien lu. Les miracles existent, surtout les jours importants. Joyeux anniversaire {role} ! Plein de bisous.`],
    ['🏆', 'Le classement officiel', `J'ai fait un classement des meilleurs parents du monde. Tu arrives en première position, évidemment. Le jury, c'est moi, mais il est totalement impartial. Joyeux anniversaire {role} ! Je t'aime énormément.`],
    ['🎮', 'Le niveau supérieur', `Aujourd'hui, tu passes au niveau supérieur dans le jeu de la vie. Tu débloques des bisous illimités et une journée pleine de surprises. Pour le rangement automatique de ma chambre, il faudra attendre la prochaine mise à jour. Joyeux anniversaire {role} ! Gros bisous.`],
    ['🥹', 'Sans plaisanter', `Je ne te le dis peut-être pas assez souvent, mais j'adore passer du temps avec toi. Même quand on ne fait rien de spécial. Merci d'être toujours là quand j'en ai besoin. Joyeux anniversaire {role} ! Je t'aime très fort.`],
    ['🧠', 'Le grand mystère', `Je ne comprends toujours pas comment tu arrives à savoir ce que je fais sans même me regarder. C'est sûrement un pouvoir réservé aux parents. Aujourd'hui, tu peux utiliser tes pouvoirs pour profiter de ta journée. Joyeux anniversaire {role} ! Gros bisous.`],
    ['🎁', 'Le budget limité', `J'avais prévu un cadeau incroyable, mais mon budget était beaucoup moins incroyable. Heureusement, les câlins et les mots gentils ne coûtent rien. Et j'en ai plein en réserve pour toi. Joyeux anniversaire {role} ! Je t'aime fort.`],
    ['🍰', 'Le partage équitable', `Joyeux anniversaire {role} ! Aujourd'hui, tout tourne autour de toi. Sauf le gâteau, qu'il faudra évidemment partager avec moi. Je te souhaite une journée aussi géniale que toi. Plein de bisous.`],
    ['💖', 'Mon repère', `Même quand je râle ou que je fais semblant de tout savoir, j'ai encore beaucoup besoin de toi. Tu rends les journées difficiles un peu plus faciles. Et les bonnes journées encore meilleures. Joyeux anniversaire {role} ! Je t'aime de tout mon cœur.`],
  ]),
  ado: build('fcp_b_ad', 'birthday', [
    ['🥹', 'Le sincère', `Joyeux anniversaire {role} ! Je sais que je ne suis pas toujours à l'aise pour exprimer ce que je ressens. Mais je remarque tout ce que tu fais pour moi, même si je ne le montre pas forcément. J'espère que cette journée te fera autant de bien que tu m'en fais au quotidien. Je t'aime fort.`],
    ['😏', `L'autodérision`, `Joyeux anniversaire {role} ! Après réflexion, avoir un enfant aussi exceptionnel que moi était déjà un très beau cadeau. Bon, avec quelques défauts et des mises à jour encore nécessaires. Merci de supporter toutes mes versions. Profite bien de ta journée ! Gros bisous.`],
    ['📱', `L'ado connecté`, `Pour ton anniversaire, je pourrais t'offrir quelque chose de vraiment rare : toute mon attention, sans écran. C'est une offre exceptionnelle, valable aujourd'hui seulement. Plus sérieusement, j'espère que tu vas passer une magnifique journée. Tu le mérites largement. Je t'aime fort, {role}.`],
    ['❤️', `Les choses qu'on ne dit pas`, `Je ne prends pas toujours le temps de te dire à quel point tu comptes pour moi. Peut-être parce que je pense que tu le sais déjà. Mais aujourd'hui, c'est l'occasion de te le rappeler. Joyeux anniversaire {role}, et merci d'être toujours là. Je t'aime.`],
    ['🧠', 'La sagesse parentale', `Joyeux anniversaire {role} ! Il paraît qu'avec le temps, on devient de plus en plus sage. Ça expliquerait pourquoi tu as parfois raison, même quand je refuse de l'admettre. Je te souhaite une journée pleine de bonheur. Gros bisous.`],
    ['🤝', 'Mon soutien', `Merci de croire en moi, même quand je doute. Merci aussi de me laisser grandir, faire mes choix et parfois mes erreurs. Je sais que je pourrai toujours compter sur toi, et ça compte énormément. Joyeux anniversaire {role} ! Je t'aime très fort.`],
    ['😂', 'La journée sans négociation', `Aujourd'hui, je t'offre une journée presque sans négociation. Pas de « encore cinq minutes », pas de « j'arrive » qui dure une demi-heure. Enfin, je vais faire de mon mieux. Joyeux anniversaire {role}, profite de cette offre exceptionnelle ! Gros bisous.`],
    ['🌟', 'La personne essentielle', `Plus je grandis, plus je comprends certaines choses que tu fais pour moi depuis toujours. Je ne te remercie probablement pas assez pour tout ça. Alors aujourd'hui, je voulais te souhaiter bien plus qu'un simple joyeux anniversaire. Je te souhaite tout le bonheur que tu mérites. Je t'aime fort, {role}.`],
    ['🎁', 'Le cadeau immatériel', `J'ai cherché une idée de cadeau originale, mais ce n'est pas si facile. Alors je t'offre quelque chose de sincère : toute ma reconnaissance pour ce que tu fais et pour la personne que tu es. Même si je ne le dis pas tous les jours, tu comptes énormément pour moi. Joyeux anniversaire {role} ! Je t'embrasse fort.`],
    ['💬', 'Sans grand discours', `Je pourrais écrire un très long message, mais tu sais que ce n'est pas forcément mon style. Alors je vais faire simple. Merci pour ta présence, ta patience et tous nos moments ensemble. Joyeux anniversaire {role}, je te souhaite une superbe journée. Je t'aime.`],
  ]),
};

export const PARENT_NAMEDAY_BY_AGE: Record<Band, FromChildMessage[]> = {
  tout_petit: build('fcp_n_tp', 'nameday', [
    ['❤️', 'Tout mon amour', `Bonne fête {role} ! Mon petit cœur t'aime très fort. Gros bisous !`],
    ['🌸', 'La petite fleur', `Je voudrais te donner toutes les fleurs du jardin. Bonne fête {role} ! Plein de bisous !`],
    ['🐻', `Le câlin d'ourson`, `Aujourd'hui, je te fais un câlin aussi gros qu'un ours. Bonne fête {role} ! Je t'aime fort !`],
    ['☀️', 'Mon soleil', `Quand tu es là, j'ai envie de sourire. Bonne fête {role} ! Gros bisous d'amour !`],
    ['🎨', 'Le petit artiste', `Je vais te faire un dessin avec plein de cœurs. Bonne fête {role} ! Je t'aime très fort !`],
    ['🐘', 'Le géant des bisous', `Je t'envoie des bisous gros comme des éléphants. Bonne fête {role} ! Je t'aime !`],
    ['✨', 'La journée magique', `Aujourd'hui, c'est ta fête et je veux te faire plein de câlins. Tu es mon parent préféré, {role} ! Gros bisous !`],
    ['🐞', 'Le porte-bonheur', `Je voudrais que tu sois toujours avec moi pour jouer. Bonne fête {role} ! Plein de bisous tout doux !`],
    ['🍓', 'Le petit cœur sucré', `Je t'aime plus que les bonbons et les fraises. Et ça fait beaucoup ! Bonne fête {role}, gros bisous !`],
    ['💝', 'Le cadeau invisible', `J'ai un cadeau pour toi : plein d'amour dans mon cœur. Bonne fête {role} ! Je t'aime fort !`],
  ]),
  petit: build('fcp_n_pe', 'nameday', [
    ['🏅', `La médaille d'or`, `Aujourd'hui, je te donne la médaille de {le_la} {meilleur_e} {role} du monde. Je l'ai fabriquée dans ma tête, mais elle vaut très cher ! Bonne fête {role} ! Gros bisous.`],
    ['😇', `L'enfant modèle`, `Pour ta fête, je vais essayer de ne pas faire de bêtises. Je vais vraiment faire des efforts, promis ! Bonne fête {role} ! Je t'aime fort.`],
    ['💰', 'La tirelire', `Je n'ai pas assez d'argent pour t'offrir un château. Mais j'ai assez de bisous pour remplir toutes ses chambres. Bonne fête {role} ! Plein de câlins.`],
    ['🌟', 'La bonne étoile', `Je crois que j'ai une bonne étoile qui m'a donné le meilleur des parents. Elle a vraiment bien choisi ! Bonne fête {role} ! Gros bisous d'amour.`],
    ['📚', 'La meilleure leçon', `Tu m'apprends plein de choses, même celles qu'on n'apprend pas à l'école. Comme faire des câlins qui réparent les gros chagrins. Bonne fête {role} ! Je t'aime très fort.`],
    ['🎈', 'La journée spéciale', `Aujourd'hui, c'est ta journée et je veux que tu sois de bonne humeur. Je vais même essayer de ne pas te demander trop de choses ! Bonne fête {role} ! Mille bisous.`],
    ['🐨', 'Le câlin collant', `Pour ta fête, je vais m'accrocher à toi comme un koala. Attention, tu risques d'avoir beaucoup de câlins ! Bonne fête {role} ! Je t'aime fort.`],
    ['🍀', 'La chance', `Quand je pense à toutes les personnes du monde, je trouve que j'ai beaucoup de chance de t'avoir. Je ne voudrais pas t'échanger, même contre un magasin de jouets ! Bonne fête {role} ! Gros bisous.`],
    ['🦸', 'Les super-pouvoirs', `Tu retrouves mes affaires quand je ne les trouve plus et tu sais toujours comment me faire sourire. Je crois que tu as des super-pouvoirs ! Bonne fête {role} ! Plein de bisous.`],
    ['💌', 'Le message du cœur', `Je ne sais pas toujours comment te dire que je t'aime. Alors aujourd'hui, je te l'écris en très grand dans ma tête. Bonne fête {role} ! Je t'aime, je t'aime, je t'aime !`],
  ]),
  preado: build('fcp_n_pr', 'nameday', [
    ['😏', `La preuve d'amour`, `Bonne fête {role} ! Aujourd'hui, je vais essayer de répondre du premier coup quand tu m'appelles. Tu vois, je suis capable de grandes preuves d'amour. Merci pour tout ce que tu fais pour moi. Gros bisous.`],
    ['🏆', 'Le diplôme officiel', `Je te décerne officiellement le diplôme de {le_la} {meilleur_e} {role} du monde. Les épreuves étaient difficiles : patience, câlins, conseils et recherche d'affaires perdues. Tu as réussi haut la main. Bonne fête {role} ! Je t'aime très fort.`],
    ['🔋', `La batterie d'amour`, `Si mes bisous étaient une batterie, tu serais à 100 % toute la journée. Et même plus, si c'était possible. Aujourd'hui, je te souhaite plein de petits bonheurs. Bonne fête {role} ! Gros bisous.`],
    ['🛋️', 'Le repos mérité', `Aujourd'hui, tu mérites une journée tranquille. Je vais donc limiter mes demandes à quelque chose de raisonnable. Enfin, raisonnable selon moi. Bonne fête {role} ! Je t'aime fort.`],
    ['🧩', 'Les petits moments', `J'aime nos discussions, nos fous rires et même nos moments où on ne fait rien. Ce sont souvent les petites choses qui font les meilleurs souvenirs. Merci de partager tout ça avec moi. Bonne fête {role} ! Plein de bisous.`],
    ['🪄', 'Le pouvoir des parents', `Tu sais retrouver ce que j'ai perdu, répondre à mes questions et me rassurer quand je m'inquiète. Franchement, c'est presque de la magie. Je suis vraiment bien avec toi. Bonne fête {role} ! Je t'aime fort.`],
    ['📢', `L'annonce officielle`, `Avis à toute la famille : aujourd'hui, c'est la fête de {role} ! Les sourires et les câlins sont fortement recommandés. Les petites contrariétés sont interdites jusqu'à demain. Bonne fête ! Gros bisous d'amour.`],
    ['😇', 'Les bonnes résolutions', `Pour ta fête, je voulais prendre de bonnes résolutions. Ranger mes affaires, écouter du premier coup et arrêter de négocier. Bon, je vais peut-être commencer par te faire un gros câlin. Bonne fête {role} ! Je t'aime.`],
    ['💬', 'Les mots importants', `Parfois, je trouve plus facile de faire une blague que de dire ce que je ressens. Mais aujourd'hui, je veux simplement te dire merci. Merci d'être toi et d'être là pour moi. Bonne fête {role} ! Je t'aime énormément.`],
    ['🌍', 'Le meilleur endroit', `On pourrait aller n'importe où dans le monde, je crois que je serais bien du moment que tu es là. Même si je préférerais quand même un endroit avec du Wi-Fi. Bonne fête {role} ! Passe une super journée. Gros bisous.`],
  ]),
  ado: build('fcp_n_ad', 'nameday', [
    ['❤️', `L'essentiel`, `Bonne fête {role} ! Je sais que je ne dis pas toujours les choses importantes au bon moment. Alors aujourd'hui, je profite de l'occasion pour te remercier d'être là, quoi qu'il arrive. Ta présence compte beaucoup plus que tu ne l'imagines. Je t'aime fort.`],
    ['😎', `L'ado reconnaissant`, `Bonne fête {role} ! Merci de survivre à mes changements d'humeur, à mes réponses parfois très courtes et à mon fameux « j'arrive ». Je reconnais que ça demande un certain talent. Derrière tout ça, il y a quand même énormément d'amour. Gros bisous.`],
    ['🫶', 'La pudeur', `Les grandes déclarations, ce n'est pas vraiment mon truc. Mais ça ne veut pas dire que je ne ressens pas les choses. Je voulais simplement te dire que tu occupes une place énorme dans ma vie. Bonne fête {role} ! Je t'aime.`],
    ['🏅', 'La patience légendaire', `Bonne fête {role} ! Si la patience était une discipline olympique, tu aurais probablement plusieurs médailles grâce à moi. Merci de continuer à croire en mes progrès. Et surtout, merci pour tous les bons moments qu'on partage. Je t'embrasse fort.`],
    ['🌿', 'Grandir ensemble', `En grandissant, je me rends compte que tu m'as transmis bien plus que je ne le pensais. Des valeurs, des habitudes et une façon de voir certaines choses. Même si je construis peu à peu mon propre chemin, tu en feras toujours partie. Bonne fête {role} ! Je t'aime très fort.`],
    ['📲', 'Le message inhabituel', `Pour une fois, ce message ne sert pas à te demander quelque chose. Aucun service, aucune autorisation, aucune négociation. Juste l'envie de te souhaiter une très belle fête et de te rappeler que je tiens énormément à toi. Profite bien de ta journée, {role}. Gros bisous.`],
    ['🧭', 'Mon point de repère', `Même si j'ai de plus en plus envie de faire les choses à ma façon, je sais que j'ai besoin de tes conseils. Je ne les écoute pas toujours immédiatement, mais ils restent quelque part dans ma tête. Merci de me laisser avancer tout en restant à mes côtés. Bonne fête {role} ! Je t'aime fort.`],
    ['😄', 'La vérité exceptionnelle', `Aujourd'hui, je vais reconnaître quelque chose que tu pourras ressortir plus tard : tu as souvent raison. Attention, cette déclaration ne signifie pas que je vais arrêter de discuter ! Mais je sais que tu veux ce qu'il y a de mieux pour moi. Bonne fête {role} ! Plein de bisous.`],
    ['💝', 'Les petits détails', `Merci pour les petites attentions que je ne remarque pas toujours. Pour les questions que tu me poses, les encouragements et les moments où tu comprends que j'ai simplement besoin de tranquillité. Toutes ces petites choses font une grande différence. Bonne fête {role} ! Je t'embrasse très fort.`],
    ['✨', 'Tout simplement', `Pas besoin d'un grand discours pour te dire que tu comptes énormément pour moi. Même si je grandis, même si mes habitudes changent, certaines choses restent les mêmes. L'affection que j'ai pour toi en fait partie. Bonne fête {role}, profite de chaque instant de cette journée. Je t'aime.`],
  ]),
};
