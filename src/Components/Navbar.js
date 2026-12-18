'use client';
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, X, User } from "lucide-react";
import { isLoggedIn, logout } from "../lib/auth";

export const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [isClient, setIsClient] = useState(false);
  const [navLinks, setNavLinks] = useState([
    { title: "Home", path: "/" },
    { title: "About", path: "/about" },
    { title: "Profile", path: "/Profile" },
    { title: "LogIn", path: "/Login" },
  ]);
  const router = useRouter();

  useEffect(() => {
    setIsClient(true);
  }, []);

 

  useEffect(() => {
   
    if (isClient) {
      setNavLinks([
        { title: "Home", path: "/" },
        { title: "About", path: "/about" },
        { title: "Profile", path: "/Profile" },
        ...(isLoggedIn() ? [] : [{ title: "LogIn", path: "/Login" }]),
      ]);
    }
  }, [isClient]);

  const handleLinkClick = (path) => {
    setActiveSection(path);
    setIsMobileMenuOpen(false);
    setIsDropdownOpen(false);
  };

  const handleLogout = () => {
    logout();
    setIsDropdownOpen(false);
    setIsMobileMenuOpen(false);
    setActiveSection("/Login");
    router.push("/Login");
  };

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  return (
    <>
      <header
        className={`fixed top-0 w-full z-50 bg-white/30 backdrop-blur-sm shadow-lg rounded-b-md  transition-all duration-300`}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <Link href="/">
            <h1 className="text-2xl font-bold tracking-tight text-gray-800 sm:text-3xl">Blog</h1>
          </Link>
          <nav className="hidden items-center gap-4 md:flex lg:gap-6">
            {navLinks.map((link, index) => (
              <Link
                key={index}
                href={link.path}
                onClick={() => handleLinkClick(link.path)}
                className={`inline-block px-1 py-2 text-gray-700 hover:text-gray-200 transition duration-300 border-b-2 ${
                  activeSection === link.path
                    ? "border-white"
                    : "border-transparent"
                }`}
              >
                {link.title}
              </Link>
            ))}
            {isClient && isLoggedIn() && (
              <div className="relative">
                <button
                  onClick={toggleDropdown}
                  className="p-2 text-gray-700 hover:text-gray-200 transition duration-300"
                >
                  <User className="w-6 h-6" />
                </button>
                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white shadow-lg rounded-md py-2 z-50">
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </nav>
          <button
            className="p-2 -mr-2 text-gray-700 hover:text-gray-200 transition duration-300 md:hidden"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>
      </header>
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white/30 backdrop-blur-sm w-full fixed top-0 z-10 pt-16">
          <nav className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-4 sm:px-6">
            {navLinks.map((link, index) => (
              <Link
                key={index}
                href={link.path}
                onClick={() => handleLinkClick(link.path)}
                className={`text-gray-700 hover:text-gray-200 transition hover:font-bold duration-300 text-center border-b-2 ${
                  activeSection === link.path
                    ? "border-white"
                    : "border-transparent"
                }`}
              >
                {link.title}
              </Link>
            ))}
            {isClient && isLoggedIn() && (
              <div className="relative">
                <button
                  onClick={toggleDropdown}
                  className="w-full text-gray-700 hover:text-gray-200 hover:font-bold transition duration-300 text-center flex justify-center items-center gap-2"
                >
                  <User className="w-6 h-6" />
                  User
                </button>
                {isDropdownOpen && (
                  <div className="mt-2 w-full bg-white shadow-lg rounded-md py-2">
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>
      )}
    </>
  );
};