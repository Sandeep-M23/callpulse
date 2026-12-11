import { toast } from 'sonner';

// Runs a request, toasting or rethrowing errors as asked.
export const asyncHandler = async <T>(
  fn: () => Promise<T>,
  showToast: boolean = true,
  byPassError: boolean = false
): Promise<T | undefined> => {
  try {
    return await fn();
  } catch (error: any) {
    if (byPassError) {
      throw error;
    }

    if (error?.name === 'CanceledError') {
      return;
    }
    if (showToast) {
      toast.error(
        error?.code === 'ECONNABORTED'
          ? 'Request timed out, please try again.'
          : error?.response?.data?.message || 'Something went wrong'
      );
    }
    return;
  }
};
