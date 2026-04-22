<template>
  <div class="reminders-view">
    <div class="flex flex-between items-center mb-3">
      <h1 class="page-title">跟进提醒</h1>
      <button @click="openAddModal" class="btn btn-primary">
        + 添加提醒
      </button>
    </div>
    
    <div class="card">
      <div class="filter-section">
        <div class="filter-row">
          <div class="filter-item">
            <label>状态:</label>
            <select v-model="filters.is_completed" @change="loadReminders" class="form-control">
              <option value="">全部</option>
              <option value="pending">待完成</option>
              <option value="completed">已完成</option>
            </select>
          </div>
          
          <div class="filter-item">
            <label>日期范围:</label>
            <select v-model="filters.date_mode" @change="handleDateModeChange" class="form-control">
              <option value="all">全部日期</option>
              <option value="today">今天</option>
              <option value="tomorrow">明天</option>
              <option value="this_week">本周</option>
              <option value="custom">自定义</option>
            </select>
          </div>
          
          <div v-if="filters.date_mode === 'custom'" class="filter-item">
            <input type="date" v-model="filters.reminder_date" @change="loadReminders" class="form-control">
          </div>
          
          <div class="filter-item">
            <label>分组方式:</label>
            <select v-model="groupBy" @change="updateGroupedReminders" class="form-control">
              <option value="date">按日期</option>
              <option value="status">按状态</option>
              <option value="none">不分组</option>
            </select>
          </div>
          
          <div class="filter-item">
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
    
    <div v-else-if="reminders.length === 0" class="empty-state">
      <p>暂无提醒数据</p>
      <button @click="openAddModal" class="btn btn-primary">添加提醒</button>
    </div>
    
    <div v-else>
      <template v-if="groupBy === 'date'">
        <div v-for="(group, dateKey) in groupedByDate" :key="dateKey" class="date-group">
          <div class="group-header">
            <h3 class="group-title">
              <span class="date-icon">{{ getDateIcon(dateKey) }}</span>
              {{ formatDateLabel(dateKey) }}
              <span class="group-count">({{ group.length }}条)</span>
            </h3>
          </div>
          <div class="reminders-list">
            <div 
              v-for="reminder in group" 
              :key="reminder.id" 
              class="reminder-card"
              :class="{ 'reminder-completed': reminder.is_completed, 'reminder-overdue': isOverdue(reminder) }"
            >
              <div class="reminder-card-header">
                <div class="reminder-customer">
                  <span class="customer-name">{{ reminder.customer_name }}</span>
                  <span v-if="reminder.customer_phone" class="customer-phone">
                    📞 {{ reminder.customer_phone }}
                  </span>
                </div>
                <div class="reminder-status">
                  <span v-if="reminder.is_completed" class="badge badge-success">已完成</span>
                  <span v-else-if="isOverdue(reminder)" class="badge badge-danger">已逾期</span>
                  <span v-else class="badge badge-primary">待处理</span>
                </div>
              </div>
              
              <div class="reminder-card-body">
                <div class="reminder-time">
                  ⏰ {{ formatTime(reminder.reminder_time) }}
                </div>
                <div v-if="reminder.content" class="reminder-content">
                  {{ reminder.content }}
                </div>
              </div>
              
              <div class="reminder-card-footer">
                <div v-if="reminder.created_at" class="reminder-created">
                  创建于: {{ formatDate(reminder.created_at) }}
                </div>
                <div v-if="reminder.completed_at" class="reminder-completed-at">
                  完成于: {{ formatDate(reminder.completed_at) }}
                </div>
                
                <div class="reminder-actions">
                  <button 
                    v-if="!reminder.is_completed" 
                    @click="completeReminder(reminder.id)" 
                    class="btn btn-success btn-sm"
                  >
                    完成
                  </button>
                  <router-link 
                    :to="`/customers/${reminder.customer_id}`" 
                    class="btn btn-secondary btn-sm"
                  >
                    查看客户
                  </router-link>
                  <button 
                    @click="confirmDelete(reminder)" 
                    class="btn btn-danger btn-sm"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
      
      <template v-else-if="groupBy === 'status'">
        <div v-for="(group, statusKey) in groupedByStatus" :key="statusKey" class="status-group">
          <div class="group-header">
            <h3 class="group-title">
              <span class="status-icon" :class="statusKey">{{ getStatusIcon(statusKey) }}</span>
              {{ getStatusLabel(statusKey) }}
              <span class="group-count">({{ group.length }}条)</span>
            </h3>
          </div>
          <div class="reminders-list">
            <div 
              v-for="reminder in group" 
              :key="reminder.id" 
              class="reminder-card"
              :class="{ 'reminder-completed': reminder.is_completed, 'reminder-overdue': isOverdue(reminder) }"
            >
              <div class="reminder-card-header">
                <div class="reminder-customer">
                  <span class="customer-name">{{ reminder.customer_name }}</span>
                  <span v-if="reminder.customer_phone" class="customer-phone">
                    📞 {{ reminder.customer_phone }}
                  </span>
                </div>
                <div class="reminder-date">
                  📅 {{ formatDate(reminder.reminder_time) }}
                </div>
              </div>
              
              <div class="reminder-card-body">
                <div class="reminder-time">
                  ⏰ {{ formatTime(reminder.reminder_time) }}
                </div>
                <div v-if="reminder.content" class="reminder-content">
                  {{ reminder.content }}
                </div>
              </div>
              
              <div class="reminder-card-footer">
                <div v-if="reminder.created_at" class="reminder-created">
                  创建于: {{ formatDate(reminder.created_at) }}
                </div>
                <div v-if="reminder.completed_at" class="reminder-completed-at">
                  完成于: {{ formatDate(reminder.completed_at) }}
                </div>
                
                <div class="reminder-actions">
                  <button 
                    v-if="!reminder.is_completed" 
                    @click="completeReminder(reminder.id)" 
                    class="btn btn-success btn-sm"
                  >
                    完成
                  </button>
                  <router-link 
                    :to="`/customers/${reminder.customer_id}`" 
                    class="btn btn-secondary btn-sm"
                  >
                    查看客户
                  </router-link>
                  <button 
                    @click="confirmDelete(reminder)" 
                    class="btn btn-danger btn-sm"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
      
      <template v-else>
        <div class="reminders-list">
          <div 
            v-for="reminder in reminders" 
            :key="reminder.id" 
            class="reminder-card"
            :class="{ 'reminder-completed': reminder.is_completed, 'reminder-overdue': isOverdue(reminder) }"
          >
            <div class="reminder-card-header">
              <div class="reminder-customer">
                <span class="customer-name">{{ reminder.customer_name }}</span>
                <span v-if="reminder.customer_phone" class="customer-phone">
                  📞 {{ reminder.customer_phone }}
                </span>
              </div>
              <div class="reminder-status">
                <span v-if="reminder.is_completed" class="badge badge-success">已完成</span>
                <span v-else-if="isOverdue(reminder)" class="badge badge-danger">已逾期</span>
                <span v-else class="badge badge-primary">待处理</span>
              </div>
            </div>
            
            <div class="reminder-card-body">
              <div class="reminder-time">
                ⏰ {{ formatDate(reminder.reminder_time) }} {{ formatTime(reminder.reminder_time) }}
              </div>
              <div v-if="reminder.content" class="reminder-content">
                {{ reminder.content }}
              </div>
            </div>
            
            <div class="reminder-card-footer">
              <div v-if="reminder.created_at" class="reminder-created">
                创建于: {{ formatDate(reminder.created_at) }}
              </div>
              <div v-if="reminder.completed_at" class="reminder-completed-at">
                完成于: {{ formatDate(reminder.completed_at) }}
              </div>
              
              <div class="reminder-actions">
                <button 
                  v-if="!reminder.is_completed" 
                  @click="completeReminder(reminder.id)" 
                  class="btn btn-success btn-sm"
                >
                  完成
                </button>
                <router-link 
                  :to="`/customers/${reminder.customer_id}`" 
                  class="btn btn-secondary btn-sm"
                >
                  查看客户
                </router-link>
                <button 
                  @click="confirmDelete(reminder)" 
                  class="btn btn-danger btn-sm"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
    
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3>添加提醒</h3>
          <button @click="closeModal" class="modal-close">&times;</button>
        </div>
        
        <form @submit.prevent="handleSubmit">
          <div class="form-group">
            <label for="customer_id">选择客户 *</label>
            <select id="customer_id" v-model="formData.customer_id" class="form-control" required>
              <option value="">请选择客户</option>
              <option v-for="customer in customers" :key="customer.id" :value="customer.id">
                {{ customer.name }}
              </option>
            </select>
          </div>
          
          <div class="form-group">
            <label for="reminder_time">提醒时间 *</label>
            <input 
              type="datetime-local" 
              id="reminder_time" 
              v-model="formData.reminder_time" 
              class="form-control"
              required
            >
          </div>
          
          <div class="form-group">
            <label for="content">提醒内容</label>
            <textarea 
              id="content" 
              v-model="formData.content" 
              class="form-control" 
              rows="3"
              placeholder="请输入提醒内容（可选）"
            ></textarea>
          </div>
          
          <div class="modal-footer">
            <button type="button" @click="closeModal" class="btn btn-secondary">
              取消
            </button>
            <button type="submit" class="btn btn-primary">
              添加提醒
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
          确定要删除这条提醒吗？
        </p>
        
        <div class="modal-footer">
          <button @click="closeDeleteConfirm" class="btn btn-secondary">
            取消
          </button>
          <button @click="deleteReminder" class="btn btn-danger">
            确认删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { reminderApi, customerApi } from '@/api/modules'

