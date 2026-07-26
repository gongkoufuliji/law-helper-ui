<template>
  <div class="case-workbench">
    <header class="page-header">
      <div>
        <span class="eyebrow">律师案件智能分析</span>
        <h1>上传案件列表与案件办理辅助</h1>
      </div>
      <div class="header-stats">
        <div>
          <span>已上传案件</span>
          <strong>{{ caseTotal }}</strong>
        </div>
        <div>
          <span>待生成报告</span>
          <strong>{{ pendingReportCount }}</strong>
        </div>
      </div>
    </header>

    <main class="workbench-body">
      <section class="case-list-panel">
        <div class="panel-title">
          <el-icon><Files /></el-icon>
          <span>律师上传的案子信息</span>
        </div>

        <div class="upload-card">
          <el-upload
            v-model:file-list="caseUploadFiles"
            :auto-upload="false"
            :show-file-list="false"
            :limit="1"
            :before-upload="beforeCaseUpload"
            :on-change="handleCaseFileChange"
            :on-exceed="handleCaseFileExceed"
            accept=".zip,.rar,.7z"
          >
            <el-button type="primary" :icon="UploadFilled" :loading="caseUploading">上传案件材料</el-button>
          </el-upload>
          <span>支持合同、证据清单、起诉状的压缩包，文件不超过 {{ maxCaseFileSizeMb }}MB</span>
        </div>

        <div class="search-box">
          <el-input v-model="keyword" :prefix-icon="Search" placeholder="搜索案件名称、委托人或案由" clearable />
        </div>

        <div ref="caseListRef" class="case-list" @scroll="handleCaseListScroll">
          <button
            v-for="item in pagedCases"
            :key="item.id"
            class="case-row"
            :class="{ active: selectedCaseId === item.id }"
            type="button"
            @click="selectCase(item)"
          >
            <div class="row-main">
              <strong>{{ item.caseName }}</strong>
              <span>{{ item.client }} · {{ item.uploadTime }}</span>
            </div>
            <div class="row-meta">
              <el-tag size="small" :type="item.statusType" effect="light">{{ item.statusText }}</el-tag>
              <span>{{ item.fileName }}</span>
            </div>
          </button>

          <el-empty v-if="!caseListLoading && pagedCases.length === 0" description="暂无匹配案件" :image-size="90" />
          <div v-else class="case-list-footer" :class="{ loading: caseListLoading, complete: !hasMoreCases }">
            {{ caseListLoadText }}
          </div>
        </div>
      </section>

      <section v-loading="caseDetailLoading" class="case-detail-panel">
        <div class="detail-header">
          <div>
            <span class="eyebrow">案件详情</span>
            <h2>{{ detailDisplay.caseName }}</h2>
            <p>{{ detailDisplay.description }}</p>
          </div>
          <div class="detail-header-actions">
            <el-button :icon="View" type="primary"  @click="scrollToReport">查看报告</el-button>
            <el-button :icon="Refresh" type="primary" @click="regenerateReport">重新生成</el-button>
          </div>
          
        </div>

        <div class="case-summary-grid">
          <article>
            <span>委托人</span>
            <strong>{{ detailDisplay.client }}</strong>
          </article>
          <article>
            <span>被告人</span>
            <strong>{{ detailDisplay.defendant }}</strong>
          </article>
          <article>
            <span>涉案金额</span>
            <strong>{{ detailDisplay.amountText }}</strong>
          </article>
          <article>
            <span>材料数量</span>
            <strong>{{ detailDisplay.materialCount }} 份</strong>
          </article>
          <article>
            <span>上传时间</span>
            <strong>{{ detailDisplay.uploadTime }}</strong>
          </article>
        </div>

        <div class="analysis-grid">
          <section class="analysis-card cause-card">
            <div class="section-title">
              <el-icon><DataAnalysis /></el-icon>
              <span>案由智能识别</span>
            </div>

            <div class="cause-result">
              <div>
                <span>基于案情描述自动识别</span>
                <strong>{{ causeAnalysis.cause }}</strong>
              </div>
              <b>{{ causeAnalysis.confidence }}%</b>
            </div>

            <div class="keyword-tags">
              <el-tag v-for="word in causeAnalysis.keywords" :key="word" size="small" type="primary" effect="plain">
                {{ word }}
              </el-tag>
            </div>

            <p>{{ causeAnalysis.reason }}</p>
          </section>

          <section class="analysis-card">
            <div class="section-title">
              <el-icon><Collection /></el-icon>
              <span>相关案例检索</span>
            </div>

            <div v-if="relatedCases.length" class="similar-case-list">
              <article v-for="caseItem in relatedCases" :key="caseItem.id" class="similar-case">
                <div>
                  <strong>{{ caseItem.title }}</strong>
                </div>
                <b>{{ caseItem.match }}%</b>
              </article>
            </div>
            <el-empty v-else description="等待材料解析后检索相似案例" :image-size="76" />
          </section>
        </div>

        <section class="analysis-card basis-card">
          <div class="section-title">
            <el-icon><Tickets /></el-icon>
            <span>法律依据检索</span>
          </div>

          <div v-if="legalBasis.length" class="basis-list">
            <article v-for="basis in legalBasis" :key="basis.id">
              <p>{{ basis.content }}</p>
            </article>
          </div>
          <el-empty v-else description="等待案由确认后匹配法律依据" :image-size="76" />
        </section>

        <!-- 争议焦点 -->
        <section class="analysis-card basis-card">
          <div class="section-title">
            <el-icon><Reading /></el-icon>
            <span>争议焦点</span>
          </div>
          <div v-if="disputedIssues.length"  class="basis-list">
            <article v-for="issue in disputedIssues" :key="issue.id">
              <p>{{ issue.description }}</p>
            </article>
          </div>
        </section>

        <section ref="reportSectionRef" class="analysis-card report-card">
          <div class="section-title">
            <el-icon><Memo /></el-icon>
            <span>分析报告生成</span>
          </div>

          <div class="report-content">
            <div>
              <strong>{{ detailDisplay.caseName }}分析报告</strong>
              <p>自动汇总案由识别、相似案例、法律依据，生成可下载的 PDF 案件分析报告。</p>
            </div>
            <div class="report-actions">
              <el-button type="primary" :icon="DocumentChecked" :loading="reportGenerating" @click="generateReport">
                生成分析报告
              </el-button>
              <el-button :icon="Download" :loading="reportDownloading" :disabled="!reportReady" @click="downloadReport">
                下载 PDF
              </el-button>
            </div>
          </div>

          <div class="report-status" :class="{ ready: reportReady }">
            <el-icon><CircleCheck /></el-icon>
            <span>{{ reportReady ? '报告已生成，可下载使用' : '等待生成报告' }}</span>
          </div>
        </section>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { ElMessage, type UploadFile, type UploadRawFile, type UploadUserFile } from 'element-plus';
