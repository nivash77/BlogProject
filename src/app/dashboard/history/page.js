'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { Clock, Trash2 } from 'lucide-react';

export default function ReadingHistoryPage() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('reading-history') || '[]');
      setItems(Array.isArray(raw) ? raw : []);
    } catch {
      setItems([]);
    }
  }, []);

  const clear = () => {
    localStorage.removeItem('reading-history');
    setItems([]);
  };

  return (
    <DashboardShell
      title="Reading history"
      subtitle="Articles you recently opened on this device."
      actions={items.length > 0 ? <button onClick={clear} className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"><Trash2 className="h-4 w-4" />Clear history</button> : null}
    >
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 p-10 text-center">
          <Clock className="mx-auto h-8 w-8 text-stone-400" />
          <p className="mt-3 font-semibold text-ink">No reading history yet</p>
          <p className="mt-1 text-sm text-stone-500">Stories you open will appear here.</p>
          <Link href="/" className="mt-4 inline-block text-sm font-semibold text-accent hover:text-ink">Browse stories</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Link key={item.id} href={`/post/${item.id}`} className="flex items-center gap-4 rounded-2xl border border-stone-200/80 bg-white p-4 hover:bg-stone-50 transition-colors">
              <img src={item.img || 'https://via.placeholder.com/96x72'} alt="" className="h-16 w-24 rounded-xl object-cover bg-stone-100 border border-stone-200/70 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink line-clamp-1">{item.title}</p>
                <p className="mt-1 text-sm text-stone-500 line-clamp-1">By {item.author || 'Unknown'}{item.category ? ` · ${item.category}` : ''}{item.date ? ` · ${item.date}` : ''}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
