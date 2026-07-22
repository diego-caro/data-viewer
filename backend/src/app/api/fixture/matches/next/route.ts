import { NextRequest, NextResponse } from 'next/server';
import { fixtureService } from '@/lib/services/fixtureService';
import { requireAuth } from '@/lib/middleware/auth';
import { FixtureMatchResponse } from '@/lib/types/fixture';

export async function GET(request: NextRequest): Promise<NextResponse<FixtureMatchResponse | { error: string }>> {
  const auth = requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const categoryIdParam = request.nextUrl.searchParams.get('categoryId');
  if (!categoryIdParam) {
    return NextResponse.json({ error: 'categoryId query parameter is required' }, { status: 400 });
  }

  const categoryId = categoryIdParam;
  if (categoryId === '') {
    return NextResponse.json({ error: 'categoryId must have a value' }, { status: 400 });
  }

  try {
    const match = await fixtureService.getNextMatchByCategory(categoryId);
    return NextResponse.json({ data: match });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch next match' }, { status: 500 });
  }
}
