// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const { Button, Textarea, Label, Avatar, Tabs, Empty } = UI;

const { X, Bell, Home, AlertCircle, CheckCircle } = Icons;

// Feed: compose a short thought, read the home (follow-based) or explore timeline.
// Serves US-007, US-013, US-014, US-010 only.

const CHAR_LIMIT = 500;
const PAGE = 5;
const HOME_PAGE_SIZE = 20;
const ME = { name: "Yashwanth Jami", handle: "yashj" };

const EXPLORE_POSTS = [
  {
    id: "x-5512",
    name: "Soren Vestergaard",
    handle: "sorenv",
    time: "3m",
    likes: 2,
    replies: 0,
    body: "Shipped it at 23:50 so it still counts as Monday.",
  },
  {
    id: "x-5509",
    name: "Nadia Boulaich",
    handle: "nadiab",
    time: "18m",
    likes: 31,
    replies: 5,
    body: "Every map of this city is wrong about the stairs.",
  },
  {
    id: "x-5501",
    name: "Marcus Oyelaran",
    handle: "moyelaran",
    time: "1h",
    likes: 164,
    replies: 28,
    body: "People say they want honest feedback. Most of the time what they want is accurate praise.",
  },
  {
    id: "x-5494",
    name: "Keiko Tanaka",
    handle: "keikot",
    time: "2h",
    likes: 72,
    replies: 4,
    body: "Three weeks of rain, then a morning so clear the mountains looked rendered.",
  },
  {
    id: "x-5488",
    name: "Ruth Albrecht",
    handle: "ralbrecht",
    time: "4h",
    likes: 18,
    replies: 6,
    edited: true,
    body: "I keep a list of sentences I wish I had written. It is up to 212.",
  },
  {
    id: "x-5477",
    name: "Dmitri Sokolov",
    handle: "dsokolov",
    time: "6h",
    likes: 9,
    replies: 1,
    body: "Repaired the bike light instead of buying one. Ninety minutes to save eleven euros. Worth it, apparently.",
  },
  {
    id: "x-5465",
    name: "Fatima El Amrani",
    handle: "fzelamrani",
    time: "21:40",
    likes: 210,
    replies: 33,
    body: "The quietest hour in a hospital is four in the morning and almost nobody writes about it.",
  },
  {
    id: "x-5460",
    name: "Liam Brennan",
    handle: "liambrennan",
    time: "18:30",
    likes: 47,
    replies: 12,
    body: "Started learning cello at 41. My neighbours have been remarkably generous about it.",
  },
];

// Readable clock time for a freshly published post's `createdAt` (AC-017).
function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function alpha(hex, a) {
  const h = String(hex).replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const n = parseInt(full, 16);
  return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
}

function PostRow({ post, t, isNew, onOpen, onReply }) {
  return (
    <li
      className={"grid gap-x-6 sm:grid-cols-[86px_1fr] border-t " + (isNew ? "vlv-enter" : "")}
      style={{ borderColor: t.hair }}
    >
      <p
        className="pt-6 text-xs uppercase tracking-[0.16em] sm:text-right"
        style={{ color: t.accent, fontVariantNumeric: "tabular-nums" }}
      >
        {post.time}
      </p>
      <article className="py-6 sm:border-l sm:pl-6" style={{ borderColor: t.hair }}>
        <div className="flex items-center gap-3">
          <Avatar name={post.name} className="h-8 w-8 shrink-0" />
          <div className="min-w-0">
            <h3
              className="truncate text-base"
              style={{ fontFamily: brand.fontHeading, color: t.text }}
            >
              {post.name}
            </h3>
            <p className="truncate text-sm" style={{ color: t.muted }}>
              @{post.handle}
            </p>
          </div>
          {post.edited ? (
            <span className="ml-auto text-xs" style={{ color: t.muted }}>
              Edited
            </span>
          ) : null}
        </div>

        <p className="mt-4 max-w-[62ch] text-[16px] leading-relaxed" style={{ color: t.text }}>
          {post.body}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="text-sm" style={{ color: t.muted, fontVariantNumeric: "tabular-nums" }}>
            {post.likes} likes
          </span>
          <span className="text-sm" style={{ color: t.muted, fontVariantNumeric: "tabular-nums" }}>
            {post.replies} replies
          </span>
          <span className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => onReply(post)}
              className="min-h-11 rounded-[6px] px-3 text-sm transition-colors"
              style={{ color: t.muted }}
              onMouseEnter={(e) => (e.currentTarget.style.color = t.text)}
              onMouseLeave={(e) => (e.currentTarget.style.color = t.muted)}
            >
              Reply
            </button>
            <button
              type="button"
              onClick={() => onOpen(post)}
              className="min-h-11 rounded-[6px] px-3 text-sm transition-colors"
              style={{ color: t.accent }}
            >
              Read thread
            </button>
          </span>
        </div>
      </article>
    </li>
  );
}

