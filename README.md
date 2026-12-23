# Placement Management System

A full-stack campus recruitment platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **MongoDB (Mongoose)**.

## Features by Role

- **Student (`/dashboard/student`)**
  - Create and update academic profile (roll number, department, batch year, CGPA, backlogs, skills, resume link).
  - Browse campus job drives with automatic eligibility checking and detailed mismatch reasons.
  - Submit one-click applications and track round-by-round status (`Applied`, `Shortlisted`, `Interview`, `Selected`, `Rejected`) with recruiter remarks.
- **Company / Recruiter (`/dashboard/recruiter`)**
  - Register and submit Company Profile for Placement Officer verification.
  - Create job drives with eligibility criteria (minimum CGPA, max backlogs, allowed departments, batch year, deadline).
  - Review applicants for each drive, update shortlisting rounds, and issue final offers.
- **Placement Officer / Admin (`/dashboard/admin`)**
  - View live placement analytics (placement rate, average & highest CTC, department-wise progress).
  - Approve or reject recruiting companies.
  - Approve pending job drives to open them for students, or close active drives.
  - Search and filter the student directory by department and placement status.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
   *(On Windows PowerShell if `.ps1` scripts are restricted, use `npm.cmd install`.)*

2. Create `.env.local` in the project root (based on `.env.example`):
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/placement_management
   AUTH_SECRET=replace-with-a-secure-random-string-at-least-16-chars
   ADMIN_REGISTRATION_CODE=replace-with-admin-invite-code
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   Or on Windows, double-click **`start-dev.bat`** (which installs dependencies if missing, creates `.env.local` from `.env.example` if needed, and starts the dev server). To run tests, typecheck, lint, and production build in one click, run **`verify.bat`**.
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. Verify database connectivity:
   Visit [http://localhost:3000/api/health?checkDb=true](http://localhost:3000/api/health?checkDb=true).
