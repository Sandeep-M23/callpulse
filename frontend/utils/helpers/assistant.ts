import { AssistantToolCall } from '@/@types/api/assistant.types';
import { AnswerBlock } from '@/@types/components/block/dashboard.types';
import { ASSISTANT_ERRORS, TOOL_LABELS } from '../constants/assistant';

// Splits a plain-text answer into paragraphs and "- " bullet lists.
export const answerBlocks = (text: string): AnswerBlock[] => {
  const blocks: AnswerBlock[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = /^[-*•]\s+/.test(line);
    const content = line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '');
    const kind = bullet ? 'list' : 'paragraph';
    const last = blocks.at(-1);
    if (kind === 'list' && last?.kind === 'list') last.lines.push(content);
    else blocks.push({ kind, lines: [content] });
  }
  return blocks;
};

// Short label for a lookup, with its filter: "Calls (abandoned)".
export const toolLabel = ({ name, args }: AssistantToolCall) => {
  const filter = Object.values(args).filter(Boolean).join(', ');
  const label = TOOL_LABELS[name] ?? name;
  return filter ? `${label} (${String(filter).replaceAll('_', ' ')})` : label;
};

// Unique lookups in the order they were made.
export const uniqueToolLabels = (calls: AssistantToolCall[]) => [
  ...new Set(calls.map(toolLabel)),
];

// User-facing message for a failed request.
export const assistantErrorMessage = (error: any): string => {
  const reason = error?.response?.data?.data?.reason as
    keyof typeof ASSISTANT_ERRORS | undefined;
  if (reason && ASSISTANT_ERRORS[reason]) return ASSISTANT_ERRORS[reason];
  if (error?.code === 'ECONNABORTED')
    return 'The assistant took too long. Try a narrower question.';
  return error?.response?.data?.message || 'Something went wrong. Try again.';
};
