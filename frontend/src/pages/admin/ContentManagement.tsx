import { useEffect, useState } from 'react';
import { getAdminProducts, deleteProduct } from '../../api/admin';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function ContentManagement() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getAdminProducts().then((d) => setProducts(d.items)).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('确认下架该商品？')) return;
    await deleteProduct(id);
    load();
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-4 text-[#EAECEF]">内容管理</h1>
      {loading ? (
        <div className="text-center py-10 text-[#848E9C]">加载中...</div>
      ) : (
        <div className="flex flex-col gap-2">
          {products.map((p: any) => (
            <Card key={p.id} className="flex items-center justify-between">
              <div>
                <div className="text-sm text-[#EAECEF]">{p.title}</div>
                <div className="text-xs text-[#848E9C]">
                  {p.seller_name} · ¥{p.price?.toFixed(2)} · {p.status}
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => handleDelete(p.id)}>
                下架
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
