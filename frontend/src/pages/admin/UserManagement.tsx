import { useEffect, useState } from 'react';
import { getUsers, toggleFreezeUser } from '../../api/admin';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getUsers().then((d) => setUsers(d.items)).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleFreeze = async (userId: string) => {
    await toggleFreezeUser(userId);
    load();
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-4 text-[#EAECEF]">用户管理</h1>
      {loading ? (
        <div className="text-center py-10 text-[#848E9C]">加载中...</div>
      ) : (
        <div className="flex flex-col gap-2">
          {users.map((u: any) => (
            <Card key={u.id} className="flex items-center justify-between">
              <div>
                <div className="text-sm text-[#EAECEF]">
                  {u.nickname} <span className="text-xs text-[#848E9C]">({u.email})</span>
                </div>
                <div className="text-xs text-[#848E9C]">
                  {u.school} · 信用: {u.credit_score}
                  {u.is_admin && ' · 🔑 管理员'}
                  {u.is_frozen && ' · ❄️ 已冻结'}
                </div>
              </div>
              <Button
                size="sm"
                variant={u.is_frozen ? 'primary' : 'ghost'}
                onClick={() => handleFreeze(u.id)}
              >
                {u.is_frozen ? '解冻' : '冻结'}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
