import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ActivityIndicator, Linking, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { Colors, Typography, Spacing, Radii, Shadows } from '../constants/theme';
import { useVoiceCommandStore } from '../stores/voiceCommandStore';
import { useVoiceCommandSeen } from '../hooks/useVoiceCommandSeen';
import { useVoiceCommandCollapsed } from '../hooks/useVoiceCommandCollapsed';
import { useContacts, useUpcomingEvents } from '../hooks/useContacts';
import { useWeather } from '../hooks/useWeather';
import { extractVoiceIntent, type VoiceAction } from '../services/voiceCommand.service';
import { extractFirstName, extractLastName } from '../utils/nameHelpers';
import { todayMmdd, getAge, formatShortDate, humanDaysUntil, isUrgent } from '../utils/dateHelpers';
import { getNamesForDate } from '../utils/namedays';
import { useUIStore } from '../stores/uiStore';
import type { Contact } from '../types/models';

type Step =
  | 'idle' | 'listening' | 'processing' | 'confirm' | 'answer'
  | 'no-match' | 'multiple-matches' | 'permission-denied' | 'error';

const OCCASION_LABEL: Record<'birthday' | 'nameday', string> = {
  birthday: "d'anniversaire",
  nameday: 'de fête',
};

const CONTACT_ACTIONS: VoiceAction[] = ['create_message', 'query_contact_age', 'query_contact_birthday'];

