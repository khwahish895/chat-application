import type { ChatMessage } from '../../backend';

interface ReplyPreviewProps {
  message: ChatMessage;
  compact?: boolean;
}

export default function ReplyPreview({ message, compact }: ReplyPreviewProps) {
  return (
    <div className={`border-l-4 border-blue-600 pl-2 ${compact ? 'mb-2' : ''}`}>
      <p className="text-xs font-semibold opacity-70">
        {message.sender.toString().substring(0, 8)}...
      </p>
      <p className="text-xs opacity-70 truncate">{message.content}</p>
    </div>
  );
}
