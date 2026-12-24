import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, font } from './theme';

export function Title({ children, size = 34, style }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle> }) {
  return (
    <Text accessibilityRole="header" style={[{ fontFamily: font.display, fontSize: size, lineHeight: size * 1.08, color: color.ink }, style]}>
      {children}
    </Text>
  );
}

export function Body({ children, soft, style }: { children: ReactNode; soft?: boolean; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.body, soft && { color: color.inkSoft }, style]}>{children}</Text>;
}

type Tone = 'primary' | 'plain' | 'danger' | 'call' | 'onCourt';

export function Button({ label, onPress, tone = 'plain', small, disabled, accessibilityLabel, style }: {
  label: string; onPress: () => void; tone?: Tone; small?: boolean; disabled?: boolean;
  accessibilityLabel?: string; style?: StyleProp<ViewStyle>;
}) {
  const text = { primary: color.white, plain: color.ink, danger: color.danger, call: color.ink, onCourt: color.white }[tone];
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, small && s.buttonSmall, s[tone], pressed && { opacity: 0.7 }, disabled && { opacity: 0.45 }, style]}
    >
      <Text style={[s.buttonText, small && { fontSize: 17 }, { color: text }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** A scrolling page with a readable width, for phones and small windows. */
export function Page({ title, back, action, children }: { title: string; back?: string; action?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: color.page }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96, paddingHorizontal: 16 }}>
      <View style={s.page}>
        {back && (
          <Pressable accessibilityRole="link" hitSlop={8} style={s.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <Text style={{ color: color.court, fontSize: 16, fontWeight: '600' }}>‹ {back}</Text>
          </Pressable>
        )}
        <View style={s.heading}>
          <Title size={40} style={{ flexShrink: 1 }}>{title}</Title>
          {action}
        </View>
        {children}
      </View>
    </ScrollView>
  );
}

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={s.sheet}>
          <ScrollView contentContainerStyle={{ gap: 12, padding: 20 }}>
            <Title size={28}>{title}</Title>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export interface Confirmation { title: string; detail: string; action: string; onConfirm: () => void }

/** Asks before something that is awkward to undo. Returns [ask, dialog]. */
export function useConfirm(): [(c: Confirmation) => void, ReactNode] {
  const [pending, setPending] = useState<Confirmation | null>(null);
  const close = () => setPending(null);
  const dialog = pending && (
    <Sheet visible onClose={close} title={pending.title}>
      <Body>{pending.detail}</Body>
      <Button tone="danger" label={pending.action} onPress={() => { close(); pending.onConfirm(); }} />
      <Button label="Keep as is" onPress={close} />
    </Sheet>
  );
  return [setPending, dialog];
}

export function Stepper({ label, value, display, onChange, min, max, step = 1 }: {
  label: string; value: number; display?: string; onChange: (n: number) => void; min: number; max: number; step?: number;
}) {
  return (
    <View style={s.stepper}>
      <Body style={{ flex: 1 }}>{label}</Body>
      <Button small label="−" accessibilityLabel={`Less: ${label}`} disabled={value <= min} onPress={() => onChange(Math.max(min, value - step))} />
      <Text accessibilityLiveRegion="polite" style={s.stepperValue}>{display ?? value}</Text>
      <Button small label="+" accessibilityLabel={`More: ${label}`} disabled={value >= max} onPress={() => onChange(Math.min(max, value + step))} />
    </View>
  );
}

export function Chip({ label, selected, onPress, style }: { label: string; selected?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={({ pressed }) => [s.chip, selected && { backgroundColor: color.ink, borderColor: color.ink }, pressed && { opacity: 0.7 }, style]}>
      <Text numberOfLines={1} style={{ fontSize: 16, color: selected ? color.white : color.ink }}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  body: { fontSize: 16, lineHeight: 23, color: color.ink },
  button: { minHeight: 48, paddingHorizontal: 18, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  buttonSmall: { minHeight: 44, paddingHorizontal: 14 },
  buttonText: { fontFamily: font.label, fontSize: 20 },
  primary: { backgroundColor: color.court },
  plain: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  danger: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.danger },
  call: { backgroundColor: color.call },
  onCourt: { backgroundColor: color.courtDeep },
  card: { backgroundColor: color.surface, borderRadius: 10, padding: 16, gap: 12 },
  page: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: 16 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  back: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,30,23,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: { width: '100%', maxWidth: 460, maxHeight: '90%', backgroundColor: color.page, borderRadius: 12, overflow: 'hidden' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepperValue: { fontFamily: font.label, fontSize: 20, minWidth: 84, textAlign: 'center', color: color.ink },
  chip: { minHeight: 44, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, justifyContent: 'center' },
});
