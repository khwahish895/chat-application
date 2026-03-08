import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

export default function SplashSignIn() {
  const { login, loginStatus } = useInternetIdentity();
  const { resolvedTheme } = useTheme();

  const isLoggingIn = loginStatus === 'logging-in';

  const bgImage = resolvedTheme === 'dark' 
    ? '/assets/generated/splash-bg-dark.dim_1170x2532.png'
    : '/assets/generated/splash-bg-light.dim_1170x2532.png';

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center p-6 bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/60 to-background/80" />
      
      <div className="relative z-10 flex flex-col items-center max-w-md w-full space-y-8">
        <div className="flex flex-col items-center space-y-4">
          <img 
            src="/assets/generated/app-logo.dim_512x512.png" 
            alt="App Logo" 
            className="w-24 h-24 animate-in fade-in zoom-in duration-500"
          />
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-clip-text text-transparent animate-in fade-in slide-in-from-bottom-4 duration-700">
            ChatFlow
          </h1>
          <p className="text-muted-foreground text-center animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
            Connect, chat, and collaborate with ease
          </p>
        </div>

        <div className="w-full space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
          <Button
            onClick={login}
            disabled={isLoggingIn}
            className="w-full h-12 text-base font-medium bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg"
          >
            {isLoggingIn ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Connecting...
              </>
            ) : (
              'Sign In with Internet Identity'
            )}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            Secure authentication powered by Internet Computer
          </p>
        </div>
      </div>
    </div>
  );
}
