# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Member accounts and authentication: email/password registration and sign-in, secure session handling, and permanent self-service account deletion.

Assumptions: two roles exist (regular members and admins/moderators); the product is free with no payments/billing in any version; a standard data-protection baseline applies, letting a member delete their account and associated personal data.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

Public member profiles showing username, display name, bio, posts, and follower/following counts, visible to anyone including logged-out visitors.

Assumption: auth is email/password; profile fields are username, display name and short bio.

**Related:** US-004, US-005, US-006

### EPIC-003 · approved · source: planning:EPIC-003

Posting short plain-text thoughts, with the ability to edit or delete one's own posts.

Assumption: posts are plain text with a ~500-character limit; hashtags and mentions are not supported in v1. Out of scope for this version: image, video and audio posts, and reposting/resharing others' posts.

**Related:** US-007, US-008, US-009

### EPIC-004 · approved · source: planning:EPIC-004

Public read access so logged-out visitors can browse posts, profiles and replies, but must register to interact.

Visitors can browse without an account but must register to post, follow, like, reply, or report.

**Related:** US-010

### EPIC-005 · approved · source: planning:EPIC-005

Following and unfollowing other members, which drives the home feed and follower/following counts.

**Related:** US-011, US-012

### EPIC-006 · approved · source: planning:EPIC-006

Personal home feed showing recent posts from followed members in reverse chronological order.

**Related:** US-013

### EPIC-007 · approved · source: planning:EPIC-007

Public explore timeline of recent posts across the service, available to members and logged-out visitors, for discovery.

Assumption (discovery): the confirmed understanding also described user and post search for discovery, but dedicated search is out of scope for this version because the suggested search engine was removed from the stack; discovery in v1 is served by the explore timeline alone.

**Related:** US-014

### EPIC-008 · approved · source: planning:EPIC-008

Liking and unliking posts, with like counts shown and the post's author notified on new likes.

**Related:** US-015

### EPIC-009 · approved · source: planning:EPIC-009

Replying to and commenting on posts with short plain text, publicly visible, notifying the post's author.

**Related:** US-016, US-017

### EPIC-010 · approved · source: planning:EPIC-010

In-app notifications for new followers, likes, and replies on a member's posts.

Assumption: in-app notifications only -- no email or SMS notifications in v1.

**Related:** US-018

### EPIC-011 · approved · source: planning:EPIC-011

Reporting posts and an admin/moderator workflow to review the report queue, remove posts, and suspend accounts.

Assumption: two roles -- regular members and admins/moderators. A suspended account cannot sign in or post until the suspension is lifted.

**Related:** US-019, US-020, US-021, US-022
<!-- sdlc:auto:end narrative -->
