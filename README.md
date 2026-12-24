# BankSphere AI — AI-Powered Bank Management System

BankSphere AI is an educational, full-stack **MERN** (MongoDB, Express.js, React, Node.js) Bank Management System with a custom **Model Context Protocol (MCP)** server and an **AI Banking Assistant**. Users can perform core banking operations through a modern web dashboard or through natural-language prompts that invoke real MCP tools with mandatory user confirmation for balance-changing actions.

> **Disclaimer:** This is an educational banking simulation. It does not connect to real banking networks or process real payments. All accounts, balances, and transactions are fictional demo data.

---

## 1. Problem Statement & Objectives

### Problem Statement
Traditional banking simulations demonstrate basic CRUD operations but lack AI-native tool integration, protocol-level interoperability (MCP), and strict server-side authorization for AI-driven financial actions.

### Project Objectives
1. Build a responsive full-stack banking web application using the **MERN** stack (JavaScript).
2. Implement secure session-based authentication (JWT in `HttpOnly` cookies + `bcryptjs` password hashing) with Role-Based Access Control (`CUSTOMER` and `ADMIN`).
3. Ensure atomic balance updates and race-condition protection in MongoDB.
4. Build a dedicated **MCP Server** using the official `@modelcontextprotocol/sdk` exposed over **Streamable HTTP** (`/api/mcp`) for Vercel compatibility.
5. Integrate an **AI Banking Assistant** that invokes real MCP tools and requires explicit user confirmation before executing deposits, withdrawals, or transfers.

---

## 2. Key Features

- **Authentication & RBAC:** Registration (with ₹10,000 demo welcome balance), Login, Logout, protected routes, and `CUSTOMER` vs `ADMIN` roles.
- **Customer Dashboard:** Account holder profile, demo account number (`BSAI...`), current balance, total deposits, total withdrawals, and recent transactions.
- **Banking Operations:** Deposit, Withdraw, Transfer between demo accounts, Beneficiary management, and searchable/filterable Transaction History.
- **Admin Console:** View all customers, total bank liquidity, system transactions, and manage account status (`ACTIVE`, `FROZEN`, `CLOSED`).
- **AI Banking Assistant:** Natural-language chat interface connected to MCP tools with a **Confirm & Execute** gate for mutating operations.
- **Custom MCP Server:** 9 validated, authenticated MCP tools exposed via Streamable HTTP (`/api/mcp`).

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router v7, Lucide Icons |
| **Backend** | Node.js, Express.js, Zod, Helmet, Cookie-Parser |
| **Database** | MongoDB with Mongoose ODM |
| **Authentication** | `bcryptjs` password hashing, `jsonwebtoken` (JWT in `HttpOnly` cookies) |
| **MCP Server** | `@modelcontextprotocol/sdk` (`McpServer` + `StreamableHTTPServerTransport`) |
| **AI Integration** | OpenAI-compatible Chat Completions API with tool-calling + intent fallback |
| **Deployment** | Vercel (`vercel.json` + `/api/index.js` serverless entry) |

---

## 4. System Architecture

```mermaid
flowchart LR
    User["User (Browser)"] -->|HTTPS / Cookies| React["React + Tailwind UI (Vite)"]
    React -->|/api/auth, /api/banking, /api/admin| Express["Express.js Backend"]
    React -->|/api/assistant| AI["AI Banking Assistant"]
    AI -->|InMemory MCP Client| MCP["BankSphere MCP Server (9 Tools)"]
    ExtClient["External MCP Client"] -->|Streamable HTTP + Bearer JWT| MCPHTTP["/api/mcp Endpoint"]
    MCPHTTP --> MCP
    Express --> Service["Shared Banking Service"]
    MCP --> Service
    Service -->|Atomic Updates & AuditLog| MongoDB[("MongoDB")]
```

---

## 5. Project Folder Structure

