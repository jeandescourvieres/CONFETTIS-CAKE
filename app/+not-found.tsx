import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Link, usePathname, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function NotFoundScreen() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Route introuvable</Text>
      <Text style={styles.path}>{pathname}</Text>
      <TouchableOpacity style={styles.btn} onPress={() => router.replace('/')}>
        <Text style={styles.btnText}>Retour à l'accueil</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 20, fontWeight: '700' },
  path: { fontSize: 14, color: '#666', textAlign: 'center' },
  btn: { marginTop: 16, paddingVertical: 12, paddingHorizontal: 24, backgroundColor: '#eee', borderRadius: 999 },
  btnText: { fontSize: 15, fontWeight: '600' },
});
