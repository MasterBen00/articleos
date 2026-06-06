"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Boxes,
  Brain,
  ClipboardList,
  GitFork,
  Library,
  Menu,
  MessageSquareText,
  Newspaper,
  PenLine,
  Radio,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const primary = [
  { href: "/", label: "Library", icon: Library },
  { href: "/ask", label: "Ask", icon: MessageSquareText },
  { href: "/compose", label: "Compose", icon: PenLine },
  { href: "/connections", label: "Connections", icon: GitFork },
  { href: "/review", label: "Review", icon: Brain },
];

const secondary = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/browse", label: "Browse", icon: Search },
  { href: "/collections", label: "Collections", icon: Boxes },
  { href: "/highlights", label: "Highlights", icon: Sparkles },
  { href: "/feeds", label: "Feeds", icon: Radio },
  { href: "/digest", label: "Digest", icon: Newspaper },
  { href: "/briefing", label: "Briefings", icon: BookOpen },
  { href: "/jobs", label: "Jobs", icon: ClipboardList },
];

const account = [
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav({ isAdmin }: { isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const admin = isAdmin ? [{ href: "/admin", label: "Admin", icon: Shield }] : [];
  const desktopMore = [...secondary, ...admin];
  const mobileItems = [...primary, ...secondary, ...admin, ...account];

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!navRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setMoreOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setMoreOpen(false);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <nav
      ref={navRef}
      className="relative flex min-w-0 items-center justify-end text-sm md:flex-1 md:justify-start"
    >
      <div className="hidden min-w-0 items-center gap-1 md:flex">
        {primary.map((item) => (
          <NavItem key={item.href} {...item} />
        ))}
        <div className="relative">
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((current) => !current)}
          >
            <Menu className="size-3.5" />
            More
          </button>
          {moreOpen && (
            <div className="absolute left-0 top-11 z-40 grid w-56 gap-1 rounded-lg border bg-popover p-2 shadow-lg">
              {desktopMore.map((item) => (
                <NavItem
                  key={item.href}
                  {...item}
                  menu
                  onNavigate={() => setMoreOpen(false)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        className="inline-flex h-9 items-center gap-2 rounded-md border bg-card px-3 text-sm font-medium md:hidden"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
      >
        {open ? <X className="size-4" /> : <Menu className="size-4" />}
        Menu
      </button>

      {open && (
        <div className="fixed inset-x-3 top-[4.75rem] z-40 grid max-h-[calc(100vh-6rem)] grid-cols-2 gap-1 overflow-y-auto rounded-lg border bg-popover p-2 shadow-xl md:hidden">
          {mobileItems.map((item) => (
            <NavItem
              key={item.href}
              {...item}
              menu
              onNavigate={() => setOpen(false)}
            />
          ))}
        </div>
      )}
    </nav>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  menu = false,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  menu?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active =
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        menu && "justify-start",
        active && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
      )}
    >
      <Icon className="size-3.5" />
      <span>{label}</span>
    </Link>
  );
}
