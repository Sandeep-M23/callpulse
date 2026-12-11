import { AddressInfo } from 'net';
import { Server } from 'http';
import request from 'supertest';
import { createApp } from '../../apis/app';
import { runHub, runListHub } from '../../apis/services/live';
import { sequelize } from '../../shared/config/db';
import { RunSnapshot, RunSummary } from '../../shared/interfaces/snapshot';
import { catchUpRun } from '../../shared/services/projection/projectionService';
import { resetDb } from '../helpers/db';
import { postWebhook } from '../helpers/webhook';

const app = createApp();
const at = (s: number) =>
  new Date(Date.UTC(2026, 0, 15, 23, 50, s)).toISOString();

let n = 0;
const event = (
  runId: string,
  type: string,
  s: number,
  fields: Record<string, unknown> = {}
) => ({
  event_id: `${runId}-e${++n}`,
  run_id: runId,
  type,
  occurred_at: at(s),
  ...fields,
});

const seedRun = async (runId: string) => {
  const events = [
    event(runId, 'agent.status_changed', 0, {
      agent_id: 'a2',
      data: { status: 'available', name: 'Agent 2' },
    }),
    event(runId, 'agent.status_changed', 0, {
      agent_id: 'a10',
      data: { status: 'break', name: 'Agent 10' },
    }),
    event(runId, 'call.queued', 1, {
      call_id: 'c1',
      data: { from: '+1', queue: 'support' },
    }),
    event(runId, 'call.answered', 9, { call_id: 'c1', agent_id: 'a2' }),
    event(runId, 'call.ended', 60, {
      call_id: 'c1',
      data: { reason: 'completed' },
    }),
    event(runId, 'call.queued', 30, {
      call_id: 'c2',
      data: { from: '+2', queue: 'support' },
    }),
    event(runId, 'call.queued', 20, {
      call_id: 'c3',
      data: { from: '+3', queue: 'sales' },
    }),
    // Unannounced agent, no queued event
    event(runId, 'call.answered', 40, { call_id: 'c9', agent_id: 'a7' }),
  ];
  for (const e of events) await postWebhook(app, e);
  // One duplicate and one rejected delivery
  await postWebhook(app, events[0]);
  await postWebhook(app, {
    ...events[0],
    event_id: `${runId}-bad`,
    occurred_at: 'nope',
  });
  return events;
};

// Opens the SSE stream and collects snapshot events as they arrive
const openStream = async (baseUrl: string, runId: string) => {
  const controller = new AbortController();
  const res = await fetch(`${baseUrl}/api/runs/${runId}/stream`, {
    signal: controller.signal,
  });
  const snapshots: RunSnapshot[] = [];
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let raw = '';
  const pump = (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) return;
        const text = decoder.decode(value, { stream: true });
        raw += text;
        buffer += text;
        let boundary;
        while ((boundary = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          const data = block
            .split('\n')
            .find(line => line.startsWith('data: '));
          if (block.includes('event: snapshot') && data)
            snapshots.push(JSON.parse(data.slice(6)));
        }
      }
    } catch {
      // Stream aborted by the test
    }
  })();
  const waitFor = async (predicate: () => boolean, timeoutMs = 3000) => {
    const deadline = Date.now() + timeoutMs;
    while (!predicate()) {
      if (Date.now() > deadline)
        throw new Error(`timed out; got ${snapshots.length} snapshots`);
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  };
  return {
    res,
    snapshots,
    raw: () => raw,
    waitFor,
    close: async () => {
      controller.abort();
      await pump;
    },
  };
};

let server: Server;
let baseUrl: string;

beforeAll(done => {
  server = app.listen(0, () => {
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    done();
  });
});
beforeEach(resetDb);
afterAll(async () => {
  runHub.close();
  runListHub.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  await sequelize.close();
});

