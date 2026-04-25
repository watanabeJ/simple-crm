<template>
  <div class="customers-view">
    <div class="flex flex-between items-center mb-3">
      <h1 class="page-title">客户管理</h1>
      <button @click="openAddModal" class="btn btn-primary">
        + 添加客户
      </button>
    </div>
    
    <div class="card">
      <div class="status-tabs">
        <button 
          class="status-tab" 
          :class="{ active: activeTab === 'all' }"
          @click="switchTab('all')"
        >
          总览
        </button>
        <button 
          v-for="status in activeStatuses" 
          :key="status.id"
          class="status-tab" 
          :class="{ active: activeTab === status.id }"
          @click="switchTab(status.id)"
        >
          <span class="status-dot" :style="{ backgroundColor: status.color }"></span>
          {{ status.name }}
        </button>
      </div>
      
      <div v-if="activeTab === 'all'" class="filter-section">
        <div class="filter-row">
          <div class="filter-item">
            <label>状态:</label>
            <select v-model="filters.status_id" @change="applyFilters" class="form-control">
              <option value="">全部状态</option>
              <option v-for="status in statuses" :key="status.id" :value="status.id">
                {{ status.name }}
              </option>
            </select>
          </div>
          
          <div class="filter-item">
            <label>成交概率:</label>
            <select v-model="filters.probability_range" @change="applyFilters" class="form-control">
              <option value="">全部</option>
              <option value="high">高 (≥70%)</option>
              <option value="medium">中 (40%-69%)</option>
              <option value="low">低 (<40%)</option>
            </select>
          </div>
          
          <div class="filter-item">
            <label>更新时间:</label>
            <input type="date" v-model="filters.updated_after" @change="applyFilters" class="form-control">
            <span>至</span>
            <input type="date" v-model="filters.updated_before" @change="applyFilters" class="form-control">
          </div>
        </div>
        
        <div class="filter-row">
          <div class="filter-item">
            <label>排序:</label>
            <select v-model="filters.sort_by" @change="applyFilters" class="form-control">
              <option value="updated_at">最近更新</option>
              <option value="created_at">创建时间</option>
              <option value="probability">成交概率</option>
              <option value="name">客户姓名</option>
            </select>
            <select v-model="filters.sort_order" @change="applyFilters" class="form-control" style="width: 100px;">
              <option value="desc">降序</option>
              <option value="asc">升序</option>
            </select>
          </div>
          
          <div class="filter-item">
            <button @click="resetFilters" class="btn btn-secondary btn-sm">
              重置筛选
            </button>
          </div>
        </div>
      </div>
    </div>
    
    <div v-if="loading" class="loading">
      加载中...
    </div>
    
    <div v-else-if="customers.length === 0" class="empty-state">
      <p>暂无客户数据</p>
      <button @click="openAddModal" class="btn btn-primary">添加第一个客户</button>
    </div>
    
    <div v-else class="customers-list">
      <table class="table">
        <thead>
          <tr>
            <th>客户姓名</th>
            <th>联系电话</th>
            <th>状态</th>
            <th>成交概率</th>
            <th>预算范围</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="customer in customers" :key="customer.id">
            <td>
              <router-link :to="`/customers/${customer.id}`" class="customer-name-link">
                {{ customer.name }}
              </router-link>
            </td>
            <td>{{ customer.phone || '-' }}</td>
            <td>
              <span class="badge" :style="{ backgroundColor: customer.status_color }">
                {{ customer.status_name || '未设置' }}
              </span>
            </td>
            <td>
              <div class="probability-bar">
                <div 
                  class="probability-fill" 
                  :style="{ width: customer.probability + '%', backgroundColor: getProbabilityColor(customer.probability) }"
                ></div>
                <span class="probability-text">{{ customer.probability }}%</span>
              </div>
            </td>
            <td>{{ customer.budget || '-' }}</td>
            <td>{{ formatDate(customer.updated_at) }}</td>
            <td>
              <div class="action-buttons">
                <router-link :to="`/customers/${customer.id}`" class="btn btn-secondary btn-sm">
                  详情
                </router-link>
                <button @click="openEditModal(customer)" class="btn btn-secondary btn-sm">
                  编辑
                </button>
                <button @click="confirmDelete(customer)" class="btn btn-danger btn-sm">
                  删除
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ isEdit ? '编辑客户' : '添加客户' }}</h3>
          <button @click="closeModal" class="modal-close">&times;</button>
        </div>
        
        <form @submit.prevent="handleSubmit">
          <div class="form-group">
            <label for="name">客户姓名 *</label>
            <input 
              type="text" 
              id="name" 
              v-model="formData.name" 
              class="form-control" 
              required
              placeholder="请输入客户姓名"
            >
          </div>
          
          <div class="form-group">
            <label for="phone">联系电话</label>
            <input 
              type="tel" 
              id="phone" 
              v-model="formData.phone" 
              class="form-control"
              placeholder="请输入联系电话"
            >
          </div>
          
          <div class="form-group">
            <label for="email">电子邮箱</label>
            <input 
              type="email" 
              id="email" 
              v-model="formData.email" 
              class="form-control"
              placeholder="请输入电子邮箱"
            >
          </div>
          
          <div class="form-group">
            <label for="source">客户来源</label>
            <input 
              type="text" 
              id="source" 
              v-model="formData.source" 
              class="form-control"
              placeholder="如：网络、朋友介绍、售楼处等"
            >
          </div>
          
          <div class="form-group">
            <label for="status_id">客户状态</label>
            <select id="status_id" v-model="formData.status_id" class="form-control">
              <option value="">请选择状态</option>
              <option v-for="status in statuses" :key="status.id" :value="status.id">
                {{ status.name }}
              </option>
            </select>
          </div>
          
          <div class="form-group">
            <label for="budget">预算范围</label>
            <input 
              type="text" 
              id="budget" 
              v-model="formData.budget" 
              class="form-control"
              placeholder="如：50-100万、100-200万等"
            >
          </div>
          
          <div class="form-group">
            <label for="probability">成交概率 (%)</label>
            <input 
              type="number" 
              id="probability" 
              v-model.number="formData.probability" 
              class="form-control"
              min="0" 
              max="100"
              placeholder="0-100"
            >
          </div>
          
          <div class="form-group">
            <label for="requirement">需求描述</label>
            <textarea 
              id="requirement" 
              v-model="formData.requirement" 
              class="form-control" 
              rows="3"
              placeholder="请描述客户的购房需求"
            ></textarea>
          </div>
          
          <div class="modal-footer">
            <button type="button" @click="closeModal" class="btn btn-secondary">
              取消
            </button>
            <button type="submit" class="btn btn-primary">
              {{ isEdit ? '保存修改' : '添加客户' }}
            </button>
          </div>
        </form>
      </div>
    </div>
    
    <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="closeDeleteConfirm">
      <div class="modal" style="max-width: 400px;">
        <div class="modal-header">
          <h3>确认删除</h3>
          <button @click="closeDeleteConfirm" class="modal-close">&times;</button>
        </div>
        
        <p style="margin-bottom: 1.5rem;">
          确定要删除客户 <strong>{{ customerToDelete?.name }}</strong> 吗？
          <br>
          <small style="color: #6c757d;">此操作不可恢复，所有相关的跟进记录和提醒也将被删除。</small>
        </p>
        
        <div class="modal-footer">
          <button @click="closeDeleteConfirm" class="btn btn-secondary">
            取消
          </button>
          <button @click="deleteCustomer" class="btn btn-danger">
            确认删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { customerApi, statusApi } from '@/api/modules'

