import { ReactNode, useState } from 'react';
import { Platform, Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { color } from './theme';

export interface Interaction {
  /** A mouse is over it (web only). */
  hovered: boolean;
  /** Reached with the keyboard. Not set by a mouse click, so the ring doesn't linger after clicking. */
  focused: boolean;
  pressed: boolean;
}

// Show focus rings only for keyboard users, like the browser's :focus-visible.
let usingKeyboard = false;
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => { if (e.key === 'Tab') usingKeyboard = true; }, true);
  window.addEventListener('pointerdown', () => { usingKeyboard = false; }, true);
}

/** The ring around whatever the keyboard is on. */
export const focusRing: ViewStyle = { outlineWidth: 3, outlineStyle: 'solid', outlineColor: color.court, outlineOffset: 2 };

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle> | ((state: Interaction) => StyleProp<ViewStyle>);
  /**
   * Same as a function `style`. Use this inside `<Link asChild>`: the router merges styles
   * with an object spread, which drops a function passed as `style`.
   */
  styleFor?: (state: Interaction) => StyleProp<ViewStyle>;
  children?: ReactNode | ((state: Interaction) => ReactNode);
};

/**
 * A Pressable that knows when it's hovered, keyboard-focused or pressed, so every
 * clickable thing can show it. It passes a single flattened style, which also makes it
 * safe as the child of an Expo Router `<Link asChild>`.
 */
export function Clickable({ style, styleFor, children, onHoverIn, onHoverOut, onFocus, onBlur, onPressIn, onPressOut, ...rest }: Props) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const state = { hovered: hovered && !rest.disabled, focused, pressed };
  const resolved = [typeof style === 'function' ? style(state) : style, styleFor?.(state)];
  return (
    <Pressable
      {...rest}
      onHoverIn={(e) => { setHovered(true); onHoverIn?.(e); }}
      onHoverOut={(e) => { setHovered(false); onHoverOut?.(e); }}
      onFocus={(e) => { setFocused(usingKeyboard); onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); onBlur?.(e); }}
      onPressIn={(e) => { setPressed(true); onPressIn?.(e); }}
      onPressOut={(e) => { setPressed(false); onPressOut?.(e); }}
      style={StyleSheet.flatten([resolved, focused && focusRing])}
    >
      {typeof children === 'function' ? children(state) : children}
    </Pressable>
  );
}
