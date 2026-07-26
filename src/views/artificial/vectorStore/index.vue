<template>
  <div class="table-box">
    <ProTable
      ref="proTableRef"
      title="向量管理"
      :indent="20"
      :columns="columns"
      :search-columns="searchColumns"
      :request-api="getTableList"
      row-key="id"
    >
      <!-- 表格 header 按钮 -->
      <template #tableHeader="scope">
        <el-button type="primary" v-auth="'sys.client.create'" :icon="CirclePlus" @click="openAddEdit('文件向量化')">
          新增
        </el-button>
        <el-button
          v-auth="'sys.client.remove'"
          type="danger"
          :icon="Delete"
          plain
          :disabled="!scope.isSelected"
          @click="batchDelete(scope.selectedListIds)"
        >
          批量删除
        </el-button>
      </template>
      <template #operation="{ row }">
        <el-button
          type="primary"
          link
          :icon="Delete"
          @click="deleteInfo(row)"
        >
          删除
        </el-button>
      </template>
    </ProTable>

    <UploadFileForm ref="uploadFileForm" />
  </div>
</template>

<script setup lang="ts">
import { CirclePlus, Delete } from '@element-plus/icons-vue';
import ProTable from '@/components/ProTable/index.vue';
import { getVectorStoreListApi, removeVectorStoreApi, uploadFileApi } from '@/api/modules/vectorStore/vectorStore';
import { useHandleData } from '@/hooks/useHandleData';
import UploadFileForm from '@/views/artificial/components/UploadFileForm.vue';
import type { ColumnProps, ProTableInstance, SearchProps } from '@/components/ProTable/interface';
import type { VectorStoreQuery, VectorStoreRow } from '@/api/types/vectorStore/vectorStore';
import { ref } from 'vue';
defineOptions({
  name: 'vectorStore'
});
const proTableRef = ref<ProTableInstance>();

// 表格配置项
const columns: ColumnProps<VectorStoreRow>[] = [
  { type: 'selection', width: 80, selectable: row => row?.isLock !== 'T' },
  { prop: 'id', label: '向量ID', align: 'center' },
  { prop: 'content', label: '文本内容', align: 'center' },
  { prop: 'metadata', label: '元数据', align: 'center' },
  { prop: 'embedding', label: '向量', align: 'center' },
  { prop: 'operation', label: '操作', align: 'center', fixed: 'right' }  
];

// 搜索条件项
const searchColumns: SearchProps[] = [
  { prop: 'content', label: '文件内容', el: 'input' },
  { prop: 'metadata', label: '元数据', el: 'input' }
];

// 获取table列表
const getTableList = (params: VectorStoreQuery) => {
  let newParams = formatParams(params);
  return getVectorStoreListApi(newParams);
};

const formatParams = (params: VectorStoreQuery) => {
  let newParams = JSON.parse(JSON.stringify(params));
  return newParams;
};

// 打开 drawer(新增、查看、编辑)
const uploadFileForm = ref<InstanceType<typeof UploadFileForm>>();
const openAddEdit = async (title: string, row: any = {}, isAdd = true) => {
  
  const params = {
    title,
    row: { ...row },
    api: uploadFileApi,
    isAdd: isAdd,
    typeName: ''
  }
  uploadFileForm.value?.acceptParams(params);
};

// 删除信息
const deleteInfo = async (params: VectorStoreRow) => {
  await useHandleData(removeVectorStoreApi, { ids: [params.id] }, `确认删除该向量信息`);
  proTableRef.value?.getTableList();
};

// 批量删除信息
const batchDelete = async (ids: (string | number)[]) => {
  await useHandleData(removeVectorStoreApi, { ids }, '删除所选向量信息');
  proTableRef.value?.clearSelection();
  proTableRef.value?.getTableList();
};
</script>
