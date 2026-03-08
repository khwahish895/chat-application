import { useState } from 'react';
import { useCreateGroup } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Principal } from '@icp-sdk/core/principal';
import GroupIconPicker from '../components/groups/GroupIconPicker';

interface GroupCreateProps {
  onClose: () => void;
}

export default function GroupCreate({ onClose }: GroupCreateProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('0');
  const [memberInput, setMemberInput] = useState('');
  const [members, setMembers] = useState<Principal[]>([]);
  const [showIconPicker, setShowIconPicker] = useState(false);

  const createGroup = useCreateGroup();

  const handleAddMember = () => {
    try {
      const principal = Principal.fromText(memberInput.trim());
      if (!members.some((m) => m.toString() === principal.toString())) {
        setMembers([...members, principal]);
        setMemberInput('');
      } else {
        toast.error('Member already added');
      }
    } catch (error) {
      toast.error('Invalid principal ID');
    }
  };

  const handleRemoveMember = (principal: Principal) => {
    setMembers(members.filter((m) => m.toString() !== principal.toString()));
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      toast.error('Please enter a group name');
      return;
    }

    try {
      await createGroup.mutateAsync({
        name: name.trim(),
        icon,
        members,
      });
      toast.success('Group created successfully!');
      onClose();
    } catch (error) {
      toast.error('Failed to create group');
      console.error(error);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h2 className="text-xl font-bold">Create Group</h2>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div className="flex flex-col items-center space-y-4">
          <button
            onClick={() => setShowIconPicker(true)}
            className="relative group"
          >
            <div
              className="w-24 h-24 rounded-full shadow-lg group-hover:shadow-xl transition-shadow"
              style={{
                backgroundImage: 'url(/assets/generated/group-icon-set.dim_1024x1024.png)',
                backgroundSize: '400%',
                backgroundPosition: `${(parseInt(icon) % 4) * 33.33}% ${Math.floor(parseInt(icon) / 4) * 33.33}%`,
              }}
            />
            <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-sm">
              Change
            </div>
          </button>
        </div>

        <div className="space-y-2">
          <Label htmlFor="groupName">Group Name *</Label>
          <Input
            id="groupName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter group name"
            maxLength={50}
          />
        </div>

        <div className="space-y-3">
          <Label>Add Members</Label>
          <div className="flex gap-2">
            <Input
              value={memberInput}
              onChange={(e) => setMemberInput(e.target.value)}
              placeholder="Enter principal ID..."
              onKeyDown={(e) => e.key === 'Enter' && handleAddMember()}
            />
            <Button onClick={handleAddMember} variant="outline">
              Add
            </Button>
          </div>

          {members.length > 0 && (
            <div className="space-y-2">
              {members.map((member) => (
                <div
                  key={member.toString()}
                  className="flex items-center justify-between p-2 bg-muted rounded-lg"
                >
                  <span className="text-sm truncate">{member.toString().substring(0, 20)}...</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => handleRemoveMember(member)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-border">
        <Button
          onClick={handleCreate}
          disabled={createGroup.isPending || !name.trim()}
          className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
        >
          {createGroup.isPending ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Creating...
            </>
          ) : (
            'Create Group'
          )}
        </Button>
      </div>

      <GroupIconPicker
        open={showIconPicker}
        onClose={() => setShowIconPicker(false)}
        onSelect={(iconId) => {
          setIcon(iconId);
          setShowIconPicker(false);
        }}
        currentIcon={icon}
      />
    </div>
  );
}
