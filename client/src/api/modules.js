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
  getAll: (params = {}) => api.get('/follow-ups', { params }),
  getByCustomerId: (customerId) => api.get(`/follow-ups/customer/${customerId}`),
  getById: (id) => api.get(`/follow-ups/${id}`),
  create: (data) => api.post('/follow-ups', data),
  update: (id, data) => api.put(`/follow-ups/${id}`, data),
  delete: (id) => api.delete(`/follow-ups/${id}`)
}

export const statusApi = {
  getAll: () => api.get('/statuses'),
  getById: (id) => api.get(`/statuses/${id}`)
}
