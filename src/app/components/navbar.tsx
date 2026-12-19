"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const navLinks = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/pyq", label: "Question Papers" },
    { href: "/faq", label: "FAQ's" },
];

export default function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [hide, setHide] = useState(false);

    useEffect(()=>{
        const url = window.location.pathname.split("/")[1]
        if (url === "admin" || url === "user"){
            setHide(true)
        }
    },[])

    return (
        <header className={`w-full ${hide && "hidden"} border-b bg-white dark:bg-zinc-950 dark:border-zinc-800`}>
            <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                <Link
                    href="/"
                    className="text-lg font-bold tracking-tight whitespace-nowrap"
                    onClick={() => setMenuOpen(false)}
                >
                    Jammu Archive
                </Link>

                {/* Desktop Navigation */}
                <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium">
                    {navLinks.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors whitespace-nowrap"
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>

                {/* Desktop Auth Buttons */}
                <div className="hidden md:flex items-center gap-3">
                    <Link
                        href="/auth/signin"
                        className="px-4 py-2 rounded-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-sm font-medium whitespace-nowrap hover:opacity-90 transition-opacity"
                    >
                        Sign In
                    </Link>
                    <Link
                        href="/auth/signup"
                        className="px-4 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 text-sm font-medium whitespace-nowrap hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                    >
                        Sign Up
                    </Link>
                </div>

                {/* Mobile Menu Toggle */}
                <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-expanded={menuOpen}
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    className="md:hidden p-2 rounded-md text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                >
                    {menuOpen ? (
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    ) : (
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    )}
                </button>
            </div>

            {/* Mobile Dropdown Menu */}
            {menuOpen && (
                <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800 px-4 py-4 space-y-3 bg-white dark:bg-zinc-950">
                    <nav className="flex flex-col space-y-2 text-base font-medium">
                        {navLinks.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMenuOpen(false)}
                                className="py-2 px-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-2.5">
                        <Link
                            href="/auth/signin"
                            onClick={() => setMenuOpen(false)}
                            className="w-full text-center px-4 py-2.5 rounded-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-sm font-medium"
                        >
                            Sign In
                        </Link>
                        <Link
                            href="/auth/signup"
                            onClick={() => setMenuOpen(false)}
                            className="w-full text-center px-4 py-2.5 rounded-md border border-zinc-300 dark:border-zinc-700 text-sm font-medium"
                        >
                            Sign Up
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
}