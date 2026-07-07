import { GET } from '@/app/api/fixture/categories/route';
import { fixtureService } from '@/lib/services/fixtureService';
import { userService } from '@/lib/services/userService';
import { Category } from '@/lib/types/player';
import { NextRequest } from 'next/server';

jest.mock('@/lib/services/fixtureService');
jest.mock('@/lib/services/userService');

const mockedFixtureService = fixtureService as jest.Mocked<typeof fixtureService>;
const mockedUserService = userService as jest.Mocked<typeof userService>;

function createRequest(authHeader?: string): NextRequest {
  const headers: Record<string, string> = {};
  if (authHeader) headers['authorization'] = authHeader;
  return new NextRequest('http://localhost:3000/api/fixture/categories', { headers });
}

const MOCK_CATEGORIES: Category[] = [
  { id: 'cat-1', name: 'Mixto Sub 14 A' },
  { id: 'cat-2', name: 'Mixto Sub 16 A' },
];

describe('GET /api/fixture/categories', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUserService.verifyToken.mockReturnValue({ userId: 'u1', role: 'admin' });
  });

  it('should return enabled travel categories from fixtureService', async () => {
    mockedFixtureService.getEnabledTravelCategories.mockResolvedValue(MOCK_CATEGORIES);

    const response = await GET(createRequest('Bearer valid-token'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toEqual(MOCK_CATEGORIES);
    expect(mockedFixtureService.getEnabledTravelCategories).toHaveBeenCalledTimes(1);
  });

  it('should return an empty array when no categories are enabled', async () => {
    mockedFixtureService.getEnabledTravelCategories.mockResolvedValue([]);

    const response = await GET(createRequest('Bearer valid-token'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toEqual([]);
  });

  it('should return 500 when the service throws', async () => {
    mockedFixtureService.getEnabledTravelCategories.mockRejectedValue(
      new Error('Failed to fetch divisions: 500 Internal Server Error')
    );

    const response = await GET(createRequest('Bearer valid-token'));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe('Failed to fetch enabled travel categories');
  });

  it('should return 401 without auth', async () => {
    const response = await GET(createRequest());
    expect(response.status).toBe(401);
    expect(mockedFixtureService.getEnabledTravelCategories).not.toHaveBeenCalled();
  });
});
