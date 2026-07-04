import client from './client';

export async function createConversation(productId: string) {
  const res = await client.post('/messages/conversations', null, { params: { product_id: productId } });
  return res.data;
}

export async function getConversations() {
  const res = await client.get('/messages/conversations');
  return res.data;
}

export async function getMessages(convId: string) {
  const res = await client.get(`/messages/conversations/${convId}`);
  return res.data;
}
