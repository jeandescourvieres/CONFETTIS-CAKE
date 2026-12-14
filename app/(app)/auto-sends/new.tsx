import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, TextInput, ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Colors, Typography, Spacing, Radii, Shadows, TAB_BAR_CONTENT_HEIGHT } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';
import { Button3D } from '../../../src/components/ui/Button3D';
import { alertMissing } from '../../../src/utils/alertMissing';
import { useTemplates, useCreateScheduledSend, useCreateCustomTemplate } from '../../../src/hooks/useAutoSends';
import { useContacts } from '../../../src/hooks/useContacts';
import type { CardTemplate } from '../../../src/services/autoSends.service';
import { useTabBarOffset } from '../../../src/hooks/useTabBarOffset';

type Step = 1 | 2 | 3;
type TplSubStep = 'occasion' | 'ton' | 'longueur' | 'style' | 'list';
type TriggerEvent = 'birthday' | 'nameday';
type Channel = 'sms' | 'email';
type Ton = 'tu' | 'vous';
type Longueur = 'moyen' | 'long';
type BirthdayStyle = 'chaleureux' | 'elegant' | 'drole' | 'poetique' | 'famille' | 'collegue';

function getTriggerOptions(t: TFunction): { value: TriggerEvent; label: string; emoji: string }[] {
  return [
    { value: 'birthday', label: t('autoSends.occasionBirthday'), emoji: '🎁' },
    { value: 'nameday',  label: t('autoSends.occasionNameday'),  emoji: '🌸' },
  ];
}

function getChannelOptions(t: TFunction): { value: Channel; label: string; emoji: string }[] {
  return [
    { value: 'sms',   label: t('autoSends.channelSms'),   emoji: '📱' },
    { value: 'email', label: t('autoSends.channelEmail'), emoji: '📧' },
  ];
}

function getTonOptions(t: TFunction): { value: Ton; label: string; emoji: string }[] {
  return [
    { value: 'tu',   label: t('autoSends.tonTu'),   emoji: '😊' },
    { value: 'vous', label: t('autoSends.tonVous'), emoji: '🤝' },
  ];
}

function getLongueurOptions(t: TFunction): { value: Longueur; label: string; emoji: string }[] {
  return [
    { value: 'moyen', label: t('autoSends.longueurMoyen'), emoji: '📝' },
    { value: 'long',  label: t('autoSends.longueurLong'),  emoji: '📜' },
  ];
}

function getStyleOptions(t: TFunction): { value: BirthdayStyle; label: string; emoji: string }[] {
  return [
    { value: 'chaleureux', label: t('autoSends.styleChaleureux'), emoji: '🤗' },
    { value: 'elegant',    label: t('autoSends.styleElegant'),    emoji: '🎩' },
    { value: 'drole',      label: t('autoSends.styleDrole'),      emoji: '😄' },
    { value: 'poetique',   label: t('autoSends.stylePoetique'),   emoji: '🌸' },
    { value: 'famille',    label: t('autoSends.styleFamille'),    emoji: '👨‍👩‍👧' },
    { value: 'collegue',   label: t('autoSends.styleCollegue'),   emoji: '💼' },
  ];
}