import type { CaseQuery, CaseRow, CaseView } from '@/api/types/case/case';
import { getCaseListApi, createCaseApi, getCaseDetailApi, updateCaseApi, reanalyzeCaseApi } from '@/api/modules/case/case';
import {
  CircleCheck,
  Collection,
  DataAnalysis,
  DocumentChecked,
  Download,
  Files,
  Memo,
  Search,
  Tickets,
  UploadFilled,
  View,
  Refresh,
  Reading
} from '@element-plus/icons-vue';

defineOptions({
  name: 'CaseAnalyse'
});

type TagType = 'primary' | 'success' | 'info' | 'warning' | 'danger';

type CaseListItem = Omit<CaseRow, 'id' | 'caseName' | 'client' | 'fileName' | 'materialCount' | 'description'> & {
  id: number;
  caseName: string;
  client: string;
  uploadTime: string;
  fileName: string;
  statusText: string;
  statusType: TagType;
  amountText: string;
  materialCount: number;
  description: string;
};

const CASE_STATUS_REPORT_READY = 2;
const casePageSize = 10;
const keyword = ref('');
const uploadedCases = ref<CaseListItem[]>([]);
const caseTotal = ref(0);
const caseListLoaded = ref(false);
const caseUploadFiles = ref<UploadUserFile[]>([]);
const caseListRef = ref<HTMLElement>();
const currentCasePage = ref(1);
const caseListLoading = ref(false);
const caseUploading = ref(false);
const selectedCaseId = ref(0);
const caseDetail = ref<CaseView>(createEmptyCaseView());
const caseDetailLoading = ref(false);
const reportGenerating = ref(false);
const reportDownloading = ref(false);
const reportReady = ref(false);
const reportSectionRef = ref<HTMLElement>();

const maxCaseFileSizeMb = 20;
const maxCaseFileSize = maxCaseFileSizeMb * 1024 * 1024;
const supportedCaseFileExtensions = ['zip', 'rar', '7z'];

const pendingReportCount = computed(() => uploadedCases.value.filter(item => !isCaseReportReady(item.status)).length);

const pagedCases = computed(() => uploadedCases.value);

const hasMoreCases = computed(() => uploadedCases.value.length < caseTotal.value);

const caseListLoadText = computed(() => {
  if (caseListLoading.value && uploadedCases.value.length === 0) return '正在加载案件列表...';
  if (caseListLoading.value) return '正在加载下一页...';
  if (hasMoreCases.value)
    return `向下滚动加载更多（${uploadedCases.value.length}/${caseTotal.value}，每页 ${casePageSize} 条）`;
  return caseListLoaded.value ? `已加载全部 ${caseTotal.value} 条案件` : '准备加载案件列表';
});

const detailDisplay = computed(() => {
  const row = caseDetail.value.aCase;
  return {
    caseName: row?.caseName || '暂无案件',
    description: row?.description || '暂无案情描述',
    client: row?.client || row?.defendant || '待确认委托人',
    amountText: formatCaseAmount(row?.amount),
    materialCount: row?.materialCount ?? 0,
    uploadTime: formatCaseTime(row?.createTime),
    fileName: row?.fileName || '暂无材料文件',
    defendant: row?.defendant || '待确认被告人'
  };
});

