import { ApiResponse, RunSnapshot, RunSummary } from '@/@types/api/runs.types';
import { getData } from '.';
import { ACCOUNT_ID, API } from '../constants/api';

// Query params sent with every runs request.
const params = { account_id: ACCOUNT_ID };

// All runs for the account, empty when none.
export const fetchRuns = async (): Promise<RunSummary[]> => {
  const res = await getData<ApiResponse<RunSummary[]>>(
    API.RUNS,
    { params },
    false,
    true
  );
  return res?.data ?? [];
};

// Current snapshot of one run.
export const fetchSnapshot = async (runId: string): Promise<RunSnapshot> => {
  const res = await getData<ApiResponse<RunSnapshot>>(
    API.RUN_SNAPSHOT(runId),
    { params },
    false,
    true
  );
  return res!.data;
};