export default function NewAutoSendScreen() {
  const { t } = useTranslation();
  const C = useColors();
  const insets = useSafeAreaInsets();
  const tabBarOffset = useTabBarOffset();
  const styles = useMemo(() => makeStyles(C), [C]);
  const router = useRouter();
  const { contactId: prefillContactId } = useLocalSearchParams<{ contactId?: string }>();

  const TRIGGER_OPTIONS = useMemo(() => getTriggerOptions(t), [t]);
  const CHANNEL_OPTIONS = useMemo(() => getChannelOptions(t), [t]);
  const TON_OPTIONS = useMemo(() => getTonOptions(t), [t]);
  const LONGUEUR_OPTIONS = useMemo(() => getLongueurOptions(t), [t]);
  const STYLE_OPTIONS = useMemo(() => getStyleOptions(t), [t]);

  // Data
  const { data: templates = [], isLoading: tplLoading } = useTemplates();
  const { data: contacts = [], isLoading: ctLoading } = useContacts();
  const { mutate: createSend, isPending: saving } = useCreateScheduledSend();
  const { mutate: createTpl, isPending: savingTpl } = useCreateCustomTemplate();

  // Wizard state
  const [step, setStep] = useState<Step>(1);
  const [tplSubStep, setTplSubStep] = useState<TplSubStep>('occasion');
  const [selectedTemplate, setSelectedTemplate] = useState<CardTemplate | null>(null);
  const [customMode, setCustomMode] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customContent, setCustomContent] = useState('');
  const [selectedContactIds, setSelectedContactIds] = useState<Set<string>>(
    () => new Set(prefillContactId ? [prefillContactId] : []),
  );
  const [trigger, setTrigger] = useState<TriggerEvent>('birthday');
  const [channel, setChannel] = useState<Channel>('sms');
  const [ton, setTon] = useState<Ton | null>(null);
  const [longueur, setLongueur] = useState<Longueur | null>(null);
  const [birthdayStyle, setBirthdayStyle] = useState<BirthdayStyle | null>(null);
  const [expandedTplId, setExpandedTplId] = useState<string | null>(null);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (!t.is_system) return false;
      if (t.occasion !== trigger) return false;
      if (t.ton !== ton) return false;
      if (t.longueur !== longueur) return false;
      if (trigger === 'birthday' && t.style !== birthdayStyle) return false;
      return true;
    });
  }, [templates, trigger, ton, longueur, birthdayStyle]);

  const customTemplates = useMemo(() => templates.filter((t) => !t.is_system), [templates]);

  const goToTplSubStep = (next: TplSubStep) => {
    setSelectedTemplate(null);
    setTplSubStep(next);
  };

  const tplBackStep = (): TplSubStep | null => {
    switch (tplSubStep) {
      case 'ton': return 'occasion';
      case 'longueur': return 'ton';
      case 'style': return 'longueur';
      case 'list': return trigger === 'birthday' ? 'style' : 'longueur';
      default: return null;
    }
  };

  const [contactSearch, setContactSearch] = useState('');

  // Réinitialiser l'assistant à chaque fois que l'écran est affiché (l'écran reste monté en arrière-plan)
  useFocusEffect(useCallback(() => {
    setStep(1);
    setTplSubStep('occasion');
    setSelectedTemplate(null);
    setCustomMode(false);
    setCustomTitle('');
    setCustomContent('');
    setSelectedContactIds(new Set(prefillContactId ? [prefillContactId] : []));
    setTrigger('birthday');
    setChannel('sms');
    setTon(null);
    setLongueur(null);
    setBirthdayStyle(null);
    setExpandedTplId(null);
    setContactSearch('');
  }, [prefillContactId]));

  const filteredContacts = useMemo(() => {
    const q = contactSearch.toLowerCase();
    return contacts.filter((c) => c.name.toLowerCase().includes(q));
  }, [contacts, contactSearch]);

  // Contacts with birthdays / namedays for relevance indicator
  const relevantContacts = useMemo(() => {
    return new Set(
      contacts
        .filter((c) => trigger === 'birthday' ? !!c.birthday : !!c.name_day)
        .map((c) => c.id),
    );
  }, [contacts, trigger]);

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    const relevant = filteredContacts.filter((c) => relevantContacts.has(c.id));
    if (relevant.length === 0) return;
    setSelectedContactIds((prev) => {
      const next = new Set(prev);
      relevant.forEach((c) => next.add(c.id));
      return next;
    });
  };

  const handleConfirm = () => {
    if (customMode) {
      const title = customTitle.trim() || t('autoSends.defaultTemplateName');
      const content = customContent.trim();
      if (!content) return;
      createTpl(
        { title, content },
        {
          onSuccess: (tpl) => {
            createSend(
              { template_id: tpl.id, contact_ids: [...selectedContactIds], trigger_event: trigger, channel },
              { onSuccess: () => router.back() },
            );
          },
        },
      );
    } else {
      if (!selectedTemplate) return;
      createSend(
        {
          template_id: selectedTemplate.id,
          contact_ids: [...selectedContactIds],
          trigger_event: trigger,
          channel,
        },
        { onSuccess: () => router.back() },
      );
    }
  };

  const canProceed1 = customMode ? customContent.trim().length > 0 : !!selectedTemplate;
  const canProceed2 = selectedContactIds.size > 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.topbar}>
        <TouchableOpacity
          onPress={() => {
            if (step === 1) {
              const prev = tplBackStep();
              if (prev) { setTplSubStep(prev); return; }
            }
            if (step > 1) { setStep((s) => (s - 1) as Step); return; }
            router.back();
          }}
          style={styles.backLink}
        >
          <Text style={[styles.backLinkText, { color: C.primary }]}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {step === 1 ? t('autoSends.topbarStep1') : step === 2 ? t('autoSends.topbarStep2') : t('autoSends.topbarStep3')}
        </Text>
        <View style={{ minWidth: 70 }} />
      </View>

      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${(step / 3) * 100}%` as any }]} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* ── STEP 1 : Template picker (entonnoir occasion → ton → longueur → style → liste) ── */}
        {step === 1 && (
          <>
            {tplSubStep === 'occasion' && (
              <>
                <Text style={styles.stepHint}>{t('autoSends.occasionHint')}</Text>
                <View style={styles.optionRow}>
                  {TRIGGER_OPTIONS.map((opt) => (
                    <TouchableOpacity
                      key={opt.value}
                      style={styles.optionChip}
                      onPress={() => { setTrigger(opt.value); goToTplSubStep('ton'); }}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                      <Text style={styles.optionLabel}>{opt.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {tplSubStep === 'ton' && (
              <>
                <Text style={styles.stepHint}>{t('autoSends.tonHint')}</Text>
                <View style={styles.optionRow}>
                  {TON_OPTIONS.map((opt) => (
                    <TouchableOpacity
                      key={opt.value}
                      style={styles.optionChip}
                      onPress={() => { setTon(opt.value); goToTplSubStep('longueur'); }}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                      <Text style={styles.optionLabel}>{opt.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {tplSubStep === 'longueur' && (
              <>
                <Text style={styles.stepHint}>{t('autoSends.longueurHint')}</Text>
                <View style={styles.optionRow}>
                  {LONGUEUR_OPTIONS.map((opt) => (
                    <TouchableOpacity
                      key={opt.value}
                      style={styles.optionChip}
                      onPress={() => { setLongueur(opt.value); goToTplSubStep(trigger === 'birthday' ? 'style' : 'list'); }}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                      <Text style={styles.optionLabel}>{opt.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {tplSubStep === 'style' && (
              <>
                <Text style={styles.stepHint}>{t('autoSends.styleHint')}</Text>
                <View style={styles.styleGrid}>
                  {STYLE_OPTIONS.map((opt) => (
                    <TouchableOpacity
                      key={opt.value}
                      style={styles.styleChip}
                      onPress={() => { setBirthdayStyle(opt.value); goToTplSubStep('list'); }}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                      <Text style={styles.optionLabel}>{opt.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {tplSubStep === 'list' && (
              <>
                <Text style={styles.stepHint}>{t('autoSends.listHint')}</Text>

                {tplLoading ? (
                  <ActivityIndicator color={C.primary} style={{ marginTop: 40 }} />
                ) : (
                  <View style={styles.tplGrid}>
                    {/* Modèles filtrés par occasion / ton / longueur / style */}
                    {filteredTemplates.map((tpl) => {
                      const expanded = expandedTplId === tpl.id;
                      const isSelected = !customMode && selectedTemplate?.id === tpl.id;
                      return (
                        <TouchableOpacity
                          key={tpl.id}
                          style={[styles.tplCard, isSelected && styles.tplCardSelected]}
                          onPress={() => {
                            setSelectedTemplate(tpl);
                            setCustomMode(false);
                            setExpandedTplId((cur) => (cur === tpl.id ? null : tpl.id));
                          }}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.tplTitle}>{tpl.title}</Text>
                          <Text style={styles.tplPreview} numberOfLines={expanded ? undefined : 3}>{tpl.content}</Text>
                          <Text style={styles.tplExpandHint}>{expanded ? t('autoSends.expandLess') : t('autoSends.expandMore')}</Text>
                          {isSelected && (
                            <TouchableOpacity style={styles.tplConfirmBtn} onPress={() => setStep(2)} activeOpacity={0.85}>
                              <Text style={styles.tplConfirmBtnText}>{t('autoSends.useTemplateBtn')}</Text>
                            </TouchableOpacity>
                          )}
                        </TouchableOpacity>
                      );
                    })}

                    {/* Mes modèles personnalisés */}
                    {customTemplates.map((tpl) => {
                      const expanded = expandedTplId === tpl.id;
                      const isSelected = !customMode && selectedTemplate?.id === tpl.id;
                      return (
                        <TouchableOpacity
                          key={tpl.id}
                          style={[styles.tplCard, styles.tplCardCustom, isSelected && styles.tplCardSelected]}
                          onPress={() => {
                            setSelectedTemplate(tpl);
                            setCustomMode(false);
                            setExpandedTplId((cur) => (cur === tpl.id ? null : tpl.id));
                          }}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.tplTitle}>{tpl.title}</Text>
                          <Text style={styles.tplPreview} numberOfLines={expanded ? undefined : 3}>{tpl.content}</Text>
                          <Text style={styles.tplExpandHint}>{expanded ? t('autoSends.expandLess') : t('autoSends.expandMore')}</Text>
                          {isSelected && (
                            <TouchableOpacity style={styles.tplConfirmBtn} onPress={() => setStep(2)} activeOpacity={0.85}>
                              <Text style={styles.tplConfirmBtnText}>{t('autoSends.useTemplateBtn')}</Text>
                            </TouchableOpacity>
                          )}
                        </TouchableOpacity>
                      );
                    })}

                    {/* Option : À ma façon */}
                    <TouchableOpacity
                      style={[styles.tplCard, styles.tplCardOwn, customMode && styles.tplCardSelected]}
                      onPress={() => { setCustomMode(true); setSelectedTemplate(null); }}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.tplTitle}>{t('autoSends.ownWayTitle')}</Text>
                      <Text style={styles.tplPreview}>{t('autoSends.ownWayDesc')}</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Custom message editor */}
                {customMode && (
                  <View style={styles.customEditor}>
                    <TextInput
                      style={styles.customTitleInput}
                      value={customTitle}
                      onChangeText={setCustomTitle}
                      placeholder={t('autoSends.customTitlePlaceholder')}
                      placeholderTextColor={Colors.onSurfaceVariant}
                    />
                    <TextInput
                      style={styles.customContentInput}
                      value={customContent}
                      onChangeText={setCustomContent}
                      placeholder={t('autoSends.customContentPlaceholder')}
                      placeholderTextColor={Colors.onSurfaceVariant}
                      multiline
                      textAlignVertical="top"
                    />
                    <Text style={styles.customHint}>{t('autoSends.customHint')}</Text>
                  </View>
                )}
              </>
            )}
          </>
        )}

        {/* ── STEP 2 : Contact picker ── */}
        {step === 2 && (
          <>
            <Text style={styles.stepHint}>
              {t('autoSends.contactsHint')}
            </Text>

            <View style={styles.searchRow}>
              <TextInput
                style={styles.searchInput}
                value={contactSearch}
                onChangeText={setContactSearch}
                placeholder={t('autoSends.searchPlaceholder')}
                placeholderTextColor={Colors.onSurfaceVariant}
              />
              <TouchableOpacity style={styles.selectAllBtn} onPress={selectAll}>
                <Text style={styles.selectAllText}>{t('autoSends.selectAllBtn')}</Text>
              </TouchableOpacity>
            </View>

            {selectedContactIds.size > 0 && (
              <View style={[styles.tplConfirmBtn, { backgroundColor: C.primaryContainer, marginTop: 0 }]}>
                <Text style={[styles.tplConfirmBtnText, { color: C.primary }]}>
                  {t('autoSends.selectedCount', { count: selectedContactIds.size })}
                </Text>
              </View>
            )}

            {ctLoading ? (
              <ActivityIndicator color={C.primary} style={{ marginTop: 40 }} />
            ) : (
              <View style={styles.contactList}>
                {filteredContacts.map((contact) => {
                  const selected = selectedContactIds.has(contact.id);
                  const hasEvent = relevantContacts.has(contact.id);
                  return (
                    <TouchableOpacity
                      key={contact.id}
                      style={[styles.contactRow, selected && styles.contactRowSelected]}
                      onPress={() => toggleContact(contact.id)}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.contactAvatar, { backgroundColor: selected ? C.primary : Colors.outlineVariant }]}>
                        <Text style={styles.contactAvatarText}>{contact.name[0].toUpperCase()}</Text>
                      </View>
                      <View style={styles.contactInfo}>
                        <Text style={styles.contactName}>{contact.name}</Text>
                        {!hasEvent && (
                          <Text style={styles.contactNoEvent}>
                            {trigger === 'birthday' ? t('autoSends.noBirthday') : t('autoSends.noNameday')}
                          </Text>
                        )}
                      </View>
                      <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                        {selected && <Text style={styles.checkmark}>✓</Text>}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </>
        )}

        {/* ── STEP 3 : Trigger + Channel ── */}
        {step === 3 && (
          <>
            <Text style={styles.stepHint}>{t('autoSends.channelHint')}</Text>

            <Text style={styles.sectionLabel}>{t('autoSends.channelSectionLabel')}</Text>
            <View style={styles.optionRow}>
              {CHANNEL_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.optionChip, channel === opt.value && styles.optionChipSelected]}
                  onPress={() => setChannel(opt.value)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                  <Text style={[styles.optionLabel, channel === opt.value && styles.optionLabelSelected]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Summary */}
            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>{t('autoSends.summaryTitle')}</Text>
              <Text style={styles.summaryLine}>
                📝 <Text style={styles.summaryBold}>{t('autoSends.summaryTemplate')}</Text>{' '}
                {customMode ? (customTitle.trim() || t('autoSends.defaultTemplateName')) : (selectedTemplate?.title ?? '—')}
              </Text>
              <Text style={styles.summaryLine}>
                👥 <Text style={styles.summaryBold}>{t('autoSends.summaryContacts')}</Text>{' '}
                {t('autoSends.summarySelectedCount', { count: selectedContactIds.size })}
              </Text>
              <View style={styles.summaryContactList}>
                {contacts.filter((c) => selectedContactIds.has(c.id)).map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={styles.summaryContactRow}
                    onPress={() => router.push(`/(app)/contact/${c.id}` as never)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.summaryContactName} numberOfLines={1}>{c.name}</Text>
                    <Text style={styles.summaryContactChevron}>›</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.summaryLine}>
                {trigger === 'birthday' ? '🎁' : '🌸'} <Text style={styles.summaryBold}>{t('autoSends.summaryOccasion')}</Text>{' '}
                {TRIGGER_OPTIONS.find((o) => o.value === trigger)?.label}
              </Text>
              <Text style={styles.summaryLine}>
                {channel === 'sms' ? '📱' : '📧'} <Text style={styles.summaryBold}>{t('autoSends.summaryChannel')}</Text>{' '}
                {CHANNEL_OPTIONS.find((o) => o.value === channel)?.label}
              </Text>
            </View>
          </>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom CTA — masquée pendant les sous-étapes de filtre (occasion/ton/longueur/style) */}
      {(step !== 1 || tplSubStep === 'list') && (
        <View style={[styles.bottomBar, { bottom: tabBarOffset }]}>
          {step < 3 ? (
            <Button3D
              label={step === 2 && selectedContactIds.size > 0
                ? t('autoSends.continueWithCount', { count: selectedContactIds.size })
                : t('autoSends.continueBtn')}
              onPress={() => {
                if (step === 1 && alertMissing(canProceed1 ? [] : [customMode ? t('validation.messageText') : t('validation.messageOrTemplate')])) return;
                if (step === 2 && alertMissing(canProceed2 ? [] : [t('validation.recipients')])) return;
                setStep((s) => (s + 1) as Step);
              }}
              fullWidth
              size="lg"
            />
          ) : (
            <Button3D
              label={saving || savingTpl ? t('autoSends.savingBtn') : t('autoSends.scheduleConfirmBtn')}
              onPress={handleConfirm}
              fullWidth
              size="lg"
              disabled={saving || savingTpl}
            />
          )}
        </View>
      )}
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

    progressBar: { height: 3, backgroundColor: Colors.surfaceContainerHighest },
    progressFill: { height: 3, backgroundColor: C.primary },

    content: { padding: Spacing[4], paddingBottom: 40 },
    stepHint: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.lg,
      color: Colors.onSurface,
      marginBottom: Spacing[4],
      lineHeight: 24,
    },

    // ── Template grid
    tplGrid: { gap: Spacing[3] },
    tplCard: {
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      padding: Spacing[4],
      borderWidth: 2,
      borderColor: 'transparent',
      ...Shadows.sm,
    },
    tplCardSelected: { borderColor: C.primary, backgroundColor: C.primaryContainer },
    tplCardCustom: { borderLeftWidth: 3, borderLeftColor: Colors.secondary },
    tplCardOwn: { borderStyle: 'dashed', borderWidth: 2, borderColor: Colors.outlineVariant },
    tplTitle: {
      fontFamily: 'BeVietnamPro_700Bold',
      fontSize: Typography.sm,
      color: Colors.onSurface,
      marginBottom: 6,
    },
    tplPreview: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.xs,
      color: Colors.onSurfaceVariant,
      lineHeight: 16,
      fontStyle: 'italic',
    },
    tplExpandHint: {
      fontFamily: 'BeVietnamPro_600SemiBold',
      fontSize: Typography.xs,
      color: C.primary,
      marginTop: 6,
    },
    tplConfirmBtn: {
      marginTop: 10,
      backgroundColor: C.primary,
      borderRadius: Radii.full,
      paddingVertical: 10,
      alignItems: 'center',
    },
    tplConfirmBtnText: {
      fontFamily: 'PlusJakartaSans_800ExtraBold',
      fontSize: Typography.sm,
      color: Colors.white,
    },

    // ── Custom editor
    customEditor: {
      marginTop: Spacing[4],
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      padding: Spacing[4],
      gap: Spacing[3],
      ...Shadows.sm,
    },
    customTitleInput: {
      fontFamily: 'BeVietnamPro_600SemiBold',
      fontSize: Typography.md,
      color: Colors.onSurface,
      borderBottomWidth: 1,
      borderBottomColor: Colors.surfaceContainerHighest,
      paddingVertical: 8,
    },
    customContentInput: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurface,
      minHeight: 120,
      lineHeight: 22,
    },
    customHint: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.xs,
      color: Colors.onSurfaceVariant,
      lineHeight: 16,
    },

    // ── Contact picker
    searchRow: { flexDirection: 'row', gap: Spacing[2], marginBottom: Spacing[3], alignItems: 'center' },
    searchInput: {
      flex: 1,
      backgroundColor: Colors.white,
      borderRadius: Radii.lg,
      paddingHorizontal: Spacing[3],
      paddingVertical: 10,
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurface,
      ...Shadows.sm,
    },
    selectAllBtn: {
      paddingHorizontal: Spacing[3],
      paddingVertical: 10,
      backgroundColor: C.primaryContainer,
      borderRadius: Radii.lg,
    },
    selectAllText: {
      fontFamily: 'BeVietnamPro_600SemiBold',
      fontSize: Typography.xs,
      color: C.primary,
    },
    contactList: { gap: Spacing[2] },
    contactRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      padding: Spacing[3],
      borderWidth: 2,
      borderColor: 'transparent',
      ...Shadows.sm,
    },
    contactRowSelected: { borderColor: C.primary },
    contactAvatar: {
      width: 40, height: 40, borderRadius: 20,
      alignItems: 'center', justifyContent: 'center',
    },
    contactAvatarText: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.sm, color: Colors.white },
    contactInfo: { flex: 1 },
    contactName: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurface },
    contactNoEvent: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.outlineVariant, marginTop: 2 },
    checkbox: {
      width: 24, height: 24, borderRadius: 12,
      borderWidth: 2, borderColor: Colors.outlineVariant,
      alignItems: 'center', justifyContent: 'center',
    },
    checkboxSelected: { backgroundColor: C.primary, borderColor: C.primary },
    checkmark: { fontSize: 13, color: Colors.white, lineHeight: 16 },

    // ── Step 3
    sectionLabel: {
      borderLeftWidth: 3,
      borderLeftColor: C.primary,
      paddingLeft: 8,
      paddingVertical: 4,      fontFamily: 'BeVietnamPro_700Bold',
      fontSize: Typography.md,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      color: C.primary,
      marginTop: Spacing[4],
      marginBottom: Spacing[2],
    },
    optionRow: { flexDirection: 'row', gap: Spacing[3] },
    optionChip: {
      flex: 1,
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      padding: Spacing[4],
      alignItems: 'center',
      gap: 8,
      borderWidth: 2,
      borderColor: 'transparent',
      ...Shadows.sm,
    },
    optionChipSelected: { borderColor: C.primary, backgroundColor: C.primaryContainer },
    optionEmoji: { fontSize: 28 },
    optionLabel: {
      fontFamily: 'BeVietnamPro_600SemiBold',
      fontSize: Typography.sm,
      color: Colors.onSurface,
      textAlign: 'center',
    },
    optionLabelSelected: { color: C.primary },

    styleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[3] },
    styleChip: {
      flexBasis: '47%',
      flexGrow: 1,
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      padding: Spacing[4],
      alignItems: 'center',
      gap: 8,
      borderWidth: 2,
      borderColor: 'transparent',
      ...Shadows.sm,
    },

    summary: {
      marginTop: Spacing[5],
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      padding: Spacing[4],
      gap: Spacing[2],
      borderLeftWidth: 3,
      borderLeftColor: C.primary,
      ...Shadows.sm,
    },
    summaryTitle: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.md,
      color: Colors.onSurface,
      marginBottom: Spacing[1],
    },
    summaryLine: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurface,
      lineHeight: 22,
    },
    summaryBold: { fontFamily: 'BeVietnamPro_700Bold' },
    summaryContactList: { marginLeft: Spacing[5], gap: 2 },
    summaryContactRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 4,
    },
    summaryContactName: {
      fontFamily: 'BeVietnamPro_500Medium',
      fontSize: Typography.sm,
      color: C.primary,
      flex: 1,
    },
    summaryContactChevron: { fontSize: 16, color: C.primary },

    // ── Bottom bar
    bottomBar: {
      position: 'absolute', bottom: 0, left: 0, right: 0,
      padding: Spacing[4],
      paddingBottom: 28,
      backgroundColor: Colors.background,
      borderTopWidth: 0.5,
      borderTopColor: Colors.surfaceContainerHighest,
    },
    nextBtn: {
      backgroundColor: C.primary,
      borderRadius: Radii.full,
      paddingVertical: 16,
      alignItems: 'center',
      ...Shadows.md,
    },
    nextBtnDisabled: { opacity: 0.45 },
    nextBtnText: {
      fontFamily: 'PlusJakartaSans_800ExtraBold',
      fontSize: Typography.md,
      color: Colors.white,
    },
  });
}
