'use client';
import React, { useState } from 'react';
import { Search } from 'lucide-react';

export const SearchBar = ({ onSearch }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleChange = (event) => {
    setSearchTerm(event.target.value);
    onSearch(event.target.value);
  };

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(searchTerm);
      }}
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <input
          type="search"
          value={searchTerm}
          onChange={handleChange}
          placeholder="Search posts"
          aria-label="Search posts"
          className="w-full pl-9 pr-3 py-2.5 rounded-full border border-white/70 bg-white/85 backdrop-blur shadow-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
        />
      </div>
      <button
        type="submit"
        className="btn-gradient px-5 py-2.5 text-white text-sm font-semibold rounded-full transition-transform active:scale-95"
      >
        Search
      </button>
    </form>
  );
};
