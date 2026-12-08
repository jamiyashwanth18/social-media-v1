// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

const { Button, Label, Select, Badge, Avatar, Tabs, Empty } = UI;

const { Check, X, Clock, Trash, AlertCircle, CheckCircle } = Icons;

const PANEL = "#1b2722";
const RAISED = "#213029";
const HAIRLINE = "rgba(233, 237, 233, 0.12)";
const HAIRLINE_SOFT = "rgba(233, 237, 233, 0.07)";

const VIEWER = { display_name: "Nadia Alderton", username: "n.alderton", role: "moderator" };

const INITIAL_REPORTS = [
  {
    ref: "RPT-4182",
    reason: "Harassment",
    status: "open",
    age: "14 min ago",
    reporters: [
      {
        u: "@mara.lindqvist",
        note: "Threatening a member by name and hinting at contacting her employer.",
      },
      { u: "@d.sorensen", note: "Same post. Reads as a threat to me." },
    ],
    post: {
      author: "Ophelia Reyes",
      handle: "@o.reyes",
      posted: "3 Dec, 21:40",
      likes: 4,
      replies: 11,
      content:
        "If you turn up to the residents' committee again I will make sure everyone at your office hears about it. Take that however you like.",
    },
  },
  {
    ref: "RPT-4181",
    reason: "Spam",
    status: "open",
    age: "1 hour ago",
    reporters: [{ u: "@t.okafor", note: "Fifth identical post from this account today." }],
    post: {
      author: "Daily Signal",
      handle: "@signal.daily",
      posted: "4 Dec, 08:12",
      likes: 0,
      replies: 1,
      content:
        "Earn from home, no experience needed. Reply here and I will send the joining details. Only ten places left this week.",
    },
  },
  {
    ref: "RPT-4179",
    reason: "Hate speech",
    status: "open",
    age: "3 hours ago",
    reporters: [
      {
        u: "@s.vandenberg",
        note: "Targets people by where they live and says they do not belong.",
      },
    ],
    post: {
      author: "Garrick Hale",
      handle: "@g.hale",
      posted: "4 Dec, 06:55",
      likes: 2,
      replies: 27,
      content:
        "People from the east side of the river should not get to speak at the town hall. They are not from here and it shows.",
    },
  },
  {
    ref: "RPT-4176",
    reason: "Self-harm",
    status: "open",
    age: "5 hours ago",
    reporters: [
      { u: "@ines.kovac", note: "Not against the rules I think, but someone should check on him." },
    ],
    post: {
      author: "Jonah Pike",
      handle: "@jonah.pike",
      posted: "4 Dec, 04:31",
      likes: 18,
      replies: 9,
      content:
        "Not sure how much longer I can keep doing this. Everything is heavier than it was last winter and nobody has noticed.",
    },
  },
  {
    ref: "RPT-4174",
    reason: "Impersonation",
    status: "open",
    age: "Yesterday",
    reporters: [
      {
        u: "@b.adeyemi",
        note: "Pretending to be a moderator and asking people to verify their account.",
      },
    ],
    post: {
      author: "Nadia Alderton",
      handle: "@nadia.aldertonn",
      posted: "3 Dec, 17:02",
      likes: 1,
      replies: 6,
      content:
        "Official notice from the team: reply to this post to verify your account before Friday or it will be closed.",
    },
  },
  {
    ref: "RPT-4170",
    reason: "Misinformation",
    status: "resolved",
    age: "2 days ago",
    outcome: "Post removed",
    resolvedBy: "Nadia Alderton",
    resolvedAt: "6 Dec, 09:14",
    reporters: [
      { u: "@celia.mbeki", note: "Invented quote attributed to the city medical officer." },
    ],
    post: {
      author: "Rowan Vance",
      handle: "@r.vance",
      posted: "2 Dec, 13:20",
      likes: 61,
      replies: 40,
      content:
        "The city medical officer told a private meeting the water tests were fixed. I have it from two people who were there.",
    },
  },
  {
    ref: "RPT-4168",
    reason: "Harassment",
    status: "resolved",
    age: "3 days ago",
    outcome: "Post removed, account suspended",
    resolvedBy: "Theo Marchetti",
    resolvedAt: "5 Dec, 16:48",
    reporters: [{ u: "@ines.kovac", note: "Third post about the same person this week." }],
    post: {
      author: "Rowan Vance",
      handle: "@r.vance",
      posted: "1 Dec, 19:05",
      likes: 3,
      replies: 2,
      content:
        "She blocked me so I will just keep posting here until she reads it. Everyone tag her in the replies.",
    },
  },
  {
    ref: "RPT-4163",
    reason: "Spam",
    status: "resolved",
    age: "4 days ago",
    outcome: "Post removed",
    resolvedBy: "Nadia Alderton",
    resolvedAt: "4 Dec, 11:02",
    reporters: [
      {
        u: "@mara.lindqvist",
        note: "Link farm, posted the same text under six different threads.",
      },
    ],
    post: {
      author: "Verity Shaw",
      handle: "@verity.shaw",
      posted: "30 Nov, 22:14",
      likes: 0,
      replies: 0,
      content:
        "Reply CODE and I will add you to the private group where we trade the daily picks. No time wasters please.",
    },
  },
];

