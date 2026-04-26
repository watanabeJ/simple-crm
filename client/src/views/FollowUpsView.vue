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
      
      <table class="table compact-table">
        <thead>
          <tr>
            <th style="width: 80px;">类型</th>
            <th>客户姓名</th>
            <th style="width: 120px;">联系电话</th>
            <th style="width: 160px;">跟进时间</th>
            <th>跟进内容</th>
            <th style="width: 160px;">下次跟进</th>
            <th style="width: 80px;">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="followUp in followUps" :key="followUp.id" class="follow-up-row">
            <td>
              <span class="type-badge" :class="getTypeClass(followUp.type)" :title="followUp.type">
                {{ getFollowUpTypeIcon(followUp.type) }}
              </span>
            </td>
            <td>
              <router-link :to="`/customers/${followUp.customer_id}`" class="customer-link">
                {{ followUp.customer_name || '未知客户' }}
              </router-link>
              <span v-if="followUp.status_name" class="status-badge" :style="{ backgroundColor: followUp.status_color + '20', color: followUp.status_color }">
                {{ followUp.status_name }}
              </span>
              <span v-if="followUp.follow_result" class="result-badge" :class="getResultClass(followUp.follow_result)">
                {{ getResultLabel(followUp.follow_result) }}
              </span>
            </td>
            <td>{{ followUp.customer_phone || '-' }}</td>
            <td class="time-cell">{{ formatDateTime(followUp.created_at) }}</td>
            <td>
              <div class="content-cell">
                <span class="content-text">{{ followUp.content }}</span>
              </div>
            </td>
            <td>
              <span v-if="followUp.next_follow_up" class="next-follow-up-cell">
                ⏰ {{ formatDateTime(followUp.next_follow_up) }}
              </span>
              <span v-else class="text-muted">-</span>
            </td>
            <td>
              <div class="action-buttons">
                <router-link 
                  :to="`/customers/${followUp.customer_id}`" 
                  class="btn btn-secondary btn-xs"
                  title="查看客户"
                >
                  查看
                </router-link>
                <button 
                  @click="confirmDelete(followUp)" 
                  class="btn btn-danger btn-xs"
                  title="删除记录"
                >
                  删除
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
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

const getResultLabel = (result) => {
  const labels = {
    '继续跟进': '跟进中',
    '已预约看房': '已预约',
    '需要再考虑': '需考虑',
    '已成交': '已成交',
    '无意向': '已流失'
  }
  return labels[result] || result
}

const getResultClass = (result) => {
  const classes = {
    '继续跟进': 'result-follow-up',
    '已预约看房': 'result-appointment',
    '需要再考虑': 'result-consider',
    '已成交': 'result-closed',
    '无意向': 'result-lost'
  }
  return classes[result] || ''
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
  margin-bottom: 0.75rem;
  padding: 0.25rem 0;
}

.stats-text {
  font-size: 0.85rem;
  color: #6c757d;
}

.compact-table {
  font-size: 0.85rem;
}

.compact-table th,
.compact-table td {
  padding: 0.5rem 0.75rem;
  vertical-align: middle;
}

.follow-up-row:hover {
  background-color: #f8f9fa;
}

.type-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  font-size: 1rem;
}

.type-badge.phone {
  background: #3498db20;
}

.type-badge.wechat {
  background: #2ecc7120;
}

.type-badge.meeting {
  background: #9b59b620;
}

.type-badge.sms {
  background: #e67e2220;
}

.type-badge.default {
  background: #6c757d20;
}

.customer-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
  margin-right: 0.5rem;
}

.customer-link:hover {
  text-decoration: underline;
}

.status-badge {
  font-size: 0.7rem;
  padding: 0.15rem 0.4rem;
  border-radius: 4px;
  font-weight: 500;
  margin-right: 0.35rem;
}

.result-badge {
  font-size: 0.7rem;
  padding: 0.15rem 0.4rem;
  border-radius: 4px;
  font-weight: 500;
  color: white;
}

.result-badge.result-follow-up {
  background-color: #f39c12;
}

.result-badge.result-appointment {
  background-color: #e67e22;
}

.result-badge.result-consider {
  background-color: #3498db;
}

.result-badge.result-closed {
  background-color: #2ecc71;
}

.result-badge.result-lost {
  background-color: #e74c3c;
}

.time-cell {
  white-space: nowrap;
  color: #6c757d;
  font-size: 0.8rem;
}

.content-cell {
  max-width: 350px;
}

.content-text {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: #495057;
  line-height: 1.5;
}

.next-follow-up-cell {
  white-space: nowrap;
  color: #e67e22;
  font-weight: 500;
  font-size: 0.8rem;
}

.text-muted {
  color: #adb5bd;
}

.action-buttons {
  display: flex;
  gap: 0.3rem;
}

.btn-xs {
  padding: 0.2rem 0.4rem;
  font-size: 0.75rem;
}

.loading,
.empty-state {
  padding: 3rem;
  text-align: center;
  color: #95a5a6;
}

@media (max-width: 1024px) {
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
  
  .compact-table {
    display: block;
    overflow-x: auto;
  }
  
  .content-cell {
    max-width: 200px;
  }
}

@media (max-width: 768px) {
  .filter-section {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-section .form-control {
    width: 100% !important;
  }
}
</style>
