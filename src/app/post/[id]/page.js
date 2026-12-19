"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Edit2, Eye, Trash2, Heart, Bookmark, Share2, Clock, ArrowLeft, MessageCircle, ChevronRight } from "lucide-react";
import { toast } from "react-toastify";
import { apiFetch, authHeaders, getToken } from "@/utils/api";
import { isLoggedIn } from "@/utils/auth";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function readingTime(html = "") {
  const words = String(html).replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

function slugify(text = "") {
  return text.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
}

function prepareContent(html = "") {
  const headings = [];
  const used = new Map();
  const contentHtml = String(html).replace(/<h([23])([^>]*)>(.*?)<\/h\1>/gi, (full, level, attrs, inner) => {
    const text = inner.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    let id = slugify(text) || `section-${level}`;
    const n = (used.get(id) || 0) + 1;
    used.set(id, n);
    if (n > 1) id = `${id}-${n}`;
    if (text) headings.push({ level: Number(level), text, id });
    if (/id\s*=/.test(attrs)) return full;
    return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
  });
  return { contentHtml, headings };
}

export default function PostDetails() {
  const { id: postId } = useParams();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [username, setUsername] = useState("");
  const [newComment, setNewComment] = useState("");
  const [editingCommentIndex, setEditingCommentIndex] = useState(null);
  const [editedComment, setEditedComment] = useState("");
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [related, setRelated] = useState([]);
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const total = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? Math.min(100, Math.max(0, (el.scrollTop / total) * 100)) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const storedUsername = typeof window !== "undefined" ? localStorage.getItem("username") : "";
        if (storedUsername) setUsername(storedUsername);
        if (!postId) { setError("Post ID is missing"); return; }

        const token = getToken();
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const url = `${process.env.NEXT_PUBLIC_API_URL}/post/${postId}?userId=${encodeURIComponent(storedUsername || "")}&newView=true`;
        const response = await fetch(url, { headers, cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Failed to fetch post");

        setPost(data);
        setLiked(!!data.isLiked);
        setLikesCount(Number(data.likesCount ?? data.likes ?? 0));
        setBookmarked(!!data.isBookmarked);

        try {
          const entry = { id: String(data._id || data.id || postId), title: data.title, img: data.img || '', author: data.author || '', date: data.date || '', category: data.category || '' };
          const key = 'reading-history';
          const prev = JSON.parse(localStorage.getItem(key) || '[]');
          const next = [entry, ...(Array.isArray(prev) ? prev.filter((x) => String(x.id) !== entry.id) : [])].slice(0, 20);
          localStorage.setItem(key, JSON.stringify(next));
        } catch { /* ignore */ }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [postId]);

  useEffect(() => {
    if (!postId) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/posts/${postId}/related`)
      .then((r) => r.json())
      .then((d) => setRelated(Array.isArray(d.posts) ? d.posts : []))
      .catch(() => {});
  }, [postId]);

  const { contentHtml, headings } = useMemo(() => prepareContent(post?.desc || ""), [post?.desc]);
  const minutes = useMemo(() => readingTime(post?.desc || ""), [post?.desc]);

  const showNotice = (msg, type = 'info') => {
    setNotice(msg);
    if (type === 'error') toast.error(msg);
    else toast.success(msg);
    window.setTimeout(() => setNotice(""), 2200);
  };

  const handleToggleLike = async () => {
    if (!isLoggedIn()) { showNotice("Log in to like this post.", 'error'); return; }
    setActionLoading('like');
    try {
      const data = await apiFetch(`/posts/${postId}/like`, { method: "POST" });
      setLiked(!!data.liked);
      setLikesCount(Number(data.likesCount || 0));
      toast.success(data.liked ? 'You liked this post' : 'Like removed');
    } catch (e) { toast.error(e.message || "Could not update like."); }
    finally { setActionLoading(''); }
  };

  const handleToggleBookmark = async () => {
    if (!isLoggedIn()) { showNotice("Log in to save this post.", 'error'); return; }
    setActionLoading('bookmark');
    try {
      if (bookmarked) {
        await apiFetch(`/posts/${postId}/bookmark`, { method: "DELETE" });
        setBookmarked(false);
        toast.success("Removed from saved articles.");
      } else {
        await apiFetch(`/posts/${postId}/bookmark`, { method: "POST" });
        setBookmarked(true);
        toast.success("Saved to your reading list.");
      }
    } catch (e) { toast.error(e.message || "Could not update bookmark."); }
    finally { setActionLoading(''); }
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: post?.title || "Blog post", url });
      } else {
        await navigator.clipboard.writeText(url);
        showNotice("Link copied.");
      }
    } catch {
      try { await navigator.clipboard.writeText(url); showNotice("Link copied."); } catch {}
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!username) { toast.error("Please log in to add a comment"); return; }
    if (!newComment.trim()) { toast.error("Comment cannot be empty"); return; }
    setActionLoading('comment');
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/addCommand`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ postId, username, command: newComment }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Failed to add comment");
      setPost((prev) => ({ ...prev, commands: [...(prev.commands || []), data.data || { username, command: newComment, createdAt: new Date().toISOString() }] }));
      setNewComment("");
      toast.success("Comment posted");
    } catch (error) { toast.error(error.message); }
    finally { setActionLoading(''); }
  };

  const handleEditComment = (index, currentComment) => { setEditingCommentIndex(index); setEditedComment(currentComment); };

  const handleUpdateComment = async (e) => {
    e.preventDefault();
    if (!editedComment.trim()) { toast.error("Comment cannot be empty"); return; }
    setActionLoading('edit-comment');
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/updateCommand`, {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ id: postId, username, command: editedComment, index: editingCommentIndex }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Failed to update comment");
      setPost((prev) => { const updated = [...(prev.commands || [])]; updated[editingCommentIndex] = { ...updated[editingCommentIndex], command: editedComment }; return { ...prev, commands: updated }; });
      setEditingCommentIndex(null); setEditedComment("");
      toast.success("Comment updated");
    } catch (error) { toast.error(error.message); }
    finally { setActionLoading(''); }
  };

  const handleDeleteComment = async (index) => {
    if (!window.confirm('Delete this comment?')) return;
    setActionLoading(`del-comment-${index}`);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/deleteCommand`, {
        method: "DELETE",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ id: postId, commandIndex: index, username }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Failed to delete comment");
      setPost((prev) => ({ ...prev, commands: (prev.commands || []).filter((_, i) => i !== index) }));
      toast.success("Comment deleted");
    } catch (error) { toast.error(error.message); }
    finally { setActionLoading(''); }
  };

  if (loading) return <div className="mx-auto max-w-3xl px-5 py-24 text-stone-500">Loading post...</div>;
  if (error) return <div className="mx-auto max-w-3xl px-5 py-24"><p className="text-red-700">{error}</p><Link href="/" className="mt-4 inline-flex items-center gap-2 text-accent font-semibold"><ArrowLeft className="w-4 h-4" />Back to home</Link></div>;
  if (!post) return <div className="mx-auto max-w-3xl px-5 py-24 text-stone-600">Post not found.</div>;

  return (
    <>
      <div className="fixed left-0 top-0 z-[60] h-1 bg-orange-100/70 w-full">
        <div className="h-full bg-gradient-to-r from-orange-600 via-orange-500 to-amber-400 transition-[width] duration-150" style={{ width: `${progress}%` }} />
      </div>

      <div className="mx-auto max-w-6xl px-5 mt-6 mb-16">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 hover:text-accent mb-5">
          <ArrowLeft className="w-4 h-4" /> Back to stories
        </Link>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <article className="glass rounded-[2rem] px-5 md:px-10 py-8 md:py-10">
            <header>
              <div className="flex flex-wrap items-center gap-2 text-sm text-stone-500">
                <span className="rounded-full bg-orange-50 text-accent border border-orange-100 px-3 py-1 font-semibold">{post.category || 'General'}</span>
                {formatDate(post.date) && <time dateTime={post.date}>{formatDate(post.date)}</time>}
                <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" />{minutes} min read</span>
                <span className="flex items-center gap-1.5"><Eye className="w-4 h-4" />{post.views || 0} views</span>
              </div>

              <h1 className="mt-4 text-4xl md:text-5xl font-bold tracking-tight leading-[1.05] text-ink">{post.title}</h1>
              {post.excerpt && <p className="mt-4 text-lg leading-relaxed text-stone-600 max-w-3xl">{post.excerpt}</p>}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-stone-200/80 py-4">
                <Link href={`/author/${encodeURIComponent(post.author || '')}`} className="flex items-center gap-3 group">
                  <span className="btn-gradient flex w-10 h-10 items-center justify-center rounded-full text-white text-sm font-bold">
                    {(post.author || "?").charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="font-semibold text-ink group-hover:text-accent transition-colors">{post.author}</p>
                    <p className="text-xs text-stone-500">Author</p>
                  </div>
                </Link>

                <div className="flex items-center gap-2">
                  <button disabled={actionLoading==='like'} onClick={handleToggleLike} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${liked ? 'border-red-200 bg-red-50 text-red-600' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'}`}>
                    {actionLoading==='like' ? <span className="spinner spinner-dark" style={{width:14,height:14}} /> : <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />} {likesCount}
                  </button>
                  <button disabled={actionLoading==='bookmark'} onClick={handleToggleBookmark} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${bookmarked ? 'border-orange-200 bg-orange-50 text-accent' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'}`}>
                    {actionLoading==='bookmark' ? <span className="spinner spinner-dark" style={{width:14,height:14}} /> : <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />} {bookmarked ? 'Saved' : 'Save'}
                  </button>
                  <button onClick={handleShare} className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                    <Share2 className="w-4 h-4" /> Share
                  </button>
                </div>
              </div>
              {notice && <p className="mt-3 text-sm text-stone-600">{notice}</p>}
            </header>

            {post.img && (
              <img src={post.img} alt={post.title} className="mt-8 w-full aspect-[16/9] object-cover rounded-3xl shadow-2xl" />
            )}

            <div className="article-body mt-8 text-[17px]" dangerouslySetInnerHTML={{ __html: contentHtml }} />

            {Array.isArray(post.tags) && post.tags.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-stone-100 border border-stone-200 px-3 py-1 text-xs font-semibold text-stone-600">#{tag}</span>
                ))}
              </div>
            )}

            <section className="mt-14 border-t border-stone-900/10 pt-10" aria-label="Comments">
              <h2 className="text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-accent" /> Comments ({post.commands?.length || 0})
              </h2>

              <div className="mt-6 divide-y divide-stone-900/10">
                {(post.commands || []).length > 0 ? (
                  (post.commands || []).map((command, index) => (
                    <div key={index} className="py-5">
                      <div className="flex items-start gap-3">
                        <span className="flex-shrink-0 flex w-9 h-9 items-center justify-center rounded-full bg-stone-200 text-stone-700 text-xs font-bold">
                          {(command.username || "?").charAt(0).toUpperCase()}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <span className="font-semibold text-sm text-ink">{command.username}</span>
                              {command.createdAt && <span className="ml-2 text-xs text-stone-400">{formatDate(command.createdAt)}</span>}
                            </div>
                            {username === command.username && (
                              <span className="flex gap-3">
                                <button onClick={() => handleEditComment(index, command.command)} aria-label="Edit comment" className="text-stone-500 hover:text-accent transition-colors"><Edit2 className="w-4 h-4" /></button>
                                <button disabled={actionLoading===`del-comment-${index}`} onClick={() => handleDeleteComment(index)} aria-label="Delete comment" className="text-stone-500 hover:text-red-700 transition-colors disabled:opacity-50">{actionLoading===`del-comment-${index}` ? <span className="spinner spinner-dark" style={{width:14,height:14}} /> : <Trash2 className="w-4 h-4" />}</button>
                              </span>
                            )}
                          </div>
                          {editingCommentIndex === index ? (
                            <form onSubmit={handleUpdateComment} className="mt-2 flex items-center gap-2">
                              <input type="text" value={editedComment} onChange={(e) => setEditedComment(e.target.value)} placeholder="Edit your comment..." className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-ink" />
                              <button type="submit" disabled={actionLoading==='edit-comment'} className="px-4 py-2.5 btn-gradient text-white text-sm font-semibold rounded-full disabled:opacity-70 inline-flex items-center gap-2">{actionLoading==='edit-comment' && <span className="spinner" />}{actionLoading==='edit-comment' ? 'Saving...' : 'Save'}</button>
                              <button type="button" onClick={() => { setEditingCommentIndex(null); setEditedComment(''); }} className="px-4 py-2.5 border border-stone-900/20 text-sm font-semibold text-ink rounded-lg hover:border-ink">Cancel</button>
                            </form>
                          ) : (
                            <p className="mt-1 text-[15px] leading-relaxed text-stone-700">{command.command}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-6 text-stone-500">No comments yet. Be the first to reply.</p>
                )}
              </div>

              {username ? (
                <form onSubmit={handleAddComment} className="mt-6 flex items-center gap-2">
                  <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Write a comment..." className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10" />
                  <button type="submit" disabled={actionLoading==='comment'} className="px-5 py-2.5 btn-gradient text-white text-sm font-semibold rounded-full transition-transform active:scale-95 disabled:opacity-70 inline-flex items-center gap-2">
                    {actionLoading==='comment' && <span className="spinner" />}
                    {actionLoading==='comment' ? 'Posting...' : 'Post'}
                  </button>
                </form>
              ) : (
                <p className="mt-6 text-stone-500"> <Link href="/Login" className="text-accent font-semibold hover:text-ink">Log in</Link> to join the discussion.</p>
              )}
            </section>
          </article>

          <aside className="space-y-5">
            {headings.length > 0 && (
              <div className="glass rounded-2xl p-5 sticky top-28">
                <p className="text-sm font-bold text-ink mb-3">On this page</p>
                <nav className="space-y-2">
                  {headings.map((h, i) => (
                    <a key={`${h.id}-${i}`} href={`#${h.id}`} className={`block text-sm text-stone-600 hover:text-accent transition-colors ${h.level === 3 ? 'pl-3' : ''}`}>
                      {h.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            <div className="glass rounded-2xl p-5">
              <p className="text-sm font-bold text-ink mb-3">About the author</p>
              <div className="flex items-center gap-3">
                <span className="btn-gradient flex w-11 h-11 items-center justify-center rounded-full text-white font-bold">
                  {(post.author || "?").charAt(0).toUpperCase()}
                </span>
                <div>
                  <p className="font-semibold text-ink">{post.author}</p>
                  <Link href={`/author/${encodeURIComponent(post.author || '')}`} className="text-xs text-accent font-semibold hover:text-ink">View profile</Link>
                </div>
              </div>
            </div>

            {related.length > 0 && (
              <div className="glass rounded-2xl p-5">
                <p className="text-sm font-bold text-ink mb-3">Related articles</p>
                <div className="space-y-4">
                  {related.map((r) => (
                    <Link key={r._id} href={`/post/${r._id}`} className="group flex gap-3">
                      <img src={r.img || 'https://via.placeholder.com/96x72'} alt="" className="w-20 h-16 rounded-lg object-cover bg-stone-100 border border-stone-200/70 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink group-hover:text-accent line-clamp-2 leading-snug">{r.title}</p>
                        <p className="mt-1 text-xs text-stone-500">{formatDate(r.date)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
