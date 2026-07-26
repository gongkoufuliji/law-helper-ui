import type { IPageQuery } from '@/api/types';

// 查询条件
export type ConversationQuery = IPageQuery & {
  title?: string;
};

export type ConversationRow = {
  id?: number;
  title?: string;
  createTime?: string;
  conversationId?: string;
};