const route = useRoute()

const loading = ref(false)
const reminders = ref([])
const customers = ref([])
const groupBy = ref('date')

const showModal = ref(false)
const showDeleteConfirm = ref(false)
const reminderToDelete = ref(null)

const defaultFormData = () => ({
  customer_id: '',
  reminder_time: '',
  content: ''
})

const formData = ref(defaultFormData())

const filters = ref({
  is_completed: '',
  date_mode: 'all',
  reminder_date: ''
})

const groupedByDate = computed(() => {
  const groups = {}
  reminders.value.forEach(reminder => {
    const dateKey = formatDateKey(reminder.reminder_time)
    if (!groups[dateKey]) {
      groups[dateKey] = []
    }
    groups[dateKey].push(reminder)
  })
  return groups
})

const groupedByStatus = computed(() => {
  const groups = {
    pending: [],
    overdue: [],
    completed: []
  }
  reminders.value.forEach(reminder => {
    if (reminder.is_completed) {
      groups.completed.push(reminder)
    } else if (isOverdue(reminder)) {
      groups.overdue.push(reminder)
    } else {
      groups.pending.push(reminder)
    }
  })
  return groups
})

const updateGroupedReminders = () => {
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN')
}

const formatTime = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

const formatDateKey = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toISOString().split('T')[0]
}

