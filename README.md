# BankSphere AI — AI-Powered Bank Management System

BankSphere AI is an educational, full-stack Bank Management System built with **PostgreSQL (Prisma ORM), Express.js, React, and Node.js**, featuring a **Remote Model Context Protocol (MCP)** server and an **AI Banking Assistant**. Users can perform core banking operations through a clean **black and offwhite** web dashboard or through natural-language prompts that invoke real MCP tools with mandatory user confirmation for balance-changing actions.

> **Disclaimer:** This is an educational banking simulation. It does not connect to real banking networks or process real payments. All accounts, balances, and transactions are fictional demo data.

---

## 1. Problem Statement & Objectives

### Problem Statement
Traditional banking simulations demonstrate basic CRUD operations but lack AI-native tool integration, protocol-level interoperability (Remote MCP), and strict server-side authorization for AI-driven financial actions.

### Project Objectives
1. Build a responsive full-stack banking web application using **React, Express.js, Node.js, and PostgreSQL (Prisma)**.
2. Implement secure session-based authentication (JWT in `HttpOnly` cookies + `bcryptjs` password hashing) with Role-Based Access Control (`CUSTOMER` and `ADMIN`).
3. Ensure ACID-compliant atomic balance updates and race-condition protection using `prisma.$transaction`.
4. Build a **Remote MCP Server** using `@modelcontextprotocol/sdk` exposed over **Streamable HTTP** (`/api/mcp`) for Vercel serverless compatibility.
5. Integrate an **AI Banking Assistant** that connects to the Remote MCP endpoint and requires explicit user confirmation before executing deposits, withdrawals, or transfers.

---

## 2. Key Features

- **Authentication & RBAC:** Registration (with ₹10,000 demo welcome balance), Login, Logout, protected routes, and `CUSTOMER` vs `ADMIN` roles.
- **Customer Dashboard:** Account holder profile, demo account number (`BSAI...`), current balance, total deposits, total withdrawals, and recent transactions.
- **Banking Operations:** Deposit, Withdraw, Transfer between demo accounts, Beneficiary management, and searchable/filterable Transaction History.
- **Admin Console:** View all customers, total bank liquidity, system transactions, and manage account status (`ACTIVE`, `FROZEN`, `CLOSED`).
- **AI Banking Assistant:** Natural-language chat interface connected to Remote MCP tools with a **Confirm & Execute** gate for mutating operations.
- **Remote MCP Server:** 9 validated, authenticated MCP tools exposed via Streamable HTTP (`/api/mcp`).

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4 (Black & Offwhite theme), React Router v7, Lucide Icons |
| **Backend** | Node.js, Express.js, Zod, Helmet, Cookie-Parser |
| **Database** | PostgreSQL (Neon / Vercel Postgres) with Prisma ORM |
| **Authentication** | `bcryptjs` password hashing, `jsonwebtoken` (JWT in `HttpOnly` cookies & Bearer tokens) |
| **MCP Server** | `@modelcontextprotocol/sdk` (`McpServer` + `StreamableHTTPServerTransport` + `StreamableHTTPClientTransport`) |
| **AI Integration** | OpenAI-compatible Chat Completions API with tool-calling + intent fallback |
| **Deployment** | Vercel (`vercel.json` + `/api/[...path].js` serverless catch-all) |

---

## 4. System Architecture

```mermaid
flowchart LR
    User["User (Browser)"] -->|HTTPS / Cookies| React["React + Tailwind UI (Vite)"]
    React -->|/api/auth, /api/banking, /api/admin| Express["Express.js Backend"]
    React -->|/api/assistant| AI["AI Banking Assistant"]
    AI -->|StreamableHTTPClientTransport + Bearer JWT| MCPHTTP["Remote MCP Endpoint (/api/mcp)"]
    ExtClient["External MCP Client"] -->|Streamable HTTP + Bearer JWT| MCPHTTP
    MCPHTTP --> MCP["BankSphere MCP Server (9 Tools)"]
    Express --> Service["Shared Banking Service"]
    MCP --> Service
    Service -->|prisma.$transaction| Postgres[("PostgreSQL (Neon / Vercel)")]
```

---

## 5. Project Folder Structure

```text
oci_practical_ai/
├── api/
│   └── [...path].js              # Vercel serverless catch-all entry point
├── prisma/
│   └── schema.prisma             # PostgreSQL Prisma schema
├── client/                       # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout.jsx        # Responsive sidebar & mobile navigation
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # Session state & auth actions
│   │   ├── lib/
│   │   │   └── api.js            # Fetch wrapper & INR formatter
│   │   ├── pages/
│   │   │   ├── AdminPage.jsx
│   │   │   ├── AssistantPage.jsx
│   │   │   ├── BeneficiariesPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── OperationsPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   └── TransactionsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                       # Node.js + Express + MCP backend
│   ├── src/
│   │   ├── config/
│   │   │   └── prisma.js         # PrismaClient singleton
│   │   ├── mcp/
│   │   │   └── mcpServer.js      # 9 MCP tools with Zod schemas
│   │   ├── middleware/
│   │   │   └── auth.js           # JWT cookie & Bearer verification
│   │   ├── routes/
│   │   │   ├── adminRoutes.js
│   │   │   ├── assistantRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── bankingRoutes.js
│   │   │   └── mcpRoutes.js      # Remote Streamable HTTP MCP endpoint
│   │   ├── services/
│   │   │   ├── aiAssistant.js    # LLM + Remote MCP client orchestration
│   │   │   └── bankingService.js # Core atomic banking logic
│   │   ├── index.js              # Express app
│   │   └── seed.js               # Demo data seeder
│   ├── tests/
│   │   └── banksphere.test.js    # MCP tool registration tests
│   └── package.json
├── .env.example
├── .gitignore
├── package.json
├── vercel.json
└── README.md
```

