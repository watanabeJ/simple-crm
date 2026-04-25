<template>
  <div class="follow-ups-view">
    <div class="flex flex-between items-center mb-3">
      <h1 class="page-title">跟进记录</h1>
    </div>
    
    <div class="card">
      <div class="filter-section">
        <div class="filter-row">
          <div class="filter-item">
            <label>客户名称:</label>
            <input 
              type="text" 
              v-model="filters.customer_name" 
              @keyup.enter="loadFollowUps"
              placeholder="输入客户名称搜索"
              class="form-control"
            >
          </div>
          
          <div class="filter-item">
            <label>跟进时间:</label>
            <input 
              type="date" 
              v-model="filters.created_after" 
              @change="loadFollowUps"
              class="form-control"
            >
            <span class="filter-separator">至</span>
            <input 
              type="date" 
              v-model="filters.created_before" 
              @change="loadFollowUps"
              class="form-control"
            >
          </div>
          
          <div class="filter-item">
            <label>下次跟进:</label>
            <input 
              type="date" 
              v-model="filters.next_follow_up_after" 
              @change="loadFollowUps"
              class="form-control"
            >
            <span class="filter-separator">至</span>
            <input 
              type="date" 
              v-model="filters.next_follow_up_before" 
              @change="loadFollowUps"
              class="form-control"
            >
          </div>
        </div>
        
        <div class="filter-row">
          <div class="filter-item">
            <label>跟进类型:</label>
            <select v-model="filters.type" @change="loadFollowUps" class="form-control">
              <option value="">全部</option>
              <option value="电话">电话</option>
              <option value="微信">微信</option>
              <option value="面谈">面谈</option>
              <option value="短信">短信</option>
            </select>
          </div>
          
          <div class="filter-item">
            <label>排序方式:</label>
            <select v-model="filters.sort_by" @change="loadFollowUps" class="form-control">
              <option value="created_at">按跟进时间</option>
              <option value="next_follow_up">按下次跟进时间</option>
              <option value="type">按跟进类型</option>
            </select>
            <select v-model="filters.sort_order" @change="loadFollowUps" class="form-control">
              <option value="desc">降序</option>
              <option value="asc">升序</option>
            </select>
          </div>
          
          <div class="filter-item">
            <button @click="search" class="btn btn-primary btn-sm">
              搜索
            </button>
            <button @click="resetFilters" class="btn btn-secondary btn-sm">
              重置
            </button>
          </div>
        </div>
      </div>
    </div>
    
    <div v-if="loading" class="loading">
      加载中...
    </div>
    
    <div v-else-if="followUps.length === 0" class="empty-state">
      <p>暂无跟进记录</p>
    </div>
    
    <div v-else>
      <div class="follow-ups-stats">
        <span class="stats-text">共 {{ followUps.length }} 条记录</span>
      </div>
      
      <div class="follow-ups-list">
        <div 
          v-for="followUp in followUps" 
          :key="followUp.id" 
          class="follow-up-card"
        >
          <div class="follow-up-card-header">
            <div class="follow-up-customer">
              <div class="follow-up-type-icon" :class="getTypeClass(followUp.type)">
                {{ getFollowUpTypeIcon(followUp.type) }}
              </div>
              <div class="customer-info">
                <span class="customer-name">
                  <router-link :to="`/customers/${followUp.customer_id}`" class="customer-link">
                    {{ followUp.customer_name || '未知客户' }}
                  </router-link>
                </span>
                <span v-if="followUp.customer_phone" class="customer-phone">
                  📞 {{ followUp.customer_phone }}
                </span>
                <span v-if="followUp.status_name" class="customer-status" :style="{ backgroundColor: followUp.status_color + '20', color: followUp.status_color }">
                  {{ followUp.status_name }}
                </span>
              </div>
            </div>
            <div class="follow-up-actions">
              <router-link 
                :to="`/customers/${followUp.customer_id}`" 
                class="btn btn-secondary btn-sm"
              >
                查看客户
              </router-link>
              <button 
                @click="confirmDelete(followUp)" 
                class="btn btn-danger btn-sm"
              >
                删除
              </button>
            </div>
          </div>
          
          <div class="follow-up-card-body">
            <div class="follow-up-meta">
              <span class="follow-up-type-badge" :class="getTypeClass(followUp.type)">
                {{ followUp.type }}
              </span>
              <span class="follow-up-time">
                跟进时间: {{ formatDateTime(followUp.created_at) }}
              </span>
              <span v-if="followUp.next_follow_up" class="next-follow-up-time">
                下次跟进: {{ formatDateTime(followUp.next_follow_up) }}
              </span>
              <span v-if="followUp.probability_after !== null && followUp.probability_after !== undefined" class="probability-badge">
                成交概率: {{ followUp.probability_after }}%
              </span>
              <span v-if="followUp.follow_result" class="result-badge">
                跟进结果: {{ followUp.follow_result }}
              </span>
            </div>
            <div class="follow-up-content">
              <label>跟进内容:</label>
              <p>{{ followUp.content }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="closeDeleteConfirm">
      <div class="modal" style="max-width: 400px;">
        <div class="modal-header">
          <h3>确认删除</h3>
          <button @click="closeDeleteConfirm" class="modal-close">&times;</button>
        </div>
        
        <p style="margin-bottom: 1.5rem;">
          确定要删除这条跟进记录吗？此操作不可恢复。
        </p>
        
        <div class="modal-footer">
          <button @click="closeDeleteConfirm" class="btn btn-secondary">
            取消
          </button>
          <button @click="deleteFollowUp" class="btn btn-danger">
            确认删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { followUpApi } from '@/api/modules'

const route = useRoute()

const loading = ref(false)
const followUps = ref([])
const showDeleteConfirm = ref(false)
const followUpToDelete = ref(null)

const defaultFilters = () => ({
  customer_name: '',
  created_after: '',
  created_before: '',
  next_follow_up_after: '',
  next_follow_up_before: '',
  type: '',
  sort_by: 'created_at',
  sort_order: 'desc'
})

const filters = ref(defaultFilters())

const getFollowUpTypeIcon = (type) => {
  const icons = {
    '电话': '📞',
    '微信': '💬',
    '面谈': '🤝',
    '短信': '📱'
  }
  return icons[type] || '📝'
}

const getTypeClass = (type) => {
  const classes = {
    '电话': 'phone',
    '微信': 'wechat',
    '面谈': 'meeting',
    '短信': 'sms'
  }
  return classes[type] || 'default'
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN')
}

const formatDateTime = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const buildQueryParams = () => {
  const params = {}
  
  if (filters.value.customer_name && filters.value.customer_name.trim()) {
    params.customer_name = filters.value.customer_name.trim()
  }
  
  if (filters.value.created_after) {
    params.created_after = filters.value.created_after
  }
  
  if (filters.value.created_before) {
    params.created_before = filters.value.created_before
  }
  
  if (filters.value.next_follow_up_after) {
    params.next_follow_up_after = filters.value.next_follow_up_after
  }
  
  if (filters.value.next_follow_up_before) {
    params.next_follow_up_before = filters.value.next_follow_up_before
  }
  
  if (filters.value.type) {
    params.type = filters.value.type
  }
  
  if (filters.value.sort_by) {
    params.sort_by = filters.value.sort_by
  }
  
  if (filters.value.sort_order) {
    params.sort_order = filters.value.sort_order
  }
  
  return params
}

const loadFollowUps = async () => {
  loading.value = true
  try {
    const params = buildQueryParams()
    const response = await followUpApi.getAll(params)
    followUps.value = response.data
  } catch (error) {
    console.error('获取跟进记录列表失败:', error)
  } finally {
    loading.value = false
  }
}

const search = () => {
  loadFollowUps()
}

const resetFilters = () => {
  filters.value = defaultFilters()
  loadFollowUps()
}

const confirmDelete = (followUp) => {
  followUpToDelete.value = followUp
  showDeleteConfirm.value = true
}

const closeDeleteConfirm = () => {
  showDeleteConfirm.value = false
  followUpToDelete.value = null
}

const deleteFollowUp = async () => {
  if (!followUpToDelete.value) return
  
  try {
    await followUpApi.delete(followUpToDelete.value.id)
    closeDeleteConfirm()
    loadFollowUps()
  } catch (error) {
    console.error('删除跟进记录失败:', error)
    alert('删除失败，请稍后重试')
  }
}

watch(
  () => route.path,
  (newPath) => {
    if (newPath === '/follow-ups') {
      loadFollowUps()
    }
  }
)

onMounted(() => {
  loadFollowUps()
})
</script>

<style scoped>
.follow-ups-view {
  min-height: calc(100vh - 200px);
}

.filter-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.filter-item label {
  font-size: 0.85rem;
  color: #6c757d;
  white-space: nowrap;
}

.filter-section .form-control {
  width: auto;
  min-width: 120px;
  padding: 0.4rem 0.6rem;
  font-size: 0.85rem;
}

.filter-section input[type="text"] {
  min-width: 180px;
}

.filter-section input[type="date"] {
  min-width: 130px;
}

.filter-separator {
  font-size: 0.85rem;
  color: #6c757d;
}

.filter-section .btn-sm {
  padding: 0.35rem 0.8rem;
  font-size: 0.8rem;
}

.follow-ups-stats {
  margin-bottom: 1rem;
  padding: 0.5rem 0;
}

.stats-text {
  font-size: 0.85rem;
  color: #6c757d;
}

.follow-ups-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.follow-up-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.follow-up-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 1rem 1.2rem;
  background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
  border-bottom: 1px solid #e9ecef;
  flex-wrap: wrap;
  gap: 1rem;
}

