import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { APIRequestContext, BrowserContextOptions } from '@playwright/test';
import type { NewUser } from '../data/test-data';
import { ToolshopApi } from './toolshop-api';

const USER_FILE = '.auth/user.json';
const TOKEN_FILE = '.auth/token.json';
const MIN_LIFETIME_MS = 150_000;

export const TOKEN_KEY = 'auth-token';

type StorageState = Exclude<BrowserContextOptions['storageState'], string | undefined>;

export function saveSharedUser(user: NewUser, token: string): void {
  mkdirSync('.auth', { recursive: true });
  writeFileSync(USER_FILE, JSON.stringify(user));
  writeFileSync(TOKEN_FILE, JSON.stringify({ token }));
}

export function readSharedUser(): NewUser {
  return JSON.parse(readFileSync(USER_FILE, 'utf8')) as NewUser;
}

function expiresAt(token: string): number {
  const payload = Buffer.from(token.split('.')[1], 'base64url').toString();
  return (JSON.parse(payload) as { exp: number }).exp * 1000;
}

/** Token của Toolshop chỉ sống 5 phút nên phải xin lại khi sắp hết hạn. */
export async function sharedStorageState(request: APIRequestContext, origin: string): Promise<StorageState> {
  let { token } = JSON.parse(readFileSync(TOKEN_FILE, 'utf8')) as { token: string };
  if (expiresAt(token) - Date.now() < MIN_LIFETIME_MS) {
    const user = readSharedUser();
    token = await new ToolshopApi(request).login(user.email, user.password);
    writeFileSync(TOKEN_FILE, JSON.stringify({ token }));
  }
  return { cookies: [], origins: [{ origin, localStorage: [{ name: TOKEN_KEY, value: token }] }] };
}
