import { ConnectMongodb } from "../../../lib/ConnectMongodb";
import PostModel from "../../../models/PostModel";

export async function POST(req) {
  try {
    await ConnectMongodb();
    const { title, desc, img, commands, author, date, category, status } = await req.json();
    const cleanCategory = typeof category === 'string' ? category.trim() : category;
    const cleanStatus = status === 'draft' ? 'draft' : 'published';

    if (!title || !desc || !img || !author || !date || !cleanCategory) {
      return Response.json(
        { success: false, message: "All fields are required" },
        { status: 400 }
      );
    }

    const newPost = new PostModel({
      title,
      desc,
      img,
      commands: commands || [],
      author,
      date,
      category: cleanCategory,
      status: cleanStatus,
    });

    const savedPost = await newPost.save();

    return Response.json({ success: true, data: savedPost });
  } catch (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
