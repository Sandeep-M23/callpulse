import { toast } from 'sonner';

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
    // Ignore requests aborted by a newer one or an unmount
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
