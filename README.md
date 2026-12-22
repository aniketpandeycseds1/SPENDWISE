# SpendWise – Personal Finance Manager

A full-stack MERN Personal Finance SaaS Dashboard built with React.js, Vite, Tailwind CSS, Node.js, Express.js, MongoDB, Mongoose, JWT authentication, and Recharts. Designed with a clean, Linear/Stripe-inspired fintech UI, light & dark themes, Indian Rupee (`₹`) formatting, and real-time analytics.

---

## Key Features

- **Authentication & Security**: User registration, login/logout, JWT authentication, `bcryptjs` password hashing, protected routes, user-isolated records, profile settings, and password change.
- **Executive Dashboard**: Total Balance, Total Income, Total Expenses, Total Savings, Monthly Savings Rate, Income vs Expense chart, Monthly Spending Trend, Expense Category Breakdown, Recent Transactions, Budget & Goal snapshots, and date presets (`This week`, `This month`, `Last month`, `This year`, `Custom range`).
- **Transaction Management**: Full CRUD with validation, confirmation dialog on delete, search, filters (Type, Category, Payment Method: UPI/Cash/Bank Transfer/Card, Date Range), sorting, pagination, and **CSV Export**.
- **Analytics**: Monthly Income vs Expense comparison, Category-wise Spending Doughnut chart, Monthly Expense Bar chart, Savings Trend Line chart, Highest Spending Category, Average Monthly Expenses, Spending Percentage Breakdown, and Payment Method Mix.
- **Budget Management**: Overall monthly budget and category-wise spending limits with real-time progress bars, remaining budget calculations, configurable alert thresholds, warning banners, and exceeded budget indicators.
- **Savings Goals**: Create goals with target amounts and dates, add funds/contributions, animated progress bars, and separate tracking for ongoing and completed goals.
- **Smart Insights Engine**: Dynamically computes personalized insights from actual database records (highest spending category, month-over-month expense & savings changes, budget proximity alerts, payment method share, and goal milestones).
- **Premium Extras**:
  - Light & Dark mode toggle
  - Recurring transactions (Daily / Weekly / Monthly / Yearly) with automatic processing & manual "Run Now"
  - Interactive Financial Calendar with daily income/expense badges
  - Printable Monthly Financial Report (`@media print` optimized)
  - Real-time Activity Notifications dropdown
  - One-click Demo Account (`demo@spendwise.in` / `Demo@1234`)

---

## Tech Stack

- **Frontend**: React.js (Vite), Tailwind CSS, React Router, Axios, Recharts, Lucide React
- **Backend**: Node.js, Express.js, Express Validator, JSON Web Token (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Database**: MongoDB with Mongoose ODM

---

## Project Structure

```text
SPENDWISE/
├── .env.example
├── README.md
├── backend/
│   ├── config/             # MongoDB connection
│   ├── controllers/        # Auth, Transactions, Dashboard, Analytics, Budgets, Goals, Recurring, Notifications
│   ├── middleware/         # JWT protect, error handler, request validation
│   ├── models/             # Mongoose schemas (User, Transaction, Budget, Goal, RecurringTransaction, Notification)
│   ├── routes/             # Express API routes
│   ├── utils/              # Constants, INR formatter, Insights Engine, Recurring Processor, Seed Data
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/     # Reusable UI, Modals, Charts, SmartInsights, Notifications
    │   ├── context/        # AuthContext, ThemeContext, ToastContext
    │   ├── hooks/          # useDebounce
    │   ├── layouts/        # DashboardLayout (Sidebar + Topbar + Mobile Drawer)
    │   ├── pages/          # Dashboard, Transactions, Analytics, Budgets, Goals, Recurring, Calendar, Report, Settings, Login, Register
    │   ├── services/       # Axios API client & endpoint services
    │   └── utils/          # INR currency & date formatters, category/color constants
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## Prerequisites

1. **Node.js** (v18 or higher recommended) and **npm**
2. **MongoDB** (Local MongoDB Community Server running on `mongodb://127.0.0.1:27017` or a MongoDB Atlas URI)

---

## Installation & Local Setup

### 1. Configure Environment Variables

Copy `.env.example` into `backend/.env`:

```bash
cp .env.example backend/.env
```

Edit `backend/.env` if needed:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/spendwise
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### 2. Install Dependencies

Install backend packages:

```bash
cd backend
npm install
```

Install frontend packages:

```bash
cd ../frontend
npm install
```

### 3. Seed Demo Data (Optional / Recommended for Review)

From the `backend` folder, run:

```bash
npm run seed
```

This creates a demo user with 6 months of realistic Indian personal finance transactions, budgets, savings goals, recurring rules, and notifications:
- **Email**: `demo@spendwise.in`
- **Password**: `Demo@1234`

*(You can also click **"Try One-Click Demo Account"** directly on the Login page!)*

---

## How to Run the Project in VS Code

1. **Open the Project**: Launch VS Code -> `File > Open Folder...` -> select the `SPENDWISE` folder.
2. **Verify MongoDB is Running**:
   - On Windows, ensure the `MongoDB` service is running (Services app or `Get-Service MongoDB`).
   - On macOS/Linux, start `mongod` or your MongoDB service.
3. **Open Two Integrated Terminals** in VS Code (`Ctrl + ~` or `Terminal > New Terminal`, then click the Split Terminal icon):
   - **Terminal 1 (Backend API)**:
     ```bash
     cd backend
     npm run dev
     ```
     You should see: `SpendWise server running in development mode on port 5000` and `MongoDB Connected: 127.0.0.1`.
   - **Terminal 2 (Frontend Vite App)**:
     ```bash
     cd frontend
     npm run dev
     ```
     Vite will start on `http://localhost:5173` (API requests to `/api` are automatically proxied to `http://localhost:5000`).
4. **Open in Browser**: Visit [http://localhost:5173](http://localhost:5173) and either register a new account or click **"Try One-Click Demo Account"**.

---

## REST API Overview

| Module | Endpoints |
| :--- | :--- |
| **Auth & Profile** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `GET /api/auth/profile`, `PUT /api/auth/profile`, `PUT /api/auth/password` |
| **Dashboard** | `GET /api/dashboard?preset=month` (`week`, `month`, `lastMonth`, `year`, `custom`) |
| **Transactions** | `GET /api/transactions`, `POST /api/transactions`, `PUT /api/transactions/:id`, `DELETE /api/transactions/:id`, `GET /api/transactions/export/csv` |
| **Analytics** | `GET /api/analytics?months=6` |
| **Budgets** | `GET /api/budgets?month=&year=`, `POST /api/budgets`, `PUT /api/budgets/:id`, `DELETE /api/budgets/:id` |
| **Savings Goals** | `GET /api/goals`, `POST /api/goals`, `PUT /api/goals/:id`, `PATCH /api/goals/:id/contribute`, `DELETE /api/goals/:id` |
| **Recurring** | `GET /api/recurring`, `POST /api/recurring`, `PUT /api/recurring/:id`, `POST /api/recurring/:id/run`, `DELETE /api/recurring/:id` |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications` |
