// import { ConnectMongodb } from "../../../lib/ConnectMongodb";
// import PostModel from "../../../models/PostModel";
// export async function GET(){
//     try{
//         await ConnectMongodb();
//         const postdata=await PostModel.find({});
        
//         return Response.json(postdata);

//     }
//     catch(error){
       
//         return Response.json(error.message);
//     }
// }
import { ConnectMongodb } from "../../../lib/ConnectMongodb";
import PostModel from "../../../models/PostModel";

export async function GET(req) {
  try {
    await ConnectMongodb();
   console.log("Hi");
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page")) || 1;
    const category = searchParams.get("category");
    const limit = 6;
    const skip = (page - 1) * limit;

    const search = searchParams.get("search")?.trim();
    const filter = { status: { $ne: "draft" } };
    if (category && category !== "All") filter.category = category;
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$and = [{ $or: [{ title: rx }, { desc: rx }] }];
    }

    const posts = await PostModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPosts = await PostModel.countDocuments(filter);

    return Response.json({
      posts,
      totalPages: Math.ceil(totalPosts / limit),
      currentPage: page,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
