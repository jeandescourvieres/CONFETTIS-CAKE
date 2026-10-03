// ═══════════════════════════════════════════════════════════════
//  PotGuideSection — mode d'emploi complet des cagnottes (repliable)
//  Utilisé sur : pot/index.tsx, cagnotte-guide.tsx, pot/new.tsx
// ═══════════════════════════════════════════════════════════════

import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../constants/theme';
import { useColors } from '../../hooks/useColors';

export function PotGuideSection() {
  const { t } = useTranslation();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [expanded, setExpanded] = useState(false);

  const createSteps = t('pot.guide.createSteps', { returnObjects: true }) as string[];
  const ideas = t('pot.guide.ideas', { returnObjects: true }) as string[];
  const contributeSteps = t('pot.guide.contributeSteps', { returnObjects: true }) as string[];
  const receiptItems = t('pot.guide.receiptItems', { returnObjects: true }) as string[];
  const visibilityRows = t('pot.guide.visibilityRows', { returnObjects: true }) as string[];
  const closeTitles = t('pot.guide.closeTitles', { returnObjects: true }) as string[];
  const closeDescs = t('pot.guide.closeDescs', { returnObjects: true }) as string[];
  const faqQuestions = t('pot.guide.faqQuestions', { returnObjects: true }) as string[];
  const faqAnswers = t('pot.guide.faqAnswers', { returnObjects: true }) as string[];

  return (
    <View style={styles.guideCard}>
      <TouchableOpacity
        style={styles.guideToggle}
        onPress={() => setExpanded((v) => !v)}
        activeOpacity={0.8}
      >
        <Text style={styles.guideToggleEmoji}>📖</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.guideToggleTitle}>{t('pot.guide.toggleLabel')}</Text>
          <Text style={styles.guideToggleSub}>{t('pot.guide.toggleSub')}</Text>
        </View>
        <Text style={styles.guideToggleChevron}>{expanded ? '▲' : '›'}</Text>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.guideBody}>
          <Text style={styles.guideText}>{t('pot.guide.intro')}</Text>

          <Text style={styles.guideSectionTitle}>{t('pot.guide.createTitle')}</Text>
          {createSteps.map((s, i) => (
            <Text key={i} style={styles.guideStep}>{i + 1}. {s}</Text>
          ))}
          <Text style={styles.guideNote}>{t('pot.guide.createNote')}</Text>

          <Text style={styles.guideSectionTitle}>{t('pot.guide.shareTitle')}</Text>
          <Text style={styles.guideText}>{t('pot.guide.shareText')}</Text>

          <Text style={styles.guideSectionTitle}>{t('pot.guide.ideasTitle')}</Text>
          {ideas.map((s, i) => (
            <Text key={i} style={styles.guideBullet}>• {s}</Text>
          ))}

          <Text style={styles.guideSectionTitle}>{t('pot.guide.contributeTitle')}</Text>
          {contributeSteps.map((s, i) => (
            <Text key={i} style={styles.guideStep}>{i + 1}. {s}</Text>
          ))}

          <Text style={styles.guideSectionTitle}>{t('pot.guide.receiptTitle')}</Text>
          <Text style={styles.guideText}>{t('pot.guide.receiptIntro')}</Text>
          {receiptItems.map((s, i) => (
            <Text key={i} style={styles.guideBullet}>• {s}</Text>
          ))}
          <Text style={styles.guideText}>{t('pot.guide.receiptNote')}</Text>
          <Text style={styles.guideNote}>{t('pot.guide.receiptWarning')}</Text>

          <Text style={styles.guideSectionTitle}>{t('pot.guide.visibilityTitle')}</Text>
          {visibilityRows.map((s, i) => (
            <Text key={i} style={styles.guideBullet}>• {s}</Text>
          ))}

          <Text style={styles.guideSectionTitle}>{t('pot.guide.closeTitle')}</Text>
          {closeTitles.map((title, i) => (
            <View key={i} style={styles.guideCloseItem}>
              <Text style={styles.guideCloseTitle}>{title}</Text>
              <Text style={styles.guideText}>{closeDescs[i]}</Text>
            </View>
          ))}

          <Text style={styles.guideSectionTitle}>{t('pot.guide.faqTitle')}</Text>
          {faqQuestions.map((q, i) => (
            <View key={i} style={styles.guideFaqItem}>
              <Text style={styles.guideFaqQ}>{q}</Text>
              <Text style={styles.guideFaqA}>{faqAnswers[i]}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    guideCard: {
      marginHorizontal: Spacing[4],
      marginTop: Spacing[4],
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      overflow: 'hidden',
      ...Shadows.sm,
    },
    guideToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: Spacing[4],
    },
    guideToggleEmoji: { fontSize: 26 },
    guideToggleTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.md, color: Colors.onSurface },
    guideToggleSub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, marginTop: 2 },
    guideToggleChevron: { fontSize: 18, color: C.primary },
    guideBody: {
      paddingHorizontal: Spacing[4],
      paddingBottom: Spacing[4],
      gap: 6,
      borderTopWidth: 0.5,
      borderTopColor: Colors.surfaceContainer,
    },
    guideSectionTitle: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.base,
      color: C.primary,
      marginTop: 12,
    },
    guideText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurface, lineHeight: 20 },
    guideStep: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurface, lineHeight: 20 },
    guideBullet: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurface, lineHeight: 20 },
    guideNote: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: C.primary, marginTop: 2 },
    guideCloseItem: { marginTop: 4, gap: 2 },
    guideCloseTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurface },
    guideFaqItem: { marginTop: 8, gap: 2 },
    guideFaqQ: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurface },
    guideFaqA: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 },
  });
}
