import { useState } from 'react';
import type { ChatMessage } from '../../backend';
import type { Principal } from '@icp-sdk/core/principal';
import MessageActionsMenu from './MessageActionsMenu';
import ReplyPreview from './ReplyPreview';

interface MessageListProps {
  messages: ChatMessage[];
  currentUser: Principal | null;
  onReply: (messageId: bigint) => void;
  chatPartner: Principal | null;
  groupId: bigint | null;
}

export default function MessageList({ messages, currentUser, onReply, chatPartner, groupId }: MessageListProps) {
  const [selectedMessage, setSelectedMessage] = useState<bigint | null>(null);

  const formatTime = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) / 1000000);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) / 1000000);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  let lastDate = '';

  return (
    <div className="space-y-4">
      {messages.map((message, index) => {
        const isOwn = currentUser && message.sender.toString() === currentUser.toString();
        const messageDate = formatDate(message.timestamp);
        const showDateSeparator = messageDate !== lastDate;
        lastDate = messageDate;

        const replyToMessage = message.replyTo
          ? messages.find((m) => m.id === message.replyTo)
          : null;

        return (
          <div key={message.id.toString()}>
            {showDateSeparator && (
              <div className="flex items-center justify-center my-4">
                <div className="px-3 py-1 bg-muted rounded-full text-xs text-muted-foreground">
                  {messageDate}
                </div>
              </div>
            )}

            <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[75%] group relative`}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setSelectedMessage(message.id);
                }}
              >
                <div
                  className={`rounded-2xl px-4 py-2 shadow-sm ${
                    isOwn
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-br-sm'
                      : 'bg-card border border-border rounded-bl-sm'
                  }`}
                >
                  {replyToMessage && (
                    <ReplyPreview message={replyToMessage} compact />
                  )}

                  <p className="text-sm break-words whitespace-pre-wrap">{message.content}</p>

                  <div className="flex items-center justify-end gap-2 mt-1">
                    {message.edited && (
                      <span className={`text-xs ${isOwn ? 'text-white/70' : 'text-muted-foreground'}`}>
                        edited
                      </span>
                    )}
                    <span className={`text-xs ${isOwn ? 'text-white/70' : 'text-muted-foreground'}`}>
                      {formatTime(message.timestamp)}
                    </span>
                  </div>
                </div>

                <MessageActionsMenu
                  message={message}
                  isOwn={isOwn || false}
                  onReply={() => onReply(message.id)}
                  chatPartner={chatPartner}
                  groupId={groupId}
                  open={selectedMessage === message.id}
                  onOpenChange={(open) => !open && setSelectedMessage(null)}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
