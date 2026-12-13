import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, StyleSheet, Modal, ActivityIndicator, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Radii } from '../../constants/theme';
import { CARD_BACKGROUNDS, THEME_BACKGROUNDS, BG_TABS, OCCASION_TAB, cardBackgroundUrl, type BgTab } from '../../constants/cardBackgrounds';
import { uploadCardImage } from '../../services/cardImageUpload';

interface Props {
  value: string;                       // slug du fond choisi, 'photo' = ma photo, '' = aucun
  onChange: (slug: string) => void;
  photoUrl?: string;                   // URL de « ma photo » une fois envoyée
  onPhotoChange?: (url: string) => void;
  horizontal?: boolean;                // true : bandeau défilant ; false : grille de 3 colonnes
  occasion?: string;                   // occasion de la carte : ouvre l'onglet correspondant
}

const SELECTED = '#7C3AED';

export function CardBackgroundPicker({ value, onChange, photoUrl = '', onPhotoChange, horizontal = false, occasion }: Props) {
  const { t } = useTranslation();
  // Onglet : celui de l'occasion si un thème est choisi dedans, sinon celui de l'occasion, sinon Paysages
  const [tab, setTab] = useState<BgTab>(() => {
    const th = THEME_BACKGROUNDS.find((x) => x.slug === value);
    if (th) return th.tab;
    return (occasion && OCCASION_TAB[occasion]) || 'paysages';
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handlePhotoTile = () => {
    // Une photo est déjà envoyée mais pas sélectionnée : on la ré-active. Sinon (ou si on reclique dessus) : nouvelle photo.
    if (photoUrl && value !== 'photo') { onChange('photo'); return; }
    setConsent(false);
    setModalOpen(true);
  };

  const pickPhoto = async (source: 'camera' | 'gallery') => {
    if (!consent) { Alert.alert(t('cardBackgrounds.photoTitle'), t('cardBackgrounds.consentFirst')); return; }
    const perm = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== 'granted') return;
    const opts = { mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false, quality: 0.8 };
    const result = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (result.canceled || !result.assets[0]) return;
    setUploading(true);
    try {
      const url = await uploadCardImage(result.assets[0].uri, 'card-bg');
      onPhotoChange?.(url);
      onChange('photo');
      setModalOpen(false);
    } catch (e) {
      const status = (e as { status?: number }).status;
      Alert.alert(t('festif.uploadErrorTitle'), t('festif.uploadFailed', { status: status ?? '?' }));
    } finally {
      setUploading(false);
    }
  };

  const tabItems: { slug: string; emoji: string; label?: string }[] = tab === 'paysages'
    ? CARD_BACKGROUNDS
    : THEME_BACKGROUNDS.filter((x) => x.tab === tab);
  const items: { slug: string; emoji: string; label?: string }[] = [{ slug: 'photo', emoji: '📷' }, { slug: '', emoji: '🚫' }, ...tabItems];

  const renderItem = (it: { slug: string; emoji: string; label?: string }) => {
    const active = value === it.slug;
    const isPhoto = it.slug === 'photo';
    return (
      <TouchableOpacity
        key={it.slug || 'none'}
        onPress={() => (isPhoto ? handlePhotoTile() : onChange(it.slug))}
        activeOpacity={0.85}
        style={[horizontal ? styles.itemH : styles.itemGrid, active && styles.itemActive]}
      >
        {isPhoto ? (
          photoUrl ? (
            <Image source={{ uri: photoUrl }} style={styles.thumb} resizeMode="cover" />
          ) : (
            <View style={[styles.thumb, styles.photoThumb]}>
              <Text style={{ fontSize: 34 }}>📷</Text>
            </View>
          )
        ) : it.slug ? (
          <Image source={{ uri: cardBackgroundUrl(it.slug) }} style={styles.thumb} resizeMode="cover" />
        ) : (
          <View style={[styles.thumb, styles.noneThumb]}>
            <Text style={{ fontSize: 28 }}>{it.emoji}</Text>
          </View>
        )}
        <View style={styles.labelWrap}>
          <Text style={styles.label} numberOfLines={2}>
            {isPhoto ? t('cardBackgrounds.photo') : it.slug ? `${it.emoji} ${t(`cardBackgrounds.${it.slug}`, { defaultValue: it.label ?? it.slug })}` : t('cardBackgrounds.none')}
          </Text>
        </View>
        {active && (
          <View style={styles.check}><Text style={styles.checkText}>✓</Text></View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
        {BG_TABS.map((tb) => (
          <TouchableOpacity
            key={tb.id}
            onPress={() => setTab(tb.id)}
            activeOpacity={0.85}
            style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1.5, borderColor: tab === tb.id ? SELECTED : Colors.outlineVariant, backgroundColor: tab === tb.id ? SELECTED : '#fff' }}
          >
            <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 12, color: tab === tb.id ? '#fff' : Colors.onSurface }}>
              {tb.emoji} {t(`cardBackgrounds.tab_${tb.id}`, { defaultValue: tb.label })}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {horizontal ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
          {items.map(renderItem)}
        </ScrollView>
      ) : (
        <View style={styles.grid}>{items.map(renderItem)}</View>
      )}

      {/* Choix de la photo + case de consentement */}
      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => !uploading && setModalOpen(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{t('cardBackgrounds.photoTitle')}</Text>
            <Text style={styles.sheetIntro}>{t('cardBackgrounds.photoIntro')}</Text>

            <TouchableOpacity
              style={[styles.consentRow, consent && styles.consentRowOn]}
              onPress={() => setConsent((c) => !c)}
              activeOpacity={0.85}
            >
              <View style={[styles.checkbox, consent && styles.checkboxOn]}>
                {consent && <Text style={styles.checkMark}>✓</Text>}
              </View>
              <Text style={styles.consentText}>{t('cardBackgrounds.consent')}</Text>
            </TouchableOpacity>

            {uploading ? (
              <View style={{ alignItems: 'center', gap: 8, paddingVertical: 14 }}>
                <ActivityIndicator size="large" color={SELECTED} />
                <Text style={styles.sheetIntro}>{t('cardBackgrounds.uploading')}</Text>
              </View>
            ) : (
              <>
                <TouchableOpacity style={[styles.sheetBtn, !consent && styles.sheetBtnOff]} onPress={() => pickPhoto('gallery')} activeOpacity={0.85}>
                  <Text style={styles.sheetBtnText}>{t('cardBackgrounds.pickGallery')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.sheetBtn, !consent && styles.sheetBtnOff]} onPress={() => pickPhoto('camera')} activeOpacity={0.85}>
                  <Text style={styles.sheetBtnText}>{t('cardBackgrounds.takePhoto')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalOpen(false)} activeOpacity={0.8}>
                  <Text style={styles.cancelText}>{t('common.cancel')}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  itemGrid: { width: '31.5%', borderRadius: Radii.lg, borderWidth: 3, borderColor: 'transparent', overflow: 'hidden', backgroundColor: '#fff' },
  itemH: { width: 104, borderRadius: Radii.lg, borderWidth: 3, borderColor: 'transparent', overflow: 'hidden', backgroundColor: '#fff' },
  itemActive: { borderColor: SELECTED },
  thumb: { width: '100%', aspectRatio: 2 / 3, backgroundColor: Colors.surfaceContainerHighest },
  noneThumb: { alignItems: 'center', justifyContent: 'center' },
  photoThumb: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EDE9FE' },
  labelWrap: { paddingVertical: 6, paddingHorizontal: 4, minHeight: 38, justifyContent: 'center' },
  label: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 11, color: Colors.onSurface, textAlign: 'center', lineHeight: 14 },
  check: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: SELECTED, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#fff', fontSize: 14, fontWeight: '800' },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: '#fff', borderRadius: 20, padding: 18, gap: 12 },
  sheetTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: Colors.onSurface },
  sheetIntro: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FEF3C7', borderRadius: Radii.lg, padding: 14, borderWidth: 3, borderColor: '#F59E0B' },
  consentRowOn: { backgroundColor: '#DCFCE7', borderColor: '#16A34A' },
  checkbox: { width: 32, height: 32, borderRadius: 8, borderWidth: 3, borderColor: '#B45309', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
  checkMark: { color: '#fff', fontSize: 20, fontWeight: '800' },
  consentText: { flex: 1, fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurface, lineHeight: 19 },
  sheetBtn: { backgroundColor: SELECTED, borderRadius: Radii.full, paddingVertical: 14, alignItems: 'center' },
  sheetBtnOff: { opacity: 0.35 },
  sheetBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: '#fff' },
  cancelBtn: { alignItems: 'center', paddingVertical: 8 },
  cancelText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurfaceVariant },
});
