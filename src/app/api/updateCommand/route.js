import { NextResponse } from 'next/server';
import { ConnectMongodb } from '../../../lib/ConnectMongodb';
import PostModel from '../../../models/PostModel';

export async function PUT(req) {
  try {
    await ConnectMongodb();
    const { id, command, username, index } = await req.json();

    if (!id || !command || !username || !Number.isInteger(index) || index < 0) {
      return NextResponse.json({ message: 'All fields are required' }, { status: 400 });
    }

    if (command.trim() === '') {
      return NextResponse.json({ message: 'Comment cannot be empty' }, { status: 400 });
    }

    const post = await PostModel.findById(id);
    if (!post) {
      return NextResponse.json({ message: 'Post not found' }, { status: 404 });
    }

    const existingComment = post.commands[index];
    if (!existingComment || existingComment.username !== username) {
      return NextResponse.json({ message: 'Comment not found or no changes made' }, { status: 404 });
    }

    existingComment.command = command;
    await post.save();

    return NextResponse.json({ message: 'Comment updated successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error updating comment:', error);
    return NextResponse.json({ message: 'Error updating comment' }, { status: 500 });
  }
}