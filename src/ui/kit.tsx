import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, useWindowDimensions, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPORTS } from '../domain/sports';
import { Sport } from '../domain/types';
import { useApp } from '../state/AppProvider';
import { Clickable } from './Clickable';
import { ClubStripe } from './ClubStripe';
import { color, font, sportColor } from './theme';

/** The club's logo. It has a white background, so place it on a white surface. */
export function Logo({ width }: { width: number }) {
  return <Image source={require('../../assets/scapt-logo.png')} accessibilityLabel="SCaPT" style={{ width, height: width * (450 / 640) }} resizeMode="contain" />;
}

/** The sport's colour dot and name, in small capitals. */
export function SportTag({ sport, prefix, light }: { sport: Sport; prefix?: string; light?: boolean }) {
  return (
    <View style={s.tag}>
      <View style={[s.dot, { backgroundColor: light ? color.white : sportColor[sport] }]} />
      <Text style={[s.tagText, light && { color: color.white }]}>{prefix ? `${prefix} · ` : ''}{SPORTS[sport].label}</Text>
    </View>
  );
}

/** One self-contained block of a page: a white panel with a heading, an optional hint and an optional action. */
export function Section({ title, hint, action, children, style }: {
  title: string; hint?: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[s.section, style]}>
      <View style={s.sectionHead}>
        <View style={{ flex: 1, gap: 2 }}>
          <Title size={28}>{title}</Title>
          {hint && <Body soft>{hint}</Body>}
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}

/** Content widths: phones and narrow windows, and computer screens. */
export function usePageWidth() {
  return useWindowDimensions().width >= 900 ? 960 : 640;
}

/** The bar across the top of every signed-in screen: the logo (back to home), who's signed in, and sign out. */
export function AppHeader() {
  const { me, signOut } = useApp();
  const insets = useSafeAreaInsets();
  const maxWidth = usePageWidth();
  const roomy = useWindowDimensions().width >= 600;
  return (
    <>
      <View style={[s.header, { paddingTop: insets.top + 10 }]}>
        <View style={[s.headerRow, { maxWidth }]}>
          <Clickable accessibilityRole="link" accessibilityLabel="SCaPT home" onPress={() => router.dismissTo('/')} style={({ hovered }) => hovered && { opacity: 0.8 }}>
            <Logo width={100} />
          </Clickable>
          <View style={{ flex: 1 }} />
          {me && roomy && (
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={s.whoLabel}>Signed in as</Text>
              <Text style={s.whoName}>{me.name}</Text>
            </View>
          )}
          {me && <Button small label="Sign out" onPress={signOut} />}
        </View>
      </View>
      <ClubStripe />
    </>
  );
}

const zoneTone = {
  green: { backgroundColor: color.courtTint, borderTopColor: color.court },
  gold: { backgroundColor: color.lionTint, borderTopColor: color.lion },
};

/**
 * A tinted band that holds a list of cards, with a coloured top edge. Used where two
 * lists sit one after the other, so each is clearly its own part of the page.
 */
export function Zone({ title, hint, tone, children }: { title: string; hint?: string; tone: keyof typeof zoneTone; children: ReactNode }) {
  // On phones the band stays slim at the sides so the cards inside keep their width.
  const narrow = usePageWidth() < 960;
  return (
    <View style={[s.zone, zoneTone[tone], narrow && { paddingHorizontal: 8 }]}>
      <View style={{ gap: 2 }}>
        <Title size={32}>{title}</Title>
        {hint && <Body style={{ color: color.inkSoft }}>{hint}</Body>}
      </View>
      {children}
    </View>
  );
}

/** A numbered step inside a Section, for things done in order. */
export function Step({ number, title, action, children }: { number: number; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <View style={s.stepHead}>
        <View style={s.stepNumber}><Text style={s.stepNumberText}>{number}</Text></View>
        <Title size={26} style={{ flex: 1 }}>{title}</Title>
        {action}
      </View>
      {children}
    </View>
  );
}

