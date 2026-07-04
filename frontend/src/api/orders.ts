import client from './client';

export async function createOrder(productId: string, hasEscrow: boolean = false) {
  const res = await client.post('/orders', { product_id: productId, has_escrow: hasEscrow });
  return res.data;
}

export async function confirmOrder(orderId: string) {
  const res = await client.post(`/orders/${orderId}/confirm`);
  return res.data;
}

export async function completeOrder(orderId: string) {
  const res = await client.post(`/orders/${orderId}/complete`);
  return res.data;
}

export async function cancelOrder(orderId: string) {
  const res = await client.post(`/orders/${orderId}/cancel`);
  return res.data;
}

export async function getMyOrders(role: string = 'buyer') {
  const res = await client.get('/orders', { params: { role } });
  return res.data;
}