export function VoiceCommandModal() {
  const isOpen = useVoiceCommandStore((s) => s.isOpen);
  const close = useVoiceCommandStore((s) => s.close);
  const { data: contacts = [] } = useContacts();
  const upcomingEvents = useUpcomingEvents(30);
  const { weather } = useWeather();
  const { hasUsedOnce, markUsed } = useVoiceCommandSeen();
  const { collapsed } = useVoiceCommandCollapsed();
  const showToast = useUIStore((s) => s.showToast);
  const router = useRouter();

  const [step, setStep] = useState<Step>('idle');
  const [transcript, setTranscript] = useState('');
  const [candidates, setCandidates] = useState<Contact[]>([]);
  const [pendingAction, setPendingAction] = useState<VoiceAction | null>(null);
  const [resolvedOccasion, setResolvedOccasion] = useState<'birthday' | 'nameday' | null>(null);
  const [resolvedContact, setResolvedContact] = useState<Contact | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmReady, setConfirmReady] = useState(false);

  useEffect(() => {
    if (step !== 'confirm') {
      setConfirmReady(false);
      return;
    }
    const timer = setTimeout(() => setConfirmReady(true), 1400);
    return () => clearTimeout(timer);
  }, [step]);

  const reset = () => {
    setStep('idle');
    setTranscript('');
    setCandidates([]);
    setPendingAction(null);
    setResolvedOccasion(null);
    setResolvedContact(null);
    setAnswerText('');
    setErrorMsg('');
  };

  const handleClose = () => {
    if (step === 'listening') {
      ExpoSpeechRecognitionModule.abort();
    }
    close();
    reset();
  };

  const startListening = async () => {
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      setStep('permission-denied');
      return;
    }
    setTranscript('');
    setStep('listening');
    const contactWords = [...new Set(
      contacts.flatMap((c) => c.name.split(/\s+/)).filter(Boolean)
    )].slice(0, 200);
    ExpoSpeechRecognitionModule.start({
      lang: 'fr-FR',
      interimResults: true,
      continuous: false,
      contextualStrings: contactWords,
    });
  };

  const resolveContactStep = (action: VoiceAction, contact: Contact) => {
    if (action === 'create_message') {
      setResolvedContact(contact);
      setStep('confirm');
      return;
    }
    if (action === 'query_contact_age') {
      const hasYear = !!contact.birthday && !contact.birthday.startsWith('0000-');
      setAnswerText(
        hasYear
          ? `${extractFirstName(contact.name)} a ${getAge(contact.birthday!)} ans.`
          : `Je ne connais pas l'année de naissance de ${extractFirstName(contact.name)}.`
      );
      setStep('answer');
      return;
    }
    if (action === 'query_contact_birthday') {
      setAnswerText(
        contact.birthday
          ? `L'anniversaire de ${extractFirstName(contact.name)} est le ${formatShortDate(contact.birthday.slice(5))}.`
          : `Je ne connais pas la date de naissance de ${extractFirstName(contact.name)}.`
      );
      setStep('answer');
    }
  };

  const handleStop = async (finalTranscript?: string) => {
    ExpoSpeechRecognitionModule.stop();
    const text = (finalTranscript ?? transcript).trim();
    if (!text) {
      setStep('idle');
      return;
    }
    setStep('processing');
    try {
      const result = await extractVoiceIntent({
        transcript: text,
        contactNames: contacts.map((c) => c.name),
      });
      setResolvedOccasion(result.occasion);
      setPendingAction(result.action);

      if (result.action === 'navigate') {
        close();
        reset();
        if (result.navigate_target) router.push(`/(app)/${result.navigate_target}` as never);
        return;
      }

      if (result.action === 'create_contact') {
        close();
        reset();
        router.push('/(app)/contacts/new' as never);
        return;
      }

      if (result.action === 'query_nameday') {
        const names = getNamesForDate(todayMmdd());
        setAnswerText(
          names.length > 0
            ? `🌸 Aujourd'hui, c'est la fête de ${names.join(' et ')} !`
            : "Pas de fête particulière aujourd'hui."
        );
        setStep('answer');
        return;
      }

      if (result.action === 'query_upcoming_birthdays') {
        const soon = upcomingEvents.filter((e) => e.eventType === 'birthday' && isUrgent(e.daysUntil));
        setAnswerText(
          soon.length > 0
            ? soon.map((e) => `🎁 ${extractFirstName(e.contact.name)} — ${humanDaysUntil(e.daysUntil)}`).join('\n')
            : "Personne n'a d'anniversaire dans les prochains jours."
        );
        setStep('answer');
        return;
      }

      if (result.action === 'query_weather') {
        setAnswerText(
          weather
            ? `${weather.emoji} ${weather.temp}°C, ${weather.description}${weather.city ? ` · 📍 ${weather.city}` : ''}`
            : "Je n'arrive pas à récupérer la météo pour le moment."
        );
        setStep('answer');
        return;
      }

      if (CONTACT_ACTIONS.includes(result.action)) {
        if (result.contact_names.length === 0) {
          setStep('no-match');
          return;
        }
        const matches = contacts.filter((c) => result.contact_names.includes(c.name));
        if (matches.length === 0) {
          setStep('no-match');
        } else if (matches.length > 1) {
          setCandidates(matches);
          setStep('multiple-matches');
        } else {
          resolveContactStep(result.action, matches[0]);
        }
        return;
      }

      setStep('no-match');
    } catch (e) {
      setErrorMsg((e as Error).message || 'Erreur pendant l\'analyse');
      setStep('error');
    }
  };

  useSpeechRecognitionEvent('result', (e) => {
    setTranscript(e.results[0]?.transcript ?? '');
  });

  useSpeechRecognitionEvent('error', (e) => {
    if (e.error === 'no-speech' || e.error === 'aborted') return;
    setErrorMsg(e.message || 'Erreur du micro');
    setStep('error');
  });

  useSpeechRecognitionEvent('end', () => {
    if (step === 'listening') handleStop();
  });

  const pickCandidate = (contact: Contact) => {
    if (pendingAction) resolveContactStep(pendingAction, contact);
  };

  const confirmAndNavigate = () => {
    if (!resolvedContact) return;
    const isFirstUse = !hasUsedOnce;
    markUsed();
    close();
    reset();
    if (isFirstUse && !collapsed) {
      showToast('🎙️ Astuce : appui long sur le micro pour le réduire, retape dessus pour le faire revenir', 'info');
    }
    router.push({
      pathname: '/(app)/create',
      params: {
        contactId: resolvedContact.id,
        ...(resolvedOccasion ? { occasion: resolvedOccasion } : {}),
      },
    } as never);
  };

  const chooseManually = () => {
    close();
    reset();
    router.push('/(app)/create' as never);
  };

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={handleClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={handleClose}>
        <TouchableOpacity activeOpacity={1} onPress={() => {}} style={styles.sheet}>

          <View style={styles.header}>
            <Text style={styles.headerTitle}>🎙️ Commande vocale</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={handleClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {step === 'idle' && (
            <View style={styles.center}>
              <Text style={styles.subHint}>
                Pas envie de fouiller dans tes contacts ? Dis simplement ce que tu veux faire (on s'occupe du reste), comme par exemple :
              </Text>
              <View style={styles.exampleList}>
                <Text style={styles.exampleLine}>« Envoyer un message d'anniversaire à Sophie »</Text>
                <Text style={styles.exampleLine}>« C'est quelle fête aujourd'hui ? »</Text>
                <Text style={styles.exampleLine}>« Quel âge a Sophie ? »</Text>
                <Text style={styles.exampleLine}>« Ouvre mes contacts »</Text>
              </View>
              <TouchableOpacity style={styles.micBtn} onPress={startListening} activeOpacity={0.85}>
                <Text style={styles.micEmoji}>🎙️</Text>
              </TouchableOpacity>
              <Text style={styles.tapHint}>Appuyez pour parler</Text>
            </View>
          )}

          {step === 'listening' && (
            <View style={styles.center}>
              <View style={[styles.micBtn, styles.micBtnActive]}>
                <Text style={styles.micEmoji}>🎙️</Text>
              </View>
              <Text style={styles.transcript}>{transcript || 'Je t\'écoute…'}</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => handleStop()} activeOpacity={0.85}>
                <Text style={styles.primaryBtnText}>Terminer</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'processing' && (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.hint}>Je réfléchis…</Text>
            </View>
          )}

          {step === 'confirm' && resolvedContact && (
            <View style={styles.center}>
              <Text style={styles.hint}>
                J'ai compris : envoyer un message{resolvedOccasion ? ` ${OCCASION_LABEL[resolvedOccasion]}` : ''} à{'\n'}
                <Text style={styles.hintExample}>
                  {extractFirstName(resolvedContact.name)} {extractLastName(resolvedContact.name)}
                </Text>
              </Text>
              {!resolvedOccasion && (
                <Text style={styles.subHint}>Occasion non précisée — tu la choisiras à l'étape suivante.</Text>
              )}
              <TouchableOpacity
                style={[styles.primaryBtn, !confirmReady && styles.primaryBtnDisabled]}
                onPress={confirmAndNavigate}
                activeOpacity={0.85}
                disabled={!confirmReady}
              >
                <Text style={styles.primaryBtnText}>{confirmReady ? 'Confirmer' : 'Confirmer…'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={reset} activeOpacity={0.85}>
                <Text style={styles.secondaryBtnText}>Recommencer</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'answer' && (
            <View style={styles.center}>
              <ScrollView style={styles.answerScroll} showsVerticalScrollIndicator={false}>
                <Text style={styles.answerText}>{answerText}</Text>
              </ScrollView>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleClose} activeOpacity={0.85}>
                <Text style={styles.primaryBtnText}>Fermer</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={reset} activeOpacity={0.85}>
                <Text style={styles.secondaryBtnText}>Nouvelle question</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'multiple-matches' && (
            <View style={styles.center}>
              <Text style={styles.hint}>Plusieurs contacts portent ce nom :</Text>
              {candidates.map((c) => (
                <TouchableOpacity key={c.id} style={styles.candidateRow} onPress={() => pickCandidate(c)} activeOpacity={0.85}>
                  <Text style={styles.candidateText}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {step === 'no-match' && (
            <View style={styles.center}>
              {pendingAction && CONTACT_ACTIONS.includes(pendingAction) ? (
                <Text style={styles.hint}>
                  Je n'ai trouvé aucun contact correspondant à{'\n'}
                  <Text style={styles.hintExample}>« {transcript} »</Text>
                </Text>
              ) : (
                <Text style={styles.hint}>Je n'ai pas compris cette demande — réessaie avec une autre formulation.</Text>
              )}
              <TouchableOpacity style={styles.primaryBtn} onPress={reset} activeOpacity={0.85}>
                <Text style={styles.primaryBtnText}>Réessayer</Text>
              </TouchableOpacity>
              {pendingAction === 'create_message' && (
                <TouchableOpacity style={styles.secondaryBtn} onPress={chooseManually} activeOpacity={0.85}>
                  <Text style={styles.secondaryBtnText}>Choisir un contact manuellement</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {step === 'permission-denied' && (
            <View style={styles.center}>
              <Text style={styles.hint}>Le micro est nécessaire pour la commande vocale.</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => Linking.openSettings()} activeOpacity={0.85}>
                <Text style={styles.primaryBtnText}>Ouvrir les réglages</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'error' && (
            <View style={styles.center}>
              <Text style={styles.hint}>{errorMsg || 'Une erreur est survenue.'}</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={reset} activeOpacity={0.85}>
                <Text style={styles.primaryBtnText}>Réessayer</Text>
              </TouchableOpacity>
            </View>
          )}

        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[5],
  },
  sheet: {
    backgroundColor: Colors.white,
    borderRadius: Radii['2xl'],
    padding: Spacing[5],
    width: '100%',
    maxHeight: 500,
    ...Shadows.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[4],
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.lg,
    color: Colors.onSurface,
  },
  closeBtn: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerHighest,
  },
  closeBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: 12,
    color: Colors.onSurface,
  },
  center: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: Spacing[3],
  },
  hint: {
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.md,
    color: Colors.onSurface,
    textAlign: 'center',
    lineHeight: 22,
  },
  hintExample: {
    fontFamily: 'BeVietnamPro_700Bold',
    color: Colors.primary,
  },
  exampleLine: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: Colors.primary,
    textAlign: 'center',
  },
  exampleList: {
    gap: 6,
    alignItems: 'center',
  },
  subHint: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
  micBtn: {
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    ...Shadows.md,
  },
  micBtnActive: {
    backgroundColor: '#DB2777',
  },
  micEmoji: { fontSize: 38 },
  tapHint: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  transcript: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
    textAlign: 'center',
    minHeight: 44,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.full,
    paddingVertical: 13,
    paddingHorizontal: 28,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  primaryBtnDisabled: {
    opacity: 0.45,
  },
  primaryBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.md,
    color: Colors.white,
  },
  secondaryBtn: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  candidateRow: {
    alignSelf: 'stretch',
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: Radii.lg,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  candidateText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  answerScroll: {
    maxHeight: 220,
    alignSelf: 'stretch',
  },
  answerText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
    textAlign: 'center',
    lineHeight: 24,
  },
});
