import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import OperationsPage from './pages/OperationsPage';
import TransactionsPage from './pages/TransactionsPage';
import BeneficiariesPage from './pages/BeneficiariesPage';
import AssistantPage from './pages/AssistantPage';
import AdminPage from './pages/AdminPage';

function DashboardShell({ children }) {
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <DashboardShell>
                <DashboardPage />
              </DashboardShell>
            }
          />
          <Route
            path="/dashboard/operations"
            element={
              <DashboardShell>
                <OperationsPage />
              </DashboardShell>
            }
          />
          <Route
            path="/dashboard/transactions"
            element={
              <DashboardShell>
                <TransactionsPage />
              </DashboardShell>
            }
          />
          <Route
            path="/dashboard/beneficiaries"
            element={
              <DashboardShell>
                <BeneficiariesPage />
              </DashboardShell>
            }
          />
          <Route
            path="/dashboard/assistant"
            element={
              <DashboardShell>
                <AssistantPage />
              </DashboardShell>
            }
          />
          <Route
            path="/admin"
            element={
              <DashboardShell>
                <AdminPage />
              </DashboardShell>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
