import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Radii, Spacing } from '@constants/theme';
import { SUPPORTED_LANGUAGES, LANGUAGE_STORAGE_KEY, setLanguage, type AppLanguageOrSystem } from '../../src/i18n';
import * as SecureStore from '../../src/utils/storage';
import { useColors } from '../../src/hooks/useColors';
import { BackHeader } from '../../src/components/ui/BackHeader';

export default function LanguageScreen() {
  const { t } = useTranslation();
  const C = useColors();
  const [currentLang, setCurrentLang] = useState<AppLanguageOrSystem>('system');

  useEffect(() => {
    SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY).then((v) => {
      if (v) setCurrentLang(v as AppLanguageOrSystem);
    });
  }, []);

  const handleSelect = async (choice: AppLanguageOrSystem) => {
    setCurrentLang(choice);
    await setLanguage(choice);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.background }]}>
      <BackHeader title={`🌐 ${t('settings.sections.language')}`} fallback="/(app)/settings" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.sub, { color: C.onSurfaceVariant }]}>
          {t('settings.language.explainText')}
        </Text>

        <View style={styles.grid}>
          <TouchableOpacity
            onPress={() => handleSelect('system')}
            style={[styles.btn, { borderColor: C.outlineVariant, backgroundColor: C.surfaceContainerHighest },
              currentLang === 'system' && { backgroundColor: Colors.primary, borderColor: Colors.primary }]}
          >
            <Text style={[styles.btnText, { color: C.onSurface },
              currentLang === 'system' && { color: Colors.white }]}>
              {currentLang === 'system' ? '✓ ' : ''}🔄 {t('settings.language.system')}
            </Text>
          </TouchableOpacity>

          {SUPPORTED_LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              onPress={() => handleSelect(l.code)}
              style={[styles.btn, { borderColor: C.outlineVariant, backgroundColor: C.surfaceContainerHighest },
                currentLang === l.code && { backgroundColor: Colors.primary, borderColor: Colors.primary }]}
            >
              <Text style={[styles.btnText, { color: C.onSurface },
                currentLang === l.code && { color: Colors.white }]}>
                {currentLang === l.code ? '✓ ' : ''}{l.flag}  {l.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: Spacing[5],
    gap: Spacing[4],
  },
  title: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.xl,
    marginBottom: 4,
  },
  sub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: Spacing[2],
  },
  btn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: Radii.full,
    borderWidth: 1.5,
  },
  btnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
  },
});
