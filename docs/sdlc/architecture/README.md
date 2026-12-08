# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-OVERVIEW · approved · source: architecture:summary

Overall architecture for the text-only social network: React 19 SPA + FastAPI 0.115 API + PostgreSQL 16 on AWS, approved as version 1.

Lightweight text-only social network. SPA and API run on separate origins; auth uses server-side sessions with an opaque bearer token returned in the login/registration body, stored client-side, and sent as Authorization: Bearer on every call. Members register, post short plain-text thoughts, follow others, like and reply, and get in-app notifications. Public posts, profiles, replies and the explore timeline are readable by logged-out visitors. Admins/moderators handle a report queue, remove posts and suspend accounts. Search and cache were removed from scope; discovery is served only via the explore timeline, all queries run directly against PostgreSQL.

### COMP-WEB · approved · source: architecture:components:web_frontend

React 19 single-page app serving both public and member-facing screens.

Public and member-facing SPA covering registration/sign-in, composing and editing posts, profiles, home feed, explore timeline, likes, replies, notifications, reporting and the moderation queue. Stores the opaque session token and sends it as Authorization: Bearer on every API call. Reads the API base URL from the VITE_API_BASE_URL environment variable.

**Related:** US-001, US-002, US-003, US-006, US-007, US-008, US-010, US-013, US-014, US-015, US-016, US-018, US-019, US-020, US-021, US-022

### COMP-API · approved · source: architecture:components:api_backend

Stateless FastAPI service implementing all business logic and enforcing content limits.

Implements auth and session issuance/revocation, password hashing, posts/replies/likes/follows, feed and explore queries, notifications, reporting, and moderation with role and owner checks. Enforces the ~500-char post limit and the bio length limit.

**Related:** US-007, US-008, US-006

### COMP-DB · approved · source: architecture:components:database

PostgreSQL 16 (AWS RDS) durable relational store underpinning all features.

Durable relational store for users, sessions, posts, replies, likes, follows, reports and notifications. Powers the follow-based feed, explore timeline, follower/like counts and the report queue via SQL. Supports clean account/data deletion (removal/anonymisation).

**Related:** US-003

### CP-001 · approved · source: architecture:critical_paths:registration_signin

Registration and sign-in flow using bearer-token sessions.

A visitor registers with a unique email/username, display name, bio and a password meeting the strength rule; the password is hashed before storage, a session is created, and its opaque token is returned in the login/registration response body. Sign-in validates credentials with a generic error message, refuses suspended accounts, and issues a session. Sign-out revokes the token.

**Related:** US-001, US-002, US-003

### CP-002 · approved · source: architecture:critical_paths:post_and_feed_fanout

Creating a post and having it immediately appear across profile, explore and followers' feeds.

A signed-in, non-suspended member submits plain text within the ~500-char limit. The API validates length and non-emptiness, stores the post, and it immediately becomes visible on the author's profile, the explore timeline, and in followers' home feeds via SQL joins on the follows table.

**Related:** US-007, US-013, US-014

### CP-003 · approved · source: architecture:critical_paths:report_review_moderate

Reporting a post through to moderator review and action.

A member reports a post (deduplicated per reporter/post), which enters the moderation queue. An admin/moderator opens the queue, and can remove the post (hiding it everywhere and resolving the report) or suspend the author, which ends that author's sessions.

**Related:** US-019, US-020, US-021, US-022

### DATA-MODEL · approved · source: architecture:entities

Eight relational entities back the whole application: users, sessions, posts, replies, likes, follows, reports and notifications.

users(id, email, username, display_name, bio, password_hash, role, status, created_at, deleted_at); sessions(id, user_id, token_hash, created_at, last_active_at, expires_at, revoked_at); posts(id, author_id, content, is_edited, created_at, updated_at, removed_at); replies(id, post_id, author_id, content, created_at, removed_at); likes(id, post_id, user_id, created_at); follows(id, follower_id, followee_id, created_at); reports(id, post_id, reporter_id, reason, status, created_at, resolved_at); notifications(id, recipient_id, actor_id, type, post_id, read_at, created_at).

