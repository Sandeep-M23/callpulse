import createError from 'http-errors';
import { RunRef } from '../../../shared/interfaces/liveBus';
import { errorMessage } from '../../../shared/utils/helpers/errors';
import {
  AssistantAnswer,
  AssistantToolCall,
  GenerateSteps,
  InteractionStep,
} from '../../interfaces/services/assistant';
import {
  MAX_TOOL_ROUNDS,
  SUMMARY_QUESTION,
} from '../../utils/constants/assistant';
import { textOf } from '../../utils/helpers/assistant';
import { ASSISTANT_TOOLS } from './assistantTools';

// Answers one question about a run: the model asks for tools, we run them against this run only, until it replies in text
export const askAssistant = async (
  run: RunRef,
  question: string | undefined,
  generate: GenerateSteps
): Promise<AssistantAnswer> => {
  const history: InteractionStep[] = [
    {
      type: 'user_input',
      content: [
        {
          type: 'text',
          text: `Run id: ${run.runId}\n\n${question || SUMMARY_QUESTION}`,
        },
      ],
    },
  ];
  const toolCalls: AssistantToolCall[] = [];

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    // Keep the model's steps exactly as received, thought signatures included, as stateless calls require
    const steps = await generate(history);
    history.push(...steps);

    // No tool requests means this is the answer
    const calls = steps.filter(step => step.type === 'function_call');
    if (!calls.length) {
      return {
        answer: textOf(steps) || 'I could not find an answer to that.',
        toolCalls,
      };
    }

    // Run each requested tool; unknown tools and failures go back to the model as errors
    for (const call of calls) {
      const name = call.name ?? '';
      const args = call.arguments ?? {};
      toolCalls.push({ name, args });
      const tool = ASSISTANT_TOOLS[name];
      let result: unknown;
      try {
        result = tool
          ? { result: await tool(run, args) }
          : { error: `Unknown tool ${name}` };
      } catch (error) {
        result = { error: String(errorMessage(error)) };
      }
      history.push({
        type: 'function_result',
        name,
        call_id: call.id,
        result: [{ type: 'text', text: JSON.stringify(result) }],
      });
    }
  }

  throw createError(502, 'The assistant did not finish answering', {
    reason: 'ai_unavailable',
  });
};
