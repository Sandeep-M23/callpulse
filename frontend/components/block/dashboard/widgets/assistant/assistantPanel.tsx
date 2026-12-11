'use client';

import {
  AssistantMessage,
  AssistantPanelProps,
} from '@/@types/components/block/dashboard.types';
import { ROW_ENTER } from '@/utils/constants/motion';
import {
  ASSISTANT_QUESTION_MAX,
  ASSISTANT_SUGGESTIONS,
  SUMMARY_LABEL,
} from '@/utils/constants/assistant';
import { assistantErrorMessage } from '@/utils/helpers/assistant';
import { askAssistant } from '@/utils/services/assistant';
import { useMutation } from '@tanstack/react-query';
import { cn } from 'cn';
import { AlertCircle, ArrowUp, FileText, Sparkles } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { AssistantAnswer } from './assistantAnswer';

// Conversation with the run assistant: one-click summary, suggested questions and free text.
export const AssistantPanel = ({ runId }: AssistantPanelProps) => {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [draft, setDraft] = useState('');
  const nextId = useRef(1);
  const bottom = useRef<HTMLDivElement>(null);

  const ask = useMutation({
    mutationFn: ({ question }: { id: number; question?: string }) =>
      askAssistant(runId, question),
    onSuccess: (answer, { id }) =>
      setMessages((all) =>
        all.map((m) => (m.id === id ? { ...m, answer } : m))
      ),
    onError: (error, { id }) =>
      setMessages((all) =>
        all.map((m) =>
          m.id === id ? { ...m, error: assistantErrorMessage(error) } : m
        )
      ),
  });

  // Keep the newest message in view
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const send = (question?: string) => {
    if (ask.isPending) return;
    const id = nextId.current++;
    setMessages((all) => [...all, { id, question: question ?? SUMMARY_LABEL }]);
    ask.mutate({ id, question });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const question = draft.trim();
    if (!question) return;
    setDraft('');
    send(question);
  };

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4'>
        {messages.length === 0 && (
          <div className='space-y-4'>
            <button
              type='button'
              onClick={() => send()}
              className='bg-brand flex w-full items-center gap-3 rounded-[14px] px-4 py-3.5 text-left text-white shadow-[0_6px_16px_-6px_#702dff99] hover:brightness-110'
            >
              <FileText className='size-5 shrink-0' aria-hidden />
              <span>
                <span className='block text-sm font-semibold'>
                  {SUMMARY_LABEL}
                </span>
                <span className='block text-xs text-white/80'>
                  Queue, service level, abandoned calls and webhook issues
                </span>
              </span>
            </button>
            <div className='space-y-2'>
              <p className='text-muted-foreground text-xs font-medium'>
                Or ask about this run
              </p>
              {ASSISTANT_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type='button'
                  onClick={() => send(suggestion)}
                  className='hover:bg-secondary hover:border-primary/30 w-full rounded-[12px] border px-3 py-2.5 text-left text-sm transition-colors'
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div key={message.id} className={cn('space-y-3', ROW_ENTER)}>
            <p className='bg-secondary text-primary-text ml-auto w-fit max-w-[85%] rounded-[14px] rounded-br-[4px] px-3.5 py-2 text-sm font-medium'>
              {message.question}
            </p>
            <div className='flex gap-2.5'>
              <span className='bg-brand grid size-7 shrink-0 place-items-center rounded-full text-white'>
                <Sparkles className='size-3.5' aria-hidden />
              </span>
              <div className='min-w-0 flex-1 pt-0.5'>
                {message.answer ? (
                  <AssistantAnswer answer={message.answer} />
                ) : message.error ? (
                  <p className='text-status-critical-text flex gap-1.5 text-sm'>
                    <AlertCircle
                      className='mt-0.5 size-4 shrink-0'
                      aria-hidden
                    />
                    {message.error}
                  </p>
                ) : (
                  <p className='text-muted-foreground animate-pulse text-sm'>
                    Looking through the run…
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={bottom} />
      </div>

      <form onSubmit={onSubmit} className='space-y-2 border-t px-5 py-4'>
        <div className='bg-muted focus-within:ring-ring/40 flex items-end gap-2 rounded-[14px] p-1.5 focus-within:ring-2'>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) onSubmit(e);
            }}
            maxLength={ASSISTANT_QUESTION_MAX}
            rows={1}
            placeholder='Ask about calls, agents or webhooks…'
            aria-label='Question for the assistant'
            className='placeholder:text-muted-foreground max-h-28 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none'
          />
          <button
            type='submit'
            aria-label='Send'
            disabled={!draft.trim() || ask.isPending}
            className='bg-brand grid size-9 shrink-0 place-items-center rounded-[10px] text-white disabled:opacity-40'
          >
            <ArrowUp className='size-4' aria-hidden />
          </button>
        </div>
        {messages.length > 0 && (
          <button
            type='button'
            onClick={() => send()}
            disabled={ask.isPending}
            className='text-primary-text text-xs font-medium hover:underline disabled:opacity-40'
          >
            {SUMMARY_LABEL}
          </button>
        )}
      </form>
    </div>
  );
};
