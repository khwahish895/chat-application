import { useState } from 'react';
import { useSaveCallerUserProfile } from '../hooks/useCurrentUserProfile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import AvatarPicker from '../components/profile/AvatarPicker';

export default function ProfileSetup() {
  const [username, setUsername] = useState('');
  const [status, setStatus] = useState('');
  const [avatar, setAvatar] = useState('0');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const saveProfile = useSaveCallerUserProfile();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim()) {
      toast.error('Please enter a username');
      return;
    }

    try {
      await saveProfile.mutateAsync({
        username: username.trim(),
        status: status.trim(),
        avatar,
        showReadReceipts: true,
        showLastSeen: true,
      });
      toast.success('Profile created successfully!');
      window.location.reload();
    } catch (error) {
      toast.error('Failed to create profile');
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Set Up Your Profile</h1>
          <p className="text-muted-foreground">Tell us a bit about yourself</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex flex-col items-center space-y-4">
            <button
              type="button"
              onClick={() => setShowAvatarPicker(true)}
              className="relative group"
            >
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg group-hover:shadow-xl transition-shadow">
                {username.charAt(0).toUpperCase() || '?'}
              </div>
              <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-sm">
                Change
              </div>
            </button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">Username *</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              maxLength={30}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status Message</Label>
            <Textarea
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              placeholder="What's on your mind?"
              maxLength={100}
              rows={3}
            />
          </div>

          <Button
            type="submit"
            disabled={saveProfile.isPending || !username.trim()}
            className="w-full h-12 text-base font-medium bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
          >
            {saveProfile.isPending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Creating Profile...
              </>
            ) : (
              'Continue'
            )}
          </Button>
        </form>
      </div>

      <AvatarPicker
        open={showAvatarPicker}
        onClose={() => setShowAvatarPicker(false)}
        onSelect={(avatarId) => {
          setAvatar(avatarId);
          setShowAvatarPicker(false);
        }}
        currentAvatar={avatar}
      />
    </div>
  );
}
