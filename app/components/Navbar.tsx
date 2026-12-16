"use client";

import { themeFromCouple } from "@/lib/theme";
import type { Couple } from "@/types/database";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Image, Calendar, Settings } from "lucide-react";

export default function Navbar({ couple }: { couple?: Couple | null }) {
  const pathname = usePathname();

  const {
    primary: primaryColor,
    card: cardColor,
    text: textColor,
  } = themeFromCouple(couple);

  const navItems = [
    { label: "Journal", href: "/", icon: BookOpen },
    { label: "Memories", href: "/memories", icon: Image },
    { label: "Calendar", href: "/calendar", icon: Calendar },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 border-t border-black/10 z-50 px-6 py-3 shadow-2xl transition-colors duration-300"
      style={{ backgroundColor: cardColor }}
    >
      <div className="max-w-md mx-auto flex justify-around items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-1 text-xs font-medium transition-all"
              style={{
                color: isActive ? primaryColor : textColor,
                opacity: isActive ? 1 : 0.6,
                transform: isActive ? "scale(1.05)" : "scale(1)",
              }}
            >
              <Icon
                className={`w-5 h-5 ${isActive ? "stroke-[2.5]" : "stroke-[1.75]"}`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
