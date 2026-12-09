// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const { Button, Badge, Avatar, Empty } = UI;

// Notifications: follows, likes and replies for the signed-in member (US-018).
// Serves AC-042, AC-043, AC-044 only.

// AC-042, AC-043: what a notification says and shows, by its type.
const META = {
  follow: { Icon: Icons.Users, verb: "started following you" },
  like: { Icon: Icons.CheckCircle, verb: "liked your post" },
  reply: { Icon: Icons.Edit, verb: "replied to your post" },
};

function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Screen() {
  const navigate = useNavigate();
  const [status, setStatus] = React.useState("loading");
  const [notifications, setNotifications] = React.useState([]);
  const [unreadCount, setUnreadCount] = React.useState(0);

  // AC-042, AC-043: every follow, like and reply notification for the signed-in
  // member, newest first, with how many are unread.
  async function load() {
    setStatus("loading");
    const { data, error } = await api.GET("/notifications");
    if (error || !data) {
      setStatus("error");
      return;
    }
    setNotifications(data.notifications);
    setUnreadCount(data.unreadCount);
    setStatus("ready");
    // AC-044: viewing the notifications marks the unread ones as read, and the
    // unread indicator reflects the updated count.
    if (data.unreadCount > 0) {
      const marked = await api.POST("/notifications/read");
      if (!marked.error && marked.data) {
        setNotifications((list) => list.map((n) => ({ ...n, read: true })));
        setUnreadCount(marked.data.unreadCount);
      }
    }
  }

  React.useEffect(() => {
    load();
  }, []);

  const t = {
    text: brand.primaryColor,
    muted: brand.neutralColor,
    accent: brand.accentColor,
  };

  return (
    <div
      className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6"
      style={{ fontFamily: brand.fontBody, color: t.text }}
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[32px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
          Notifications
        </h1>
        <p
          aria-live="polite"
          className="text-sm"
          style={{ color: t.accent, fontVariantNumeric: "tabular-nums" }}
        >
          {unreadCount} unread
        </p>
      </header>

      {status === "loading" ? (
        <div aria-busy="true" className="mt-8 space-y-4">
          <p className="sr-only">Loading your notifications</p>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-12 w-full animate-pulse rounded-[6px]"
              style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
            />
          ))}
        </div>
      ) : status === "error" ? (
        <div className="mt-8 rounded-[6px] border p-6" style={{ borderColor: t.muted }}>
          <h2 className="flex items-center gap-2 text-lg" style={{ fontFamily: brand.fontHeading }}>
            <Icons.AlertCircle aria-hidden="true" className="h-4 w-4" style={{ color: t.accent }} />
            Your notifications did not load
          </h2>
          <p className="mt-2 text-sm" style={{ color: t.muted }}>
            The server did not answer. Try again.
          </p>
          <Button className="mt-5" onClick={load} style={{ backgroundColor: t.accent }}>
            Try again
          </Button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="mt-8">
          <Empty
            title="No activity yet"
            description="When someone follows you, likes a post or replies, it lands here."
          />
        </div>
      ) : (
        <ul className="mt-8 divide-y" style={{ borderColor: t.muted }}>
          {notifications.map((n) => {
            const meta = META[n.type] ?? META.follow;
            return (
              <li key={n.id} className="flex items-start gap-4 py-4">
                <Avatar name={n.actorUsername} className="mt-0.5 h-10 w-10 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[15px]">
                    <meta.Icon aria-hidden="true" className="h-4 w-4" style={{ color: t.accent }} />
                    <span>
                      @{n.actorUsername} {meta.verb}
                    </span>
                    {!n.read ? <Badge variant="accent">New</Badge> : null}
                  </p>
                  <p className="mt-1 text-[13px]" style={{ color: t.muted }}>
                    {formatTime(n.createdAt)}
                  </p>
                  {n.postId ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-2"
                      onClick={() => navigate("post-detail")}
                    >
                      View the post
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
