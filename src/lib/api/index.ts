import axios from "axios";
import {auth} from "../utils/auth";

const instance = axios.create({
  baseURL: "http://127.0.0.1:8000/api/",
  withCredentials: true,
});

instance.interceptors.request.use(
  (config) => {
    const token = auth.getAccessToken();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

instance.interceptors.response.use(
  (res) => {
    return res;
  },
  async (err) => {
    const originalConfig = err.config;

    if (originalConfig.url !== "/auth/login" && err.response) {
      // If the error status is 401 and there is no originalRequest._retry flag,
      // it means the token has expired and we need to refresh it

      if (err.response.status === 401 && !originalConfig._retry) {
        originalConfig._retry = true;
        try {
          const refreshToken = auth.getRefreshToken();
          if (!refreshToken) throw new Error("No refresh token available");

          // Call refresh token endpoint
          const response = await axios.post(
            "http://127.0.0.1:8000/api/auth/refresh-access-token/",
            { refresh_token: refreshToken },
            { withCredentials: true },
          );

          const newAccessToken = response.data.access_token;
          auth.setAccessToken(newAccessToken);

          // Retry original request
          originalConfig.headers["Authorization"] = `Bearer ${newAccessToken}`;
          return instance(originalConfig);
        } catch (_error) {
          // Refresh failed: logout user
          auth.removeAccessToken();
          auth.removeRefreshToken();
          window.location.href = "/login";
          return Promise.reject(_error);
        }
      }
    }

    return Promise.reject(err);
  },
);

export default instance;
