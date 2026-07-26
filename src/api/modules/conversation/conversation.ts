import { adminHttp } from '@/api/client';
import type { IPage } from '@/api/types';
import type { ConversationQuery, ConversationRow } from '@/api/types/conversation/conversation';

export const getConversationListApi = (params: ConversationQuery) => {
  return adminHttp.get<ConversationRow[]>(`/conversation/list`, params);
};


export const createConversationApi = (params: ConversationRow) => {
  return adminHttp.post(`/conversation`, params);
};

export const deleteConversationApi = ( id: number ) => {
  return adminHttp.delete(`/conversation/${id}`);
};

export const updateConversationApi = (params: ConversationRow) => {
  return adminHttp.put(`/conversation`, params);
};