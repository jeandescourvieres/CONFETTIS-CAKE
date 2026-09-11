import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Colors } from '@constants/theme';
import { BackHeader } from '../../../src/components/ui/BackHeader';

export default function SentScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }}>
      <BackHeader title={t('sent.title')} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: Colors.primary }}>
          {t('sent.placeholder')}
        </Text>
      </View>
    </SafeAreaView>
  );
}
