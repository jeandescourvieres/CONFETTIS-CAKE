import { Alert } from 'react-native';
import { getItemAsync, setItemAsync } from './storage';

const keyFor = (childId: string) => `child_parent_ok_${childId}`;

// Les messages écrits "de la part de l'enfant" sont réservés à ses parents.
export async function confirmIsParent(childId: string, childName: string): Promise<boolean> {
  if (await getItemAsync(keyFor(childId)) === '1') return true;
  return new Promise((resolve) => {
    Alert.alert(
      `Message de la part de ${childName}`,
      `Pour des raisons de sécurité, seuls les parents de ${childName} peuvent envoyer un message en son nom.\n\nEs-tu le parent de ${childName} ?`,
      [
        { text: 'Non', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Oui, je suis son parent', onPress: async () => { await setItemAsync(keyFor(childId), '1'); resolve(true); } },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
