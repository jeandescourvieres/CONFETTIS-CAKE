import React, { useState, useMemo, useRef } from 'react';
import { useColors } from '../../src/hooks/useColors';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTabScrollToTop } from '../../src/hooks/useTabScrollToTop';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMessages } from '../../src/hooks/useAIGenerate';
import { deleteMessage, deleteMessages } from '../../src/services/messages.service';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../src/constants/theme';
import type { Message } from '../../src/types/models';

// ── Filter tabs ───────────────────────────────────────────────────────────────
type Filter = 'all' | 'draft' | 'sent';

const FILTERS: Filter[] = ['all', 'draft', 'sent'];

const FORMAT_EMOJI: Record<string, string> = {
  song: '🎵',
  poem: '✍️',
  message: '💬',
  joke: '✨',
};

// ── Message card ──────────────────────────────────────────────────────────────
function MessageCard({
  message,
  onPress,
  onDelete,
  selectionMode,
  selected,
  onToggleSelect,
}: {
  message: Message;
  onPress: () => void;
  onDelete: () => void;
  selectionMode: boolean;
  selected: boolean;
  onToggleSelect: () => void;
}) {
  const { t, i18n } = useTranslation();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const isDraft = message.status === 'draft';
  const date = new Date(message.created_at);
  const dateLabel = date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' });

  return (
    <View style={[styles.cardWrapper, selected && styles.cardSelected]}>
      <TouchableOpacity
        style={styles.cardInner}
        onPress={selectionMode ? onToggleSelect : onPress}
        activeOpacity={0.8}
      >
        {/* Checkbox (mode sélection) ou icône format */}
        {selectionMode ? (
          <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
            {selected && <Text style={styles.checkboxTick}>✓</Text>}
          </View>
        ) : (
          <View style={[styles.cardIcon, isDraft && styles.cardIconDraft]}>
            <Text style={styles.cardIconEmoji}>{FORMAT_EMOJI[message.format] ?? '💬'}</Text>
          </View>
        )}

        {/* Middle: info */}
        <View style={styles.cardInfo}>
          <View style={styles.cardRow}>
            <Text style={styles.cardName} numberOfLines={1}>
              {message.contact_name}
            </Text>
            <View style={[styles.statusBadge, isDraft ? styles.statusDraft : styles.statusSent]}>
              <Text style={[styles.statusText, isDraft ? styles.statusTextDraft : styles.statusTextSent]}>
                {isDraft ? t('creations.status.draft') : t('creations.status.sent')}
              </Text>
            </View>
          </View>
          <View style={styles.cardMetaRow}>
            <Text style={styles.cardMeta}>
              {t(`create.formats.${message.format}`, { defaultValue: t('create.formats.message') })} · {t(`creations.tones.${message.tone}`, { defaultValue: '' })} · {dateLabel}
            </Text>
            {message.format === 'song' && message.music_status !== 'none' && (
              <View style={[
                styles.musicBadge,
                message.music_status === 'ready' ? styles.musicBadgeReady
                : message.music_status === 'failed' ? styles.musicBadgeFailed
                : styles.musicBadgePending,
              ]}>
                <Text style={styles.musicBadgeText}>
                  {message.music_status === 'ready' ? t('creations.musicReady')
                  : message.music_status === 'generating' ? t('creations.musicGenerating')
                  : message.music_status === 'queued' ? t('creations.musicQueued')
                  : t('creations.musicFailed')}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.cardPreview} numberOfLines={2}>
            {message.content}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Bouton supprimer — en dehors du TouchableOpacity pour éviter les conflits touch */}
      {!selectionMode && (
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={onDelete}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.deleteBtnText}>🗑</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ filter, onCreate }: { filter: Filter; onCreate: () => void }) {
  const { t } = useTranslation();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyEmoji}>✉️</Text>
      <Text style={styles.emptyTitle}>{t(`creations.empty.${filter}`)}</Text>
      <Text style={styles.emptySubtitle}>{t('creations.emptySub')}</Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={onCreate} activeOpacity={0.85}>
        <Text style={styles.emptyBtnText}>{t('creations.createFirst')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function CreationsScreen() {
  const { t } = useTranslation();
  const C = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: messages = [], isLoading } = useMessages();
  const { filter: filterParam } = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<Filter>((filterParam as Filter) ?? 'all');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const scrollRef = useRef<FlatList>(null);
  useTabScrollToTop('creations', () => scrollRef.current?.scrollToOffset({ offset: 0, animated: false }));

  const deleteMutation = useMutation({
    mutationFn: deleteMessage,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['messages'] }),
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : t('creations.deleteError');
      Alert.alert(t('common.error'), msg);
    },
  });

  const deleteManyMutation = useMutation({
    mutationFn: deleteMessages,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      setSelectionMode(false);
      setSelectedIds(new Set());
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : t('creations.deleteError');
      Alert.alert(t('common.error'), msg);
    },
  });

  const filtered = messages.filter((m) => {
    if (filter === 'all') return true;
    return m.status === filter;
  });

  const drafts = messages.filter((m) => m.status === 'draft');

  const handleDelete = (msg: Message) => {
    Alert.alert(
      t('creations.deleteTitle'),
      t('creations.deleteConfirm', { name: msg.contact_name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('creations.deleteTitle'),
          style: 'destructive',
          onPress: () => deleteMutation.mutate(msg.id),
        },
      ],
    );
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(filtered.map((m) => m.id)));
  };

  const cancelSelection = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    Alert.alert(
      t('creations.deleteTitle'),
      t('creations.deleteSelectedConfirm', { count: selectedIds.size }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('creations.deleteTitle'),
          style: 'destructive',
          onPress: () => deleteManyMutation.mutate(Array.from(selectedIds)),
        },
      ],
    );
  };

  const handleDeleteAllDrafts = () => {
    if (drafts.length === 0) return;
    Alert.alert(
      t('creations.deleteAllDraftsTitle'),
      t('creations.deleteAllDraftsConfirm', { count: drafts.length }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('creations.deleteAllBtn'),
          style: 'destructive',
          onPress: () => deleteManyMutation.mutate(drafts.map((m) => m.id)),
        },
      ],
    );
  };

  const styles = useMemo(() => makeStyles(C), [C]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        {selectionMode ? (
          <>
            <TouchableOpacity onPress={cancelSelection}>
              <Text style={styles.headerAction}>{t('common.cancel')}</Text>
            </TouchableOpacity>
            <Text style={styles.headerCount}>{t('creations.selectedCount', { count: selectedIds.size })}</Text>
            <TouchableOpacity onPress={selectAll}>
              <Text style={styles.headerAction}>{t('creations.selectAll')}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('creations.title')}</Text>
            <View style={styles.headerRight}>
              {messages.length > 0 && (
                <TouchableOpacity onPress={() => setSelectionMode(true)} style={styles.selectBtn}>
                  <Text style={styles.selectBtnText}>{t('creations.selectBtn')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </>
        )}
      </View>

      {/* Intro */}
      {!selectionMode && (
        <View style={styles.introBar}>
          <Text style={styles.introText}>{t('creations.introText')}</Text>
        </View>
      )}

      {/* Bouton rapide "Supprimer tous les brouillons" */}
      {!selectionMode && drafts.length > 0 && (
        <TouchableOpacity style={styles.draftsDeleteBar} onPress={handleDeleteAllDrafts} activeOpacity={0.8}>
          <Text style={styles.draftsDeleteText}>{t('creations.draftsDeleteBtn', { count: drafts.length })}</Text>
        </TouchableOpacity>
      )}

      {/* Filter chips */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterLabel, filter === f && styles.filterLabelActive]}>
              {t(`creations.filters.${f}`)}
              {f === 'draft' && messages.filter((m) => m.status === 'draft').length > 0
                ? ` (${messages.filter((m) => m.status === 'draft').length})`
                : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* List */}
      <FlatList
        ref={scrollRef}
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MessageCard
            message={item}
            onPress={() => router.push(`/(app)/message/${item.id}` as never)}
            onDelete={() => handleDelete(item)}
            selectionMode={selectionMode}
            selected={selectedIds.has(item.id)}
            onToggleSelect={() => toggleSelect(item.id)}
          />
        )}
        contentContainerStyle={filtered.length === 0 ? styles.listEmpty : styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          !isLoading ? (
            <EmptyState
              filter={filter}
              onCreate={() => router.push('/(app)/create/' as never)}
            />
          ) : null
        }
      />

      {/* Barre de suppression (mode sélection) */}
      {selectionMode && (
        <View style={[styles.selectionBar, { paddingBottom: 90 + insets.bottom }]}>
          <TouchableOpacity
            style={[styles.deleteSelectedBtn, selectedIds.size === 0 && { opacity: 0.4 }]}
            onPress={handleDeleteSelected}
            disabled={selectedIds.size === 0 || deleteManyMutation.isPending}
            activeOpacity={0.85}
          >
            <Text style={styles.deleteSelectedText}>
              {deleteManyMutation.isPending
                ? t('creations.deleting')
                : `${t('creations.deleteSelectedBtn')}${selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}`}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  backBtn: { justifyContent: 'center', minWidth: 70 },
  backBtnText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurface },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[4],
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: C.primaryContainer,
    backgroundColor: Colors.surfaceContainerLow,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: Colors.onSurface,
    flex: 1,
    textAlign: 'center',
  },
  headerCount: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: Colors.onSurface,
    flex: 1,
    textAlign: 'center',
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, minWidth: 70 },
  headerAction: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: Colors.onSurface,
  },
  selectBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: C.primary,
  },
  selectBtnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: C.primary,
  },

  // Intro
  introBar: {
    marginHorizontal: Spacing[4],
    marginBottom: 4,
    paddingVertical: 10,
    paddingHorizontal: Spacing[4],
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radii.lg,
  },
  introText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    color: Colors.onSurface,
    lineHeight: 22,
  },

  // Barre rapide brouillons
  draftsDeleteBar: {
    marginHorizontal: Spacing[4],
    marginBottom: 4,
    paddingVertical: 10,
    paddingHorizontal: Spacing[4],
    backgroundColor: '#FEF2F2',
    borderRadius: Radii.lg,
    borderWidth: 0.5,
    borderColor: '#FECACA',
    alignItems: 'center',
  },
  draftsDeleteText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.base,
    color: Colors.error,
  },

  // Filters
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
  },
  filterChip: {
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.surfaceContainerHighest,
    backgroundColor: Colors.white,
  },
  filterChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  filterLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: Colors.onSurfaceVariant,
  },
  filterLabelActive: { color: Colors.white },

  // List
  list: { paddingHorizontal: Spacing[4], paddingBottom: 100, gap: 12 },
  listEmpty: { flex: 1 },

  // Card
  cardWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    ...Shadows.sm,
  },
  cardInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing[4],
    gap: 12,
  },
  cardSelected: {
    borderWidth: 1.5,
    borderColor: C.primary,
    backgroundColor: C.primaryContainer + '30',
  },

  // Checkbox
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 10,
  },
  checkboxSelected: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  checkboxTick: {
    color: Colors.white,
    fontSize: 14,
    fontFamily: 'BeVietnamPro_700Bold',
  },

  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: Radii.lg,
    backgroundColor: C.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardIconDraft: { backgroundColor: Colors.surfaceContainer },
  cardIconEmoji: { fontSize: 22 },
  cardInfo: { flex: 1, gap: 4 },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.lg,
    color: Colors.onSurface,
    flex: 1,
  },
  statusBadge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: Radii.full,
  },
  statusDraft: { backgroundColor: Colors.surfaceContainer },
  statusSent: { backgroundColor: C.primaryContainer },
  statusText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.xs,
  },
  statusTextDraft: { color: Colors.onSurfaceVariant },
  statusTextSent: { color: C.primary },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  cardMeta: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    flex: 1,
  },
  musicBadge: {
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: Radii.full,
  },
  musicBadgeReady: { backgroundColor: C.primaryContainer },
  musicBadgePending: { backgroundColor: Colors.surfaceContainer },
  musicBadgeFailed: { backgroundColor: '#FECACA' },
  musicBadgeText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: 10,
    color: C.primary,
  },
  cardPreview: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    color: Colors.onSurfaceVariant,
    lineHeight: 20,
    marginTop: 2,
  },
  deleteBtn: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[4],
    flexShrink: 0,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: { fontSize: 18 },

  // Barre de sélection en bas
  selectionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    paddingHorizontal: Spacing[4],
    paddingVertical: 12,
    paddingBottom: 90,
    backgroundColor: Colors.white,
    borderTopWidth: 0.5,
    borderTopColor: Colors.surfaceContainerHighest,
    ...Shadows.lg,
  },
  deleteSelectedBtn: {
    backgroundColor: Colors.error,
    borderRadius: Radii.full,
    paddingVertical: 15,
    alignItems: 'center',
  },
  deleteSelectedText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.lg,
    color: Colors.white,
  },

  // Empty
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[6],
    gap: 12,
    marginTop: 80,
  },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography['2xl'],
    color: Colors.onSurface,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyBtn: {
    marginTop: 8,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: Radii.full,
    backgroundColor: C.primary,
    ...Shadows.md,
  },
  emptyBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.lg,
    color: Colors.white,
  },
  });
}
