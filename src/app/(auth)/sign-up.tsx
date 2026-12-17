import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Screen, TextField, Title } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { errorMessage } from '@/services/api';

export default function SignUp() {
  const { signUp } = useAuth();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError('');
    setLoading(true);
    try {
      await signUp(name, email, password);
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
          <Title>{t('auth.signUp')}</Title>
          <TextField label={t('auth.name')} value={name} onChangeText={setName} />
          <TextField label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <TextField label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry />
          {error ? <Text style={{ color: colors.danger, marginBottom: 8 }}>{error}</Text> : null}
          <Button label={t('auth.signUp')} onPress={onSubmit} loading={loading} />
          <Link href="/sign-in" style={{ color: colors.primary, textAlign: 'center', marginTop: 16 }}>
            {t('auth.haveAccount')}
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
