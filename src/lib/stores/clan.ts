import { derived, writable } from 'svelte/store';
import { nanoid } from 'nanoid';
import type { ClanState, GameTitle, Match, MatchStatus, Member, MemberRole, MemberStatus, Team } from '../types';
import { loadJSON, saveJSON } from '../utils/storage';

const STORAGE_KEY = 'neon-clan-ops:v1';

function nowISO() {
  return new Date().toISOString();
}

function seed(): ClanState {
  const teamV: Team = {
    id: nanoid(),
    name: 'Neon Vipers',
    tag: 'NV',
    game: 'Valorant',
    rank: 'Ascendant',
    memberIds: []
  };
  const teamC: Team = {
    id: nanoid(),
    name: 'Midnight Recoil',
    tag: 'MR',
    game: 'CS2',
    rank: 'Faceit L8',
    memberIds: []
  };

  const mkMember = (
    handle: string,
    name: string,
    role: MemberRole,
    status: MemberStatus,
    rating: number,
    teamId?: string
  ): Member => ({
    id: nanoid(),
    handle,
    name,
    role,
    status,
    rating,
    teamId,
    joinedAtISO: nowISO()
  });

  const members: Member[] = [
    mkMember('Nyx', 'Ari Park', 'IGL', 'Active', 86, teamV.id),
    mkMember('Pulse', 'Jae Kim', 'Entry', 'Active', 82, teamV.id),
    mkMember('Karma', 'Mina Cho', 'Support', 'Active', 79, teamV.id),
    mkMember('Echo', 'Sam Reed', 'Flex', 'Active', 77),
    mkMember('Warden', 'Leo Cruz', 'Coach', 'Active', 72, teamC.id),
    mkMember('Rook', 'Evan Hale', 'Entry', 'Benched', 70)
  ];

  const teams: Team[] = [teamV, teamC].map((t) => ({
    ...t,
    memberIds: members.filter((m) => m.teamId === t.id).map((m) => m.id)
  }));

  const matches: Match[] = [
    {
      id: nanoid(),
      game: 'Valorant',
      teamId: teamV.id,
      opponent: 'Solar Syndicate',
      scheduledAtISO: new Date(Date.now() + 1000 * 60 * 60 * 22).toISOString(),
      status: 'Scheduled',
      result: '—'
    },
    {
      id: nanoid(),
      game: 'CS2',
      teamId: teamC.id,
      opponent: 'Iron Lotus',
      scheduledAtISO: new Date(Date.now() + 1000 * 60 * 60 * 50).toISOString(),
      status: 'Scheduled',
      result: '—'
    },
    {
      id: nanoid(),
      game: 'Valorant',
      teamId: teamV.id,
      opponent: 'Ghost Circuit',
      scheduledAtISO: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
      status: 'Completed',
      result: 'W',
      score: '2-1'
    }
  ];

  return {
    clanName: 'Neon Clan',
    teams,
    members,
    matches,
    activity: [
      { id: nanoid(), atISO: nowISO(), message: 'Boot sequence online. Welcome back, Commander.' },
      { id: nanoid(), atISO: nowISO(), message: `Match scheduled vs Solar Syndicate.` },
      { id: nanoid(), atISO: nowISO(), message: `Nyx assigned to team ${teamV.tag}.` }
    ]
  };
}

const initial = typeof localStorage === 'undefined' ? seed() : loadJSON<ClanState>(STORAGE_KEY, seed());

export const clan = writable<ClanState>(initial);

clan.subscribe((v) => {
  if (typeof localStorage === 'undefined') return;
  saveJSON(STORAGE_KEY, v);
});

function pushActivity(message: string) {
  clan.update((s) => ({
    ...s,
    activity: [{ id: nanoid(), atISO: nowISO(), message }, ...s.activity].slice(0, 30)
  }));
}

