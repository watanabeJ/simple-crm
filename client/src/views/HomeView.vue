<template>
  <div class="dashboard-view">
    <h1 class="page-title">数据概览</h1>
    
    <div class="stats-grid">
      <div class="stat-card" @click="navigateToCustomers">
        <div class="stat-icon total">
          <span>👥</span>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ dashboardStats.totalCustomers }}</div>
          <div class="stat-label">客户总数</div>
        </div>
      </div>
      
      <div class="stat-card primary" @click="navigateToCustomers">
        <div class="stat-icon pending">
          <span>⏳</span>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ dashboardStats.pendingCustomers }}</div>
          <div class="stat-label">待推进客户</div>
        </div>
      </div>
      
      <div class="stat-card success" @click="navigateToCustomers">
        <div class="stat-icon closed">
          <span>💰</span>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ dashboardStats.closedDeals }}</div>
          <div class="stat-label">已成交客户</div>
        </div>
      </div>
      
      <div class="stat-card warning" @click="scrollToTodayFollowUps">
        <div class="stat-icon today">
          <span>📅</span>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ dashboardStats.todayFollowUps }}</div>
          <div class="stat-label">今日待跟进</div>
        </div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-header">
        <h3>今日待跟进客户</h3>
        <div class="card-actions">
          <router-link to="/customers" class="btn btn-secondary btn-sm">全部客户</router-link>
          <router-link to="/follow-ups" class="btn btn-secondary btn-sm">跟进记录</router-link>
        </div>
      </div>
      
      <div v-if="loading" class="loading">加载中...</div>
      
      <div v-else-if="todayFollowUps.length === 0" class="empty-state">
        <p>🎉 太棒了！今天没有需要跟进的客户</p>
      </div>
      
      <div v-else id="today-follow-ups-section">
        <table class="table">
          <thead>
            <tr>
              <th>客户姓名</th>
              <th>联系电话</th>
              <th>当前状态</th>
              <th>最近跟进时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="customer in todayFollowUps" :key="customer.id">
              <td>
                <router-link :to="`/customers/${customer.id}`" class="customer-link">
                  {{ customer.name }}
                </router-link>
              </td>
              <td>{{ customer.phone || '-' }}</td>
              <td>
                <span class="badge" :style="{ backgroundColor: customer.status_color }">
                  {{ customer.status_name || '未设置' }}
                </span>
              </td>
              <td>{{ formatDate(customer.last_follow_up_time) || '从未跟进' }}</td>
              <td>
                <div class="action-buttons">
                  <router-link :to="`/customers/${customer.id}`" class="btn btn-primary btn-sm">
                    跟进
                  </router-link>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    
    <div v-if="showAddCustomer" class="modal-overlay" @click.self="showAddCustomer = false">
      <div class="modal">
        <div class="modal-header">
          <h3>添加新客户</h3>
          <button @click="showAddCustomer = false" class="modal-close">&times;</button>
        </div>
        
        <form @submit.prevent="handleAddCustomer">
          <div class="form-row">
            <div class="form-group">
              <label>客户姓名 *</label>
              <input type="text" v-model="newCustomer.name" class="form-control" required placeholder="请输入姓名">
            </div>
            <div class="form-group">
              <label>联系电话</label>
              <input type="tel" v-model="newCustomer.phone" class="form-control" placeholder="请输入电话">
            </div>
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label>客户状态</label>
              <select v-model="newCustomer.status_id" class="form-control">
                <option value="">请选择状态</option>
                <option v-for="status in statuses" :key="status.id" :value="status.id">
                  {{ status.name }}
                </option>
              </select>
            </div>
            <div class="form-group">
              <label>预算范围</label>
              <input type="text" v-model="newCustomer.budget" class="form-control" placeholder="如：100-200万">
            </div>
          </div>
          
          <div class="form-group">
            <label>需求描述</label>
            <textarea v-model="newCustomer.requirement" class="form-control" rows="2" placeholder="请描述客户需求"></textarea>
          </div>
          
          <div class="modal-footer">
            <button type="button" @click="showAddCustomer = false" class="btn btn-secondary">取消</button>
            <button type="submit" class="btn btn-primary">添加客户</button>
          </div>
        </form>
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
const todayFollowUps = ref([])
const statuses = ref([])
const allCustomers = ref([])
const showAddCustomer = ref(false)

const newCustomer = ref({
  name: '',
  phone: '',
  status_id: '',
  budget: '',
  requirement: '',
  source: ''
})

