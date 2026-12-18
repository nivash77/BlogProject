'use client';
import React, { useState } from 'react';

export const SearchBar = ({ onSearch }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (event) => {
    if (event.type === 'click') {
      onSearch(searchTerm);
    } else {
      setSearchTerm(event.target.value);
      onSearch(event.target.value);
    }
  };

  return (
    <form className="flex w-full items-center gap-2">
      <input
        type="text"
        value={searchTerm}
        onChange={handleSearch}
        placeholder="Search posts..."
        className="search-input min-w-0 flex-1 px-4 py-2 text-black bg-white placeholder:text-gray-300  rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 shadow-sm"
      />
      <button
        type="button"
        onClick={handleSearch}
        className="min-h-11 shrink-0 px-4 py-2 bg-teal-500 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
      >
        Search
      </button>
    </form>
  );
};