// AC-029: one home-feed post, newest first -- the API returns content, a timestamp and
// whether it was edited, with no author details, so the row shows only those.
function HomeRow({ post, t, isNew, onOpen, onReply }) {
  return (
    <li className={"border-t py-6 " + (isNew ? "vlv-enter" : "")} style={{ borderColor: t.hair }}>
      <div className="flex items-center justify-between gap-3">
        <p
          className="text-xs uppercase tracking-[0.16em]"
          style={{ color: t.accent, fontVariantNumeric: "tabular-nums" }}
        >
          {post.time}
        </p>
        {post.edited ? (
          <span className="text-xs" style={{ color: t.muted }}>
            Edited
          </span>
        ) : null}
      </div>
      <p className="mt-3 max-w-[62ch] text-[16px] leading-relaxed" style={{ color: t.text }}>
        {post.body}
      </p>
      <div className="mt-4 flex items-center gap-1">
        <button
          type="button"
          onClick={() => onReply(post)}
          className="min-h-11 rounded-[6px] px-3 text-sm transition-colors"
          style={{ color: t.muted }}
        >
          Reply
        </button>
        <button
          type="button"
          onClick={() => onOpen(post)}
          className="min-h-11 rounded-[6px] px-3 text-sm transition-colors"
          style={{ color: t.accent }}
        >
          Read thread
        </button>
      </div>
    </li>
  );
}

