'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AddPostRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/posts/new');
  }, [router]);
  return <div className="mx-auto max-w-3xl px-5 py-24 text-stone-500">Opening the editor...</div>;
}
