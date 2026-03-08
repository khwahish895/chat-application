import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronRight } from 'lucide-react';

const screens = [
  {
    image: '/assets/generated/onboarding-1.dim_1200x800.png',
    title: 'Connect Instantly',
    description: 'Start conversations with friends and colleagues in real-time',
  },
  {
    image: '/assets/generated/onboarding-2.dim_1200x800.png',
    title: 'Group Conversations',
    description: 'Create groups and collaborate with your team effortlessly',
  },
  {
    image: '/assets/generated/onboarding-3.dim_1200x800.png',
    title: 'Private & Secure',
    description: 'Your messages are protected with blockchain technology',
  },
];

export default function Onboarding() {
  const [currentScreen, setCurrentScreen] = useState(0);

  const handleNext = () => {
    if (currentScreen < screens.length - 1) {
      setCurrentScreen(currentScreen + 1);
    } else {
      completeOnboarding();
    }
  };

  const handleSkip = () => {
    completeOnboarding();
  };

  const completeOnboarding = () => {
    localStorage.setItem('onboarding_complete', 'true');
    window.location.reload();
  };

  const screen = screens[currentScreen];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-8">
        <div className="w-full max-w-md space-y-8">
          <img
            src={screen.image}
            alt={screen.title}
            className="w-full h-64 object-contain animate-in fade-in zoom-in duration-500"
            key={currentScreen}
          />

          <div className="text-center space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-3xl font-bold">{screen.title}</h2>
            <p className="text-muted-foreground text-lg">{screen.description}</p>
          </div>

          <div className="flex justify-center gap-2">
            {screens.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === currentScreen
                    ? 'w-8 bg-gradient-to-r from-blue-600 to-purple-600'
                    : 'w-2 bg-muted'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="p-6 space-y-3">
        <Button
          onClick={handleNext}
          className="w-full h-12 text-base font-medium bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
        >
          {currentScreen === screens.length - 1 ? 'Get Started' : 'Continue'}
          <ChevronRight className="ml-2 h-5 w-5" />
        </Button>

        {currentScreen < screens.length - 1 && (
          <Button onClick={handleSkip} variant="ghost" className="w-full">
            Skip
          </Button>
        )}
      </div>
    </div>
  );
}
