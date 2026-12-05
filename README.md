# HackMate – Hackathon Team Finder (MERN Mini Project)

HackMate helps students find hackathons, find teammates whose skills fit their team, form teams,
send or accept join requests and invitations, and track how ready a team is before the deadline.

**Stack:** MongoDB · Express 5 · React 18 (Vite) · Node.js 18+

## Features
| Module | What it does |
|---|---|
| Accounts | Register, login (JWT, 7-day token), bcrypt-hashed passwords, blocked users are locked out immediately |
| Profile | College, bio, skills (with suggestions), roles, domains, experience, links, availability; gender, date of birth and phone (the last two private) |
| Hackathons | List, search, filter, detail page with its teams; any user can add, creator or admin can edit/delete |
| Find teammates | Match score out of 100 with reasons; can match **for a specific team** (who fills its gaps) |
| Teams | Create, edit, delete, leave; readiness bar; one team per hackathon per student |
| Requests | Ask to join, leader invites, accept/decline/cancel; leftovers auto-closed when someone joins or a team fills |
| Ratings & reviews | After a hackathon ends, teammates rate each other 1–5 with an optional review; averages shown on cards, profiles and requests |
| Dashboard | Stats, profile completion, "rate your teammates", hackathons recommended from your domains, current and past teams |
| Admin console | Overview charts, users (block/unblock, ratings), all teams (incl. private), hackathon management, review moderation (hide/show) |
| Appearance | Light/dark/auto mode and Material You colour themes (preset, custom or from an image) |

## Folder structure
```
hackmate/
├── server/                 Node + Express + Mongoose
│   ├── app.js              Express app: routes + error handler (exported for tests)
│   ├── server.js           Loads .env, connects to MongoDB, starts the app
│   ├── models/             User, Hackathon, Team, JoinRequest, Review (with validation)
│   ├── routes/             auth, users, hackathons, teams, requests, reviews
│   ├── middleware/auth.js  protect (JWT) and adminOnly
│   ├── utils/              match, readiness, ratings (aggregation), membership rules, hackathon status, validation
│   ├── test/               logic + seed tests (no DB) and api.test.js (uses hackmate_test DB)
│   ├── seedData.js         Builds the demo data for the FYMCA 2026-27 class (same result every run)
│   └── seed.js             Writes that data to MongoDB
└── client/                 React (Vite)
    └── src/
        ├── pages/          one file per page
        ├── admin/          admin console pages
        ├── components/     reusable UI (cards, dialogs, skill input, theme panel…)
        ├── context/        AuthContext (logged-in user)
        ├── theme/          ThemeContext + Material You colour generation
        └── api.js          one Axios instance (adds the JWT, handles sign-out on 401/blocked)
```

## Requirements
- Node.js 18 or newer
- MongoDB Community Server running locally (as a Windows service), or a MongoDB Atlas connection string
- MongoDB Compass (optional, to view the data)

## Installation and running (Windows PowerShell)

**1. Check MongoDB is running**
```powershell
Get-Service *mongo*          # Status should be Running
```

**2. Backend** (terminal 1)
```powershell
cd hackmate\server
copy .env.example .env       # only if .env is missing; set your own JWT_SECRET
npm install
npm run seed                 # loads demo data (deletes existing data)
npm run dev                  # Server running on port 5000
```
`server/.env`:
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/hackmate
JWT_SECRET=any_long_random_text
```

**3. Frontend** (terminal 2)
```powershell
cd hackmate\client
npm install
npm run dev                  # http://localhost:5173
```
The client calls `http://localhost:5000/api` by default. To use another backend, create `client/.env` with `VITE_API_URL=...`.

**4. Tests** (MongoDB must be running; uses a separate `hackmate_test` database)
```powershell
cd hackmate\server
npm test
```

## Demo data and logins (after `npm run seed`)
The seed loads all 69 students of FYMCA 2026-27 with generated skills, roles and interests, 9 hackathons
(2 finished, 1 running, 6 open), 15 teams (5 past, 10 current), pending requests and invitations, and 30 reviews.
Gender, date of birth and phone are left empty for students to fill in themselves.
Every student logs in with `firstname.lastname@test.com` / `password123`.

| Demo account | Email | Shows |
|---|---|---|
| Gayatri Pradhan | gayatri.pradhan@test.com | Leader of a finished team; "Rate your teammates" |
| Bhakti Patil | bhakti.patil@test.com | Leader of a current team with a join request; has invited Mayank |
| Rajesh Mane | rajesh.mane@test.com | Team member with 4 reviews (★ 3.8) |
| Mayank Matang | mayank.matang@test.com | No team yet; has an invitation; can send join requests |
| Admin | admin@hackmate.com (password `admin123`) | Admin console |