describe('GET /api/runs', () => {
  it('lists runs, most recently active first', async () => {
    await postWebhook(
      app,
      event('older', 'call.queued', 1, {
        call_id: 'c1',
        data: { from: '+1', queue: 'q' },
      })
    );
    await postWebhook(
      app,
      event('newer', 'call.queued', 1, {
        call_id: 'c1',
        data: { from: '+1', queue: 'q' },
      })
    );

    const res = await request(app).get('/api/runs');

    expect(res.status).toBe(200);
    expect(res.body.data.map((r: { runId: string }) => r.runId)).toEqual([
      'newer',
      'older',
    ]);
    expect(res.body.data[0]).toMatchObject({
      eventCount: 1,
      clockMs: Date.parse(at(1)),
    });
  });
});

// Opens the run list stream and collects each list as it arrives
const openRunListStream = async (baseUrl: string) => {
  const controller = new AbortController();
  const res = await fetch(`${baseUrl}/api/runs/stream`, {
    signal: controller.signal,
  });
  const lists: RunSummary[][] = [];
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const pump = (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) return;
        buffer += decoder.decode(value, { stream: true });
        let boundary;
        while ((boundary = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          const data = block
            .split('\n')
            .find(line => line.startsWith('data: '));
          if (block.includes('event: runs') && data)
            lists.push(JSON.parse(data.slice(6)));
        }
      }
    } catch {
      // Stream aborted by the test
    }
  })();
  const waitFor = async (predicate: () => boolean, timeoutMs = 3000) => {
    const deadline = Date.now() + timeoutMs;
    while (!predicate()) {
      if (Date.now() > deadline)
        throw new Error(`timed out; got ${lists.length} lists`);
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  };
  return {
    res,
    lists,
    waitFor,
    close: async () => {
      controller.abort();
      await pump;
    },
  };
};