.follow-up-customer {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.follow-up-type-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  flex-shrink: 0;
}

.follow-up-type-icon.phone {
  background: #3498db20;
}

.follow-up-type-icon.wechat {
  background: #2ecc7120;
}

.follow-up-type-icon.meeting {
  background: #9b59b620;
}

.follow-up-type-icon.sms {
  background: #e67e2220;
}

.follow-up-type-icon.default {
  background: #6c757d20;
}

.customer-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.customer-name {
  font-weight: 600;
  font-size: 1.1rem;
}

.customer-link {
  color: #2c3e50;
  text-decoration: none;
}

.customer-link:hover {
  color: #667eea;
  text-decoration: underline;
}

.customer-phone {
  font-size: 0.85rem;
  color: #6c757d;
}

.customer-status {
  font-size: 0.75rem;
  padding: 0.15rem 0.5rem;
  border-radius: 4px;
  font-weight: 500;
  width: fit-content;
}

.follow-up-actions {
  display: flex;
  gap: 0.5rem;
}

.follow-up-card-body {
  padding: 1rem 1.2rem;
}

.follow-up-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
  align-items: center;
}

.follow-up-type-badge {
  font-size: 0.8rem;
  padding: 0.25rem 0.6rem;
  border-radius: 4px;
  font-weight: 500;
  color: white;
}