export const actions = {
  setClanName(name: string) {
    clan.update((s) => ({ ...s, clanName: name.trim() || s.clanName }));
    pushActivity(`Clan renamed to ${name.trim() || '…'}.`);
  },

  addTeam(team: Omit<Team, 'id' | 'memberIds'>) {
    const id = nanoid();
    clan.update((s) => ({ ...s, teams: [{ ...team, id, memberIds: [] }, ...s.teams] }));
    pushActivity(`Team created: ${team.tag} • ${team.name}.`);
    return id;
  },

  updateTeam(id: string, patch: Partial<Omit<Team, 'id'>>) {
    clan.update((s) => ({
      ...s,
      teams: s.teams.map((t) => (t.id === id ? { ...t, ...patch } : t))
    }));
    pushActivity(`Team updated.`);
  },

  removeTeam(id: string) {
    clan.update((s) => {
      const teams = s.teams.filter((t) => t.id !== id);
      const members = s.members.map((m) => (m.teamId === id ? { ...m, teamId: undefined } : m));
      const matches = s.matches.filter((m) => m.teamId !== id);
      return { ...s, teams, members, matches };
    });
    pushActivity(`Team removed.`);
  },

  addMember(member: Omit<Member, 'id' | 'joinedAtISO'>) {
    const id = nanoid();
    clan.update((s) => ({ ...s, members: [{ ...member, id, joinedAtISO: nowISO() }, ...s.members] }));
    pushActivity(`Member added: ${member.handle}.`);
    return id;
  },

  updateMember(id: string, patch: Partial<Omit<Member, 'id'>>) {
    clan.update((s) => ({
      ...s,
      members: s.members.map((m) => (m.id === id ? { ...m, ...patch } : m))
    }));
    pushActivity(`Member updated.`);
  },

  removeMember(id: string) {
    clan.update((s) => {
      const member = s.members.find((m) => m.id === id);
      const members = s.members.filter((m) => m.id !== id);
      const teams = s.teams.map((t) => ({ ...t, memberIds: t.memberIds.filter((mid) => mid !== id) }));
      return { ...s, members, teams };
    });
    pushActivity(`Member removed.`);
  },

  assignMemberToTeam(memberId: string, teamId?: string) {
    clan.update((s) => {
      const members = s.members.map((m) => (m.id === memberId ? { ...m, teamId } : m));
      const teams = s.teams.map((t) => ({
        ...t,
        memberIds: members.filter((m) => m.teamId === t.id).map((m) => m.id)
      }));
      return { ...s, members, teams };
    });
    pushActivity(teamId ? `Roster update: member assigned.` : `Roster update: member unassigned.`);
  },

  scheduleMatch(match: Omit<Match, 'id' | 'result'> & { result?: Match['result'] }) {
    const id = nanoid();
    const full: Match = { ...match, id, result: match.result ?? '—' };
    clan.update((s) => ({ ...s, matches: [full, ...s.matches] }));
    pushActivity(`Match scheduled vs ${match.opponent}.`);
    return id;
  },

  updateMatch(id: string, patch: Partial<Omit<Match, 'id'>>) {
    clan.update((s) => ({ ...s, matches: s.matches.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
    pushActivity(`Match updated.`);
  },

  removeMatch(id: string) {
    clan.update((s) => ({ ...s, matches: s.matches.filter((m) => m.id !== id) }));
    pushActivity(`Match removed.`);
  },

  resetDemo() {
    const s = seed();
    clan.set(s);
    pushActivity('Demo data reloaded.');
  }
};

export const selectors = {
  teamById: (id: string) => derived(clan, (s) => s.teams.find((t) => t.id === id)),
  memberById: (id: string) => derived(clan, (s) => s.members.find((m) => m.id === id)),
  matchById: (id: string) => derived(clan, (s) => s.matches.find((m) => m.id === id))
};

export const stats = derived(clan, (s) => {
  const upcoming = s.matches
    .filter((m) => m.status !== 'Completed')
    .sort((a, b) => a.scheduledAtISO.localeCompare(b.scheduledAtISO));
  const completed = s.matches.filter((m) => m.status === 'Completed');
  const wins = completed.filter((m) => m.result === 'W').length;
  const losses = completed.filter((m) => m.result === 'L').length;
  const winRate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;
  const activeMembers = s.members.filter((m) => m.status === 'Active').length;
  return { upcoming, completed, wins, losses, winRate, activeMembers };
});

export const options = {
  games: ['Valorant', 'CS2', 'League', 'Apex', 'Dota'] as GameTitle[],
  memberRoles: ['IGL', 'Entry', 'Flex', 'Support', 'Coach', 'Sub'] as MemberRole[],
  memberStatuses: ['Active', 'Benched', 'Inactive'] as MemberStatus[],
  matchStatuses: ['Scheduled', 'Live', 'Completed'] as MatchStatus[]
};

