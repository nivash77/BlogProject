'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-toastify';

const inputClass = "w-full px-3.5 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-orange-600 focus:ring-4 focus:ring-orange-500/15";

export default function VerifyEmailPage() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const sendOtp = async (e) => {
    e?.preventDefault?.();
    setLoading(true); setError(''); setMessage('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/send-verification-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to send OTP');
      const msg = data.message || 'OTP sent.';
      setMessage(msg);
      toast.success(msg);
    } catch (err) { setError(err.message); toast.error(err.message); }
    finally { setLoading(false); }
  };

  const verify = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setMessage('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/verify-email`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Verification failed');
      const msg = data.message || 'Email verified.';
      setMessage(msg);
      toast.success(msg);
    } catch (err) { setError(err.message); toast.error(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="glass mx-auto w-full max-w-md px-6 md:px-8 py-9 mt-10 mb-24 rounded-[2rem]">
      <h1 className="text-4xl font-bold tracking-tight text-ink">Verify email</h1>
      <p className="mt-3 text-stone-600">Enter your email to receive an OTP, then confirm it.</p>

      {error && <div className="mt-6 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">{error}</div>}
      {message && <div className="mt-6 p-3 text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg">{message}</div>}

      <form onSubmit={verify} className="mt-8 space-y-5">
        <div>
          <label className="block text-sm font-medium text-stone-800">Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" className={`${inputClass} mt-1.5`} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-800">OTP</label>
          <input type="text" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter 6-digit OTP" className={`${inputClass} mt-1.5`} />
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={sendOtp} disabled={loading || !email} className="flex-1 rounded-full border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-ink hover:bg-stone-50 disabled:opacity-60">{loading ? 'Please wait...' : 'Send OTP'}</button>
          <button type="submit" disabled={loading || !email || !otp} className="btn-gradient flex-1 rounded-full px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">Verify</button>
        </div>
      </form>

      <p className="mt-6 text-sm text-stone-600">
        Back to <Link href="/Login" className="font-semibold text-accent hover:text-ink">Log in</Link>
      </p>
    </div>
  );
}
