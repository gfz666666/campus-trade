import { Link } from 'react-router-dom';
import { Card } from '../ui/Card';
import type { ServiceItem } from '../../api/services';

const categoryLabels: Record<string, string> = {
  tutoring: '📖 学业辅导',
  errand: '🏃 跑腿代办',
  tech: '💻 技术帮助',
  life: '🔧 生活服务',
  other: '📌 其他',
};

export function ServiceCard({ service }: { service: ServiceItem }) {
  return (
    <Link to={`/services/${service.id}`}>
      <Card className="hover:border-[#F0B90B] transition-colors group h-full flex flex-col">
        <h3 className="text-sm font-medium text-[#EAECEF] line-clamp-2 mb-2 group-hover:text-[#F0B90B] transition-colors">
          {service.title}
        </h3>
        <p className="text-xs text-[#848E9C] line-clamp-2 mb-3 flex-1">{service.description}</p>
        <div className="flex items-center justify-between mt-auto">
          <span className="text-[#0ECB81] font-bold text-sm">
            {service.price_type === 'negotiable' ? '面议' : `¥${service.price?.toFixed(2) || '0.00'}`}
          </span>
          <span className="text-xs text-[#848E9C]">
            {categoryLabels[service.category] || service.category}
          </span>
        </div>
      </Card>
    </Link>
  );
}
