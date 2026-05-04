import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
let accessToken = null;

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json',
    }
});

export const API_DEFAULTS = {
    baseURL: API_BASE_URL,
};

export function setAccessToken(token) {
    accessToken = token;
}

api.interceptors.request.use((config) => {
    if (config.data instanceof FormData && config.headers) {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
    }
    if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
});

export function formatApiError(error) {
    if (error?.response) {
        const { status, statusText, data } = error.response;
        const body = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
        return `${status} ${statusText}${body ? `\n${body}` : ''}`;
    }

    if (error?.request) {
        return 'No response received from the backend. Check that the Spring Boot app is running and CORS is enabled.';
    }

    return error?.message || 'Unknown API error';
}

export default api;
