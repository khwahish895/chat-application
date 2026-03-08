# Specification

## Summary
**Goal:** Build a mobile-first chat MVP with Internet Identity sign-in, onboarding, profiles, 1:1 and group messaging, and a modern light/dark UI.

**Planned changes:**
- Implement Internet Identity authentication plus a 2–3 screen onboarding flow (with skip) that routes to the chat list.
- Add profile setup and editing (username, status message, generated avatar selection) and persist profile data in the Motoko backend keyed by principal.
- Build 1:1 chats: user directory/search to start chats, text message send/history with timestamps and Unicode emoji support, and polling-based auto-refresh.
- Build group chats: create group (name + generated icon), group info screen, add/remove members (creator-managed), and backend persistence for groups/membership with member-only visibility.
- Add message actions: edit (author), delete for self, delete for everyone (author), reply to message, and per-user pin/star state with persistence.
- Create a chat list home: recent-first sorting, search chats, search users to start new chats, and an unread-only filter.
- Add lightweight read/delivery tracking via per-user last-read position/time, plus privacy toggles for read receipts and last-seen display.
- Implement a consistent mobile-first UI using Tailwind + shadcn components with rounded corners, soft shadows, blue/purple gradient primary, and light/dark theme toggle.
- Add and wire static generated assets (logo, splash backgrounds, onboarding illustrations, default avatars, group icons) under `frontend/public/assets/generated`.

**User-visible outcome:** Users can sign in with Internet Identity, complete/skip onboarding, set up a profile, chat 1:1 or in groups with polling-based updates, manage messages (edit/delete/reply/pin/star), browse/search/filter chats, and control read receipts/last-seen in a modern themed UI.
