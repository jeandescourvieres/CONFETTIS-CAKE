// ═══════════════════════════════════════════════════════════
//  Confettis & Cake — Livres d'or (liste + création)
// ═══════════════════════════════════════════════════════════

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
  Share,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing, Radii } from '../../../src/constants/theme';
import { useContact } from '../../../src/hooks/useContacts';
import { useColors } from '../../../src/hooks/useColors';
import { useGuestbooks, useCreateGuestbook, useDeleteGuestbook, useToggleGuestbook, useGuestbookEntries } from '../../../src/hooks/useGuestbook';
import type { Guestbook } from '../../../src/hooks/useGuestbook';
import { useTranslation } from 'react-i18next';
import { FeatureIntroCard } from '../../../src/components/ui/FeatureIntroCard';

function shareLink(token: string): string {
  // Deeplink vers la page publique de contribution
  return `confettiscake://guestbook/${token}`;
}

export default function GuestbookListScreen() {
  const router = useRouter();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const { t, i18n } = useTranslation();
  const { contactId } = useLocalSearchParams<{ contactId?: string }>();
  const { data: contactData } = useContact(contactId ?? '');

  const { data: books = [], isLoading } = useGuestbooks();
  const { mutateAsync: createBook, isPending: isCreating } = useCreateGuestbook();
  const { mutateAsync: deleteBook } = useDeleteGuestbook();
  const { mutateAsync: toggleBook } = useToggleGuestbook();

  const [createVisible, setCreateVisible] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');

  // Pré-remplissage depuis la fiche contact
  useEffect(() => {
    if (contactData) {
      const firstName = contactData.name.split(' ').slice(1).join(' ') || contactData.name.split(' ')[0];
      setNewTitle(t('guestbook.prefillTitle', { name: firstName }));
      setCreateVisible(true);
    }
  }, [contactData?.id]);

  const [selectedBook, setSelectedBook] = useState<Guestbook | null>(null);
  const [bookDetailVisible, setBookDetailVisible] = useState(false);

  const { data: entries = [], isLoading: isLoadingEntries } = useGuestbookEntries(selectedBook?.id ?? '');

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    try {
      await createBook({
        title: newTitle.trim(),
        event_date: newDate.trim() || null,
        contact_id: contactId ?? null,
      });
      setCreateVisible(false);
      setNewTitle('');
      setNewDate('');
    } catch {
      Alert.alert(t('guestbook.errorTitle'), t('guestbook.errorCreate'));
    }
  };

  const handleDelete = (book: Guestbook) => {
    Alert.alert(
      t('guestbook.deleteTitle'),
      t('guestbook.deleteMsg', { title: book.title }),
      [
        { text: t('guestbook.deleteCancel'), style: 'cancel' },
        {
          text: t('guestbook.deleteConfirm'),
          style: 'destructive',
          onPress: async () => {
            await deleteBook(book.id);
            if (selectedBook?.id === book.id) {
              setBookDetailVisible(false);
              setSelectedBook(null);
            }
          },
        },
      ]
    );
  };

  const handleShare = async (book: Guestbook) => {
    const link = shareLink(book.token);
    await Share.share({
      message: t('guestbook.shareMsg', { title: book.title, link }),
    });
  };

  const openBook = (book: Guestbook) => {
    setSelectedBook(book);
    setBookDetailVisible(true);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
          <Text style={[styles.backLinkText, { color: Colors.onSurface }]}>{t('guestbook.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('guestbook.title')}</Text>
        <TouchableOpacity onPress={() => setHelpVisible(true)} style={styles.helpBtn}>
          <Text style={styles.helpBtnText}>ℹ️</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        <FeatureIntroCard
          introText={t('guestbook.introText')}
          modeEmploiLines={t('guestbook.modeEmploiLines', { returnObjects: true }) as string[]}
        />

        {/* Bouton créer */}
        <TouchableOpacity
          style={[styles.createBtn, { backgroundColor: C.primary }]}
          onPress={() => setCreateVisible(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.createBtnText}>{t('guestbook.createBtn')}</Text>
        </TouchableOpacity>

        {/* Loading */}
        {isLoading && (
          <View style={styles.center}>
            <ActivityIndicator color={C.primary} />
          </View>
        )}

        {/* Liste */}
        {!isLoading && books.length === 0 && (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyEmoji}>📒</Text>
            <Text style={styles.emptyTitle}>{t('guestbook.emptyTitle')}</Text>
            <Text style={styles.emptySub}>{t('guestbook.emptySub')}</Text>
          </View>
        )}

        {books.map((book) => (
          <TouchableOpacity
            key={book.id}
            style={[styles.bookCard, !book.is_open && styles.bookCardClosed]}
            onPress={() => openBook(book)}
            activeOpacity={0.8}
          >
            <View style={styles.bookCardLeft}>
              <Text style={styles.bookEmoji}>📒</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.bookTitle}>{book.title}</Text>
                {book.event_date && (
                  <Text style={styles.bookDate}>
                    📅 {new Date(book.event_date).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' })}
                  </Text>
                )}
                <View style={[styles.bookStatusPill, book.is_open ? styles.bookStatusOpen : styles.bookStatusClosed]}>
                  <Text style={[styles.bookStatusText, book.is_open ? { color: '#2E7D32' } : { color: Colors.onSurfaceVariant }]}>
                    {book.is_open ? t('guestbook.statusOpen') : t('guestbook.statusClosed')}
                  </Text>
                </View>
              </View>
            </View>
            <Text style={[styles.bookArrow, { color: C.primary }]}>›</Text>
          </TouchableOpacity>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Modal création ─────────────────────────────── */}
      <Modal visible={createVisible} transparent animationType="slide" onRequestClose={() => setCreateVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('guestbook.createModalTitle')}</Text>
              <TouchableOpacity onPress={() => setCreateVisible(false)} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>{t('guestbook.fieldForWho')}</Text>
              <TextInput
                style={styles.input}
                placeholder={t('guestbook.placeholderTitle')}
                placeholderTextColor="#aaa"
                value={newTitle}
                onChangeText={setNewTitle}
                autoCapitalize="sentences"
                returnKeyType="next"
              />
              <Text style={styles.fieldLabel}>{t('guestbook.fieldDate')}</Text>
              <TextInput
                style={styles.input}
                placeholder={t('guestbook.placeholderDate')}
                placeholderTextColor="#aaa"
                value={newDate}
                onChangeText={setNewDate}
                keyboardType="numbers-and-punctuation"
                returnKeyType="done"
              />
              <Text style={styles.fieldHint}>{t('guestbook.fieldHint')}</Text>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: C.primary }, (!newTitle.trim() || isCreating) && { opacity: 0.4 }]}
                onPress={handleCreate}
                disabled={!newTitle.trim() || isCreating}
                activeOpacity={0.85}
              >
                {isCreating
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.saveBtnText}>{t('guestbook.saveBtn')}</Text>}
              </TouchableOpacity>
              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Modal détail livre d'or ─────────────────── */}
      {selectedBook && (
        <Modal visible={bookDetailVisible} transparent animationType="slide" onRequestClose={() => setBookDetailVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalSheet, { maxHeight: '90%' }]}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { flex: 1 }]} numberOfLines={1}>{selectedBook.title}</Text>
                <TouchableOpacity onPress={() => setBookDetailVisible(false)} style={styles.modalCloseBtn}>
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Actions */}
              <View style={styles.bookActions}>
                <TouchableOpacity
                  style={[styles.bookActionBtn, { backgroundColor: '#25D366' }]}
                  onPress={() => handleShare(selectedBook)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.bookActionBtnText}>{t('guestbook.actionShare')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.bookActionBtn, { backgroundColor: selectedBook.is_open ? Colors.onSurfaceVariant : C.primary }]}
                  onPress={() => toggleBook({ id: selectedBook.id, is_open: !selectedBook.is_open })}
                  activeOpacity={0.85}
                >
                  <Text style={styles.bookActionBtnText}>{selectedBook.is_open ? t('guestbook.actionClose') : t('guestbook.actionReopen')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.bookActionBtn, { backgroundColor: Colors.error }]}
                  onPress={() => handleDelete(selectedBook)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.bookActionBtnText}>{t('guestbook.actionDelete')}</Text>
                </TouchableOpacity>
              </View>

              {/* Compteur */}
              <Text style={styles.entriesCount}>
                {isLoadingEntries ? t('guestbook.loading') : t('guestbook.entriesCount', { count: entries.length })}
              </Text>

              {/* Liste contributions */}
              <ScrollView style={styles.entriesList} showsVerticalScrollIndicator={false}>
                {entries.length === 0 && !isLoadingEntries && (
                  <View style={styles.entriesEmpty}>
                    <Text style={styles.entriesEmptyText}>
                      {t('guestbook.entriesEmpty')}
                    </Text>
                  </View>
                )}
                {entries.map((entry) => (
                  <View key={entry.id} style={styles.entryCard}>
                    <View style={styles.entryHeader}>
                      <Text style={[styles.entryName, { color: C.primary }]}>{entry.contributor_name}</Text>
                      <Text style={styles.entryDate}>
                        {new Date(entry.created_at).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })}
                      </Text>
                    </View>
                    <Text style={styles.entryMessage}>{entry.message}</Text>
                  </View>
                ))}
                <View style={{ height: 40 }} />
              </ScrollView>

              {/* Bouton envoyer le livre d'or */}
              {entries.length > 0 && (
                <View style={styles.sendFinalWrap}>
                  <TouchableOpacity
                    style={[styles.sendFinalBtn, { backgroundColor: C.primary }]}
                    onPress={async () => {
                      const recap = entries.map((e) => t('guestbook.sendFinalEntry', { name: e.contributor_name, message: e.message })).join('\n');
                      await Share.share({
                        message: t('guestbook.sendFinalMsg', { title: selectedBook.title, entries: recap }),
                      });
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.sendFinalBtnText}>{t('guestbook.sendFinalBtn')}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Modal>
      )}

      {/* ── Modal aide ─────────────────────────────────── */}
      <Modal visible={helpVisible} transparent animationType="fade" onRequestClose={() => setHelpVisible(false)}>
        <TouchableOpacity style={styles.helpModalOverlay} activeOpacity={1} onPress={() => setHelpVisible(false)}>
          <View style={styles.helpModalCard}>
            <View style={styles.helpModalHeader}>
              <Text style={styles.helpModalTitle}>{t('guestbook.helpTitle')}</Text>
              <TouchableOpacity onPress={() => setHelpVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.helpModalClose}>{t('guestbook.helpClose')}</Text>
              </TouchableOpacity>
            </View>
            {(t('guestbook.helpItems', { returnObjects: true }) as Array<{ title: string; body: string }>).map((s) => (
              <View key={s.title} style={styles.helpModalSection}>
                <Text style={styles.helpModalSectionTitle}>{s.title}</Text>
                <Text style={styles.helpModalSectionBody}>{s.body}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },

  topbar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing[4], paddingVertical: 12,
    borderBottomWidth: 0.5, borderBottomColor: C.primaryContainer,
    backgroundColor: Colors.surfaceContainerLow,
  },
  backLink: { justifyContent: 'center', minWidth: 70 },
  backLinkText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
  topbarTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface, flex: 1, textAlign: 'center' },
  helpBtn: { marginLeft: 34, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: C.primaryContainer },
  helpBtnText: { fontSize: 18 },

  content: { padding: Spacing[4], gap: Spacing[3] },

  createBtn: {
    borderRadius: Radii.full,
    paddingVertical: 15,
    alignItems: 'center',
  },
  createBtnText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.md, color: Colors.white },

  center: { alignItems: 'center', paddingVertical: 32 },

  emptyWrap: { alignItems: 'center', paddingTop: 40, gap: 10 },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.xl, color: Colors.onSurface },
  emptySub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22, paddingHorizontal: 20 },

  bookCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.white, borderRadius: Radii.xl,
    padding: Spacing[4], borderWidth: 0.5, borderColor: Colors.surfaceContainerHighest,
    gap: 12,
  },
  bookCardClosed: { opacity: 0.65 },
  bookCardLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1 },
  bookEmoji: { fontSize: 28, lineHeight: 34 },
  bookTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.md, color: Colors.onSurface, marginBottom: 4 },
  bookDate: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, marginBottom: 6 },
  bookStatusPill: {
    alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 10,
    borderRadius: Radii.full,
  },
  bookStatusOpen: { backgroundColor: '#E8F5E9' },
  bookStatusClosed: { backgroundColor: Colors.surfaceContainerLow },
  bookStatusText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs },
  bookArrow: { fontSize: 26, lineHeight: 30 },

  // Modal commun
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-start' },
  modalSheet: {
    backgroundColor: Colors.background, borderBottomLeftRadius: Radii['2xl'],
    borderBottomRightRadius: Radii['2xl'], paddingTop: 8, paddingBottom: 0,
    maxHeight: '85%',
  },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.outlineVariant, alignSelf: 'center', marginTop: 10, marginBottom: 4 },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing[4], paddingVertical: 12,
    borderBottomWidth: 0.5, borderBottomColor: Colors.surfaceContainer,
  },
  modalTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.lg, color: Colors.onSurface },
  modalCloseBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  modalCloseText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurfaceVariant },
  modalBody: { paddingHorizontal: Spacing[4], paddingTop: 16 },

  fieldLabel: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, textTransform: 'uppercase', letterSpacing: 0.8, color: Colors.onSurfaceVariant, marginBottom: 8, marginTop: 4 },
  input: {
    borderWidth: 1, borderColor: Colors.outlineVariant, borderRadius: Radii.md,
    paddingVertical: 12, paddingHorizontal: 14,
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md, color: Colors.onSurface,
    backgroundColor: Colors.white, marginBottom: 20,
  },
  fieldHint: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant, lineHeight: 18, marginBottom: 20, fontStyle: 'italic' },
  saveBtn: { borderRadius: Radii.full, paddingVertical: 14, alignItems: 'center', marginBottom: 8 },
  saveBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: Colors.white },

  // Détail
  bookActions: { flexDirection: 'row', gap: 8, padding: Spacing[4], paddingBottom: 0 },
  bookActionBtn: { flex: 1, borderRadius: Radii.full, paddingVertical: 10, alignItems: 'center' },
  bookActionBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, color: Colors.white },
  entriesCount: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurfaceVariant, paddingHorizontal: Spacing[4], paddingVertical: 12 },
  entriesList: { paddingHorizontal: Spacing[4] },
  entriesEmpty: { alignItems: 'center', paddingVertical: 32 },
  entriesEmptyText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22 },
  entryCard: {
    backgroundColor: Colors.white, borderRadius: Radii.lg, padding: Spacing[4],
    marginBottom: 10, borderWidth: 0.5, borderColor: C.primaryContainer, gap: 6,
  },
  entryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  entryName: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.md },
  entryDate: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant },
  entryMessage: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onSurface, lineHeight: 22 },
  sendFinalWrap: { padding: Spacing[4], paddingTop: 0 },
  sendFinalBtn: { borderRadius: Radii.full, paddingVertical: 15, alignItems: 'center' },
  sendFinalBtnText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.md, color: Colors.white },

  // Modal aide
  helpModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  helpModalCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, width: '100%', gap: 12 },
  helpModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  helpModalTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.base, color: Colors.onSurface, flex: 1, lineHeight: 22 },
  helpModalClose: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: C.primary },
  helpModalSection: { gap: 3 },
  helpModalSectionTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurface },
  helpModalSectionBody: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 19 },
  });
}
