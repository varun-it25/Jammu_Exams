"use client";

import Sidebar, { type NavItem } from "@/app/components/sidebar";
import { authClient } from "@/lib/auth-client";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode } from "react";

const NAV_BY_ROLE: Record<"user" | "admin", NavItem[]> = {
  user: [
    { label: "Dashboard", href: "/user" },
    { label: "Previous Papers", href: "/user/pyqs" },
    { label: "Saved", href: "/user/saved" },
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
    <div className="flex flex-col md:flex-row min-h-screen w-full">
      <Sidebar
        items={NAV_BY_ROLE[activeSection]}
        panelTitle={activeSection === "admin" ? "Admin Panel" : "User Panel"}
        userName={userName}
        userRole={userRole}
        onSignOut={handleSignOut}
      />
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}