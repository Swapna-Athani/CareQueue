const API_URL = 'http://localhost:8080';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const validationMessages = data.errors
      ? Object.values(data.errors).join(' • ')
      : '';
    const error = new Error(validationMessages || data.message || data.error || 'Request failed');
    error.status = response.status;
    error.details = data.errors || null;
    throw error;
  }
  return data;
}

export const api = {
  getDoctors: () => request('/api/doctors'),
  createDoctor: (body) => request('/api/doctors', { method: 'POST', body: JSON.stringify(body) }),
  getAppointments: (params = '') => request(`/api/appointments${params}`),
  createAppointment: (body) => request('/api/appointments', { method: 'POST', body: JSON.stringify(body) }),
  updateAppointmentStatus: (id, status) =>
    request(`/api/appointments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  getMedicines: () => request('/api/medicines'),
  getMedicineAlerts: () => request('/api/medicines/alerts'),
  createMedicine: (body) => request('/api/medicines', { method: 'POST', body: JSON.stringify(body) }),
  updateStock: (id, stockQuantity) =>
    request(`/api/medicines/${id}/stock`, { method: 'PATCH', body: JSON.stringify({ stockQuantity }) })
};
