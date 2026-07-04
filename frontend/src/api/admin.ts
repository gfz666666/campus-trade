import client from './client';

export async function getDashboard() {
  const res = await client.get('/admin/dashboard');
  return res.data;
}

export async function getUsers(page = 1) {
  const res = await client.get('/admin/users', { params: { page } });
  return res.data;
}

export async function toggleFreezeUser(userId: string) {
  const res = await client.post(`/admin/users/${userId}/freeze`);
  return res.data;
}

export async function getAdminProducts(page = 1) {
  const res = await client.get('/admin/products', { params: { page } });
  return res.data;
}

export async function deleteProduct(productId: string) {
  const res = await client.delete(`/admin/products/${productId}`);
  return res.data;
}
