import { expect, it } from 'vitest';
import { moderationTargets } from './moderationIdentity';
const p = {
  steamID: '76561198314401578',
  eosID: 'a'.repeat(32),
  name: 'Plt.Yzb G',
  teamID: '1',
  squadID: '3',
};
it('preserves explicit identities even after the player left', () => {
  expect(moderationTargets({ action: 'kick', ...p }, [])[0]).toMatchObject({
    steamID: p.steamID,
    eosID: p.eosID,
    name: p.name,
    identityResolution: 'explicit',
  });
});
it('only resolves a unique current roster name; never chooses the first duplicate', () => {
  expect(
    moderationTargets({ action: 'warn', name: p.name }, [p])[0].steamID,
  ).toBe(p.steamID);
  expect(
    moderationTargets({ action: 'warn', name: p.name }, [
      p,
      { ...p, steamID: '76561198000000002' },
    ])[0].steamID,
  ).toBeNull();
});
it('records the exact squad snapshot for disband, excluding other team and squad', () => {
  const rows = moderationTargets(
    { action: 'disband', teamID: '1', squadID: '3' },
    [p, { ...p, teamID: '2' }, { ...p, squadID: '4' }],
  );
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    steamID: p.steamID,
    identityResolution: 'live-squad-snapshot',
  });
});
it('a contradictory explicit identity never borrows fields from another account', () => {
  expect(
    moderationTargets(
      { action: 'kick', steamID: p.steamID, eosID: 'b'.repeat(32), name: 'x' },
      [p],
    )[0],
  ).toMatchObject({ steamID: p.steamID, eosID: 'b'.repeat(32), name: 'x' });
});
