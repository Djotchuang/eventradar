// PROFILE TAB  -  starts with sign-out. You add language, my events and my tickets in later sessions.
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Muted, Screen, Title } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export default function Profile() {
  const { user, signOut } = useAuth();
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Screen style={{ padding: 16 }}>
      <Title>{user?.name}</Title>
      <Muted>{user?.email}</Muted>
      <Text style={{ height: 24, color: colors.text }} />
      <Button label={t('profile.signOut')} variant="outline" onPress={signOut} />
    </Screen>
  );
}
