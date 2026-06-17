import React, { useState } from 'react';
import { Form, Input, Button, message, Card } from 'antd';
import { LockOutlined, SafetyOutlined } from '@ant-design/icons';
import api from '../api';

const Password = ({ role }) => {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const handleSubmit = async (values) => {
    if (values.newPassword !== values.confirmPassword) {
      return message.error('两次输入的密码不一致');
    }
    setLoading(true);
    const res = await api.put(`/${role}/password`, {
      oldPassword: values.oldPassword,
      newPassword: values.newPassword
    });
    if (res.code === 200) {
      message.success('密码修改成功');
      form.resetFields();
    } else {
      message.error(res.message);
    }
    setLoading(false);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">密码管理</h1>
        <p className="page-subtitle">定期修改密码可以保护您的账号安全</p>
      </div>

      <Card style={{ maxWidth: 500 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <SafetyOutlined style={{ fontSize: 48, color: '#6366f1' }} />
        </div>
        <Form form={form} onFinish={handleSubmit} layout="vertical" size="large">
          <Form.Item 
            name="oldPassword" 
            label="原密码" 
            rules={[{ required: true, message: '请输入原密码' }]}
          >
            <Input.Password 
              prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
              placeholder="请输入原密码"
            />
          </Form.Item>
          <Form.Item 
            name="newPassword" 
            label="新密码" 
            rules={[
              { required: true, message: '请输入新密码' }, 
              { min: 6, message: '密码至少6位' }
            ]}
          >
            <Input.Password 
              prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
              placeholder="请输入新密码（至少6位）"
            />
          </Form.Item>
          <Form.Item 
            name="confirmPassword" 
            label="确认新密码" 
            rules={[{ required: true, message: '请确认新密码' }]}
          >
            <Input.Password 
              prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
              placeholder="请再次输入新密码"
            />
          </Form.Item>
          <Form.Item style={{ marginTop: 32 }}>
            <Button type="primary" htmlType="submit" loading={loading}>
              确认修改
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default Password;
