'use client'
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { setAuth } from '../../utils/api';

const inputClass =
  "w-full px-3.5 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-orange-600 focus:ring-4 focus:ring-orange-500/15";

export default function SignUp() {
      const router = useRouter();
     const [DOB, setDate] = React.useState('');
     const[username,setUsername]=useState('');
     const [email,setEmail]=useState('');
     const [password,SetPassword]=useState('');
     const [error, setError] = useState('');
     const [loading, setLoading] = useState(false);
     const handleSubmit = async (e) => {
      e.preventDefault();
      setError('');
      if (!DOB || !username || !email || !password) {
        const msg = 'All fields are required';
        setError(msg);
        toast.error(msg);
        return;
      }
      setLoading(true);
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password, DOB }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to create account');
        }
        if (!data.token) {
          throw new Error('Account created but no session token was returned. Please log in.');
        }
        setAuth({ token: data.token, user: data.user || { username, email } });
        toast.success('Account created successfully');
        router.push('/dashboard');
        router.refresh();
      } catch (error) {
        setError(error.message);
        toast.error(error.message);
      } finally {
        setLoading(false);
      }
    };
  return (
    <div className="glass mx-auto w-full max-w-md px-6 md:px-8 py-9 mt-10 mb-24 rounded-[2rem]">
      <h1 className="text-4xl font-bold tracking-tight text-ink">Create account</h1>
      <p className="mt-3 text-stone-600">An account lets you write posts and comment.</p>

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
            name="username"
            value={username}
            placeholder="Enter your username"
            onChange={(e)=>setUsername(e.target.value)}
            required
            className={`${inputClass} mt-1.5`}
          />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-stone-800">
            Email
          </label>
          <input
            id="email"
            type="email"
            name="email"
            value={email}
            placeholder="Enter your email"
            onChange={(e)=>setEmail(e.target.value)}
            required
            className={`${inputClass} mt-1.5`}
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-stone-800">
            Password
          </label>
          <input
            id="password"
            type="password"
            name="password"
            value={password}
            placeholder="Enter your password"
            onChange={(e)=>SetPassword(e.target.value)}
            required
            className={`${inputClass} mt-1.5`}
          />
        </div>
        <div>
          <label htmlFor="dob" className="block text-sm font-medium text-stone-800">
            Date of birth
          </label>
          <input
            id="dob"
            type="date"
            name="dob"
            value={DOB}
            onChange={(e) => setDate(e.target.value)}
            className={`${inputClass} mt-1.5`}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="btn-gradient w-full py-3 text-white font-semibold rounded-full transition-transform active:scale-95 disabled:opacity-70 inline-flex items-center justify-center gap-2"
        >
          {loading && <span className="spinner" />}
          {loading ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <div className="mt-6 space-y-2 text-sm text-stone-600">
        <p>
          Already have an account?{" "}
          <Link href="/Login" className="font-semibold text-accent hover:text-ink">
            Log in
          </Link>
        </p>
        <p>
          Need to verify your email?{" "}
          <Link href="/verify-email" className="font-semibold text-accent hover:text-ink">
            Verify OTP
          </Link>
        </p>
      </div>
    </div>
  );
}
