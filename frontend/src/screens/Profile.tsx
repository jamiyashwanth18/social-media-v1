// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataList } from "@/blocks";
import { api } from "@/api/client";
import { clearSessionToken } from "@/lib/api";

const { Button, Input, Textarea, Label, Checkbox, Avatar } = UI;

const { Check, Trash, Edit, Filter, AlertCircle, CheckCircle } = Icons;

// Profile -- public member profile, follow/unfollow, own-profile editing, sign out, account deletion.
const HAIRLINE = "rgba(255,255,255,0.11)";
const HAIRLINE_SOFT = "rgba(255,255,255,0.07)";
const SURFACE = "rgba(255,255,255,0.035)";
const SURFACE_HI = "rgba(255,255,255,0.07)";
const BIO_MAX = 160;

const ME = {
  username: "yash",
  display_name: "Yashwanth Jami",
  bio: "Writing down the half-thoughts before they leave. Product work by day, long walks by night.",
  email: "yashwanth.jami@quorq.ai",
  joined: "March 2024",
  followers: 214,
  following: 180,
  post_count: 3,
};

// AC-011, AC-012: the public profile shown when the preview is not "your profile" is
// loaded from GET /users/{username} and GET /users/{username}/posts, the same way for a
// signed-in member and a logged-out visitor. This demo profile's username stands in for
// whichever member's profile the app opens.
const MEMBER_USERNAME = "noorhaddad";

// AC-026, AC-027: POST /users/{id}/follow takes the member's id, which GET
// /users/{username} does not return. This stands in for that id until the profile is
// opened from a real member link that carries it, the same way MEMBER_USERNAME stands
// in for the username above.
const MEMBER_USER_ID = "member-noorhaddad";

const MY_POSTS = [
  {
    id: "p-114",
    content:
      "Spent the evening rewriting one paragraph four times. The fourth version was the first version with two commas taken out.",
    at: "7 Dec, 21:18",
    likes: 12,
    replies: 1,
    is_edited: false,
  },
  {
    id: "p-109",
    content:
      "Filter coffee in a Leeds kitchen is never quite the same as filter coffee in Chennai. I have decided the water is at fault and not me.",
    at: "5 Dec, 08:30",
    likes: 29,
    replies: 6,
    is_edited: false,
  },
  {
    id: "p-101",
    content:
      "Every decent idea I have had this year arrived while I was washing up. I am starting to suspect the dishes are doing the work.",
    at: "1 Dec, 22:47",
    likes: 54,
    replies: 9,
    is_edited: true,
  },
];

