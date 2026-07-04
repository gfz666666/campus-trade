import client from './client';

export async function toggleFavorite(targetType: string, targetId: string) {
  const res = await client.post('/favorites/toggle', null, { params: { target_type: targetType, target_id: targetId } });
  return res.data;
}

export async function getFavorites(targetType?: string) {
  const res = await client.get('/favorites', { params: { target_type: targetType } });
  return res.data;
}

export async function checkFavorite(targetType: string, targetId: string) {
  const res = await client.get('/favorites/check', { params: { target_type: targetType, target_id: targetId } });
  return res.data;
}
