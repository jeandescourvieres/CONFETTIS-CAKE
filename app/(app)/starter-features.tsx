// Page « Tout ce que tu peux faire ici en mode Starter » (test — texte en français uniquement)
import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors, Typography, Spacing, Radii } from '../../src/constants/theme';
import { BackHeader } from '../../src/components/ui/BackHeader';

const FEATURES: { emoji: string; title: string; desc: string; route: string }[] = [
  { emoji: '💬', title: 'Messages', desc: "Des modèles pour chaque occasion : anniversaires, fêtes, naissances, mariages, Noël…", route: '/(app)/create' },
  { emoji: '👥', title: 'Contacts', desc: 'Ajoute tes proches avec leurs dates importantes : anniversaire, fête, enfants, partenaire.', route: '/(app)/contacts' },
  { emoji: '📅', title: 'Agenda', desc: "Retrouve en un coup d'œil les prochaines dates à ne pas oublier.", route: '/(app)/agenda' },
  { emoji: '🔔', title: 'Rappels', desc: "L'appli te prévient avant chaque anniversaire et fête. Tu peux aussi créer tes propres rappels.", route: '/(app)/reminders' },
  { emoji: '🎊', title: 'Message festif animé', desc: 'Un lien animé avec prénom, message et musique, à envoyer à ton proche.', route: '/(app)/cards' },
  { emoji: '🔐', title: 'Message secret (Morse)', desc: 'Un message codé en Morse, pour surprendre.', route: '/(app)/cards?morse=1' },
  { emoji: '⭐', title: 'Zodiaque', desc: 'Le signe du moment et les contacts concernés.', route: '/(app)/zodiac-season' },
  { emoji: '🔎', title: 'Explorer les prénoms', desc: "Origine, signification, fête… découvre l'histoire d'un prénom.", route: '/(app)/explore/prenoms' },
];

export default function StarterFeaturesScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackHeader title="Mode Starter" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>✨ Tout ce que tu peux faire ici en mode Starter</Text>
        {FEATURES.map((f) => (
          <TouchableOpacity key={f.title} style={styles.card} activeOpacity={0.85} onPress={() => router.push(f.route as never)}>
            <Text style={styles.emoji}>{f.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{f.title}</Text>
              <Text style={styles.cardDesc}>{f.desc}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.helpLink} activeOpacity={0.85} onPress={() => router.push('/(app)/help' as never)}>
          <Text style={styles.helpLinkText}>❓ Besoin d'aide ? Aide et modes d'emploi ›</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing[4], paddingBottom: 120, gap: Spacing[3] },
  title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.primary, textAlign: 'center', marginBottom: Spacing[2] },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surfaceContainerHighest, borderRadius: Radii.xl, padding: Spacing[4] },
  emoji: { fontSize: 28 },
  cardTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.onSurface },
  cardDesc: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 18, marginTop: 2 },
  chevron: { fontSize: 22, color: Colors.primary },
  helpLink: { alignSelf: 'center', marginTop: Spacing[4], paddingVertical: 10, paddingHorizontal: 16 },
  helpLinkText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.primary },
});
