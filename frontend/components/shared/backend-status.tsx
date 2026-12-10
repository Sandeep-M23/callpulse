'use client';

import { useQuery } from '@tanstack/react-query';

import { Badge } from '@/components/ui/badge';
import { API } from '@/utils/constants/api';
import { getData } from '@/utils/services';

// Placeholder until the dashboard lands: proves the frontend reaches the API.
export const BackendStatus = () => {
  const { isSuccess, isError, isPending } = useQuery({
    queryKey: ['health'],
    queryFn: () => getData(API.HEALTH, {}, false, true),
    refetchInterval: 10_000,
  });

  return (
    <div className='flex items-center gap-2 text-sm'>
      Backend:
      {isPending && <Badge variant='secondary'>checking</Badge>}
      {isSuccess && <Badge>connected</Badge>}
      {isError && <Badge variant='destructive'>unreachable</Badge>}
    </div>
  );
};
