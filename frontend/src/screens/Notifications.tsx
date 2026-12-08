// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

const { Button, Label, Checkbox, Switch, Badge, Avatar, Tabs, Empty } = UI;

const { Check } = Icons;

const ME = { username: "lena_vikstrom", display_name: "Lena Vikström" };

const SEED = [
  {
    id: "n_418",
    type: "follow",
    name: "Marta Okonkwo",
    username: "marta_okonkwo",
    time: "14 min ago",
    group: "Today",
    read: false,
    contextLabel: "Their bio",
    context: "Translator in Kraków. Writes about language, night trains and bad coffee.",
  },
  {
    id: "n_417",
    type: "like",
    name: "Dev Halvorsen",
    username: "halvorsen",
    time: "09:48",
    group: "Today",
    read: false,
    contextLabel: "Your post",
    context: "Every decent idea I had this year arrived on a walk. None of them at a desk.",
  },
  {
    id: "n_416",
    type: "reply",
    name: "Juno Reyes",
    username: "juno.reyes",
    time: "08:31",
    group: "Today",
    read: false,
    contextLabel: "Their reply",
    context: "Walking meetings are the only kind I would defend in writing.",
  },
  {
    id: "n_415",
    type: "like",
    name: "Theo Lindqvist",
    username: "theo_l",
    time: "07:55",
    group: "Today",
    read: false,
    contextLabel: "Your post",
    context: "Three months of notes in one file and I still cannot find the line I need.",
  },
  {
    id: "n_412",
    type: "follow",
    name: "Saira Malik",
    username: "sairamalik",
    time: "Yesterday 21:40",
    group: "Earlier",
    read: true,
    contextLabel: "Their bio",
    context: "Nurse, Leeds. Thoughts between shifts, mostly about sleep and bread.",
  },
  {
    id: "n_409",
    type: "reply",
    name: "Nkem Adeyemi",
    username: "nkem",
    time: "Yesterday 19:12",
    group: "Earlier",
    read: true,
    contextLabel: "Their reply",
    context: "I keep two files now. One to think in, one to find things in. It helps.",
  },
  {
    id: "n_402",
    type: "like",
    name: "Oliver Brandt",
    username: "obrandt",
    time: "Sun 6 Dec 18:22",
    group: "Earlier",
    read: true,
    contextLabel: "Your post",
    context: "Short winter days make me ruthless about what gets my attention.",
  },
  {
    id: "n_397",
    type: "follow",
    name: "Kaveh Ansari",
    username: "kaveh.ansari",
    time: "Sat 5 Dec 11:05",
    group: "Earlier",
    read: true,
    contextLabel: "Their bio",
    context: "Builds small furniture slowly. Lisbon. Usually quiet here.",
  },
];

const ARRIVAL = {
  id: "n_421",
  type: "like",
  name: "Inês Carvalho",
  username: "ines_c",
  time: "Just now",
  group: "Today",
  read: false,
  contextLabel: "Your post",
  context: "Every decent idea I had this year arrived on a walk. None of them at a desk.",
};

const TABS = [
  { key: "all", label: "All" },
  { key: "follow", label: "Follows" },
  { key: "like", label: "Likes" },
  { key: "reply", label: "Replies" },
];

const CSS = `
@keyframes velvet-rise{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
@keyframes velvet-pulse{0%,100%{opacity:.3}50%{opacity:.6}}
.velvet-row{transition:background-color 140ms ease}
.velvet-row:hover{background-color:var(--velvet-hover)}
.velvet-row:focus-visible{outline:2px solid var(--velvet-accent);outline-offset:-2px}
.velvet-open{animation:velvet-rise 180ms ease-out}
.velvet-skel{animation:velvet-pulse 1.5s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.velvet-open,.velvet-skel{animation:none}.velvet-row{transition:none}}
`;

