import Link from "next/link";

export const Footer = () => {
  return (
    <footer className="mt-16 px-3 sm:px-5 pb-5">
      <div className="glass mx-auto max-w-6xl px-6 py-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-stone-600">
        <span className="font-bold tracking-tight text-ink">
          Blog<span className="text-accent">.</span>
        </span>
        <Link
          href="https://www.linkedin.com/in/nivash-m-2k4?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app"
          target="_blank"
          rel="noreferrer"
          className="hover:text-ink underline decoration-stone-300 underline-offset-4 hover:decoration-accent"
        >
          Made by BlackHeart_Nivash
        </Link>
      </div>
    </footer>
  );
};
