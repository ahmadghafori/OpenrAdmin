import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Avatar, Button, Dropdown, Layout, Menu, Space, Typography, message } from 'antd';
import { AppstoreOutlined, DashboardOutlined, LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined, RobotOutlined, SafetyCertificateOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { authStore } from '../lib/auth';
import { api } from '../lib/api';
import type { UserInfo } from '../types';

const { Header, Sider, Content } = Layout;
const items = [
  { key: '/', icon: <DashboardOutlined />, label: 'نمای کلی' },
  { key: '/models', icon: <RobotOutlined />, label: 'مدل‌ها و ارائه‌دهندگان' },
  { key: '/plans', icon: <AppstoreOutlined />, label: 'پلن‌ها و دسترسی مدل' },
  { key: '/users', icon: <TeamOutlined />, label: 'دسترسی کاربران' }
];

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [msg, contextHolder] = message.useMessage();
  useEffect(() => { api.get<UserInfo>('/api/auth/me').then(r => setUser(r.data)).catch(() => setUser(null)); }, []);
  const logout = async () => {
    try { await api.post('/api/auth/logout'); } catch { /* local session is still cleared */ }
    authStore.clear(); navigate('/login', { replace: true });
  };
  const menu: MenuProps['items'] = [{ key: 'logout', icon: <LogoutOutlined />, label: 'خروج از حساب' }];
  return <Layout className="app-layout">
    {contextHolder}
    <Sider trigger={null} collapsible collapsed={collapsed} className="sidebar" width={252}>
      <div className="brand"><div className="brand-mark">O</div>{!collapsed && <div><b>Openr</b><span>ADMIN CONSOLE</span></div>}</div>
      <div className="side-caption">{!collapsed && 'مدیریت پلتفرم'}</div>
      <Menu mode="inline" selectedKeys={[location.pathname]} items={items} onClick={({key}) => navigate(key)} />
      <div className="sidebar-bottom">
        <SafetyCertificateOutlined /><span>{!collapsed && 'محیط مدیریت امن'}</span>
      </div>
    </Sider>
    <Layout>
      <Header className="topbar">
        <Space size={14}>
          <Button type="text" icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} onClick={() => setCollapsed(!collapsed)} />
          <div className="topbar-title"><Typography.Text strong>کنسول مدیریت Openr</Typography.Text><Typography.Text type="secondary">مدیریت سرویس هوش مصنوعی</Typography.Text></div>
        </Space>
        <Dropdown menu={{ items: menu, onClick: ({key}) => key === 'logout' && logout() }} placement="bottomLeft">
          <Space className="profile" style={{cursor:'pointer'}}>
            <Avatar icon={<UserOutlined />} style={{background:'#dbeafe',color:'#1d4ed8'}} />
            <div className="profile-copy"><b>{user?.name || 'مدیر سیستم'}</b><span>{user?.email || 'مدیر'}</span></div>
          </Space>
        </Dropdown>
      </Header>
      <Content className="page-content"><Outlet /></Content>
      <div className="footer-note">Openr Admin · اتصال API: {import.meta.env.VITE_API_BASE_URL || 'http://api.openr.ir'}</div>
    </Layout>
  </Layout>;
}
