import { adminHttp } from '@/api/client';
import type { IPage } from '@/api/types';
import type { CaseQuery, CaseRow, CaseFile, CaseView } from '@/api/types/case/case';

export const getCaseListApi = (params: CaseQuery) => {
  return adminHttp.get<IPage<CaseRow>>(`/case`, params);
};

export const createCaseApi = (params: CaseFile) => {
  const formData = new FormData();
  params.files?.forEach(file => {
    formData.append('files', file);
  });
  return adminHttp.upload<CaseView>(`/case`, formData);
};

export const getCaseDetailApi = (id: number) => {
  return adminHttp.get<CaseView>(`/case/${id}`);
};

export const updateCaseApi = (params: CaseRow) => {
  return adminHttp.put(`/case`, params);
}

export const reanalyzeCaseApi = (id: number) => {
  return adminHttp.post<CaseView>(`/case/reanalyze/${id}`);
};