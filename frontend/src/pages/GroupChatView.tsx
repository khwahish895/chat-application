import { useState, useEffect, useRef } from 'react';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useGetGroupMessages, useGetGroupInfo, useSendGroupMessage } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Info } from 'lucide-react';
import { toast } from 'sonner';
import MessageList from '../components/chat/MessageList';
import MessageComposer from '../components/chat/MessageComposer';
import GroupInfo from './GroupInfo';
import { Sheet, SheetContent } from '@/components/ui/sheet';

interface GroupChatViewProps {
  groupId: bigint;
  onBack: () => void;
}

export default function GroupChatView({ groupId, onBack }: GroupChatViewProps) {
  const { identity } = useInternetIdentity();
  const { data: messages = [], isLoading } = useGetGroupMessages(groupId);
  const { data: groupInfo } = useGetGroupInfo(groupId);
  const sendMessage = useSendGroupMessage();

  const [replyTo, setReplyTo] = useState<bigint | null>(null);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (content: string) => {
    if (!content.trim()) return;

    try {
      await sendMessage.mutateAsync({
        groupId,
        content: content.trim(),
        replyTo,
      });
      setReplyTo(null);
    } catch (error) {
      toast.error('Failed to send message');
      console.error(error);
    }
  };

  const replyToMessage = messages.find((m) => m.id === replyTo);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-10 bg-card border-b border-border shadow-sm">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>

            {groupInfo && (
              <div
                className="w-10 h-10 rounded-full shrink-0"
                style={{
                  backgroundImage: 'url(/assets/generated/group-icon-set.dim_1024x1024.png)',
                  backgroundSize: '400%',
                  backgroundPosition: `${(parseInt(groupInfo.icon) % 4) * 33.33}% ${Math.floor(parseInt(groupInfo.icon) / 4) * 33.33}%`,
                }}
              />
            )}

            <div className="flex-1 min-w-0">
              <h2 className="font-semibold truncate">{groupInfo?.name || 'Group'}</h2>
              <p className="text-xs text-muted-foreground">
                {groupInfo?.members.length || 0} members
              </p>
            </div>
          </div>

          <Button variant="ghost" size="icon" onClick={() => setShowGroupInfo(true)}>
            <Info className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-muted-foreground">Loading messages...</div>
          </div>
        ) : (
          <>
            <MessageList
              messages={messages}
              currentUser={identity?.getPrincipal() || null}
              onReply={setReplyTo}
              chatPartner={null}
              groupId={groupId}
            />
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <MessageComposer
        onSend={handleSend}
        replyTo={replyToMessage}
        onCancelReply={() => setReplyTo(null)}
        disabled={sendMessage.isPending}
      />

      <Sheet open={showGroupInfo} onOpenChange={setShowGroupInfo}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          {groupInfo && (
            <GroupInfo groupId={groupId} groupInfo={groupInfo} onClose={() => setShowGroupInfo(false)} />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
