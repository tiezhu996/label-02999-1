import React, { useState } from 'react';
import { Routes, Route, useNavigate, Link } from 'react-router-dom';
import { Button, Dropdown, Space, Avatar, Badge } from 'antd';
import { UserOutlined, HeartOutlined, ShoppingOutlined, LogoutOutlined, SettingOutlined, ShopOutlined } from '@ant-design/icons';
import Login from './pages/Login';
import Home from './pages/Home';
import ProductDetail from './pages/ProductDetail';
import Favorites from './pages/Favorites';
import Orders from './pages/Orders';
import Password from './pages/Password';

const App = () => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/');
  };

  const userMenuItems = [
    { 
      key: 'profile', 
      icon: <UserOutlined />, 
      label: (
        <div>
          <div style={{ fontWeight: 500 }}>{user?.name || user?.username}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>查看个人信息</div>
        </div>
      ),
      disabled: true 
    },
    { type: 'divider' },
    { key: 'orders', icon: <ShoppingOutlined />, label: '我的订单', onClick: () => navigate('/orders') },
    { key: 'favorites', icon: <HeartOutlined />, label: '我的收藏', onClick: () => navigate('/favorites') },
    { key: 'password', icon: <SettingOutlined />, label: '修改密码', onClick: () => navigate('/password') },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogout, danger: true }
  ];

  return (
    <div>
      <header className="header">
        <Link to="/" className="logo">
          <ShopOutlined style={{ marginRight: 8 }} />商品浏览系统
        </Link>
        <Space size={20}>
          {user ? (
            <>
              <Button 
                type="text" 
                icon={<HeartOutlined />} 
                onClick={() => navigate('/favorites')}
                style={{ color: '#64748b', fontWeight: 500 }}
              >
                收藏
              </Button>
              <Button 
                type="text" 
                icon={<ShoppingOutlined />} 
                onClick={() => navigate('/orders')}
                style={{ color: '#64748b', fontWeight: 500 }}
              >
                订单
              </Button>
              <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                <Space style={{ cursor: 'pointer', padding: '8px 12px', borderRadius: 12, background: '#f1f5f9' }}>
                  <Avatar 
                    style={{ 
                      background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                      boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)'
                    }} 
                    icon={<UserOutlined />} 
                    size={36}
                  />
                  <span style={{ fontWeight: 500, color: '#334155' }}>
                    {user.name || user.username}
                  </span>
                </Space>
              </Dropdown>
            </>
          ) : (
            <Button type="primary" onClick={() => navigate('/login')} size="large">
              登录 / 注册
            </Button>
          )}
        </Space>
      </header>
      <div style={{ textAlign: 'center', padding: '8px 0', color: '#94a3b8', fontSize: 12 }}>
        v{process.env.REACT_APP_VERSION || 'dev'}
      </div>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login onLogin={setUser} />} />
        <Route path="/product/:id" element={<ProductDetail user={user} />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/orders" element={<Orders user={user} />} />
        <Route path="/password" element={<Password />} />
      </Routes>
    </div>
  );
};

export default App;
