<template>
  <div class="dashboard-view">
    <h1 class="page-title compact">数据仪表盘</h1>
    
    <div class="stats-grid">
      <div class="stat-card compact" @click="navigateToCustomers">
        <div class="stat-icon total">
          <span>👥</span>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ dashboardStats.totalCustomers }}</div>
          <div class="stat-label">客户总数</div>
        </div>
        <div class="stat-trend up">
          <span>↑</span>
        </div>
      </div>
      
      <div class="stat-card compact primary" @click="navigateToTodayFollowUps">
        <div class="stat-icon today">
          <span>📅</span>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ dashboardStats.todayFollowUps }}</div>
          <div class="stat-label">今日待跟进</div>
        </div>
        <div class="stat-trend warning">
          <span>!</span>
        </div>
      </div>
      
      <div class="stat-card compact success" @click="navigateToCustomers">
        <div class="stat-icon closed">
          <span>💰</span>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ dashboardStats.closedDeals }}</div>
          <div class="stat-label">已成交客户</div>
        </div>
        <div class="stat-trend success">
          <span>✓</span>
        </div>
      </div>
      
      <div class="stat-card compact warning" @click="navigateToReminders">
        <div class="stat-icon pending">
          <span>⏰</span>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ dashboardStats.pendingReminders }}</div>
          <div class="stat-label">待完成提醒</div>
        </div>
        <div class="stat-trend warning">
          <span>!</span>
        </div>
      </div>
    </div>
    
    <div class="dashboard-content">
      <div class="main-section">
        <div class="card compact">
          <div class="card-header compact">
            <h3>今日待跟进客户</h3>
            <router-link to="/customers" class="btn btn-secondary btn-xs">全部客户</router-link>
          </div>
          
          <div v-if="loading" class="loading compact">加载中...</div>
          
          <div v-else-if="todayFollowUps.length === 0" class="empty-state compact">
            <p>🎉 太棒了！今天没有需要跟进的客户</p>
          </div>
          
          <div v-else>
            <table class="table compact">
              <thead>
                <tr>
                  <th>客户姓名</th>
                  <th>电话</th>
                  <th>状态</th>
                  <th>成交概率</th>
                  <th>上次跟进</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="customer in todayFollowUps.slice(0, 8)" :key="customer.id">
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
                  <td>
                    <div class="probability-mini">
                      <div 
                        class="probability-fill" 
                        :style="{ width: customer.probability + '%', backgroundColor: getProbabilityColor(customer.probability) }"
                      ></div>
                      <span>{{ customer.probability }}%</span>
                    </div>
                  </td>
                  <td>{{ formatDate(customer.last_follow_up_time) || '从未跟进' }}</td>
                  <td>
                    <router-link :to="`/customers/${customer.id}`" class="btn btn-primary btn-xs">跟进</router-link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        
        <div class="card compact">
          <div class="card-header compact">
            <h3>最近跟进记录</h3>
          </div>
          
          <div v-if="followUpsLoading" class="loading compact">加载中...</div>
          
          <div v-else-if="recentFollowUps.length === 0" class="empty-state compact">
            <p>暂无跟进记录</p>
          </div>
          
          <div v-else>
            <div class="follow-ups-list compact">
              <div v-for="followUp in recentFollowUps.slice(0, 6)" :key="followUp.id" class="follow-up-item compact">
                <div class="follow-up-left">
                  <div class="follow-up-type-icon" :class="getTypeClass(followUp.type)">
                    {{ getFollowUpTypeIcon(followUp.type) }}
                  </div>
                </div>
                <div class="follow-up-middle">
                  <div class="follow-up-header">
                    <span class="follow-up-type">{{ followUp.type }}</span>
                    <span class="follow-up-time">{{ formatShortDate(followUp.created_at) }}</span>
                  </div>
                  <div class="follow-up-content">{{ followUp.content.substring(0, 60) }}{{ followUp.content.length > 60 ? '...' : '' }}</div>
                  <div class="follow-up-meta">
                    <router-link :to="`/customers/${followUp.customer_id}`" class="customer-mini-link">
                      查看客户
                    </router-link>
                    <span v-if="followUp.probability_after !== null" class="probability-change">
                      概率: {{ followUp.probability_after }}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="side-section">
        <div class="card compact">
          <div class="card-header compact">
            <h3>客户状态分布</h3>
          </div>
          
          <div v-if="statsLoading" class="loading compact">加载中...</div>
          
          <div v-else class="status-distribution">
            <div v-for="item in statusDistribution" :key="item.status_id" class="status-item">
              <div class="status-info">
                <span class="status-dot" :style="{ backgroundColor: item.color }"></span>
                <span class="status-name">{{ item.status_name }}</span>
              </div>
              <div class="status-counts">
                <span class="status-count">{{ item.count }}</span>
                <div class="status-bar">
                  <div 
                    class="status-bar-fill" 
                    :style="{ width: (item.count / dashboardStats.totalCustomers * 100) + '%', backgroundColor: item.color }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="card compact">
          <div class="card-header compact">
            <h3>快捷操作</h3>
          </div>
          
          <div class="quick-actions">
            <router-link to="/customers" class="quick-action">
              <span class="action-icon">👤</span>
              <span class="action-text">客户管理</span>
            </router-link>
            <router-link to="/reminders" class="quick-action">
              <span class="action-icon">⏰</span>
              <span class="action-text">跟进提醒</span>
            </router-link>
            <div class="quick-action" @click="showAddCustomer = true">
              <span class="action-icon">➕</span>
              <span class="action-text">添加客户</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div v-if="showAddCustomer" class="modal-overlay" @click.self="showAddCustomer = false">
      <div class="modal compact">
        <div class="modal-header compact">
          <h3>添加新客户</h3>
          <button @click="showAddCustomer = false" class="modal-close">&times;</button>
        </div>
        
        <form @submit.prevent="handleAddCustomer">
          <div class="form-row">
            <div class="form-group compact">
              <label>客户姓名 *</label>
              <input type="text" v-model="newCustomer.name" class="form-control" required placeholder="请输入姓名">
            </div>
            <div class="form-group compact">
              <label>联系电话</label>
              <input type="tel" v-model="newCustomer.phone" class="form-control" placeholder="请输入电话">
            </div>
          </div>
          
          <div class="form-row">
            <div class="form-group compact">
              <label>客户状态</label>
              <select v-model="newCustomer.status_id" class="form-control">
                <option value="">请选择状态</option>
                <option v-for="status in statuses" :key="status.id" :value="status.id">
                  {{ status.name }}
                </option>
              </select>
            </div>
            <div class="form-group compact">
              <label>预算范围</label>
              <input type="text" v-model="newCustomer.budget" class="form-control" placeholder="如：100-200万">
            </div>
          </div>
          
          <div class="form-group compact">
            <label>需求描述</label>
            <textarea v-model="newCustomer.requirement" class="form-control" rows="2" placeholder="请描述客户需求"></textarea>
          </div>
          
          <div class="modal-footer compact">
            <button type="button" @click="showAddCustomer = false" class="btn btn-secondary btn-sm">取消</button>
            <button type="submit" class="btn btn-primary btn-sm">添加客户</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { customerApi, reminderApi, statusApi, followUpApi } from '@/api/modules'