const causeAnalysis = computed(() => {
  const reason = caseDetail.value.caseReasons?.[0];
  if (!reason) {
    return {
      cause: '待智能识别',
      confidence: 0,
      keywords: [] as string[],
      reason: '等待材料解析后识别案由'
    };
  }

  const keywords = parseKeywords(reason.keywords);
  return {
    cause: keywords[0] || '待智能识别',
    confidence: parseSimilarity(reason.similarity),
    keywords: keywords.length ? keywords : ['材料解析中'],
    reason: reason.description || '暂无识别说明'
  };
});

const relatedCases = computed(() =>
  (caseDetail.value.caseSearches ?? []).map((item, index) => ({
    id: item.id ?? index,
    title: item.content || item.keywords || '相关案例',
    subtitle: item.content && item.keywords ? item.keywords : '',
    match: parseSimilarity(item.similarity)
  }))
);

const legalBasis = computed(() =>
  (caseDetail.value.legalBasics ?? []).map((item, index) => ({
    id: item.id ?? index,
    content: item.content || '暂无法律依据内容'
  }))
);

const disputedIssues = computed(() =>
  (caseDetail.value.disputedIssues ?? []).map((item, index) => ({
    id: item.id ?? index,
    description: item.description || '暂无争议事项内容'
  }))
);

let caseListRequestId = 0;
let caseDetailRequestId = 0;
let caseSearchTimer: number | undefined;
let suppressKeywordSearch = false;

function createEmptyCaseView(): CaseView {
  return {
    aCase: {
      id: 0,
      caseName: '暂无案件',
      client: '暂无',
      createTime: '-',
      fileName: '暂无材料文件',
      status: 0,
      materialCount: 0,
      description: '暂无案情描述'
    },
    caseReasons: [],
    caseSearches: [],
    legalBasics: [],
    disputedIssues: []
  };
}

function parseKeywords(value?: string): string[] {
  if (!value?.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.map(String).filter(Boolean);
    }
  } catch {
    
  }
  return value
    .split(/[,，、;；\s]+/)
    .map(item => item.trim())
    .filter(Boolean);
}

function parseSimilarity(value?: string) {
  if (!value) return 0;
  const num = Number.parseFloat(value.replace('%', ''));
  return Number.isNaN(num) ? 0 : num * 100;
}

function createEmptyCase(): CaseListItem {
  return normalizeCaseRow({
    id: 0,
    caseName: '暂无案件',
    client: '暂无',
    createTime: '-',
    fileName: '暂无材料文件',
    status: 0,
    materialCount: 0,
    description: '暂无案情描述'
  });
}

function normalizeCaseRow(row: CaseRow, index = 0): CaseListItem {
  const status = row.status ?? 0;
  const statusMeta = getCaseStatusMeta(status);

  return {
    ...row,
    id: row.id ?? Date.now() + index,
    caseName: row.caseName || '未命名案件',
    client: row.client || row.defendant || '待确认委托人',
    uploadTime: row.createTime || '--',
    fileName: row.fileName || '暂无材料文件',
    status,
    statusText: statusMeta.text,
    statusType: statusMeta.type,
    amountText: formatCaseAmount(row.amount),
    materialCount: row.materialCount ?? 0,
    description: row.description || '暂无案情描述'
  };
}

function getCaseStatusMeta(status?: number): { text: string; type: TagType } {
  switch (status) {
    case 1:
      return { text: '分析中', type: 'primary' };
    case CASE_STATUS_REPORT_READY:
      return { text: '已生成报告', type: 'success' };
    case 3:
      return { text: '待补充材料', type: 'info' };
    default:
      return { text: '待生成报告', type: 'warning' };
  }
}

function formatCaseAmount(amount?: number) {
  if (amount === undefined || amount === null) return '待识别';
  const value = Number(amount);
  if (Number.isNaN(value)) return '待识别';
  if (Math.abs(value) >= 10000) return `${trimAmount(value / 10000)} 万元`;
  return `${trimAmount(value)} 元`;
}

function trimAmount(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, '');
}

function isCaseReportReady(status?: number) {
  return status === CASE_STATUS_REPORT_READY;
}

function syncListCaseStatus(caseId: number, status: number) {
  const listItem = uploadedCases.value.find(item => item.id === caseId);
  if (!listItem) return;
  const statusMeta = getCaseStatusMeta(status);
  listItem.status = status;
  listItem.statusText = statusMeta.text;
  listItem.statusType = statusMeta.type;
}

