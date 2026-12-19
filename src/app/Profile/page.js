'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LegacyProfileRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/dashboard/profile'); }, [router]);
  return <div className="mx-auto max-w-3xl px-5 py-24 text-stone-500">Redirecting to profile...</div>;
}
