import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Search } from 'lucide-react';
import { Principal } from '@icp-sdk/core/principal';
import { toast } from 'sonner';
import { useGetUserProfile } from '../../hooks/useQueries';

interface UserDirectorySheetProps {
  open: boolean;
  onClose: () => void;
  onSelectUser: (principal: Principal) => void;
}

export default function UserDirectorySheet({ open, onClose, onSelectUser }: UserDirectorySheetProps) {
  const [principalInput, setPrincipalInput] = useState('');
  const [lookupPrincipal, setLookupPrincipal] = useState<Principal | null>(null);

  const { data: userProfile, isLoading } = useGetUserProfile(lookupPrincipal);

  const handleLookup = () => {
    try {
      const principal = Principal.fromText(principalInput.trim());
      setLookupPrincipal(principal);
    } catch (error) {
      toast.error('Invalid principal ID');
    }
  };

  const handleSelect = () => {
    if (lookupPrincipal) {
      onSelectUser(lookupPrincipal);
      onClose();
      setPrincipalInput('');
      setLookupPrincipal(null);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[80vh]">
        <SheetHeader>
          <SheetTitle>Start New Chat</SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          <div className="space-y-3">
            <Label>Enter User Principal ID</Label>
            <div className="flex gap-2">
              <Input
                value={principalInput}
                onChange={(e) => setPrincipalInput(e.target.value)}
                placeholder="Enter principal ID..."
                className="flex-1"
              />
              <Button onClick={handleLookup} disabled={!principalInput.trim() || isLoading}>
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {lookupPrincipal && userProfile && (
            <div className="p-4 border border-border rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{userProfile.username}</h3>
                  {userProfile.status && (
                    <p className="text-sm text-muted-foreground">{userProfile.status}</p>
                  )}
                </div>
              </div>
              <Button onClick={handleSelect} className="w-full">
                Start Chat
              </Button>
            </div>
          )}

          {lookupPrincipal && !userProfile && !isLoading && (
            <div className="p-4 border border-destructive/50 rounded-lg text-center text-sm text-destructive">
              User not found or not accessible
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
