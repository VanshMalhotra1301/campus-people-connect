"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  Clock,
  Edit3,
  Flag,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { SITE_CONFIG } from "@/config/site";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { getInitials } from "@/lib/utilities/formatters";
import { CAMPUS_EVENT_CATEGORIES } from "@/lib/validation/social";
import { useAuth } from "@/providers/auth-provider";
import { socialService } from "@/services/social/social.service";
import type {
  CampusEvent,
  CampusEventAttendee,
  CampusEventCategory,
  CampusEventRecord,
} from "@/types";

export function EventsView({
  events: _fallbackDemoEvents,
}: {
  events?: CampusEvent[];
}) {
  void _fallbackDemoEvents;
  const { backendMode, session } = useAuth();
  const { toast } = useToast();

  const [category, setCategory] = React.useState<"All" | CampusEventCategory>(
    "All",
  );
  const [search, setSearch] = React.useState("");
  const [upcomingOnly, setUpcomingOnly] = React.useState(true);
  const [events, setEvents] = React.useState<CampusEventRecord[]>([]);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);

  // Create / Edit Event Modal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [evCategory, setEvCategory] =
    React.useState<CampusEventCategory>("Social Mixer");
  const [eventDate, setEventDate] = React.useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  );
  const [startTime, setStartTime] = React.useState("6:30 PM");
  const [endTime, setEndTime] = React.useState("8:30 PM");
  const [generalVenue, setGeneralVenue] = React.useState("");
  const [visibility, setVisibility] = React.useState<"public" | "followers">(
    "public",
  );
  const [participantLimit, setParticipantLimit] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // Attendees & Reporting
  const [attendeesEvent, setAttendeesEvent] =
    React.useState<CampusEventRecord | null>(null);
  const [attendees, setAttendees] = React.useState<CampusEventAttendee[]>([]);
  const [loadingAttendees, setLoadingAttendees] = React.useState(false);
  const [reportEventId, setReportEventId] = React.useState<string | null>(null);

  const currentKey =
    backendMode === "supabase" && session
      ? `${session.userId}:${category}:${search.trim()}:${upcomingOnly}:${refreshTick}`
      : null;
  const loading = Boolean(currentKey && loadedKey !== currentKey);

  const loadEvents = React.useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!currentKey) return;
    let active = true;
    socialService
      .listEvents(category, search.trim(), upcomingOnly)
      .then((list) => {
        if (!active) return;
        setEvents(list);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (!active) return;
        setEvents([]);
        setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [category, currentKey, search, upcomingOnly]);

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setEvCategory("Social Mixer");
    setEventDate(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    setStartTime("6:30 PM");
    setEndTime("8:30 PM");
    setGeneralVenue("");
    setVisibility("public");
    setParticipantLimit("");
    setModalOpen(true);
  };

  const openEditModal = (ev: CampusEventRecord) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDescription(ev.description);
    setEvCategory(ev.category);
    setEventDate(ev.eventDate);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime ?? "");
    setGeneralVenue(ev.generalVenue);
    setVisibility(ev.visibility === "followers" ? "followers" : "public");
    setParticipantLimit(ev.participantLimit ? String(ev.participantLimit) : "");
    setModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const limitNum = participantLimit.trim()
        ? Number(participantLimit.trim())
        : null;
      if (editingId) {
        await socialService.updateEvent(editingId, {
          title,
          description,
          category: evCategory,
          eventDate,
          startTime,
          endTime: endTime || null,
          generalVenue,
          visibility,
          participantLimit: limitNum,
        });
        toast({ title: "Event updated", tone: "success" });
      } else {
        await socialService.createEvent({
          title,
          description,
          category: evCategory,
          eventDate,
          startTime,
          endTime: endTime || undefined,
          generalVenue,
          visibility,
          participantLimit: limitNum,
        });
        toast({
          title: "Campus event posted",
          description: "Visible to permitted students on Events & Explore.",
          tone: "romance",
        });
      }
      setModalOpen(false);
      await loadEvents();
    } catch (error) {
      toast({
        title: "Could not save event",
        description: error instanceof Error ? error.message : "Check fields.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRsvp = async (
    ev: CampusEventRecord,
    nextStatus: "going" | "interested" | "withdrawn",
  ) => {
    try {
      await socialService.rsvpEvent(ev.id, nextStatus);
      toast({
        title:
          nextStatus === "withdrawn"
            ? "RSVP withdrawn"
            : nextStatus === "going"
              ? `You're going to ${ev.title}`
              : `Marked interested in ${ev.title}`,
        tone: nextStatus === "going" ? "romance" : "default",
      });
      await loadEvents();
    } catch (error) {
      toast({
        title: "RSVP failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleCancelEvent = async (ev: CampusEventRecord) => {
    try {
      await socialService.cancelEvent(ev.id);
      toast({ title: `Cancelled "${ev.title}"` });
      await loadEvents();
    } catch (error) {
      toast({
        title: "Cancel failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleViewAttendees = async (ev: CampusEventRecord) => {
    setAttendeesEvent(ev);
    setLoadingAttendees(true);
    try {
      const list = await socialService.getEventAttendees(ev.id);
      setAttendees(list);
    } catch {
      setAttendees([]);
    } finally {
      setLoadingAttendees(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card variant="romance" className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="coral">Public Campus Meetups</Badge>
            <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
              Campus Events
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Share and RSVP to public campus activities, study mixers, acoustic nights, and coffee hangouts. General venues only.
            </p>
          </div>
          <Button variant="primary" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Host Event
          </Button>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event titles, categories, or public venues..."
              startIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            />
          </div>
          <button
            type="button"
            onClick={() => setUpcomingOnly((p) => !p)}
            className={cn(
              "shrink-0 cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold",
              upcomingOnly
                ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
            )}
          >
            {upcomingOnly ? "Upcoming Only" : "Showing All"}
          </button>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 vybe-scroll">
          {(["All", ...CAMPUS_EVENT_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border px-3 py-1 text-xs font-medium",
                category === cat
                  ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44 rounded-3xl" />
          <Skeleton className="h-44 rounded-3xl" />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No matching campus events"
          description="Create an upcoming meetup in a public campus spot, or switch filters to see more."
          action={
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Event
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((ev) => {
            const isGoing = ev.myRsvp === "going";
            const isInterested = ev.myRsvp === "interested";
            const isCancelled = ev.status === "cancelled";

            return (
              <Card key={ev.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="coral">{ev.category}</Badge>
                      {ev.visibility === "followers" ? (
                        <Badge variant="default">Followers</Badge>
                      ) : null}
                      {isCancelled ? (
                        <Badge variant="romantic">Cancelled</Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      {ev.isOrganizer && !isCancelled ? (
                        <>
                          <IconButton
                            label="Edit event"
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(ev)}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </IconButton>
                          <IconButton
                            label="Cancel event"
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleCancelEvent(ev)}
                          >
                            <XCircle className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                          </IconButton>
                        </>
                      ) : (
                        <IconButton
                          label="Report event"
                          variant="ghost"
                          size="sm"
                          onClick={() => setReportEventId(ev.id)}
                        >
                          <Flag className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        </IconButton>
                      )}
                    </div>
                  </div>

                  <h2 className="mt-2.5 font-display text-lg font-semibold text-[var(--text-primary)]">
                    {ev.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {ev.description}
                  </p>

                  <div className="mt-3 space-y-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3 text-xs text-[var(--text-secondary)]">
                    <p className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                      <span>{ev.eventDate}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-[var(--accent-violet)]" />
                      <span>
                        {ev.startTime}
                        {ev.endTime ? ` – ${ev.endTime}` : ""}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[var(--accent-coral)]" />
                      <span>{ev.generalVenue}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() => void handleViewAttendees(ev)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Users className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                    {ev.rsvpCount}
                    {ev.participantLimit ? ` / ${ev.participantLimit}` : ""} going
                  </button>

                  {!isCancelled ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant={isGoing ? "romantic" : "primary"}
                        size="sm"
                        onClick={() =>
                          void handleRsvp(
                            ev,
                            isGoing ? "withdrawn" : "going",
                          )
                        }
                      >
                        {isGoing ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Going
                          </>
                        ) : (
                          "RSVP Going"
                        )}
                      </Button>
                      {!isGoing ? (
                        <Button
                          variant={isInterested ? "secondary" : "ghost"}
                          size="sm"
                          onClick={() =>
                            void handleRsvp(
                              ev,
                              isInterested ? "withdrawn" : "interested",
                            )
                          }
                        >
                          {isInterested ? "Interested ✓" : "Interested"}
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg vybe-scroll">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Campus Event" : "Host Campus Event"}
            </DialogTitle>
            <DialogDescription>
              Use general campus spots only (never residential or exact personal locations).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEvent} className="mt-2 space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="ev-title">Event Title</Label>
              <Input
                id="ev-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Sunset Acoustic Jam at Main Quad"
                maxLength={100}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ev-cat">Category</Label>
                <select
                  id="ev-cat"
                  value={evCategory}
                  onChange={(e) =>
                    setEvCategory(e.target.value as CampusEventCategory)
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                >
                  {CAMPUS_EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-vis">Visibility</Label>
                <select
                  id="ev-vis"
                  value={visibility}
                  onChange={(e) =>
                    setVisibility(e.target.value as "public" | "followers")
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                >
                  <option value="public">Public to VYBE</option>
                  <option value="followers">Followers Only</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="ev-date">Date</Label>
                <Input
                  id="ev-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-start">Start Time</Label>
                <Input
                  id="ev-start"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  placeholder="6:30 PM"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-end">End Time</Label>
                <Input
                  id="ev-end"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  placeholder="8:30 PM"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ev-venue">General Public Venue</Label>
                <Input
                  id="ev-venue"
                  value={generalVenue}
                  onChange={(e) => setGeneralVenue(e.target.value)}
                  placeholder="e.g., Central Library Lawn"
                  maxLength={100}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-limit">Participant Limit (optional)</Label>
                <Input
                  id="ev-limit"
                  type="number"
                  min={2}
                  max={500}
                  value={participantLimit}
                  onChange={(e) => setParticipantLimit(e.target.value)}
                  placeholder="No limit"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ev-desc">Description</Label>
              <Textarea
                id="ev-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share what attendees should bring or expect..."
                maxLength={900}
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={saving}>
                {editingId ? "Save Changes" : "Publish Event"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Attendees Modal */}
      <Dialog
        open={Boolean(attendeesEvent)}
        onOpenChange={(open) => {
          if (!open) setAttendeesEvent(null);
        }}
      >
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-md vybe-scroll">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-rose)]" />
              {attendeesEvent?.title}
            </DialogTitle>
            <DialogDescription>
              Permitted students who RSVPed to this event.
            </DialogDescription>
          </DialogHeader>
          {loadingAttendees ? (
            <Skeleton className="h-24 w-full rounded-2xl" />
          ) : attendees.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--text-muted)]">
              No visible RSVPs yet.
            </p>
          ) : (
            <div className="space-y-2">
              {attendees.map((att) => (
                <Link
                  key={att.userId}
                  href={`${SITE_CONFIG.routes.profile}/${att.username}`}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      src={att.avatarPath ?? undefined}
                      alt={att.displayName}
                      initials={getInitials(att.displayName)}
                      size="sm"
                    />
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {att.displayName}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        @{att.username}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={att.status === "going" ? "success" : "default"}
                  >
                    {att.status}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {reportEventId ? (
        <ReportDialog
          open={Boolean(reportEventId)}
          onOpenChange={(open) => {
            if (!open) setReportEventId(null);
          }}
          targetType="event"
          targetId={reportEventId}
        />
      ) : null}
    </div>
  );
}
