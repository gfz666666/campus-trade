import client from './client';
import type { PaginatedResponse } from '../types';

export interface ServiceItem {
  id: string;
  provider_id: string;
  provider_name: string;
  provider_avatar: string | null;
  category: string;
  title: string;
  description: string;
  price_type: string;
  price: number | null;
  available_hours: string;
  trade_methods: string[];
  has_escrow: boolean;
  status: string;
  view_count: number;
  created_at: string;
}

export async function getServices(params: Record<string, any>): Promise<PaginatedResponse<ServiceItem>> {
  const res = await client.get('/services', { params });
  return res.data;
}

export async function getService(id: string): Promise<ServiceItem> {
  const res = await client.get(`/services/${id}`);
  return res.data;
}

export async function createService(data: any) {
  const res = await client.post('/services', data);
  return res.data;
}
