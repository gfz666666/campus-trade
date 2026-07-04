import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Card } from '../components/ui/Card';

const menuItems = [
  { to: '/me/products', label: '我的商品', icon: '📦', desc: '管理发布的二手物品' },
  { to: '/me/orders', label: '我的订单', icon: '📋', desc: '查看购买和售出订单' },
  { to: '/me/favorites', label: '我的收藏', icon: '⭐', desc: '收藏的商品和服务' },
  { to: '/me/wallet', label: '我的钱包', icon: '💰', desc: '余额和交易记录' },
];

export function MyCenter() {
  const { user } = useAuthStore();

  return (
    <div className="max-w-3xl mx-auto">
      {/* 用户信息卡 */}
      <Card className="mb-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-[#2B3139] flex items-center justify-center text-3xl">
          {user?.avatar ? <img src={user.avatar} className="w-full h-full rounded-full object-cover" /> : '👤'}
        </div>
        <div>
          <h1 className="text-lg font-bold text-[#EAECEF]">{user?.nickname || '用户'}</h1>
          <div className="text-sm text-[#848E9C] mt-0.5">
            {user?.school} · {user?.role_tag === 'student' ? '学生' : user?.role_tag === 'staff' ? '教职工' : '校友'}
          </div>
          <div className="text-xs text-[#848E9C] mt-0.5">信用分: {user?.credit_score || 100}</div>
        </div>
      </Card>

      {/* 功能入口 */}
      <div className="grid grid-cols-2 gap-3">
        {menuItems.map(({ to, label, icon, desc }) => (
          <Link key={to} to={to} className="no-underline">
            <Card className="hover:border-[#F0B90B] transition-colors h-full">
              <div className="text-2xl mb-2">{icon}</div>
              <div className="text-sm font-medium text-[#EAECEF]">{label}</div>
              <div className="text-xs text-[#848E9C] mt-1">{desc}</div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