**Related:** US-001, US-002, US-003, US-006, US-007, US-008, US-009, US-011, US-012, US-015, US-016, US-017, US-018, US-019, US-020, US-021, US-022

### API-AUTH · approved · source: architecture:endpoints:auth

Endpoints for registration, sign-in/out, session check and account deletion.

POST /auth/register - create account with unique email/username, display name, bio, password; validates strength; returns session token in body (US-001). POST /auth/login - sign in with email/password; generic error on failure; refuses suspended accounts (US-002, NFR-005). POST /auth/logout - revoke current session token (US-002, NFR-004). GET /auth/me - return the signed-in member; validates session and idle expiry. DELETE /account - permanently delete account; removes/anonymises posts, replies, likes, follows and ends all sessions (US-003, NFR-007).

**Related:** US-001, US-002, US-003, NFR-004, NFR-005, NFR-007

### API-PROFILE · approved · source: architecture:endpoints:profile

Endpoints for viewing public profiles/posts and editing one's own profile.

GET /users/{username} - public profile with username, display name, bio, follower/following counts (US-004, US-005). GET /users/{username}/posts - public, paginated list of a member's posts (US-004). PATCH /account/profile - edit own display name and bio; validates bio length (US-006).

**Related:** US-004, US-005, US-006

### API-POSTS · approved · source: architecture:endpoints:posts

Endpoints for publishing, editing, deleting and viewing a post.

POST /posts - publish a plain-text post up to ~500 chars, non-empty (US-007). PATCH /posts/{id} - edit own post text; marks edited; owner only (US-008, NFR-006). DELETE /posts/{id} - delete own post; owner only; removed from all feeds (US-009, NFR-006). GET /posts/{id} - public single post with like count and whether the caller liked it (US-010).

**Related:** US-007, US-008, US-009, US-010, NFR-006

### API-FEED · approved · source: architecture:endpoints:feed

Endpoints for the signed-in home feed and the public explore timeline.

GET /feed/home - signed-in follow-based feed, newest first, 20 per page, empty-state when none (US-013). GET /feed/explore - public explore timeline of recent posts, newest first, 20 per page (US-014).

**Related:** US-013, US-014

### API-SOCIAL · approved · source: architecture:endpoints:follow_like

Endpoints for following/unfollowing members and liking/unliking posts.

POST /users/{id}/follow - follow a member; cannot follow self (US-011). DELETE /users/{id}/follow - unfollow a member (US-012). POST /posts/{id}/like - like a post; idempotent per user (US-015). DELETE /posts/{id}/like - remove own like (US-015).

**Related:** US-011, US-012, US-015

### API-REPLIES · approved · source: architecture:endpoints:replies

Endpoints for replying to posts and reading/deleting replies.

POST /posts/{id}/replies - reply with plain text within limit, non-empty (US-016). GET /posts/{id}/replies - public list of a post's replies (US-010, US-016). DELETE /replies/{id} - delete own reply; owner only (US-017, NFR-006).

**Related:** US-010, US-016, US-017, NFR-006

### API-NOTIFICATIONS · approved · source: architecture:endpoints:notifications

Endpoints for listing and marking in-app notifications as read.

GET /notifications - list in-app notifications for follows, likes and replies with unread count (US-018). POST /notifications/read - mark notifications as read and update unread count (US-018).

**Related:** US-018

### API-MODERATION · approved · source: architecture:endpoints:moderation

Endpoints for reporting content and for admin/moderator review actions.

POST /posts/{id}/report - report a post with optional reason; deduplicated per reporter (US-019). GET /moderation/reports - report queue with reported content, reporter and reason; admin/moderator only (US-020, NFR-006). POST /moderation/posts/{id}/remove - remove a reported post and resolve its report; admin/moderator only (US-021). POST /moderation/users/{id}/suspend - suspend an account; ends sessions, blocks sign-in/posting; admin/moderator only (US-022, NFR-004).

**Related:** US-019, US-020, US-021, US-022, NFR-006, NFR-004

### DEPLOY-FRONTEND · approved · source: architecture:deployment_nodes:frontend_host

SPA origin: static React build served from S3 behind CloudFront.

Frontend Host (SPA origin): React static site built with Vite and served as static assets from S3 behind CloudFront.

