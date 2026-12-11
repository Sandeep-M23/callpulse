import request from 'supertest';
import { createApp } from '../../apis/app';
import {
  GenerateSteps,
  InteractionStep,
} from '../../apis/interfaces/services/assistant';
import { askAssistant } from '../../apis/services/assistant/assistantService';
import { sequelize } from '../../shared/config/db';
import { catchUpRun } from '../../shared/services/projection/projectionService';
import { resetDb } from '../helpers/db';
import { postWebhook } from '../helpers/webhook';

const app = createApp();
const run = { accountId: 'default', runId: 'ask-1' };
const at = (s: number) =>
  new Date(Date.UTC(2026, 0, 15, 23, 50, s)).toISOString();

// One answered call, one abandoned call and one duplicate delivery
const seedRun = async () => {
  const events = [
    {
      event_id: 'e1',
      type: 'agent.status_changed',
      occurred_at: at(0),
      agent_id: 'a1',
      data: { status: 'available', name: 'Priya' },
    },
    {
      event_id: 'e2',
      type: 'call.queued',
      occurred_at: at(1),
      call_id: 'ask-1-c1',
      data: { from: '+15550100001', queue: 'support' },
    },
    {
      event_id: 'e3',
      type: 'call.answered',
      occurred_at: at(9),
      call_id: 'ask-1-c1',
      agent_id: 'a1',
    },
    {
      event_id: 'e4',
      type: 'call.queued',
      occurred_at: at(2),
      call_id: 'ask-1-c2',
      data: { from: '+15550100002', queue: 'sales' },
    },
    {
      event_id: 'e5',
      type: 'call.ended',
      occurred_at: at(40),
      call_id: 'ask-1-c2',
      data: { reason: 'abandoned' },
    },
  ].map(e => ({ ...e, run_id: run.runId }));
  for (const e of events) await postWebhook(app, e);
  await postWebhook(app, events[4]);
  await catchUpRun(run);
};

// A fake model that replays scripted turns and records the history it was sent
const scriptedModel = (turns: InteractionStep[][]) => {
  const seen: InteractionStep[][] = [];
  const generate: GenerateSteps = async history => {
    seen.push(structuredClone(history));
    const steps = turns[seen.length - 1];
    if (!steps) throw new Error('model called too many times');
    return steps;
  };
  return { generate, seen };
};

// Model steps in the Interactions API shape
const say = (text: string): InteractionStep => ({
  type: 'model_output',
  content: [{ type: 'text', text }],
});
const callTool = (
  id: string,
  name: string,
  args: Record<string, unknown> = {}
): InteractionStep => ({ type: 'function_call', id, name, arguments: args });

// Tool results the model received, parsed back from their text
const resultsIn = (history: InteractionStep[]) =>
  history
    .filter(step => step.type === 'function_result')
    .map(step => ({
      callId: step.call_id,
      body: JSON.parse(step.result![0].text),
    }));

beforeEach(resetDb);
afterAll(() => sequelize.close());

describe('askAssistant', () => {
  it('runs the tools the model asks for against this run and returns its answer', async () => {
    await seedRun();
    const model = scriptedModel([
      [
        { type: 'thought', signature: 'sig-1' },
        callTool('call-a', 'list_calls', { outcome: 'abandoned' }),
        callTool('call-b', 'get_webhook_logs', { outcome: 'duplicate' }),
      ],
      [say('Call 2 from +1 555-010-0002 was abandoned after 38s.')],
    ]);

    const result = await askAssistant(
      run,
      'Which calls were abandoned?',
      model.generate
    );

    expect(result.answer).toBe(
      'Call 2 from +1 555-010-0002 was abandoned after 38s.'
    );
    expect(result.toolCalls).toEqual([
      { name: 'list_calls', args: { outcome: 'abandoned' } },
      { name: 'get_webhook_logs', args: { outcome: 'duplicate' } },
    ]);

    // The second turn resent the model's steps unchanged, then both tool results linked by call id
    expect(model.seen[1][1]).toEqual({ type: 'thought', signature: 'sig-1' });
    const results = resultsIn(model.seen[1]);
    expect(results.map(r => r.callId)).toEqual(['call-a', 'call-b']);
    const [calls, logs] = results.map(r => r.body.result);
    expect(calls.total).toBe(1);
    expect(calls.calls[0]).toMatchObject({
      call_id: 'ask-1-c2',
      outcome: 'abandoned',
      queue: 'sales',
      answered_at: null,
    });
    expect(logs.problem_deliveries_by_subject).toEqual({
      duplicate: { calls: { 'ask-1-c2': 1 }, agents: {}, unlinked: 0 },
    });
    expect(logs.logs).toEqual([
      expect.objectContaining({
        outcome: 'duplicate',
        event_id: 'e5',
        call_id: 'ask-1-c2',
        event_type: 'call.ended',
      }),
    ]);
  });

  it('summarises when no question is given', async () => {
    const model = scriptedModel([[say('All quiet.')]]);
    const result = await askAssistant(run, undefined, model.generate);
    expect(result).toEqual({ answer: 'All quiet.', toolCalls: [] });
    expect(model.seen[0][0].content![0].text).toContain('supervisor briefing');
  });

  it('reports an unknown tool back to the model instead of failing', async () => {
    const model = scriptedModel([
      [callTool('call-x', 'drop_tables')],
      [say('I cannot do that.')],
    ]);
    const result = await askAssistant(run, 'delete everything', model.generate);
    expect(result.answer).toBe('I cannot do that.');
    expect(resultsIn(model.seen[1])).toEqual([
      { callId: 'call-x', body: { error: 'Unknown tool drop_tables' } },
    ]);
  });

  it('gives up after too many tool rounds', async () => {
    const loop = [callTool('call-loop', 'list_agents')];
    const model = scriptedModel(Array(10).fill(loop));
    await expect(
      askAssistant(run, 'loop', model.generate)
    ).rejects.toMatchObject({ status: 502, reason: 'ai_unavailable' });
  });
});

describe('POST /api/runs/:runId/assistant', () => {
  it('answers 503 ai_disabled when no Gemini key is configured', async () => {
    const res = await request(app)
      .post('/api/runs/ask-1/assistant')
      .send({ question: 'hi' });
    expect(res.status).toBe(503);
    expect(res.body.data).toEqual({ reason: 'ai_disabled' });
  });

  it('rejects an overlong question', async () => {
    const res = await request(app)
      .post('/api/runs/ask-1/assistant')
      .send({ question: 'x'.repeat(501) });
    expect(res.status).toBe(400);
  });
});
