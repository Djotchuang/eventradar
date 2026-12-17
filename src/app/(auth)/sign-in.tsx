// A complete screen that calls the API. Use it as the model for the screens you build.
import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Muted, Screen, TextField, Title } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { API_URL, errorMessage } from '@/services/api';

export default function SignIn() {
  const { signIn } = useAuth();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [email, setEmail] = useState('student@eventradar.test');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError('');
    setLoading(true);
    try {
      await signIn(email, password); // on success the root layout switches to the tabs
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 60 }} keyboardShouldPersistTaps="handled">
          <Title>EventRadar</Title>
          <Muted>Find events happening around you</Muted>
          <Text style={{ height: 24 }} />
          <TextField label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <TextField label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry />
          {error ? <Text style={{ color: colors.danger, marginBottom: 8 }}>{error}</Text> : null}
          <Button label={t('auth.signIn')} onPress={onSubmit} loading={loading} />
          <Link href="/sign-up" style={{ color: colors.primary, textAlign: 'center', marginTop: 16 }}>
            {t('auth.noAccount')}
          </Link>
          <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 32 }}>Server: {API_URL}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
