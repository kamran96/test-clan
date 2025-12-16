export type ID = string;

export type GameTitle = 'Valorant' | 'CS2' | 'League' | 'Apex' | 'Dota';

export type MemberRole = 'IGL' | 'Entry' | 'Flex' | 'Support' | 'Coach' | 'Sub';
export type MemberStatus = 'Active' | 'Benched' | 'Inactive';

export type MatchStatus = 'Scheduled' | 'Live' | 'Completed';
export type MatchResult = 'W' | 'L' | '—';

export type Team = {
  id: ID;
  name: string;
  tag: string;
  game: GameTitle;
  rank: string;
  memberIds: ID[];
};

export type Member = {
  id: ID;
  handle: string;
  name: string;
  role: MemberRole;
  status: MemberStatus;
  rating: number; // 0..100
  teamId?: ID;
  joinedAtISO: string;
};

export type Match = {
  id: ID;
  game: GameTitle;
  teamId: ID;
  opponent: string;
  scheduledAtISO: string;
  status: MatchStatus;
  result: MatchResult;
  score?: string; // e.g. "2-1"
};

export type ClanState = {
  clanName: string;
  teams: Team[];
  members: Member[];
  matches: Match[];
  activity: { id: ID; atISO: string; message: string }[];
};

