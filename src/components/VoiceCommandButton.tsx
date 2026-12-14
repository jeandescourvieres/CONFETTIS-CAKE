import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Radii, Shadows, TAB_BAR_CONTENT_HEIGHT } from '../constants/theme';
import { useVoiceCommandStore } from '../stores/voiceCommandStore';
import { useVoiceCommandSeen } from '../hooks/useVoiceCommandSeen';
import { useVoiceCommandCollapsed } from '../hooks/useVoiceCommandCollapsed';
import { useTabBarOffset } from '../hooks/useTabBarOffset';

export function VoiceCommandButton() {
  const insets = useSafeAreaInsets();
  const open = useVoiceCommandStore((s) => s.open);
  const { hasUsedOnce } = useVoiceCommandSeen();
  const { collapsed, toggle } = useVoiceCommandCollapsed();
  const tabBarOffset = useTabBarOffset();
  const bottom = tabBarOffset + 14;

  if (collapsed) {
    return (
      <TouchableOpacity
        style={[styles.nub, { bottom }]}
        onPress={() => { toggle(); open(); }}
        activeOpacity={0.85}
      >
        <Text style={styles.nubEmoji}>🎙️</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.fab, { bottom }]}
      onPress={open}
      onLongPress={toggle}
      delayLongPress={400}
      activeOpacity={0.85}
    >
      {!hasUsedOnce && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Nouveau</Text>
        </View>
      )}
      <Text style={styles.emoji}>🎙️</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 16,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    ...Shadows.lg,
  },
  emoji: { fontSize: 26 },
  badge: {
    position: 'absolute',
    top: -8,
    right: -6,
    backgroundColor: '#FDE047',
    borderRadius: Radii.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: '#fff',
  },
  badgeText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: 9,
    color: '#78350F',
  },
  nub: {
    position: 'absolute',
    right: 0,
    width: 24,
    height: 46,
    borderTopLeftRadius: 23,
    borderBottomLeftRadius: 23,
    backgroundColor: Colors.primary,
    opacity: 0.55,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  nubEmoji: { fontSize: 16 },
});
