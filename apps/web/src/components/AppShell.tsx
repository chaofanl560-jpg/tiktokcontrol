import { useEffect, useState, type ReactNode } from "react";
import { Avatar, Badge, Button, Drawer, Dropdown, Layout, Menu, Space, Tag, Tooltip, Typography } from "antd";
import {
  BarChart3,
  ChevronDown,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  MessageSquareText,
  Settings2,
  UsersRound,
  Video,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import type { UserSession } from "@tiktokcontrol/contracts";

const { Header, Sider, Content } = Layout;

const navigation = [
  { key: "/", icon: <LayoutDashboard size={18} />, label: "数据总览" },
  { key: "/accounts", icon: <UsersRound size={18} />, label: "账号管理" },
  { key: "/videos", icon: <Video size={18} />, label: "视频分析" },
  { key: "/interactions", icon: <MessageSquareText size={18} />, label: "互动工作台" },
  { key: "/templates", icon: <BarChart3 size={18} />, label: "话术中心" },
  { key: "/system", icon: <Settings2 size={18} />, label: "系统状态" },
];

function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">矩</span>
      <span className="brand-name">矩阵台</span>
    </div>
  );
}

export default function AppShell({ session, onLogout, children }: { session: UserSession; onLogout: () => Promise<void>; children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(window.innerWidth < 900);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const update = () => setMobile(window.innerWidth < 900);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const menu = (
    <Menu
      mode="inline"
      selectedKeys={[location.pathname]}
      items={navigation}
      onClick={({ key }) => {
        navigate(key);
        setDrawerOpen(false);
      }}
    />
  );

  return (
    <Layout className="app-layout">
      {!mobile && (
        <Sider width={232} theme="light" className="app-sider">
          <Brand />
          <div className="workspace-label">运营管理</div>
          {menu}
          <div className="sider-status">
            <Badge status="processing" />
            <div>
              <div>模拟模式</div>
              <span>未连接真实抖音接口</span>
            </div>
          </div>
        </Sider>
      )}

      <Layout>
        <Header className="app-header">
          <Space size={12}>
            {mobile && (
              <Tooltip title="打开导航">
                <Button type="text" icon={<MenuIcon size={20} />} onClick={() => setDrawerOpen(true)} aria-label="打开导航" />
              </Tooltip>
            )}
            {mobile && <Brand />}
            {!mobile && (
              <>
                <Typography.Text strong>默认运营空间</Typography.Text>
                <Tag color="blue">MOCK</Tag>
              </>
            )}
          </Space>

          <Dropdown
            menu={{
              items: [
                { key: "profile", icon: <CircleUserRound size={16} />, label: session.displayName, disabled: true },
                { type: "divider" },
                { key: "logout", icon: <LogOut size={16} />, label: "退出登录", onClick: () => void onLogout() },
              ],
            }}
          >
            <Button type="text" className="user-menu">
              <Avatar size={28}>{session.displayName.slice(0, 1)}</Avatar>
              {!mobile && <span>{session.displayName}</span>}
              <ChevronDown size={14} />
            </Button>
          </Dropdown>
        </Header>

        <Content className="app-content">{children}</Content>
      </Layout>

      <Drawer placement="left" width={280} open={drawerOpen} onClose={() => setDrawerOpen(false)} styles={{ body: { padding: 0 } }} title={<Brand />}>
        <div className="workspace-label mobile">运营管理</div>
        {menu}
      </Drawer>
    </Layout>
  );
}
