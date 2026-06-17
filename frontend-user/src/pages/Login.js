import React, { useState } from 'react';
import { Form, Input, Button, message } from 'antd';
import { UserOutlined, LockOutlined, PhoneOutlined, MailOutlined, ShoppingOutlined, StarOutlined, RocketOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const Login = ({ onLogin }) => {
  const [loading, setLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const endpoint = isRegister ? '/user/register' : '/user/login';
      const res = await api.post(endpoint, values);
      if (res.code === 200) {
        if (isRegister) {
          message.success('注册成功，请登录');
          setIsRegister(false);
          form.resetFields();
        } else {
          localStorage.setItem('token', res.data.token);
          localStorage.setItem('user', JSON.stringify({ ...res.data.user, role: 'user' }));
          onLogin({ ...res.data.user, role: 'user' });
          message.success('欢迎回来！');
          navigate('/');
        }
      } else {
        message.error(res.message);
      }
    } catch (error) {
      message.error(error?.response?.data?.message || error?.message || '操作失败，请检查网络连接后重试');
    }
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-left-content">
          <h1>发现好物，尽在掌握</h1>
          <p>浏览海量优质商品，享受便捷的购物体验</p>
          <div className="login-features">
            <div className="login-feature-item">
              <div className="login-feature-icon"><ShoppingOutlined /></div>
              <span className="login-feature-text">海量商品，精选好物</span>
            </div>
            <div className="login-feature-item">
              <div className="login-feature-icon"><StarOutlined /></div>
              <span className="login-feature-text">真实评价，放心购买</span>
            </div>
            <div className="login-feature-item">
              <div className="login-feature-icon"><RocketOutlined /></div>
              <span className="login-feature-text">极速配送，售后无忧</span>
            </div>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-wrapper">
          <div className="login-form-header">
            <h2>{isRegister ? '创建账号' : '欢迎回来'}</h2>
            <p>{isRegister ? '加入我们，发现更多好物' : '登录您的账号继续购物'}</p>
          </div>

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

            {isRegister && (
              <>
                <Form.Item name="name" rules={[{ required: true, message: '请输入姓名' }]}>
                  <Input prefix={<UserOutlined />} placeholder="您的姓名" />
                </Form.Item>
                <Form.Item name="phone" rules={[{ required: true, message: '请输入手机号' }]}>
                  <Input prefix={<PhoneOutlined />} placeholder="手机号" />
                </Form.Item>
                <Form.Item name="email">
                  <Input prefix={<MailOutlined />} placeholder="邮箱（选填）" />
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
