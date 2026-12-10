import axios, { AxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '../constants/api';
import { asyncHandler } from './asyncHandler';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// GET request; byPassError rethrows so callers like TanStack Query see failures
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
