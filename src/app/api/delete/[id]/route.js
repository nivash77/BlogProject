import { NextResponse } from 'next/server';
import { ConnectMongodb } from '../../../../lib/ConnectMongodb';
import PostModel from '../../../../models/PostModel';

export async function DELETE(req, { params }) {
  try {
    await ConnectMongodb();
    const { id } = await params;

    const deletedPost = await PostModel.findByIdAndDelete(id);
    if (!deletedPost) {
      return NextResponse.json({ message: 'Post not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Post deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting post:', error);
    return NextResponse.json({ message: 'Error deleting post' }, { status: 500 });
  }
}
