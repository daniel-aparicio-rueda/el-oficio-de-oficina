"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Library,
  Bell,
  Settings,
  Building2,
  Calendar,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";

// ============================================================
// DASHBOARD LAYOUT — El Oficio de Oficina
// ============================================================

const NAV_ITEMS = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/oficios", icon: FileText, label: "Mis Oficios" },
  { href: "/lyra", icon: MessageSquare, label: "LYRA", badge: true },
  { href: "/plantillas", icon: Library, label: "Plantillas" },
  { href: "/deadlines", icon: Calendar, label: "Alertas" },
  { href: "/perfiles", icon: Building2, label: "Instituciones" },
  { href: "/configuracion", icon: Settings, label: "Configuración" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-[#0a0a0a]">
      {/* SIDEBAR DESKTOP */}
      <aside className="hidden md:flex flex-col w-60 border-r border-white/5 bg-[#0a0a0a] sticky top-0 h-screen">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* SIDEBAR MOBILE (drawer) */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed left-0 top-0 bottom-0 w-60 bg-[#0c0c0c] border-r border-white/5 z-50 md:hidden flex flex-col"
            >
              <div className="flex items-center justify-between p-5">
                <Logo />
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/5"
                >
                  <X size={18} />
                </button>
              </div>
              <SidebarContent pathname={pathname} mobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* MAIN CONTENT */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* TOP BAR MOBILE */}
        <div className="flex md:hidden items-center gap-4 px-5 py-4 border-b border-white/5">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/5"
          >
            <Menu size={20} />
          </button>
          <Logo />
        </div>

        {/* PAGE CONTENT */}
        <main className="flex-1 overflow-auto">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────
// SIDEBAR CONTENT
// ──────────────────────────────────────────
function SidebarContent({
  pathname,
  mobile = false,
}: {
  pathname: string;
  mobile?: boolean;
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      {!mobile && (
        <div className="px-5 py-5">
          <Logo />
        </div>
      )}

      {/* Institution selector */}
      <div className="px-4 mb-4">
        <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border border-white/6 bg-white/3 hover:bg-white/5 transition-colors text-left">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500/40 to-violet-500/40 flex items-center justify-center flex-shrink-0">
            <Building2 size={13} className="text-blue-300" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-white/80 truncate">
              Mi Institución
            </div>
            <div className="text-[10px] text-white/30 truncate">Dependencia A</div>
          </div>
          <ChevronDown size={13} className="text-white/30 flex-shrink-0" />
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 space-y-0.5">
        <p className="text-[10px] text-white/20 uppercase tracking-widest px-3 mb-3">
          Principal
        </p>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                isActive
                  ? "bg-white/8 text-white"
                  : "text-white/40 hover:text-white/80 hover:bg-white/4"
              }`}
            >
              <item.icon
                size={16}
                className={isActive ? "text-blue-400" : "text-white/30 group-hover:text-white/50"}
              />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              )}
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute left-0 w-0.5 h-5 bg-blue-400 rounded-full"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="px-4 pb-5 pt-3 border-t border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400/30 to-violet-400/30 flex items-center justify-center">
            <span className="text-xs font-semibold text-white/70">U</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-white/70 truncate">
              Usuario
            </div>
            <div className="text-[10px] text-white/30 truncate">
              usuario@institucion.gob.mx
            </div>
          </div>
          <button className="p-1.5 rounded-lg text-white/25 hover:text-white/60 hover:bg-white/5 transition-colors">
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────
// LOGO
// ──────────────────────────────────────────
function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center shadow-lg">
        <span className="text-xs font-bold text-white">L</span>
      </div>
      <div>
        <span className="text-sm font-semibold text-white/90 tracking-tight leading-none block">
          El Oficio
        </span>
        <span className="text-[10px] text-white/30 leading-none">de Oficina</span>
      </div>
    </Link>
  );
}
