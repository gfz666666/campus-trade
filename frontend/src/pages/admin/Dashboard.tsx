import { useEffect, useState } from 'react';
import { getDashboard } from '../../api/admin';
import { Card } from '../../components/ui/Card';

export function Dashboard() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    getDashboard().then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="text-center py-20 text-[#848E9C]">加载中...</div>;

  const stats = [
    { label: '用户总数', value: data.users, color: 'text-[#F0B90B]' },
    { label: '在售商品', value: data.available_products, color: 'text-[#0ECB81]' },
    { label: '服务数量', value: data.services, color: 'text-[#0ECB81]' },
    { label: '总订单', value: data.orders, color: 'text-[#F0B90B]' },
    { label: '已完成', value: data.completed_orders, color: 'text-[#0ECB81]' },
    { label: '交易总额', value: `¥${data.total_volume?.toFixed(2)}`, color: 'text-[#0ECB81]' },
  ];

  return (
    <div>
      <h1 className="text-xl font-bold mb-4 text-[#EAECEF]">管理后台</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {stats.map(({ label, value, color }) => (
          <Card key={label} className="text-center">
            <div className={`text-3xl font-bold ${color}`}>{value}</div>
            <div className="text-sm text-[#848E9C] mt-1">{label}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
