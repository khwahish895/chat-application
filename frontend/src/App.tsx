import { useEffect } from 'react';
import { useInternetIdentity } from './hooks/useInternetIdentity';
import { useGetCallerUserProfile } from './hooks/useCurrentUserProfile';
import SplashSignIn from './pages/SplashSignIn';
import Onboarding from './pages/Onboarding';
import ProfileSetup from './pages/ProfileSetup';
import ChatList from './pages/ChatList';
import { Toaster } from '@/components/ui/sonner';
import { ThemeProvider } from './hooks/useTheme';

function App() {
  const { identity, isInitializing } = useInternetIdentity();
  const { data: userProfile, isLoading: profileLoading, isFetched } = useGetCallerUserProfile();

  const isAuthenticated = !!identity;

  // Check onboarding completion
  const onboardingComplete = localStorage.getItem('onboarding_complete') === 'true';

  useEffect(() => {
    // Prevent flash of content during initialization
    if (isInitializing) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }, [isInitializing]);

  // Show splash/sign-in when not authenticated
  if (!isAuthenticated || isInitializing) {
    return (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <SplashSignIn />
        <Toaster />
      </ThemeProvider>
    );
  }

  // Show onboarding if not completed
  if (!onboardingComplete) {
    return (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <Onboarding />
        <Toaster />
      </ThemeProvider>
    );
  }

  // Show profile setup if no profile exists (prevent flash)
  const showProfileSetup = isAuthenticated && !profileLoading && isFetched && userProfile === null;

  if (showProfileSetup) {
    return (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <ProfileSetup />
        <Toaster />
      </ThemeProvider>
    );
  }

  // Show main app
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <ChatList />
      <Toaster />
    </ThemeProvider>
  );
}

export default App;
