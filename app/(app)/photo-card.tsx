import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Image,
  ActivityIndicator, TextInput, Share, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../src/services/supabase';
import { useColors } from '../../src/hooks/useColors';
import { Typography, Spacing, Radii } from '../../src/constants/theme';

const THEMES = [
  { value: 'star', emoji: '🌟', label: 'La star', caption: { birthday: 'Joyeux anniversaire la star !', nameday: 'Bonne fête la star !' } },
  { value: 'pirate', emoji: '🏴‍☠️', label: 'Le capitaine', caption: { birthday: 'Joyeux anniversaire capitaine !', nameday: 'Bonne fête capitaine !' } },
];
const OCCASIONS = [
  { value: 'birthday', emoji: '🎂', label: 'Anniversaire' },
  { value: 'nameday', emoji: '🌸', label: 'Fête' },
] as const;
type OccasionValue = typeof OCCASIONS[number]['value'];

export default function PhotoCardScreen() {
  const C = useColors();
  const router = useRouter();

  const [consent, setConsent] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoB64, setPhotoB64] = useState<string | null>(null);
  const [theme, setTheme] = useState(THEMES[0]);
  const [occasion, setOccasion] = useState<OccasionValue>('birthday');
  const [caption, setCaption] = useState(THEMES[0].caption.birthday);
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const handlePicked = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || !result.assets?.[0]?.base64) return;
    setPhotoUri(result.assets[0].uri);
    setPhotoB64(result.assets[0].base64);
    setResultUrl(null);
  };

  const pickPhoto = async (source: 'camera' | 'gallery') => {
    if (!consent) {
      Alert.alert('Un instant', "Coche d'abord la case de consentement ci-dessus.");
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { allowsEditing: false, quality: 0.4, base64: true };
    if (source === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Accès refusé', "Autorise l'accès à l'appareil photo pour prendre une photo.");
        return;
      }
      handlePicked(await ImagePicker.launchCameraAsync(options));
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Accès refusé', "Autorise l'accès aux photos pour choisir une image.");
        return;
      }
      handlePicked(await ImagePicker.launchImageLibraryAsync({ ...options, mediaTypes: ImagePicker.MediaTypeOptions.Images }));
    }
  };

  const generate = async () => {
    if (!photoB64) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-photo-card', {
        body: { image_base64: photoB64, theme: theme.value, occasion },
      });
      if (error) {
        let detail = (error as Error).message ?? 'Erreur';
        try {
          const ctx = (error as unknown as { context?: unknown }).context;
          if (ctx && typeof (ctx as Response).json === 'function') {
            const b = await (ctx as Response).json();
            if (b?.error) detail = b.error;
          }
        } catch { /* ignore */ }
        throw new Error(detail);
      }
      if (data?.error) throw new Error(data.error);
      setResultUrl(data.url as string);
    } catch (e) {
      Alert.alert('Création impossible', e instanceof Error ? e.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const share = async () => {
    if (!resultUrl) return;
    await Share.share({ message: `${caption}\n${resultUrl}` });
  };

  useEffect(() => {
    if (!loading) { setElapsed(0); return; }
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [loading]);

  const s = makeStyles(C);

  if (loading) {
    const msg = elapsed < 10 ? "L'IA prépare ta scène…" : elapsed < 25 ? "Elle te met en costume… 🎨" : elapsed < 45 ? 'Dernières retouches… ✨' : "Encore un instant, c'est presque fini ! ⏳";
    return (
      <SafeAreaView style={s.container} edges={['top']}>
        <View style={s.loadingBox}>
          <Text style={s.title}>Création de ta carte…</Text>
          {photoUri && <Image source={{ uri: photoUri }} style={s.loadingPhoto} blurRadius={18} />}
          <ActivityIndicator size="large" color={C.primary} style={{ marginTop: 16 }} />
          <Text style={[s.hint, { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base }]}>{msg}</Text>
          <Text style={s.hint}>{`${elapsed} s — compte environ 20 à 40 secondes`}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={{ minWidth: 70 }}>
          <Text style={s.back}>‹ Retour</Text>
        </TouchableOpacity>
        <Text style={s.topTitle}>Carte photo IA</Text>
        <View style={{ width: 70 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 80, gap: 14 }}>
        {resultUrl ? (
          <>
            <Text style={s.title}>Ta carte est prête ! 🎉</Text>
            <View style={s.cardWrap}>
              <Image source={{ uri: resultUrl }} style={s.cardImage} resizeMode="cover" />
              <Text style={s.cardCaption}>{caption}</Text>
            </View>
            <TouchableOpacity style={s.primaryBtn} onPress={share} activeOpacity={0.85}>
              <Text style={s.primaryBtnText}>Partager la carte</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.secondaryBtn} onPress={() => setResultUrl(null)} activeOpacity={0.85}>
              <Text style={s.secondaryBtnText}>Recommencer</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={s.title}>Et si tu étais la star de la carte ? 🌟</Text>
            <Text style={s.hint}>
              Choisis une photo de face, bien éclairée : l'IA te place dans une scène et ajoute une légende.
            </Text>

            <Text style={s.step}>1. Confirme</Text>
            <TouchableOpacity
              style={[s.consentRow, consent && s.consentRowOn]}
              onPress={() => setConsent((v) => !v)}
              activeOpacity={0.85}
            >
              <View style={[s.checkbox, consent && s.checkboxOn]}>
                {consent && <Text style={s.checkMark}>✓</Text>}
              </View>
              <Text style={s.consentText}>
                Cette photo est la mienne, ou j'ai l'accord de la personne. Elle est majeure.
              </Text>
            </TouchableOpacity>

            <Text style={s.step}>2. Ajoute une photo</Text>
            <View style={{ gap: 10 }}>
              <TouchableOpacity style={[s.bigBtn, { backgroundColor: '#7C3AED' }, !consent && { opacity: 0.55 }]} onPress={() => pickPhoto('camera')} activeOpacity={0.85}>
                <Text style={s.bigBtnText}>📷 Prendre une photo maintenant</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.bigBtn, { backgroundColor: '#0891B2' }, !consent && { opacity: 0.55 }]} onPress={() => pickPhoto('gallery')} activeOpacity={0.85}>
                <Text style={s.bigBtnText}>🖼️ Choisir dans ma galerie</Text>
              </TouchableOpacity>
            </View>
            {photoUri && (
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Image source={{ uri: photoUri }} style={s.pickedPhoto} resizeMode='cover' />
                <Text style={[s.hint, { fontFamily: 'BeVietnamPro_700Bold', color: '#16A34A' }]}>Photo prête ✅ Passe à l'étape 3 ci-dessous</Text>
              </View>
            )}

            <Text style={s.step}>3. Pour quelle occasion ?</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {OCCASIONS.map((o) => (
                <TouchableOpacity
                  key={o.value}
                  style={[s.chip, { flex: 1, alignItems: 'center', paddingVertical: 16 }, occasion === o.value && s.chipActive]}
                  onPress={() => { setOccasion(o.value); setCaption(theme.caption[o.value]); }}
                  activeOpacity={0.85}
                >
                  <Text style={[s.chipText, { fontSize: Typography.base }, occasion === o.value && { color: '#fff' }]}>{o.emoji} {o.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.step}>4. Choisis le thème</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {THEMES.map((t) => (
                <TouchableOpacity
                  key={t.value}
                  style={[s.chip, theme.value === t.value && s.chipActive]}
                  onPress={() => { setTheme(t); setCaption(t.caption[occasion]); }}
                >
                  <Text style={[s.chipText, theme.value === t.value && { color: '#fff' }]}>{t.emoji} {t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.step}>5. Légende</Text>
            <TextInput
              value={caption}
              onChangeText={setCaption}
              maxLength={60}
              style={s.input}
              placeholderTextColor={C.onSurfaceVariant}
            />

            <TouchableOpacity
              style={[s.bigBtn, { backgroundColor: '#16A34A' }, (!photoB64 || !consent) && { opacity: 0.4 }]}
              onPress={generate}
              disabled={!photoB64 || !consent}
              activeOpacity={0.85}
            >
              <Text style={s.bigBtnText}>✨ Créer ma carte</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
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
    },
    back: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: C.primary },
    topTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: C.onSurface },
    title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: C.onSurface, textAlign: 'center' },
    hint: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: C.onSurfaceVariant, lineHeight: 20, textAlign: 'center' },
    label: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: C.onSurface },
    step: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: C.primary },
    consentRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#FEF3C7', borderRadius: Radii.lg, padding: 16, borderWidth: 3, borderColor: '#F59E0B' },
    consentRowOn: { backgroundColor: '#DCFCE7', borderColor: '#16A34A' },
    checkbox: { width: 36, height: 36, borderRadius: 8, borderWidth: 3, borderColor: '#B45309', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
    checkboxOn: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
    checkMark: { color: '#fff', fontSize: 24, fontWeight: '800' },
    consentText: { flex: 1, fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: C.onSurface, lineHeight: 19 },
    pickBtn: { height: 220, borderRadius: Radii.xl, borderWidth: 2, borderStyle: 'dashed', borderColor: C.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    pickBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: C.primary },
    pickedPhoto: { width: 150, height: 200, borderRadius: Radii.lg },
    chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: Radii.full, borderWidth: 1.5, borderColor: C.primary },
    chipActive: { backgroundColor: C.primary },
    chipText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: C.primary },
    input: { borderWidth: 1, borderColor: C.outlineVariant, borderRadius: Radii.lg, paddingHorizontal: 14, paddingVertical: 10, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: C.onSurface },
    bigBtn: { borderRadius: Radii.xl, paddingVertical: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FDE047', minHeight: 70 },
    bigBtnText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: '#FFFFFF', textAlign: 'center' },
    primaryBtn: { backgroundColor: C.primary, borderRadius: Radii.full, paddingVertical: 14, alignItems: 'center' },
    primaryBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#fff' },
    secondaryBtn: { borderRadius: Radii.full, paddingVertical: 12, alignItems: 'center', borderWidth: 1.5, borderColor: C.primary },
    secondaryBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: C.primary },
    cardWrap: { borderRadius: Radii.xl, overflow: 'hidden', aspectRatio: 2 / 3, backgroundColor: '#000' },
    cardImage: { width: '100%', height: '100%' },
    cardCaption: {
      position: 'absolute', left: 16, right: 16, bottom: 22, textAlign: 'center',
      fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 26, color: '#fff',
      textShadowColor: 'rgba(0,0,0,0.85)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6,
    },
    loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing[4], gap: 12 },
    loadingPhoto: { width: 200, height: 260, borderRadius: Radii.xl, marginTop: 8 },
  });
}
