export interface User {
  id: string;
  email: string;
  nickname: string;
  avatar: string | null;
  school: string;
  role_tag: 'student' | 'staff' | 'alumni';
  bio: string | null;
  contact?: string | null;
  credit_score: number;
  email_verified: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  seller_id: string;
  seller_name: string;
  seller_avatar: string | null;
  category: string;
  title: string;
  description: string;
  price: number;
  original_price: number | null;
  condition: string;
  trade_methods: string[];
  has_escrow: boolean;
  status: string;
  images: string[];
  view_count: number;
  created_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}
