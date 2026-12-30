import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { NewUser } from '../data/test-data';
import { totpCode } from './totp';

/** Phải cùng môi trường với BASE_URL trong playwright.config.ts. */
const API_URL = process.env.API_URL ?? 'https://api.practicesoftwaretesting.com';

interface Product {
  id: string;
  name: string;
}

/** Dùng để chuẩn bị tiền điều kiện (tài khoản, giỏ hàng), không dùng để kiểm tra. */
export class ToolshopApi {
  constructor(private readonly request: APIRequestContext) {}

  async register(user: NewUser): Promise<void> {
    const { address } = user;
    await this.post('/users/register', {
      first_name: user.firstName,
      last_name: user.lastName,
      dob: user.dob,
      phone: user.phone,
      email: user.email,
      password: user.password,
      address: {
        street: address.street,
        city: address.city,
        state: address.state,
        country: address.country,
        postal_code: address.postalCode,
      },
    });
  }

  async login(email: string, password: string): Promise<string> {
    const body = await this.post<{ access_token: string }>('/users/login', { email, password });
    return body.access_token;
  }

  async enableTotp(user: NewUser): Promise<string> {
    const token = await this.login(user.email, user.password);
    const { secret } = await this.post<{ secret: string }>('/totp/setup', {}, token);
    await this.post('/totp/verify', { access_token: token, totp: totpCode(secret) }, token);
    return secret;
  }

  async findProductId(name: string): Promise<string> {
    for (let page = 1, lastPage = 1; page <= lastPage; page++) {
      const response = await this.request.get(`${API_URL}/products/search`, { params: { q: name.split(' ')[0], page } });
      const body = await this.parse<{ data: Product[]; last_page: number }>(response);
      const product = body.data.find((item) => item.name === name);
      if (product) return product.id;
      lastPage = body.last_page;
    }
    throw new Error(`Không tìm thấy sản phẩm "${name}"`);
  }

  async createCart(
    items: { name: string; quantity: number }[],
    location?: { latitude: number; longitude: number },
  ): Promise<string> {
    const geo = location ? { lat: location.latitude, lng: location.longitude } : {};
    const { id } = await this.post<{ id: string }>('/carts', geo);
    for (const { name, quantity } of items) {
      await this.post(`/carts/${id}`, { product_id: await this.findProductId(name), quantity });
    }
    return id;
  }

  private async post<T>(path: string, data: object, token?: string): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return this.parse<T>(await this.request.post(`${API_URL}${path}`, { data, headers }));
  }

  private async parse<T>(response: APIResponse): Promise<T> {
    if (!response.ok()) {
      throw new Error(`${response.url()} trả về ${response.status()}: ${await response.text()}`);
    }
    return (await response.json()) as T;
  }
}
