import { Outlet, NavLink } from 'react-router-dom';

const tabs = [
  { to: '/admin', label: '📊 数据看板', end: true },
  { to: '/admin/users', label: '👥 用户管理' },
  { to: '/admin/products', label: '📦 内容管理' },
];

export function AdminLayout() {
  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex gap-2 mb-6">
        {tabs.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `px-4 py-2 rounded-lg text-sm no-underline transition-colors ${
                isActive ? 'bg-[#F0B90B] text-black' : 'bg-[#2B3139] text-[#848E9C] hover:bg-[#3B434D]'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </div>
      <Outlet />
    </div>
  );
}
