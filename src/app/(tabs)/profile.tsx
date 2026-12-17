import { Alert } from 'react-native';
import { router } from 'expo-router';
import ProfilePage, { SettingKey } from '../../components/ProfilePage';
import { useAuth } from '../../context/AuthContext';

export default function ProfileScreen() {
  const { user, logOut } = useAuth();

  const handleSettingPress = (key: SettingKey) => {
    if (key !== 'personal') return; // other settings are not built yet
    if (!user || user.isGuest) {
      Alert.alert('Log in required', 'Log in or create an account to manage your profile.');
      return;
    }
    router.push('/edit-profile');
  };

  const handleLogOut = () => {
    logOut();
    router.replace('/');
  };

  return (
    <ProfilePage
      userName={user?.name}
      userEmail={user?.isGuest ? 'Browsing as guest' : user?.email}
      onLogout={handleLogOut}
      onSettingPress={handleSettingPress}
    />
  );
}
