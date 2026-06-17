import React, { useState } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Button, Dropdown, message, Avatar, Space } from 'antd';
import { 
  UserOutlined, ShopOutlined, AppstoreOutlined, FileTextOutlined, 
  SettingOutlined, LogoutOutlined, DashboardOutlined, SafetyOutlined,
  CommentOutlined, CustomerServiceOutlined, HistoryOutlined, KeyOutlined,
  DatabaseOutlined, SafetyCertificateOutlined, ShoppingCartOutlined
} from '@ant-design/icons';
import Login from './pages/Login';
import Users from './pages/Users';
import Merchants from './pages/Merchants';
import Categories from './pages/Categories';
import Products from './pages/Products';
import Reviews from './pages/Reviews';
import Complaints from './pages/Complaints';
import AfterSales from './pages/AfterSales';
import Orders from './pages/Orders';
import Logs from './pages/Logs';
import Password from './pages/Password';
import Roles from './pages/Roles';

const { Header, Sider, Content } = Layout;

const App = () => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
    message.success('已退出登录');
  };

  if (!user && location.pathname !== '/login') {
    return <Navigate to="/login" />;
  }

  if (location.pathname === '/login') {
    return <Login onLogin={setUser} />;
  }

  const adminMenus = [
    { key: '/users', icon: <UserOutlined />, label: '用户管理' },
    { key: '/merchants', icon: <ShopOutlined />, label: '商家管理' },
    { key: '/categories', icon: <AppstoreOutlined />, label: '分类管理' },
    { key: '/products', icon: <DashboardOutlined />, label: '商品管理' },
    { key: '/orders', icon: <ShoppingCartOutlined />, label: '订单管理' },
    { key: '/reviews', icon: <CommentOutlined />, label: '评价管理' },
    { key: '/complaints', icon: <FileTextOutlined />, label: '投诉管理' },
    { key: '/aftersales', icon: <CustomerServiceOutlined />, label: '售后管理' },
    { key: '/roles', icon: <SafetyOutlined />, label: '角色权限' },
    { key: '/logs', icon: <HistoryOutlined />, label: '操作日志' },
    { key: '/password', icon: <KeyOutlined />, label: '密码管理' },
  ];

  const merchantMenus = [
    { key: '/products', icon: <AppstoreOutlined />, label: '商品管理' },
    { key: '/orders', icon: <ShoppingCartOutlined />, label: '订单管理' },
    { key: '/reviews', icon: <CommentOutlined />, label: '评价管理' },
    { key: '/aftersales', icon: <CustomerServiceOutlined />, label: '售后处理' },
    { key: '/logs', icon: <HistoryOutlined />, label: '操作日志' },
    { key: '/password', icon: <KeyOutlined />, label: '密码管理' },
  ];

  const menus = user?.role === 'admin' ? adminMenus : merchantMenus;

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: '个人信息', disabled: true },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogout }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        collapsible 
        collapsed={collapsed} 
        onCollapse={setCollapsed}
        width={220}
        style={{ 
          background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
          boxShadow: '4px 0 24px rgba(0, 0, 0, 0.15)'
        }}
      >
        <div className="sidebar-logo">
          {collapsed ? <DatabaseOutlined /> : (user?.role === 'admin' ? <><SafetyCertificateOutlined /> 管理后台</> : <><ShopOutlined /> 商家后台</>)}
        </div>
        <Menu 
          theme="dark" 
          mode="inline" 
          selectedKeys={[location.pathname]} 
          items={menus} 
          onClick={({ key }) => navigate(key)}
          style={{ marginTop: 8 }}
        />
        <div style={{ position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center', color: '#475569', fontSize: 12 }}>
          v{process.env.REACT_APP_VERSION || 'dev'}
        </div>
      </Sider>
      <Layout>
        <Header className="layout-header">
          <div className="layout-logo">
            商品信息管理系统
          </div>
          <Space size={16}>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar 
                  style={{ 
                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                    boxShadow: '0 2px 8px rgba(99, 102, 241, 0.35)'
                  }} 
                  icon={<UserOutlined />} 
                />
                <span style={{ fontWeight: 500, color: '#334155' }}>
                  {user?.name || user?.username}
                </span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ margin: 24, minHeight: 280 }}>
          <Routes>
            <Route path="/users" element={<Users />} />
            <Route path="/merchants" element={<Merchants />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/products" element={<Products role={user?.role} userId={user?.id} />} />
            <Route path="/orders" element={<Orders role={user?.role} userId={user?.id} />} />
            <Route path="/reviews" element={<Reviews role={user?.role} userId={user?.id} />} />
            <Route path="/complaints" element={<Complaints />} />
            <Route path="/aftersales" element={<AfterSales role={user?.role} userId={user?.id} />} />
            <Route path="/logs" element={<Logs />} />
            <Route path="/password" element={<Password role={user?.role} />} />
            <Route path="/roles" element={<Roles />} />
            <Route path="*" element={<Navigate to={user?.role === 'admin' ? '/users' : '/products'} />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  );
};

export default App;
