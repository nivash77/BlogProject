import { NextResponse } from 'next/server';
import { ConnectMongodb } from '../../../lib/ConnectMongodb';
import PostModel from '../../../models/PostModel';

export async function DELETE(req) {
  try {
    await ConnectMongodb();
    const { id, username, index } = await req.json();

    if (!id || !username || !Number.isInteger(index) || index < 0) {
      return NextResponse.json({ message: 'All fields are required' }, { status: 400 });
    }

    const post = await PostModel.findById(id);
    if (!post) {
      return NextResponse.json({ message: 'Post not found' }, { status: 404 });
    }

    const existingComment = post.commands[index];
    if (!existingComment || existingComment.username !== username) {
      return NextResponse.json({ message: 'Comment not found or no changes made' }, { status: 404 });
    }

    post.commands.splice(index, 1);
    await post.save();

    return NextResponse.json({ message: 'Comment deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting comment:', error);
    return NextResponse.json({ message: 'Error deleting comment' }, { status: 500 });
  }
}