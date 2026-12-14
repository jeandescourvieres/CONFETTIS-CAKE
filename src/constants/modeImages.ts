// Photos des boutons « modes d'envoi » (accueil + écran d'écriture). Format source 1536×1024 (3:2), réduit à 600×400.
// Variantes disponibles mais non utilisées pour l'instant : mode-ia-1, mode-morse-2, mode-photo-2, mode-vocal-h, mode-enfant-f.
export const MODE_IMAGES: Record<string, number> = {
  tileManual:      require('../../assets/modes/mode-a-ta-facon.jpg'),
  tileTemplate:    require('../../assets/modes/mode-modele.jpg'),
  tileAi:          require('../../assets/modes/mode-ia-2.jpg'),
  tileVoice:       require('../../assets/modes/mode-vocal-f.jpg'),
  tileFestive:     require('../../assets/modes/mode-festif.jpg'),
  tilePhoto:       require('../../assets/modes/mode-photo-1.jpg'),
  tileMorse:       require('../../assets/modes/mode-morse-1.jpg'),
  tileUnbirthday:  require('../../assets/modes/mode-non-anniv.jpg'),
  tileYouth:       require('../../assets/modes/mode-jeune.jpg'),
  tileAiCard:      require('../../assets/modes/mode-carte-ia.jpg'),
  tileAnimal:      require('../../assets/modes/mode-animal.jpg'),
  tileChild:       require('../../assets/modes/mode-enfant-g.jpg'),
};
