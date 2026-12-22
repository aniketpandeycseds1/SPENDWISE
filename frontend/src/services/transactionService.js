import api from './api';

export const transactionService = {
  getAll: async (params = {}) => {
    const { data } = await api.get('/transactions', { params });
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/transactions', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/transactions/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/transactions/${id}`);
    return data;
  },
  exportCsv: async (params = {}) => {
    const response = await api.get('/transactions/export/csv', {
      params,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `spendwise-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
