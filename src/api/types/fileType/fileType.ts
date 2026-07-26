import type { IPageQuery } from '@/api/types';

export type FileTypeQuery = IPageQuery & {
  name?: string;
};

export type FileTypeRow = {
  id?: number;
  name?: string;
  createTime?: string;
};