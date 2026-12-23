import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Button, Card, Input, Screen, Txt, Wordmark } from 'melda-shared/ui/components';
import { color, sp, weight } from 'melda-shared/ui/tokens';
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

  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  // Prefilled with the backend's seeded demo teacher so a developer signs in with
  // one tap. Dev builds only: production has no demo accounts. See melda-backend's seed for the credentials.
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (token) return <Redirect href="/(teacher)/insights" />;

  const switchMode = () => {
    setError(null);
    if (mode === 'in') {
      setMode('up');
      setEmail('');
      setPassword('');
    } else {
      setMode('in');
      setEmail(DEMO_EMAIL);
      setPassword(DEMO_PASSWORD);
    }
  };

  const submit = async () => {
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
          ? e.message
          : "Can't connect to MELDA right now. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: sp.xs }}>
        <Wordmark width={176} />
        <Txt variant="small" c={color.inkMuted}>
          AI teaching assistant
        </Txt>
      </View>
      <Card style={{ gap: sp.md }}>
        <Txt variant="h3">{mode === 'in' ? 'Teacher sign in' : 'Create a teacher account'}</Txt>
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
          placeholder="you@melda.africa"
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
          placeholder={mode === 'up' ? 'at least 6 characters' : undefined}
          secureTextEntry
          autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
          textContentType={mode === 'up' ? 'newPassword' : 'password'}
          editable={!busy}
        />
        {error ? (
          <Txt variant="small" c={color.struggle}>
            {error}
          </Txt>
        ) : null}
        <Button
          title={mode === 'in' ? 'Sign in' : 'Create account'}
          icon="next"
          loading={busy}
          disabled={!email.trim() || !password || (mode === 'up' && !name.trim())}
          onPress={submit}
        />
        <Pressable onPress={switchMode} accessibilityRole="button">
          <Txt variant="small" c={color.accent} w={weight.semibold}>
            {mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}
          </Txt>
        </Pressable>
      </Card>
      <Txt variant="tiny" c={color.inkMuted} center>
        Students learn in the MELDA student app.
      </Txt>
    </Screen>
  );
}
