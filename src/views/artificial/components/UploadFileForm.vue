<template>
  <el-dialog v-model="visible" :title="`${paramsProps.title}`" :destroy-on-close="true" width="600px" draggable append-to-body>
    <el-form
      ref="ruleFormRef"
      label-width="100px"
      label-suffix=" :"
      :rules="rules"
      :model="paramsProps.row"
    >
      <el-form-item label="文件类型" prop="typeName">
        <el-select v-model="paramsProps.row.typeName" clearable placeholder="请选择文件类型">
          <el-option v-for="item in fileTypes" :key="item.id" :value="item.name" :label="item.name"></el-option>
        </el-select>
      </el-form-item>

      <el-form-item label="上传文件" prop="files">
        <el-upload
          ref="uploadRef"
          v-model:file-list="fileList"
          :auto-upload="false"
          :on-change="handleFileChange"
          :on-remove="handleRemove"
          :before-upload="beforeUpload"
          multiple
          :limit="MAX_FILE_COUNT"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif,.bmp,.zip,.rar,.7z"
          drag
        >
          <el-icon class="el-icon--upload"><upload-filled /></el-icon>
          <div class="el-upload__text">
            拖拽文件到此处或<em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              支持各种常见文件格式，单个文件不超过20MB，最多上传8个文件
            </div>
          </template>
        </el-upload>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false"> 取消 </el-button>
      <el-button type="primary" @click="handleSubmit" :loading="loading"> 确定 </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { UploadFilled } from '@element-plus/icons-vue';
import type { UploadUserFile, UploadFile, UploadRawFile } from 'element-plus';
import type { FileTypeRow } from '@/api/types/fileType/fileType';
import {  getFileTypeListApi } from '@/api/modules/fileType/fileType';



defineOptions({
  name: 'UploadFileForm'
});

// 20MB
const MAX_FILE_SIZE = 20 * 1024 * 1024;
// 最大上传文件数
const MAX_FILE_COUNT = 8;

const rules = reactive({
  files: [{ required: true, message: '请正确上传文件' }],
  typeName: [{ required: true, message: '请选择文件类型' }]
});

const visible = ref(false);
const loading = ref(false);
const fileList = ref<UploadUserFile[]>([]);

const paramsProps = ref<View.DefaultParams>({
  title: '',
  row: {},
  api: undefined,
  getTableList: undefined
});

const fileTypes = ref<FileTypeRow[]>([]);

const fetchFileTypeList = async () => {
  const { data } = await getFileTypeListApi();
  fileTypes.value = data;
}

// 接收父组件传过来的参数
const acceptParams = (params: View.DefaultParams) => {
  paramsProps.value = params;
  // 确保row中有files字段
  if (!paramsProps.value.row.files) {
    paramsProps.value.row.files = [];
    
  }
  if (!paramsProps.value.row.typeName) {
    paramsProps.value.row.typeName = '';
  }
  fileList.value = [];
  fetchFileTypeList();
  visible.value = true;
};

// 文件改变时的钩子
const handleFileChange = (uploadFile: UploadFile, uploadFiles: UploadFile[]) => {
  // 检查文件数量是否超过限制
  if (uploadFiles.length > MAX_FILE_COUNT) {
    ElMessage.warning(`最多只能上传${MAX_FILE_COUNT}个文件`);
    // 移除最后添加的文件
    uploadFiles.pop();
    fileList.value = uploadFiles;
    return;
  }
  
  // 更新row中的files数据
  paramsProps.value.row.files = uploadFiles.map(file => file.raw);
};

// 文件移除时的钩子
const handleRemove = (uploadFile: UploadFile, uploadFiles: UploadFile[]) => {
  paramsProps.value.row.files = uploadFiles.map(file => file.raw);
};

// 上传文件之前的钩子
const beforeUpload = (rawFile: UploadRawFile) => {
  // 检查文件大小
  if (rawFile.size > MAX_FILE_SIZE) {
    ElMessage.error(`文件"${rawFile.name}"大小超过20MB限制`);
    return false;
  }
  return true;
};

const ruleFormRef = ref();
const handleSubmit = () => {
  ruleFormRef.value!.validate(async (valid: boolean) => {
    if (!valid) return;
    
    if (!fileList.value || fileList.value.length === 0) {
      ElMessage.warning('请至少上传一个文件');
      return;
    }

    loading.value = true;
    try {
      // 使用 FormData 封装文件数据
      const formData = new FormData();
      paramsProps.value.row.files.forEach((file: any) => {
        formData.append('files', file);
      });
      formData.append('typeName', paramsProps.value.row.typeName);
      
      await paramsProps.value.api!(formData);
      ElMessage.success({ message: `${paramsProps.value.title}成功！请稍后刷新查看结果！` });
      
      // 确保 getTableList 存在后再调用
      if (paramsProps.value.getTableList) {
        await paramsProps.value.getTableList();
      }
      
      visible.value = false;
      fileList.value = [];
    } catch (error: any) {
      console.error('上传失败:', error);
      // 给用户明确的错误提示
      ElMessage.error(error?.message || error?.msg || '上传失败，请重试');
    } finally {
      loading.value = false;
    }
  });
};

defineExpose({
  acceptParams
});
</script>

<style scoped lang="scss">
.el-upload {
  width: 100%;
}

.el-upload-dragger {
  width: 100%;
}

.el-upload__tip {
  margin-top: 10px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>
