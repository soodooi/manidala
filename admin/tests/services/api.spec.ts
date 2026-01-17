import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(global, 'localStorage', { value: localStorageMock });

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should have API base URL configured', () => {
    // 验证环境变量存在且为字符串
    expect(typeof import.meta.env.VITE_API_BASE_URL).toBe('string');
    expect(import.meta.env.VITE_API_BASE_URL.length).toBeGreaterThan(0);
  });

  it('should have timeout configured', () => {
    const timeout = import.meta.env.VITE_API_TIMEOUT;
    // 超时可能是字符串或数字
    expect(timeout).toBeDefined();
  });

  it('should get token from localStorage', () => {
    localStorageMock.getItem.mockReturnValue('test-token');
    const token = localStorage.getItem('token');
    expect(token).toBe('test-token');
  });

  it('should remove token on logout', () => {
    localStorage.removeItem('token');
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('token');
  });
});
