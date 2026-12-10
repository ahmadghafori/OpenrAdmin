import { useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Spin } from 'antd';
import { authStore } from './lib/auth';
import { AppShell } from './components/AppShell';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ModelsPage } from './pages/ModelsPage';
import { PlansPage } from './pages/PlansPage';
import { UsersPage } from './pages/UsersPage';

function Protected({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [valid, setValid] = useState(false);
  useEffect(() => {
    let alive = true;
    authStore.user().then(() => { if (alive) setValid(true); }).catch(() => { authStore.clear(); if (alive) setValid(false); }).finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);
  if (!ready) return <div className="loading-screen"><Spin size="large" /></div>;
  return valid ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return <BrowserRouter><Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/*" element={<Protected><AppShell /></Protected>}>
      <Route index element={<DashboardPage />} />
      <Route path="models" element={<ModelsPage />} />
      <Route path="plans" element={<PlansPage />} />
      <Route path="users" element={<UsersPage />} />
    </Route>
  </Routes></BrowserRouter>;
}
