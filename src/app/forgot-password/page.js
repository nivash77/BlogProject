'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

const inputClass = "w-full px-3.5 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-orange-600 focus:ring-4 focus:ring-orange-500/15";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState(1); // 1=email, 2=otp+password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const sendOtp = async (e) => {
    e?.preventDefault();
    setError(''); setMessage('');
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      const msg = 'Email is required';
      setError(msg); toast.error(msg); return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to send OTP');
      const msg = data.message || 'OTP sent to your email.';
      setMessage(msg);
      toast.success(msg);
      setStep(2);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setResending(true); setError(''); setMessage('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to resend OTP');
      const msg = data.message || 'OTP resent to your email.';
      setMessage(msg);
      toast.success(msg);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setResending(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setMessage('');
    if (newPassword !== confirmPassword) {
      const msg = 'New password and confirm password do not match';
      setError(msg); toast.error(msg); setLoading(false); return;
    }
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim(), newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to reset password');
      const msg = data.message || 'Password reset successful.';
      setMessage(msg);
      toast.success(msg);
      setTimeout(() => router.push('/Login'), 1200);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass mx-auto w-full max-w-md px-6 md:px-8 py-9 mt-10 mb-24 rounded-[2rem]">
      <h1 className="text-4xl font-bold tracking-tight text-ink">Forgot password</h1>
      <p className="mt-3 text-stone-600">
        {step === 1
          ? 'Enter your registered email and we’ll send you an OTP to reset your password.'
          : `Enter the OTP sent to ${email.trim()} and choose a new password.`}
      </p>

      {error && <div className="mt-6 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">{error}</div>}
      {message && <div className="mt-6 p-3 text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg">{message}</div>}

      {step === 1 ? (
        <form onSubmit={sendOtp} className="mt-8 space-y-5">
          <div>
            <label className="block text-sm font-medium text-stone-800">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              className={`${inputClass} mt-1.5`}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-gradient w-full py-3 text-white font-semibold rounded-full disabled:opacity-70 inline-flex items-center justify-center gap-2">
            {loading && <span className="spinner" />}
            {loading ? 'Sending OTP...' : 'Send OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={resetPassword} className="mt-8 space-y-5">
          <div>
            <label className="block text-sm font-medium text-stone-800">Email</label>
            <input type="email" value={email} disabled className={`${inputClass} mt-1.5 bg-stone-50 text-stone-500`} />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-800">OTP</label>
            <input
              type="text"
              inputMode="numeric"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className={`${inputClass} mt-1.5`}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-800">New password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className={`${inputClass} mt-1.5`}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-800">Confirm new password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className={`${inputClass} mt-1.5`}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-gradient w-full py-3 text-white font-semibold rounded-full disabled:opacity-70 inline-flex items-center justify-center gap-2">
            {loading && <span className="spinner" />}
            {loading ? 'Resetting password...' : 'Reset password'}
          </button>
          <div className="flex items-center justify-between gap-3 text-sm">
            <button type="button" onClick={resendOtp} disabled={resending || loading} className="font-semibold text-accent hover:text-ink disabled:opacity-60">
              {resending ? 'Resending...' : 'Resend OTP'}
            </button>
            <button type="button" onClick={() => { setStep(1); setOtp(''); setMessage(''); setError(''); }} className="text-stone-600 hover:text-ink">
              Change email
            </button>
          </div>
        </form>
      )}

      <p className="mt-6 text-sm text-stone-600">
        Back to <Link href="/Login" className="font-semibold text-accent hover:text-ink">Log in</Link>
      </p>
    </div>
  );
}
