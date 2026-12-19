"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isLoggedIn } from "../utils/auth";
import { ArrowRight, Eye, Plus } from "lucide-react";
import { SearchBar } from "../components/SearchBar";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function readingTimeFromHtml(html = "") {
  const words = String(html || "").replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mounted, setMounted] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState(["All"]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchPosts(currentPage, selectedCategory, searchQuery);
    }, 300);
    return () => clearTimeout(t);
  }, [currentPage, selectedCategory, searchQuery]);

  const fetchCategories = async () => {
    try {
      const res = await fetch(`/api/Categories`);
      const data = await res.json();

      if (Array.isArray(data.categories)) {
        setCategories(["All", ...data.categories]);
      } else if (Array.isArray(data)) {
        setCategories(["All", ...data]);
      } else {
        console.warn("Unexpected categories format:", data);
      }
    } catch (err) {
      console.error("Failed to fetch categories", err);
    }
  };

  const fetchPosts = async (page, category, search = "") => {
    setLoading(true);
    setError(null);
    try {
      const categoryQuery = category !== "All" ? `&category=${category}` : "";
      const searchParam = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(
        `/api/posts?page=${page}${categoryQuery}${searchParam}`
      );
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const { posts = [], totalPages = 1 } = await res.json();
      setPosts(posts);
      setFilteredPosts(posts);
      setTotalPages(totalPages);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching posts:", err.message);
      setError(err.message);
      setLoading(false);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    const q = (query || '').toLowerCase();
    const filtered = posts.filter(
      (post) =>
        (post.title || '').toLowerCase().includes(q) ||
        (post.short_description || post.excerpt || post.desc || '').toLowerCase().includes(q)
    );
    setFilteredPosts(filtered);
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-24">
        <p className="text-lg text-stone-500">Loading posts…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-24">
        <h1 className="text-3xl font-bold tracking-tight">Posts could not be loaded</h1>
        <p className="mt-3 text-stone-600">
          {error} — check that the API server is running, then reload this page.
        </p>
      </div>
    );
  }

  const lead = filteredPosts[0];
  const archive = filteredPosts.slice(1);
  const loggedIn = mounted && isLoggedIn();

  return (
    <div className="mx-auto max-w-6xl px-5">
      {/* Opening with floating gradient orbs */}
      <section className="relative pt-10 pb-12 md:pt-16 md:pb-16">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="floaty absolute -top-10 right-[12%] h-56 w-56 rounded-full bg-gradient-to-br from-orange-400/50 to-amber-300/40 blur-3xl" />
          <div className="floaty absolute top-24 left-[4%] h-40 w-40 rounded-full bg-gradient-to-br from-amber-300/50 to-orange-500/30 blur-3xl [animation-delay:1.2s]" />
        </div>
        <h1 className="relative text-5xl md:text-7xl font-bold tracking-tight leading-[0.98] text-ink max-w-3xl">
          Welcome to <span className="text-gradient">our blog</span>
        </h1>
        <p className="relative mt-5 text-lg leading-relaxed text-stone-600 max-w-xl">
          Discover the latest insights and stories that inspire and inform.
        </p>
      </section>

      {/* Category pills + search */}
      <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <nav className="flex flex-wrap gap-2" aria-label="Categories">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 active:scale-95 ${
                selectedCategory === cat
                  ? "btn-gradient text-white"
                  : "glass text-stone-600 hover:text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </nav>
        <div className="w-full md:max-w-xs">
          <SearchBar onSearch={handleSearch} />
        </div>
      </section>

      {filteredPosts.length > 0 ? (
        <>
          {/* Lead story — large 3D card */}
          {lead && (
            <article className="card3d group mt-10 grid overflow-hidden rounded-[2rem] border border-white/70 bg-white/80 backdrop-blur-xl md:grid-cols-12">
              <Link href={`/post/${lead.id}`} className="relative block overflow-hidden md:col-span-7">
                <img
                  className="h-full w-full aspect-[4/3] md:aspect-auto object-cover transition-transform duration-700 group-hover:scale-105"
                  src={lead.img || "https://via.placeholder.com/800x600"}
                  alt={lead.title}
                />
                <span className="btn-gradient absolute left-4 top-4 rounded-full px-3.5 py-1.5 text-xs font-bold text-white shadow-lg">
                  {lead.category}
                </span>
              </Link>
              <div className="flex flex-col justify-center p-7 md:col-span-5 md:p-9">
                <p className="text-sm text-stone-500 flex flex-wrap items-center gap-3">
                  {formatDate(lead.date) && <time dateTime={lead.date}>{formatDate(lead.date)}</time>}
                  <span className="flex items-center gap-1.5">
                    <Eye className="w-4 h-4" /> {lead.views || 0}
                  </span>
                  <span>{readingTimeFromHtml(lead.desc)} min read</span>
                </p>
                <Link href={`/post/${lead.id}`}>
                  <h2 className="mt-3 text-3xl md:text-4xl font-bold tracking-tight leading-tight text-ink group-hover:text-accent transition-colors">
                    {lead.title}
                  </h2>
                </Link>
                <p className="mt-4 text-stone-600 line-clamp-3 leading-relaxed">
                  {lead.short_description || (lead.desc || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)}
                </p>
                <p className="mt-4 text-sm text-stone-500">by {lead.author}</p>
                <Link
                  href={`/post/${lead.id}`}
                  className="mt-6 inline-flex w-fit items-center gap-2 rounded-full px-5 py-2.5 btn-gradient text-sm font-semibold text-white transition-transform active:scale-95"
                >
                  Read story <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          )}

          {/* Archive — 3D cards */}
          {archive.length > 0 && (
            <section aria-label="More posts" className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {archive.map((post) => (
                <Link
                  key={post.id}
                  href={`/post/${post.id}`}
                  className="card3d group block overflow-hidden rounded-3xl border border-white/70 bg-white/80 backdrop-blur-xl"
                >
                  <div className="relative overflow-hidden">
                    <img
                      className="h-48 w-full object-cover transition-transform duration-700 group-hover:scale-110"
                      src={post.img || "https://via.placeholder.com/400x200"}
                      alt={post.title}
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-white/85 backdrop-blur px-3 py-1 text-xs font-bold text-orange-800 shadow">
                      {post.category}
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                      {formatDate(post.date) && <time dateTime={post.date}>{formatDate(post.date)}</time>}
                      <span className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> {post.views || 0}
                      </span>
                      <span>{readingTimeFromHtml(post.desc)} min read</span>
                    </p>
                    <h3 className="mt-2 text-xl font-bold tracking-tight leading-snug text-ink group-hover:text-accent transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-sm text-stone-600 line-clamp-2 leading-relaxed">
                      {post.short_description || (post.desc || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)}
                    </p>
                    <p className="mt-4 text-sm text-stone-500">by {post.author}</p>
                  </div>
                </Link>
              ))}
            </section>
          )}
        </>
      ) : (
        <p className="py-16 text-lg text-stone-500">
          No posts found. Try another category or search term.
        </p>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-center gap-4 py-12">
        <button
          onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
          disabled={currentPage === 1}
          className="glass px-5 py-2.5 text-sm font-semibold rounded-full text-ink transition-transform active:scale-95 disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-sm text-stone-600 tabular-nums">
          Page {currentPage} of {totalPages}
        </span>
        <button
          onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
          disabled={currentPage === totalPages}
          className="glass px-5 py-2.5 text-sm font-semibold rounded-full text-ink transition-transform active:scale-95 disabled:opacity-40"
        >
          Next
        </button>
      </div>

      {/* Write CTA */}
      <div className="flex justify-center pb-20">
        {loggedIn ? (
          <Link
            href="/dashboard/posts/new"
            className="btn-gradient inline-flex items-center justify-center gap-2 px-7 h-13 py-3.5 text-white font-semibold rounded-full transition-transform active:scale-95"
          >
            <Plus className="w-5 h-5" /> Write a post
          </Link>
        ) : (
          <Link
            href="/Login"
            className="glass inline-flex items-center justify-center px-7 py-3.5 text-ink font-semibold rounded-full transition-transform active:scale-95"
          >
            Log in to write
          </Link>
        )}
      </div>
    </div>
  );
}