const fetchCaseDetail = async (caseId: number, fallbackView?: CaseView) => {
  if (!caseId) {
    caseDetail.value = createEmptyCaseView();
    reportReady.value = false;
    return;
  }

  const requestId = ++caseDetailRequestId;
  caseDetailLoading.value = true;

  try {
    const { data } = await getCaseDetailApi(caseId);
    if (requestId !== caseDetailRequestId) return;
    caseDetail.value = data ?? fallbackView ?? createEmptyCaseView();
    reportReady.value = isCaseReportReady(caseDetail.value.aCase?.status);
  } catch {
    if (requestId !== caseDetailRequestId) return;
    if (fallbackView) {
      caseDetail.value = fallbackView;
      reportReady.value = isCaseReportReady(fallbackView.aCase?.status);
    } else {
      ElMessage.error('案件详情加载失败，请稍后重试');
    }
  } finally {
    if (requestId === caseDetailRequestId) {
      caseDetailLoading.value = false;
    }
  }
};

const selectCase = async (item: CaseListItem) => {
  if (selectedCaseId.value === item.id) return;
  selectedCaseId.value = item.id;
  await fetchCaseDetail(item.id);
};

const buildCaseQuery = (page: number): CaseQuery => {
  const searchText = keyword.value.trim();
  const query: CaseQuery = {
    page,
    limit: casePageSize
  };

  if (searchText) {
    query.caseName = searchText;
    query.client = searchText;
  }

  return query;
};

const scrollCaseListToTop = () => {
  nextTick(() => {
    if (caseListRef.value) {
      caseListRef.value.scrollTop = 0;
    }
  });
};

type FetchCaseListOptions = {
  selectCaseId?: number;
  fallbackCase?: CaseRow;
  fallbackView?: CaseView;
};

const fetchCaseList = async (page = 1, append = false, options?: FetchCaseListOptions) => {
  const requestId = ++caseListRequestId;
  caseListLoading.value = true;

  try {
    const { data } = await getCaseListApi(buildCaseQuery(page));
    if (requestId !== caseListRequestId) return;

    const rows = data?.rows ?? [];
    const nextCases = rows.map((row, index) => normalizeCaseRow(row, (page - 1) * casePageSize + index));
    uploadedCases.value = append ? [...uploadedCases.value, ...nextCases] : nextCases;
    caseTotal.value = data?.total ?? uploadedCases.value.length;
    currentCasePage.value = data?.current ?? page;
    caseListLoaded.value = true;

    if (!append) {
      let nextSelectedId = uploadedCases.value[0]?.id ?? 0;
      let fallbackView = options?.fallbackView;

      if (options?.selectCaseId !== undefined) {
        const matchedCase = uploadedCases.value.find(item => item.id === options.selectCaseId);
        if (matchedCase) {
          nextSelectedId = matchedCase.id;
        } else if (options.fallbackCase) {
          nextSelectedId = options.fallbackCase.id ?? 0;
          fallbackView =
            fallbackView ??
            ({
              aCase: options.fallbackCase,
              caseReasons: [],
              caseSearches: [],
              legalBasics: [],
              disputedIssues: []
            } satisfies CaseView);
        }
      }

      selectedCaseId.value = nextSelectedId;
      scrollCaseListToTop();
      await fetchCaseDetail(nextSelectedId, fallbackView);
    }
  } catch {
    if (requestId !== caseListRequestId) return;
    caseListLoaded.value = true;
    if (!append) {
      uploadedCases.value = [];
      caseTotal.value = 0;
      selectedCaseId.value = 0;
      caseDetail.value = createEmptyCaseView();
      reportReady.value = false;
    }
    ElMessage.error('案件列表加载失败，请稍后重试');
  } finally {
    if (requestId === caseListRequestId) {
      caseListLoading.value = false;
    }
  }
};

const beforeCaseUpload = (rawFile: UploadRawFile) => {
  return validateCaseFile(rawFile);
};

const handleCaseFileChange = async (uploadFile: UploadFile) => {
  const rawFile = uploadFile.raw;
  if (!rawFile || !validateCaseFile(rawFile)) {
    caseUploadFiles.value = [];
    return;
  }

  if (caseUploading.value) return;

  caseUploading.value = true;
  try {
    const { data: caseView } = await createCaseApi({ files: [rawFile] });
    if (caseSearchTimer) {
      window.clearTimeout(caseSearchTimer);
      caseSearchTimer = undefined;
    }
    suppressKeywordSearch = true;
    keyword.value = '';
    suppressKeywordSearch = false;
    await fetchCaseList(1, false, {
      selectCaseId: caseView?.aCase?.id,
      fallbackCase: caseView?.aCase,
      fallbackView: caseView
    });
    ElMessage.success('案件材料上传成功，已生成待分析案件');
  } catch {
    ElMessage.error('案件材料上传失败，请稍后重试');
  } finally {
    caseUploading.value = false;
    caseUploadFiles.value = [];
  }
};

const handleCaseFileExceed = () => {
  ElMessage.warning('请一次上传一个案件材料包');
};

