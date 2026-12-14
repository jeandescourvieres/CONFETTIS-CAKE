import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  fetchPhoneContacts,
  fetchContacts,
  type PhoneContactCandidate,
} from '../../../src/services/contacts.service';
import { useAuthStore } from '../../../src/stores/authStore';
import { supabase } from '../../../src/services/supabase';
import { Colors, Typography, Spacing, Radii, TAB_BAR_CONTENT_HEIGHT } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';
import { useTranslation } from 'react-i18next';
import { useTabBarOffset } from '../../../src/hooks/useTabBarOffset';

export default function ImportContactsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const C = useColors();
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const tabBarOffset = useTabBarOffset();

  const [candidates, setCandidates] = useState<PhoneContactCandidate[]>([]);
  const [existingNames, setExistingNames] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    Promise.all([fetchPhoneContacts(), fetchContacts(userId)])
      .then(([phoneList, dbContacts]) => {
        // Noms déjà en base (normalisés)
        const names = new Set(dbContacts.map((c) => c.name.toLowerCase().trim()));
        setExistingNames(names);
        setCandidates(phoneList);
        setSelected(new Set());
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Impossible de charger les contacts.');
      })
      .finally(() => setLoading(false));
  }, [userId]);

  const toggleOne = useCallback((phoneId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(phoneId)) next.delete(phoneId);
      else next.add(phoneId);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    if (selected.size === candidates.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(candidates.map((c) => c.phoneId)));
    }
  }, [selected.size, candidates]);

  const doImport = useCallback(async (toImport: PhoneContactCandidate[]) => {
    if (!userId) return;
    try {
      setImporting(true);
      const rows = toImport.map((c) => ({
        user_id: userId,
        name: c.name,
        phone: c.phone,
        email: null,
        birthday: null,
        name_day: null,
        avatar_url: null,
        notes: null,
        relation: 'friend' as const,
        imported_from: 'phone',
      }));
      const { error: dbError } = await supabase.from('contacts').insert(rows as any);
      if (dbError) throw dbError;
      await queryClient.invalidateQueries({ queryKey: ['contacts', userId] });
      Alert.alert(
        t('contactsImport.alertSuccess'),
        t('contactsImport.alertSuccessMsg', { count: toImport.length }),
        [{ text: t('common.ok'), onPress: () => router.back() }],
      );
    } catch (err: unknown) {
      Alert.alert(t('common.error'), err instanceof Error ? err.message : t('contactsImport.errImport'));
    } finally {
      setImporting(false);
    }
  }, [userId, queryClient, router]);

  const handleImport = useCallback(async () => {
    if (!userId || selected.size === 0) return;
    const toImport = candidates.filter((c) => selected.has(c.phoneId));

    // Détecter les doublons (même nom déjà en base)
    const duplicates = toImport.filter((c) => existingNames.has(c.name.toLowerCase().trim()));

    if (duplicates.length > 0) {
      const names = duplicates.map((c) => `• ${c.name}`).join('\n');
      Alert.alert(
        t('contactsImport.alertDupTitle'),
        t('contactsImport.alertDupMsg', { names }),
        [
          { text: t('contactsImport.btnSkipDup'), style: 'default', onPress: () => {
            const fresh = toImport.filter((c) => !existingNames.has(c.name.toLowerCase().trim()));
            if (fresh.length === 0) {
              Alert.alert(t('contactsImport.alertNothingTitle'), t('contactsImport.alertNothingMsg'));
            } else {
              doImport(fresh);
            }
          }},
          { text: t('contactsImport.btnImportAnyway'), style: 'destructive', onPress: () => doImport(toImport) },
          { text: t('common.cancel'), style: 'cancel' },
        ],
      );
      return;
    }

    doImport(toImport);
  }, [userId, selected, candidates, existingNames, doImport]);

  const styles = useMemo(() => makeStyles(C), [C]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator color={C.primary} size="large" />
          <Text style={styles.loadingText}>{t('contactsImport.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
            <Text style={[styles.backLinkText, { color: C.primary }]}>‹ Retour</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('contactsImport.title')}</Text>
          <View style={{ minWidth: 70 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const allSelected = selected.size === candidates.length && candidates.length > 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
          <Text style={[styles.backLinkText, { color: C.primary }]}>‹ Retour</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('contactsImport.title')}</Text>
        <TouchableOpacity onPress={toggleAll} style={styles.selectAllBtn}>
          <Text style={styles.selectAllText}>{allSelected ? t('contactsImport.deselectAll') : t('contactsImport.selectAll')}</Text>
        </TouchableOpacity>
      </View>

      {/* Sous-titre */}
      <View style={styles.subHeader}>
        <Text style={styles.subHint}>{t('contactsImport.subHint')}</Text>
        <Text style={styles.subText}>
          {t('contactsImport.found', { count: candidates.length })}
          {selected.size > 0 ? ` · ${t('contactsImport.selected', { count: selected.size })}` : ''}
        </Text>
        <Text style={styles.subNote}>{t('contactsImport.subNote')}</Text>
      </View>

      <FlatList
        data={candidates}
        keyExtractor={(item) => item.phoneId}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const isSelected = selected.has(item.phoneId);
          return (
            <TouchableOpacity
              style={[styles.row, isSelected && styles.rowSelected]}
              onPress={() => toggleOne(item.phoneId)}
              activeOpacity={0.7}
            >
              {/* Checkbox */}
              <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                {isSelected && <Text style={styles.checkmark}>✓</Text>}
              </View>

              {/* Infos */}
              <View style={styles.rowInfo}>
                <Text style={styles.rowName} numberOfLines={1}>{item.name}</Text>
                {!!item.phone && (
                  <Text style={styles.rowPhone} numberOfLines={1}>{item.phone}</Text>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Bouton importer */}
      <View style={[styles.footer, { bottom: tabBarOffset, paddingBottom: Spacing[4] }]}>
        <TouchableOpacity
          style={[styles.importBtn, (selected.size === 0 || importing) && { opacity: 0.45 }]}
          onPress={handleImport}
          disabled={selected.size === 0 || importing}
        >
          {importing ? (
            <ActivityIndicator color={Colors.white} size="small" />
          ) : (
            <Text style={styles.importBtnText}>
              {selected.size > 0 ? t('contactsImport.importBtnWithCount', { count: selected.size }) : t('contactsImport.importBtn')}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },

  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[4],
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: C.primaryContainer,
    backgroundColor: Colors.surfaceContainerLow,
  },
  backLink: { justifyContent: 'center', minWidth: 70 },
  backLinkText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
  topbarTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: Colors.onSurface,
  },
  selectAllBtn: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: C.primary,
    maxWidth: 150,
  },
  selectAllText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: C.primary,
  },

  subHeader: {
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[2],
    gap: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.surfaceContainerHighest,
  },
  subHint: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  subText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  subNote: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: Colors.onSurface,
  },

  list: { paddingBottom: 100 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
    paddingHorizontal: Spacing[5],
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.surfaceContainerLow,
    backgroundColor: Colors.white,
  },
  rowSelected: {
    backgroundColor: C.primaryContainer,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkboxSelected: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  checkmark: {
    fontSize: 14,
    color: Colors.white,
    fontFamily: 'BeVietnamPro_700Bold',
    lineHeight: 17,
  },
  rowInfo: { flex: 1 },
  rowName: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  rowPhone: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: Spacing[4],
    paddingHorizontal: Spacing[4],
    backgroundColor: Colors.white,
    borderTopWidth: 0.5,
    borderTopColor: Colors.surfaceContainerHighest,
  },
  importBtn: {
    height: 52,
    borderRadius: Radii.full,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.lg,
    color: Colors.white,
  },

  loadingText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
  },
  errorText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.error,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  });
}
