import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useContacts } from '../../../src/hooks/useContacts';
import { Colors, Typography, Spacing, Radii } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';
import { BackHeader } from '../../../src/components/ui/BackHeader';
import { useTablet } from '../../../src/hooks/useTablet';
import { useRelationBarometer } from '../../../src/hooks/useRelationBarometer';
import { LinearGradient } from 'expo-linear-gradient';

type FilterKey = 'all' | 'urgent' | 'best_friend' | 'friend' | 'family' | 'partner' | 'colleague' | 'other' | 'pets' | 'children';

export default function ContactsScreen() {
  const { t } = useTranslation();
  const { isTablet } = useTablet();
  const router = useRouter();

  const FILTERS: { key: FilterKey; label: string }[] = [
    { key: 'all',         label: t('contacts.filters.all') },
    { key: 'urgent',      label: t('contacts.filters.urgent') },
    { key: 'best_friend', label: t('contacts.relations.best_friend') },
    { key: 'friend',      label: t('contacts.relations.friend') },
    { key: 'family',      label: t('contacts.relations.family') },
    { key: 'partner',     label: t('contacts.relations.partner') },
    { key: 'colleague',   label: t('contacts.relations.colleague') },
    { key: 'other',       label: t('contacts.relations.other') },
    { key: 'pets',        label: t('contacts.filterPets') },
    { key: 'children',    label: '👶 Enfants' },
  ];

  const C = useColors();
  const { data: contacts = [], isLoading } = useContacts();
  const barometerContacts = useRelationBarometer();

  const [addContactsOpen, setAddContactsOpen] = useState(false);
  const [shareContactsOpen, setShareContactsOpen] = useState(false);
  const [findContactsOpen, setFindContactsOpen] = useState(false);
  const [barometerOpen, setBarometerOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && contacts.length === 0) setAddContactsOpen(true);
  }, [isLoading, contacts.length]);

  const handleImportPhone = useCallback(() => {
    router.push('/(app)/contacts/import' as never);
  }, [router]);

  const goToList = useCallback((filter?: FilterKey) => {
    router.push({ pathname: '/(app)/contacts/list', params: filter ? { filter } : {} } as never);
  }, [router]);

  const styles = React.useMemo(() => makeStyles(C), [C]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <BackHeader title={t('contacts.title')} onBack={() => router.back()} />
        <View style={styles.center}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>{t('contacts.title')}</Text>
          <Text style={styles.subtitle}>
            {t('contacts.personCount', { count: contacts.length })}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addIconBtn}
          onPress={() => router.push({ pathname: '/(app)/contacts/new', params: { resetKey: Date.now().toString() } } as never)}
        >
          <Text style={styles.addIconText}>{t('contacts.newContactHeaderBtn')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, isTablet && styles.scrollContentTablet]}
      >
        {/* Pavé : tu es prévenu·e avant chaque anniversaire et fête */}
        <TouchableOpacity onPress={() => router.push('/(app)/notifications' as never)} activeOpacity={0.85} style={{ backgroundColor: '#FFF7ED', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#F59E0B', padding: Spacing[4], gap: 6, marginBottom: Spacing[3] }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#B45309', textAlign: 'center' }}>{t('home.notifTipTitle')}</Text>
          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: '#78350F', lineHeight: 21, textAlign: 'center' }}>{t('home.notifTipBody')}</Text>
          <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#B45309', textAlign: 'center', textDecorationLine: 'underline' }}>{t('home.notifTipCta')} ›</Text>
        </TouchableOpacity>

        {/* Accordéon : Comment ajouter des contacts */}
        <TouchableOpacity
          style={styles.accordionHeader}
          onPress={() => setAddContactsOpen((v) => !v)}
          activeOpacity={0.8}
        >
          <Text style={styles.accordionTitle}>📱 Comment ajouter des contacts :</Text>
          <Text style={styles.accordionChevron}>{addContactsOpen ? '▾' : '▸'}</Text>
        </TouchableOpacity>
        {addContactsOpen && (
          <View style={styles.accordionContent}>
            <Text style={styles.accordionDesc}>
              Pour profiter pleinement de l'application, commence par ajouter tes contacts. Tu peux les importer automatiquement depuis ton téléphone ou les créer manuellement.
            </Text>
            <View style={[styles.actionCol, { paddingHorizontal: 0, marginTop: Spacing[3] }]}>
              <TouchableOpacity style={styles.importBtn} onPress={handleImportPhone}>
                <Text style={styles.importBtnText}>{t('contacts.import')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addBtn} onPress={() => router.push({ pathname: '/(app)/contacts/new', params: { resetKey: Date.now().toString() } } as never)}>
                <Text style={styles.addBtnText}>{t('contacts.addContact')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Accordéon : Comment partager mes contacts */}
        <TouchableOpacity
          style={styles.accordionHeader}
          onPress={() => setShareContactsOpen((v) => !v)}
          activeOpacity={0.8}
        >
          <Text style={styles.accordionTitle}>{t('contacts.shareAccordionTitle')}</Text>
          <Text style={styles.accordionChevron}>{shareContactsOpen ? '▾' : '▸'}</Text>
        </TouchableOpacity>
        {shareContactsOpen && (
          <TouchableOpacity
            style={styles.shareCard}
            onPress={() => router.push('/(app)/contacts/share' as never)}
            activeOpacity={0.85}
          >
            <View style={styles.shareCardLeft}>
              <Text style={styles.shareCardIcon}>🔗</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.shareCardTitle}>{t('contacts.shareCardTitle')}</Text>
                <Text style={styles.accordionDesc}>
                  {t('contacts.shareCardDesc')}
                </Text>
              </View>
            </View>
            <Text style={styles.shareCardArrow}>›</Text>
          </TouchableOpacity>
        )}

        {/* Accordéon : Comment retrouver rapidement des contacts */}
        <TouchableOpacity
          style={styles.accordionHeader}
          onPress={() => setFindContactsOpen((v) => !v)}
          activeOpacity={0.8}
        >
          <Text style={styles.accordionTitle}>{t('contacts.findAccordionTitle')}</Text>
          <Text style={styles.accordionChevron}>{findContactsOpen ? '▾' : '▸'}</Text>
        </TouchableOpacity>
        {findContactsOpen && (
          <View style={styles.accordionContent}>
            <Text style={styles.accordionDesc}>{t('contacts.findAccordionDesc')}</Text>
            <View style={[styles.filtersList, { paddingHorizontal: 0, marginTop: Spacing[3] }]}>
              {FILTERS.map((item) => (
                <TouchableOpacity
                  key={item.key}
                  style={styles.filterChip}
                  onPress={() => goToList(item.key)}
                >
                  <Text style={styles.filterText}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <TouchableOpacity style={[styles.accordionHeader, { borderWidth: 2, borderColor: '#F43F5E' }]} onPress={() => setBarometerOpen((v) => !v)} activeOpacity={0.8}>
          <Text style={styles.accordionTitle}>{t('contacts.barometerAccordionTitle')}</Text>
          <Text style={styles.accordionChevron}>{barometerOpen ? '▾' : '▸'}</Text>
        </TouchableOpacity>
        {barometerOpen && (
          <View style={styles.accordionContent}>
            {barometerContacts.length > 0 ? (
              <View style={{ gap: 10 }}>
                {barometerContacts.map((c) => {
                  const firstName = c.name.trim().split(/\s+/).find((w: string) => w !== w.toUpperCase()) ?? c.name.split(' ')[0];
                  const msg = c.daysSinceLastMessage === null
                    ? t('contacts.barometerNeverWritten', { name: firstName })
                    : t('contacts.barometerDaysSince', { count: c.daysSinceLastMessage, name: firstName });
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF1F7', borderRadius: Radii.lg, padding: 12, borderWidth: 1.5, borderColor: '#FBCFE8' }}
                      onPress={() => router.push({ pathname: '/(app)/create', params: { contactId: c.id } } as never)}
                      activeOpacity={0.85}
                    >
                      <Text style={{ fontSize: 28 }}>💌</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: C.onSurface }}>{firstName}</Text>
                        <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: C.onSurfaceVariant, lineHeight: 16 }}>{msg}</Text>
                      </View>
                      <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: C.primary }}>{t('contacts.writeLink')}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.accordionDesc}>{t('contacts.barometerEmpty')}</Text>
            )}
          </View>
        )}

        {/* Accès à la liste complète des contacts */}
        <TouchableOpacity
          style={styles.contactsListCardWrap}
          onPress={() => goToList()}
          activeOpacity={0.88}
        >
          <LinearGradient
            colors={C.gradient}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.contactsListCard}
          >
            <View style={styles.contactsListCardLeft}>
              <Text style={styles.contactsListCardIcon}>👥</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.contactsListCardTitle}>{t('contacts.title')}</Text>
                <Text style={styles.contactsListCardDesc}>
                  {t('contacts.personCount', { count: contacts.length })}
                </Text>
              </View>
            </View>
            <View style={styles.contactsListCardArrowWrap}>
              <Text style={styles.contactsListCardArrow}>›</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[3],
    borderBottomWidth: 0.5,
    borderBottomColor: C.primaryContainer,
    backgroundColor: Colors.surfaceContainerLow,
  },
  backBtn: { justifyContent: 'center', minWidth: 70 },
  backBtnText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurface },
  headerCenter: { flex: 1, alignItems: 'center' },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: Colors.onSurface,
    marginBottom: 2,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    color: Colors.onSurfaceVariant,
  },
  addIconBtn: {
    height: 42,
    paddingHorizontal: Spacing[3],
    borderRadius: Radii.full,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addIconText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: Colors.white,
  },

  scrollContent: { paddingBottom: 100, paddingTop: Spacing[2] },
  scrollContentTablet: { maxWidth: 720, width: '100%', alignSelf: 'center' },

  accordionContent: {
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[4],
    backgroundColor: '#F3EEFE',
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: '#7C3AED30',
    padding: Spacing[4],
    flexDirection: 'column',
  },

  shareCard: {
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[4],
    backgroundColor: '#F3EEFE',
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: '#7C3AED30',
    padding: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  shareCardLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], flex: 1 },
  shareCardIcon: { fontSize: 26, marginTop: 2 },
  shareCardTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#5B21B6', marginBottom: 4 },
  shareCardDesc: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#6D28D9', lineHeight: 18 },
  accordionDesc: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: '#6D28D9', lineHeight: 22 },
  shareCardArrow: { fontFamily: 'BeVietnamPro_700Bold', fontSize: 22, color: '#7C3AED' },

  filtersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing[5],
    paddingBottom: Spacing[3],
    gap: 8,
  },
  filterChip: {
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: Radii.full,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: C.primaryContainer,
  },
  filterText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.base,
    color: Colors.onSurface,
  },

  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.primaryContainer,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[2],
    marginTop: Spacing[2],
  },
  accordionTitle: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: C.primary,
    flex: 1,
  },
  accordionChevron: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: 18,
    color: C.primary,
    marginLeft: Spacing[2],
  },

  actionCol: {
    flexDirection: 'row',
    gap: Spacing[2],
    paddingHorizontal: Spacing[5],
    paddingBottom: Spacing[3],
  },
  importBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.surfaceContainerHighest,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  importBtnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  addBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.surfaceContainerHighest,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
    textAlign: 'center',
  },

  contactsListCardWrap: {
    marginHorizontal: Spacing[4],
    marginTop: Spacing[5],
    borderRadius: Radii.xl,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  contactsListCard: {
    borderRadius: Radii.xl,
    paddingVertical: Spacing[5],
    paddingHorizontal: Spacing[5],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[4],
  },
  contactsListCardLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing[4], flex: 1 },
  contactsListCardIcon: { fontSize: 40 },
  contactsListCardTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: Colors.white,
    marginBottom: 3,
  },
  contactsListCardDesc: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: 'rgba(255,255,255,0.9)',
  },
  contactsListCardArrowWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactsListCardArrow: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: 28,
    color: Colors.white,
    marginTop: -2,
  },
  });
}
