import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface GroupIconPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (iconId: string) => void;
  currentIcon: string;
}

export default function GroupIconPicker({ open, onClose, onSelect, currentIcon }: GroupIconPickerProps) {
  const icons = Array.from({ length: 8 }, (_, i) => i.toString());

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Choose Group Icon</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-4 gap-4 py-4">
          {icons.map((iconId) => (
            <button
              key={iconId}
              onClick={() => onSelect(iconId)}
              className={`relative aspect-square rounded-2xl overflow-hidden border-4 transition-all ${
                currentIcon === iconId
                  ? 'border-blue-600 scale-105'
                  : 'border-transparent hover:border-muted-foreground/30'
              }`}
              style={{
                backgroundImage: 'url(/assets/generated/group-icon-set.dim_1024x1024.png)',
                backgroundSize: '400%',
                backgroundPosition: `${(parseInt(iconId) % 4) * 33.33}% ${Math.floor(parseInt(iconId) / 4) * 33.33}%`,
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
