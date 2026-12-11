import { AssistantAnswer } from '@/@types/api/assistant.types';
import { ApiResponse } from '@/@types/api/runs.types';
import { postData } from '.';
import { ACCOUNT_ID, API } from '../constants/api';
import { ASSISTANT_TIMEOUT_MS } from '../constants/assistant';

// Asks the run assistant a question, or for a summary when none is given.
export const askAssistant = async (
  runId: string,
  question?: string
): Promise<AssistantAnswer> => {
  const res = await postData<ApiResponse<AssistantAnswer>>(
    API.RUN_ASSISTANT(runId),
    question ? { question } : {},
    { params: { account_id: ACCOUNT_ID }, timeout: ASSISTANT_TIMEOUT_MS },
    false,
    true
  );
  return res!.data;
};
