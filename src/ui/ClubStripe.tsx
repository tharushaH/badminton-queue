import { View } from 'react-native';
import { color } from './theme';

/** A thin red and gold band in the club's colours, for the top edge of headers and cards. */
export function ClubStripe({ height = 4 }: { height?: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', height }}>
      <View style={{ flex: 1, backgroundColor: color.maple }} />
      <View style={{ flex: 1, backgroundColor: color.lion }} />
    </View>
  );
}
