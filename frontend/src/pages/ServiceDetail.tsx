import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getService } from '../api/services';
import type { ServiceItem } from '../api/services';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';

const categoryLabels: Record<string, string> = {
  tutoring: '学业辅导', errand: '跑腿代办', tech: '技术帮助', life: '生活服务', other: '其他',
};

export function ServiceDetail() {
  const { id } = useParams<{ id: string }>();
  const [service, setService] = useState<ServiceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    if (!id) return;
    getService(id).then(setService).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-center py-20 text-[#848E9C]">加载中...</div>;
  if (!service) return <div className="text-center py-20 text-[#848E9C]">服务不存在</div>;

  const isOwner = user?.id === service.provider_id;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs bg-[#2B3139] text-[#848E9C] px-2 py-0.5 rounded">
          {categoryLabels[service.category] || service.category}
        </span>
        <span className="text-xs bg-[#2B3139] text-[#848E9C] px-2 py-0.5 rounded">
          {service.price_type === 'negotiable' ? '面议' : '一口价'}
        </span>
        {service.has_escrow && (
          <span className="text-xs bg-[#0ECB81]/10 text-[#0ECB81] px-2 py-0.5 rounded">担保交易</span>
        )}
      </div>

      <h1 className="text-xl font-bold text-[#EAECEF] mb-4">{service.title}</h1>

      <div className="text-2xl font-bold text-[#0ECB81] mb-4">
        {service.price_type === 'negotiable' ? '价格面议' : `¥${service.price?.toFixed(2)}`}
      </div>

      <Card className="mb-4">
        <h3 className="text-sm font-medium text-[#EAECEF] mb-2">服务描述</h3>
        <p className="text-sm text-[#848E9C] whitespace-pre-wrap">{service.description}</p>
      </Card>

      {service.available_hours && (
        <Card className="mb-4">
          <h3 className="text-sm font-medium text-[#EAECEF] mb-2">可服务时间</h3>
          <p className="text-sm text-[#848E9C]">{service.available_hours}</p>
        </Card>
      )}

      <div className="flex items-center gap-2 text-xs text-[#848E9C] mb-4">
        <span>浏览 {service.view_count}</span>
        <span>·</span>
        <span>{new Date(service.created_at).toLocaleDateString()}</span>
      </div>

      <Link
        to={`/profile/${service.provider_id}`}
        className="flex items-center gap-3 mb-6 p-3 bg-[#1E2329] rounded-lg hover:bg-[#2B3139] transition-colors no-underline"
      >
        <div className="w-10 h-10 rounded-full bg-[#2B3139] flex items-center justify-center text-lg">
          {service.provider_avatar ? <img src={service.provider_avatar} className="w-full h-full rounded-full object-cover" /> : '👤'}
        </div>
        <div>
          <div className="text-sm text-[#EAECEF]">{service.provider_name}</div>
          <div className="text-xs text-[#848E9C]">服务提供者</div>
        </div>
      </Link>

      {isAuthenticated && !isOwner && (
        <Link to={`/messages?service_id=${service.id}`}>
          <Button className="w-full">联系TA</Button>
        </Link>
      )}
      {!isAuthenticated && (
        <Link to="/login"><Button className="w-full">登录后联系</Button></Link>
      )}
    </div>
  );
}
