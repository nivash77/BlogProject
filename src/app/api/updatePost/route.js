import { NextResponse } from 'next/server';
import { ConnectMongodb } from '../../../lib/ConnectMongodb';
import PostModel from '../../../models/PostModel';

export async function POST(req) {
  try {
    await ConnectMongodb();
    const { id, title, desc, img, author, date, category, status } = await req.json();

    if (!id || !title || !desc || !img) {
      return NextResponse.json({ message: "All fields are required" }, { status: 400 });
    }

    const updateData = { title, desc, img };
    if (author) updateData.author = author;
    if (date) updateData.date = date;
    const cleanCategory = typeof category === 'string' ? category.trim() : '';
    if (cleanCategory) updateData.category = cleanCategory;
    if (status === 'draft' || status === 'published') updateData.status = status;

    const updateResult = await PostModel.updateOne(
      { _id: id },
      { $set: updateData }
    );

    if (updateResult.modifiedCount > 0) {
      return NextResponse.json({ message: 'Post updated successfully' }, { status: 200 });
    } else {
      return NextResponse.json({ message: 'Post not found or no changes made' }, { status: 404 });
    }
  } catch (error) {
    console.error("Error updating post:", error);
    return NextResponse.json({ message: "Error updating post" }, { status: 500 });
  }
}
