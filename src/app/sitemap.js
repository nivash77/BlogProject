export default async function sitemap() {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  const staticRoutes = ['', '/about', '/Login', '/Signup'].map((p) => ({
    url: `${site}${p || '/'}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: p === '' ? 1 : 0.6,
  }));

  try {
    const res = await fetch(`${api}/posts?page=1&limit=100`, { cache: 'no-store' });
    const data = await res.json();
    const posts = Array.isArray(data.posts) ? data.posts : [];
    const postRoutes = posts.map((p) => ({
      url: `${site}/post/${p._id || p.id}`,
      lastModified: p.updatedAt || p.createdAt || new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));
    return [...staticRoutes, ...postRoutes];
  } catch {
    return staticRoutes;
  }
}