.follow-up-type-badge.phone {
  background: #3498db;
}

.follow-up-type-badge.wechat {
  background: #2ecc71;
}

.follow-up-type-badge.meeting {
  background: #9b59b6;
}

.follow-up-type-badge.sms {
  background: #e67e22;
}

.follow-up-type-badge.default {
  background: #6c757d;
}

.follow-up-time {
  font-size: 0.85rem;
  color: #6c757d;
}

.next-follow-up-time {
  font-size: 0.85rem;
  color: #e67e22;
  font-weight: 500;
}

.probability-badge {
  font-size: 0.8rem;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  background: #f39c1220;
  color: #e67e22;
  font-weight: 500;
}

.result-badge {
  font-size: 0.8rem;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  background: #667eea20;
  color: #667eea;
  font-weight: 500;
}

.follow-up-content {
  padding: 0.75rem;
  background: #f8f9fa;
  border-radius: 6px;
}

.follow-up-content label {
  font-size: 0.8rem;
  color: #6c757d;
  display: block;
  margin-bottom: 0.25rem;
}

.follow-up-content p {
  margin: 0;
  color: #495057;
  line-height: 1.6;
  white-space: pre-wrap;
}

.loading,
.empty-state {
  padding: 3rem;
  text-align: center;
  color: #95a5a6;
}

.btn-sm {
  padding: 0.35rem 0.7rem;
  font-size: 0.8rem;
}

@media (max-width: 768px) {
  .filter-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-item {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-section .form-control {
    width: 100% !important;
  }
  
  .follow-up-card-header {
    flex-direction: column;
  }
  
  .follow-up-actions {
    width: 100%;
  }
  
  .follow-up-actions .btn {
    flex: 1;
    text-align: center;
  }
  
  .follow-up-meta {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
