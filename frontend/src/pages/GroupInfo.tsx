import { useState } from 'react';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useAddGroupMember, useRemoveGroupMember, useGetUserProfile } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { UserPlus, UserMinus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Principal } from '@icp-sdk/core/principal';
import type { GroupView } from '../backend';

interface GroupInfoProps {
  groupId: bigint;
  groupInfo: GroupView;
  onClose: () => void;
}

export default function GroupInfo({ groupId, groupInfo, onClose }: GroupInfoProps) {
  const { identity } = useInternetIdentity();
  const [newMemberInput, setNewMemberInput] = useState('');
  const [showAddMember, setShowAddMember] = useState(false);

  const addMember = useAddGroupMember();
  const removeMember = useRemoveGroupMember();

  const isCreator = identity && groupInfo.creator.toString() === identity.getPrincipal().toString();

  const handleAddMember = async () => {
    try {
      const principal = Principal.fromText(newMemberInput.trim());
      await addMember.mutateAsync({ groupId, newMember: principal });
      toast.success('Member added');
      setNewMemberInput('');
      setShowAddMember(false);
    } catch (error) {
      toast.error('Failed to add member');
    }
  };

  const handleRemoveMember = async (member: Principal) => {
    try {
      await removeMember.mutateAsync({ groupId, member });
      toast.success('Member removed');
    } catch (error) {
      toast.error('Failed to remove member');
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h2 className="text-xl font-bold">Group Info</h2>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div className="flex flex-col items-center space-y-3">
          <div
            className="w-24 h-24 rounded-full"
            style={{
              backgroundImage: 'url(/assets/generated/group-icon-set.dim_1024x1024.png)',
              backgroundSize: '400%',
              backgroundPosition: `${(parseInt(groupInfo.icon) % 4) * 33.33}% ${Math.floor(parseInt(groupInfo.icon) / 4) * 33.33}%`,
            }}
          />
          <h3 className="text-2xl font-bold">{groupInfo.name}</h3>
          <p className="text-sm text-muted-foreground">{groupInfo.members.length} members</p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">Members</h4>
            {isCreator && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddMember(!showAddMember)}
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Add
              </Button>
            )}
          </div>

          {showAddMember && (
            <div className="space-y-2 p-3 border border-border rounded-lg">
              <Label>Add Member by Principal ID</Label>
              <div className="flex gap-2">
                <Input
                  value={newMemberInput}
                  onChange={(e) => setNewMemberInput(e.target.value)}
                  placeholder="Enter principal ID..."
                />
                <Button onClick={handleAddMember} disabled={addMember.isPending}>
                  Add
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {groupInfo.members.map((member) => (
              <MemberItem
                key={member.toString()}
                member={member}
                isCreator={groupInfo.creator.toString() === member.toString()}
                canRemove={!!isCreator && groupInfo.creator.toString() !== member.toString()}
                onRemove={() => handleRemoveMember(member)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MemberItem({
  member,
  isCreator,
  canRemove,
  onRemove,
}: {
  member: Principal;
  isCreator: boolean;
  canRemove: boolean;
  onRemove: () => void;
}) {
  const { data: profile } = useGetUserProfile(member);

  return (
    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-accent">
      <div className="flex items-center space-x-3">
        <Avatar className="h-10 w-10">
          <AvatarFallback className="bg-gradient-to-br from-blue-600 to-purple-600 text-white">
            {profile?.username.charAt(0).toUpperCase() || '?'}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium">{profile?.username || member.toString().substring(0, 12) + '...'}</p>
          {isCreator && <p className="text-xs text-muted-foreground">Creator</p>}
        </div>
      </div>

      {canRemove && (
        <Button variant="ghost" size="icon" onClick={onRemove}>
          <UserMinus className="h-4 w-4 text-destructive" />
        </Button>
      )}
    </div>
  );
}
