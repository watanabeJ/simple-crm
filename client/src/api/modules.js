import api from './index'

export const customerApi = {
  getAll: (params = {}) => api.get('/customers', { params }),
  getById: (id) => api.get(`/customers/${id}`),
  create: (data) => api.post('/customers', data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  delete: (id) => api.delete(`/customers/${id}`),
  getTodayFollowUps: () => api.get('/customers/today-follow-ups')
}

export const followUpApi = {
  getByCustomerId: (customerId) => api.get(`/follow-ups/customer/${customerId}`),
  getById: (id) => api.get(`/follow-ups/${id}`),
  create: (data) => api.post('/follow-ups', data),
  update: (id, data) => api.put(`/follow-ups/${id}`, data),
  delete: (id) => api.delete(`/follow-ups/${id}`)
}

export const reminderApi = {
  getAll: (params = {}) => api.get('/reminders', { params }),
  getById: (id) => api.get(`/reminders/${id}`),
  create: (data) => api.post('/reminders', data),
  update: (id, data) => api.put(`/reminders/${id}`, data),
  complete: (id) => api.put(`/reminders/${id}/complete`),
  delete: (id) => api.delete(`/reminders/${id}`)
}

export const statusApi = {
  getAll: () => api.get('/statuses'),
  getById: (id) => api.get(`/statuses/${id}`)
}
