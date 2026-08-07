
import { authToken, login, logout, refreshTokenAtom } from '@/stores/authStore';
import { selectedFaculty } from '@/stores/facultyStore';
import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import { toast } from 'sonner';

// Configuración base para todas las peticiones
const baseConfig: AxiosRequestConfig = {
  baseURL: import.meta.env.PUBLIC_API_URL || 'https://api.masfadu.com/', // Asegúrate de configurar esta variable de entorno
  // timeout: 10000, // 10 segundos
};

// Creamos una instancia de Axios con la configuración base
const axiosInstance: AxiosInstance = axios.create(baseConfig);

// Interceptor para las solicitudes
axiosInstance.interceptors.request.use(
  (config) => {
    const token = authToken.get();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token || ''}`;
    }
    const faculty = selectedFaculty.get();
    if (faculty) {
      config.headers['x-faculty-id'] = faculty.id;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Cola para requests que llegan mientras se está renovando el token
let isRefreshing = false;
type QueueItem = { resolve: (token: string) => void; reject: (err: unknown) => void };
let pendingQueue: QueueItem[] = [];

function processQueue(error: unknown, token: string | null) {
  pendingQueue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve(token!)));
  pendingQueue = [];
}

// Interceptor para las respuestas
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    if (error.response) {
      console.error('Error de respuesta:', error.response.data);
      console.error('Código de estado:', error.response.status);

      const isAuthEndpoint =
        error.config.url.includes('/auth/login') ||
        error.config.url.includes('/auth/refresh');

      if (error.response.status === 401 && !isAuthEndpoint) {
        const storedRefreshToken = refreshTokenAtom.get();

        if (!storedRefreshToken) {
          // Sin refresh token — logout directo
          logout();
          toast.error('Sesión expirada', {
            description: 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
            duration: 3000,
            position: 'top-center',
          });
          return Promise.reject(error);
        }

        if (isRefreshing) {
          // Ya hay un refresh en curso — encolar y esperar
          return new Promise<string>((resolve, reject) => {
            pendingQueue.push({ resolve, reject });
          }).then((newToken) => {
            const retryConfig = { ...error.config };
            retryConfig.headers = { ...retryConfig.headers, Authorization: `Bearer ${newToken}` };
            return axiosInstance(retryConfig);
          });
        }

        isRefreshing = true;

        try {
          // Llamada directa con axios (no axiosInstance) para no pasar por este interceptor
          const baseURL = import.meta.env.PUBLIC_API_URL || 'https://api.masfadu.com/';
          const { data } = await axios.post<{ token: string; refreshToken: string }>(
            `${baseURL}auth/refresh`,
            { refreshToken: storedRefreshToken }
          );

          login(data.token, data.refreshToken);
          processQueue(null, data.token);

          const retryConfig = { ...error.config };
          retryConfig.headers = { ...retryConfig.headers, Authorization: `Bearer ${data.token}` };
          return axiosInstance(retryConfig);
        } catch (refreshError) {
          processQueue(refreshError, null);
          logout();
          toast.error('Sesión expirada', {
            description: 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
            duration: 3000,
            position: 'top-center',
          });
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }
    } else if (error.request) {
      console.error('Error de solicitud:', error.request);
    } else {
      console.error('Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Interfaz para los métodos de la API
export interface Api {
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>;
  put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>;
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
}

// Implementación de la interfaz Api
const api: Api = {
  get: <T>(url: string, config?: AxiosRequestConfig) => 
    axiosInstance.get<T, AxiosResponse<T>>(url, config).then(response => response.data),
  
  post: <T>(url: string, data?: any, config?: AxiosRequestConfig) => 
    axiosInstance.post<T, AxiosResponse<T>>(url, data, config).then(response => response.data),
  
  put: <T>(url: string, data?: any, config?: AxiosRequestConfig) => 
    axiosInstance.put<T, AxiosResponse<T>>(url, data, config).then(response => response.data),
  
  delete: <T>(url: string, config?: AxiosRequestConfig) => 
    axiosInstance.delete<T, AxiosResponse<T>>(url, config).then(response => response.data),
};

export default api;