export default function Screen() {
  const navigate = useNavigate();
  const [items, setItems] = React.useState(SEED);
  const [tab, setTab] = React.useState("all");
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const [openId, setOpenId] = React.useState(null);
  const [status, setStatus] = React.useState("ready");
  const [failure, setFailure] = React.useState(null);
  const [notice, setNotice] = React.useState(null);
  const [attempts, setAttempts] = React.useState(0);
  const [checked, setChecked] = React.useState("09:14");
  const timer = React.useRef(null);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const tone = {
    surface: `color-mix(in srgb, ${brand.primaryColor} 4%, ${brand.backgroundColor})`,
    raised: `color-mix(in srgb, ${brand.primaryColor} 7%, ${brand.backgroundColor})`,
    line: `color-mix(in srgb, ${brand.primaryColor} 12%, transparent)`,
    accentSoft: `color-mix(in srgb, ${brand.accentColor} 18%, transparent)`,
  };
  const META = {
    follow: { Icon: Icons.Users, label: "Follow", verb: "started following you" },
    like: { Icon: Icons.CheckCircle, label: "Like", verb: "liked your post" },
    reply: { Icon: Icons.Edit, label: "Reply", verb: "replied to your post" },
  };

  const unread = items.filter((n) => !n.read).length;
  const counts = {
    all: items.length,
    follow: items.filter((n) => n.type === "follow").length,
    like: items.filter((n) => n.type === "like").length,
    reply: items.filter((n) => n.type === "reply").length,
  };
  const shown = items.filter((n) => (tab === "all" || n.type === tab) && (!unreadOnly || !n.read));
  const groups = ["Today", "Earlier"]
    .map((g) => ({ name: g, rows: shown.filter((n) => n.group === g) }))
    .filter((g) => g.rows.length > 0);

  const open = (n) => {
    setOpenId(openId === n.id ? null : n.id);
    if (!n.read) setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
  };
  const markAll = () => {
    if (unread === 0) return;
    setItems((list) => list.map((x) => ({ ...x, read: true })));
    setNotice(
      unread === 1 ? "1 notification marked as read." : unread + " notifications marked as read.",
    );
  };
  const refresh = () => {
    setStatus("loading");
    setFailure(null);
    setNotice(null);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const n = attempts + 1;
      setAttempts(n);
      setStatus("ready");
      if (n === 2) {
        setFailure("We could not reach your activity just now. The list below is from 09:14.");
        return;
      }
      if (n === 1) {
        setItems((list) => [ARRIVAL, ...list]);
        setNotice("1 new like arrived from Inês Carvalho.");
      } else {
        setNotice("Nothing new since your last check.");
      }
      setChecked("just now");
    }, 700);
  };

  const emptyCopy = () => {
    if (items.length === 0)
      return {
        title: "No activity yet",
        description:
          "When someone follows you, likes a post or replies, it lands here. Share a thought to get the first one.",
        action: <Button onClick={() => navigate("feed")}>Write a post</Button>,
      };
    if (unreadOnly)
      return {
        title: "Nothing unread",
        description:
          "You have read everything here. New follows, likes and replies arrive at the top.",
        action: (
          <Button
            variant="secondary"
            onClick={() => {
              setUnreadOnly(false);
              setTab("all");
            }}
          >
            Show all activity
          </Button>
        ),
      };
    return {
      title:
        tab === "follow"
          ? "No new followers"
          : tab === "like"
            ? "No likes here"
            : "No replies here",
      description:
        tab === "follow"
          ? "Nobody has followed you this week. Your profile is public, so anyone can find it."
          : "Nothing of this kind in the last seven days. Switch to All to see the rest of your activity.",
      action: (
        <Button variant="secondary" onClick={() => setTab("all")}>
          Show all activity
        </Button>
      ),
    };
  };

  const primaryStyle =
    unread === 0
      ? {
          backgroundColor: "transparent",
          color: brand.neutralColor,
          border: "1px solid " + tone.line,
          cursor: "not-allowed",
        }
      : {
          backgroundColor: brand.accentColor,
          color: brand.backgroundColor,
          border: "1px solid " + brand.accentColor,
        };

  return (
    <div
      className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6"
      style={{
        fontFamily: brand.fontBody,
        color: brand.primaryColor,
        "--velvet-hover": `color-mix(in srgb, ${brand.primaryColor} 6%, transparent)`,
        "--velvet-accent": brand.accentColor,
      }}
    >
      <style>{CSS}</style>

      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-md">
          <h1 className="text-[32px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
            Notifications
          </h1>
          <p className="mt-2 text-[15px] leading-6" style={{ color: brand.neutralColor }}>
            Follows, likes and replies for{" "}
            <span style={{ color: brand.primaryColor }}>@{ME.username}</span>.{" "}
            <span style={{ color: brand.accentColor, fontVariantNumeric: "tabular-nums" }}>
              {unread} unread
            </span>
            .
          </p>
        </div>
        <Button
          onClick={markAll}
          disabled={unread === 0}
          className="h-11 px-5 text-sm font-medium"
          style={{ ...primaryStyle, borderRadius: brand.radius }}
        >
          Mark all as read
        </Button>
      </header>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[13px]" style={{ color: brand.neutralColor }}>
          <Icons.Clock aria-hidden="true" className="h-4 w-4" />
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {status === "loading" ? "Checking for new activity" : "Checked " + checked}
          </span>
        </p>
        <Button
          variant="secondary"
          onClick={refresh}
          disabled={status === "loading"}
          className="h-10 px-4 text-[13px]"
          style={{
            backgroundColor: "transparent",
            border: "1px solid " + tone.line,
            color: status === "loading" ? brand.neutralColor : brand.primaryColor,
            borderRadius: brand.radius,
          }}
        >
          {status === "loading" ? "Checking…" : "Check for new activity"}
        </Button>
      </div>

      {notice ? (
        <div
          role="status"
          className="velvet-open mt-4 flex items-start gap-3 px-4 py-3 text-sm"
          style={{
            backgroundColor: tone.accentSoft,
            border: "1px solid " + tone.line,
            borderRadius: brand.radius,
          }}
        >
          <Icons.CheckCircle
            aria-hidden="true"
            className="mt-0.5 h-4 w-4"
            style={{ color: brand.accentColor }}
          />
          <p className="flex-1">{notice}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss this message"
            className="velvet-row -m-1 grid h-9 w-9 place-items-center"
            style={{ borderRadius: brand.radius, color: brand.neutralColor }}
          >
            <Icons.X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {failure ? (
        <div
          role="alert"
          className="velvet-open mt-4 flex flex-wrap items-center gap-3 px-4 py-3 text-sm"
          style={{
            border: "1px solid " + tone.line,
            borderRadius: brand.radius,
            backgroundColor: tone.surface,
          }}
        >
          <Icons.AlertCircle
            aria-hidden="true"
            className="h-4 w-4"
            style={{ color: brand.accentColor }}
          />
          <p className="flex-1 min-w-[16rem]" style={{ color: brand.primaryColor }}>
            {failure}
          </p>
          <Button
            variant="secondary"
            onClick={refresh}
            className="h-9 px-3 text-[13px]"
            style={{
              backgroundColor: "transparent",
              border: "1px solid " + tone.line,
              color: brand.primaryColor,
              borderRadius: brand.radius,
            }}
          >
            Try again
          </Button>
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <Tabs
          tabs={TABS.map((t) => ({ key: t.key, label: t.label + " (" + counts[t.key] + ")" }))}
          active={tab}
          onChange={setTab}
        />
        <div className="flex items-center gap-2">
          <Checkbox
            id="unread-only"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
          />
          <Label
            htmlFor="unread-only"
            className="text-[13px]"
            style={{ color: brand.neutralColor }}
          >
            Unread only
          </Label>
        </div>
      </div>

      <div
        className="mt-4 overflow-hidden"
        style={{
          backgroundColor: tone.surface,
          border: "1px solid " + tone.line,
          borderRadius: brand.radius,
        }}
      >
        {status === "loading" ? (
          <div aria-live="polite" aria-busy="true">
            <p className="sr-only">Loading your recent activity</p>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-start gap-4 px-4 py-5"
                style={{ borderTop: i === 0 ? "none" : "1px solid " + tone.line }}
              >
                <div
                  className="velvet-skel h-10 w-10 shrink-0 rounded-full"
                  style={{ backgroundColor: tone.raised }}
                />
                <div className="flex-1 space-y-2">
                  <div
                    className="velvet-skel h-3 w-40"
                    style={{ backgroundColor: tone.raised, borderRadius: brand.radius }}
                  />
                  <div
                    className="velvet-skel h-3 w-64"
                    style={{ backgroundColor: tone.raised, borderRadius: brand.radius }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="px-4 py-10">
            <Empty {...emptyCopy()} />
          </div>
        ) : (
          groups.map((group, gi) => (
            <section
              key={group.name}
              style={{ borderTop: gi === 0 ? "none" : "1px solid " + tone.line }}
            >
              <h2
                className="px-4 py-2 text-[11px] uppercase tracking-[0.16em]"
                style={{
                  color: brand.neutralColor,
                  backgroundColor: tone.raised,
                  borderBottom: "1px solid " + tone.line,
                }}
              >
                {group.name}
              </h2>
              <ul>
                {group.rows.map((n, i) => {
                  const m = META[n.type];
                  const isOpen = openId === n.id;
                  return (
                    <li
                      key={n.id}
                      style={{ borderTop: i === 0 ? "none" : "1px solid " + tone.line }}
                    >
                      <button
                        type="button"
                        onClick={() => open(n)}
                        aria-expanded={isOpen}
                        aria-controls={"activity-" + n.id}
                        className="velvet-row flex w-full items-start gap-4 px-4 py-4 text-left"
                        style={{
                          borderLeft: "2px solid " + (n.read ? "transparent" : brand.accentColor),
                        }}
                      >
                        <Avatar name={n.name} className="mt-0.5 h-10 w-10 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-[15px] font-medium">{n.name}</span>
                            <m.Icon
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                              style={{ color: brand.accentColor }}
                            />
                            <span
                              className="text-[11px] uppercase tracking-[0.14em]"
                              style={{ color: brand.accentColor }}
                            >
                              {m.label}
                            </span>
                            {!n.read ? (
                              <Badge
                                className="text-[11px]"
                                style={{
                                  backgroundColor: tone.accentSoft,
                                  color: brand.primaryColor,
                                  border: "1px solid " + tone.line,
                                  borderRadius: brand.radius,
                                }}
                              >
                                New
                              </Badge>
                            ) : null}
                          </span>
                          <span
                            className="mt-1 block text-[14px]"
                            style={{ color: brand.neutralColor }}
                          >
                            @{n.username} {m.verb}
                          </span>
                          {!isOpen ? (
                            <span
                              className="mt-1 block truncate text-[14px] italic"
                              style={{ fontFamily: brand.fontHeading, color: brand.neutralColor }}
                            >
                              {n.context}
                            </span>
                          ) : null}
                        </span>
                        <span className="flex shrink-0 items-center gap-2 pt-1">
                          <span
                            className="text-[12px]"
                            style={{
                              color: brand.neutralColor,
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {n.time}
                          </span>
                          <Icons.ChevronDown
                            aria-hidden="true"
                            className="h-4 w-4 transition-transform duration-150"
                            style={{
                              color: brand.neutralColor,
                              transform: isOpen ? "rotate(180deg)" : "none",
                            }}
                          />
                        </span>
                      </button>

                      {isOpen ? (
                        <div id={"activity-" + n.id} className="velvet-open px-4 pb-5 pl-[72px]">
                          <p
                            className="text-[11px] uppercase tracking-[0.16em]"
                            style={{ color: brand.neutralColor }}
                          >
                            {n.contextLabel}
                          </p>
                          <blockquote
                            className="mt-2 pl-4 text-[16px] italic leading-7"
                            style={{
                              fontFamily: brand.fontHeading,
                              borderLeft: "1px solid " + brand.accentColor,
                            }}
                          >
                            {n.context}
                          </blockquote>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <Button
                              variant="secondary"
                              onClick={() =>
                                navigate(n.type === "follow" ? "profile" : "post-detail")
                              }
                              className="h-10 px-4 text-[13px]"
                              style={{
                                backgroundColor: "transparent",
                                border: "1px solid " + brand.accentColor,
                                color: brand.accentColor,
                                borderRadius: brand.radius,
                              }}
                            >
                              {n.type === "follow" ? "Open their profile" : "Open the post"}
                            </Button>
                            {n.type !== "follow" ? (
                              <Button
                                variant="secondary"
                                onClick={() => navigate("profile")}
                                className="h-10 px-4 text-[13px]"
                                style={{
                                  backgroundColor: "transparent",
                                  border: "1px solid " + tone.line,
                                  color: brand.primaryColor,
                                  borderRadius: brand.radius,
                                }}
                              >
                                View @{n.username}
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>

      <p className="mt-6 text-[13px] leading-6" style={{ color: brand.neutralColor }}>
        Activity from the last seven days. Opening a notification marks it as read.
      </p>
    </div>
  );
}