**Related:** COMP-WEB

### DEPLOY-API · approved · source: architecture:deployment_nodes:api_service

API origin: FastAPI service on AWS compute behind a load balancer.

API Service (API origin): FastAPI on AWS, running as ECS Fargate or EC2 behind an Application Load Balancer, Python 3.12 with Uvicorn.

**Related:** COMP-API

### DEPLOY-DB · approved · source: architecture:deployment_nodes:database

Managed PostgreSQL 16 database on Amazon RDS.

Database node: Amazon RDS for PostgreSQL 16.

**Related:** COMP-DB

### TECH-FRONTEND · approved · source: architecture:technology_decisions:frontend

React 19 chosen for the frontend over Vue or Svelte.

Approved stack: React 19, built as a Vite SPA served from its own origin. Handles the interactive feed, likes, replies and polled in-app notifications, and renders public post/profile/explore pages readable by logged-out visitors. Alternatives considered: Vue, Svelte.

**Related:** COMP-WEB

### TECH-BACKEND · approved · source: architecture:technology_decisions:backend

FastAPI 0.115 chosen for the backend over Django REST Framework or Flask.

Approved stack: FastAPI 0.115, using concise routers for the small action set (auth, posts, follows, likes, replies, reports, moderation) with automatic OpenAPI docs the React app builds against. Dependency injection cleanly enforces owner/role checks and session validation. Alternatives considered: Django REST Framework, Flask.

**Related:** COMP-API

### TECH-DATABASE · approved · source: architecture:technology_decisions:database

PostgreSQL 16 chosen for the database over MySQL or SQLite.

Approved stack: PostgreSQL 16. All data is relational (users, posts, replies, likes, follows, reports, notifications); the follow-based home feed, explore timeline, follower/like counts and the report queue are straightforward SQL. Cascading/anonymising deletes satisfy the account-deletion privacy need. Alternatives considered: MySQL, SQLite.

**Related:** COMP-DB, US-003

### TECH-CLOUD · approved · source: architecture:technology_decisions:cloud

AWS chosen as the cloud provider over Google Cloud or Azure.

Approved stack: AWS, hosting the SPA (S3/CloudFront), the FastAPI service (Fargate/ALB) and managed PostgreSQL (RDS) in one place with pay-as-you-go pricing and managed backups, reducing operations overhead for a small team. Alternatives considered: Google Cloud, Azure.

**Related:** DEPLOY-FRONTEND, DEPLOY-API, DEPLOY-DB
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| web_frontend | React Web Frontend | React 19 | Public and member-facing SPA: registration/sign-in, composing and editing posts, profiles, home feed, explore timeline, likes, replies, notifications, reporting and the moderation queue. Stores the opaque session token and sends it as Authorization: Bearer on every API call. Reads the API base URL from VITE_API_BASE_URL. | api_backend |
| api_backend | FastAPI Backend API | FastAPI 0.115 | Stateless JSON API implementing all business logic: auth and session issuance/revocation, password hashing, posts/replies/likes/follows, feed and explore queries, notifications, reporting, and moderation with role and owner checks. Enforces the ~500-char post limit and bio length. | database |
| database | PostgreSQL Database | PostgreSQL 16 (AWS RDS) | Durable relational store for users, sessions, posts, replies, likes, follows, reports and notifications. Powers follow-based feed, explore timeline, follower/like counts and the report queue via SQL. Supports clean account/data deletion. | — |

```mermaid
graph TD
  c_web_frontend["React Web Frontend"]
  c_api_backend["FastAPI Backend API"]
  c_database["PostgreSQL Database"]
  c_web_frontend --> c_api_backend
  c_api_backend --> c_database
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Registration and sign-in with bearer-token session

A visitor registers with unique email/username, display name, bio and a password meeting the strength rule. The password is hashed before storage, a session is created and its opaque token is returned in the login/registration response body. Sign-in validates credentials with a generic error, refuses suspended accounts, and issues a session. Sign-out revokes the token.

- **Components:** web_frontend, api_backend, database
- **Modules:** auth_router, auth_service, session_service, password_hasher, user_repository
- **Key functions:** register(email, username, display_name, bio, password), validate_password_strength(password), hash_password(password), login(email, password), create_session(user_id), get_current_user(bearer_token), logout(bearer_token)

```mermaid
sequenceDiagram
  participant U as Visitor
  participant F as React Frontend
  participant A as FastAPI
  participant D as PostgreSQL
  U->>F: Submit registration form
  F->>A: POST /auth/register
  A->>D: Check email and username unique
  D-->>A: Available
  A->>A: Validate strength then hash password
  A->>D: Insert user and session
  D-->>A: User and session token
  A-->>F: 201 with session token in body
  F->>F: Store token and send Bearer on calls