const router = useRouter()
const route = useRoute()

const loading = ref(false)
const customers = ref([])
const statuses = ref([])
const activeTab = ref('all')

const showModal = ref(false)
const isEdit = ref(false)
const editingCustomerId = ref(null)

const showDeleteConfirm = ref(false)
const customerToDelete = ref(null)

const defaultFormData = () => ({
  name: '',
  phone: '',
  email: '',
  source: '',
  status_id: '',
  budget: '',
  probability: 50,
  requirement: ''
})

const formData = ref(defaultFormData())

const filters = ref({
  status_id: '',
  probability_range: '',
  updated_after: '',
  updated_before: '',
  sort_by: 'updated_at',
  sort_order: 'desc'
})

const activeStatuses = computed(() => {
  return statuses.value.filter(s => s.name !== '已成交' && s.name !== '已流失')
})

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN')
}

const getProbabilityColor = (probability) => {
  if (probability >= 70) return '#2ecc71'
  if (probability >= 40) return '#f39c12'
  return '#e74c3c'
}

const loadStatuses = async () => {
  try {
    const response = await statusApi.getAll()
    statuses.value = response.data
  } catch (error) {
    console.error('获取客户状态失败:', error)
  }
}

const buildQueryParams = () => {
  const params = {
    sort_by: filters.value.sort_by,
    sort_order: filters.value.sort_order
  }
  
  if (activeTab.value !== 'all') {
    params.status_id = activeTab.value
  } else if (filters.value.status_id) {
    params.status_id = filters.value.status_id
  }
  
  if (filters.value.probability_range === 'high') {
    params.min_probability = 70
  } else if (filters.value.probability_range === 'medium') {
    params.min_probability = 40
    params.max_probability = 69
  } else if (filters.value.probability_range === 'low') {
    params.max_probability = 39
  }
  
  if (filters.value.updated_after) {
    params.updated_after = filters.value.updated_after
  }
  if (filters.value.updated_before) {
    params.updated_before = filters.value.updated_before
  }
  
  return params
}

