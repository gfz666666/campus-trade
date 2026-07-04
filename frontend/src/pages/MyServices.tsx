import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getServices } from '../api/services';
import type { ServiceItem } from '../api/services';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';

export function MyServices() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();

  useEffect(() => {
    if (!user?.id) return;
    getServices({ page_size: 100 }).then((res) => {
      setServices(res.items.filter((s: ServiceItem) => s.provider_id === user.id));
      setLoading(false);
    });
  }, [user]);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-[#EAECEF]">我的服务</h1>
        <Link to="/services/new"><Button size="sm">发布服务</Button></Link>
      </div>
      {loading ? (
        <div className="text-center py-10 text-[#848E9C]">加载中...</div>
      ) : services.length === 0 ? (
        <div className="text-center py-10 text-[#848E9C]">暂无服务</div>
      ) : (
        <div className="flex flex-col gap-3">
          {services.map((s) => (
            <Card key={s.id} className="flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <Link to={`/services/${s.id}`} className="text-sm font-medium text-[#EAECEF] hover:text-[#F0B90B] no-underline">
                  {s.title}
                </Link>
                <div className="text-xs text-[#848E9C] mt-0.5">
                  {s.price_type === 'negotiable' ? '面议' : `¥${s.price?.toFixed(2)}`} · 浏览 {s.view_count}
                </div>
              </div>
              <span className={`text-sm ${s.status === 'available' ? 'text-[#0ECB81]' : 'text-[#848E9C]'}`}>
                {s.status === 'available' ? '可预约' : s.status}
              </span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