```

### Create a post and fan it into feeds

A signed-in, non-suspended member submits plain text within the ~500-char limit. The API validates length and non-empty, stores the post, and it immediately becomes visible on the author profile, the explore timeline, and in followers' home feeds via SQL joins on the follows table.

- **Components:** web_frontend, api_backend, database
- **Modules:** posts_router, post_service, post_repository, auth_dependency
- **Key functions:** create_post(author_id, content), validate_post_content(content), list_home_feed(user_id, page), list_explore(page)

```mermaid
sequenceDiagram
  participant M as Member
  participant F as React Frontend
  participant A as FastAPI
  participant D as PostgreSQL
  M->>F: Type post then submit
  F->>A: POST /posts with Bearer token
  A->>A: Resolve session then check length and non-empty
  A->>D: Insert post
  D-->>A: Post row
  A-->>F: 201 post
  F->>A: GET /feed/home for updated feed
  A->>D: Select posts from followed authors ordered desc
  D-->>A: Page of posts
  A-->>F: Feed page
```

### Report, review and moderate a post

A member reports a post (deduplicated per reporter/post) which enters the queue. An admin/moderator opens the queue, removes a post (hiding it everywhere and resolving the report) or suspends the author, ending that author's sessions.

- **Components:** web_frontend, api_backend, database
- **Modules:** reports_router, moderation_router, moderation_service, report_repository, session_service, role_dependency
- **Key functions:** report_post(reporter_id, post_id, reason), list_report_queue(page), remove_post(post_id), suspend_account(user_id), revoke_all_sessions(user_id)

```mermaid
sequenceDiagram
  participant Mod as Moderator
  participant F as React Frontend
  participant A as FastAPI
  participant D as PostgreSQL
  Mod->>F: Open moderation queue
  F->>A: GET /moderation/reports with Bearer token
  A->>A: Require admin or moderator role
  A->>D: Select open reports with post and reporter
  D-->>A: Report rows
  A-->>F: Queue
  Mod->>F: Suspend author
  F->>A: POST /moderation/users/{id}/suspend
  A->>D: Set status suspended and delete sessions
  D-->>A: Updated
  A-->>F: 200 suspended
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Frontend Host (SPA origin) | React static site served from S3 behind CloudFront | Static build (Vite), served as static assets | CDN edge caching | dev |
| API Service (API origin) | FastAPI on AWS (ECS Fargate or EC2 behind an Application Load Balancer) | Python 3.12 with Uvicorn | 1 task in dev, horizontally scalable | dev |
| Database | Amazon RDS for PostgreSQL 16 | PostgreSQL 16 | Single instance (db.t-class) in dev, automated backups | dev |

| Source | Target | Protocol |
|---|---|---|
| Frontend Host (SPA origin) | API Service (API origin) | HTTPS |
| API Service (API origin) | Database | TLS (PostgreSQL wire protocol) |

```mermaid
graph LR
  n_Frontend_Host__SPA_origin_["Frontend Host (SPA origin)<br/>React static site served from S3 behind CloudFront"]
  n_API_Service__API_origin_["API Service (API origin)<br/>FastAPI on AWS (ECS Fargate or EC2 behind an Application Load Balancer)"]
  n_Database["Database<br/>Amazon RDS for PostgreSQL 16"]
  n_Frontend_Host__SPA_origin_ -->|"HTTPS"| n_API_Service__API_origin_
  n_API_Service__API_origin_ -->|"TLS (PostgreSQL wire protocol)"| n_Database
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | React 19 | [ADR-0001](adr/frontend.md) |
| Backend | FastAPI 0.115 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