const buildUrlParams = () => {
  const params = {}
  
  if (activeTab.value !== 'all') {
    params.tab = activeTab.value
  }
  
  if (activeTab.value === 'all' && filters.value.status_id) {
    params.status = filters.value.status_id
  }
  
  if (filters.value.probability_range) {
    params.prob = filters.value.probability_range
  }
  
  if (filters.value.updated_after) {
    params.from = filters.value.updated_after
  }
  if (filters.value.updated_before) {
    params.to = filters.value.updated_before
  }
  
  if (filters.value.sort_by && filters.value.sort_by !== 'updated_at') {
    params.sort = filters.value.sort_by
  }
  
  if (filters.value.sort_order && filters.value.sort_order !== 'desc') {
    params.order = filters.value.sort_order
  }
  
  return params
}

const loadFromUrl = () => {
  const query = route.query
  
  if (query.tab) {
    activeTab.value = query.tab
  } else {
    activeTab.value = 'all'
  }
  
  if (activeTab.value === 'all') {
    filters.value.status_id = query.status || ''
  } else {
    filters.value.status_id = ''
  }
  
  filters.value.probability_range = query.prob || ''
  filters.value.updated_after = query.from || ''
  filters.value.updated_before = query.to || ''
  filters.value.sort_by = query.sort || 'updated_at'
  filters.value.sort_order = query.order || 'desc'
}

const updateUrl = () => {
  const params = buildUrlParams()
  
  router.replace({
    path: '/customers',
    query: Object.keys(params).length > 0 ? params : {}
  })
}

const loadCustomers = async () => {
  loading.value = true
  try {
    const params = buildQueryParams()
    console.log('[客户列表] 请求参数:', JSON.stringify(params, null, 2))
    const response = await customerApi.getAll(params)
    console.log('[客户列表] 返回数据数:', response.data?.length || 0)
    customers.value = response.data
    
    updateUrl()
  } catch (error) {
    console.error('获取客户列表失败:', error)
  } finally {
    loading.value = false
  }
}

