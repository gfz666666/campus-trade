import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getConversations } from '../../api/messages';

export function ChatList() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getConversations()
      .then(setConversations)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-10 text-[#848E9C]">加载中...</div>;

  if (conversations.length === 0) {
    return <div className="text-center py-20 text-[#848E9C]">暂无对话，去浏览商品开始聊天吧</div>;
  }

  return (
    <div className="flex flex-col gap-1">
      {conversations.map((conv) => (
        <Link
          key={conv.id}
          to={`/messages/${conv.id}`}
          className="flex items-center gap-3 p-3 rounded-lg hover:bg-[#1E2329] transition-colors no-underline"
        >
          <div className="w-10 h-10 rounded-full bg-[#2B3139] flex items-center justify-center text-lg flex-shrink-0">
            {conv.other_avatar ? (
              <img src={conv.other_avatar} className="w-full h-full rounded-full object-cover" />
            ) : (
              '👤'
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-medium text-[#EAECEF]">{conv.other_name}</span>
              <span className="text-xs text-[#5E6673]">
                {conv.last_time ? new Date(conv.last_time).toLocaleDateString() : ''}
              </span>
            </div>
            <div className="text-xs text-[#848E9C] truncate mt-0.5">{conv.last_message || '暂无消息'}</div>
          </div>
          {conv.unread_count > 0 && (
            <span className="bg-[#F6465D] text-white text-xs min-w-[20px] h-5 rounded-full flex items-center justify-center px-1">
              {conv.unread_count > 99 ? '99+' : conv.unread_count}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}
