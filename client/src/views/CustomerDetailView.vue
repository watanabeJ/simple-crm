<template>
  <div class="customer-detail-view">
    <div class="flex flex-between items-center mb-3">
      <div>
        <router-link to="/customers" class="btn btn-secondary btn-sm mb-2">
          ← 返回客户列表
        </router-link>
        <h1 class="page-title" style="margin-bottom: 0;">客户详情</h1>
      </div>
      <div class="action-buttons">
        <button @click="openAddFollowUpModal" class="btn btn-primary">
          + 记录沟通
        </button>
        <button @click="openEditModal" class="btn btn-secondary">
          编辑客户
        </button>
      </div>
    </div>
    
    <div v-if="loading" class="loading">
      加载中...
    </div>
    
    <div v-else-if="!customer" class="empty-state">
      <p>客户不存在</p>
      <router-link to="/customers" class="btn btn-primary">返回客户列表</router-link>
    </div>
    
    <div v-else>
      <div class="card">
        <h2>基本信息</h2>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">客户姓名</span>
            <span class="info-value">{{ customer.name }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">联系电话</span>
            <span class="info-value">{{ customer.phone || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">电子邮箱</span>
            <span class="info-value">{{ customer.email || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">客户来源</span>
            <span class="info-value">{{ customer.source || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">当前状态</span>
            <span class="info-value">
              <span class="badge" :style="{ backgroundColor: customer.status_color }">
                {{ customer.status_name || '未设置' }}
              </span>
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">预算范围</span>
            <span class="info-value">{{ customer.budget || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">成交概率</span>
            <span class="info-value">
              <div class="probability-display">
                <div 
                  class="probability-bar" 
                  :style="{ width: customer.probability + '%', backgroundColor: getProbabilityColor(customer.probability) }"
                ></div>
                <span class="probability-text">{{ customer.probability }}%</span>
              </div>
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">更新时间</span>
            <span class="info-value">{{ formatDate(customer.updated_at) }}</span>
          </div>
        </div>
        
        <div v-if="customer.requirement" class="requirement-section">
          <span class="info-label">需求描述</span>
          <p class="requirement-text">{{ customer.requirement }}</p>
        </div>
      </div>
      
      <div class="card">
        <div class="flex flex-between items-center mb-2">
          <h2>沟通记录</h2>
          <button @click="openAddFollowUpModal" class="btn btn-primary btn-sm">
            + 添加记录
          </button>
        </div>
        
        <div v-if="followUpsLoading" class="loading">
          加载中...
        </div>
        
        <div v-else-if="followUps.length === 0" class="empty-state" style="padding: 1.5rem;">
          <p>暂无沟通记录</p>
        </div>
        
        <div v-else class="follow-ups-list">
          <div v-for="followUp in followUps" :key="followUp.id" class="follow-up-item">
            <div class="follow-up-header">
              <span class="follow-up-type">
                {{ getFollowUpTypeIcon(followUp.type) }} {{ followUp.type }}
              </span>
              <span v-if="followUp.follow_result" class="follow-up-result" :class="getResultClass(followUp.follow_result)">
                {{ getResultLabel(followUp.follow_result) }}
              </span>
              <span class="follow-up-time">{{ formatDate(followUp.created_at) }}</span>
            </div>
            <div class="follow-up-content">{{ followUp.content }}</div>
            <div class="follow-up-footer">
              <div v-if="followUp.next_follow_up" class="next-follow-up">
                ⏰ 下次跟进: {{ formatDate(followUp.next_follow_up) }}
              </div>
              <div v-if="followUp.probability_after !== null" class="probability-change">
                成交概率: {{ followUp.probability_after }}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div v-if="showEditModal" class="modal-overlay" @click.self="closeEditModal">
      <div class="modal">
        <div class="modal-header">
          <h3>编辑客户信息</h3>
          <button @click="closeEditModal" class="modal-close">&times;</button>
        </div>
        
        <form @submit.prevent="handleEditSubmit">
          <div class="form-group">
            <label for="edit-name">客户姓名 *</label>
            <input 
              type="text" 
              id="edit-name" 
              v-model="editForm.name" 
              class="form-control" 
              required
            >
          </div>
          
          <div class="form-group">
            <label for="edit-phone">联系电话</label>
            <input 
              type="tel" 
              id="edit-phone" 
              v-model="editForm.phone" 
              class="form-control"
            >
          </div>
          
          <div class="form-group">
            <label for="edit-email">电子邮箱</label>
            <input 
              type="email" 
              id="edit-email" 
              v-model="editForm.email" 
              class="form-control"
            >
          </div>
          
          <div class="form-group">
            <label for="edit-source">客户来源</label>
            <input 
              type="text" 
              id="edit-source" 
              v-model="editForm.source" 
              class="form-control"
            >
          </div>
          
          <div class="form-group">
            <label for="edit-status_id">客户状态</label>
            <select id="edit-status_id" v-model="editForm.status_id" class="form-control">
              <option value="">请选择状态</option>
              <option v-for="status in statuses" :key="status.id" :value="status.id">
                {{ status.name }}
              </option>
            </select>
          </div>
          
          <div class="form-group">
            <label for="edit-budget">预算范围</label>
            <input 
              type="text" 
              id="edit-budget" 
              v-model="editForm.budget" 
              class="form-control"
            >
          </div>
          
          <div class="form-group">
            <label for="edit-probability">成交概率 (%)</label>
            <input 
              type="number" 
              id="edit-probability" 
              v-model.number="editForm.probability" 
              class="form-control"
              min="0" 
              max="100"
            >
          </div>
          
          <div class="form-group">
            <label for="edit-requirement">需求描述</label>
            <textarea 
              id="edit-requirement" 
              v-model="editForm.requirement" 
              class="form-control" 
              rows="3"
            ></textarea>
          </div>
          
          <div class="modal-footer">
            <button type="button" @click="closeEditModal" class="btn btn-secondary">
              取消
            </button>
            <button type="submit" class="btn btn-primary">
              保存修改
            </button>
          </div>
        </form>
      </div>
    </div>
    
    <div v-if="showFollowUpModal" class="modal-overlay" @click.self="closeFollowUpModal">
      <div class="modal">
        <div class="modal-header">
          <h3>记录沟通内容</h3>
          <button @click="closeFollowUpModal" class="modal-close">&times;</button>
        </div>
        
        <form @submit.prevent="handleFollowUpSubmit">
          <div class="form-group">
            <label for="follow-up-type">沟通方式 *</label>
            <select id="follow-up-type" v-model="followUpForm.type" class="form-control" required>
              <option value="">请选择沟通方式</option>
              <option value="电话">电话</option>
              <option value="微信">微信</option>
              <option value="面谈">面谈</option>
              <option value="短信">短信</option>
            </select>
          </div>
          
          <div class="form-group">
            <label for="follow-up-result">跟进结果 <span style="color: #e74c3c;">*</span></label>
            <select id="follow-up-result" v-model="followUpForm.follow_result" class="form-control" required>
              <option value="">请选择跟进结果</option>
              <option value="继续跟进">继续跟进</option>
              <option value="已预约看房">已预约看房</option>
              <option value="需要再考虑">需要再考虑</option>
              <option value="已成交">已成交</option>
              <option value="无意向">无意向（流失）</option>
            </select>
          </div>
          
          <div class="form-group">
            <label for="follow-up-content">沟通内容 *</label>
            <textarea 
              id="follow-up-content" 
              v-model="followUpForm.content" 
              class="form-control" 
              rows="4"
              required
              placeholder="请详细记录本次沟通内容..."
            ></textarea>
          </div>
          
          <div class="form-group">
            <label for="follow-up-next">下次跟进时间</label>
            <input 
              type="datetime-local" 
              id="follow-up-next" 
              v-model="followUpForm.next_follow_up" 
              class="form-control"
            >
          </div>
          
          <div class="form-group">
            <label for="follow-up-probability">沟通后成交概率 (%)</label>
            <input 
              type="number" 
              id="follow-up-probability" 
              v-model.number="followUpForm.probability_after" 
              class="form-control"
              min="0" 
              max="100"
              :placeholder="`当前: ${customer?.probability || 50}%`"
            >
          </div>
          
          <div class="modal-footer">
            <button type="button" @click="closeFollowUpModal" class="btn btn-secondary">
              取消
            </button>
            <button type="submit" class="btn btn-primary">
              保存记录
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { customerApi, followUpApi, statusApi } from '@/api/modules'

const route = useRoute()

const loading = ref(false)
const followUpsLoading = ref(false)
const customer = ref(null)
const followUps = ref([])
const statuses = ref([])

const showEditModal = ref(false)
const showFollowUpModal = ref(false)

const editForm = ref({
  name: '',
  phone: '',
  email: '',
  source: '',
  status_id: '',
  budget: '',
  probability: 50,
  requirement: ''
})

const followUpForm = ref({
  type: '',
  follow_result: '',
  content: '',
  next_follow_up: '',
  probability_after: null
})

const formatDate = (dateString) => {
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

const getProbabilityColor = (probability) => {
  if (probability >= 70) return '#2ecc71'
  if (probability >= 40) return '#f39c12'
  return '#e74c3c'
}

const getFollowUpTypeIcon = (type) => {
  const icons = {
    '电话': '📞',
    '微信': '💬',
    '面谈': '🤝',
    '短信': '📱'
  }
  return icons[type] || '📝'
}

const getResultLabel = (result) => {
  const labels = {
    '继续跟进': '继续跟进',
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

const loadStatuses = async () => {
  try {
    const response = await statusApi.getAll()
    statuses.value = response.data
  } catch (error) {
    console.error('获取客户状态失败:', error)
  }
}

const loadCustomer = async () => {
  const customerId = route.params.id
  if (!customerId) return
  
  loading.value = true
  try {
    const response = await customerApi.getById(customerId)
    customer.value = response.data
  } catch (error) {
    console.error('获取客户详情失败:', error)
  } finally {
    loading.value = false
  }
}

const loadFollowUps = async () => {
  const customerId = route.params.id
  if (!customerId) return
  
  followUpsLoading.value = true
  try {
    const response = await followUpApi.getByCustomerId(customerId)
    followUps.value = response.data
  } catch (error) {
    console.error('获取跟进记录失败:', error)
  } finally {
    followUpsLoading.value = false
  }
}

const openEditModal = () => {
  if (!customer.value) return
  
  editForm.value = {
    name: customer.value.name || '',
    phone: customer.value.phone || '',
    email: customer.value.email || '',
    source: customer.value.source || '',
    status_id: customer.value.status_id || '',
    budget: customer.value.budget || '',
    probability: customer.value.probability || 50,
    requirement: customer.value.requirement || ''
  }
  showEditModal.value = true
}

const closeEditModal = () => {
  showEditModal.value = false
}

const handleEditSubmit = async () => {
  if (!editForm.value.name) {
    alert('请输入客户姓名')
    return
  }
  
  const customerId = route.params.id
  if (!customerId) return
  
  try {
    const data = {
      ...editForm.value,
      status_id: editForm.value.status_id || null
    }
    
    await customerApi.update(customerId, data)
    closeEditModal()
    loadCustomer()
  } catch (error) {
    console.error('更新客户失败:', error)
    alert('保存失败，请稍后重试')
  }
}

const openAddFollowUpModal = () => {
  followUpForm.value = {
    type: '',
    follow_result: '',
    content: '',
    next_follow_up: '',
    probability_after: customer.value?.probability || null
  }
  showFollowUpModal.value = true
}

const closeFollowUpModal = () => {
  showFollowUpModal.value = false
}

const handleFollowUpSubmit = async () => {
  if (!followUpForm.value.type || !followUpForm.value.follow_result || !followUpForm.value.content) {
    alert('请选择沟通方式、跟进结果并填写沟通内容')
    return
  }
  
  const customerId = route.params.id
  if (!customerId) return
  
  try {
    const data = {
      customer_id: customerId,
      type: followUpForm.value.type,
      follow_result: followUpForm.value.follow_result,
      content: followUpForm.value.content,
      next_follow_up: followUpForm.value.next_follow_up || null,
      probability_after: followUpForm.value.probability_after
    }
    
    const response = await followUpApi.create(data)
    closeFollowUpModal()
    loadCustomer()
    loadFollowUps()
    
    if (response.data?.message) {
      alert(response.data.message)
    } else {
      alert('跟进记录已保存')
    }
  } catch (error) {
    console.error('创建跟进记录失败:', error)
    alert('保存失败，请稍后重试')
  }
}

onMounted(() => {
  loadStatuses()
  loadCustomer()
  loadFollowUps()
})
</script>

<style scoped>
.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.info-label {
  font-size: 0.85rem;
  color: #6c757d;
}

.info-value {
  font-weight: 500;
}

.requirement-section {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #dee2e6;
}

.requirement-text {
  margin-top: 0.5rem;
  color: #495057;
  line-height: 1.6;
}

.probability-display {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.probability-bar {
  height: 10px;
  border-radius: 5px;
  width: 80px;
}

.probability-text {
  font-weight: 600;
}

.action-buttons {
  display: flex;
  gap: 0.5rem;
}

.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
}

.follow-ups-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.follow-up-item {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 1rem;
  border-left: 4px solid #667eea;
}

.follow-up-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.follow-up-type {
  font-weight: 600;
  color: #667eea;
}

.follow-up-time {
  font-size: 0.85rem;
  color: #6c757d;
}

.follow-up-result {
  font-size: 0.75rem;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  font-weight: 500;
  color: white;
}

.follow-up-result.result-follow-up {
  background-color: #f39c12;
}

.follow-up-result.result-appointment {
  background-color: #e67e22;
}

.follow-up-result.result-consider {
  background-color: #3498db;
}

.follow-up-result.result-closed {
  background-color: #2ecc71;
}

.follow-up-result.result-lost {
  background-color: #e74c3c;
}

.follow-up-content {
  color: #495057;
  line-height: 1.6;
  margin-bottom: 0.5rem;
}

.follow-up-footer {
  display: flex;
  gap: 1rem;
  font-size: 0.85rem;
  color: #6c757d;
  flex-wrap: wrap;
}

.next-follow-up {
  color: #e67e22;
  font-weight: 500;
}

.probability-change {
  color: #27ae60;
  font-weight: 500;
}

@media (max-width: 768px) {
  .info-grid {
    grid-template-columns: 1fr;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .action-buttons .btn {
    width: 100%;
    text-align: center;
  }
  
  .follow-up-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.3rem;
  }
}
</style>
