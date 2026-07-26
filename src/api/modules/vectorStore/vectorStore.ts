import { adminHttp } from '@/api/client';
import type { IPage } from '@/api/types';
import type { VectorStoreQuery, VectorStoreRow } from '@/api/types/vectorStore/vectorStore';

export const getVectorStoreListApi = (params: VectorStoreQuery) => {
  return adminHttp.get<IPage<VectorStoreRow>>(`/vector-store`, params);
};

export const removeVectorStoreApi = (params: { id: string[] }) => {
  return adminHttp.delete(`/vector-store`, params);
};


// 上传文件接口
export const uploadFileApi = (params: FormData) => {
  return adminHttp.upload(`/vector-store`, params);
};