const validateCaseFile = (file: File) => {
  const extension = getFileExtension(file.name);
  if (!supportedCaseFileExtensions.includes(extension)) {
    ElMessage.warning('暂不支持该文件格式，请上传正确的压缩包');
    return false;
  }

  if (file.size > maxCaseFileSize) {
    ElMessage.warning(`文件大小不能超过 ${maxCaseFileSizeMb}MB`);
    return false;
  }

  return true;
};

const getFileExtension = (fileName: string) => {
  const index = fileName.lastIndexOf('.');
  return index >= 0 ? fileName.slice(index + 1).toLowerCase() : '';
};

function formatUploadTime(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
    date.getMinutes()
  )}:${pad(date.getSeconds())}`;
}

function formatCaseTime(value?: string) {
  if (!value) return '-';
  const normalized = value.trim().replace('T', ' ');
  const matched = normalized.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (matched) {
    const [, year, month, day, hour, minute, second = '00'] = matched;
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return formatUploadTime(date);
}

const handleCaseListScroll = () => {
  const listElement = caseListRef.value;
  if (!listElement || caseListLoading.value || !hasMoreCases.value) return;

  const distanceToBottom = listElement.scrollHeight - listElement.scrollTop - listElement.clientHeight;
  if (distanceToBottom > 36) return;

  loadNextCasePage();
};

const loadNextCasePage = () => {
  fetchCaseList(currentCasePage.value + 1, true);
};

watch(keyword, () => {
  if (suppressKeywordSearch) return;
  if (caseSearchTimer) {
    window.clearTimeout(caseSearchTimer);
  }
  caseSearchTimer = window.setTimeout(() => {
    fetchCaseList(1);
  }, 300);
});

onMounted(() => {
  fetchCaseList(1);
});

const generateReport = async() => {
  if (reportGenerating.value || !selectedCaseId.value) return;

  reportGenerating.value = true;
  window.setTimeout(() => {
    reportGenerating.value = false;
    reportReady.value = true;
    if (caseDetail.value.aCase) {
      caseDetail.value.aCase.status = CASE_STATUS_REPORT_READY;
    }
    updateCaseApi({
      id: selectedCaseId.value,
      status: CASE_STATUS_REPORT_READY
    });
    syncListCaseStatus(selectedCaseId.value, CASE_STATUS_REPORT_READY);
    ElMessage.success('案件分析报告已生成');
  }, 600);
};

const downloadReport = async () => {
  if (!reportReady.value) {
    ElMessage.warning('请先生成分析报告');
    return;
  }

  try {
    reportDownloading.value = true;
    const blob = await buildPdfReportBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${detailDisplay.value.caseName}-案件分析报告.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    ElMessage.success('PDF 报告下载已开始');
  } catch (error) {
    ElMessage.error('PDF 报告生成失败，请稍后重试');
  } finally {
    reportDownloading.value = false;
  }
};

const scrollToReport = () => {
  reportSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

const buildPdfReportBlob = async () => {
  const caseInfo = detailDisplay.value;
  const pageWidth = 1240;
  const pageHeight = 1754;
  const marginX = 92;
  const marginTop = 92;
  const marginBottom = 100;
  const contentWidth = pageWidth - marginX * 2;
  const canvases: HTMLCanvasElement[] = [];
  let canvas = document.createElement('canvas');
  let ctx = canvas.getContext('2d')!;
  let y = 0;

  const setupCanvas = () => {
    canvas = document.createElement('canvas');
    canvas.width = pageWidth;
    canvas.height = pageHeight;
    ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageWidth, pageHeight);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 0, pageWidth, 18);
    y = marginTop;
    canvases.push(canvas);
  };

  const setFont = (size: number, weight: 'normal' | 'bold' = 'normal', color = '#1f2937') => {
    ctx.font = `${weight} ${size}px "Microsoft YaHei", "PingFang SC", Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
  };

  const ensureSpace = (height: number) => {
    if (y + height <= pageHeight - marginBottom) return;
    setupCanvas();
  };

  const wrapText = (text: string, maxWidth: number, fontSize: number, weight: 'normal' | 'bold' = 'normal') => {
    setFont(fontSize, weight);
    const chars = Array.from(text);
    const lines: string[] = [];
    let line = '';

    chars.forEach(char => {
      const testLine = `${line}${char}`;
      if (ctx.measureText(testLine).width > maxWidth && line) {
        lines.push(line);
        line = char.trimStart();
        return;
      }
      line = testLine;
    });

    if (line) lines.push(line);
    return lines;
  };

  const drawText = (
    text: string,
    x: number,
    maxWidth: number,
    fontSize = 26,
    lineHeight = 42,
    weight: 'normal' | 'bold' = 'normal',
    color = '#374151'
  ) => {
    const lines = wrapText(text, maxWidth, fontSize, weight);
    ensureSpace(lines.length * lineHeight + 8);
    setFont(fontSize, weight, color);
    lines.forEach(line => {
      ctx.fillText(line, x, y);
      y += lineHeight;
    });
    return lines.length;
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(76);
    y += 14;
    ctx.fillStyle = '#eff6ff';
    roundRect(ctx, marginX, y, contentWidth, 58, 14);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(marginX, y, 8, 58);
    setFont(28, 'bold', '#1d4ed8');
    ctx.fillText(title, marginX + 28, y + 14);
    y += 82;
  };

  const drawInfoGrid = () => {
    const rows = [
      ['案件名称', caseInfo.caseName, '委托人', caseInfo.client],
      ['涉案金额', caseInfo.amountText, '上传时间', caseInfo.uploadTime],
      ['材料数量', `${caseInfo.materialCount} 份`, '文件名称', caseInfo.fileName]
    ];
    const labelWidth = 116;
    const cellWidth = contentWidth / 2;
    const rowHeight = 72;

    ensureSpace(rows.length * rowHeight + 20);
    rows.forEach((row, rowIndex) => {
      const rowY = y + rowIndex * rowHeight;
      [0, 1].forEach(col => {
        const x = marginX + col * cellWidth;
        ctx.strokeStyle = '#dbe4f0';
        ctx.strokeRect(x, rowY, cellWidth, rowHeight);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x, rowY, labelWidth, rowHeight);
        setFont(22, 'bold', '#475569');
        ctx.fillText(row[col * 2], x + 18, rowY + 23);
        setFont(22, 'normal', '#111827');
        const value = row[col * 2 + 1];
        const lines = wrapText(value, cellWidth - labelWidth - 34, 22).slice(0, 2);
        lines.forEach((line, lineIndex) => {
          ctx.fillText(line, x + labelWidth + 18, rowY + 16 + lineIndex * 28);
        });
      });
    });
    y += rows.length * rowHeight + 24;
  };

  const drawBulletList = (items: string[]) => {
    if (!items.length) {
      drawText('暂无匹配内容，等待材料解析后继续完善。', marginX, contentWidth, 24, 40, 'normal', '#64748b');
      y += 8;
      return;
    }

    items.forEach(item => {
      const lines = wrapText(item, contentWidth - 42, 24);
      ensureSpace(lines.length * 38 + 18);
      setFont(30, 'bold', '#2563eb');
      ctx.fillText('•', marginX, y + 1);
      setFont(24, 'normal', '#374151');
      lines.forEach((line, index) => {
        ctx.fillText(line, marginX + 34, y + index * 38);
      });
      y += lines.length * 38 + 14;
    });
  };

  setupCanvas();

  setFont(44, 'bold', '#111827');
  drawText(`${caseInfo.caseName}分析报告`, marginX, contentWidth, 44, 62, 'bold', '#111827');
  setFont(22, 'normal', '#64748b');
  ctx.fillText(`生成时间：${formatUploadTime(new Date())}`, marginX, y + 6);
  y += 54;
  drawInfoGrid();

  drawSectionTitle('一、案情摘要');
  drawText(caseInfo.description, marginX, contentWidth, 25, 42, 'normal', '#374151');

  drawSectionTitle('二、案由智能识别');
  drawText(`识别案由：${causeAnalysis.value.cause}`, marginX, contentWidth, 28, 44, 'bold', '#111827');
  drawText(`识别置信度：${causeAnalysis.value.confidence}%`, marginX, contentWidth, 25, 40, 'normal', '#0f766e');
  drawText(`关键词：${causeAnalysis.value.keywords.join('、')}`, marginX, contentWidth, 25, 40);
  drawText(causeAnalysis.value.reason, marginX, contentWidth, 25, 42);

  drawSectionTitle('三、相关案例检索');
  drawBulletList(relatedCases.value.map(item => `${item.title}（匹配度 ${item.match}%）`));

  drawSectionTitle('四、法律依据');
  drawBulletList(legalBasis.value.map(item => item.content));

  drawSectionTitle('五、争议焦点');
  drawBulletList(disputedIssues.value.map((item, index)=> `${index + 1}. ${item.description} \n`));

  canvases.forEach((pageCanvas, index) => {
    const pageCtx = pageCanvas.getContext('2d')!;
    pageCtx.fillStyle = '#f8fafc';
    pageCtx.fillRect(0, pageHeight - 74, pageWidth, 74);
    pageCtx.font = 'normal 20px "Microsoft YaHei", "PingFang SC", Arial, sans-serif';
    pageCtx.fillStyle = '#64748b';
    pageCtx.textBaseline = 'top';
    const pageNo = `${index + 1} / ${canvases.length}`;
    pageCtx.fillText(pageNo, pageWidth - marginX - pageCtx.measureText(pageNo).width, pageHeight - 48);
  });

  const jpegPages = canvases.map(pageCanvas => pageCanvas.toDataURL('image/jpeg', 0.92));
  return buildPdfFromJpegPages(jpegPages);
};

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
};

