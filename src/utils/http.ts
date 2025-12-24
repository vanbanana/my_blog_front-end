import axios from 'axios'
import type { AxiosInstance } from 'axios'

// 后端 API 地址（本地开发时为空，使用 Vite 代理）
const API_URL = import.meta.env.VITE_API_URL || ''

// 创建 Axios 实例
const http: AxiosInstance = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

// 响应拦截器
http.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message)
    return Promise.reject(error)
  }
)

export default http

// API 方法
export const api = {
  get: <T = any>(url: string, params?: object) => 
    http.get<T>(url, { params }) as Promise<{ data: T; meta?: any }>,
  
  post: <T = any>(url: string, data?: object) => 
    http.post<T>(url, data) as Promise<{ data: T; meta?: any }>,
  
  put: <T = any>(url: string, data?: object) => 
    http.put<T>(url, data) as Promise<{ data: T; meta?: any }>,
  
  delete: <T = any>(url: string) => 
    http.delete<T>(url) as Promise<{ data: T; meta?: any }>,
}
