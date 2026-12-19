import Link from 'next/link';

async function getPosts(username) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/userPost?username=${encodeURIComponent(username)}`, { cache: 'no-store' });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data.filter((p) => !p.status || p.status === 'published') : [];
}

export default async function AuthorPage({ params }) {
  const { username } = await params;
  const posts = await getPosts(username);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      <section className="glass rounded-[2rem] p-6 md:p-8 mb-8" style={{boxShadow:'0 24px 50px -20px rgba(28,25,23,0.2), inset 0 1px 0 rgba(255,255,255,0.9)'}}>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">Author profile</p>
        <h1 className="mt-3 text-4xl md:text-5xl font-bold tracking-tight text-ink">{username}</h1>
        <p className="mt-4 text-lg text-stone-600 max-w-2xl">Published stories by {username}.</p>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-bold tracking-tight text-ink">Published posts</h2>
          <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold text-stone-600">{posts.length} {posts.length === 1 ? 'post' : 'posts'}</span>
        </div>
        {posts.length === 0 ? (
          <p className="text-stone-500">No published posts yet.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link key={post._id} href={`/post/${post._id}`} className="card3d block overflow-hidden rounded-3xl border border-white/70 bg-white/80 backdrop-blur-xl">
                <img src={post.img || 'https://via.placeholder.com/400x200'} alt={post.title} className="h-48 w-full object-cover" />
                <div className="p-5">
                  <p className="text-xs text-stone-500">{post.category}</p>
                  <h3 className="mt-2 text-xl font-bold tracking-tight text-ink line-clamp-2">{post.title}</h3>
                  <p className="mt-2 text-sm text-stone-600 line-clamp-2">{(post.excerpt || post.desc || '').replace(/<[^>]*>/g,' ').slice(0,120)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
