# Interview Prep Hub

A full-stack web app for saving interview questions, writing your own answers and revising them on a schedule, so nothing is forgotten before the interview.

**Live demo:** https://interview-prep-omega-livid.vercel.app

![Login screen in dark mode](docs/screenshots/login-dark.png)

| Dashboard (dark) | Dashboard (light) |
| --- | --- |
| ![Dashboard in dark mode](docs/screenshots/dashboard-dark.png) | ![Dashboard in light mode](docs/screenshots/dashboard-light.png) |

![Dashboard on a phone](docs/screenshots/mobile.png)

## Features

- **Accounts with email verification:** register with a 6-digit code sent by email, and reset a forgotten password the same way.
- **Careful password handling:** a strength meter, confirm-password field, show/hide button and a block on common passwords.
- **Private data:** every question belongs to one user, and the server only returns your own questions.
- **Questions and answers:** add, edit and delete questions with topic, difficulty and status (New, Learning, Confident).
- **Spaced revision:** a "Revise today" list shows what is due. Marking a question "Need practice" brings it back tomorrow, and "Confident" brings it back in 7 days.
- **Dashboard:** animated counters and a progress bar show how much you know.
- **Light and dark themes:** follows your system setting on the first visit and remembers your choice.
- **Responsive and animated:** works on phones and desktops, with smooth transitions built with Motion.

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | Next.js 16 (App Router), React, TypeScript |
| Styling | Tailwind CSS, Motion for animations |
| Database | MongoDB Atlas with Mongoose |
| Auth | JWT in an HTTP-only cookie, Argon2id password hashing |
| Email | Nodemailer with Brevo SMTP |
| Testing | Jest |
| Hosting | Vercel (app), MongoDB Atlas (database) |

## Security

- **Password hashing:** passwords are hashed with Argon2id (19 MiB memory, 2 passes), each with its own random salt. Accounts created earlier with bcrypt still work and are upgraded to Argon2id automatically at their next login.
- **Password rules:** at least 8 characters, at least 3 of lowercase, capital, number and symbol, not on a list of common passwords, and not containing the user's name or email. The same rules run in the browser (for instant feedback) and on the server (so they cannot be skipped).
- **Login lockout:** 5 wrong passwords lock the account for 15 minutes. The counter is stored in the database, so it works across serverless instances.
- **Login token:** a signed JWT in an HTTP-only, same-site cookie (secure in production), so page scripts cannot read it.
- **Sessions end after a password change:** each account has a session version that goes up on every reset, so older logins stop working.
- **Email codes:** stored only as hashes, valid for 10 minutes, 5 wrong attempts allowed, and a 60-second wait before asking for another.
- **No account hints:** the login error and the "forgot password" reply are the same whether or not an email has an account, and unknown emails take about as long to answer as real ones.
- **Password-change email:** the owner gets an email whenever the password is reset.
- **Private data:** every question query includes the logged-in user's id, so one user can never read or change another user's data.
- **Secrets:** kept in environment variables, never in the repository.

This is a practice project and has not had a professional security audit.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account and email a code |
| POST | `/api/auth/verify-email` | Confirm the code and log in |
| POST | `/api/auth/resend-code` | Send a new verification code |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Get the logged-in user |
| POST | `/api/auth/forgot-password` | Email a reset code |
| POST | `/api/auth/reset-password` | Set a new password with the code |
| GET, POST | `/api/questions` | List your questions, add a question |
| PUT, DELETE | `/api/questions/[id]` | Update or delete a question |
| GET | `/api/health` | Check the database connection |

## Run it locally

1. Clone the repository and install the packages:

   ```bash
   git clone https://github.com/shafeekH-Developer/Interview-Prep-Hub.git
   cd Interview-Prep-Hub
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the values:

   | Variable | What it is |
   | --- | --- |
   | `MONGODB_URI` | Your MongoDB Atlas connection string, ending in `/interviewhub` |
   | `JWT_SECRET` | A long random string used to sign login tokens |
   | `SMTP_HOST` | `smtp-relay.brevo.com` |
   | `SMTP_PORT` | `587` |
   | `SMTP_USER` | Your Brevo SMTP login |
   | `SMTP_PASS` | Your Brevo SMTP key |
   | `MAIL_FROM` | A sender address verified in Brevo |

   To create a secret for `JWT_SECRET`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

3. Start the app:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000 and check