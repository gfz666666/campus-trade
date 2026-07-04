import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProducts } from '../api/products';
import type { Product } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';

const statusLabels: Record<string, string> = {
  available: '在售',
  reserved: '已预定',
  sold: '已售出',
};

const statusColors: Record<string, string> = {
  available: 'text-[#0ECB81]',
  reserved: 'text-[#F0B90B]',
  sold: 'text-[#848E9C]',
};

export function MyProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();

  useEffect(() => {
    if (!user?.id) return;
    // 暂时获取所有商品并过滤（后续后端加 /my 端点更好）
    getProducts({ page_size: 100 }).then((res) => {
      setProducts(res.items.filter((p: Product) => p.seller_id === user.id));
      setLoading(false);
    });
  }, [user]);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-[#EAECEF]">我的商品</h1>
        <Link to="/products/new">
          <Button size="sm">发布商品</Button>
        </Link>
      </div>
      {loading ? (
        <div className="text-center py-10 text-[#848E9C]">加载中...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-10 text-[#848E9C]">暂无商品</div>
      ) : (
        <div className="flex flex-col gap-3">
          {products.map((p) => (
            <Card key={p.id} className="flex items-center gap-4">
              <div className="w-16 h-16 bg-[#2B3139] rounded-lg flex items-center justify-center flex-shrink-0 text-2xl">
                {p.images?.[0] ? <img src={p.images[0]} className="w-full h-full object-cover rounded-lg" /> : '📷'}
              </div>
              <div className="flex-1 min-w-0">
                <Link to={`/products/${p.id}`} className="text-sm font-medium text-[#EAECEF] hover:text-[#F0B90B] no-underline">
                  {p.title}
                </Link>
                <div className="text-xs text-[#848E9C] mt-0.5">¥{p.price.toFixed(2)} · 浏览 {p.view_count}</div>
              </div>
              <span className={`text-sm ${statusColors[p.status]}`}>{statusLabels[p.status]}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
