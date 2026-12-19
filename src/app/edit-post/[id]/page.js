'use client';
import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

export default function LegacyEditPostRedirect() {
  const router = useRouter();
  const params = useParams();
  useEffect(() => {
    if (params?.id) router.replace(`/dashboard/posts/${params.id}/edit`);
  }, [router, params?.id]);
  return <div className="mx-auto max-w-3xl px-5 py-24 text-stone-500">Redirecting to editor...</div>;
}