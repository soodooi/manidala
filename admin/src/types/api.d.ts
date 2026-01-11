// API 响应基础类型
export interface ApiResponse<T> {
  success: boolean;
  code?: number;
  message?: string;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
  errors?: Record<string, string[]>;
}

// 分页响应类型
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// 错误响应类型
export interface ApiError {
  success: false;
  code: number;
  message: string;
  errors?: Record<string, string[]>;
}

// 查询参数基础类型
export interface QueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
