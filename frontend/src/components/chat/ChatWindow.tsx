import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMessages, createConversation } from '../../api/messages';
import { useWebSocket } from '../../hooks/useWebSocket';
import { MessageBubble } from './MessageBubble';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../store/authStore';

export function ChatWindow() {
  const { id: convId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();

  const handleMessage = (data: any) => {
    if (data.type === 'message' && data.conversation_id === convId) {
      setMessages((prev) => [
        ...prev,
        { ...data.message, is_mine: data.message.sender_id === user?.id },
      ]);
    }
  };

  const { send } = useWebSocket(handleMessage);

  useEffect(() => {
    if (!convId) return;
    getMessages(convId)
      .then(setMessages)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [convId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || !convId) return;
    send({ action: 'send', conversation_id: convId, content: input.trim() });
    setInput('');
  };

  if (loading) return <div className="text-center py-20 text-[#848E9C]">加载中...</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] max-w-3xl mx-auto">
      <div className="flex-1 overflow-y-auto mb-4 px-2">
        {messages.length === 0 ? (
          <div className="text-center py-20 text-[#848E9C]">暂无消息，开始聊天吧</div>
        ) : (
          messages.map((msg, i) => (
            <MessageBubble
              key={msg.id || i}
              content={msg.content}
              isMine={msg.is_mine || msg.sender_id === user?.id}
              senderName={msg.sender_name || ''}
              time={msg.created_at ? new Date(msg.created_at).toLocaleTimeString() : ''}
              isSystem={msg.is_system}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>
      <div className="flex gap-3 p-3 bg-[#1E2329] rounded-xl border border-[#2B3139]">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="输入消息..."
          className="flex-1 bg-transparent text-[#EAECEF] placeholder-[#5E6673] outline-none text-sm"
        />
        <Button size="sm" onClick={handleSend}>
          发送
        </Button>
      </div>
    </div>
  );
}
