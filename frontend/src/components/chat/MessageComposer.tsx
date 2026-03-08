import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, X } from 'lucide-react';
import type { ChatMessage } from '../../backend';
import ReplyPreview from './ReplyPreview';

interface MessageComposerProps {
  onSend: (content: string) => void;
  replyTo?: ChatMessage;
  onCancelReply?: () => void;
  disabled?: boolean;
}

export default function MessageComposer({ onSend, replyTo, onCancelReply, disabled }: MessageComposerProps) {
  const [content, setContent] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim() && !disabled) {
      onSend(content);
      setContent('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="border-t border-border bg-card">
      {replyTo && (
        <div className="px-4 pt-3 pb-2 border-b border-border">
          <div className="flex items-start justify-between gap-2">
            <ReplyPreview message={replyTo} />
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onCancelReply}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-4">
        <div className="flex items-end gap-2">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="min-h-[44px] max-h-32 resize-none"
            rows={1}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!content.trim() || disabled}
            className="h-11 w-11 shrink-0 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </form>
    </div>
  );
}