// Readable date for a post's `createdAt` timestamp from the API.
function formatPostDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Screen() {
  const navigate = useNavigate();
  const [view, setView] = React.useState("member");
  const [isFollowing, setIsFollowing] = React.useState(false);
  const [signInPrompt, setSignInPrompt] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [profile, setProfile] = React.useState({ display_name: ME.display_name, bio: ME.bio });
  const [form, setForm] = React.useState({ display_name: ME.display_name, bio: ME.bio });
  const [errors, setErrors] = React.useState({});
  const [saved, setSaved] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [ack, setAck] = React.useState(false);
  const [deleted, setDeleted] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [ownListState, setOwnListState] = React.useState("ready");

  // AC-011, AC-012: the public profile and its posts, loaded from the public endpoints.
  // No sign-in is required to fetch either, so the data is the same for a signed-in
  // member and a logged-out visitor.
  const [memberStatus, setMemberStatus] = React.useState("loading");
  const [memberProfile, setMemberProfile] = React.useState(null);
  const [memberPosts, setMemberPosts] = React.useState([]);
  const [memberPostsTotal, setMemberPostsTotal] = React.useState(0);
  const [memberFollowers, setMemberFollowers] = React.useState(0);

  const isOwn = view === "me";
  const signedIn = view !== "visitor";

  React.useEffect(() => {
    let cancelled = false;
    setMemberStatus("loading");
    (async () => {
      const [profileRes, postsRes] = await Promise.all([
        api.GET("/users/{username}", { params: { path: { username: MEMBER_USERNAME } } }),
        api.GET("/users/{username}/posts", { params: { path: { username: MEMBER_USERNAME } } }),
      ]);
      if (cancelled) return;
      if (profileRes.error || !profileRes.data || postsRes.error || !postsRes.data) {
        setMemberStatus("error");
        return;
      }
      setMemberProfile(profileRes.data);
      setMemberFollowers(profileRes.data.followersCount);
      setMemberPosts(postsRes.data.posts);
      setMemberPostsTotal(postsRes.data.total);
      setMemberStatus("ready");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (!isOwn) return undefined;
    setOwnListState("loading");
    const t = setTimeout(() => setOwnListState("ready"), 420);
    return () => clearTimeout(t);
  }, [view, isOwn]);

  const listState = isOwn ? ownListState : memberStatus;

  const person = isOwn
    ? { ...ME, display_name: profile.display_name, bio: profile.bio }
    : memberProfile
      ? {
          username: memberProfile.username,
          display_name: memberProfile.displayName,
          bio: memberProfile.bio,
          following: memberProfile.followingCount,
          post_count: memberPostsTotal,
        }
      : { username: MEMBER_USERNAME, display_name: "", bio: "", following: 0, post_count: 0 };
  const posts = isOwn ? MY_POSTS : memberPosts;
  const followers = isOwn ? ME.followers : memberFollowers;

  const items = isOwn
    ? posts.map((p) => ({
        id: p.id,
        title: p.content,
        subtitle: p.likes + " likes, " + p.replies + " replies",
        meta: p.at,
        badge: p.is_edited ? "Edited" : undefined,
      }))
    : posts.map((p) => ({
        id: p.id,
        title: p.content,
        meta: formatPostDate(p.createdAt),
      }));

  const focusStyle = { outlineColor: brand.accentColor };
  const focusCls =
    "focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

  const panel = {
    backgroundColor: SURFACE,
    borderColor: HAIRLINE,
    borderRadius: brand.radius,
    borderWidth: 1,
    borderStyle: "solid",
  };

  function openEditor() {
    setForm({ display_name: profile.display_name, bio: profile.bio });
    setErrors({});
    setSaved(false);
    setEditing(true);
  }

  // AC-015: saves the display name and bio through PATCH /account/profile. AC-016: a
  // bio over the allowed length is rejected and the member is told it is too long,
  // whether that is caught here or by the server.
  async function saveProfile(e) {
    e.preventDefault();
    const next = {};
    if (!form.display_name.trim())
      next.display_name = "Enter a display name. Your profile needs one to show.";
    if (form.bio.length > BIO_MAX)
      next.bio =
        "Your bio is " + form.bio.length + " characters. Trim it to " + BIO_MAX + " or fewer.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaved(false);
    const { data, error } = await api.PATCH("/account/profile", {
      body: { displayName: form.display_name.trim(), bio: form.bio.trim() },
    });
    if (error || !data) {
      setErrors({ bio: "Your bio is too long. Shorten it and save again." });
      return;
    }
    setProfile({ display_name: data.displayName, bio: data.bio });
    setEditing(false);
    setSaved(true);
  }

  // AC-008, AC-010, NFR-004, NFR-007: deletes the account and its data through DELETE
  // /account, then ends the session locally too so this device can no longer reach a
  // member-only page. Cancelling instead (the "Keep my account" button) never calls
  // this, so the account and its data stay unchanged.
  async function handleDeleteAccount() {
    if (!ack || deleting) return;
    setDeleting(true);
    setDeleteError(false);
    const { error } = await api.DELETE("/account");
    setDeleting(false);
    if (error) {
      setDeleteError(true);
      return;
    }
    clearSessionToken();
    setDeleted(true);
  }

  async function handleSignOut() {
    // AC-006, NFR-004: revoke the session on the server, then clear it locally so this
    // device can no longer reach a member-only page without signing in again.
    await api.POST("/auth/logout");
    clearSessionToken();
    navigate("sign-in");
  }

  // AC-026: follows the member through POST /users/{id}/follow, then reflects the
  // follow and the incremented follower count. AC-027: this is never reached on the
  // member's own profile, since the follow control does not render there (isOwn below).
  // AC-028: unfollows the member through DELETE /users/{id}/follow, then reflects the
  // unfollow and the decremented follower count.
  async function onFollowClick() {
    if (!signedIn) {
      setSignInPrompt(true);
      return;
    }
    if (isFollowing) {
      const { data, error } = await api.DELETE("/users/{user_id}/follow", {
        params: { path: { user_id: MEMBER_USER_ID } },
      });
      if (error || !data) return;
      setIsFollowing(false);
      setMemberFollowers((n) => n - 1);
      return;
    }
    const { data, error } = await api.POST("/users/{user_id}/follow", {
      params: { path: { user_id: MEMBER_USER_ID } },
    });
    if (error || !data) return;
    setIsFollowing(true);
    setMemberFollowers((n) => n + 1);
  }

  const css =
    "@keyframes velvetRise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}" +
    ".velvet-rise{animation:velvetRise .22s ease-out both}" +
    "@media (prefers-reduced-motion:reduce){.velvet-rise{animation:none}}";

  if (deleted) {
    return (
      <div
        className="mx-auto max-w-2xl px-4 py-16 sm:px-6"
        style={{ fontFamily: brand.fontBody, color: brand.primaryColor }}
      >
        <style>{css}</style>
        <div className="velvet-rise p-8" style={panel}>
          <CheckCircle
            className="h-6 w-6"
            aria-hidden="true"
            style={{ color: brand.accentColor }}
          />
          <h1 className="mt-4 text-3xl" style={{ fontFamily: brand.fontHeading }}>
            Your account is deleted
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed" style={{ color: brand.neutralColor }}>
            We removed @{ME.username}, your 3 posts, your replies, your likes and every follow in
            both directions. Your sessions on this device and any others have ended. Nothing here
            can be restored.
          </p>
          <Button
            className={"mt-8 min-h-[44px] px-5 font-medium " + focusCls}
            style={{
              backgroundColor: brand.accentColor,
              color: brand.backgroundColor,
              borderRadius: brand.radius,
              ...focusStyle,
            }}
            onClick={() => navigate("sign-in")}
          >
            Back to sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6"
      style={{ fontFamily: brand.fontBody, color: brand.primaryColor }}
    >
      <style>{css}</style>

      {/* preview switch */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <p
          className="text-[11px] uppercase tracking-[0.18em]"
          style={{ color: brand.neutralColor }}
        >
          Prototype preview
        </p>
        <div
          role="group"
          aria-label="Preview this profile as"
          className="inline-flex gap-1 p-1"
          style={{ border: "1px solid " + HAIRLINE_SOFT, borderRadius: brand.radius }}
        >
          {[
            { k: "me", l: "Your profile" },
            { k: "member", l: "Another member" },
            { k: "visitor", l: "Signed out" },
          ].map((o) => (
            <button
              key={o.k}
              type="button"
              aria-pressed={view === o.k}
              onClick={() => {
                setView(o.k);
                setEditing(false);
                setConfirming(false);
                setSignInPrompt(false);
                setSaved(false);
              }}
              className={"min-h-[36px] px-3 text-[13px] transition-colors " + focusCls}
              style={{
                borderRadius: brand.radius,
                backgroundColor: view === o.k ? SURFACE_HI : "transparent",
                color: view === o.k ? brand.primaryColor : brand.neutralColor,
                ...focusStyle,
              }}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>

      {!isOwn && memberStatus === "loading" && (
        <p className="mb-4 text-sm" style={{ color: brand.neutralColor }} aria-live="polite">
          Loading this profile…
        </p>
      )}
      {!isOwn && memberStatus === "error" && (
        <p className="mb-4 text-sm" style={{ color: brand.primaryColor }} role="alert">
          This profile could not be loaded. Try again shortly.
        </p>
      )}

      {/* profile header */}
      <section className="p-6 sm:p-8" style={panel} aria-labelledby="profile-name">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-5">
            <Avatar name={person.display_name} className="h-16 w-16 shrink-0" />
            <div className="min-w-0">
              <h1
                id="profile-name"
                className="text-[32px] leading-tight sm:text-[36px]"
                style={{ fontFamily: brand.fontHeading }}
              >
                {person.display_name}
              </h1>
              <p
                className="mt-1 text-sm"
                style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
              >
                @{person.username}
              </p>
              <p className="mt-5 max-w-[58ch] text-[15px] leading-relaxed">{person.bio}</p>
              {person.joined && (
                <p
                  className="mt-4 text-[11px] uppercase tracking-[0.16em]"
                  style={{ color: brand.neutralColor }}
                >
                  Member since {person.joined}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-2 sm:w-48">
            {isOwn ? (
              <Button
                onClick={openEditor}
                className={"min-h-[44px] w-full px-5 font-medium " + focusCls}
                style={{
                  backgroundColor: brand.accentColor,
                  color: brand.backgroundColor,
                  borderRadius: brand.radius,
                  ...focusStyle,
                }}
              >
                <Edit className="mr-2 h-4 w-4" aria-hidden="true" />
                Edit profile
              </Button>
            ) : (
              <Button
                onClick={onFollowClick}
                aria-pressed={signedIn ? isFollowing : undefined}
                className={"min-h-[44px] w-full px-5 font-medium transition-colors " + focusCls}
                style={
                  isFollowing && signedIn
                    ? {
                        backgroundColor: "transparent",
                        border: "1px solid " + HAIRLINE,
                        color: brand.primaryColor,
                        borderRadius: brand.radius,
                        ...focusStyle,
                      }
                    : {
                        backgroundColor: brand.accentColor,
                        color: brand.backgroundColor,
                        borderRadius: brand.radius,
                        ...focusStyle,
                      }
                }
              >
                {isFollowing && signedIn ? (
                  <>
                    <Check className="mr-2 h-4 w-4" aria-hidden="true" />
                    Following
                  </>
                ) : (
                  "Follow"
                )}
              </Button>
            )}
            {!isOwn && signedIn && isFollowing && (
              <p className="text-center text-xs" style={{ color: brand.neutralColor }}>
                Their posts appear in your feed
              </p>
            )}
          </div>
        </div>

        {/* counts */}
        <div
          className="mt-8 flex flex-wrap"
          style={{ borderTop: "1px solid " + HAIRLINE_SOFT, paddingTop: 24 }}
        >
          {[
            { v: followers, l: "Followers" },
            { v: person.following, l: "Following" },
            { v: person.post_count, l: "Posts" },
          ].map((c, i) => (
            <div
              key={c.l}
              className="pr-8 sm:pr-12"
              style={i > 0 ? { borderLeft: "1px solid " + HAIRLINE_SOFT, paddingLeft: 32 } : null}
            >
              <p
                className="text-2xl"
                style={{
                  fontFamily: brand.fontHeading,
                  color: brand.accentColor,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {c.v.toLocaleString("en-GB")}
              </p>
              <p
                className="mt-1 text-[11px] uppercase tracking-[0.16em]"
                style={{ color: brand.neutralColor }}
              >
                {c.l}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* sign-in gate for visitors */}
      {signInPrompt && !signedIn && (
        <div
          className="velvet-rise mt-4 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
          style={{ ...panel, backgroundColor: SURFACE_HI }}
          aria-live="polite"
        >
          <p className="text-[15px]">
            <AlertCircle
              className="mr-2 inline h-4 w-4 align-[-3px]"
              aria-hidden="true"
              style={{ color: brand.accentColor }}
            />
            Reading is open to everyone. To follow {person.display_name}, you need an account.
          </p>
          <div className="flex gap-2">
            <Button
              onClick={() => navigate("sign-in")}
              className={"min-h-[44px] px-5 font-medium " + focusCls}
              style={{
                backgroundColor: brand.accentColor,
                color: brand.backgroundColor,
                borderRadius: brand.radius,
                ...focusStyle,
              }}
            >
              Sign in or register
            </Button>
            <Button
              onClick={() => setSignInPrompt(false)}
              className={"min-h-[44px] px-4 " + focusCls}
              style={{
                backgroundColor: "transparent",
                border: "1px solid " + HAIRLINE,
                color: brand.neutralColor,
                borderRadius: brand.radius,
                ...focusStyle,
              }}
            >
              Keep reading
            </Button>
          </div>
        </div>
      )}

      {/* saved confirmation */}
      {isOwn && saved && !editing && (
        <p
          className="velvet-rise mt-4 text-sm"
          style={{ color: brand.accentColor }}
          aria-live="polite"
        >
          <CheckCircle className="mr-2 inline h-4 w-4 align-[-3px]" aria-hidden="true" />
          Profile updated. Anyone visiting @{ME.username} sees it now.
        </p>
      )}

      {/* edit profile */}
      {isOwn && editing && (
        <section
          className="velvet-rise mt-4 p-6 sm:p-8"
          style={{ ...panel, backgroundColor: SURFACE_HI }}
          aria-labelledby="edit-h"
        >
          <h2 id="edit-h" className="text-xl" style={{ fontFamily: brand.fontHeading }}>
            Edit your public details
          </h2>
          <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
            Your username @{ME.username} stays the same.
          </p>
          <form className="mt-6 max-w-xl space-y-6" onSubmit={saveProfile} noValidate>
            <div>
              <Label htmlFor="display_name" className="mb-2 block text-sm">
                Display name
              </Label>
              <Input
                id="display_name"
                value={form.display_name}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                aria-invalid={errors.display_name ? "true" : undefined}
                aria-describedby={errors.display_name ? "display_name-error" : undefined}
                className={"min-h-[44px] w-full " + focusCls}
                style={{
                  backgroundColor: "rgba(0,0,0,0.25)",
                  border: "1px solid " + (errors.display_name ? brand.primaryColor : HAIRLINE),
                  color: brand.primaryColor,
                  borderRadius: brand.radius,
                  ...focusStyle,
                }}
              />
              {errors.display_name && (
                <p
                  id="display_name-error"
                  className="mt-2 text-sm"
                  style={{ color: brand.primaryColor }}
                >
                  <AlertCircle className="mr-2 inline h-4 w-4 align-[-3px]" aria-hidden="true" />
                  {errors.display_name}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="bio" className="mb-2 block text-sm">
                Short bio
              </Label>
              <p className="mb-2 text-xs" style={{ color: brand.neutralColor }}>
                A line or two about you, up to {BIO_MAX} characters.
              </p>
              <Textarea
                id="bio"
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                aria-invalid={errors.bio ? "true" : undefined}
                aria-describedby="bio-count"
                className={"w-full " + focusCls}
                style={{
                  backgroundColor: "rgba(0,0,0,0.25)",
                  border: "1px solid " + (errors.bio ? brand.primaryColor : HAIRLINE),
                  color: brand.primaryColor,
                  borderRadius: brand.radius,
                  ...focusStyle,
                }}
              />
              <p
                id="bio-count"
                className="mt-2 text-xs"
                style={{
                  color: form.bio.length > BIO_MAX ? brand.primaryColor : brand.neutralColor,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {form.bio.length} of {BIO_MAX} characters used
              </p>
              {errors.bio && (
                <p className="mt-1 text-sm" style={{ color: brand.primaryColor }}>
                  <AlertCircle className="mr-2 inline h-4 w-4 align-[-3px]" aria-hidden="true" />
                  {errors.bio}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                className={"min-h-[44px] px-5 font-medium " + focusCls}
                style={{
                  backgroundColor: brand.accentColor,
                  color: brand.backgroundColor,
                  borderRadius: brand.radius,
                  ...focusStyle,
                }}
              >
                Save changes
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setErrors({});
                }}
                className={"min-h-[44px] px-5 " + focusCls}
                style={{
                  backgroundColor: "transparent",
                  border: "1px solid " + HAIRLINE,
                  color: brand.primaryColor,
                  borderRadius: brand.radius,
                  ...focusStyle,
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* posts + account */}
      <div className={"mt-10 grid gap-10 " + (isOwn ? "lg:grid-cols-[minmax(0,1fr)_300px]" : "")}>
        <section aria-labelledby="posts-h">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="posts-h" className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
              {isOwn ? "Your posts" : "Posts"}
            </h2>
            <p
              className="text-[11px] uppercase tracking-[0.16em]"
              style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
            >
              {listState === "loading" ? "Loading" : "Newest first"}
            </p>
          </div>
          <div className="mt-4" style={{ borderTop: "1px solid " + HAIRLINE_SOFT, paddingTop: 16 }}>
            <DataList
              items={items}
              layout="rows"
              state={listState === "ready" && items.length === 0 ? "empty" : listState}
              emptyText={
                isOwn
                  ? "You have not posted a thought yet. Write your first one from the feed."
                  : person.display_name +
                    " has not posted anything public yet. Follow along and it will show up here."
              }
              onItemClick={() => navigate("post-detail")}
            />
          </div>
          {!isOwn && listState === "ready" && items.length > 0 && (
            <p
              className="mt-4 text-sm"
              style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
            >
              Showing {items.length} of {memberPostsTotal} posts.
            </p>
          )}
        </section>

        {isOwn && (
          <aside aria-labelledby="account-h">
            <h2 id="account-h" className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
              Account
            </h2>
            <div className="mt-4 p-5" style={panel}>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt
                    className="text-[11px] uppercase tracking-[0.16em]"
                    style={{ color: brand.neutralColor }}
                  >
                    Email
                  </dt>
                  <dd className="mt-1 break-all">{ME.email}</dd>
                </div>
                <div>
                  <dt
                    className="text-[11px] uppercase tracking-[0.16em]"
                    style={{ color: brand.neutralColor }}
                  >
                    Username
                  </dt>
                  <dd className="mt-1" style={{ fontVariantNumeric: "tabular-nums" }}>
                    @{ME.username}
                  </dd>
                </div>
              </dl>
              <div className="my-5" style={{ borderTop: "1px solid " + HAIRLINE_SOFT }} />
              <Button
                onClick={handleSignOut}
                className={"min-h-[44px] w-full px-4 " + focusCls}
                style={{
                  backgroundColor: "transparent",
                  border: "1px solid " + HAIRLINE,
                  color: brand.primaryColor,
                  borderRadius: brand.radius,
                  ...focusStyle,
                }}
              >
                Sign out
              </Button>
              <p className="mt-2 text-xs" style={{ color: brand.neutralColor }}>
                Ends this session on this device.
              </p>
            </div>

            <div className="mt-4 p-5" style={panel}>
              <h3 className="text-base font-medium">Delete account</h3>
              {!confirming ? (
                <>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: brand.neutralColor }}>
                    Removes your profile, posts, replies, likes and follows for good.
                  </p>
                  <Button
                    onClick={() => {
                      setConfirming(true);
                      setAck(false);
                    }}
                    className={"mt-4 min-h-[44px] w-full px-4 " + focusCls}
                    style={{
                      backgroundColor: "transparent",
                      border: "1px solid " + HAIRLINE,
                      color: brand.primaryColor,
                      borderRadius: brand.radius,
                      ...focusStyle,
                    }}
                  >
                    <Trash className="mr-2 h-4 w-4" aria-hidden="true" />
                    Delete account
                  </Button>
                </>
              ) : (
                <div className="velvet-rise mt-3">
                  <p className="text-sm leading-relaxed">
                    This deletes @{ME.username}, 3 posts, every reply and like you left, and both
                    sides of your 394 follows. It cannot be undone.
                  </p>
                  <div className="mt-4 flex items-start gap-3">
                    <Checkbox
                      id="ack-delete"
                      checked={ack}
                      onChange={(e) => setAck(e.target.checked)}
                      className={"mt-1 " + focusCls}
                      style={{ accentColor: brand.accentColor, ...focusStyle }}
                    />
                    <Label htmlFor="ack-delete" className="text-sm leading-snug">
                      I understand my posts and data will be removed permanently.
                    </Label>
                  </div>
                  {deleteError && (
                    <p className="mt-3 text-sm" style={{ color: brand.primaryColor }} role="alert">
                      <AlertCircle
                        className="mr-2 inline h-4 w-4 align-[-3px]"
                        aria-hidden="true"
                      />
                      Your account could not be deleted. Try again shortly.
                    </p>
                  )}
                  <Button
                    disabled={!ack || deleting}
                    onClick={handleDeleteAccount}
                    className={
                      "mt-4 min-h-[44px] w-full px-4 font-medium transition-opacity " + focusCls
                    }
                    style={{
                      backgroundColor: ack ? brand.accentColor : "transparent",
                      color: ack ? brand.backgroundColor : brand.neutralColor,
                      border: ack ? "none" : "1px solid " + HAIRLINE_SOFT,
                      opacity: ack ? 1 : 0.6,
                      cursor: ack ? "pointer" : "not-allowed",
                      borderRadius: brand.radius,
                      ...focusStyle,
                    }}
                  >
                    {deleting ? "Deleting…" : "Delete account permanently"}
                  </Button>
                  <Button
                    onClick={() => {
                      setConfirming(false);
                      setAck(false);
                      setDeleteError(false);
                    }}
                    className={"mt-2 min-h-[44px] w-full px-4 " + focusCls}
                    style={{
                      backgroundColor: "transparent",
                      color: brand.neutralColor,
                      borderRadius: brand.radius,
                      ...focusStyle,
                    }}
                  >
                    Keep my account
                  </Button>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