export default function Screen() {
  const navigate = useNavigate();
  const t = {
    text: brand.primaryColor,
    muted: brand.neutralColor,
    accent: brand.accentColor,
    hair: alpha(brand.primaryColor, 0.12),
    surface: alpha(brand.primaryColor, 0.035),
    raised: alpha(brand.primaryColor, 0.07),
  };

  const [tab, setTab] = React.useState("home");
  const [state, setState] = React.useState("ready");
  const [member, setMember] = React.useState(true);
  const [draft, setDraft] = React.useState("");
  const [error, setError] = React.useState("");
  const [mine, setMine] = React.useState([]);
  const [newId, setNewId] = React.useState(null);
  const [posted, setPosted] = React.useState(false);
  const [posting, setPosting] = React.useState(false);
  const [shown, setShown] = React.useState({ explore: PAGE });
  const [prompt, setPrompt] = React.useState(null);
  const area = React.useRef(null);
  const timer = React.useRef(null);

  // AC-029, AC-030, AC-031: the home feed itself, loaded from GET /feed/home --
  // the posts of the members `current` follows, newest first, 20 per page.
  const [homeStatus, setHomeStatus] = React.useState("loading");
  const [homePosts, setHomePosts] = React.useState([]);
  const [homePage, setHomePage] = React.useState(1);
  const [homeTotal, setHomeTotal] = React.useState(0);
  const [homeLoadingMore, setHomeLoadingMore] = React.useState(false);

  async function loadHomeFeed(page) {
    if (page === 1) setHomeStatus("loading");
    else setHomeLoadingMore(true);
    const { data, error: apiError } = await api.GET("/feed/home", {
      params: { query: { page, page_size: HOME_PAGE_SIZE } },
    });
    if (apiError || !data) {
      if (page === 1) setHomeStatus("error");
      setHomeLoadingMore(false);
      return;
    }
    setHomePosts((prev) => (page === 1 ? data.posts : prev.concat(data.posts)));
    setHomePage(data.page);
    setHomeTotal(data.total);
    setHomeLoadingMore(false);
    setHomeStatus("ready");
  }

  React.useEffect(() => {
    loadHomeFeed(1);
  }, []);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const left = CHAR_LIMIT - draft.length;
  const over = left < 0;
  const pct = Math.min(draft.length / CHAR_LIMIT, 1);
  const all = mine.concat(EXPLORE_POSTS);
  const visible = all.slice(0, shown.explore);
  const homeAll = mine.concat(
    homePosts.map((p) => ({
      id: p.id,
      time: formatTime(p.createdAt),
      body: p.content,
      edited: p.edited,
    })),
  );

  function publish(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) {
      // AC-019: an empty post is rejected before it ever reaches the API.
      setError("Write something first. An empty thought will not post.");
      setPosted(false);
      if (area.current) area.current.focus();
      return;
    }
    if (text.length > CHAR_LIMIT) {
      // AC-018: over the ~500 character limit, rejected before it reaches the API.
      setError(
        "You are " +
          (text.length - CHAR_LIMIT) +
          " characters over the 500 limit. Trim it, then post.",
      );
      setPosted(false);
      return;
    }
    setPosting(true);
    (async () => {
      const { data, error: apiError } = await api.POST("/posts", { body: { text } });
      setPosting(false);
      if (apiError || !data) {
        setError((apiError && apiError.detail) || "Something went wrong. Try again.");
        setPosted(false);
        return;
      }
      // AC-017: published, shown with the time it was created.
      setMine(
        [
          {
            id: data.id,
            name: ME.name,
            handle: ME.handle,
            time: formatTime(data.createdAt),
            likes: 0,
            replies: 0,
            body: data.content,
          },
        ].concat(mine),
      );
      setNewId(data.id);
      setDraft("");
      setError("");
      setPosted(true);
      setTab("home");
      setState("ready");
    })();
  }

  function refresh() {
    if (tab === "home") {
      loadHomeFeed(1);
      return;
    }
    setState("loading");
    timer.current = setTimeout(() => setState("ready"), 700);
  }

  function onReply(post) {
    if (member) navigate("post-detail");
    else setPrompt(post.name ? post.name.split(" ")[0] : "them");
  }

  const css =
    ".vlv *:focus-visible{outline:2px solid " +
    t.accent +
    ";outline-offset:2px;border-radius:6px}" +
    ".vlv textarea:focus{border-color:" +
    t.accent +
    "}" +
    "@keyframes vlvEnter{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}" +
    ".vlv-enter{animation:vlvEnter .32s ease-out}" +
    "@media (prefers-reduced-motion: reduce){.vlv-enter{animation:none}}";

  return (
    <div
      className="vlv min-h-full px-6 py-8"
      style={{ fontFamily: brand.fontBody, color: t.text, backgroundColor: brand.backgroundColor }}
    >
      <style>{css}</style>
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[34px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
              Feed
            </h1>
            <p className="mt-2 text-sm" style={{ color: t.muted }}>
              Short thoughts, newest first. Nothing else.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => navigate("notifications")}
            className="min-h-11 border bg-transparent"
            style={{ borderColor: t.hair, color: t.text }}
          >
            <Bell size={14} aria-hidden="true" /> Notifications
          </Button>
        </header>

        {member ? (
          <section
            className="mt-8 rounded-[6px] border p-6"
            style={{ borderColor: t.hair, backgroundColor: t.surface }}
          >
            <h2 className="sr-only">Write a thought</h2>
            <form onSubmit={publish}>
              <div className="flex items-center gap-3">
                <Avatar name={ME.name} className="h-9 w-9" />
                <div>
                  <p className="text-sm" style={{ color: t.text }}>
                    {ME.name}
                  </p>
                  <p className="text-xs" style={{ color: t.muted }}>
                    @{ME.handle}
                  </p>
                </div>
              </div>

              <Label
                htmlFor="thought"
                className="mt-5 block text-xs uppercase tracking-[0.16em]"
                style={{ color: t.muted }}
              >
                What are you thinking?
              </Label>
              <Textarea
                id="thought"
                ref={area}
                rows={3}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError("");
                  if (posted) setPosted(false);
                }}
                aria-describedby="thought-count thought-error"
                aria-invalid={over || !!error}
                placeholder="Plain text, up to 500 characters."
                className="mt-2 w-full resize-none border bg-transparent p-3 text-[16px] leading-relaxed"
                style={{
                  borderColor: over ? t.text : t.hair,
                  color: t.text,
                  borderRadius: brand.radius,
                }}
              />

              {error ? (
                <p
                  id="thought-error"
                  className="mt-3 flex items-start gap-2 rounded-[6px] border px-3 py-2 text-sm"
                  style={{ borderColor: t.hair, backgroundColor: t.raised, color: t.text }}
                >
                  <AlertCircle size={15} aria-hidden="true" className="mt-0.5 shrink-0" /> {error}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90" aria-hidden="true">
                    <circle cx="18" cy="18" r="15" fill="none" stroke={t.hair} strokeWidth="2" />
                    <circle
                      cx="18"
                      cy="18"
                      r="15"
                      fill="none"
                      stroke={over ? t.text : t.accent}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray={94.2}
                      strokeDashoffset={94.2 * (1 - pct)}
                    />
                  </svg>
                  <p
                    id="thought-count"
                    aria-live="polite"
                    className="text-sm"
                    style={{ color: over ? t.text : t.muted, fontVariantNumeric: "tabular-nums" }}
                  >
                    {over ? Math.abs(left) + " over the 500 limit" : left + " characters left"}
                  </p>
                </div>
                <Button
                  type="submit"
                  disabled={over || posting}
                  className="min-h-11 px-6"
                  style={{
                    backgroundColor: over ? t.raised : t.accent,
                    color: over ? t.muted : brand.backgroundColor,
                    borderRadius: brand.radius,
                  }}
                >
                  {posting ? "Posting…" : "Post thought"}
                </Button>
              </div>
            </form>

            {posted ? (
              <p
                className="vlv-enter mt-4 flex flex-wrap items-center gap-2 border-t pt-4 text-sm"
                style={{ borderColor: t.hair, color: t.muted }}
              >
                <CheckCircle size={15} aria-hidden="true" style={{ color: t.accent }} />
                Posted. It is on your profile too.
                <button
                  type="button"
                  className="min-h-11 px-2 underline"
                  style={{ color: t.accent }}
                  onClick={() => navigate("profile")}
                >
                  View on your profile
                </button>
              </p>
            ) : null}
          </section>
        ) : (
          <section
            className="mt-8 rounded-[6px] border p-6"
            style={{ borderColor: t.hair, backgroundColor: t.surface }}
          >
            <h2 className="text-xl" style={{ fontFamily: brand.fontHeading }}>
              Reading as a visitor
            </h2>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed" style={{ color: t.muted }}>
              Every post and reply here is public, so read as long as you like. An account lets you
              post, follow and reply.
            </p>
            <Button
              className="mt-5 min-h-11 px-6"
              onClick={() => navigate("sign-in")}
              style={{
                backgroundColor: t.accent,
                color: brand.backgroundColor,
                borderRadius: brand.radius,
              }}
            >
              Create an account
            </Button>
          </section>
        )}

        {prompt ? (
          <div
            role="status"
            className="vlv-enter mt-6 flex flex-wrap items-center gap-3 rounded-[6px] border px-4 py-3"
            style={{ borderColor: t.hair, backgroundColor: t.raised }}
          >
            <p className="text-sm" style={{ color: t.text }}>
              Sign in to reply to {prompt}.
            </p>
            <Button
              className="ml-auto min-h-11"
              onClick={() => navigate("sign-in")}
              style={{
                backgroundColor: t.accent,
                color: brand.backgroundColor,
                borderRadius: brand.radius,
              }}
            >
              Sign in
            </Button>
            <button
              type="button"
              aria-label="Dismiss the sign-in prompt"
              onClick={() => setPrompt(null)}
              className="flex h-11 w-11 items-center justify-center rounded-[6px]"
              style={{ color: t.muted }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <div className="mt-10">
          <Tabs
            tabs={[
              { key: "home", label: "Home" },
              { key: "explore", label: "Explore" },
            ]}
            active={tab}
            onChange={(k) => {
              setTab(k);
              setPrompt(null);
            }}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-xl" style={{ fontFamily: brand.fontHeading }}>
            {tab === "home" ? "People you follow" : "Recent across the site"}
          </h2>
          <p
            className="flex items-center gap-3 text-xs"
            style={{ color: t.muted, fontVariantNumeric: "tabular-nums" }}
          >
            <span>Updated 14:32</span>
            <button
              type="button"
              onClick={refresh}
              className="min-h-11 underline"
              style={{ color: t.accent }}
            >
              Refresh
            </button>
          </p>
        </div>

        <section className="mt-2">
          {tab === "home" ? (
            homeStatus === "loading" ? (
              <div aria-busy="true" className="space-y-px">
                <p className="sr-only">Loading your home feed.</p>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="border-t py-6" style={{ borderColor: t.hair }}>
                    <div
                      className="h-3 w-10 animate-pulse rounded-[6px]"
                      style={{ backgroundColor: t.raised }}
                    />
                    <div className="mt-3 space-y-3">
                      <div
                        className="h-4 w-full animate-pulse rounded-[6px]"
                        style={{ backgroundColor: t.surface }}
                      />
                      <div
                        className="h-4 w-2/3 animate-pulse rounded-[6px]"
                        style={{ backgroundColor: t.surface }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : homeStatus === "error" ? (
              <div
                className="rounded-[6px] border p-6"
                style={{ borderColor: t.hair, backgroundColor: t.surface }}
              >
                <h3
                  className="flex items-center gap-2 text-lg"
                  style={{ fontFamily: brand.fontHeading }}
                >
                  <AlertCircle size={16} aria-hidden="true" style={{ color: t.accent }} /> Your home
                  feed did not load
                </h3>
                <p className="mt-2 max-w-[60ch] text-sm leading-relaxed" style={{ color: t.muted }}>
                  The server did not answer in time. Anything you have typed above is still here.
                </p>
                <Button
                  className="mt-5 min-h-11"
                  onClick={() => loadHomeFeed(1)}
                  style={{
                    backgroundColor: t.accent,
                    color: brand.backgroundColor,
                    borderRadius: brand.radius,
                  }}
                >
                  Try again
                </Button>
              </div>
            ) : homeAll.length === 0 ? (
              <Empty
                title="Your home feed is quiet"
                description="You are not following anyone who has posted yet. The explore timeline is the fastest way to find people worth reading."
                action={
                  <Button
                    className="min-h-11"
                    onClick={() => setTab("explore")}
                    style={{
                      backgroundColor: t.accent,
                      color: brand.backgroundColor,
                      borderRadius: brand.radius,
                    }}
                  >
                    Browse explore
                  </Button>
                }
              />
            ) : (
              <>
                <ol className="list-none">
                  {homeAll.map((p) => (
                    <HomeRow
                      key={p.id}
                      post={p}
                      t={t}
                      isNew={p.id === newId}
                      onOpen={() => navigate("post-detail")}
                      onReply={onReply}
                    />
                  ))}
                </ol>
                <div className="border-t pt-6" style={{ borderColor: t.hair }}>
                  {homePosts.length < homeTotal ? (
                    <div className="flex flex-wrap items-center gap-4">
                      <Button
                        variant="secondary"
                        className="min-h-11 border bg-transparent px-5"
                        style={{ borderColor: t.hair, color: t.text }}
                        disabled={homeLoadingMore}
                        onClick={() => loadHomeFeed(homePage + 1)}
                      >
                        {homeLoadingMore ? "Loading…" : "Load older thoughts"}
                      </Button>
                      <p
                        className="text-sm"
                        style={{ color: t.muted, fontVariantNumeric: "tabular-nums" }}
                      >
                        Showing {homePosts.length} of {homeTotal}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm" style={{ color: t.muted }}>
                      That is everything from the people you follow.
                    </p>
                  )}
                </div>
              </>
            )
          ) : state === "loading" ? (
            <div aria-busy="true" className="space-y-px">
              <p className="sr-only">Loading the timeline.</p>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="grid gap-x-6 border-t py-6 sm:grid-cols-[86px_1fr]"
                  style={{ borderColor: t.hair }}
                >
                  <div
                    className="h-3 w-10 animate-pulse rounded-[6px] sm:ml-auto"
                    style={{ backgroundColor: t.raised }}
                  />
                  <div
                    className="mt-3 space-y-3 sm:mt-0 sm:border-l sm:pl-6"
                    style={{ borderColor: t.hair }}
                  >
                    <div
                      className="h-8 w-44 animate-pulse rounded-[6px]"
                      style={{ backgroundColor: t.raised }}
                    />
                    <div
                      className="h-4 w-full animate-pulse rounded-[6px]"
                      style={{ backgroundColor: t.surface }}
                    />
                    <div
                      className="h-4 w-2/3 animate-pulse rounded-[6px]"
                      style={{ backgroundColor: t.surface }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : state === "error" ? (
            <div
              className="rounded-[6px] border p-6"
              style={{ borderColor: t.hair, backgroundColor: t.surface }}
            >
              <h3
                className="flex items-center gap-2 text-lg"
                style={{ fontFamily: brand.fontHeading }}
              >
                <AlertCircle size={16} aria-hidden="true" style={{ color: t.accent }} /> The
                timeline did not load
              </h3>
              <p className="mt-2 max-w-[60ch] text-sm leading-relaxed" style={{ color: t.muted }}>
                The server did not answer in time. Anything you have typed above is still here.
              </p>
              <Button
                className="mt-5 min-h-11"
                onClick={refresh}
                style={{
                  backgroundColor: t.accent,
                  color: brand.backgroundColor,
                  borderRadius: brand.radius,
                }}
              >
                Try again
              </Button>
            </div>
          ) : state === "empty" ? (
            <Empty
              title="Nothing has been posted yet"
              description="When members start sharing thoughts, the newest ones land here within seconds."
              action={
                <Button
                  className="min-h-11"
                  onClick={() => {
                    setState("ready");
                    if (area.current) area.current.focus();
                  }}
                  style={{
                    backgroundColor: t.accent,
                    color: brand.backgroundColor,
                    borderRadius: brand.radius,
                  }}
                >
                  Write the first thought
                </Button>
              }
            />
          ) : (
            <>
              <ol className="list-none">
                {visible.map((p) => (
                  <PostRow
                    key={p.id}
                    post={p}
                    t={t}
                    isNew={p.id === newId}
                    onOpen={() => navigate("post-detail")}
                    onReply={onReply}
                  />
                ))}
              </ol>
              <div className="border-t pt-6" style={{ borderColor: t.hair }}>
                {shown.explore < all.length ? (
                  <div className="flex flex-wrap items-center gap-4">
                    <Button
                      variant="secondary"
                      className="min-h-11 border bg-transparent px-5"
                      style={{ borderColor: t.hair, color: t.text }}
                      onClick={() =>
                        setShown(Object.assign({}, shown, { explore: shown.explore + PAGE }))
                      }
                    >
                      Load older thoughts
                    </Button>
                    <p
                      className="text-sm"
                      style={{ color: t.muted, fontVariantNumeric: "tabular-nums" }}
                    >
                      Showing {visible.length} of {all.length}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm" style={{ color: t.muted }}>
                    That is everything from the last three days.
                  </p>
                )}
              </div>
            </>
          )}
        </section>

        <div
          className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 border-t pt-5 text-xs"
          style={{ borderColor: t.hair, color: t.muted }}
        >
          <span className="uppercase tracking-[0.16em]">Preview</span>
          <span className="flex items-center gap-1">
            {["ready", "loading", "empty", "error"].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  clearTimeout(timer.current);
                  setState(s);
                }}
                aria-pressed={state === s}
                className="min-h-11 rounded-[6px] px-3"
                style={{
                  color: state === s ? t.accent : t.muted,
                  backgroundColor: state === s ? t.surface : "transparent",
                }}
              >
                {s}
              </button>
            ))}
          </span>
          <span className="flex items-center gap-1">
            {[
              { k: true, l: "Member" },
              { k: false, l: "Visitor" },
            ].map((o) => (
              <button
                key={o.l}
                type="button"
                onClick={() => {
                  setMember(o.k);
                  setPrompt(null);
                }}
                aria-pressed={member === o.k}
                className="min-h-11 rounded-[6px] px-3"
                style={{
                  color: member === o.k ? t.accent : t.muted,
                  backgroundColor: member === o.k ? t.surface : "transparent",
                }}
              >
                {o.l}
              </button>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
