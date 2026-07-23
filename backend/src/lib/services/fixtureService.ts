import {
  RawMatch,
  RawClubWithLogo,
  RawFixtureDivision,
  RawStandingsEntry,
  FixtureMatch,
  FixtureClub,
  FixtureDivision,
  StandingsEntry,
  MatchStatus,
  FixtureInstance,
  RawInstance,
  FixtureRound,
} from '@/lib/types/fixture';
import { playerService } from '@/lib/services/playerService';

const HOCKEY_CHUBUT_BASE = 'https://sistema.hockeychubut.com.ar/api/public';
const DEFAULT_TOURNAMENT_ID = '205151';
const clubName = process.env.CLUB_NAME || 'Comercio';

function getTournamentId(): string {
  return process.env.TOURNAMENT_ID || DEFAULT_TOURNAMENT_ID;
}

function buildUrl(path: string): string {
  return `${HOCKEY_CHUBUT_BASE}/torneo/${getTournamentId()}/${path}`;
}

function mapStatus(estado: string): MatchStatus {
  return estado === 'CERRADO' ? 'completed' : 'pending';
}

function normalizeMatch(raw: RawMatch): FixtureMatch {
  return {
    id: raw.id,
    status: mapStatus(raw.estado),
    date: raw.fecha,
    venue: raw.cancha.nombre,
    instance: raw.instancia.id,
    homeTeam: {
      clubId: raw.local.club.id,
      clubName: raw.local.club.razonSocial,
    },
    awayTeam: {
      clubId: raw.visitante.club.id,
      clubName: raw.visitante.club.razonSocial,
    },
    score: raw.resultado ? { home: raw.resultado.golLocal, away: raw.resultado.golVisitante } : null,
  };
}

function normalizeClub(raw: RawClubWithLogo): FixtureClub {
  return {
    id: raw.id,
    name: raw.razonSocial,
    logo: raw.logo,
  };
}

function normalizeDivision(raw: RawFixtureDivision): FixtureDivision {
  return {
    id: raw.id,
    name: raw.nombre,
  };
}

function normalizeStandingsEntry(raw: RawStandingsEntry): StandingsEntry {
  return {
    position: raw.posicion,
    clubId: raw.clubId,
    clubName: raw.nombreClub,
    clubLogo: raw.logoClub,
    points: raw.puntos,
    played: raw.partidosJugados,
    won: raw.partidosGanados,
    drawn: raw.partidosEmpatados,
    lost: raw.partidosPerdidos,
    goalsFor: raw.golesFavor,
    goalsAgainst: raw.golesContra,
    goalDifference: raw.diferenciaGoles,
  };
}

function normalizeInstance(raw: RawInstance): FixtureInstance {
  return {
    id: raw.id,
    date: raw.fecha,
    description: raw.descripcion,
    round: raw.numero,
  };
}

async function getMatches(fixtureId: number): Promise<FixtureMatch[]> {
  const response = await fetch(buildUrl(`fixture/${fixtureId}/partido`));

  if (!response.ok) {
    throw new Error(`Failed to fetch matches: ${response.status} ${response.statusText}`);
  }

  const raw: RawMatch[] = await response.json();
  return raw.map(normalizeMatch);
}

async function getClubs(fixtureId: number): Promise<FixtureClub[]> {
  const response = await fetch(buildUrl(`fixture/${fixtureId}/club`));

  if (!response.ok) {
    throw new Error(`Failed to fetch clubs: ${response.status} ${response.statusText}`);
  }

  const raw: RawClubWithLogo[] = await response.json();
  return raw.map(normalizeClub);
}

async function getDivisions(): Promise<FixtureDivision[]> {
  const divisions: FixtureDivision[] = [];
  const response = await fetch(buildUrl('fixture'));

  if (!response.ok) {
    throw new Error(`Failed to fetch divisions: ${response.status} ${response.statusText}`);
  }

  const rawFixtureDivisions: RawFixtureDivision[] = await response.json();

  await Promise.all(
    rawFixtureDivisions.map(async (division) => {
      const standing = await getStandings(division.id);
      if (standing.some((entry) => entry.clubName.includes(clubName))) {
        divisions.push(normalizeDivision(division));
      }
    }),
  );

  return divisions.sort((a, b) => a.name.localeCompare(b.name));
}

async function getStandings(fixtureId: number): Promise<StandingsEntry[]> {
  const response = await fetch(buildUrl(`fixture/${fixtureId}/tabla-posiciones`));

  if (!response.ok) {
    throw new Error(`Failed to fetch standings: ${response.status} ${response.statusText}`);
  }

  const raw: RawStandingsEntry[] = await response.json();
  return raw.map(normalizeStandingsEntry);
}

async function getInstances(fixtureId: number): Promise<FixtureInstance[]> {
  const response = await fetch(buildUrl(`fixture/${fixtureId}/instancia`));

  if (!response.ok) {
    throw new Error(`Failed to fetch instances: ${response.status} ${response.statusText}`);
  }

  const raw: RawInstance[] = await response.json();
  return raw.map(normalizeInstance).sort((a, b) => a.round - b.round);
}

async function getFixtures(fixtureId: number): Promise<FixtureRound[]> {
  const [matches, clubs, instances] = await Promise.all([getMatches(fixtureId), getClubs(fixtureId), getInstances(fixtureId)]);

  clubs.forEach((club) => {
    matches.forEach((match) => {
      if (match.homeTeam.clubId === club.id) {
        match.homeTeam.logo = club.logo;
      }
      if (match.awayTeam.clubId === club.id) {
        match.awayTeam.logo = club.logo;
      }
    });
  });

  return instances.map((instance) => ({
    date: instance.date,
    description: instance.description,
    round: instance.round,
    matches: matches.filter((match) => match.instance === instance.id),
  }));
}

async function getNextMatchByCategory(categoryId: string): Promise<FixtureMatch | null> {
  const today = new Date().toISOString().slice(0, 10);
  const localDivision = await playerService.getCategoryById(categoryId);
  const remoteDivision = (await getDivisions()).find((x) => x.name.includes(localDivision?.name as string));

  if (!remoteDivision) return null;

  const [matches, clubs, instances] = await Promise.all([
    getMatches(remoteDivision.id),
    getClubs(remoteDivision.id),
    getInstances(remoteDivision.id),
  ]);

  const defaultClubId = clubs.find((club) => club.name.includes(clubName))?.id;

  if (!defaultClubId) {
    return null;
  }

  const nextInstance = instances.find((instance) => instance.date > today);

  const nextMatch = matches.find(
    (match) =>
      match.instance === nextInstance?.id &&
      match.status === 'pending' &&
      (match.awayTeam.clubId === defaultClubId || match.homeTeam.clubId === defaultClubId),
  );

  return nextMatch ?? null;
}

export const fixtureService = {
  getMatches,
  getClubs,
  getDivisions,
  getStandings,
  getInstances,
  getFixtures,
  getNextMatchByCategory,
};