---

## 6. Database Schema & Relationships

Defined in [prisma/schema.prisma](prisma/schema.prisma):
- **User**: `id`, `fullName`, `email` (unique), `passwordHash`, `phone`, `role` (`CUSTOMER` | `ADMIN`)
- **Account**: `id`, `userId`, `accountNumber` (unique, e.g., `BSAI10000001`), `accountType` (`SAVINGS` | `CHECKING`), `balance`, `currency` (`INR`), `status` (`ACTIVE` | `FROZEN` | `CLOSED`)
- **Transaction**: `id`, `referenceId` (unique), `idempotencyKey` (unique), `type` (`DEPOSIT` | `WITHDRAWAL` | `TRANSFER`), `amount`, `status`, `senderAccountId`, `receiverAccountId`, `description`, `balanceAfter`
- **Beneficiary**: `id`, `userId`, `name`, `accountNumber`, `bankName`, `nickname`
- **AuditLog**: `id`, `userId`, `action`, `resource`, `details`, `source` (`WEB` | `MCP` | `AI_ASSISTANT` | `SYSTEM`)

---

## 7. Remote MCP Server Architecture & Tools

The MCP server is built with `@modelcontextprotocol/sdk` and exposed at `/api/mcp` using `StreamableHTTPServerTransport` (stateless mode for Vercel compatibility). Every request is authenticated via JWT, and `userId` is bound on the server so the AI model can never access another user's account.

| # | Tool Name | Description |
| :--- | :--- | :--- |
| 1 | `get_account_details` | Retrieve details of the authenticated user's bank account |
| 2 | `check_balance` | Check current balance of the primary demo account |
| 3 | `get_customer_details` | Retrieve customer profile and linked accounts |
| 4 | `get_transactions` | List recent transactions with optional type/status/search filters |
| 5 | `deposit_money` | Deposit INR into the primary demo account |
| 6 | `withdraw_money` | Withdraw INR with atomic balance check |
| 7 | `transfer_money` | Transfer INR to another demo account |
| 8 | `create_beneficiary` | Save a demo beneficiary account |
| 9 | `get_beneficiaries` | List all saved beneficiaries |

---

## 8. AI Assistant Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Assistant UI
    participant AI as /api/assistant/chat
    participant MCP as Remote MCP (/api/mcp)
    U->>UI: "Transfer ₹2,000 to BSAI10000002"
    UI->>AI: POST /api/assistant/chat
    AI-->>UI: requiresConfirmation: true (pendingAction)
    UI-->>U: Show Confirm & Execute Card
    U->>UI: Clicks "Confirm & Execute"
    UI->>AI: POST /api/assistant/confirm
    AI->>MCP: callTool("transfer_money", args)
    MCP-->>AI: Transaction reference & newBalance
    AI-->>UI: Success message
```

---

## 9. Local Installation & Setup

### Prerequisites
- Node.js v20+
- PostgreSQL database (local or **Neon** / **Vercel Postgres** connection string)

### Installation
```bash
git clone https://github.com/anshika1179/oci_practical_ai.git
cd oci_practical_ai
npm install
npm --prefix server install
npm --prefix client install
```

### Environment Variables
Copy `.env.example` to `.env` in the root (and/or `server/.env`) and configure:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgresql://user:password@ep-example.us-east-2.aws.neon.tech/banksphere_ai?sslmode=require
JWT_SECRET=replace-with-a-64-char-random-secret-key
MCP_SERVER_URL=http://localhost:5000/api/mcp
LLM_API_KEY=your-llm-api-key
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
```

### Database Setup & Seed Demo Data
```bash
npx prisma db push
npm run seed
```
Demo credentials created by the seeder:
- **Customer:** `anshika1179@banksphere.demo` / `Demo@1234`
- **Admin:** `admin@banksphere.demo` / `Admin@1234`

### Run Locally
```bash
npm run dev:server
npm run dev:client
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`
- Remote MCP Endpoint: `http://localhost:5000/api/mcp`

---

## 10. Testing & Production Build

```bash
npm test
npm run build
```

---

## 11. Vercel Deployment

1. Push the repository to GitHub.
2. Import the repository in **Vercel** and connect a **Neon** / **Vercel Postgres** database.
3. Set Environment Variables in Vercel: `DATABASE_URL`, `JWT_SECRET`, `MCP_SERVER_URL` (`https://<your-vercel-domain>/api/mcp`), `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `VERCEL=1`.
4. `vercel.json` builds `client/dist` and routes `/api/*` to `api/[...path].js`.
5. Connect external MCP clients to `https://<your-vercel-domain>/api/mcp` with `Authorization: Bearer <your-jwt-token>`.

---

## 12. Screenshots

- `[Placeholder: Customer Dashboard]`
- `[Placeholder: Banking Operations (Deposit / Withdraw / Transfer)]`
- `[Placeholder: AI Banking Assistant with Confirmation Gate]`
- `[Placeholder: Admin Console]`

---

## 13. Future Improvements

- Multi-currency demo accounts and exchange rate simulation.
- Scheduled recurring transfers and standing instructions.
- Exportable PDF/CSV bank statements.
