import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/theme';
import { useTabBarStore } from '../stores/tabBarStore';

/** Espace à réserver en bas pour passer au-dessus du footer (hauteur réellement mesurée). */
export function useTabBarOffset(): number {
  const insets = useSafeAreaInsets();
  const measured = useTabBarStore((s) => s.height);
  return Math.max(measured, TAB_BAR_CONTENT_HEIGHT + insets.bottom);
}