const buildPdfFromJpegPages = (jpegDataUrls: string[]) => {
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let length = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    length += bytes.length;
  };

  const pushText = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  const addObject = (objectNumber: number, parts: Array<string | Uint8Array>) => {
    offsets[objectNumber] = length;
    pushText(`${objectNumber} 0 obj\n`);
    parts.forEach(part => {
      if (typeof part === 'string') {
        pushText(part);
      } else {
        pushBytes(part);
      }
    });
    pushText('\nendobj\n');
  };

  const pageObjectNumbers = jpegDataUrls.map((_, index) => 3 + index * 3);
  const kids = pageObjectNumbers.map(number => `${number} 0 R`).join(' ');

  pushText('%PDF-1.4\n%¥±ë\n');
  addObject(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  addObject(2, [`<< /Type /Pages /Kids [${kids}] /Count ${jpegDataUrls.length} >>`]);

  jpegDataUrls.forEach((dataUrl, index) => {
    const pageObjectNumber = 3 + index * 3;
    const imageObjectNumber = pageObjectNumber + 1;
    const contentObjectNumber = pageObjectNumber + 2;
    const imageBytes = dataUrlToBytes(dataUrl);
    const content = `q\n${pageWidth} 0 0 ${pageHeight} 0 0 cm\n/Im${index + 1} Do\nQ`;
    const contentBytes = encoder.encode(content);

    addObject(pageObjectNumber, [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im${
        index + 1
      } ${imageObjectNumber} 0 R >> >> /Contents ${contentObjectNumber} 0 R >>`
    ]);
    addObject(imageObjectNumber, [
      `<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`,
      imageBytes,
      '\nendstream'
    ]);
    addObject(contentObjectNumber, [`<< /Length ${contentBytes.length} >>\nstream\n`, contentBytes, '\nendstream']);
  });

  const xrefOffset = length;
  pushText(`xref\n0 ${offsets.length}\n`);
  pushText('0000000000 65535 f \n');
  for (let index = 1; index < offsets.length; index += 1) {
    pushText(`${String(offsets[index]).padStart(10, '0')} 00000 n \n`);
  }
  pushText(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob([concatBytes(chunks)], { type: 'application/pdf' });
};

const dataUrlToBytes = (dataUrl: string) => {
  const base64 = dataUrl.split(',')[1];
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
};

const concatBytes = (chunks: Uint8Array[]) => {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  chunks.forEach(chunk => {
    result.set(chunk, offset);
    offset += chunk.length;
  });
  return result;
};

const regenerateReport = async () => {
  const caseId = caseDetail.value.aCase?.id?? 0;
  await reanalyzeCaseApi(caseId);
  ElMessage.info('报告生成中，请稍后查看结果！');
  fetchCaseDetail(caseId);
}
</script>

<style scoped lang="scss">
.case-workbench {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 60px);
  min-height: 720px;
  overflow: hidden;
  color: #1f2937;
  background: #f5f7fb;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 18px 24px;
  background: #ffffff;
  border-bottom: 1px solid #e5eaf2;

  h1 {
    margin: 4px 0 0;
    font-size: 22px;
    line-height: 1.35;
    color: #111827;
  }
}

.eyebrow {
  font-size: 13px;
  font-weight: 700;
  color: #2563eb;
}

.header-stats {
  display: flex;
  flex: none;
  gap: 10px;

  div {
    min-width: 104px;
    padding: 10px 14px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
  }

  span {
    display: block;
    margin-bottom: 3px;
    font-size: 12px;
    color: #64748b;
  }

  strong {
    font-size: 20px;
    color: #0f172a;
  }
}

.workbench-body {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 18px;
  min-height: 0;
  padding: 18px;
}

.case-list-panel,
.case-detail-panel {
  min-height: 0;
  background: #ffffff;
  border: 1px solid #dfe7f1;
  border-radius: 8px;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.06);
}

.case-list-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-title,
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: #1e293b;

  .el-icon {
    color: #2563eb;
  }
}

.panel-title {
  padding: 18px 18px 12px;
  border-bottom: 1px solid #edf2f7;
}

.upload-card {
  display: grid;
  gap: 8px;
  padding: 14px 18px;
  background: #f8fbff;
  border-bottom: 1px solid #edf2f7;

  :deep(.el-upload),
  :deep(.el-button) {
    width: 100%;
  }

  :deep(.el-button) {
    border-radius: 8px;
  }

  > span {
    font-size: 12px;
    line-height: 1.6;
    color: #64748b;
  }
}

.search-box {
  padding: 14px 18px;
  border-bottom: 1px solid #edf2f7;

  :deep(.el-input__wrapper) {
    border-radius: 8px;
  }
}

.case-list {
  flex: 1;
  min-height: 0;
  padding: 10px;
  overflow-y: auto;
  scroll-behavior: smooth;
}

.case-row {
  width: 100%;
  padding: 14px;
  margin-bottom: 10px;
  text-align: left;
  cursor: pointer;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    background 0.18s ease;
  animation: case-row-enter 0.2s ease both;

  &:hover,
  &.active {
    background: #f8fbff;
    border-color: #2563eb;
    box-shadow: 0 8px 18px rgba(37, 99, 235, 0.1);
  }
}

.case-list-footer {
  padding: 12px 8px 6px;
  font-size: 12px;
  line-height: 1.6;
  color: #64748b;
  text-align: center;

  &.loading {
    color: #2563eb;
  }

  &.complete {
    color: #94a3b8;
  }
}

@keyframes case-row-enter {
  from {
    opacity: 0;
    transform: translateY(6px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.row-main {
  display: grid;
  gap: 6px;

  strong {
    overflow: hidden;
    font-size: 15px;
    color: #111827;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    font-size: 13px;
    color: #64748b;
  }
}

.row-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;

  > span:last-child {
    min-width: 0;
    overflow: hidden;
    font-size: 12px;
    color: #94a3b8;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.case-detail-panel {
  padding: 20px;
  overflow-y: auto;
}

.detail-header {
  display: flex;
  align-items: flex-start;
  // justify-content: space-between;
  gap: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #edf2f7;

  .detail-header-actions {
    display: flex;
    gap: 12px;
    margin-left: auto;
  }

  h2 {
    margin: 4px 0 8px;
    font-size: 22px;
    line-height: 1.35;
    color: #111827;
  }

  p {
    max-width: 980px;
    margin: 0;
    font-size: 14px;
    line-height: 1.8;
    color: #526179;
  }
}

.case-summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  padding: 16px 0;

  article {
    padding: 14px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
  }

  span {
    display: block;
    margin-bottom: 6px;
    font-size: 12px;
    color: #64748b;
  }

  strong {
    overflow-wrap: anywhere;
    font-size: 16px;
    color: #0f172a;
  }
}

.analysis-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 14px;
}

.analysis-card {
  padding: 16px;
  margin-bottom: 14px;
  background: #ffffff;
  border: 1px solid #dfe7f1;
  border-radius: 8px;
}

.section-title {
  margin-bottom: 14px;
  font-size: 15px;
}

.cause-result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px;
  background: #f0f7ff;
  border: 1px solid #cfe4ff;
  border-radius: 8px;

  span {
    display: block;
    margin-bottom: 6px;
    font-size: 12px;
    color: #64748b;
  }

  strong {
    font-size: 20px;
    color: #1d4ed8;
  }

  b {
    flex: none;
    font-size: 24px;
    color: #0f766e;
  }
}

.keyword-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0;
}

.cause-card p,
.basis-list p,
.recommendation-list p,
.report-content p {
  margin: 0;
  font-size: 14px;
  line-height: 1.75;
  color: #526179;
}

.similar-case-list,
.basis-list,
.recommendation-list {
  display: grid;
  gap: 10px;
}

.similar-case {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid #edf2f7;

  &:first-child {
    padding-top: 0;
    border-top: 0;
  }

  strong {
    display: block;
    margin-bottom: 5px;
    font-size: 14px;
    color: #111827;
  }

  span {
    font-size: 12px;
    color: #64748b;
  }

  b {
    flex: none;
    color: #2563eb;
  }
}

.basis-card {
  margin-top: 14px;
}

.basis-list article {
  padding: 12px 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;

  strong {
    display: block;
    margin-bottom: 6px;
    color: #1e293b;
  }
}

.recommendation-list article {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid #edf2f7;

  &:first-child {
    padding-top: 0;
    border-top: 0;
  }

  strong {
    display: block;
    margin-bottom: 5px;
    color: #111827;
  }

  :deep(.el-tag) {
    width: fit-content;
  }
}

.report-card {
  margin-bottom: 0;
}

.report-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;

  strong {
    display: block;
    margin-bottom: 6px;
    font-size: 16px;
    color: #111827;
  }
}

.report-actions {
  display: flex;
  flex: none;
  gap: 10px;

  :deep(.el-button) {
    margin-left: 0;
    border-radius: 8px;
  }
}

.report-status {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 10px 12px;
  font-size: 13px;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;

  &.ready {
    color: #166534;
    background: #f0fdf4;
    border-color: #bbf7d0;
  }
}

@media (max-width: 1180px) {
  .workbench-body,
  .analysis-grid {
    grid-template-columns: 1fr;
  }

  .case-list-panel {
    max-height: 420px;
  }
}

@media (max-width: 760px) {
  .case-workbench {
    height: auto;
    min-height: calc(100vh - 60px);
    overflow: visible;
  }

  .page-header,
  .detail-header,
  .report-content {
    align-items: flex-start;
    flex-direction: column;
  }

  .header-stats,
  .report-actions {
    width: 100%;
  }

  .header-stats div,
  .report-actions :deep(.el-button) {
    flex: 1;
  }

  .workbench-body {
    padding: 12px;
  }

  .case-detail-panel,
  .case-list-panel {
    overflow: visible;
  }

  .case-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .recommendation-list article {
    grid-template-columns: 1fr;
  }
}
</style>
