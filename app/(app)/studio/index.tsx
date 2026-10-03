import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackHeader } from '../../../src/components/ui/BackHeader';
import { useColors } from '../../../src/hooks/useColors';
import { useTranslation } from 'react-i18next';

export default function StudioScreen() {
  const C = useColors();
  const { t } = useTranslation();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.background }}>
      <BackHeader title={t('studio.title')} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: C.onBackground }}>
          {t('studio.placeholder')}
        </Text>
      </View>
    </SafeAreaView>
  );
}
