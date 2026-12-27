import { getRestaurant } from '@/lib/queries';
import { logError } from '@/lib/request';

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const restaurant = await getRestaurant((await params).slug);
    if (!restaurant) return Response.json({ error: 'not_found' }, { status: 404 });
    return Response.json(restaurant);
  } catch (error) {
    logError('restaurant_read_failed', error);
    return Response.json({ error: 'server_error' }, { status: 500 });
  }
}
