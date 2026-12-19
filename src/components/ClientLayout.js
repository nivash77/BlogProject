'use client';

import { useEffect, useState } from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function ClientLayout({ children }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {children}
      {mounted ? <ToastContainer position="top-right" autoClose={2600} hideProgressBar={false} newestOnTop closeOnClick pauseOnHover theme="light" /> : null}
    </div>
  );
}