const TABS = [
  { key: "open", label: "Open" },
  { key: "resolved", label: "Resolved" },
];
const LENGTHS = ["7 days", "30 days", "Until a moderator lifts it"];

export default function Screen() {
  const navigate = useNavigate();
  const [reports, setReports] = React.useState(INITIAL_REPORTS);
  const [suspended, setSuspended] = React.useState(["@r.vance"]);
  const [tab, setTab] = React.useState("open");
  const [selectedRef, setSelectedRef] = React.useState("RPT-4182");
  const [confirm, setConfirm] = React.useState(null);
  const [length, setLength] = React.useState("30 days");
  const [toast, setToast] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [updated, setUpdated] = React.useState("4 minutes ago");
  const timer = React.useRef(null);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const visible = reports.filter((r) => r.status === tab);
  const selected = visible.find((r) => r.ref === selectedRef) || visible[0] || null;
  const openCount = reports.filter((r) => r.status === "open").length;

  const text = brand.primaryColor;
  const muted = brand.neutralColor;
  const accent = brand.accentColor;
  const ring = { ["--tw-ring-color"]: accent, ["--tw-ring-offset-color"]: brand.backgroundColor };
  const focus =
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 transition-colors duration-150";

  function pickTab(key) {
    setTab(key);
    setConfirm(null);
    const first = reports.find((r) => r.status === key);
    setSelectedRef(first ? first.ref : null);
  }

  function removePost() {
    const r = selected;
    setReports((rs) =>
      rs.map((x) =>
        x.ref === r.ref
          ? {
              ...x,
              status: "resolved",
              outcome: suspended.includes(r.post.handle)
                ? "Post removed, account suspended"
                : "Post removed",
              resolvedBy: VIEWER.display_name,
              resolvedAt: "Just now",
              age: "Just now",
            }
          : x,
      ),
    );
    setConfirm(null);
    setToast({
      kind: "done",
      msg: r.ref + " resolved. The post is off profiles, the home feed and explore.",
    });
    const next = reports.find((x) => x.status === "open" && x.ref !== r.ref);
    setSelectedRef(next ? next.ref : null);
  }

  function suspendAccount() {
    const handle = selected.post.handle;
    setSuspended((s) => (s.includes(handle) ? s : [...s, handle]));
    setConfirm(null);
    setToast({
      kind: "done",
      msg:
        handle +
        " suspended for " +
        length.toLowerCase() +
        ". Their sessions have ended and they cannot sign in or post.",
    });
  }

  function refresh() {
    setLoading(true);
    setToast(null);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLoading(false);
      setUpdated("just now");
      setToast({ kind: "info", msg: "Queue refreshed. No new reports since 08:12." });
    }, 900);
  }

  if (VIEWER.role !== "moderator") {
    return (
      <div className="px-6 py-16" style={{ fontFamily: brand.fontBody, color: text }}>
        <div
          className="mx-auto max-w-md rounded-md border p-8 text-center"
          style={{ borderColor: HAIRLINE, backgroundColor: PANEL }}
        >
          <AlertCircle size={22} aria-hidden="true" style={{ color: accent }} className="mx-auto" />
          <h1 className="mt-4 text-2xl" style={{ fontFamily: brand.fontHeading }}>
            Moderators only
          </h1>
          <p className="mt-3 text-sm leading-6" style={{ color: muted }}>
            The report queue is open to admins and moderators. If you need access, ask an admin to
            change your role, or send the report reference to the moderation team and they will pick
            it up.
          </p>
          <Button
            className={"mt-6 " + focus}
            style={{ ...ring, backgroundColor: accent, color: brand.backgroundColor }}
            onClick={() => navigate("feed")}
          >
            Back to my feed
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 py-8 sm:px-8" style={{ fontFamily: brand.fontBody, color: text }}>
      <style>{`@keyframes vqIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.vq-in{animation:vqIn .22s ease-out both}
@media (prefers-reduced-motion:reduce){.vq-in{animation:none}.animate-pulse{animation:none}}`}</style>

      <header className="mx-auto max-w-6xl">
        <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: muted }}>
          Trust and safety
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[32px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
              Moderation queue
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6" style={{ color: muted }}>
              Reported posts in the order they arrived. Read the post, see who reported it and why,
              then remove the post or suspend the account.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs" style={{ color: muted, fontVariantNumeric: "tabular-nums" }}>
              Updated {updated}
            </span>
            <Button
              variant="outline"
              onClick={refresh}
              disabled={loading}
              className={focus}
              style={{
                ...ring,
                backgroundColor: "transparent",
                borderColor: HAIRLINE,
                color: text,
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? "Refreshing" : "Refresh queue"}
            </Button>
          </div>
        </div>

        <div
          className="mt-7 grid grid-cols-1 gap-px overflow-hidden rounded-md border sm:grid-cols-3"
          style={{ borderColor: HAIRLINE, backgroundColor: HAIRLINE_SOFT }}
        >
          {[
            { label: "Open reports", value: String(openCount), hint: "Oldest waiting 1 day" },
            { label: "Resolved this week", value: "14", hint: "By you and 2 others" },
            {
              label: "Accounts suspended",
              value: String(suspended.length),
              hint: "Active suspensions",
            },
          ].map((m) => (
            <div key={m.label} className="px-5 py-4" style={{ backgroundColor: PANEL }}>
              <p className="text-[11px] uppercase tracking-[0.16em]" style={{ color: muted }}>
                {m.label}
              </p>
              <p
                className="mt-2 text-[28px] leading-none"
                style={{
                  fontFamily: brand.fontHeading,
                  color: accent,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {m.value}
              </p>
              <p className="mt-2 text-xs" style={{ color: muted }}>
                {m.hint}
              </p>
            </div>
          ))}
        </div>
      </header>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="vq-in mx-auto mt-6 flex max-w-6xl items-start gap-3 rounded-md border px-4 py-3"
          style={{ borderColor: HAIRLINE, backgroundColor: RAISED }}
        >
          {toast.kind === "done" ? (
            <CheckCircle size={16} aria-hidden="true" style={{ color: accent, marginTop: 2 }} />
          ) : (
            <Clock size={16} aria-hidden="true" style={{ color: muted, marginTop: 2 }} />
          )}
          <p className="flex-1 text-sm leading-6">{toast.msg}</p>
          <button
            type="button"
            aria-label="Dismiss this message"
            onClick={() => setToast(null)}
            className={"rounded p-1 " + focus}
            style={{ ...ring, color: muted }}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section aria-label="Reported posts">
          <Tabs tabs={TABS} active={tab} onChange={pickTab} />
          <div
            className="mt-4 overflow-hidden rounded-md border"
            style={{ borderColor: HAIRLINE, backgroundColor: PANEL }}
          >
            {loading ? (
              <ul className="divide-y" style={{ borderColor: HAIRLINE_SOFT }}>
                {[0, 1, 2, 3].map((i) => (
                  <li key={i} className="animate-pulse space-y-3 px-5 py-5">
                    <div className="h-3 w-24 rounded" style={{ backgroundColor: HAIRLINE }} />
                    <div className="h-3 w-5/6 rounded" style={{ backgroundColor: HAIRLINE_SOFT }} />
                    <div className="h-3 w-2/5 rounded" style={{ backgroundColor: HAIRLINE_SOFT }} />
                  </li>
                ))}
              </ul>
            ) : visible.length === 0 ? (
              <div className="px-5 py-10">
                <Empty
                  title={tab === "open" ? "The queue is clear" : "Nothing resolved yet"}
                  description={
                    tab === "open"
                      ? "Every report has been reviewed. New ones land here the moment a member sends them."
                      : "Reports you remove or close will be listed here with who reviewed them."
                  }
                  action={
                    <Button
                      variant="outline"
                      className={focus}
                      style={{
                        ...ring,
                        backgroundColor: "transparent",
                        borderColor: HAIRLINE,
                        color: text,
                      }}
                      onClick={() => pickTab(tab === "open" ? "resolved" : "open")}
                    >
                      {tab === "open" ? "See resolved reports" : "Back to open reports"}
                    </Button>
                  }
                />
              </div>
            ) : (
              <ul className="divide-y" style={{ borderColor: HAIRLINE_SOFT }}>
                {visible.map((r) => {
                  const on = selected && r.ref === selected.ref;
                  return (
                    <li key={r.ref}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRef(r.ref);
                          setConfirm(null);
                        }}
                        aria-current={on ? "true" : undefined}
                        className={
                          "vq-in block w-full border-l-2 px-5 py-4 text-left hover:bg-white/[0.03] " +
                          focus
                        }
                        style={{
                          ...ring,
                          borderLeftColor: on ? accent : "transparent",
                          backgroundColor: on ? "rgba(143,174,139,0.07)" : "transparent",
                        }}
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span
                            className="text-[13px] tracking-wide"
                            style={{ color: accent, fontVariantNumeric: "tabular-nums" }}
                          >
                            {r.ref}
                          </span>
                          <span className="text-xs" style={{ color: muted }}>
                            {r.age}
                          </span>
                        </span>
                        <span className="mt-2 block truncate text-sm" style={{ color: text }}>
                          {r.post.content}
                        </span>
                        <span
                          className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                          style={{ color: muted }}
                        >
                          <span>{r.reason}</span>
                          <span aria-hidden="true">/</span>
                          <span>{r.post.handle}</span>
                          <span aria-hidden="true">/</span>
                          <span
                            className="inline-flex items-center gap-1"
                            style={{ color: r.status === "open" ? text : muted }}
                          >
                            {r.status === "open" ? (
                              <AlertCircle size={12} aria-hidden="true" />
                            ) : (
                              <Check size={12} aria-hidden="true" />
                            )}
                            {r.status === "open" ? "Open" : "Resolved"}
                          </span>
                          {r.reporters.length > 1 ? (
                            <span style={{ fontVariantNumeric: "tabular-nums" }}>
                              {r.reporters.length} reporters
                            </span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section
          aria-label="Report detail"
          onKeyDown={(e) => {
            if (e.key === "Escape" && confirm) setConfirm(null);
          }}
        >
          {!selected ? (
            <div
              className="rounded-md border px-6 py-12 text-center"
              style={{ borderColor: HAIRLINE, backgroundColor: PANEL }}
            >
              <h2 className="text-lg" style={{ fontFamily: brand.fontHeading }}>
                Nothing selected
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6" style={{ color: muted }}>
                Pick a report from the list to read the post, the reason given and the reporter.
              </p>
            </div>
          ) : (
            <article
              key={selected.ref}
              className="vq-in rounded-md border"
              style={{ borderColor: HAIRLINE, backgroundColor: PANEL }}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 px-6 pt-6">
                <div>
                  <h2
                    className="text-[22px] leading-tight"
                    style={{ fontFamily: brand.fontHeading }}
                  >
                    {selected.reason}
                  </h2>
                  <p
                    className="mt-1 text-[13px]"
                    style={{ color: accent, fontVariantNumeric: "tabular-nums" }}
                  >
                    {selected.ref}
                  </p>
                </div>
                <Badge
                  style={{
                    backgroundColor: "transparent",
                    border: "1px solid " + HAIRLINE,
                    color: text,
                  }}
                >
                  {selected.status === "open"
                    ? "Open, waiting " + selected.age.toLowerCase()
                    : "Resolved"}
                </Badge>
              </div>

              <div className="mt-5 px-6">
                <div className="h-px w-10" style={{ backgroundColor: accent }} />
                <h3
                  className="mt-5 text-[11px] uppercase tracking-[0.16em]"
                  style={{ color: muted }}
                >
                  Reported post
                </h3>
                <div
                  className="mt-3 rounded-md border p-5"
                  style={{ borderColor: HAIRLINE, backgroundColor: RAISED }}
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={selected.post.author} />
                    <div className="min-w-0">
                      <p className="truncate text-sm">{selected.post.author}</p>
                      <p className="truncate text-xs" style={{ color: muted }}>
                        {selected.post.handle} / {selected.post.posted}
                      </p>
                    </div>
                    {suspended.includes(selected.post.handle) ? (
                      <Badge
                        className="ml-auto"
                        style={{
                          backgroundColor: "transparent",
                          border: "1px solid " + HAIRLINE,
                          color: accent,
                        }}
                      >
                        Suspended
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-4 text-[15px] leading-7">{selected.post.content}</p>
                  <p
                    className="mt-4 text-xs"
                    style={{ color: muted, fontVariantNumeric: "tabular-nums" }}
                  >
                    {selected.post.likes} likes / {selected.post.replies} replies
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      className={focus}
                      style={{ ...ring, color: text }}
                      onClick={() => navigate("post-detail")}
                    >
                      Open post
                    </Button>
                    <Button
                      variant="ghost"
                      className={focus}
                      style={{ ...ring, color: text }}
                      onClick={() => navigate("profile")}
                    >
                      View profile
                    </Button>
                  </div>
                </div>
              </div>

              <div className="mt-6 px-6">
                <h3 className="text-[11px] uppercase tracking-[0.16em]" style={{ color: muted }}>
                  Reported by{" "}
                  {selected.reporters.length > 1
                    ? selected.reporters.length + " members"
                    : "1 member"}
                </h3>
                <ul className="mt-3 space-y-3">
                  {selected.reporters.map((p) => (
                    <li
                      key={p.u}
                      className="rounded-md border px-4 py-3"
                      style={{ borderColor: HAIRLINE_SOFT }}
                    >
                      <p className="text-sm">{p.u}</p>
                      <p className="mt-1 text-sm leading-6" style={{ color: muted }}>
                        {p.note}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 border-t px-6 py-5" style={{ borderColor: HAIRLINE }}>
                {selected.status === "resolved" ? (
                  <div>
                    <p className="flex items-center gap-2 text-sm">
                      <Check size={14} aria-hidden="true" style={{ color: accent }} />
                      {selected.outcome}
                    </p>
                    <p className="mt-2 text-xs" style={{ color: muted }}>
                      Reviewed by {selected.resolvedBy}, {selected.resolvedAt}. A resolved report is
                      closed to further action.
                    </p>
                  </div>
                ) : confirm === "remove" ? (
                  <div className="vq-in">
                    <h3 className="text-lg" style={{ fontFamily: brand.fontHeading }}>
                      Remove this post?
                    </h3>
                    <p className="mt-2 text-sm leading-6" style={{ color: muted }}>
                      It stops showing on {selected.post.handle}'s profile, in home feeds and on
                      explore, and {selected.ref} is marked resolved. The account stays open unless
                      you suspend it.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Button
                        className={focus}
                        style={{ ...ring, backgroundColor: accent, color: brand.backgroundColor }}
                        onClick={removePost}
                      >
                        Remove post
                      </Button>
                      <Button
                        variant="ghost"
                        className={focus}
                        style={{ ...ring, color: text }}
                        onClick={() => setConfirm(null)}
                      >
                        Keep post
                      </Button>
                    </div>
                  </div>
                ) : confirm === "suspend" ? (
                  <div className="vq-in">
                    <h3 className="text-lg" style={{ fontFamily: brand.fontHeading }}>
                      Suspend {selected.post.handle}?
                    </h3>
                    <p className="mt-2 text-sm leading-6" style={{ color: muted }}>
                      Every active session ends straight away. They cannot sign in or post until the
                      suspension is lifted. Their existing posts stay up unless you remove them.
                    </p>
                    <div className="mt-4 max-w-xs">
                      <Label htmlFor="suspend-length">Suspension length</Label>
                      <Select
                        id="suspend-length"
                        value={length}
                        onChange={(e) => setLength(e.target.value)}
                        className={"mt-2 " + focus}
                        style={{
                          ...ring,
                          backgroundColor: RAISED,
                          borderColor: HAIRLINE,
                          color: text,
                        }}
                      >
                        {LENGTHS.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Button
                        className={focus}
                        style={{ ...ring, backgroundColor: accent, color: brand.backgroundColor }}
                        onClick={suspendAccount}
                      >
                        Suspend account
                      </Button>
                      <Button
                        variant="ghost"
                        className={focus}
                        style={{ ...ring, color: text }}
                        onClick={() => setConfirm(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      className={focus}
                      style={{ ...ring, backgroundColor: accent, color: brand.backgroundColor }}
                      onClick={() => setConfirm("remove")}
                    >
                      <Trash size={14} aria-hidden="true" /> Remove post
                    </Button>
                    {suspended.includes(selected.post.handle) ? (
                      <p className="text-sm" style={{ color: muted }}>
                        Account already suspended.
                      </p>
                    ) : (
                      <Button
                        variant="outline"
                        className={focus}
                        style={{
                          ...ring,
                          backgroundColor: "transparent",
                          borderColor: HAIRLINE,
                          color: text,
                        }}
                        onClick={() => setConfirm("suspend")}
                      >
                        Suspend account
                      </Button>
                    )}
                    <p className="basis-full text-xs" style={{ color: muted }}>
                      Both actions are recorded against {VIEWER.display_name}.
                    </p>
                  </div>
                )}
              </div>
            </article>
          )}
        </section>
      </div>
    </div>
  );
}
