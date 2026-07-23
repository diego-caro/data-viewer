import { GET } from '@/app/api/fixture/matches/next/route';
import { fixtureService } from '@/lib/services/fixtureService';
import { userService } from '@/lib/services/userService';
import { FixtureMatch } from '@/lib/types/fixture';
import { NextRequest } from 'next/server';

jest.mock('@/lib/services/fixtureService');
jest.mock('@/lib/services/userService');

const mockedFixtureService = fixtureService as jest.Mocked<typeof fixtureService>;
const mockedUserService = userService as jest.Mocked<typeof userService>;

function createRequest(categoryId?: string, authHeader?: string): NextRequest {
  const headers: Record<string, string> = {};
  if (authHeader) headers['authorization'] = authHeader;
  const query = categoryId !== undefined ? `?categoryId=${categoryId}` : '';
  return new NextRequest(`http://localhost:3000/api/fixture/matches/next${query}`, { headers });
}

const MOCK_MATCH: FixtureMatch = {
  id: 208130,
  status: 'pending',
  date: '2099-06-20T03:00:00Z',
  venue: 'C.E.C. Hockey',
  instance: 207304,
  homeTeam: { clubId: 5, clubName: 'Club Empleados de Comercio' },
  awayTeam: { clubId: 12, clubName: 'Trelew R.C.' },
  score: null,
};

describe('GET /api/fixture/matches/next', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUserService.verifyToken.mockReturnValue({ userId: 'u1', role: 'player' });
  });

  it('should return the next match for the given category', async () => {
    mockedFixtureService.getNextMatchByCategory.mockResolvedValue(MOCK_MATCH);

    const response = await GET(createRequest('cat-1', 'Bearer valid-token'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mockedFixtureService.getNextMatchByCategory).toHaveBeenCalledWith('cat-1');
    expect(body.data).toEqual(MOCK_MATCH);
  });

  it('should return data null when there is no next match', async () => {
    mockedFixtureService.getNextMatchByCategory.mockResolvedValue(null);

    const response = await GET(createRequest('cat-1', 'Bearer valid-token'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toBeNull();
  });

  it('should return 400 when categoryId is missing', async () => {
    const response = await GET(createRequest(undefined, 'Bearer valid-token'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBeDefined();
    expect(mockedFixtureService.getNextMatchByCategory).not.toHaveBeenCalled();
  });

  it('should return 400 when categoryId is empty', async () => {
    const response = await GET(createRequest('', 'Bearer valid-token'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(mockedFixtureService.getNextMatchByCategory).not.toHaveBeenCalled();
  });

  it('should return 401 without auth', async () => {
    const response = await GET(createRequest('cat-1'));
    expect(response.status).toBe(401);
  });

  it('should return 500 when the service throws', async () => {
    mockedFixtureService.getNextMatchByCategory.mockRejectedValue(new Error('API down'));

    const response = await GET(createRequest('cat-1', 'Bearer valid-token'));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBeDefined();
  });
});
