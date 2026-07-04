import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyOrders, confirmOrder, completeOrder, cancelOrder } from '../api/orders';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

const statusLabels: Record<string, string> = {
  pending: '待确认',
  accepted: '已确认',
  cancelled: '已取消',
  completed: '已完成',
};

const statusColors: Record<string, string> = {
  pending: 'text-[#F0B90B]',
  accepted: 'text-[#0ECB81]',
  cancelled: 'text-[#5E6673]',
  completed: 'text-[#848E9C]',
};

export function MyOrders() {
  const [tab, setTab] = useState<'buyer' | 'seller'>('buyer');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getMyOrders(tab)
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [tab]);

  const handleAction = async (action: string, orderId: string) => {
    try {
      if (action === 'confirm') await confirmOrder(orderId);
      else if (action === 'complete') await completeOrder(orderId);
      else if (action === 'cancel') await cancelOrder(orderId);
      load();
    } catch (e: any) {
      alert(e.response?.data?.detail || '操作失败');
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-xl font-bold mb-4 text-[#EAECEF]">我的订单</h1>
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('buyer')}
          className={`px-4 py-1.5 rounded-lg text-sm cursor-pointer ${
            tab === 'buyer' ? 'bg-[#F0B90B] text-black' : 'bg-[#2B3139] text-[#848E9C]'
          }`}
        >
          我购买的
        </button>
        <button
          onClick={() => setTab('seller')}
          className={`px-4 py-1.5 rounded-lg text-sm cursor-pointer ${
            tab === 'seller' ? 'bg-[#F0B90B] text-black' : 'bg-[#2B3139] text-[#848E9C]'
          }`}
        >
          我卖出的
        </button>
      </div>

      {loading ? (
        <div className="text-center py-10 text-[#848E9C]">加载中...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-10 text-[#848E9C]">暂无订单</div>
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <Card key={order.id}>
              <div className="flex justify-between items-start">
                <div>
                  <Link to={`/products/${order.product_id}`} className="text-sm text-[#EAECEF] hover:text-[#F0B90B] no-underline">
                    {order.product_title || '商品'}
                  </Link>
                  <div className="text-xs text-[#848E9C] mt-1">
                    {new Date(order.created_at).toLocaleDateString()}
                  </div>
                </div>
                <span className={`text-sm font-medium ${statusColors[order.status]}`}>
                  {statusLabels[order.status]}
                </span>
              </div>
              {tab === 'seller' && order.status === 'pending' && (
                <div className="flex gap-2 mt-3">
                  <Button size="sm" onClick={() => handleAction('confirm', order.id)}>确认订单</Button>
                  <Button size="sm" variant="ghost" onClick={() => handleAction('cancel', order.id)}>拒绝</Button>
                </div>
              )}
              {tab === 'buyer' && order.status === 'accepted' && (
                <div className="flex gap-2 mt-3">
                  <Button size="sm" onClick={() => handleAction('complete', order.id)}>确认收货</Button>
                  <Button size="sm" variant="ghost" onClick={() => handleAction('cancel', order.id)}>取消</Button>
                </div>
              )}
              {tab === 'buyer' && order.status === 'pending' && (
                <div className="mt-3">
                  <Button size="sm" variant="ghost" onClick={() => handleAction('cancel', order.id)}>取消订单</Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
