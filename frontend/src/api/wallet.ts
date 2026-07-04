import client from './client';

export async function getWallet() {
  const res = await client.get('/wallet');
  return res.data;
}

export async function recharge(amount: number) {
  const res = await client.post('/wallet/recharge', null, { params: { amount } });
  return res.data;
}

export async function getTransactions(limit: number = 50) {
  const res = await client.get('/wallet/transactions', { params: { limit } });
  return res.data;
}
