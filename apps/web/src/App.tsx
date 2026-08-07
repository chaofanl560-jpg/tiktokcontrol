import { lazy, Suspense, useEffect, useState } from "react";
import { App as AntApp, Button, Form, Input, Spin, Typography, message } from "antd";
import { Navigate, Route, Routes } from "react-router-dom";
import type { UserSession } from "@tiktokcontrol/contracts";
import { api } from "./api";
import AppShell from "./components/AppShell";
const AccountsPage = lazy(() => import("./pages/AccountsPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const InteractionsPage = lazy(() => import("./pages/InteractionsPage"));
const SystemPage = lazy(() => import("./pages/SystemPage"));
const TemplatesPage = lazy(() => import("./pages/TemplatesPage"));
const VideosPage = lazy(() => import("./pages/VideosPage"));

function LoginPage({ onLogin }: { onLogin: (session: UserSession) => void }) {
  const [submitting, setSubmitting] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const submit = async (values: { username: string; password: string }) => {
    setSubmitting(true);
    try {
      const result = await api.login(values.username, values.password);
      if (!result.ok || !result.session) {
        messageApi.error(result.message ?? "登录失败");
        return;
      }
      onLogin(result.session);
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "登录失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      {contextHolder}
      <section className="login-visual" aria-hidden="true">
        <div className="login-brand-mark">矩</div>
        <div>
          <Typography.Title level={1}>矩阵台</Typography.Title>
          <Typography.Paragraph>多账号数据与互动运营中台</Typography.Paragraph>
        </div>
      </section>
      <section className="login-form-wrap">
        <div className="login-form">
          <Typography.Title level={2}>登录管理端</Typography.Title>
          <Typography.Paragraph type="secondary">当前运行在模拟数据模式</Typography.Paragraph>
          <Form layout="vertical" initialValues={{ username: "admin", password: "admin123" }} onFinish={submit}>
            <Form.Item label="账号" name="username" rules={[{ required: true, message: "请输入账号" }]}>
              <Input size="large" autoComplete="username" />
            </Form.Item>
            <Form.Item label="密码" name="password" rules={[{ required: true, message: "请输入密码" }]}>
              <Input.Password size="large" autoComplete="current-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={submitting}>进入中台</Button>
          </Form>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>();

  useEffect(() => {
    api.getSession().then((result) => setSession(result.session)).catch(() => setSession(null));
  }, []);

  if (session === undefined) {
    return <div className="app-loading"><Spin size="large" /></div>;
  }

  return (
    <AntApp>
      {!session ? (
        <LoginPage onLogin={setSession} />
      ) : (
        <AppShell session={session} onLogout={async () => { await api.logout(); setSession(null); }}>
          <Suspense fallback={<div className="route-loading"><Spin size="large" /></div>}>
            <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/videos" element={<VideosPage />} />
            <Route path="/interactions" element={<InteractionsPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/system" element={<SystemPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AppShell>
      )}
    </AntApp>
  );
}
