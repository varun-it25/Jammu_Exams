"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export interface NavItem {
  label: string;
  href: string;
}

interface SidebarProps {
  items: NavItem[];
  panelTitle: string;
  userName: string;
  userRole: string;
  onSignOut: () => void | Promise<void>;
}

function getInitial(name: string) {
  return (name.trim().charAt(0) || "U").toUpperCase();
}

export default function Sidebar({
  items,
  panelTitle,
  userName,
  userRole,
  onSignOut,
}: SidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-hairline px-4 py-4">
        <Link
          href="/"
          onClick={() => setIsOpen(false)}
          className="flex items-center gap-2 text-sm font-bold tracking-tight text-black"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-black text-[11px] font-bold text-canvas"
          >
            JA
          </span>
          Jammu Archive
        </Link>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Close sidebar"
          className="ja-icon-btn md:hidden"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18 18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <div className="px-4 pb-2 pt-4">
        <p className="ja-eyebrow">{panelTitle}</p>
      </div>

      <nav
        aria-label={panelTitle}
        className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-4"
      >
        {items.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsOpen(false)}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex items-center rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive
                  ? "bg-canvas-soft font-medium text-black"
                  : "text-black-secondary hover:bg-canvas-soft hover:text-black"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary"
                />
              )}
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Account */}
      <div className="border-t border-hairline p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-xs font-semibold text-canvas"
          >
            {getInitial(userName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-black">{userName}</p>
            <p className="truncate text-xs capitalize text-black-faint">
              {userRole}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-black-muted transition-colors hover:bg-danger-soft hover:text-danger"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
            />
          </svg>
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-hairline bg-surface/90 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-surface/75 md:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open sidebar"
          aria-expanded={isOpen}
          aria-controls="dashboard-sidebar"
          className="ja-icon-btn -ml-1"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>

        <span className="flex items-center gap-2 text-sm font-semibold tracking-tight text-black">
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-black text-[10px] font-bold text-canvas"
          >
            JA
          </span>
          {panelTitle}
        </span>

        <span className="ja-badge hidden capitalize sm:inline-flex">
          {userRole}
        </span>
      </header>

      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        id="dashboard-sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-hairline bg-surface shadow-elevated transition-transform duration-200 ease-in-out md:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-hairline bg-surface md:block">
        {sidebarContent}
      </aside>
    </>
  );
}
