"use client";

import Sidebar, { type NavItem } from "@/app/components/sidebar";
import { authClient } from "@/lib/auth-client";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode } from "react";

const NAV_BY_ROLE: Record<"user" | "admin", NavItem[]> = {
  user: [
    { label: "Dashboard", href: "/user" },
    { label: "Browse Papers", href: "/pyq" },
    { label: "Profile", href: "/user/profile" },
  ],
  admin: [
    { label: "Admin Overview", href: "/admin" },
    { label: "Manage Universities", href: "/admin/universities" },
    { label: "Manage Colleges", href: "/admin/colleges" },
    { label: "Manage Subjects", href: "/admin/subjects" },
    { label: "Manage PYQs", href: "/admin/pyqs" },
    { label: "Users", href: "/admin/users" },
    { label: "Settings", href: "/admin/settings" },
  ],
};

interface DashboardShellProps {
  children: ReactNode;
  userName: string;
  userRole: string;
}

export default function DashboardShell({
  children,
  userName,
  userRole,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const activeSection: "user" | "admin" = pathname.startsWith("/admin")
    ? "admin"
    : "user";

  const handleSignOut = async () => {
    await authClient.signOut();
    router.replace("/auth/signin");
  };

  return (
    <div className="flex min-h-screen w-full bg-canvas-soft text-black">
      <Sidebar
        items={NAV_BY_ROLE[activeSection]}
        panelTitle={activeSection === "admin" ? "Admin Panel" : "User Panel"}
        userName={userName}
        userRole={userRole}
        onSignOut={handleSignOut}
      />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:px-10 md:py-8">
        {children}
      </main>
    </div>
  );
}