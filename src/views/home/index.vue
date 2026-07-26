<template>
  <div class="chat-container">
    <!-- 左侧会话列表 -->
    <div class="session-sidebar">
      <div class="sidebar-header">
        <el-button type="primary" :icon="CirclePlus" @click="createNewSession" style="width: 100%">
          新建会话
        </el-button>
      </div>
      <div class="session-list">
        <div
          v-for="session in sessionList"
          :key="session.id"
          class="session-item"
          :class="{ active: currentSessionId === session.id }"
          @click="handleSelectSession(session)"
        >
          <div class="session-info">
            <div v-if="editingSessionId !== session.id" class="session-title">
              {{ session.title }}
              <el-icon class="edit-icon" @click.stop="startEditTitle(session)">
                <Edit />
              </el-icon>
            </div>
            <el-input
              v-else
              v-model="editingTitle"
              size="small"
              @blur="saveTitle(session)"
              @keyup.enter="saveTitle(session)"
              @click.stop
              autofocus
            />
            <div class="session-time">{{ formatTime(session.createTime || '') }}</div>
          </div>
          <el-icon v-if="session.id" class="delete-icon" @click.stop="deleteSession(session.id)">
            <Delete />
          </el-icon>
        </div>
        <div v-if="sessionList.length === 0" class="empty-tip">
          暂无会话，点击"新建会话"开始聊天
        </div>
      </div>
    </div>

    <!-- 右侧聊天区域 -->
    <div class="chat-main">
      <div v-if="!currentSessionId" class="welcome-screen">
        <div class="welcome-content">
          <el-icon :size="80" color="#409EFF"><ChatDotRound /></el-icon>
          <h2>欢迎使用 AI 法律助手</h2>
          <p>选择左侧会话或创建新会话开始聊天</p>
        </div>
      </div>

      <div v-else class="chat-content">
        <!-- 聊天消息列表 -->
        <div ref="messageContainer" class="message-container">
          <div v-for="message in currentMessages" :key="message.id" class="message-item" :class="message.answerType === 1 ? 'user' : 'assistant'">
            <div class="message-avatar">
              <el-avatar v-if="message.answerType === 1" :size="40">
                <el-icon><User /></el-icon>
              </el-avatar>
              <el-avatar v-else :size="40" :icon="ChatDotRound" />
            </div>
            <div class="message-body">
              <div class="message-header">
                <span class="message-role">{{ message.answerType === 1 ? '你' : '小律' }}</span>
                <span class="message-time">{{ formatTime(message.createTime || '') }}</span>
              </div>
              <div class="message-text">{{ message.message }}</div>
            </div>
          </div>
        </div>

        <!-- 输入区域 -->
        <div class="input-area">
          <!-- 附件预览 -->
          <div v-if="attachments.length > 0" class="attachment-preview">
            <el-tag
              v-for="(file, index) in attachments"
              :key="index"
              closable
              @close="removeAttachment(index)"
              type="info"
            >
              {{ file.name }}
            </el-tag>
          </div>

          <div class="input-toolbar">
            <el-upload
              ref="uploadRef"
              :auto-upload="false"
              :show-file-list="false"
              :on-change="handleFileChange"
              :before-upload="beforeUpload"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif,.bmp"
            >
              <el-button :icon="Paperclip" circle title="上传附件" />
            </el-upload>
            <el-button :icon="Picture" circle title="发送图片" @click="triggerImageUpload" />
            <input
              ref="imageInputRef"
              type="file"
              accept="image/*"
              style="display: none"
              @change="handleImageChange"
            />
          </div>

          <div class="input-box">
            <el-input
              v-model="inputMessage"
              type="textarea"
              :rows="3"
              placeholder="输入消息... (Ctrl+Enter 发送)"
              @keydown.ctrl.enter="sendMessage"
            />
            <el-button 
              type="primary" 
              :loading="sendingLoading"
              :disabled="(!inputMessage.trim() && attachments.length === 0) || sendingLoading" 
              @click="sendMessage"
            >
              {{ sendingLoading ? '发送中...' : '发送' }}
            </el-button>
          </div>

          <div class="input-tip">
            支持文字、图片和文档（最多5个附件）
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CirclePlus, Delete, ChatDotRound, User, Paperclip, Picture, Edit } from '@element-plus/icons-vue';
import { getConversationListApi, createConversationApi, deleteConversationApi, updateConversationApi } from '@/api/modules/conversation/conversation';
import type { ConversationRow } from '@/api/types/conversation/conversation';
import type { ChatMessageRow } from '@/api/types/message/chatMessage';
import { getChatMessageListApi, createChatMessageApi } from '@/api/modules/message/chatMessage';
import { useUserStore } from '@/stores/modules/user';

