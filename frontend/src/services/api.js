import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Chat API
export const sendChatMessage = async (question, history, apiKey) => {
  const response = await api.post('/chat', { 
    question, 
    history, 
    api_key: apiKey 
  });
  return response.data;
};

// Document API
export const uploadPDF = async (file, apiKey) => {
  const formData = new FormData();
  formData.append('file', file);
  if (apiKey) formData.append('api_key', apiKey);
  
  const response = await api.post('/upload-pdf', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const addTextSource = async (text, sourceName, apiKey) => {
  const response = await api.post('/add-text', { 
    text, 
    source_name: sourceName, 
    api_key: apiKey 
  });
  return response.data;
};

export const addUrlSource = async (url, apiKey) => {
  const response = await api.post('/add-url', { 
    url, 
    api_key: apiKey 
  });
  return response.data;
};

export const getStatus = async (apiKey) => {
  const response = await api.get('/status', { 
    params: { api_key: apiKey } 
  });
  return response.data;
};

export const clearDatabase = async (apiKey) => {
  const response = await api.post('/clear', { 
    api_key: apiKey 
  });
  return response.data;
};

export default api;