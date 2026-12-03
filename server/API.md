# Job Portal API

Base URL: `http://localhost:5000`

**Login:** every route except the public ones needs the Firebase login token:
`Authorization: Bearer <Firebase ID token>`
In the frontend, use `apiFetch("/api/...")` from `client/src/api.js`. It adds the token for you.
The server checks the token with Google's public keys, and reads the user's role from MongoDB.

Roles: `seeker`, `employer`, `admin`. Wrong role gets `403`. No/old login gets `401`.

## Auth
| Method | Path | Who | What |
|---|---|---|---|
| POST | /api/auth/sync | any logged-in | Create DB profile after Firebase signup/login. Body `{name, role}`. Returns the real role |
| GET | /api/auth/me | any | My profile |
| PATCH | /api/auth/me | any | Update phone, location, education, resumeUrl, name |

## Jobs
| Method | Path | Who | What |
|---|---|---|---|
| GET | /api/jobs | public | Open jobs (supports search) |
| GET | /api/jobs/:id | public | One job |
| GET | /api/jobs/mine | employer | My posted jobs |
| POST | /api/jobs | employer | Post a job |
| PATCH | /api/jobs/:id | employer (owner), admin | Edit / close a job |
| DELETE | /api/jobs/:id | employer (owner), admin | Delete a job |
| GET | /api/jobs/admin/all | admin | All jobs |

## Applications
| Method | Path | Who | What |
|---|---|---|---|
| POST | /api/applications | seeker | Apply. Body `{jobId, coverLetter}`. 409 if already applied, 400 if job closed |
| GET | /api/applications/mine | seeker | My applications |
| GET | /api/applications/employer | employer | Applicants of my jobs |
| GET | /api/applications | admin | All applications |
| PATCH | /api/applications/:id | employer (owner), admin | Change status: Applied, Under Review, Shortlisted, Interview, Selected, Rejected |

## Saved jobs (seeker)
| Method | Path | What |
|---|---|---|
| GET | /api/saved | My saved jobs |
| POST | /api/saved/:jobId | Save |
| DELETE | /api/saved/:jobId | Remove |

## Live interviews
| Method | Path | Who | What |
|---|---|---|---|
| POST | /api/interviews | employer | Schedule. Body `{applicationId, scheduledAt, durationMin?, note?}`. Makes a video link (`meetingUrl`) and notifies the seeker |
| GET | /api/interviews/mine | seeker, employer | My interviews, soonest first |
| PATCH | /api/interviews/:id | employer (owner) | Reschedule, or `status`: Scheduled / Completed / Cancelled |

## Messages
You can only message people connected through an application.
| Method | Path | What |
|---|---|---|
| GET | /api/messages | Conversation list (name, last message, unread) |
| GET | /api/messages/:userId | Thread with that user. Marks their messages read |
| POST | /api/messages | Send. Body `{to, text}` |

## Notifications
| Method | Path | What |
|---|---|---|
| GET | /api/notifications | `{unread, items}` |
| PATCH | /api/notifications/read-all | Mark all read |
| PATCH | /api/notifications/:id/read | Mark one read |

## Company (employer) / Admin
| Method | Path | Who | What |
|---|---|---|---|
| GET, PUT | /api/companies/mine | employer | My company profile |
| GET | /api/companies | admin | All companies |
| PATCH | /api/companies/:id | admin | Approve / reject |
| GET | /api/users | admin | List users (`?search=`) |
| PATCH | /api/users/:id | admin | Suspend / activate |
| DELETE | /api/users/:id | admin | Delete user |
| GET | /api/stats/admin, /employer, /seeker | by role | Dashboard numbers |

## Errors
Always JSON: `{ "message": "..." }` with status 400 (bad input), 401, 403, 404, 409 (duplicate), 500.

## Run and test
```
cd server
npm install
npm run dev
powershell -ExecutionPolicy Bypass -File .\test-api.ps1
```
Needs `server/.env` (see `.env.example`). Never commit `.env`.
