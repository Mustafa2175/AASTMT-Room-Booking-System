# AASTMT Room Booking System — MVP Build Plan

> **Goal:** Get the 6 core pillars working end-to-end before adding any extended features.
> Build each phase fully and test it before moving to the next.

---

## The 6 Core Pillars (must all work before anything else)

1. Authentication (login + sessions)
2. Four user roles with RBAC (Admin, Branch Manager, Employee, Secretary)
3. Rooms and time slots configuration
4. Fixed 16-week academic schedule
5. Booking requests with conflict prevention and time limits
6. Two-path approval workflow (lecture rooms vs multi-purpose rooms)

---

## Phase 1 — Data Model + Authentication

### What to build
- Full database schema
- Login screen
- Role-based route protection middleware

### Database tables

| Table | Key Fields |
|---|---|
| `users` | id, name, employee_id (unique), password_hash, role |
| `rooms` | id, name, type (`lecture` or `multipurpose`) |
| `time_slots` | id, label, start_time, end_time |
| `bookings` | id, room_id, slot_id, date, requested_by (user_id), status, booking_type, rejection_reason, alternative_suggestion |

**Booking status values:** `pending`, `confirmed`, `rejected`  
**Booking type values:** `fixed`, `exceptional`, `multipurpose`

### Tasks
- [ ] Create all database tables with the fields above
- [ ] Build login screen with fields: Employee ID + Password
- [ ] On successful login, issue a session or JWT token
- [ ] Store the user's role in the session
- [ ] Add middleware that checks the role before serving any protected route
- [ ] Redirect each role to the correct dashboard shell after login

### Prompt to give your IDE

```
Build the database schema with these tables:
- users (id, name, employee_id, password_hash, role)
- rooms (id, name, type: lecture|multipurpose)
- time_slots (id, label, start_time, end_time)
- bookings (id, room_id, slot_id, date, requested_by, status, booking_type, rejection_reason, alternative_suggestion)

Then build a login screen with employee_id + password fields, issue a session/JWT on success,
and add role middleware that protects all routes and redirects each role to its own dashboard.
```

### ✅ Phase 1 done when
Any user can log in with their Employee ID and be redirected to the correct dashboard shell based on their role.

---

## Phase 2 — Rooms, Time Slots & Fixed Schedule

### What to build
- Admin screen to manage rooms (add/edit/delete)
- Admin screen to manage time slots (add/edit/delete)
- Admin screen to enter the 16-week fixed semester schedule

### Rules
- Only the Admin can access these screens
- Fixed schedule bookings are saved with `booking_type = fixed` and `status = confirmed`
- These blocked slots must not be available for any other booking

### Tasks
- [ ] Room management CRUD (Admin only): name + type fields
- [ ] Time slot management CRUD (Admin only): label, start time, end time
- [ ] Semester schedule entry: Admin selects room + time slot + day of week, marks it as repeating for 16 weeks
- [ ] System auto-creates 16 individual booking records for each weekly entry
- [ ] Fixed bookings appear as confirmed and block that room/slot/date combination

### Prompt to give your IDE

```
Build an Admin-only screen to:
1. Manage rooms (add/edit/delete) with fields: name, type (lecture or multipurpose)
2. Manage time slots (add/edit/delete) with fields: label, start_time, end_time
3. Enter the fixed semester schedule: Admin selects a room + time slot + day of week,
   and the system creates 16 repeating booking records (one per week for the semester),
   each saved with booking_type = fixed and status = confirmed.
```

### ✅ Phase 2 done when
The Admin can add rooms and slots, enter the semester schedule, and fixed slots are saved as confirmed bookings in the database.

---

## Phase 3 — Booking Request Flow (Blind Submission)

### What to build
- Booking request form for Employees and Secretaries
- Time limit enforcement logic
- Conflict prevention engine

### Rules
- Users submit requests WITHOUT seeing room availability (hidden from them by design)
- Employee: cannot submit if the event is less than 24 hours away
- Secretary: cannot submit if the event is less than 48 hours away — also Secretary can only book Multi-Purpose rooms, not lecture rooms
- The system must hard-block any submission that would double-book a room (same room + date + slot already confirmed)

### Tasks
- [ ] Build request form: room picker (dropdown), date picker, time slot picker, purpose/notes field
- [ ] For Secretary role: only show Multi-Purpose rooms in the room dropdown
- [ ] On date/slot selection, calculate time difference from now
- [ ] Disable the submit button if the time limit is violated (show clear message why)
- [ ] On submit: query the bookings table for any confirmed booking with the same room_id + date + slot_id
- [ ] If conflict found: reject the submission with a clear error message (do NOT save)
- [ ] If no conflict: save the booking with `status = pending`

### Prompt to give your IDE

```
Build the booking request form for Employees and Secretaries.
- Do NOT show room availability to the user — they pick blindly.
- Secretary role: only show multipurpose rooms in the room dropdown.
- On submit, enforce these time limits:
  - If user role is Secretary and the event is less than 48 hours from now: disable submit, show error.
  - If user role is Employee and the event is less than 24 hours from now: disable submit, show error.
- Before saving, check if a confirmed booking already exists for the same room + date + time slot.
  If yes: block the submission with a conflict error. If no: save with status = pending.
```

