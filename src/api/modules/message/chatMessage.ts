import { adminHttp } from '@/api/client';

import type { ChatMessageRow, ChatMessageQuery } from '@/api/types/message/chatMessage';


export const createChatMessageApi = (params: {
  message: string;
  conversationId: string;
  files?: File[];
}) => {
  // 使用 FormData 支持文件上传
  const formData = new FormData();
  formData.append('message', params.message);
  formData.append('conversationId', params.conversationId);
  
  // 如果有文件，添加到 formData
  if (params.files && params.files.length > 0) {
    params.files.forEach(file => {
      formData.append('files', file);
    });
  }
  
  return adminHttp.post(`/chat-message/send`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

export const getChatMessageListApi = (params: ChatMessageQuery) => {
    return adminHttp.get<ChatMessageRow[]>(`/chat-message/list`, params);
}