describe('GET /api/runs/stream (SSE)', () => {
  it('sends the run list on connect, then again when a new run appears', async () => {
    await postWebhook(
      app,
      event('first', 'call.queued', 1, {
        call_id: 'c1',
        data: { from: '+1', queue: 'q' },
      })
    );
    const stream = await openRunListStream(baseUrl);

    expect(stream.res.headers.get('content-type')).toMatch(
      /text\/event-stream/
    );
    await stream.waitFor(() => stream.lists.length === 1);
    expect(stream.lists[0].map(r => r.runId)).toEqual(['first']);

    await postWebhook(
      app,
      event('second', 'call.queued', 1, {
        call_id: 'c1',
        data: { from: '+1', queue: 'q' },
      })
    );
    // What the projector would do
    await catchUpRun({ accountId: 'default', runId: 'second' });

    await stream.waitFor(() => stream.lists.length === 2);
    expect(stream.lists[1].map(r => r.runId)).toEqual(['second', 'first']);
    await stream.close();
  });

  it('forgets a client when it disconnects', async () => {
    const before = runListHub.subscriberCount();
    const stream = await openRunListStream(baseUrl);
    await stream.waitFor(() => stream.lists.length === 1);
    expect(runListHub.subscriberCount()).toBe(before + 1);

    await stream.close();
    const deadline = Date.now() + 2000;
    while (runListHub.subscriberCount() !== before && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    expect(runListHub.subscriberCount()).toBe(before);
  });
});

describe('GET /api/runs/:runId/snapshot', () => {
  it('returns the full dashboard state for a run', async () => {
    await seedRun('snap-1');

    const res = await request(app).get('/api/runs/snap-1/snapshot');
    const snapshot: RunSnapshot = res.body.data;

    expect(res.status).toBe(200);
    expect(snapshot).toMatchObject({
      accountId: 'default',
      runId: 'snap-1',
      exists: true,
      version: 8,
      clockMs: Date.parse(at(60)),
      stats: {
        total_calls: 4,
        answered: 2,
        in_progress: 1,
        waiting: 2,
        avg_wait_seconds: 8,
        agents: { available: 1, on_call: 0, break: 1, offline: 0 },
      },
      delivery: { accepted: 8, duplicate: 1, ignored: 0, rejectedInvalid: 1 },
      pipeline: { pending: 0, quarantined: 0, oldestPendingAgeMs: null },
    });
    // Longest waiting first
    expect(snapshot.waiting.map(c => c.callId)).toEqual(['c3', 'c2']);
    // Natural order (a2 before a10); a7 never announced itself
    expect(snapshot.agents.map(a => [a.agentId, a.status])).toEqual([
      ['a2', 'available'],
      ['a7', null],
      ['a10', 'break'],
    ]);
    expect(snapshot.recent).toEqual([
      {
        callId: 'c1',
        outcome: 'completed',
        waitMs: 8000,
        agentId: 'a2',
        lastEventMs: Date.parse(at(60)),
      },
      {
        callId: 'c9',
        outcome: 'in_progress',
        waitMs: null,
        agentId: 'a7',
        lastEventMs: Date.parse(at(40)),
      },
    ]);
  });

  it('returns an empty snapshot for an unknown run', async () => {
    const res = await request(app).get('/api/runs/nope/snapshot');
    expect(res.body.data).toMatchObject({
      exists: false,
      version: 0,
      clockMs: null,
      waiting: [],
      agents: [],
    });
    expect(res.body.data.stats.total_calls).toBe(0);
  });
});

describe('GET /api/runs/:runId/stream (SSE)', () => {
  it('sends the current state on connect, then a fresh snapshot after changes', async () => {
    await postWebhook(
      app,
      event('live-1', 'call.queued', 1, {
        call_id: 'c1',
        data: { from: '+1', queue: 'q' },
      })
    );
    const stream = await openStream(baseUrl, 'live-1');

    expect(stream.res.headers.get('content-type')).toMatch(
      /text\/event-stream/
    );
    await stream.waitFor(() => stream.snapshots.length === 1);
    expect(stream.raw()).toMatch(/^retry: 2000\n\n/);
    expect(stream.snapshots[0]).toMatchObject({
      version: 1,
      stats: { waiting: 1 },
    });

    await postWebhook(
      app,
      event('live-1', 'call.answered', 5, { call_id: 'c1', agent_id: 'a1' })
    );
    // What the projector would do
    await catchUpRun({ accountId: 'default', runId: 'live-1' });

    await stream.waitFor(() => stream.snapshots.length === 2);
    expect(stream.snapshots[1]).toMatchObject({
      version: 2,
      stats: { waiting: 0, in_progress: 1 },
    });
    expect(stream.raw()).toContain('id: 2\n');
    await stream.close();
  });

  it('coalesces a burst of changes into far fewer pushes', async () => {
    const stream = await openStream(baseUrl, 'burst-1');
    await stream.waitFor(() => stream.snapshots.length === 1);

    for (let i = 0; i < 10; i++) {
      await postWebhook(
        app,
        event('burst-1', 'call.queued', i, {
          call_id: `c${i}`,
          data: { from: '+1', queue: 'q' },
        })
      );
    }
    await catchUpRun({ accountId: 'default', runId: 'burst-1' });
    await stream.waitFor(() => stream.snapshots.at(-1)?.version === 10);

    expect(stream.snapshots.length).toBeLessThanOrEqual(3);
    expect(stream.snapshots.at(-1)!.stats.waiting).toBe(10);
    await stream.close();
  });

  it('forgets a client when it disconnects', async () => {
    const before = runHub.subscriberCount();
    const stream = await openStream(baseUrl, 'gone-1');
    await stream.waitFor(() => stream.snapshots.length === 1);
    expect(runHub.subscriberCount()).toBe(before + 1);

    await stream.close();
    const deadline = Date.now() + 2000;
    while (runHub.subscriberCount() !== before && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    expect(runHub.subscriberCount()).toBe(before);
  });
});
