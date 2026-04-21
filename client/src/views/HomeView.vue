<template>
  <div class="home-view">
    <h1 class="page-title">首页 - 今日跟进提醒</h1>
    
    <div class="dashboard-stats">
      <div class="stat-card">
        <div class="stat-value">{{ todayFollowUps.length }}</div>
        <div class="stat-label">今日待跟进客户</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ pendingReminders.length }}</div>
        <div class="stat-label">待完成提醒</div>
      </div>
    </div>
    
    <div class="card">
      <div class="flex flex-between items-center mb-2">
        <h2>今天该联系谁</h2>
        <router-link to="/reminders" class="btn btn-secondary">查看全部提醒</router-link>
      </div>
      
      <div v-if="loading" class="loading">
        加载中...
      </div>
      
      <div v-else-if="todayFollowUps.length === 0" class="empty-state">
        <p>太棒了！今天没有需要跟进的客户</p>
        <router-link to="/customers" class="btn btn-primary">添加客户</router-link>
      </div>
      
      <div v-else class="customer-list">
        <div v-for="customer in todayFollowUps" :key="customer.id" class="customer-item">
          <div class="customer-info">
            <div class="customer-name">
              {{ customer.name }}
              <span class="badge" :style="{ backgroundColor: customer.status_color }">
                {{ customer.status_name || '未设置' }}
              </span>
            </div>
            <div class="customer-details">
              <span v-if="customer.phone" class="customer-phone">📞 {{ customer.phone }}</span>
              <span class="customer-probability">成交概率: {{ customer.probability }}%</span>
              <span v-if="customer.next_follow_up" class="follow-up-time">
                ⏰ 上次计划: {{ formatDate(customer.next_follow_up) }}
              </span>
            </div>
          </div>
          <div class="customer-actions">
            <router-link :to="`/customers/${customer.id}`" class="btn btn-primary">
              查看详情
            </router-link>
          </div>
        </div>
      </div>
    </div>
    
    <div class="card">
      <div class="flex flex-between items-center mb-2">
        <h2>待完成提醒</h2>
      </div>
      
      <div v-if="remindersLoading" class="loading">
        加载中...
      </div>
      
      <div v-else-if="pendingReminders.length === 0" class="empty-state">
        <p>没有待完成的提醒</p>
      </div>
      
      <div v-else class="reminder-list">
        <div v-for="reminder in pendingReminders" :key="reminder.id" class="reminder-item">
          <div class="reminder-info">
            <div class="reminder-customer">{{ reminder.customer_name }}</div>
            <div class="reminder-content">{{ reminder.content }}</div>
            <div class="reminder-time">⏰ {{ formatDate(reminder.reminder_time) }}</div>
          </div>
          <div class="reminder-actions">
            <button @click="completeReminder(reminder.id)" class="btn btn-success btn-sm">
              完成
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { customerApi, reminderApi } from '@/api/modules'

const loading = ref(false)
const remindersLoading = ref(false)
const todayFollowUps = ref([])
const pendingReminders = ref([])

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

const loadPendingReminders = async () => {
  remindersLoading.value = true
  try {
    const response = await reminderApi.getAll({ is_completed: false })
    pendingReminders.value = response.data
  } catch (error) {
    console.error('获取待完成提醒失败:', error)
  } finally {
    remindersLoading.value = false
  }
}

const completeReminder = async (id) => {
  try {
    await reminderApi.complete(id)
    await loadPendingReminders()
  } catch (error) {
    console.error('完成提醒失败:', error)
  }
}

onMounted(() => {
  loadTodayFollowUps()
  loadPendingReminders()
})
</script>

<style scoped>
.dashboard-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

.stat-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  padding: 1.5rem;
  text-align: center;
}

.stat-value {
  font-size: 2.5rem;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 0.5rem;
}

.stat-label {
  color: #6c757d;
  font-size: 0.9rem;
}

.customer-list,
.reminder-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.customer-item,
.reminder-item {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.customer-info,
.reminder-info {
  flex: 1;
}

.customer-name {
  font-weight: 600;
  font-size: 1.1rem;
  margin-bottom: 0.5rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.customer-details {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  font-size: 0.9rem;
  color: #6c757d;
}

.reminder-customer {
  font-weight: 600;
  margin-bottom: 0.3rem;
}

.reminder-content {
  color: #495057;
  margin-bottom: 0.3rem;
}

.reminder-time {
  font-size: 0.9rem;
  color: #6c757d;
}

.customer-actions,
.reminder-actions {
  flex-shrink: 0;
}

.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
}

@media (max-width: 768px) {
  .dashboard-stats {
    grid-template-columns: 1fr;
  }
  
  .customer-item,
  .reminder-item {
    flex-direction: column;
    align-items: stretch;
  }
  
  .customer-actions,
  .reminder-actions {
    width: 100%;
  }
  
  .customer-actions .btn,
  .reminder-actions .btn {
    width: 100%;
    text-align: center;
  }
}
</style>
