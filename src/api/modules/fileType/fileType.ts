import type { FileTypeQuery, FileTypeRow } from '@/api/types/fileType/fileType';
import { adminHttp } from '@/api/client';
import type { IPage } from '@/api/types';

export const getFileTypePageApi = (params: FileTypeQuery) => {
  return adminHttp.get<IPage<FileTypeRow>>('/law/file/type', params);
};

export const createFileTypeApi = (params: FileTypeRow) => {
  return adminHttp.post('/law/file/type', params);
};

export const deleteFileTypeApi = (params: { ids: (string | number)[] }) => {
  return adminHttp.delete(`/law/file/type`, params);

};

export const updateFileTypeApi = (params: FileTypeRow) => {
  return adminHttp.put('/law/file/type', params);
};

export const getFileTypeListApi = () => {
  return adminHttp.get<FileTypeRow[]>('/law/file/type/list');
};