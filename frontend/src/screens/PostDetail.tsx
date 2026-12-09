// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataForm } from "@/blocks";
import { api } from "@/api/client";

const { Button, Textarea, Label, Badge, Avatar, Empty } = UI;

const { Plus, Check, Bell, Trash, Edit, ArrowLeft, AlertCircle, CheckCircle, MoreHorizontal } =
  Icons;

const LIMIT = 500;
const REPLY_LIMIT = 300;

// Readable clock time for a freshly posted reply's `createdAt` (AC-038).
function formatReplyTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Just now";
  return d.toLocaleString([], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const POST = {
  id: "p_4821",
  author: { name: "Søren Vestergaard", username: "sorenv" },
  content:
    "Spent the morning rewriting a paragraph I had already rewritten twice. The third version is shorter than the first and says more. Editing is not tidying up. It is thinking in public with the mess taken out.",
  created_at: "6 December 2026 at 09:14",
  relative: "2 days ago",
};

const VIEWER = { name: "Maren Søholt", username: "maren" };

const INITIAL_REPLIES = [
  {
    id: "r_9012",
    name: "Linnea Ohlsson",
    username: "linneao",
    when: "6 Dec, 10:02",
    content:
      "“With the mess taken out” is doing a lot of work in that sentence. My drafts are mostly mess and a deadline.",
  },
  {
    id: "r_9015",
    name: "Marcus Bell",
    username: "mbell",
    when: "6 Dec, 11:48",
    content:
      "The third version is always the one I should have written first. Never the first one, though. That one has to exist.",
  },
  {
    id: "r_9021",
    name: "Maren Søholt",
    username: "maren",
    when: "7 Dec, 08:20",
    content: "Keeping this for the next time I argue with an opening paragraph at midnight.",
  },
  {
    id: "r_9028",
    name: "Ife Adeyemi",
    username: "ifeadeyemi",
    when: "7 Dec, 19:35",
    content:
      "Do you keep the earlier versions? I delete mine and then want them back a week later, every time.",
  },
  {
    id: "r_9033",
    name: "Søren Vestergaard",
    username: "sorenv",
    when: "8 Dec, 07:11",
    content:
      "I keep all of them in one file. The week-later regret is real and I have stopped fighting it.",
  },
  {
    id: "r_9040",
    name: "Jonas Krall",
    username: "jkrall",
    when: "8 Dec, 09:26",
    content:
      "Counterpoint: the first draft has the energy and the third one has the grammar. Some days I would take the energy.",
  },
];

const MODES = [
  { key: "author", label: "Author" },
  { key: "member", label: "Member" },
  { key: "visitor", label: "Visitor" },
];

const REPORT_FIELDS = [
  {
    key: "reason",
    label: "Why are you reporting this post?",
    type: "select",
    required: true,
    options: [
      "Spam or a scam",
      "Harassment of a member",
      "Hate speech",
      "Threat or self-harm",
      "Something else",
    ],
  },
  {
    key: "detail",
    label: "Anything the moderator should know (optional)",
    type: "textarea",
    placeholder: "Add context in a sentence or two",
  },
];

const tint = (hex, alpha) => {
  const n = parseInt(String(hex).replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};

export default function Screen() {
  const navigate = useNavigate();
  const line = tint(brand.primaryColor, 0.11);
  const surface = tint(brand.primaryColor, 0.035);
  const accentSoft = tint(brand.accentColor, 0.16);

  const [mode, setMode] = React.useState("member");
  const [content, setContent] = React.useState(POST.content);
  const [isEdited, setIsEdited] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(POST.content);
  const [editError, setEditError] = React.useState("");
  const [confirmPost, setConfirmPost] = React.useState(false);
  const [deleted, setDeleted] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState("");
  const [liked, setLiked] = React.useState(false);
  const [likes, setLikes] = React.useState(34);
  const [likeError, setLikeError] = React.useState("");
  const [likeBusy, setLikeBusy] = React.useState(false);
  const [replies, setReplies] = React.useState(INITIAL_REPLIES);
  const [reply, setReply] = React.useState("");
  const [replyError, setReplyError] = React.useState("");
  const [confirmReply, setConfirmReply] = React.useState(null);
  const [replyDeleteError, setReplyDeleteError] = React.useState("");
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [reporting, setReporting] = React.useState(false);
  const [reported, setReported] = React.useState(false);
  const [reportError, setReportError] = React.useState("");
  const [prompt, setPrompt] = React.useState("");

  const isAuthor = mode === "author";
  const isVisitor = mode === "visitor";
  const me = isVisitor ? null : isAuthor ? POST.author.username : VIEWER.username;

  const switchMode = (key) => {
    setMode(key);
    setMenuOpen(false);
    setEditing(false);
    setConfirmPost(false);
    setReporting(false);
    setConfirmReply(null);
    setPrompt("");
  };

  const askSignIn = (what) => setPrompt(what);

  const deletePost = () => {
    setConfirmPost(false);
    (async () => {
      const { error: apiError } = await api.DELETE("/posts/{post_id}", {
        params: { path: { post_id: POST.id } },
      });
      if (apiError) {
        setDeleteError(apiError.detail || "Something went wrong. Try again.");
        return;
      }
      setDeleteError("");
      setDeleted(true);
    })();
  };

  const saveEdit = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return setEditError("A post needs some text. Write a thought, then save it.");
    if (text.length > LIMIT)
      return setEditError(
        `You are ${text.length - LIMIT} characters over the ${LIMIT} limit. Trim it, then save.`,
      );
    (async () => {
      const { data, error: apiError } = await api.PATCH("/posts/{post_id}", {
        params: { path: { post_id: POST.id } },
        body: { text },
      });
      if (apiError || !data) {
        setEditError((apiError && apiError.detail) || "Something went wrong. Try again.");
        return;
      }
      setContent(data.content);
      setIsEdited(data.edited);
      setEditing(false);
      setEditError("");
    })();
  };

  const toggleLike = () => {
    if (isVisitor) return askSignIn("like this post");
    if (likeBusy) return;
    setLikeBusy(true);
    const wasLiked = liked;
    (async () => {
      const call = wasLiked
        ? api.DELETE("/posts/{post_id}/like", { params: { path: { post_id: POST.id } } })
        : api.POST("/posts/{post_id}/like", { params: { path: { post_id: POST.id } } });
      const { data, error: apiError } = await call;
      setLikeBusy(false);
      if (apiError || !data) {
        setLikeError((apiError && apiError.detail) || "Something went wrong. Try again.");
        return;
      }
      setLikeError("");
      setLiked(data.likedByMe);
      setLikes(data.likeCount);
    })();
  };

  const deleteReply = (replyId) => {
    (async () => {
      const { error: apiError } = await api.DELETE("/replies/{reply_id}", {
        params: { path: { reply_id: replyId } },
      });
      if (apiError) {
        setReplyDeleteError(apiError.detail || "Something went wrong. Try again.");
        return;
      }
      setReplyDeleteError("");
      setReplies((current) => current.filter((x) => x.id !== replyId));
      setConfirmReply(null);
    })();
  };

  const sendReply = (e) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text) return setReplyError("Write something before you post the reply.");
    if (text.length > REPLY_LIMIT)
      return setReplyError(
        `Your reply is ${text.length - REPLY_LIMIT} characters over the ${REPLY_LIMIT} limit.`,
      );
    (async () => {
      const { data, error: apiError } = await api.POST("/posts/{post_id}/replies", {
        params: { path: { post_id: POST.id } },
        body: { text },
      });
      if (apiError || !data) {
        setReplyError((apiError && apiError.detail) || "Something went wrong. Try again.");
        return;
      }
      const who = isAuthor ? POST.author : VIEWER;
      setReplies([
        ...replies,
        {
          id: data.id,
          name: who.name,
          username: data.username,
          when: formatReplyTime(data.createdAt),
          content: data.content,
          fresh: true,
        },
      ]);
      setReply("");
      setReplyError("");
    })();
  };

  const submitReport = async (values) => {
    const reason = values.detail ? `${values.reason} — ${values.detail}` : values.reason;
    const { error: apiError } = await api.POST("/posts/{post_id}/report", {
      params: { path: { post_id: POST.id } },
      body: { reason: reason || undefined },
    });
    if (apiError) {
      setReportError(apiError.detail || "Something went wrong. Try again.");
      return;
    }
    setReportError("");
    setReported(true);
  };

  const css = `
.velvet :focus-visible{outline:2px solid ${brand.accentColor};outline-offset:2px;border-radius:4px}
@keyframes velvetIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.velvet-in{animation:velvetIn .24s ease-out}
.velvet-row{transition:background-color .15s ease}
@media (prefers-reduced-motion:reduce){.velvet-in{animation:none}}`;

  const Label2 = ({ children }) => (
    <span className="text-[11px] uppercase tracking-[0.16em]" style={{ color: brand.neutralColor }}>
      {children}
    </span>
  );

  const Counter = ({ value, limit = LIMIT }) => {
    const left = limit - value.length;
    return (
      <span
        className="text-xs"
        style={{
          fontVariantNumeric: "tabular-nums",
          color: left < 0 ? brand.primaryColor : brand.neutralColor,
        }}
      >
        {left < 0 ? `${-left} over the limit` : `${left} characters left`}
      </span>
    );
  };

  const Notice = ({ children }) => (
    <p
      className="velvet-in mt-3 flex items-start gap-2 border-l px-3 py-2 text-sm"
      style={{
        borderColor: brand.accentColor,
        backgroundColor: accentSoft,
        color: brand.primaryColor,
      }}
    >
      <AlertCircle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );

  const panel = {
    backgroundColor: surface,
    border: `1px solid ${line}`,
    borderRadius: brand.radius,
  };

  return (
    <div
      className="velvet min-h-full"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
      }}
    >
      <style>{css}</style>
      <div className="mx-auto w-full max-w-3xl px-5 py-8 md:px-8 md:py-12">
        <Button
          variant="ghost"
          onClick={() => navigate("feed")}
          className="gap-2 px-2 py-2 text-sm"
          style={{ color: brand.neutralColor }}
        >
          <ArrowLeft size={15} aria-hidden="true" /> Back to explore
        </Button>

        <header className="mt-5 flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <h1
              className="text-[30px] leading-tight md:text-[34px]"
              style={{ fontFamily: brand.fontHeading }}
            >
              Post by {POST.author.name}
            </h1>
            <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
              <button className="underline underline-offset-4" onClick={() => navigate("profile")}>
                @{POST.author.username}
              </button>
              <span>, {POST.created_at}</span>
              {isEdited ? <Badge className="ml-3 align-middle">Edited</Badge> : null}
            </p>
          </div>
          <div role="group" aria-label="Preview this page as" className="flex items-center gap-2">
            <Label2>Preview as</Label2>
            <div
              className="flex overflow-hidden"
              style={{ border: `1px solid ${line}`, borderRadius: brand.radius }}
            >
              {MODES.map((m) => (
                <button
                  key={m.key}
                  onClick={() => switchMode(m.key)}
                  aria-pressed={mode === m.key}
                  className="px-3 py-2.5 text-xs"
                  style={{
                    backgroundColor: mode === m.key ? accentSoft : "transparent",
                    color: mode === m.key ? brand.primaryColor : brand.neutralColor,
                  }}
                >
                  {mode === m.key ? (
                    <Check size={12} aria-hidden="true" className="mr-1 inline align-[-1px]" />
                  ) : null}
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="my-8 h-px" style={{ backgroundColor: brand.accentColor, opacity: 0.5 }} />

        {deleted ? (
          <Empty
            title="You deleted this post"
            description="It is gone from your profile, from the home feeds of everyone who follows you, and from explore. The six replies went with it."
            action={
              <Button
                onClick={() => navigate("feed")}
                style={{ backgroundColor: brand.accentColor, color: brand.backgroundColor }}
              >
                Back to explore
              </Button>
            }
          />
        ) : (
          <>
            <article style={panel} className="p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar name={POST.author.name} />
                  <div>
                    <button
                      className="block text-left text-[15px]"
                      onClick={() => navigate("profile")}
                      style={{ fontFamily: brand.fontHeading }}
                    >
                      {POST.author.name}
                    </button>
                    <span className="text-xs" style={{ color: brand.neutralColor }}>
                      @{POST.author.username}, {POST.relative}
                    </span>
                  </div>
                </div>

                <div
                  className="relative"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setMenuOpen(false);
                  }}
                >
                  <Button
                    variant="ghost"
                    aria-label="Post actions"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="px-2 py-2"
                  >
                    <MoreHorizontal size={18} aria-hidden="true" />
                  </Button>
                  {menuOpen ? (
                    <div
                      className="velvet-in absolute right-0 z-10 mt-1 w-64 p-1 shadow-lg"
                      style={{ ...panel, backgroundColor: brand.backgroundColor }}
                    >
                      {isAuthor ? (
                        <>
                          <button
                            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm velvet-row hover:bg-white/5"
                            onClick={() => {
                              setMenuOpen(false);
                              setDraft(content);
                              setEditError("");
                              setEditing(true);
                            }}
                          >
                            <Edit size={15} aria-hidden="true" /> Edit this post
                          </button>
                          <button
                            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm velvet-row hover:bg-white/5"
                            onClick={() => {
                              setMenuOpen(false);
                              setConfirmPost(true);
                            }}
                          >
                            <Trash size={15} aria-hidden="true" /> Delete this post
                          </button>
                        </>
                      ) : reported ? (
                        <p className="px-3 py-2.5 text-sm" style={{ color: brand.neutralColor }}>
                          You reported this post on 8 December. A moderator has it in the queue.
                        </p>
                      ) : (
                        <>
                          <button
                            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm velvet-row hover:bg-white/5"
                            onClick={() => {
                              setMenuOpen(false);
                              if (isVisitor) askSignIn("report this post");
                              else setReporting(true);
                            }}
                          >
                            <AlertCircle size={15} aria-hidden="true" /> Report this post
                          </button>
                          <p
                            className="px-3 pb-2 pt-1 text-xs"
                            style={{ color: brand.neutralColor }}
                          >
                            Only @{POST.author.username} can edit or delete it.
                          </p>
                        </>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>

              {editing ? (
                <form onSubmit={saveEdit} className="velvet-in mt-6">
                  <Label htmlFor="edit-post">Edit your post</Label>
                  <Textarea
                    id="edit-post"
                    rows={5}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="mt-2 w-full"
                    style={{
                      backgroundColor: brand.backgroundColor,
                      border: `1px solid ${line}`,
                      color: brand.primaryColor,
                      borderRadius: brand.radius,
                    }}
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <Counter value={draft} />
                    <span className="flex gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          setEditing(false);
                          setEditError("");
                        }}
                        style={{
                          border: `1px solid ${line}`,
                          color: brand.primaryColor,
                          backgroundColor: "transparent",
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        style={{ backgroundColor: brand.accentColor, color: brand.backgroundColor }}
                      >
                        Save changes
                      </Button>
                    </span>
                  </div>
                  {editError ? <Notice>{editError}</Notice> : null}
                </form>
              ) : (
                <blockquote
                  className="mt-6 border-l pl-5 md:pl-6"
                  style={{ borderColor: brand.accentColor }}
                >
                  <p
                    className="text-[21px] leading-[1.55] md:text-[23px]"
                    style={{ fontFamily: brand.fontHeading }}
                  >
                    {content}
                  </p>
                </blockquote>
              )}

              {confirmPost ? (
                <div
                  role="alertdialog"
                  aria-label="Confirm deleting this post"
                  className="velvet-in mt-6 flex flex-wrap items-center justify-between gap-3 p-4"
                  style={{ border: `1px solid ${brand.accentColor}`, borderRadius: brand.radius }}
                >
                  <p className="text-sm">
                    Delete this post and its replies? It cannot be brought back.
                  </p>
                  <span className="flex gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setConfirmPost(false)}
                      style={{
                        border: `1px solid ${line}`,
                        color: brand.primaryColor,
                        backgroundColor: "transparent",
                      }}
                    >
                      Keep the post
                    </Button>
                    <Button
                      onClick={deletePost}
                      style={{ backgroundColor: brand.accentColor, color: brand.backgroundColor }}
                    >
                      Delete post
                    </Button>
                  </span>
                </div>
              ) : null}

              {deleteError ? <Notice>{deleteError}</Notice> : null}

              <div
                className="mt-7 flex flex-wrap items-center gap-5"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                <Button
                  variant={liked ? "secondary" : "ghost"}
                  onClick={toggleLike}
                  disabled={likeBusy}
                  aria-pressed={!isVisitor && liked}
                  className="gap-2"
                  style={{
                    border: `1px solid ${liked ? brand.accentColor : line}`,
                    backgroundColor: liked ? accentSoft : "transparent",
                    color: brand.primaryColor,
                  }}
                >
                  {liked ? (
                    <CheckCircle size={15} aria-hidden="true" />
                  ) : (
                    <Plus size={15} aria-hidden="true" />
                  )}
                  {liked ? "Liked" : "Like"}
                </Button>
                <p className="text-sm" style={{ color: brand.neutralColor }}>
                  <span className="text-base" style={{ color: brand.accentColor }}>
                    {likes}
                  </span>{" "}
                  likes
                </p>
                <p className="text-sm" style={{ color: brand.neutralColor }}>
                  <span className="text-base" style={{ color: brand.accentColor }}>
                    {replies.length}
                  </span>{" "}
                  replies
                </p>
              </div>

              {likeError ? <Notice>{likeError}</Notice> : null}

              {prompt ? (
                <div
                  className="velvet-in mt-6 flex flex-wrap items-center justify-between gap-3 p-4"
                  style={{ border: `1px solid ${line}`, borderRadius: brand.radius }}
                >
                  <p className="text-sm">
                    Reading is open to everyone. To {prompt} you need an account.
                  </p>
                  <span className="flex gap-2">
                    <Button
                      variant="ghost"
                      onClick={() => setPrompt("")}
                      style={{ color: brand.neutralColor }}
                    >
                      Keep reading
                    </Button>
                    <Button
                      onClick={() => navigate("sign-in")}
                      style={{ backgroundColor: brand.accentColor, color: brand.backgroundColor }}
                    >
                      Sign in or join
                    </Button>
                  </span>
                </div>
              ) : null}

              {reporting && !isVisitor ? (
                <section
                  className="velvet-in mt-6 p-5"
                  style={{ border: `1px solid ${line}`, borderRadius: brand.radius }}
                  aria-label="Report this post"
                >
                  <h2 className="text-lg" style={{ fontFamily: brand.fontHeading }}>
                    Report this post
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: brand.neutralColor }}>
                    Your report goes to the moderators with your username attached.{" "}
                    {POST.author.name} is not told who reported.
                  </p>
                  <div className="mt-4">
                    {reported ? (
                      <p role="status" className="text-sm" style={{ color: brand.neutralColor }}>
                        Report sent. A moderator will look at it and you can keep reading in the
                        meantime.
                      </p>
                    ) : (
                      <DataForm
                        fields={REPORT_FIELDS}
                        submitLabel="Send report"
                        successMessage=""
                        onSubmit={submitReport}
                      />
                    )}
                  </div>
                  {reportError ? <Notice>{reportError}</Notice> : null}
                  <div className="mt-3">
                    <Button
                      variant="ghost"
                      onClick={() => setReporting(false)}
                      style={{ color: brand.neutralColor }}
                    >
                      Close
                    </Button>
                  </div>
                </section>
              ) : null}
            </article>

            <section className="mt-10" aria-label="Replies">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-[22px]" style={{ fontFamily: brand.fontHeading }}>
                  Replies
                </h2>
                <Label2>{replies.length} in this thread</Label2>
              </div>

              {isVisitor ? (
                <div
                  className="mt-5 flex flex-wrap items-center justify-between gap-3 p-5"
                  style={panel}
                >
                  <p className="text-sm" style={{ color: brand.neutralColor }}>
                    You are reading as a visitor. Members can reply in plain text, up to{" "}
                    {REPLY_LIMIT} characters.
                  </p>
                  <Button
                    onClick={() => navigate("sign-in")}
                    style={{ backgroundColor: brand.accentColor, color: brand.backgroundColor }}
                  >
                    Sign in to reply
                  </Button>
                </div>
              ) : (
                <form onSubmit={sendReply} className="mt-5 p-5" style={panel}>
                  <Label htmlFor="reply-text">Reply as @{me}</Label>
                  <Textarea
                    id="reply-text"
                    rows={3}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Say what you think, in plain text"
                    className="mt-2 w-full"
                    style={{
                      backgroundColor: brand.backgroundColor,
                      border: `1px solid ${line}`,
                      color: brand.primaryColor,
                      borderRadius: brand.radius,
                    }}
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <Counter value={reply} limit={REPLY_LIMIT} />
                    <Button
                      type="submit"
                      style={{ backgroundColor: brand.accentColor, color: brand.backgroundColor }}
                    >
                      Post reply
                    </Button>
                  </div>
                  {replyError ? <Notice>{replyError}</Notice> : null}
                </form>
              )}

              {replies.length === 0 ? (
                <div className="mt-6">
                  <Empty
                    title="No replies yet"
                    description={
                      isVisitor
                        ? "Nobody has answered this thought. Sign in and yours would be the first."
                        : "Nobody has answered this thought yet. Yours would be the first one under it."
                    }
                  />
                </div>
              ) : (
                <ol className="mt-6">
                  {replies.map((r, i) => {
                    const mine = me && r.username === me;
                    return (
                      <li
                        key={r.id}
                        className={"py-5 " + (r.fresh ? "velvet-in " : "")}
                        style={i ? { borderTop: `1px solid ${line}` } : undefined}
                      >
                        <div className="flex items-start gap-3">
                          <Avatar name={r.name} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline gap-x-2">
                              <button
                                className="text-[15px]"
                                style={{ fontFamily: brand.fontHeading }}
                                onClick={() => navigate("profile")}
                              >
                                {r.name}
                              </button>
                              <span className="text-xs" style={{ color: brand.neutralColor }}>
                                @{r.username}, {r.when}
                              </span>
                              {mine ? <Badge>Your reply</Badge> : null}
                            </div>
                            <p className="mt-2 text-[15px] leading-relaxed">{r.content}</p>
                            {mine && confirmReply !== r.id ? (
                              <Button
                                variant="ghost"
                                className="mt-2 gap-2 px-2 py-2 text-xs"
                                style={{ color: brand.neutralColor }}
                                onClick={() => setConfirmReply(r.id)}
                              >
                                <Trash size={14} aria-hidden="true" /> Delete reply
                              </Button>
                            ) : null}
                            {confirmReply === r.id ? (
                              <div
                                role="alertdialog"
                                aria-label="Confirm deleting this reply"
                                className="velvet-in mt-3 flex flex-wrap items-center justify-between gap-3 p-3"
                                style={{
                                  border: `1px solid ${brand.accentColor}`,
                                  borderRadius: brand.radius,
                                }}
                              >
                                <p className="text-sm">
                                  Delete your reply? It disappears from the thread for everyone.
                                </p>
                                <span className="flex gap-2">
                                  <Button
                                    variant="secondary"
                                    onClick={() => setConfirmReply(null)}
                                    style={{
                                      border: `1px solid ${line}`,
                                      color: brand.primaryColor,
                                      backgroundColor: "transparent",
                                    }}
                                  >
                                    Keep it
                                  </Button>
                                  <Button
                                    onClick={() => deleteReply(r.id)}
                                    style={{
                                      backgroundColor: brand.accentColor,
                                      color: brand.backgroundColor,
                                    }}
                                  >
                                    Delete reply
                                  </Button>
                                </span>
                              </div>
                            ) : null}
                            {confirmReply === r.id && replyDeleteError ? (
                              <Notice>{replyDeleteError}</Notice>
                            ) : null}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            <p className="mt-10 text-xs" style={{ color: brand.neutralColor }}>
              Counts last refreshed 4 minutes ago. Posts and replies here are plain text only, up to{" "}
              {LIMIT} characters.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
