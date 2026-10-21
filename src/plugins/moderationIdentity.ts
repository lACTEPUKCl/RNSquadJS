type Person = {
  steamID?: string | null;
  eosID?: string | null;
  name?: string | null;
  teamID?: string | number | null;
  squadID?: string | number | null;
};
type Input = Person & { action?: string };
const steam = (value: unknown) =>
  /^7656\d{13}$/.test(String(value || '')) ? String(value) : null;
const eos = (value: unknown) =>
  /^[a-f0-9]{32}$/i.test(String(value || ''))
    ? String(value).toLowerCase()
    : null;
function resolve(data: Person, players: readonly Person[]) {
  const s = steam(data.steamID),
    e = eos(data.eosID),
    name = String(data.name || '').trim();
  const matches = players.filter((p) =>
    s
      ? steam(p.steamID) === s && (!e || eos(p.eosID) === e)
      : e
        ? eos(p.eosID) === e
        : !!name && String(p.name || '').trim() === name,
  );
  const known = matches.length === 1 ? matches[0] : null;
  return {
    steamID: s || steam(known?.steamID),
    eosID: e || eos(known?.eosID),
    name: name || known?.name || null,
    identityResolution:
      s || e ? 'explicit' : known ? 'unique-live-name' : 'unresolved',
  };
}
export function moderationTargets(
  data: Input,
  players: readonly Person[] = [],
) {
  if (data.action === 'disband') {
    const members =
      data.teamID != null && data.squadID != null
        ? players.filter(
            (p) =>
              String(p.teamID) === String(data.teamID) &&
              String(p.squadID) === String(data.squadID),
          )
        : [];
    if (members.length)
      return members.map((p) => ({
        ...resolve(p, []),
        identityResolution: 'live-squad-snapshot',
      }));
  }
  return [resolve(data, players)];
}