/** A labelled text box. */
export function Field({ label, ...input }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Body>{label}</Body>
      <TextInput accessibilityLabel={label} placeholderTextColor={color.inkSoft} {...input} style={[s.input, input.style]} />
    </View>
  );
}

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
    <Clickable
      accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress}
      style={({ hovered, pressed }) => [s.button, small && s.buttonSmall, s[tone], hovered && buttonHover[tone], pressed && { opacity: 0.7 }, disabled && { opacity: 0.45 }, style]}
    >
      <Text style={[s.buttonText, small && { fontSize: 18 }, { color: text }]}>{label}</Text>
    </Clickable>
  );
}

/** How each button tone changes under the mouse: a deeper fill, or a tinted one with a green edge. */
const buttonHover: Record<Tone, ViewStyle> = {
  primary: { backgroundColor: color.courtDeep },
  plain: { backgroundColor: color.courtTint, borderColor: color.court },
  danger: { backgroundColor: '#FBE9E7' },
  call: { backgroundColor: '#F2C800' },
  onCourt: { backgroundColor: '#063B2E' },
};

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** A scrolling page with a readable width, for phones and small windows. */
export function Page({ title, back, action, children }: { title: string; back?: string; action?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const maxWidth = usePageWidth();
  return (
    <ScrollView style={{ backgroundColor: color.page }} contentContainerStyle={{ paddingBottom: insets.bottom + 96 }}>
      <AppHeader />
      <View style={[s.page, { maxWidth }]}>
        {back && (
          <Clickable accessibilityRole="link" hitSlop={8} style={({ hovered }) => [s.back, hovered && { backgroundColor: color.courtTint }]} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            {({ hovered }) => <Text style={{ color: color.court, fontSize: 18, fontWeight: '600', textDecorationLine: hovered ? 'underline' : 'none' }}>‹ {back}</Text>}
          </Clickable>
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
    <Clickable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={({ hovered, pressed }) => [s.chip, hovered && !selected && { backgroundColor: color.courtTint, borderColor: color.court }, selected && { backgroundColor: color.ink, borderColor: color.ink }, pressed && { opacity: 0.7 }, style]}>
      <Text numberOfLines={1} style={{ fontSize: 17, color: selected ? color.white : color.ink }}>{label}</Text>
    </Clickable>
  );
}

const s = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 11, height: 11, borderRadius: 6 },
  tagText: { fontFamily: font.label, fontSize: 17, letterSpacing: 0.6, textTransform: 'uppercase', color: color.inkSoft },
  input: { minHeight: 52, borderWidth: 1, borderColor: color.line, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 14, fontSize: 18, color: color.ink },
  section: { backgroundColor: color.surface, borderRadius: 14, padding: 16, gap: 14 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  body: { fontSize: 18, lineHeight: 26, color: color.ink },
  button: { minHeight: 52, paddingHorizontal: 18, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  buttonSmall: { minHeight: 48, paddingHorizontal: 14 },
  buttonText: { fontFamily: font.label, fontSize: 20 },
  primary: { backgroundColor: color.court },
  plain: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  danger: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.danger },
  call: { backgroundColor: color.call },
  onCourt: { backgroundColor: color.courtDeep },
  card: { backgroundColor: color.surface, borderRadius: 10, padding: 16, gap: 12 },
  page: { width: '100%', alignSelf: 'center', gap: 16, paddingHorizontal: 16, paddingTop: 16 },
  header: { backgroundColor: color.surface, paddingHorizontal: 16, paddingBottom: 10 },
  headerRow: { width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 16 },
  whoLabel: { fontSize: 14, color: color.inkSoft },
  whoName: { fontSize: 17, fontWeight: '700', color: color.ink },
  zone: { borderRadius: 16, borderTopWidth: 6, padding: 16, gap: 14 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepNumber: { width: 34, height: 34, borderRadius: 17, backgroundColor: color.court, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontFamily: font.display, fontSize: 20, color: color.white },
  divider: { height: 1, backgroundColor: color.line },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  back: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center', paddingHorizontal: 8, marginLeft: -8, borderRadius: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,30,23,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: { width: '100%', maxWidth: 460, maxHeight: '90%', backgroundColor: color.page, borderRadius: 12, overflow: 'hidden' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepperValue: { fontFamily: font.label, fontSize: 20, minWidth: 84, textAlign: 'center', color: color.ink },
  chip: { minHeight: 44, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, justifyContent: 'center' },
});
