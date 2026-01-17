import { config } from '@vue/test-utils';
import { vi } from 'vitest';

// Mock Icon component globally
config.global.stubs = {
  Icon: {
    template: '<span class="icon-stub" />',
    props: ['name', 'size', 'color'],
  },
};

// Mock window.location
Object.defineProperty(window, 'location', {
  value: {
    href: '',
    pathname: '/',
    search: '',
    hash: '',
  },
  writable: true,
});

// Mock localStorage
const localStorageMock = {
  store: {} as Record<string, string>,
  getItem(key: string) {
    return this.store[key] || null;
  },
  setItem(key: string, value: string) {
    this.store[key] = value;
  },
  removeItem(key: string) {
    delete this.store[key];
  },
  clear() {
    this.store = {};
  },
};

Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
});

// Mock import.meta.env
vi.stubGlobal('import', {
  meta: {
    env: {
      VITE_API_BASE_URL: 'https://api.test.com',
      VITE_API_TIMEOUT: '30000',
      VITE_SKIP_AUTH: 'true',
      VITE_ENABLE_MOCK: 'false',
      DEV: true,
      PROD: false,
    },
  },
});
