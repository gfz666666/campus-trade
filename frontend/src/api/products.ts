import client from './client';
import type { Product, PaginatedResponse } from '../types';

export async function getProducts(
  params: Record<string, any>
): Promise<PaginatedResponse<Product>> {
  const res = await client.get('/products', { params });
  return res.data;
}

export async function getProduct(id: string): Promise<Product> {
  const res = await client.get(`/products/${id}`);
  return res.data;
}

export async function createProduct(data: any) {
  const res = await client.post('/products', data);
  return res.data;
}
