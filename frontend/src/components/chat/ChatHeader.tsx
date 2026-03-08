import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ArrowLeft } from 'lucide-react';
import { useGetUserProfile } from '../../hooks/useQueries';
import type { Principal } from '@icp-sdk/core/principal';

interface ChatHeaderProps {
  otherUser?: Principal;
  groupName?: string;
  onBack: () => void;
}

export default function ChatHeader({ otherUser, groupName, onBack }: ChatHeaderProps) {
  const { data: userProfile } = useGetUserProfile(otherUser || null);

  const displayName = groupName || userProfile?.username || otherUser?.toString().substring(0, 12) + '...';

  return (
    <header className="sticky top-0 z-10 bg-card border-b border-border shadow-sm">
      <div className="flex items-center space-x-3 p-4">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>

        {otherUser && (
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-gradient-to-br from-blue-600 to-purple-600 text-white">
              {userProfile?.username.charAt(0).toUpperCase() || '?'}
            </AvatarFallback>
          </Avatar>
        )}

        <div className="flex-1 min-w-0">
          <h2 className="font-semibold truncate">{displayName}</h2>
          {userProfile?.status && (
            <p className="text-xs text-muted-foreground truncate">{userProfile.status}</p>
          )}
        </div>
      </div>
    </header>
  );
}