const formatDateLabel = (dateKey) => {
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowStr = tomorrow.toISOString().split('T')[0]
  
  if (dateKey === todayStr) {
    return '今天'
  } else if (dateKey === tomorrowStr) {
    return '明天'
  }
  
  const date = new Date(dateKey)
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const weekDay = weekDays[date.getDay()]
  
  return `${date.getMonth() + 1}月${date.getDate()}日 ${weekDay}`
}

const getDateIcon = (dateKey) => {
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowStr = tomorrow.toISOString().split('T')[0]
  
  if (dateKey === todayStr) {
    return '📅'
  } else if (dateKey === tomorrowStr) {
    return '⏳'
  }
  
  const date = new Date(dateKey)
  if (date < today) {
    return '⚠️'
  }
  return '📆'
}

const getStatusLabel = (statusKey) => {
  const labels = {
    pending: '待处理',
    overdue: '已逾期',
    completed: '已完成'
  }
  return labels[statusKey] || statusKey
}

const getStatusIcon = (statusKey) => {
  const icons = {
    pending: '⏰',
    overdue: '🔥',
    completed: '✅'
  }
  return icons[statusKey] || '📝'
}

const isOverdue = (reminder) => {
  if (reminder.is_completed) return false
  const reminderTime = new Date(reminder.reminder_time)
  const now = new Date()
  return reminderTime < now
}

const loadCustomers = async () => {
  try {
    const response = await customerApi.getAll()
    customers.value = response.data
  } catch (error) {
    console.error('获取客户列表失败:', error)
  }
}

const buildQueryParams = () => {
  const params = {}
  
  if (filters.value.is_completed === 'pending') {
    params.is_completed = false
  } else if (filters.value.is_completed === 'completed') {
    params.is_completed = true
  }
  
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  
  if (filters.value.date_mode === 'today') {
    params.reminder_date = todayStr
  } else if (filters.value.date_mode === 'tomorrow') {
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    params.reminder_date = tomorrow.toISOString().split('T')[0]
  } else if (filters.value.date_mode === 'this_week') {
    const weekStart = new Date(today)
    weekStart.setDate(today.getDate() - today.getDay())
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 6)
    params.reminder_after = weekStart.toISOString().split('T')[0]
    params.reminder_before = weekEnd.toISOString().split('T')[0]
  } else if (filters.value.date_mode === 'custom' && filters.value.reminder_date) {
    params.reminder_date = filters.value.reminder_date
  }
  
  return params
}

