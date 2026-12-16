"use client";

import { usePathname } from "next/navigation";
import { MobileNavItem } from "@/components/navigation/nav-item";
import { STUDENT_MOBILE_BOTTOM_NAV } from "@/config/navigation";

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-default)] vybe-glass px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center justify-around">
        {STUDENT_MOBILE_BOTTOM_NAV.map((item) => (
          <MobileNavItem
            key={item.id}
            item={item}
            isActive={pathname === item.href}
          />
        ))}
      </div>
    </nav>
  );
}
