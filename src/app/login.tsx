import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { backend } from '../backend';
import { DEMO_MEMBER, DEMO_ORGANIZER } from '../backend/seed';
import { SPORT_LIST } from '../domain/sports';
import { RuleError } from '../domain/types';
import { useApp, useData } from '../state/AppProvider';
import { Body, Button, Field, Logo, SportTag, Title } from '../ui/kit';
import { Clickable } from '../ui/Clickable';
import { ClubStripe } from '../ui/ClubStripe';
import { color, font } from '../ui/theme';

const SAMPLES = [DEMO_MEMBER, 'm31', DEMO_ORGANIZER];

export default function Login() {
  const { signInAs } = useApp();
  const data = useData();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      signInAs((await backend.signIn(email, password)).id);
    } catch (e) {
      setError(e instanceof RuleError ? e.message : 'Couldn’t sign in. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: color.page }} contentContainerStyle={[s.screen, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 96 }]}>
      <View style={s.column}>
        <View style={s.card}>
          <ClubStripe />
          <View style={s.cardBody}>
            <View style={{ alignItems: 'center', gap: 14 }}>
              <Logo width={190} />
              <View style={s.sports}>
                {SPORT_LIST.map((sport) => <SportTag key={sport} sport={sport} />)}
              </View>
            </View>
            <View style={{ gap: 4 }}>
              <Title size={36}>Sign in</Title>
              <Body soft>Book a spot, check in at the venue and enter tournaments.</Body>
            </View>
            <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" />
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" onSubmitEditing={submit} />
            {error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
            <Button tone="primary" label={busy ? 'Signing in…' : 'Sign in'} disabled={busy} onPress={submit} />
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={s.label}>Or try a sample account</Text>
          {SAMPLES.map((id) => data.members.find((m) => m.id === id)).map((m) => m && (
            <Clickable key={m.id} accessibilityRole="button" accessibilityLabel={`Sign in as ${m.name}`} onPress={() => signInAs(m.id)}
              style={({ hovered, pressed }) => [s.sample, hovered && s.sampleHover, pressed && { opacity: 0.7 }]}>
              <View style={s.avatar}><Text style={s.initials}>{m.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</Text></View>
              <View style={{ flex: 1 }}>
                <Body style={{ fontWeight: '600' }}>{m.name}</Body>
                <Body soft style={{ fontSize: 14 }}>{m.email}</Body>
              </View>
              <Text style={[s.role, m.role === 'organizer' && { color: color.lionDeep, backgroundColor: color.lionTint }]}>{m.role === 'organizer' ? 'Organizer' : 'Member'}</Text>
              <Text style={s.chevron}>›</Text>
            </Clickable>
          ))}
          <Body soft style={{ fontSize: 14 }}>This is a demo: any password works for the sample emails.</Body>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { paddingHorizontal: 16, flexGrow: 1 },
  column: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 24 },
  card: { backgroundColor: color.surface, borderRadius: 12, overflow: 'hidden' },
  cardBody: { padding: 22, gap: 16 },
  sports: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 6 },
  error: { color: color.danger, fontSize: 15 },
  label: { fontFamily: font.label, fontSize: 16, letterSpacing: 0.6, textTransform: 'uppercase', color: color.inkSoft },
  sample: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.surface, borderRadius: 10, padding: 12, borderWidth: 2, borderColor: color.surface },
  sampleHover: { borderColor: color.court, backgroundColor: color.courtTint },
  chevron: { fontSize: 26, color: color.court, marginLeft: 4 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.courtTint, alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: font.label, fontSize: 18, color: color.courtDeep },
  role: { fontFamily: font.label, fontSize: 15, color: color.courtDeep, backgroundColor: color.courtTint, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5, overflow: 'hidden' },
});
