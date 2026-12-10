import { emptyCall } from '../../shared/domain/merge-call';
import { buildTimeline } from '../../shared/domain/timeline';
import { CallState } from '../../shared/interfaces/projection';

const T0 = Date.UTC(2026, 0, 15, 23, 50, 0);
const s = (seconds: number) => T0 + seconds * 1000;
const call = (id: string, facts: Partial<CallState>): CallState => ({
  ...emptyCall(id, T0),
  ...facts,
});

describe('buildTimeline', () => {
  it('is empty without calls or a clock', () => {
    expect(buildTimeline([], s(10))).toEqual([]);
    expect(buildTimeline([call('c1', { queuedAtMs: s(0) })], null)).toEqual([]);
  });

  it('tracks a call from waiting to in progress to done', () => {
    const calls = [
      call('c1', { queuedAtMs: s(0), answeredAtMs: s(10), endedAtMs: s(20) }),
    ];
    const points = buildTimeline(calls, s(25));

    expect(
      points.map(p => [(p.atMs - T0) / 1000, p.waiting, p.inProgress])
    ).toEqual([
      [0, 1, 0],
      [5, 1, 0],
      [10, 0, 1],
      [15, 0, 1],
      [20, 0, 0],
      [25, 0, 0],
    ]);
  });

  it('ends exactly at the run clock and caps the number of points', () => {
    const calls = [call('c1', { queuedAtMs: s(0) })];
    const points = buildTimeline(calls, s(3600));
    expect(points.length).toBeLessThanOrEqual(61);
    expect(points.at(-1)).toMatchObject({ atMs: s(3600), waiting: 1 });
  });

  it('starts calls without call.queued at their answer', () => {
    const calls = [call('c1', { answeredAtMs: s(5) })];
    expect(buildTimeline(calls, s(5))).toEqual([
      { atMs: s(5), waiting: 0, inProgress: 1 },
    ]);
  });
});