defineOptions({
  name: 'AIChat'
});

const sessionList = ref<ConversationRow[]>([]);
const loading = ref(false);
const sendingLoading = ref(false); // 发送消息的loading状态

const currentSessionId = ref<number | null>(null);
const inputMessage = ref('');
const attachments = ref<File[]>([]);
const messageContainer = ref<HTMLElement>();
const imageInputRef = ref<HTMLInputElement>();
const editingSessionId = ref<number | null>(null);
const editingTitle = ref('');
const conversationId = ref('');

// 当前会话的消息列表
const currentMessages = ref<ChatMessageRow[]>([]);

// 获取会话列表
const fetchSessionList = async () => {
  try {
    loading.value = true;
    const res = await getConversationListApi({ page: 1, limit: 100 });
    sessionList.value = (res.data || []).map(item => ({
      id: item.id!,
      title: item.title || '未命名会话',
      createTime: item.createTime,
      conversationId: item.conversationId
    }));
  } catch (error) {
    ElMessage.error('获取会话列表失败');
  } finally {
    loading.value = false;
  }
};

// 创建新会话
const createNewSession = async () => {
  try {
    const newTitle = `未命名会话`;
    const res = await createConversationApi({ title: newTitle });
    
    if (res.data) {
      const newSession: ConversationRow = {
        id: (res.data as ConversationRow).id!,
        title: newTitle,
        createTime: undefined,
        conversationId: (res.data as ConversationRow).conversationId!
      };
      sessionList.value.unshift(newSession);
      if (newSession.id && newSession.conversationId) {
        selectSession(newSession.id, newSession.conversationId);
      }
      ElMessage.success('创建会话成功');
    }
  } catch (error) {
    ElMessage.error('创建会话失败');
  }
};

// 加载会话消息列表
const fetchMessages = async (conversationId: string) => {
  try {
    const res = await getChatMessageListApi({ conversationId: conversationId, page: 1, limit: 1000 });
    currentMessages.value = res.data || [];
  } catch (error) {
    ElMessage.error('获取消息列表失败');
  }
};

// 选择会话
const selectSession = async (sessionId: number, conId: string) => {
  currentSessionId.value = sessionId;
  conversationId.value = conId;
  await fetchMessages(conId);
  nextTick(() => {
    scrollToBottom();
  });
};

// 处理会话选择（带安全检查）
const handleSelectSession = (session: ConversationRow) => {
  // 如果正在编辑标题，不触发选择
  if (editingSessionId.value === session.id) {
    return;
  }
  
  // 检查必要的字段是否存在
  if (!session.id || !session.conversationId) {
    ElMessage.warning('会话信息不完整');
    return;
  }
  
  selectSession(session.id, session.conversationId);
};

