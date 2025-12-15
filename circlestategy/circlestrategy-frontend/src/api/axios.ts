import axios, {
  type AxiosError,
  type AxiosRequestConfig,
} from "axios";
// reference: https://medium.com/@umarsunny2011/integrate-reactjs-and-django-using-django-rest-framework-and-axios-166223e0860b
// using relative path /api so it works both locally and in deployment
const api = axios.create({
  baseURL: "/api", // goes to the api proxy 
  headers: { "Content-Type": "application/json" },
});

console.log("[API] base URL (relative) = /api"); // logging for best pratce for prokect

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (!error.response || !error.config) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as AxiosRequestConfig & {
      _retry?: boolean;
      headers?: Record<string, string>;
    };

    if (
      error.response.status === 401 &&
      !originalRequest._retry &&
      localStorage.getItem("refresh")
    ) {
      originalRequest._retry = true;
      try {
        // Call refresh via the same relative /api path
        const refreshResponse = await axios.post(
          "/api/auth/refresh/",
          { refresh: localStorage.getItem("refresh") },
          { headers: { "Content-Type": "application/json" } }
        );
        const newAccess = refreshResponse.data.access as string;
        localStorage.setItem("access", newAccess);

        if (!originalRequest.headers) {
          originalRequest.headers = {};
        }
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;

        return api(originalRequest);
      } catch {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
      }
    }

    return Promise.reject(error);
  }
);

export default api;