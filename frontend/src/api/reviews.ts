import client from './client';

export async function createReview(data: any) {
  const res = await client.post('/reviews', data);
  return res.data;
}

export async function getUserReviews(userId: string) {
  const res = await client.get(`/reviews/user/${userId}`);
  return res.data;
}