// 删除会话
const deleteSession = async (sessionId: number) => {
  try {
    await ElMessageBox.confirm('确认删除该会话吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    
    await deleteConversationApi(sessionId);
    
    const index = sessionList.value.findIndex(s => s.id === sessionId);
    if (index > -1) {
      sessionList.value.splice(index, 1);
      if (currentSessionId.value === sessionId) {
        currentSessionId.value = null;
      }
      ElMessage.success('删除成功');
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('删除会话失败');
    }
  }
};

// 页面加载时获取会话列表
onMounted(() => {
  fetchSessionList();
});

// 发送消息
const sendMessage = async () => {
  if (!inputMessage.value.trim() && attachments.value.length === 0) {
    ElMessage.warning('请输入消息或添加附件');
    return;
  }

  if (!currentSessionId.value) {
    ElMessage.warning('请先选择或创建会话');
    return;
  }

  // 保存当前输入内容
  const currentMessage = inputMessage.value;
  const currentAttachments = [...attachments.value];

  // 立即显示用户消息（乐观更新）
  const userMessage: ChatMessageRow = {
    id: Date.now(), // 临时ID
    conversationId: conversationId.value,
    message: currentMessage,
    answerType: 1, // 1表示用户消息
    createTime: new Date().toISOString(),
    files: currentAttachments.length > 0 ? currentAttachments : undefined
  };
  
  currentMessages.value.push(userMessage);
  
  // 清空输入框和附件
  inputMessage.value = '';
  attachments.value = [];
  
  // 滚动到底部
  nextTick(() => {
    scrollToBottom();
  });

  sendingLoading.value = true; // 开始loading

  try {
    const params = {
      conversationId: conversationId.value,
      message: currentMessage,
      files: currentAttachments.length > 0 ? currentAttachments : undefined
    };

    const res = await createChatMessageApi(params);
    // TODO 使用fetch进行流式输出，暂未实现

    // const userStore = useUserStore();

    if (res.data) {
      const aiMessage: ChatMessageRow = {
        id: Date.now(),
        conversationId: conversationId.value,
        message: res.data.toString(),
        answerType: 2,
        createTime: new Date().toISOString(),
        files: undefined

      }
      currentMessages.value.push(aiMessage);
      
      // 再次滚动到底部
      nextTick(() => {
        scrollToBottom();
      });
    } else {
      ElMessage.warning('未收到AI回复');
    }
  } catch (error) {
    // ElMessage.error('发送消息失败:' + error);
    // 如果发送失败，移除刚才添加的用户消息
    const index = currentMessages.value.findIndex(m => m.id === userMessage.id);
    if (index > -1) {
      currentMessages.value.splice(index, 1);
    }
    // 恢复输入内容
    inputMessage.value = currentMessage;
    attachments.value = currentAttachments;
  } finally {
    sendingLoading.value = false; // 结束loading
  }
};

// 文件上传处理
const handleFileChange = (file: any) => {
  if (attachments.value.length >= 5) {
    ElMessage.warning('最多只能上传5个附件');
    return;
  }
  
  if (file.raw) {
    attachments.value.push(file.raw);
  }
};

// 图片上传处理
const triggerImageUpload = () => {
  if (attachments.value.length >= 5) {
    ElMessage.warning('最多只能上传5个附件');
    return;
  }
  imageInputRef.value?.click();
};

const handleImageChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const files = target.files;
  if (files && files.length > 0) {
    Array.from(files).forEach(file => {
      if (attachments.value.length < 5) {
        attachments.value.push(file);
      }
    });
  }
  // 清空input，允许重复选择同一文件
  target.value = '';
};

// 上传前验证
const beforeUpload = (file: File) => {
  const maxSize = 20 * 1024 * 1024; // 20MB
  if (file.size > maxSize) {
    ElMessage.error(`文件"${file.name}"大小超过20MB限制`);
    return false;
  }
  return true;
};

// 移除附件
const removeAttachment = (index: number) => {
  attachments.value.splice(index, 1);
};

// 开始编辑标题
const startEditTitle = (session: ConversationRow) => {
  editingSessionId.value = session.id || null;
  editingTitle.value = session.title || '';
};

// 保存标题
const saveTitle = async (session: ConversationRow) => {
  if (!session.id) return;
  
  const newTitle = editingTitle.value.trim();
  if (!newTitle) {
    ElMessage.warning('标题不能为空');
    editingSessionId.value = null;
    return;
  }

  // 如果标题没有变化，直接退出编辑模式
  if (newTitle === session.title) {
    editingSessionId.value = null;
    return;
  }

  try {
    await updateConversationApi({
      id: session.id,
      title: newTitle
    });
    
    // 更新本地列表
    session.title = newTitle;
  } catch (error) {
    ElMessage.error('修改标题失败');
  } finally {
    editingSessionId.value = null;
  }
};

// 滚动到底部
const scrollToBottom = () => {
  if (messageContainer.value) {
    messageContainer.value.scrollTop = messageContainer.value.scrollHeight;
  }
};

// 格式化时间
const formatTime = (time: string) => {
  if (!time) return '';
  const date = new Date(time);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  // 一分钟内
  if (diff < 60000) {
    return '刚刚';
  }
  // 一小时内
  if (diff < 3600000) {
    return `${Math.floor(diff / 60000)}分钟前`;
  }
  // 今天
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  }
  // 其他
  return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
};
</script>

<style scoped lang="scss">
.chat-container {
  display: flex;
  height: calc(100vh - 60px);
  background-color: #f5f7fa;
}

