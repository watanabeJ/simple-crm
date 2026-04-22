<template>
  <div class="customers-view">
    <div class="flex flex-between items-center mb-3">
      <h1 class="page-title">客户管理</h1>
      <button @click="openAddModal" class="btn btn-primary">
        + 添加客户
      </button>
    </div>
    
    <div class="card">
      <div class="filter-section">
        <label for="status-filter">状态筛选:</label>
        <select id="status-filter" v-model="selectedStatus" @change="filterCustomers" class="form-control" style="width: 200px;">
          <option value="">全部状态</option>
          <option v-for="status in statuses" :key="status.id" :value="status.id">
            {{ status.name }}
          </option>
        </select>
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
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { customerApi, statusApi } from '@/api/modules'

const router = useRouter()

const loading = ref(false)
const customers = ref([])
const statuses = ref([])
const selectedStatus = ref('')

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

const loadCustomers = async () => {
  loading.value = true
  try {
    const params = {}
    if (selectedStatus.value) {
      params.status_id = selectedStatus.value
    }
    
    const response = await customerApi.getAll(params)
    customers.value = response.data
  } catch (error) {
    console.error('获取客户列表失败:', error)
  } finally {
    loading.value = false
  }
}

const filterCustomers = () => {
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

onMounted(() => {
  loadStatuses()
  loadCustomers()
})
</script>

<style scoped>
.filter-section {
  display: flex;
  align-items: center;
  gap: 1rem;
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
