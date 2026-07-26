import type { IPageQuery } from '@/api/types';

// 查询条件
export type VectorStoreQuery = IPageQuery & {
  content?: string;
  metadata?: string;
};

export type VectorStoreRow = {
  id?: string;
  content?: string;
  metadata?: string;
  createTime?: string;
};