// 左侧会话列表
.session-sidebar {
  width: 280px;
  background-color: #fff;
  border-right: 1px solid #e4e7ed;
  display: flex;
  flex-direction: column;
  
  .sidebar-header {
    padding: 16px;
    border-bottom: 1px solid #e4e7ed;
  }
  
  .session-list {
    flex: 1;
    overflow-y: auto;
    padding: 8px;
    
    .session-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px;
      margin-bottom: 8px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.3s;
      
      &:hover {
        background-color: #f5f7fa;
        
        .delete-icon {
          opacity: 1;
        }
      }
      
      &.active {
        background-color: #ecf5ff;
        border-left: 3px solid #409eff;
      }
      
      .session-info {
        flex: 1;
        min-width: 0;
        
        .session-title {
          font-size: 14px;
          color: #303133;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-bottom: 4px;
          display: flex;
          align-items: center;
          gap: 8px;
          
          .edit-icon {
            opacity: 0;
            transition: opacity 0.3s;
            cursor: pointer;
            color: #909399;
            
            &:hover {
              color: #409eff;
            }
          }
          
          &:hover .edit-icon {
            opacity: 1;
          }
        }
        
        .session-time {
          font-size: 12px;
          color: #909399;
        }
      }
      
      .delete-icon {
        opacity: 0;
        color: #f56c6c;
        cursor: pointer;
        transition: opacity 0.3s;
        padding: 4px;
        
        &:hover {
          color: #f56c6c;
        }
      }
    }
    
    .empty-tip {
      text-align: center;
      color: #909399;
      font-size: 14px;
      padding: 40px 20px;
    }
  }
}

// 右侧聊天区域
.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  
  .welcome-screen {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    
    .welcome-content {
      text-align: center;
      
      h2 {
        margin: 20px 0 10px;
        font-size: 24px;
        color: #303133;
      }
      
      p {
        color: #909399;
        font-size: 14px;
      }
    }
  }
  
  .chat-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0; // 关键：允许子元素正确计算高度
    
    .message-container {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      background: linear-gradient(to bottom, #f8f9fa 0%, #ffffff 100%);
      
      .message-item {
        display: flex;
        margin-bottom: 24px;
        animation: fadeInUp 0.3s ease-out;
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        &.user {
          flex-direction: row-reverse;
          
          .message-body {
            align-items: flex-end;
            
            .message-header {
              flex-direction: row-reverse;
            }
            
            .message-text {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: #fff;
              box-shadow: 0 2px 8px rgba(102, 126, 234, 0.2);
            }
          }
        }
        
        .message-avatar {
          margin: 0 12px;
          flex-shrink: 0;
        }
        
        .message-body {
          max-width: 60%;
          display: flex;
          flex-direction: column;
          
          .message-header {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 8px;
            
            .message-role {
              font-size: 14px;
              font-weight: 500;
              color: #303133;
            }
            
            .message-time {
              font-size: 12px;
              color: #909399;
            }
          }
          
          .message-text {
            background-color: #fff;
            padding: 14px 18px;
            border-radius: 12px;
            word-wrap: break-word;
            line-height: 1.8;
            color: #303133;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            border: 1px solid #ebeef5;
            transition: all 0.3s;
            
            &:hover {
              box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
            }
          }
        }
      }
    }
    
    .input-area {
      border-top: 1px solid #e4e7ed;
      padding: 16px 20px;
      background-color: #fff;
      box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.04);
      
      .attachment-preview {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;
      }
      
      .input-toolbar {
        display: flex;
        gap: 8px;
        margin-bottom: 12px;
        
        :deep(.el-button) {
          transition: all 0.3s;
          
          &:hover {
            transform: scale(1.05);
          }
        }
      }
      
      .input-box {
        display: flex;
        gap: 12px;
        align-items: flex-start;
        
        :deep(.el-textarea) {
          flex: 1;
          
          .el-textarea__inner {
            border-radius: 8px;
            padding: 12px 16px;
            resize: none;
            transition: all 0.3s;
            
            &:focus {
              border-color: #409eff;
              box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
            }
          }
        }
        
        .el-button {
          height: auto;
          min-height: 80px;
          padding: 12px 24px;
          border-radius: 8px;
          transition: all 0.3s;
          
          &:not(:disabled):hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
          }
        }
      }
      
      .input-tip {
        margin-top: 8px;
        font-size: 12px;
        color: #909399;
      }
    }
  }
}
</style>