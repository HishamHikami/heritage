import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

export default function Login() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === 'register';

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      if (isRegister) await signUp({ identifier, password, displayName });
      else await signIn(identifier, password);
      router.replace('/map');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.inner}>
        <Text style={styles.title}>Riyadh Heritage</Text>
        <Text style={styles.subtitle}>Walk the old city. Collect its stories.</Text>

        {isRegister && (
          <TextInput
            style={styles.input}
            placeholder="Display name"
            placeholderTextColor={colors.inkSoft}
            value={displayName}
            onChangeText={setDisplayName}
            autoCapitalize="words"
          />
        )}
        <TextInput
          style={styles.input}
          placeholder="Email or phone (05…)"
          placeholderTextColor={colors.inkSoft}
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="username"
        />
        <TextInput
          style={styles.input}
          placeholder={isRegister ? 'Password (8+ characters)' : 'Password'}
          placeholderTextColor={colors.inkSoft}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType={isRegister ? 'newPassword' : 'password'}
        />

        {error && <Text style={styles.error}>{error}</Text>}

        <Pressable style={[styles.button, busy && { opacity: 0.6 }]} onPress={submit} disabled={busy}>
          {busy ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.buttonText}>{isRegister ? 'Create account' : 'Log in'}</Text>
          )}
        </Pressable>

        <Pressable onPress={() => { setMode(isRegister ? 'login' : 'register'); setError(null); }} hitSlop={12}>
          <Text style={styles.switch}>
            {isRegister ? 'Already have an account? Log in' : 'New here? Create an account'}
          </Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, gap: 12 },
  title: { fontSize: 34, fontWeight: '800', color: colors.mudbrick, textAlign: 'center' },
  subtitle: { fontSize: 16, color: colors.inkSoft, textAlign: 'center', marginBottom: 24 },
  input: {
    backgroundColor: colors.white,
    borderColor: colors.dune,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.ink,
  },
  error: { color: colors.danger, textAlign: 'center' },
  button: {
    backgroundColor: colors.clay,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  switch: { color: colors.mudbrick, textAlign: 'center', marginTop: 12, fontWeight: '600' },
});
