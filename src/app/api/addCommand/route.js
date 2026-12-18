import PostModel from '../../../models/PostModel';
import { ConnectMongodb } from '../../../lib/ConnectMongodb';

export async function POST(req) {
  try {
    await ConnectMongodb();
    const { postId, username, command } = await req.json();

    if (!postId || !username || !command) {
      return Response.json(
        { success: false, message: 'Post ID, username, and comment are required' },
        { status: 400 }
      );
    }

    const post = await PostModel.findById(postId);
    if (!post) {
      return Response.json(
        { success: false, message: 'Post not found' },
        { status: 404 }
      );
    }

    post.commands.push({ username, command });
    await post.save();

    const addedComment = post.commands[post.commands.length - 1];
    return Response.json({ success: true, message: 'Comment added successfully', comment: addedComment });
  } catch (error) {
    console.error('Error adding comment:', error);
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
