
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import {Navbar} from "@/components/Navbar";
import {Footer} from '../components/Footer'
import ClientLayout from '../components/ClientLayout';
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Blog",
  description: "Discover the latest insights and stories that inspire and inform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
 
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
         {/* <style>
          {`
            body::-webkit-scrollbar {
              display: none;
            }
            body {
              -ms-overflow-style: none; 
              scrollbar-width: none;
            }
          `}
        </style> */}
      </head>
      <body suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <ClientLayout>
            <Navbar />
            <main className="flex-1 pt-16 pb-10 sm:pt-20 sm:pb-14 w-full">
              {children}
            </main>
            <Footer />
      </ClientLayout>
       
      </body>
    </html>
  );
}
