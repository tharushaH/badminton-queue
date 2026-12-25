import { useWindowDimensions } from 'react-native';

/**
 * True on a computer or large tablet. The home page stays one column in the same order
 * either way; a wide screen only lets each block spread out, so there's one clear path down the page.
 */
export function useWide() {
  return useWindowDimensions().width >= 900;
}
