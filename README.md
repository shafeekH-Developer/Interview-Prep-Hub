# Interview Prep Hub

A full-stack web app for saving interview questions, writing your own answers and revising them on a schedule, so nothing is forgotten before the interview.

**Live demo:** https://interview-prep-omega-livid.vercel.app

<p align="center">
  <img src="docs/screenshots/dashboard-dark.png" alt="Dashboard in dark mode" width="900">
</p>

## Screenshots

<table>
  <tr>
    <td align="center"><b>Login (dark)</b><br><img src="docs/screenshots/login-dark.png" alt="Login screen in dark mode"></td>
    <td align="center"><b>Dashboard (light)</b><br><img src="docs/screenshots/dashboard-light.png" alt="Dashboard in light mode"></td>
  </tr>
</table>

<p align="center">
  <b>Your questions</b><br>
  <img src="docs/screenshots/questions-dark.png" alt="List of saved questions with answers" width="900">
</p>

<p align="center">
  <b>On a phone</b><br>
  <img src="docs/screenshots/mobile.png" alt="Dashboard on a phone" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-questions.png" alt="Questions list on a phone" width="260">
</p>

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

   Open http://localhost:3000 and check http://localhost:3000/api/health.

4. Run the tests:

   ```bash
   npx jest
   ```

## Tests

Jest tests cover the rules that decide whether a request is accepted: question validation, password rules and strength, login lockout timing, and password hashing (including checking old bcrypt hashes).

## Project structure

```
src/
  app/
    api/auth/        register, login, logout, me, verify, reset routes
    api/questions/   list, create, update, delete
    page.tsx         dashboard and revision list
  components/        AuthForm, ThemeToggle, terminal-style UI pieces
  lib/               database, auth, email, one-time codes, passwords,
                     lockout, validation (with tests)
  models/            User, Question, Otp (Mongoose)
```

## What I learned

Building this project was practice for TypeScript, Next.js, MongoDB and testing: designing a data model, protecting each user's data, sending email codes safely, handling passwords properly (hashing, lockout, migrating from bcrypt to Argon2id without locking anyone out), deploying with environment variables, and writing tests for the rules that matter.

## Author

Shafeek, BCA graduate based in Kochi, Kerala. Open to full-stack and frontend roles in Kochi, Bengaluru and Chennai.