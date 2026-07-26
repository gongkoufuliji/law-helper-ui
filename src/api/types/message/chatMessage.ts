import type { IPageQuery } from '@/api/types';

export type ChatMessageQuery = IPageQuery & {
  conversationId?: string;
};

export type ChatMessageRow = {
  id?: number;
  conversationId?: string;
  message?: string;
  answerType?: 1 | 2;
  createTime?: string;
  updateTime?: string;
  files?: File[];
};
