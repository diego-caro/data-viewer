import { NextRequest, NextResponse } from 'next/server';
import { fixtureService } from '@/lib/services/fixtureService';
import { requireAuth } from '@/lib/middleware/auth';
import { CategoriesResponse } from '@/lib/types/player';

export async function GET(request: NextRequest): Promise<NextResponse<CategoriesResponse | { error: string }>> {
  const auth = requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const categories = await fixtureService.getEnabledTravelCategories();

    return NextResponse.json({ data: categories });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch enabled travel categories' }, { status: 500 });
  }
}
