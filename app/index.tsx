import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthLayout, Button, Input, Tabs, Txt } from 'melda-shared/ui/components';
import { color, sp } from 'melda-shared/ui/tokens';
import { api, ApiError } from '../src/api/client';
import { useSession } from '../src/state/store';

const DEMO_EMAIL = __DEV__ ? 'teacher@melda.africa' : '';
const DEMO_PASSWORD = __DEV__ ? 'melda' : '';

// The front door of the teacher app. Sign in with an existing account, or create
// one (production is seeded with nothing). A live session skips straight through;
// a signed-in teacher with no class yet lands on the create-class flow.
export default function Login() {
  const token = useSession((s) => s.token);
  const signIn = useSession((s) => s.signIn);
  const signOut = useSession((s) => s.signOut);
  const router = useRouter();

  const wide = useWindowDimensions().width >= 900;
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  // Prefilled with the backend's seeded demo teacher so a developer signs in with
  // one tap. Dev builds only: production has no demo accounts. See melda-backend's seed for the credentials.
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (token) return <Redirect href="/(teacher)/insights" />;

  const switchMode = (next: 'in' | 'up') => {
    if (next === mode) return;
    setMode(next);
    setError(null);
    // Keep what was typed; only the dev-build demo login is swapped out and back.
    if (next === 'up' && email === DEMO_EMAIL) {
      setEmail('');
      setPassword('');
    } else if (next === 'in' && !email) {
      setEmail(DEMO_EMAIL);
      setPassword(DEMO_PASSWORD);
    }
  };

  const ready = !!email.trim() && !!password && (mode === 'in' || !!name.trim());

  const submit = async () => {
    // The keyboard's return key gets here without the button's disabled state.
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      const auth =
        mode === 'in'
          ? await api.login({ email: email.trim(), password, role: 'teacher' })
          : await api.signup({ name: name.trim(), email: email.trim(), password, role: 'teacher' });
      const klass = await signIn(auth);
      if (!klass) {
        router.replace('/create-class');
        return;
      }
      router.replace('/(teacher)/insights');
    } catch (e) {
      // Clear any half-set token so a failed attempt leaves a clean signed-out state.
      signOut();
      setError(
        e instanceof ApiError
          ? mode === 'in' && e.status === 401
            ? "That email and password don't match. Check them and try again."
            : e.message
          : "Can't connect to MELDA right now. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      headline="See what your class needs next"
      points={[
        'Plan lessons with an AI draft you can edit.',
        'Set short reviews and let MELDA mark them.',
        'See who is stuck, and on which idea.',
      ]}
      footer="Learning with MELDA? Use the student app."
    >
      <StatusBar style={wide ? 'dark' : 'light'} />
      <View style={{ gap: sp.lg }}>
        <View style={{ gap: sp.xs }}>
          <Txt variant="h1">{mode === 'in' ? 'Welcome back' : 'Create your account'}</Txt>
          <Txt variant="small" c={color.inkMuted}>
            {mode === 'in'
              ? 'Sign in to your teacher account.'
              : 'Next, you will set up your first class and get a code to share.'}
          </Txt>
        </View>
        <Tabs
          options={[
            { value: 'in', label: 'Sign in' },
            { value: 'up', label: 'Create account' },
          ]}
          value={mode}
          onChange={switchMode}
          disabled={busy}
        />
        {mode === 'up' ? (
          <Input
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Ms. Ada Okeke"
            autoComplete="name"
            editable={!busy}
          />
        ) : null}
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          editable={!busy}
        />
        <Input
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder={mode === 'up' ? 'At least 6 characters' : undefined}
          secureTextEntry
          onSubmitEditing={submit}
          autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
          textContentType={mode === 'up' ? 'newPassword' : 'password'}
          editable={!busy}
        />
        {error ? (
          <Txt variant="small" c={color.struggleInk}>
            {error}
          </Txt>
        ) : null}
        <Button
          title={mode === 'in' ? 'Sign in' : 'Create account'}
          icon="next"
          loading={busy}
          disabled={!ready}
          onPress={submit}
        />
      </View>
    </AuthLayout>
  );
}
