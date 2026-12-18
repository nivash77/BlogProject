import { ConnectMongodb } from '../../../lib/ConnectMongodb';
import PostModel from '../../../models/PostModel';

export async function GET() {
  try {
    await ConnectMongodb();
    const all = await PostModel.distinct('category', { status: { $ne: 'draft' } });
    const categories = all.filter(Boolean);
    return Response.json({ categories });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
