import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getFavorites } from '../api/favorites';
import { Card } from '../components/ui/Card';

export function MyFavorites() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<string>('product');

  useEffect(() => {
    setLoading(true);
    getFavorites(tab)
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-xl font-bold mb-4 text-[#EAECEF]">我的收藏</h1>
      <div className="flex gap-2 mb-4">
        {[
          { key: 'product', label: '商品' },
          { key: 'service', label: '服务' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-1.5 rounded-lg text-sm cursor-pointer ${
              tab === key ? 'bg-[#F0B90B] text-black' : 'bg-[#2B3139] text-[#848E9C]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-10 text-[#848E9C]">加载中...</div>
      ) : items.length === 0 ? (
        <div className="text-center py-10 text-[#848E9C]">暂无收藏</div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item: any) => (
            <Link
              key={item.id}
              to={`/${item.target_type}s/${item.target_id}`}
              className="no-underline"
            >
              <Card className="flex items-center gap-4 hover:border-[#F0B90B] transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-[#EAECEF]">{item.title}</div>
                  <div className="text-xs text-[#848E9C] mt-0.5">
                    {item.price != null ? `¥${item.price.toFixed(2)}` : ''}
                    <span className={`ml-2 ${item.status === 'available' ? 'text-[#0ECB81]' : 'text-[#5E6673]'}`}>
                      {item.status === 'available' ? '在售' : item.status === 'sold' ? '已售' : item.status}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
