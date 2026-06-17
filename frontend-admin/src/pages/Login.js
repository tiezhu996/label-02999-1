import React, { useState } from 'react';
import { Form, Input, Button, message, Tabs } from 'antd';
import { UserOutlined, LockOutlined, ShopOutlined, PhoneOutlined, EnvironmentOutlined, BarChartOutlined, SafetyCertificateOutlined, AppstoreOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const Login = ({ onLogin }) => {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('admin');
  const [isRegister, setIsRegister] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const handleTabChange = (key) => {
    setActiveTab(key);
    form.resetFields();
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const endpoint = isRegister ? `/${activeTab}/register` : `/${activeTab}/login`;
      const res = await api.post(endpoint, values);
      if (res.code === 200) {
        if (isRegister) {
          message.success('注册成功，请登录');
          setIsRegister(false);
          form.resetFields();
        } else {
          localStorage.setItem('token', res.data.token);
          localStorage.setItem('user', JSON.stringify({ ...res.data.user, role: activeTab }));
          onLogin({ ...res.data.user, role: activeTab });
          message.success('欢迎回来！');
          navigate(activeTab === 'admin' ? '/users' : '/products');
        }
      } else {
        message.error(res.message);
      }
    } catch (error) {
      message.error(error?.message || '操作失败，请检查网络连接后重试');
    }
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-left-content">
          <h1>商品信息管理系统</h1>
          <p>高效管理商品、订单、用户与商家的一站式解决方案</p>
          <div className="login-features">
            <div className="login-feature-item">
              <div className="login-feature-icon"><BarChartOutlined /></div>
              <span className="login-feature-text">全面的数据管理与实时分析</span>
            </div>
            <div className="login-feature-item">
              <div className="login-feature-icon"><SafetyCertificateOutlined /></div>
              <span className="login-feature-text">多角色权限控制，安全可靠</span>
            </div>
            <div className="login-feature-item">
              <div className="login-feature-icon"><AppstoreOutlined /></div>
              <span className="login-feature-text">商品全生命周期管理</span>
            </div>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-wrapper">
          <div className="login-form-header">
            <h2>{isRegister ? '创建账号' : '欢迎回来'}</h2>
            <p>{isRegister ? '填写信息完成注册' : '请登录您的管理账号'}</p>
          </div>

          <Tabs
            activeKey={activeTab}
            onChange={handleTabChange}
            centered
            items={[
              { key: 'admin', label: '管理员' },
              { key: 'merchant', label: '商家' }
            ]}
            style={{ marginBottom: 28 }}
          />

          <Form form={form} onFinish={handleSubmit} size="large" layout="vertical">
            <Form.Item
              name="username"
              rules={[{ required: true, message: '请输入用户名' }]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder="用户名"
              />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="密码"
              />
            </Form.Item>

            {isRegister && activeTab === 'merchant' && (
              <>
                <Form.Item name="shop_name" rules={[{ required: true, message: '请输入店铺名称' }]}>
                  <Input prefix={<ShopOutlined />} placeholder="店铺名称" />
                </Form.Item>
                <Form.Item name="category" rules={[{ required: true, message: '请输入主营类目' }]}>
                  <Input placeholder="主营类目" />
                </Form.Item>
                <Form.Item name="phone" rules={[{ required: true, message: '请输入手机号' }]}>
                  <Input prefix={<PhoneOutlined />} placeholder="手机号" />
                </Form.Item>
                <Form.Item name="address" rules={[{ required: true, message: '请输入商家地址' }]}>
                  <Input prefix={<EnvironmentOutlined />} placeholder="商家地址" />
                </Form.Item>
              </>
            )}

            {isRegister && activeTab === 'admin' && (
              <>
                <Form.Item name="name">
                  <Input prefix={<UserOutlined />} placeholder="姓名（选填）" />
                </Form.Item>
                <Form.Item name="phone">
                  <Input prefix={<PhoneOutlined />} placeholder="手机号（选填）" />
                </Form.Item>
              </>
            )}

            <Form.Item style={{ marginTop: 8 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                block
                style={{ height: 44, fontSize: 15, fontWeight: 600 }}
              >
                {isRegister ? '立即注册' : '登录'}
              </Button>
            </Form.Item>
          </Form>

          <div className="login-form-footer">
            <span>{isRegister ? '已有账号？' : '还没有账号？'}</span>
            <button
              className="link-btn"
              onClick={() => { setIsRegister(!isRegister); form.resetFields(); }}
            >
              {isRegister ? '返回登录' : '立即注册'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
