"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeftRight,
  Bell,
  Edit3,
  Lock,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { NavIcon } from "@/components/navigation/nav-item";
import { Avatar } from "@/components/ui/avatar";
import { Button, IconButton } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { STUDENT_SIDEBAR_NAV } from "@/config/navigation";
import { SITE_CONFIG } from "@/config/site";
import { NotificationsDropdown } from "@/features/notifications/notifications-dropdown";
import { useToast } from "@/hooks/use-toast";
import { performHardNavigation } from "@/lib/utilities/auth-redirect";
import { notificationService } from "@/services/notifications/notification.service";
import { useAuth } from "@/providers/auth-provider";
import { useStudentUI } from "@/stores/student-ui.store";
import type { NotificationItem } from "@/types";

export function TopNavbar() {
  const router = useRouter();
  const { backendMode, profile, demoAccounts, switchDemoAccount, logout } =
    useAuth();
  const { searchQuery, setSearchQuery, setCreatePostOpen } = useStudentUI();
  const { toast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [switcherOpen, setSwitcherOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);

  React.useEffect(() => {
    let active = true;
    const loadNotifications = () => {
      notificationService
        .listForUser(profile?.userId ?? null)
        .then((list) => {
          if (active) setNotifications(list);
        })
        .catch(() => {
          if (active) setNotifications([]);
        });
    };

    loadNotifications();

    if (backendMode === "supabase" && profile?.userId) {
      const unsubscribe = notificationService.subscribeRealtime(
        profile.userId,
        loadNotifications,
      );
      return () => {
        active = false;
        unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [backendMode, profile?.userId]);

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(
      q
        ? `${SITE_CONFIG.routes.search}?q=${encodeURIComponent(q)}`
        : SITE_CONFIG.routes.explore,
    );
  };

  const handleLogout = async () => {
    await logout();
    toast({
      title: "Signed out",
      description: "You have signed out cleanly.",
    });
    performHardNavigation(SITE_CONFIG.routes.login, router.replace);
  };

  const handleSwitchAccount = async (userId: string) => {
    const res = await switchDemoAccount(userId);
    setSwitcherOpen(false);
    if (res.ok) {
      toast({
        title: `Switched to @${res.data.account.username}`,
        description: "Session and profile ownership updated.",
        tone: "romance",
      });
      router.refresh();
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] vybe-glass">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          {/* Mobile Brand + Menu Trigger */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <IconButton
              label="Open campus menu"
              variant="subtle"
              size="sm"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </IconButton>
            <VybeLogo href={SITE_CONFIG.routes.home} size="sm" />
          </div>

          {/* Search Input */}
          <form
            onSubmit={handleGlobalSearchSubmit}
            className="hidden max-w-md flex-1 sm:block"
          >
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search people, circles, #tags, events..."
              aria-label="Search campus feed, circles, events, and profiles"
              className="h-10 rounded-full bg-[var(--bg-surface)]/85"
              startIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              endAdornment={
                searchQuery ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="cursor-pointer rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null
              }
            />
          </form>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => setCreatePostOpen(true)}
              className="hidden sm:inline-flex"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create</span>
            </Button>

            <IconButton
              label="Create campus post"
              variant="romantic"
              size="sm"
              onClick={() => setCreatePostOpen(true)}
              className="sm:hidden"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </IconButton>

            <NotificationsDropdown
              notifications={notifications}
              onNotificationSelect={(notif) => {
                setNotifications((prev) =>
                  prev.map((item) =>
                    item.id === notif.id ? { ...item, isRead: true } : item,
                  ),
                );
                void notificationService.markRead(notif.id);
              }}
              onMarkAllRead={() => {
                setNotifications((prev) =>
                  prev.map((item) => ({ ...item, isRead: true })),
                );
                void notificationService.markAllRead("all");
              }}
            />

            <ThemeToggle />

            {/* Profile Avatar Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open profile menu"
                  className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]"
                >
                  <Avatar
                    src={profile?.avatarUrl}
                    alt={profile?.displayName ?? "Profile"}
                    initials={profile?.initials ?? "VY"}
                    size="sm"
                    isOnline={profile?.isOnline}
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>
                  <p className="text-xs font-semibold normal-case tracking-normal text-[var(--text-primary)]">
                    {profile?.displayName ?? "Student"}
                  </p>
                  <p className="text-[11px] font-normal normal-case tracking-normal text-[var(--text-muted)]">
                    @{profile?.username ?? "vybe"}
                    {profile?.college?.universityName
                      ? ` • ${profile.college.universityName}`
                      : ""}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => router.push(SITE_CONFIG.routes.profile)}
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>My Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push(SITE_CONFIG.routes.activity)}
                >
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  <span>Personal Activity</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push(SITE_CONFIG.routes.followerSettings)}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Followers &amp; Close Friends</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push(SITE_CONFIG.routes.profileEdit)}
                >
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                  <span>Edit Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push(SITE_CONFIG.routes.privacySettings)}
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Privacy &amp; Safety</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push(SITE_CONFIG.routes.notificationSettings)}
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  <span>Notifications</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push(SITE_CONFIG.routes.accountSettings)}
                >
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  <span>Account &amp; Security</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push(SITE_CONFIG.routes.settings)}
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  <span>All Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {backendMode === "demo" ? (
                  <DropdownMenuItem onSelect={() => setSwitcherOpen(true)}>
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                    <span>Switch Demo Account</span>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onSelect={() => void handleLogout()}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Log Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Mobile Search Strip */}
        <form
          onSubmit={handleGlobalSearchSubmit}
          className="border-t border-[var(--border-subtle)] px-4 py-2 sm:hidden"
        >
          <Input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search people, circles, tags..."
            aria-label="Search campus feed on mobile"
            className="h-9 rounded-full bg-[var(--bg-surface)] text-xs"
            startIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
            endAdornment={
              searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear mobile search"
                  onClick={() => setSearchQuery("")}
                  className="cursor-pointer rounded-full p-1 text-[var(--text-muted)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null
            }
          />
        </form>
      </header>

      {/* Mobile Secondary Navigation Sheet */}
      <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
              Explore VYBE Spaces
            </DialogTitle>
            <DialogDescription>
              Quick access to every section in the student shell.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {STUDENT_SIDEBAR_NAV.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-romantic)] hover:bg-[var(--bg-burgundy-tint)]"
              >
                <NavIcon
                  name={item.icon}
                  className="h-4 w-4 text-[var(--accent-rose)]"
                />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Demo Account Switcher Dialog */}
      <Dialog open={switcherOpen} onOpenChange={setSwitcherOpen}>
        <DialogContent className="max-h-[82vh] overflow-y-auto sm:max-w-md vybe-scroll">
          <DialogHeader>
            <DialogTitle>Switch Demo Account</DialogTitle>
            <DialogDescription>
              Test profile ownership, editing, and visibility across seeded demo
              accounts.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-2">
            {demoAccounts.map((acc) => {
              const isCurrent = acc.userId === profile?.userId;
              return (
                <button
                  key={acc.userId}
                  type="button"
                  onClick={() => void handleSwitchAccount(acc.userId)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-left transition-colors hover:border-[var(--border-romantic)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      src={acc.avatarUrl}
                      alt={acc.displayName}
                      initials={acc.initials}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {acc.displayName} (@{acc.username})
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {acc.email}
                      </p>
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="shrink-0 text-[11px] font-semibold text-[var(--accent-rose)]">
                      Active
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
