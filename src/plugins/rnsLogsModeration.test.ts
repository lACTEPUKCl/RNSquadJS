import EventEmitter from 'events';
import { parseLine } from 'squad-logs';
import { afterEach, expect, it, vi } from 'vitest';
import { TPluginProps } from '../types';
import { rnsLogs } from './rnsLogs';
const mocks = vi.hoisted(() => ({
  enqueue: vi.fn(),
  appendFile: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('./activityBridgeClient', () => ({
  createActivityBridgeClient: () => ({ enqueue: mocks.enqueue }),
}));
vi.mock('fs/promises', () => ({
  default: {
    mkdir: vi.fn().mockResolvedValue(undefined),
    appendFile: mocks.appendFile,
  },
}));
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});
it('forwards native kicks, warnings, moves and affected squad members with identities', () => {
  vi.useFakeTimers();
  const listener = new EventEmitter(),
    person = {
      name: 'Plt.Yzb G',
      steamID: '76561198314401578',
      eosID: 'a'.repeat(32),
      teamID: '1',
      squadID: '3',
    };
  const state = {
    id: 1,
    listener,
    players: [person],
    logger: { error: vi.fn(), log: vi.fn() },
    currentMap: { layer: 'QA' },
  } as unknown as Parameters<TPluginProps>[0];
  rnsLogs(state, {
    logPath: 'fixture',
  } as unknown as Parameters<TPluginProps>[1]);
  const prefix = '[2026.10.21-01.00.00:000][  1]LogSquad: ';
  for (const line of [
    `ADMIN COMMAND: Kicked player 3. [Online IDs= EOS: ${person.eosID} steam: ${person.steamID}] ${person.name} from RCON`,
    `ADMIN COMMAND: Remote admin has warned player ${person.name}. Message was "test warning" from RCON`,
    `ADMIN COMMAND: Forced team change for player 3. [Online IDs= EOS: ${person.eosID} steam: ${person.steamID}] ${person.name} from RCON`,
    'ADMIN COMMAND: Remote admin disbanded squad 3 on team 1, named "QA"',
  ])
    parseLine(prefix + line, listener);
  const events = mocks.enqueue.mock.calls
    .map(([e]) => e)
    .filter((e) => e.action === 'AdminAction');
  expect(events.map((e) => e.adminAction)).toEqual([
    'kick',
    'warn',
    'forceTeamChange',
    'disband',
  ]);
  for (const e of events)
    expect(e).toMatchObject({
      steamID: person.steamID,
      eosID: person.eosID,
      name: person.name,
    });
  expect(events[1].details).toBe('test warning');
  expect(events[3].identityResolution).toBe('live-squad-snapshot');
});
