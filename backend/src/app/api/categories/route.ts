import { NextRequest, NextResponse } from 'next/server';
import { playerService } from '@/lib/services/playerService';
import { requireAuth } from '@/lib/middleware/auth';
import { CategoriesResponse } from '@/lib/types/player';

export async function GET(request: NextRequest): Promise<NextResponse<CategoriesResponse | { error: string }>> {
  const auth = requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const searchParams = request.nextUrl.searchParams;
  const travelOnly = searchParams.get('travel') === 'true';
  const withPlayers = searchParams.get('include') === 'players';

  try {
    const data = withPlayers ? await playerService.getCategoriesWithPlayers() : await playerService.getCategories(travelOnly);

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch categories with players' }, { status: 500 });
  }
}
