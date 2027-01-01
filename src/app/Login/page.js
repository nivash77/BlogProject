'use client';
import Link from "next/link";
import { toast } from "react-toastify";
import { useEffect, useState } from "react";
import { useRouter } from 'next/navigation';
import { isLoggedIn, logout } from "../../utils/auth";
import { setAuth } from "../../utils/api";

const inputClass =
  "w-full px-3.5 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-orange-600 focus:ring-4 focus:ring-orange-500/15";

export default function Login() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username || !password) {
      const msg = 'Username/email and password are required';
      setError(msg);
      toast.error(msg);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to login');
      }
      if (!data.token) {
        throw new Error('Login succeeded but no session token was returned. Please try again.');
      }
      setAuth({ token: data.token, user: data.user || { username } });
      toast.success('Logged in successfully');
      router.push('/dashboard');
      router.refresh();
    } catch (error) {
      setError(error.message);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    logout();
    router.replace('/Login');
    router.refresh();
  };

  return (
    <div className="glass mx-auto w-full max-w-md px-6 md:px-8 py-9 mt-10 mb-24 rounded-[2rem]">
      {mounted && isLoggedIn() ? (
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-ink">You are logged in</h1>
          <p className="mt-3 text-stone-600">You can write a new post or edit your profile.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={handleLogout}
              className="px-5 py-2.5 border border-stone-900/25 text-ink font-semibold rounded-lg hover:border-ink transition-colors"
            >
              Log out
            </button>
            <Link
              href="/"
              className="btn-gradient px-5 py-2.5 text-white font-semibold rounded-full transition-transform active:scale-95"
            >
              Back to home
            </Link>
          </div>
        </div>
      ) : (
        <>
          <h1 className="text-4xl font-bold tracking-tight text-ink">Log in</h1>
          <p className="mt-3 text-stone-600">Log in to write posts and join discussions.</p>

          {error && (
            <div className="mt-6 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-stone-800">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username or email"
                className={`${inputClass} mt-1.5`}
                suppressHydrationWarning
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-stone-800">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`${inputClass} mt-1.5`}
                suppressHydrationWarning
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-gradient w-full py-3 text-white font-semibold rounded-full transition-transform active:scale-95 disabled:opacity-70 inline-flex items-center justify-center gap-2"
            >
              {loading && <span className="spinner" />}
              {loading ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between gap-4 text-sm">
            <p className="text-stone-600">
              No account yet?{" "}
              <Link href="/Signup" className="font-semibold text-accent hover:text-ink">
                Create one
              </Link>
            </p>
            <Link href="/forgot-password" className="font-semibold text-accent hover:text-ink">
              Forgot password?
            </Link>
          </div>
        </>
      )}
    </div>
  );
}


