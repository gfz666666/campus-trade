import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { Layout } from './components/layout/Layout';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ProductList } from './pages/ProductList';
import { ProductDetail } from './pages/ProductDetail';
import { Messages } from './pages/Messages';
import { Chat } from './pages/Chat';
import { MyCenter } from './pages/MyCenter';
import { MyProducts } from './pages/MyProducts';
import { MyOrders } from './pages/MyOrders';
import { ServiceList } from './pages/ServiceList';
import { ServiceDetail } from './pages/ServiceDetail';
import { MyServices } from './pages/MyServices';
import { MyWallet } from './pages/MyWallet';
import { MyFavorites } from './pages/MyFavorites';
import { Notifications } from './pages/Notifications';
import { Settings } from './pages/Settings';
import { AdminLayout } from './pages/admin/AdminLayout';
import { Dashboard } from './pages/admin/Dashboard';
import { UserManagement } from './pages/admin/UserManagement';
import { ContentManagement } from './pages/admin/ContentManagement';
import { useAuthStore } from './store/authStore';

export default function App() {
  const fetchUser = useAuthStore((s) => s.fetchUser);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/products" element={<ProductList />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/services" element={<ServiceList />} />
          <Route path="/services/:id" element={<ServiceDetail />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/messages/:id" element={<Chat />} />
          <Route path="/me" element={<MyCenter />} />
          <Route path="/me/settings" element={<Settings />} />
          <Route path="/me/products" element={<MyProducts />} />
          <Route path="/me/orders" element={<MyOrders />} />
          <Route path="/me/services" element={<MyServices />} />
          <Route path="/me/wallet" element={<MyWallet />} />
          <Route path="/me/favorites" element={<MyFavorites />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/users" element={<UserManagement />} />
            <Route path="/admin/products" element={<ContentManagement />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