const switchTab = (tabId) => {
  activeTab.value = tabId
  if (tabId !== 'all') {
    filters.value.status_id = ''
  }
  loadCustomers()
}

const applyFilters = () => {
  loadCustomers()
}

const resetFilters = () => {
  filters.value = {
    status_id: '',
    probability_range: '',
    updated_after: '',
    updated_before: '',
    sort_by: 'updated_at',
    sort_order: 'desc'
  }
  activeTab.value = 'all'
  loadCustomers()
}

const openAddModal = () => {
  isEdit.value = false
  editingCustomerId.value = null
  formData.value = defaultFormData()
  showModal.value = true
}

const openEditModal = (customer) => {
  isEdit.value = true
  editingCustomerId.value = customer.id
  formData.value = {
    name: customer.name || '',
    phone: customer.phone || '',
    email: customer.email || '',
    source: customer.source || '',
    status_id: customer.status_id || '',
    budget: customer.budget || '',
    probability: customer.probability || 50,
    requirement: customer.requirement || ''
  }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  formData.value = defaultFormData()
}

const handleSubmit = async () => {
  if (!formData.value.name) {
    alert('请输入客户姓名')
    return
  }
  
  try {
    const data = {
      ...formData.value,
      status_id: formData.value.status_id || null
    }
    
    if (isEdit.value && editingCustomerId.value) {
      await customerApi.update(editingCustomerId.value, data)
    } else {
      await customerApi.create(data)
    }
    
    closeModal()
    loadCustomers()
  } catch (error) {
    console.error('保存客户失败:', error)
    alert('保存失败，请稍后重试')
  }
}

const confirmDelete = (customer) => {
  customerToDelete.value = customer
  showDeleteConfirm.value = true
}

const closeDeleteConfirm = () => {
  showDeleteConfirm.value = false
  customerToDelete.value = null
}

const deleteCustomer = async () => {
  if (!customerToDelete.value) return
  
  try {
    await customerApi.delete(customerToDelete.value.id)
    closeDeleteConfirm()
    loadCustomers()
  } catch (error) {
    console.error('删除客户失败:', error)
    alert('删除失败，请稍后重试')
  }
}

watch(
  () => route.path,
  (newPath) => {
    if (newPath === '/customers') {
      loadFromUrl()
      loadStatuses()
      loadCustomers()
    }
  }
)

onMounted(() => {
  loadFromUrl()
  loadStatuses()
  loadCustomers()
})
</script>

<style scoped>
.status-tabs {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #dee2e6;
}

.status-tab {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  border: 1px solid #dee2e6;
  border-radius: 6px;
  background: white;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.9rem;
}

.status-tab:hover {
  border-color: #667eea;
  color: #667eea;
}

.status-tab.active {
  background: #667eea;
  border-color: #667eea;
  color: white;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.filter-section {
  margin-top: 1rem;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 0.75rem;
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

.filter-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.filter-section .form-control {
  width: auto;
  min-width: 120px;
  padding: 0.4rem 0.6rem;
  font-size: 0.85rem;
}

.filter-section input[type="date"] {
  min-width: 140px;
}

.filter-section .btn-sm {
  padding: 0.35rem 0.8rem;
  font-size: 0.8rem;
}

.filter-section {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 8px;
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
    width: 100%;
  }
}

.filter-section {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.customer-name-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.customer-name-link:hover {
  text-decoration: underline;
}

.probability-bar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.probability-fill {
  height: 8px;
  border-radius: 4px;
  transition: width 0.3s ease;
  width: 50px;
}

.probability-text {
  font-size: 0.85rem;
  font-weight: 500;
}

.action-buttons {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.btn-sm {
  padding: 0.3rem 0.7rem;
  font-size: 0.8rem;
}

@media (max-width: 768px) {
  .filter-section {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-section .form-control {
    width: 100% !important;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .action-buttons .btn {
    width: 100%;
    text-align: center;
  }
}
</style>
