<template>
  <div class="table-box">
    <ProTable
      ref="proTableRef"
      title="文件类型管理"
      :columns="columns"
      :search-columns="searchColumns"
      :request-api="getTableList"
      row-key="id"
      :border="false"
      :search-col="3"
    >
      <!-- 表格 header 按钮 -->
      <template #tableHeader="scope">
        <el-button type="primary" :icon="CirclePlus" @click="openAddEdit('新增文件类型')">
          新增
        </el-button>
        <el-button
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
        <el-button type="primary" link :icon="EditPen" @click="openAddEdit('编辑文件类型', row, false)">
          编辑
        </el-button>
        <el-button type="primary" link :icon="Delete" @click="deleteInfo(row)">
          删除
        </el-button>
      </template>
    </ProTable>
    <FileTypeForm ref="fileTypeFormRef" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { CirclePlus, Delete, EditPen } from '@element-plus/icons-vue';
import ProTable from '@/components/ProTable/index.vue';
import {  getFileTypePageApi, createFileTypeApi, deleteFileTypeApi } from '@/api/modules/fileType/fileType';
import { useHandleData } from '@/hooks/useHandleData';
import FileTypeForm from '@/views/fileType/components/FileTypeForm.vue';
import type { ColumnProps, ProTableInstance, SearchProps } from '@/components/ProTable/interface';
import type { FileTypeQuery, FileTypeRow } from '@/api/types/fileType/fileType';

defineOptions({
  name: 'FileTypeView'
});

const proTableRef = ref<ProTableInstance>();

// 表格配置项
const columns: ColumnProps<FileTypeRow>[] = [
  { type: 'selection'},
  { prop: 'name', label: '类型名称', align: 'center' },
  { prop: 'createTime', label: '创建时间', align:'center' },
  { prop: 'operation', label: '操作', align: 'center', fixed: 'right' }
];

const searchColumns: SearchProps[] = [
  { prop: 'name', label: '类型名称', el: 'input' }
];

// 获取table列表
const getTableList = (params: FileTypeQuery) => {
  return getFileTypePageApi(params);
};

// 打开抽屉(新增、编辑)
const fileTypeFormRef = ref<InstanceType<typeof FileTypeForm>>();
const openAddEdit = (title: string, row: any = {}, isAdd = true) => {
  const params = {
    title,
    row: isAdd ? {} : { ...row },
    api: createFileTypeApi,
    getTableList: proTableRef.value?.getTableList
  };
  fileTypeFormRef.value?.acceptParams(params);
};

// 删除信息
const deleteInfo = async (params: FileTypeRow) => {
  await useHandleData(deleteFileTypeApi, { ids: [params.id] }, `删除【${params.name}】`);
  proTableRef.value?.getTableList();
};

// 批量删除信息
const batchDelete = async (ids: (string | number)[]) => {
  await useHandleData(deleteFileTypeApi, { ids }, '删除所选文件类型');
  proTableRef.value?.clearSelection();
  proTableRef.value?.getTableList();
};
</script>

<style scoped lang="scss"></style>