import { useEffect, useState } from 'react';
import { getNotifications, markRead, getUnreadCount } from '../api/notifications';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

const typeLabels: Record<string, string> = {
  order: '📋 订单',
  message: '💬 消息',
  review: '⭐ 评价',
  system: '🔔 系统',
};

export function Notifications() {
  const [notifs, setNotifs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getNotifications().then(setNotifs).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleMarkAll = async () => {
    await markRead();
    load();
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-[#EAECEF]">通知</h1>
        <Button variant="ghost" size="sm" onClick={handleMarkAll}>全部已读</Button>
      </div>

      {loading ? (
        <div className="text-center py-20 text-[#848E9C]">加载中...</div>
      ) : notifs.length === 0 ? (
        <div className="text-center py-20 text-[#848E9C]">暂无通知</div>
      ) : (
        <div className="flex flex-col gap-2">
          {notifs.map((n: any) => (
            <Card
              key={n.id}
              className={`flex items-start gap-3 ${!n.is_read ? 'border-[#F0B90B]/30' : ''}`}
            >
              <span className="text-lg mt-0.5">{typeLabels[n.type]?.split(' ')[0] || '📌'}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-[#EAECEF]">{n.content}</div>
                <div className="text-xs text-[#5E6673] mt-0.5">
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </div>
              {!n.is_read && (
                <span className="w-2 h-2 rounded-full bg-[#F0B90B] mt-2 flex-shrink-0" />
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
