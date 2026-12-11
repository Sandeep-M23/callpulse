import axios, { AxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '../constants/api';
import { asyncHandler } from './asyncHandler';

// Axios client for the backend API.
const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// GET request through asyncHandler; returns the response body.
export const getData = async <T = any>(
  endpoint: string,
  config: AxiosRequestConfig = {},
  showToast?: boolean,
  byPassError?: boolean
): Promise<T | undefined> => {
  return await asyncHandler(
    async () => (await client.get<T>(endpoint, config)).data,
    showToast,
    byPassError
  );
};

// POST request through asyncHandler; returns the response body.
export const postData = async <T = any>(
  endpoint: string,
  body: unknown,
  config: AxiosRequestConfig = {},
  showToast?: boolean,
  byPassError?: boolean
): Promise<T | undefined> => {
  return await asyncHandler(
    async () => (await client.post<T>(endpoint, body, config)).data,
    showToast,
    byPassError
  );
};
