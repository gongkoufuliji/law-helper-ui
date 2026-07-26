import type { IPageQuery } from '@/api/types';

// 查询条件
export type CaseQuery = IPageQuery & {
  caseName?: string;
  client?: string;
};

export type CaseRow = {
  id?: number;
  caseName?: string;
  client?: string;
  createTime?: string;
  fileName?: string;
  status?: number;
  amount?: number;
  materialCount?: number;
  description?: string;
  defendant?: string;
};

export type CaseFile = {
  files?: File[];
};

export type CaseReason = {
  id?: number;
  caseId?: number;
  similarity?: string;
  description?: string;
  createTime?: string;
  keywords?: string;
};

export type CaseSearch = {
  id?: number;
  caseId?: number;
  keywords?: string;
  createTime?: string;
  similarity?: string;
  content?: string;
};

export type LegalBasic = {
  id?: number;
  caseId?: number;
  content?: string;
  createTime?: string;
};

export type DisputedIssue = {
  id?: number;
  caseId?: number;
  description?: string;
};

export type CaseView = {
  aCase?: CaseRow;
  caseReasons?: CaseReason[];
  caseSearches?: CaseSearch[];
  legalBasics?: LegalBasic[];
  disputedIssues?: DisputedIssue[];
};