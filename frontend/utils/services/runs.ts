import { ApiResponse, RunSnapshot, RunSummary } from '@/@types/api';
import { ACCOUNT_ID, API } from '../constants/api';
import { getData } from '.';

const params = { account_id: ACCOUNT_ID };

// byPassError: TanStack Query owns retries and error state.
export const fetchRuns = async (): Promise<RunSummary[]> => {
  const res = await getData<ApiResponse<RunSummary[]>>(
    API.RUNS,
    { params },
    false,
    true
  );
  return res?.data ?? [];
};

export const fetchSnapshot = async (runId: string): Promise<RunSnapshot> => {
  const res = await getData<ApiResponse<RunSnapshot>>(
    API.RUN_SNAPSHOT(runId),
    { params },
    false,
    true
  );
  return res!.data;
};
