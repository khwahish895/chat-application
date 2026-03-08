import { useState, useEffect, useRef } from 'react';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useGetMessagesWithUser, useSendMessage, useUpdateReadReceipt, useGetReadReceipts } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Send } from 'lucide-react';
import { toast } from 'sonner';
import type { Principal } from '@icp-sdk/core/principal';
import MessageList from '../components/chat/MessageList';
import MessageComposer from '../components/chat/MessageComposer';
import ChatHeader from '../components/chat/ChatHeader';

interface ChatViewProps {
  otherUser: Principal;
  onBack: () => void;
}

export default function ChatView({ otherUser, onBack }: ChatViewProps) {
  const { identity } = useInternetIdentity();
  const { data: messages = [], isLoading } = useGetMessagesWithUser(otherUser);
  const sendMessage = useSendMessage();
  const updateReadReceipt = useUpdateReadReceipt();
  const { data: readReceipts = [] } = useGetReadReceipts(otherUser.toString());

  const [replyTo, setReplyTo] = useState<bigint | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Update read receipt when viewing messages
  useEffect(() => {
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      updateReadReceipt.mutate({
        chatOrGroupId: otherUser.toString(),
        lastReadMessageId: lastMessage.id,
      });
    }
  }, [messages]);

  const handleSend = async (content: string) => {
    if (!content.trim()) return;

    try {
      await sendMessage.mutateAsync({
        recipient: otherUser,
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
      <ChatHeader otherUser={otherUser} onBack={onBack} />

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
              chatPartner={otherUser}
              groupId={null}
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
    </div>
  );
}
