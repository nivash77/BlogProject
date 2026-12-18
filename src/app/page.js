"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isLoggedIn } from "../lib/auth";
import { Plus } from "lucide-react";
import { SearchBar } from "../components/SearchBar";
import { IoEye } from "react-icons/io5";

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState(["All"]);
  const [selectedCategory, setSelectedCategory] = useState("All");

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
    setCurrentPage(1);
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    setSearchQuery("");
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-12 text-center sm:px-6 sm:py-16">
        <h2 className="text-4xl font-bold text-white">Loading...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-12 text-center sm:px-6 sm:py-16">
        <h2 className="text-4xl font-bold text-red-500">Error</h2>
        <p className="text-gray-200 mt-2">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <main className="container mx-auto max-w-6xl px-4 py-10 text-center sm:px-6 sm:py-16">
        <h2 className="text-4xl font-bold tracking-tight text-white mb-3 sm:mb-4 sm:text-5xl lg:text-6xl">
          Welcome to Our Blog
        </h2>
        <p className="text-base text-gray-100 max-w-2xl mx-auto sm:text-lg">
          Discover the latest insights and stories that inspire and inform.
        </p>
      </main>

      <div className="container mx-auto max-w-6xl px-4 sm:px-6 mb-6 flex flex-col md:flex-row md:items-center gap-3 sm:gap-4">
        <select
          value={selectedCategory}
          onChange={(e) => handleCategoryChange(e.target.value)}
          className="min-h-11 w-full md:w-auto px-4 py-2 rounded bg-white/30 backdrop-blur-md shadow-md text-gray-800"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <div className="w-full md:max-w-md md:flex-1">
          <SearchBar onSearch={handleSearch} />
        </div>
      </div>

      <div className="container mx-auto max-w-6xl px-4 sm:px-6 mb-10 sm:mb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {Array.isArray(filteredPosts) && filteredPosts.length > 0 ? (
            filteredPosts.map((post) => (
              <Link href={`/post/${post.id}`} key={post.id}>
                <div className="bg-white/70 backdrop-blur-sm shadow-sm rounded-xl overflow-hidden hover:shadow-md transition-shadow duration-300 h-full">
                  <img
                    className="w-full aspect-[16/9] object-cover object-center"
                    src={post.img || "https://via.placeholder.com/400x200"}
                    alt={post.title}
                  />
                  <div className="p-4 sm:p-6">
                    <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2 hover:text-teal-500 transition-colors duration-200">
                      {post.title}
                    </h3>
                    <p
                      className="text-gray-600 line-clamp-3"
                      dangerouslySetInnerHTML={{
                        __html:
                          post.desc?.length > 60
                            ? `${post.desc.substring(0, 60)}...`
                            : post.desc,
                      }}
                    ></p>
                    <h2 className="flex justify-end items-center gap-1 text-gray-600 text-sm mt-2">
                      <IoEye className="text-xl" />
                      {post.views}
                    </h2>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <p className="text-white text-center col-span-full">
              No posts found.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-4 px-4 pb-10">
        <button
          onClick={() => {
            const prev = Math.max(currentPage - 1, 1);
            setCurrentPage(prev);
          }}
          disabled={currentPage === 1}
          className="min-h-11 px-4 sm:px-5 py-2 bg-gray-700 text-white rounded disabled:opacity-50"
        >
          Previous
        </button>
        <span className="text-white">
          Page {currentPage} of {totalPages}
        </span>
        <button
          onClick={() => {
            const next = Math.min(currentPage + 1, totalPages);
            setCurrentPage(next);
          }}
          disabled={currentPage === totalPages}
          className="min-h-11 px-4 sm:px-5 py-2 bg-gray-700 text-white rounded disabled:opacity-50"
        >
          Next
        </button>
      </div>

      <div className="container mx-auto max-w-6xl px-4 sm:px-6 pb-12 flex justify-center">
        {isLoggedIn() ? (
          <Link
            href="/AddPost"
            className="flex items-center justify-center gap-2 w-full sm:w-64 h-12 bg-green-500 text-white font-bold rounded-md hover:bg-green-700 focus:ring-2 focus:ring-green-500 transition-colors duration-200"
          >
            <Plus className="w-5 h-5" /> Add Post
          </Link>
        ) : (
          <Link
            href="/Login"
            className="flex items-center justify-center gap-2 w-full sm:w-64 h-12 bg-blue-500 text-white font-bold rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
          >
            Login to Add Post
          </Link>
        )}
      </div>
    </div>
  );
}

