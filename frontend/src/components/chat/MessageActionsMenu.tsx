import { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MoreVertical, Reply, Edit, Trash, Trash2, Star } from 'lucide-react';
import { toast } from 'sonner';
import type { ChatMessage } from '../../backend';
import type { Principal } from '@icp-sdk/core/principal';
import {
  useEditMessage,
  useDeleteMessageForSelf,
  useDeleteMessageForEveryone,
  usePinMessage,
  useUnpinMessage,
  useGetPinnedMessages,
} from '../../hooks/useQueries';

interface MessageActionsMenuProps {
  message: ChatMessage;
  isOwn: boolean;
  onReply: () => void;
  chatPartner: Principal | null;
  groupId: bigint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function MessageActionsMenu({
  message,
  isOwn,
  onReply,
  chatPartner,
  groupId,
  open,
  onOpenChange,
}: MessageActionsMenuProps) {
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editContent, setEditContent] = useState(message.content);

  const editMessage = useEditMessage();
  const deleteForSelf = useDeleteMessageForSelf();
  const deleteForEveryone = useDeleteMessageForEveryone();
  const pinMessage = usePinMessage();
  const unpinMessage = useUnpinMessage();
  const { data: pinnedMessages = [] } = useGetPinnedMessages();

  const chatOrGroupId = chatPartner ? chatPartner.toString() : groupId?.toString() || '';
  const isPinned = pinnedMessages.some(
    (p) => p.messageId === message.id && p.chatOrGroupId === chatOrGroupId
  );

  const handleEdit = async () => {
    if (!editContent.trim()) {
      toast.error('Message cannot be empty');
      return;
    }

    try {
      await editMessage.mutateAsync({
        messageId: message.id,
        newContent: editContent.trim(),
        chatPartner,
        groupId,
      });
      toast.success('Message edited');
      setShowEditDialog(false);
    } catch (error) {
      toast.error('Failed to edit message');
    }
  };

  const handleDeleteForSelf = async () => {
    try {
      await deleteForSelf.mutateAsync({ messageId: message.id });
      toast.success('Message deleted for you');
    } catch (error) {
      toast.error('Failed to delete message');
    }
  };

  const handleDeleteForEveryone = async () => {
    try {
      await deleteForEveryone.mutateAsync({
        messageId: message.id,
        chatPartner,
        groupId,
      });
      toast.success('Message deleted for everyone');
    } catch (error) {
      toast.error('Failed to delete message');
    }
  };

  const handleTogglePin = async () => {
    try {
      if (isPinned) {
        await unpinMessage.mutateAsync({ messageId: message.id, chatOrGroupId });
        toast.success('Message unpinned');
      } else {
        await pinMessage.mutateAsync({ messageId: message.id, chatOrGroupId });
        toast.success('Message pinned');
      }
    } catch (error) {
      toast.error('Failed to update pin');
    }
  };

  return (
    <>
      <DropdownMenu open={open} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 opacity-0 group-hover:opacity-100 absolute -top-2 right-0"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onReply}>
            <Reply className="mr-2 h-4 w-4" />
            Reply
          </DropdownMenuItem>

          {isOwn && (
            <DropdownMenuItem onClick={() => setShowEditDialog(true)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
          )}

          <DropdownMenuItem onClick={handleTogglePin}>
            <Star className={`mr-2 h-4 w-4 ${isPinned ? 'fill-current' : ''}`} />
            {isPinned ? 'Unpin' : 'Pin'}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={handleDeleteForSelf}>
            <Trash className="mr-2 h-4 w-4" />
            Delete for me
          </DropdownMenuItem>

          {isOwn && (
            <DropdownMenuItem onClick={handleDeleteForEveryone} className="text-destructive">
              <Trash2 className="mr-2 h-4 w-4" />
              Delete for everyone
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Message</DialogTitle>
          </DialogHeader>
          <Textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="min-h-[100px]"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={editMessage.isPending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