const dashboardStats = computed(() => {
  const total = allCustomers.value.length
  const closed = allCustomers.value.filter(c => c.status_name === '已成交').length
  const pending = total - closed - allCustomers.value.filter(c => c.status_name === '已流失').length
  const today = todayFollowUps.value.length
  
  return {
    totalCustomers: total,
    pendingCustomers: pending > 0 ? pending : 0,
    closedDeals: closed,
    todayFollowUps: today
  }
})

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN')
}

const navigateToCustomers = () => {
  router.push('/customers')
}

const scrollToTodayFollowUps = () => {
  const element = document.getElementById('today-follow-ups-section')
  if (element) {
    element.scrollIntoView({ behavior: 'smooth' })
  }
}

const loadStatuses = async () => {
  try {
    const response = await statusApi.getAll()
    statuses.value = response.data
  } catch (error) {
    console.error('获取客户状态失败:', error)
  }
}

const loadAllCustomers = async () => {
  try {
    const response = await customerApi.getAll()
    allCustomers.value = response.data
  } catch (error) {
    console.error('获取客户列表失败:', error)
  }
}

const loadTodayFollowUps = async () => {
  loading.value = true
  try {
    const response = await customerApi.getTodayFollowUps()
    todayFollowUps.value = response.data
  } catch (error) {
    console.error('获取今日跟进客户失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAddCustomer = async () => {
  if (!newCustomer.value.name) {
    alert('请输入客户姓名')
    return
  }
  
  try {
    const data = {
      ...newCustomer.value,
      status_id: newCustomer.value.status_id || null
    }
    
    await customerApi.create(data)
    showAddCustomer.value = false
    
    newCustomer.value = {
      name: '',
      phone: '',
      status_id: '',
      budget: '',
      requirement: '',
      source: ''
    }
    
    refreshDashboard()
  } catch (error) {
    console.error('添加客户失败:', error)
    alert('添加失败，请稍后重试')
  }
}

const refreshDashboard = () => {
  loadStatuses()
  loadAllCustomers()
  loadTodayFollowUps()
}

watch(
  () => route.path,
  (newPath) => {
    if (newPath === '/' || newPath === '') {
      refreshDashboard()
    }
  }
)

onMounted(() => {
  refreshDashboard()
})
</script>

<style scoped>
.dashboard-view {
  min-height: calc(100vh - 200px);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.stat-card {
  background: white;
  border-radius: 8px;
  padding: 1.25rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
}

.stat-card.primary::before {
  background: linear-gradient(180deg, #3498db 0%, #2980b9 100%);
}

.stat-card.success::before {
  background: linear-gradient(180deg, #2ecc71 0%, #27ae60 100%);
}

.stat-card.warning::before {
  background: linear-gradient(180deg, #f39c12 0%, #e67e22 100%);
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  flex-shrink: 0;
}

.stat-icon.total {
  background: linear-gradient(135deg, #667eea20 0%, #764ba220 100%);
}

.stat-icon.pending {
  background: linear-gradient(135deg, #3498db20 0%, #2980b920 100%);
}

.stat-icon.today {
  background: linear-gradient(135deg, #f39c1220 0%, #e67e2220 100%);
}

.stat-icon.closed {
  background: linear-gradient(135deg, #2ecc7120 0%, #27ae6020 100%);
}

.stat-content {
  flex: 1;
  min-width: 0;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: #2c3e50;
  line-height: 1.2;
}

.stat-label {
  font-size: 0.9rem;
  color: #7f8c8d;
  margin-top: 0.25rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid #ecf0f1;
}

.card-header h3 {
  font-size: 1.1rem;
  font-weight: 600;
  color: #2c3e50;
}

.card-actions {
  display: flex;
  gap: 0.5rem;
}

.customer-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.customer-link:hover {
  text-decoration: underline;
}

.loading,
.empty-state {
  padding: 2rem;
  text-align: center;
  color: #95a5a6;
  font-size: 0.95rem;
}

.action-buttons {
  display: flex;
  gap: 0.5rem;
}

@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr 1fr;
  }
  
  .stat-card {
    padding: 1rem;
  }
  
  .stat-value {
    font-size: 1.5rem;
  }
  
  .stat-label {
    font-size: 0.8rem;
  }
  
  .stat-icon {
    width: 40px;
    height: 40px;
    font-size: 1.25rem;
  }
  
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
  }
  
  .card-actions {
    width: 100%;
  }
  
  .card-actions .btn {
    flex: 1;
    text-align: center;
  }
}
</style>