## Database design
| Collection | Main fields | Relations |
|---|---|---|
| users | name, email (unique), password (hash), college, skills[], roles[], domains[], experience, available, role (user/admin), blocked | – |
| hackathons | name, domain, mode, startDate, endDate, deadline, minTeam, maxTeam, prize, link | createdBy → users |
| teams | name, description, maxSize, positions[], requiredSkills[], isPublic, members[{ user, role }] | hackathon → hackathons, leader → users, members.user → users |
| joinrequests | type (join/invite), role, message, status (pending/accepted/rejected/cancelled) | team → teams, user → users, invitedBy → users |
| reviews | rating (1–5), comment, hidden | team → teams, hackathon → hackathons, reviewer → users, reviewee → users; unique (team, reviewer, reviewee) |

Status of a hackathon (upcoming/ongoing/completed) and of a team (Open/Full, readiness) are calculated, not stored.

## REST API
All routes start with `/api`. 🔒 = needs a token, 👑 = admin only.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Create account, returns token |
| POST | /auth/login | Login, returns token |
| GET 🔒 | /auth/me | Current user |
| GET 🔒 | /users?q=&skill=&role=&college=&experience=&domain=&available=&team= | Teammates with match %; `team` = match for that team |
| GET 🔒 | /users/skills | All skills in use (for suggestions) |
| GET 🔒 | /users/:id | Public profile, their teams, match with you |
| PUT 🔒 | /users/me | Update own profile |
| GET 👑 | /users/admin/all | All users |
| PUT 👑 | /users/admin/:id/block | Block / unblock (not admins) |
| GET | /hackathons?q=&domain=&mode=&status= | List with calculated status |
| GET 🔒 | /hackathons/recommended | Open hackathons, your domains first |
| GET | /hackathons/:id | One hackathon + number of teams |
| POST 🔒 | /hackathons | Add (any user) |
| PUT / DELETE 🔒 | /hackathons/:id | Creator or admin; delete refused while teams exist |
| GET 🔒 | /teams?q=&hackathon=&role=&skill=&status= | Public teams with readiness |
| GET 🔒 | /teams/mine | My teams |
| GET 👑 | /teams/admin/all | All teams incl. private |
| GET 🔒 | /teams/:id | One team |
| POST 🔒 | /teams | Create (you become leader) |
| PUT 🔒 | /teams/:id | Edit (leader) |
| DELETE 🔒 | /teams/:id | Delete (leader or admin) |
| DELETE 🔒 | /teams/:id/leave | Leave; leadership passes to the next member |
| DELETE 🔒 | /teams/:id/members/:userId | Leader removes a member |
| POST 🔒 | /requests | Ask to join a team |
| POST 🔒 | /requests/invite | Leader invites a user |
| GET 🔒 | /requests/mine · /received · /invites · /invites-sent | Request lists |
| PUT 🔒 | /requests/:id/accept · /reject · /cancel | Join requests |
| PUT 🔒 | /requests/:id/accept-invite · /decline-invite · /cancel-invite | Invitations |
| GET 🔒 | /reviews/pending | Teammates I can still rate |
| POST 🔒 | /reviews | Rate a teammate (hackathon must have ended) |
| GET 🔒 | /reviews/user/:id | Visible reviews about a user (reviewer not shown) |
| GET 👑 | /reviews/admin/all | All reviews |
| PUT 👑 | /reviews/admin/:id/hide | Hide / show a review |
| GET | /stats | Counts for the home page |

Errors always come back as `{ "message": "..." }` with 400 (invalid input), 401 (not logged in), 403 (not allowed / blocked) or 404 (not found).

## Business rules enforced by the server
- A student can be in only **one team per hackathon**.
- Teams can't be created or joined after the hackathon's **registration deadline**.
- Team size must fit the hackathon's **min/max team size**; positions can't exceed team size.
- Accepting someone cancels their other pending requests for that hackathon; when a team becomes **Full**, its remaining requests are declined.
- A hackathon that still has teams can't be deleted. Admin accounts can't be blocked.
- Hackathon dates must be in order (deadline ≤ start ≤ end); profile links must be real URLs; phone is 10 digits; age 16–100.
- Once a hackathon ends its teams are locked (no leaving, editing or deleting except by the admin).
- Only teammates from a finished hackathon can rate each other, once per teammate per team, never themselves.
- A rating average is shown once someone has at least 2 ratings ("New" before that). Ratings don't change the match %.

## How the two algorithms work
**Match % (`server/utils/match.js`)** – out of 100:

| Part | Matching for yourself | Matching for a team |
|---|---|---|
| Skills (40) | share of your skills they also have | share of the team's **missing skills** they have |
| Role (20) | they have a role you don't | they have one of the team's **missing positions** |
| Domains (20) | share of your domains they also like | same |
| Experience (10) | same level 10, one apart 5 | same |
| Available (10) | availability switch on | same |

**Ratings (`server/utils/ratings.js`)** – a MongoDB aggregation pipeline:
`$match` visible reviews for these users → `$group` by reviewee with `$avg` rating and `$sum` count.

**Team readiness (`server/utils/readiness.js`)** – each required position is filled if a member holds that role.
`percent = filled / total × 100`. *Ready* = 100% and no missing skills, *Almost Ready* ≥ 50%, otherwise *Not Ready*.