const router = useRouter()
const route = useRoute()

const loading = ref(false)
const followUpsLoading = ref(false)
const statsLoading = ref(false)
const todayFollowUps = ref([])
const recentFollowUps = ref([])
const statuses = ref([])
const statusDistribution = ref([])
const showAddCustomer = ref(false)

const newCustomer = ref({
  name: '',
  phone: '',
  status_id: '',
  budget: '',
  requirement: '',
  source: '',
  probability: 50
})

const dashboardStats = computed(() => {
  const total = statusDistribution.value.reduce((sum, item) => sum + item.count, 0)
  const closed = statusDistribution.value.find(s => s.status_name === '已成交')?.count || 0
  return {
    totalCustomers: total,
    todayFollowUps: todayFollowUps.value.length,
    closedDeals: closed,
    pendingReminders: 0
  }
})

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN')
}

const formatShortDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()
  
  if (isToday) {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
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

const getTypeClass = (type) => {
  const classes = {
    '电话': 'phone',
    '微信': 'wechat',
    '面谈': 'meeting',
    '短信': 'sms'
  }
  return classes[type] || 'default'
}

const navigateToCustomers = () => {
  router.push('/customers')
}

const navigateToTodayFollowUps = () => {
  router.push('/')
}

const navigateToReminders = () => {
  router.push('/reminders')
}

const loadStatuses = async () => {
  try {
    const response = await statusApi.getAll()
    statuses.value = response.data
  } catch (error) {
    console.error('获取客户状态失败:', error)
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

const loadStatusDistribution = async () => {
  statsLoading.value = true
  try {
    const response = await customerApi.getAll()
    const customers = response.data
    const distribution = {}
    
    statuses.value.forEach(status => {
      distribution[status.id] = {
        status_id: status.id,
        status_name: status.name,
        color: status.color,
        count: 0
      }
    })
    
    customers.forEach(customer => {
      if (customer.status_id && distribution[customer.status_id]) {
        distribution[customer.status_id].count++
      }
    })
    
    statusDistribution.value = Object.values(distribution).filter(item => item.count > 0 || item.status_name === '已成交')
  } catch (error) {
    console.error('获取客户状态分布失败:', error)
  } finally {
    statsLoading.value = false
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
      source: '',
      probability: 50
    }
    
    loadTodayFollowUps()
    loadStatusDistribution()
  } catch (error) {
    console.error('添加客户失败:', error)
    alert('添加失败，请稍后重试')
  }
}

const refreshDashboard = () => {
  loadStatuses().then(() => {
    loadStatusDistribution()
  })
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

.compact {
  padding: 0.75rem !important;
  margin: 0 !important;
}

.page-title.compact {
  font-size: 1.5rem;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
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
  padding: 1rem;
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
  background: linear-gradient(180deg, #f39c12 0%, #e67e22 100%);
}

.stat-card.success::before {
  background: linear-gradient(180deg, #2ecc71 0%, #27ae60 100%);
}

.stat-card.warning::before {
  background: linear-gradient(180deg, #e74c3c 0%, #c0392b 100%);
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
}

.stat-icon.total {
  background: linear-gradient(135deg, #667eea20 0%, #764ba220 100%);
}

.stat-icon.today {
  background: linear-gradient(135deg, #f39c1220 0%, #e67e2220 100%);
}

.stat-icon.closed {
  background: linear-gradient(135deg, #2ecc7120 0%, #27ae6020 100%);
}

.stat-icon.pending {
  background: linear-gradient(135deg, #e74c3c20 0%, #c0392b20 100%);
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: #2c3e50;
  line-height: 1.2;
}

.stat-label {
  font-size: 0.85rem;
  color: #7f8c8d;
  margin-top: 0.25rem;
}

.stat-trend {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
}

.stat-trend.up {
  background: #d5f4e6;
  color: #27ae60;
}

.stat-trend.warning {
  background: #fdebd0;
  color: #e67e22;
}

.stat-trend.success {
  background: #d5f4e6;
  color: #27ae60;
}

.dashboard-content {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 1.5rem;
}

.main-section {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.side-section {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.card {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.card.compact {
  padding: 1rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #ecf0f1;
}

.card-header h3 {
  font-size: 1rem;
  font-weight: 600;
  color: #2c3e50;
}

.btn-xs {
  padding: 0.25rem 0.6rem;
  font-size: 0.75rem;
}

.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
}

.table.compact {
  font-size: 0.85rem;
}

.table.compact th,
.table.compact td {
  padding: 0.6rem 0.75rem;
}

.customer-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.customer-link:hover {
  text-decoration: underline;
}

.probability-mini {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.probability-mini .probability-fill {
  height: 6px;
  border-radius: 3px;
  width: 40px;
}

.probability-mini span {
  font-size: 0.8rem;
  font-weight: 500;
}

.loading.compact,
.empty-state.compact {
  padding: 1.5rem;
  text-align: center;
  color: #95a5a6;
  font-size: 0.9rem;
}

.follow-ups-list.compact {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.follow-up-item.compact {
  display: flex;
  gap: 0.75rem;
  padding: 0.75rem;
  background: #f8f9fa;
  border-radius: 6px;
}

.follow-up-left {
  flex-shrink: 0;
}

.follow-up-type-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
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

.follow-up-middle {
  flex: 1;
  min-width: 0;
}

.follow-up-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.25rem;
}

.follow-up-type {
  font-weight: 600;
  font-size: 0.85rem;
  color: #2c3e50;
}

.follow-up-time {
  font-size: 0.75rem;
  color: #95a5a6;
}

.follow-up-content {
  font-size: 0.8rem;
  color: #7f8c8d;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.follow-up-meta {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.25rem;
}

.customer-mini-link {
  font-size: 0.75rem;
  color: #667eea;
  text-decoration: none;
}

.customer-mini-link:hover {
  text-decoration: underline;
}

.probability-change {
  font-size: 0.75rem;
  color: #27ae60;
  font-weight: 500;
}

.status-distribution {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.status-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.status-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.status-name {
  font-size: 0.85rem;
  font-weight: 500;
  color: #2c3e50;
}

.status-counts {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.status-count {
  font-size: 0.8rem;
  color: #7f8c8d;
  min-width: 24px;
}

.status-bar {
  flex: 1;
  height: 6px;
  background: #ecf0f1;
  border-radius: 3px;
  overflow: hidden;
}

.status-bar-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.3s ease;
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}

.quick-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem;
  background: #f8f9fa;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-decoration: none;
}

.quick-action:hover {
  background: #e9ecef;
}

.action-icon {
  font-size: 1.25rem;
}

.action-text {
  font-size: 0.8rem;
  color: #2c3e50;
}

.modal.compact {
  padding: 1.25rem;
  max-width: 450px;
}

.modal-header.compact {
  margin-bottom: 1rem;
}

.modal-header.compact h3 {
  font-size: 1.1rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.form-group.compact {
  margin-bottom: 0.75rem;
}

.form-group.compact label {
  font-size: 0.8rem;
  margin-bottom: 0.25rem;
}

.form-group.compact .form-control {
  padding: 0.4rem 0.6rem;
  font-size: 0.85rem;
}

.modal-footer.compact {
  margin-top: 1rem;
  padding-top: 0.75rem;
}

@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .dashboard-content {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr 1fr;
  }
  
  .stat-card {
    padding: 0.75rem;
  }
  
  .stat-value {
    font-size: 1.5rem;
  }
  
  .stat-label {
    font-size: 0.75rem;
  }
  
  .stat-icon {
    width: 40px;
    height: 40px;
    font-size: 1.25rem;
  }
  
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .quick-actions {
    grid-template-columns: 1fr;
  }
}
</style>
