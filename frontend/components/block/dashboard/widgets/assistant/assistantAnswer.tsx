import { AssistantAnswer as Answer } from '@/@types/api/assistant.types';
import { answerBlocks, uniqueToolLabels } from '@/utils/helpers/assistant';
import { Search } from 'lucide-react';

// One answer: paragraphs and bullet lists, then which data the assistant looked at.
export const AssistantAnswer = ({ answer }: { answer: Answer }) => {
  const sources = uniqueToolLabels(answer.toolCalls);

  return (
    <div className='space-y-2.5'>
      <div className='space-y-2 text-sm leading-relaxed'>
        {answerBlocks(answer.answer).map((block, i) =>
          block.kind === 'list' ? (
            <ul key={i} className='list-disc space-y-1 pl-4'>
              {block.lines.map((line, j) => (
                <li key={j}>{line}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{block.lines[0]}</p>
          )
        )}
      </div>
      {sources.length > 0 && (
        <div className='flex flex-wrap items-center gap-1.5'>
          <span className='text-muted-foreground flex items-center gap-1 text-[11px]'>
            <Search className='size-3' aria-hidden />
            Checked
          </span>
          {sources.map((source) => (
            <span
              key={source}
              className='bg-muted text-subtle-foreground rounded-full px-2 py-0.5 text-[11px] font-medium'
            >
              {source}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
