# MediCore — Hospital Administration Simulator

MediCore is a hospital administration management simulator built with **React, TypeScript, Tailwind CSS v4, Vite, and Express (Node.js)**. It provides a centralized platform for managing patients, doctors, staff, departments, appointments, admissions, beds, pharmacy inventory, billing, and hospital operations.

## Features

- **Hospital Dashboard:** View operational KPIs, patient statistics, today's schedule, bed availability summaries, department metrics, and recent administrative activity.
- **Patient Management:** Register patients, search, edit, archive/restore, and inspect unified administrative profiles.
- **Doctors & Staff Management:** Maintain doctor and hospital staff profiles, qualifications, specializations, department assignments, schedules, and role filters.
- **Department Management:** Create departments, assign department leads, manage contacts and floors, and view operational summary counts.
- **Appointment Management:** Schedule, update, and track patient appointments in list and calendar views with server-side doctor time-slot conflict prevention.
- **Admission & Discharge Management:** Admit patients strictly to available beds and automatically release beds on discharge.
- **Bed & Ward Management:** Create wards and beds, monitor visual availability boards, and control occupied or maintenance bed statuses.
- **Pharmacy & Inventory:** Manage stock levels with a stock-in/out ledger, expiry alerts, and low-stock reorder alerts.
- **Billing Management:** Generate server-calculated invoices with line items, discounts, tax, payment logs, outstanding balance tracking, and printable statements.
- **Reports & Analytics:** Analyze patient registration trends, appointment statistics, bed utilization, department activity, inventory, and billing.
- **Role-Based Access:** Separate Administrator, Receptionist, Doctor, Nurse, and Billing Staff workspaces enforced by server-side session and role middleware.
- **Data Export & Backup:** Export operational records in CSV and JSON formats, and perform full JSON backup/restore in Settings.

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express 4, `tsx`
- **Storage:** Local JSON File Storage (`data/`)

## Storage

MediCore uses local JSON files in the `data/` directory to store user accounts, sessions, patient records, appointments, departments, staff, wards, beds, admissions, inventory, stock transactions, invoices, activities, and settings.

No external database or external API keys are required. Sample fictional data is automatically seeded on first startup.

## Installation

### Prerequisites

- Node.js 20+ (tested on Node.js 22) and `npm`

### Setup & Run

```bash
cd medicore
npm install --legacy-peer-deps
```

Start the development server (Express API + Vite middleware):

```bash
npm run dev
```

Open `http://localhost:3000` (or set `PORT=3006` if port `3000` is in use).

### Production Build

```bash
npm run build
NODE_ENV=production npm start