const loadReminders = async () => {
  loading.value = true
  try {
    const params = buildQueryParams()
    const response = await reminderApi.getAll(params)
    reminders.value = response.data
  } catch (error) {
    console.error('获取提醒列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleDateModeChange = () => {
  if (filters.value.date_mode !== 'custom') {
    filters.value.reminder_date = ''
  }
  loadReminders()
}

const resetFilters = () => {
  filters.value = {
    is_completed: '',
    date_mode: 'all',
    reminder_date: ''
  }
  groupBy.value = 'date'
  loadReminders()
}

const openAddModal = () => {
  formData.value = defaultFormData()
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  formData.value = defaultFormData()
}

const handleSubmit = async () => {
  if (!formData.value.customer_id || !formData.value.reminder_time) {
    alert('请选择客户并设置提醒时间')
    return
  }
  
  try {
    const data = {
      customer_id: formData.value.customer_id,
      reminder_time: formData.value.reminder_time,
      content: formData.value.content || null
    }
    
    await reminderApi.create(data)
    closeModal()
    loadReminders()
  } catch (error) {
    console.error('创建提醒失败:', error)
    alert('创建失败，请稍后重试')
  }
}

const completeReminder = async (id) => {
  try {
    await reminderApi.complete(id)
    loadReminders()
  } catch (error) {
    console.error('完成提醒失败:', error)
    alert('操作失败，请稍后重试')
  }
}

const confirmDelete = (reminder) => {
  reminderToDelete.value = reminder
  showDeleteConfirm.value = true
}

const closeDeleteConfirm = () => {
  showDeleteConfirm.value = false
  reminderToDelete.value = null
}

const deleteReminder = async () => {
  if (!reminderToDelete.value) return
  
  try {
    await reminderApi.delete(reminderToDelete.value.id)
    closeDeleteConfirm()
    loadReminders()
  } catch (error) {
    console.error('删除提醒失败:', error)
    alert('删除失败，请稍后重试')
  }
}

watch(
  () => route.path,
  (newPath) => {
    if (newPath === '/reminders') {
      loadCustomers()
      loadReminders()
    }
  }
)

onMounted(() => {
  loadCustomers()
  loadReminders()
})
</script>

<style scoped>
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

.filter-section input[type="date"] {
  min-width: 140px;
}

.filter-section .btn-sm {
  padding: 0.35rem 0.8rem;
  font-size: 0.8rem;
}

.date-group,
.status-group {
  margin-bottom: 2rem;
}

.group-header {
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid #e9ecef;
}

.group-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.1rem;
  color: #2c3e50;
  margin: 0;
}

.date-icon,
.status-icon {
  font-size: 1.2rem;
}

.group-count {
  font-size: 0.85rem;
  color: #6c757d;
  font-weight: normal;
}

.reminders-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 1.5rem;
}

.reminder-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  padding: 1.2rem;
  border-left: 4px solid #667eea;
  transition: all 0.3s ease;
}

.reminder-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}

.reminder-completed {
  border-left-color: #2ecc71;
  opacity: 0.8;
}

.reminder-overdue {
  border-left-color: #e74c3c;
  background-color: #fff5f5;
}

.reminder-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.8rem;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.reminder-customer {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.customer-name {
  font-weight: 600;
  font-size: 1.05rem;
}

.customer-phone {
  font-size: 0.85rem;
  color: #6c757d;
}

.reminder-date {
  font-size: 0.9rem;
  color: #667eea;
  font-weight: 500;
}

.reminder-card-body {
  margin-bottom: 0.8rem;
}

.reminder-time {
  font-weight: 500;
  color: #667eea;
  margin-bottom: 0.5rem;
}

.reminder-content {
  color: #495057;
  line-height: 1.5;
}

.reminder-card-footer {
  padding-top: 0.8rem;
  border-top: 1px solid #dee2e6;
}

.reminder-created,
.reminder-completed-at {
  font-size: 0.8rem;
  color: #6c757d;
  margin-bottom: 0.5rem;
}

.reminder-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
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
  
  .reminders-list {
    grid-template-columns: 1fr;
  }
  
  .reminder-card-header {
    flex-direction: column;
    gap: 0.5rem;
  }
  
  .reminder-actions {
    flex-direction: column;
  }
  
  .reminder-actions .btn {
    width: 100%;
    text-align: center;
  }
}
</style>