### ✅ Phase 3 done when
Requests land in the database as pending; time limit violations are blocked at the UI; double-bookings are hard-blocked.

---

## Phase 4 — Approval Workflows (Two Paths)

### What to build
- Admin request queue with approve/reject actions
- Reject flow with reason + alternative suggestion fields
- Multi-purpose room routing to Branch Manager

### The two approval paths

**Path A — Lecture room booking:**
```
Employee submits → pending → Admin reviews → Approves or Rejects
```

**Path B — Multi-purpose room booking (including if Admin submits):**
```
Anyone submits → pending → Admin reviews → Routes to Branch Manager → Branch Manager gives final approval or rejection
```

> ⚠️ Even if the Admin themselves submits a multi-purpose room request, it MUST go to the Branch Manager for final approval. Admin cannot self-approve a multi-purpose room.

### Tasks
- [ ] Build Admin queue: list all pending bookings with requester name, room, date, slot, type
- [ ] For lecture room requests: show Approve and Reject buttons
  - Approve: set status = confirmed
  - Reject: open a form with a required "Rejection reason" field and optional "Alternative time/room" field, then set status = rejected
- [ ] For multi-purpose room requests: Admin sees a "Forward to Branch Manager" action (or auto-routes after review)
- [ ] Build Branch Manager queue: list all multi-purpose bookings forwarded for final approval
- [ ] Branch Manager can approve (status = confirmed) or reject (status = rejected, with reason)
- [ ] On any status change, the requester's booking record updates immediately

### Prompt to give your IDE

```
Build two approval queues:

1. Admin queue — shows all pending bookings.
   - For lecture room bookings: Admin can Approve (status = confirmed) or Reject
     (requires a rejection reason field, optional alternative suggestion field, then status = rejected).
   - For multi-purpose room bookings: Admin reviews then routes to Branch Manager queue.
     Admin cannot approve these themselves.

2. Branch Manager queue — shows all multi-purpose bookings routed from Admin.
   - Branch Manager can Approve (status = confirmed) or Reject (with reason, status = rejected).
   - This applies even if the original requester was the Admin.
```

### ✅ Phase 4 done when
Both approval paths work correctly. Lecture rooms are handled by Admin alone. Multi-purpose rooms always require Branch Manager final approval. Rejection reasons are stored and visible.

---

## Phase 5 — Dashboards & Status Views

### What to build
- User-facing dashboard showing their own request history
- Admin-facing confirmed bookings list

### Rules
- Users can only see their own requests — never other users' bookings or any availability info
- Rejection reason and alternative suggestion must be shown to the user if their request was rejected

### Tasks
- [ ] User dashboard: list all bookings submitted by the logged-in user
  - Show status badge: Pending / Approved / Rejected (color-coded)
  - If status is Rejected: show the rejection reason and alternative suggestion below the entry
- [ ] Admin dashboard: show all confirmed bookings as a separate list (room, date, slot, requester, type)
- [ ] Branch Manager dashboard: show pending multi-purpose queue + history of their decisions

### Prompt to give your IDE

```
Build the following dashboards:

1. User dashboard (Employee / Secretary):
   - Show a list of all bookings submitted by the logged-in user.
   - Each row shows: room name, date, time slot, status badge (Pending / Approved / Rejected).
   - If status is Rejected: display the rejection reason and any alternative suggestion from the Admin.

2. Admin dashboard:
   - Pending requests queue with approve/reject actions (built in Phase 4).
   - A separate section showing all confirmed bookings (room, date, slot, requester name, booking type).

3. Branch Manager dashboard:
   - Pending multi-purpose bookings awaiting final decision.
   - History of previously approved/rejected decisions.
```

### ✅ Phase 5 done when
The full loop works: a user submits a request → Admin (and Branch Manager if needed) acts on it → the user sees the updated status and any rejection reason on their dashboard.

---

## MVP Complete Checklist

- [ ] All 4 roles can log in and reach their correct dashboard
- [ ] Admin can configure rooms, time slots, and the semester schedule
- [ ] Fixed semester slots are blocked and cannot be double-booked
- [ ] Employees and Secretaries can submit booking requests (blind)
- [ ] Time limits are enforced at submission (24h / 48h)
- [ ] Double-booking is hard-blocked by the conflict engine
- [ ] Lecture room requests: Admin approves or rejects with reason
- [ ] Multi-purpose room requests: always require Branch Manager final approval
- [ ] Users can see their request history and rejection reasons
- [ ] No user can see room availability (except the Admin)

---

## What comes AFTER the MVP (do not build yet)

| Feature | Description |
|---|---|
| A — Multi-purpose e-form | Full digital form with event manager details, microphone/laptop/video conf checkboxes |
| B — Admin calendar view | Weekly color-coded grid (Blue=fixed, Green=MP, Yellow=exceptional) + monthly overview |
| C — Per-user permission overrides | Admin toggles extra permissions for specific employees |
| D — Delegation / substitute | Temporary access with start/end date, auto-revoked |
| E — Daily morning report | Automated daily email to Admin listing all non-fixed events for the day |
| F — Advanced room search | Filter by date + slot + room type to find available rooms |