```text
oci_practical_ai/
├── api/
│   └── index.js                  # Vercel serverless entry point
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
│   │   │   └── db.js             # Cached MongoDB connection
│   │   ├── mcp/
│   │   │   └── mcpServer.js      # 9 MCP tools with Zod schemas
│   │   ├── middleware/
│   │   │   └── auth.js           # JWT cookie & Bearer verification
│   │   ├── models/
│   │   │   ├── Account.js
│   │   │   ├── AuditLog.js
│   │   │   ├── Beneficiary.js
│   │   │   ├── Transaction.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── adminRoutes.js
│   │   │   ├── assistantRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── bankingRoutes.js
│   │   │   └── mcpRoutes.js      # Streamable HTTP MCP endpoint
│   │   ├── services/
│   │   │   ├── aiAssistant.js    # LLM + MCP tool orchestration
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

- **User**: `fullName`, `email` (unique), `passwordHash`, `phone`, `role` (`CUSTOMER` | `ADMIN`)
- **Account**: `userId` (ref `User`), `accountNumber` (unique, e.g., `BSAI10000001`), `accountType` (`SAVINGS` | `CHECKING`), `balance`, `currency` (`INR`), `status` (`ACTIVE` | `FROZEN` | `CLOSED`)
- **Transaction**: `referenceId` (unique), `idempotencyKey` (unique, sparse), `type` (`DEPOSIT` | `WITHDRAWAL` | `TRANSFER`), `amount`, `status`, `senderAccountId` (ref `Account`), `receiverAccountId` (ref `Account`), `description`, `balanceAfter`
- **Beneficiary**: `userId` (ref `User`), `name`, `accountNumber`, `bankName`, `nickname`
- **AuditLog**: `userId` (ref `User`), `action`, `resource`, `details`, `source` (`WEB` | `MCP` | `AI_ASSISTANT` | `SYSTEM`)

---

## 7. MCP Server Architecture & Tools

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
    participant MCP as MCP Server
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

## 9. API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Banking**: `GET /api/banking/dashboard`, `POST /api/banking/deposit`, `POST /api/banking/withdraw`, `POST /api/banking/transfer`, `GET /api/banking/transactions`, `GET /api/banking/beneficiaries`, `POST /api/banking/beneficiaries`, `DELETE /api/banking/beneficiaries/:id`
- **Admin**: `GET /api/admin/stats`, `GET /api/admin/customers`, `PATCH /api/admin/accounts/:id/status`, `GET /api/admin/transactions`
- **AI & MCP**: `POST /api/assistant/chat`, `POST /api/assistant/confirm`, `ALL /api/mcp`

---

## 10. Local Installation & Setup

### Prerequisites
- Node.js v20+
- MongoDB (local instance or MongoDB Atlas URI)

### Installation
```bash
git clone https://github.com/anshika1179/oci_practical_ai.git
cd oci_practical_ai
npm --prefix server install
npm --prefix client install
```

### Environment Variables
Copy `.env.example` to `.env` in the root (and/or `server/.env`) and configure:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/banksphere_ai
JWT_SECRET=replace-with-a-64-char-random-secret-key
LLM_API_KEY=your-llm-api-key
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
```

### Seed Demo Data
```bash
npm run seed
```
Demo credentials created by the seeder:
- **Customer:** `aarav@banksphere.demo` / `Demo@1234`
- **Admin:** `admin@banksphere.demo` / `Admin@1234`

### Run Locally
Start the backend and frontend in separate terminals:
```bash
npm run dev:server
npm run dev:client
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`
- MCP Endpoint: `http://localhost:5000/api/mcp`

---

## 11. Testing

Run the automated MCP server test suite and production frontend build:
```bash
npm test
npm run build
```

---

## 12. Vercel Deployment

1. Push the repository to GitHub.
2. Import the repository in **Vercel**.
3. Set the Environment Variables in Vercel Project Settings (`MONGODB_URI`, `JWT_SECRET`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `VERCEL=1`).
4. `vercel.json` automatically builds `client/dist` and routes `/api/*` to `api/index.js`.
5. Connect external MCP clients to `https://<your-vercel-domain>/api/mcp` with `Authorization: Bearer <your-jwt-token>`.

---

## 13. Screenshots

- `[Placeholder: Customer Dashboard]`
- `[Placeholder: Banking Operations (Deposit / Withdraw / Transfer)]`
- `[Placeholder: AI Banking Assistant with Confirmation Gate]`
- `[Placeholder: Admin Console]`

---

## 14. Future Improvements

- Multi-currency demo accounts and exchange rate simulation.
- Scheduled recurring transfers and standing instructions.
- Exportable PDF/CSV bank statements.
