import api from './api';

export const dashboardService = {
  getStats: async (params = {}) => {
    const { data } = await api.get('/dashboard', { params });
    return data;
  },
};

export const analyticsService = {
  getAnalytics: async (months = 6) => {
    const { data } = await api.get('/analytics', { params: { months } });
    return data;
  },
};

export const budgetService = {
  getAll: async (month, year) => {
    const { data } = await api.get('/budgets', { params: { month, year } });
    return data;
  },
  upsert: async (payload) => {
    const { data } = await api.post('/budgets', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/budgets/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/budgets/${id}`);
    return data;
  },
};

export const goalService = {
  getAll: async () => {
    const { data } = await api.get('/goals');
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/goals', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/goals/${id}`, payload);
    return data;
  },
  contribute: async (id, amount) => {
    const { data } = await api.patch(`/goals/${id}/contribute`, { amount });
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/goals/${id}`);
    return data;
  },
};

export const recurringService = {
  getAll: async () => {
    const { data } = await api.get('/recurring');
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/recurring', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/recurring/${id}`, payload);
    return data;
  },
  runNow: async (id) => {
    const { data } = await api.post(`/recurring/${id}/run`);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/recurring/${id}`);
    return data;
  },
};

export const notificationService = {
  getAll: async () => {
    const { data } = await api.get('/notifications');
    return data;
  },
  markAsRead: async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },
  markAllAsRead: async () => {
    const { data } = await api.patch('/notifications/read-all');
    return data;
  },
  clearAll: async () => {
    const { data } = await api.delete('/notifications');
    return data;
  },
};
