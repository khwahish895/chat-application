import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface AvatarPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (avatarId: string) => void;
  currentAvatar: string;
}

export default function AvatarPicker({ open, onClose, onSelect, currentAvatar }: AvatarPickerProps) {
  const avatars = Array.from({ length: 8 }, (_, i) => i.toString());

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Choose Your Avatar</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-4 gap-4 py-4">
          {avatars.map((avatarId) => (
            <button
              key={avatarId}
              onClick={() => onSelect(avatarId)}
              className={`relative aspect-square rounded-full overflow-hidden border-4 transition-all ${
                currentAvatar === avatarId
                  ? 'border-blue-600 scale-105'
                  : 'border-transparent hover:border-muted-foreground/30'
              }`}
              style={{
                backgroundImage: 'url(/assets/generated/avatar-set.dim_1024x1024.png)',
                backgroundSize: '400%',
                backgroundPosition: `${(parseInt(avatarId) % 4) * 33.33}% ${Math.floor(parseInt(avatarId) / 4) * 33.33}%`,
              }}
            />
          ))}
        </div>

        <Button onClick={onClose} variant="outline" className="w-full">
          Cancel
        </Button>
      </DialogContent>
    </Dialog>
  );
}
