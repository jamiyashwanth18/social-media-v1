# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Covers email/password registration, sign-in/sign-out with session handling, and permanent self-service account deletion.

Goal: give visitors a way to register and sign in securely, and give members the ability to end their session and permanently delete their own account and data. Assumptions stated: two roles exist (regular members and admins/moderators); the product is free with no payments/billing in any version; a standard data-protection baseline applies so a member can delete their account and associated personal data.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

Public profiles show username, display name, bio and posts, plus follower/following counts, and are visible to anyone including logged-out visitors.

Goal: every member has a public profile (username, display name, short bio, their posts, follower/following counts) viewable by anyone, and members can edit their own display name and bio. Assumption stated: auth is email/password; profile fields are limited to username, display name and short bio.

**Related:** US-004, US-005, US-006

### EPIC-003 · approved · source: planning:EPIC-003

Members can publish, edit and delete their own short plain-text posts (~500-character limit).

Goal: let members post short plain-text thoughts and manage (edit/delete) only their own posts. Assumption stated: posts are plain text with a roughly 500-character limit; hashtags and mentions are not supported in v1. Explicitly out of scope for this version: image, video and audio posts, and reposting/resharing others' posts.

**Related:** US-007, US-008, US-009

### EPIC-004 · approved · source: planning:EPIC-004

All posts, profiles and replies are publicly readable, including by logged-out visitors, who must register to interact.

Goal: allow logged-out visitors to browse posts, replies, profiles and the explore timeline without an account, while requiring registration before they can post, follow, like, reply or report.

**Related:** US-010

### EPIC-005 · approved · source: planning:EPIC-005

Members can follow and unfollow other members, driving the home feed and the profile follower/following counts.

Goal: enable follow/unfollow relationships between members that determine what appears in a member's home feed and are reflected in follower/following counts on profiles.

**Related:** US-011, US-012

### EPIC-006 · approved · source: planning:EPIC-006

Signed-in members get a home feed of recent posts from members they follow, newest first.

Goal: build a personal, paginated, reverse-chronological home feed sourced from the people a member follows, with an empty-state prompt when there is nothing to show.

**Related:** US-013

### EPIC-007 · approved · source: planning:EPIC-007

A public explore timeline surfaces recent posts from across the service for discovery, usable by anyone.

Goal: provide a paginated, reverse-chronological public timeline of recent posts, available to both signed-in members and logged-out visitors, to support discovery beyond a member's own follows. Assumption stated: the originally envisioned user/post search is out of scope for this version because the suggested search engine was removed from the stack, so discovery in v1 is served by the explore timeline alone.

**Related:** US-014

### EPIC-008 · approved · source: planning:EPIC-008

Members can like and unlike posts, with like counts and author notification.

Goal: let members express appreciation for a post via like/unlike, show an accurate like count, and notify the post's author when liked.

**Related:** US-015

### EPIC-009 · approved · source: planning:EPIC-009

Members can reply to posts with short plain text and delete their own replies; replies are publicly visible.

Goal: support public, plain-text replies/comments on posts, notify the original post's author on reply, and let a member delete only their own replies.

**Related:** US-016, US-017

### EPIC-010 · approved · source: planning:EPIC-010

Members receive in-app notifications for new followers, post likes and replies.

Goal: notify members in-app of social activity involving them (new follower, like on their post, reply to their post), with read/unread tracking. Assumption stated: in-app notifications only -- no email or SMS notifications in v1.

**Related:** US-018

### EPIC-011 · approved · source: planning:EPIC-011

Members can report posts; admins/moderators review a report queue and can remove posts or suspend accounts.

Goal: give members a way to flag inappropriate posts and give admins/moderators a review queue with the power to remove offending posts and suspend offending accounts. Assumption stated: two roles exist (regular members and admins/moderators); a suspended account cannot sign in or post until the suspension is lifted.

**Related:** US-019, US-020, US-021, US-022

### SPRINT-1 · approved · source: planning:Sprint 1

First sprint stands up authentication and public profile viewing.

Goal: "Stand up authentication (register, sign-in/out) and public profile viewing." Capacity: 20 points. Scope implied by the goal wording covers registration (US-001), sign-in/sign-out (US-002), and viewing a public profile with follower/following counts (US-004, US-005).

**Related:** US-001, US-002, US-004, US-005

### SPRINT-2 · approved · source: planning:Sprint 2

Second sprint enables posting, following/unfollowing, and profile editing.

Goal: "Enable posting short text thoughts, following members, and profile editing." Capacity: 20 points. Scope implied by the goal wording covers posting a short text thought (US-007), following and unfollowing members (US-011, US-012), and editing one's own profile details (US-006).

**Related:** US-006, US-007, US-011, US-012

### SPRINT-3 · approved · source: planning:Sprint 3

Third sprint adds account deletion, the follow-based home feed, and post edit/delete.

Goal: "Add account deletion, the follow-based home feed, and post edit/delete." Capacity: 20 points. Scope implied by the goal wording covers self-service account deletion (US-003), the follow-based home feed (US-013), and editing/deleting one's own posts (US-008, US-009).

**Related:** US-003, US-008, US-009, US-013

### SPRINT-4 · approved · source: planning:Sprint 4

Fourth sprint ships the explore timeline, likes, replies, and post reporting.

Goal: "Ship the explore timeline, likes, replies, and post reporting." Capacity: 20 points. Scope implied by the goal wording covers the public explore timeline (US-014), liking/unliking posts (US-015), replying to and deleting one's own reply (US-016, US-017), and reporting a post (US-019).

**Related:** US-014, US-015, US-016, US-017, US-019

### SPRINT-5 · approved · source: planning:Sprint 5

Fifth sprint gates interactions for logged-out visitors and delivers notifications plus the moderation queue with post removal.

Goal: "Gate interactions for logged-out visitors, deliver notifications, and the moderation queue with post removal." Capacity: 20 points. Scope implied by the goal wording covers read-only access for logged-out visitors (US-010), in-app notifications (US-018), the moderation report queue (US-020), and removing a reported post (US-021).

**Related:** US-010, US-018, US-020, US-021

### SPRINT-6 · approved · source: planning:Sprint 6

Sixth sprint gives moderators the ability to suspend rule-breaking accounts.

Goal: "Give moderators the ability to suspend rule-breaking accounts." Capacity: 20 points. Scope implied by the goal wording covers suspending a member's account (US-022).

**Related:** US-022
<!-- sdlc:auto:end narrative -->
