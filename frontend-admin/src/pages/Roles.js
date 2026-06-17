import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Form, Input, Checkbox, message, Popconfirm, Card, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SafetyOutlined, TeamOutlined, ShopOutlined, CheckCircleOutlined, AppstoreOutlined, AlertOutlined, ToolOutlined, CommentOutlined, LockOutlined } from '@ant-design/icons';
import api from '../api';

const allPermissions = [
  { label: <span><TeamOutlined /> 用户管理</span>, value: 'user_manage' },
  { label: <span><ShopOutlined /> 商家管理</span>, value: 'merchant_manage' },
  { label: <span><CheckCircleOutlined /> 商品审核</span>, value: 'product_audit' },
  { label: <span><AppstoreOutlined /> 分类管理</span>, value: 'category_manage' },
  { label: <span><AlertOutlined /> 投诉管理</span>, value: 'complaint_manage' },
  { label: <span><ToolOutlined /> 售后管理</span>, value: 'aftersale_manage' },
  { label: <span><CommentOutlined /> 评价管理</span>, value: 'review_manage' },
  { label: <span><LockOutlined /> 角色管理</span>, value: 'role_manage' }
];

const Roles = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    const res = await api.get('/roles');
    if (res.code === 200) setData(res.data);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleAdd = () => {
    setEditingItem(null);
    form.resetFields();
    setModal(true);
  };

  const handleEdit = (record) => {
    setEditingItem(record);
    const permissions = JSON.parse(record.permissions || '[]');
    form.setFieldsValue({ name: record.name, permissions });
    setModal(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    const res = editingItem
      ? await api.put(`/roles/${editingItem.id}`, values)
      : await api.post('/roles', values);
    if (res.code === 200) {
      message.success(editingItem ? '修改成功' : '创建成功');
      setModal(false);
      fetchData();
    }
  };

  const handleDelete = async (id) => {
    const res = await api.delete(`/roles/${id}`);
    if (res.code === 200) {
      message.success('删除成功');
      fetchData();
    }
  };

  const columns = [
    { 
      title: '角色名称', 
      dataIndex: 'name',
      render: v => (
        <Space>
          <SafetyOutlined style={{ color: '#6366f1' }} />
          <span style={{ fontWeight: 500 }}>{v}</span>
        </Space>
      )
    },
    { 
      title: '权限', 
      dataIndex: 'permissions', 
      render: v => {
        const perms = JSON.parse(v || '[]');
        if (perms.includes('all')) {
          return <Tag color="purple">🌟 全部权限</Tag>;
        }
        return (
          <Space wrap>
            {perms.map(p => {
              const perm = allPermissions.find(ap => ap.value === p);
              return perm ? <Tag key={p}>{perm.label}</Tag> : null;
            }).filter(Boolean)}
            {perms.length === 0 && <span style={{ color: '#94a3b8' }}>无权限</span>}
          </Space>
        );
      }
    },
    { 
      title: '创建时间', 
      dataIndex: 'created_at', 
      width: 180,
      render: v => new Date(v).toLocaleString() 
    },
    {
      title: '操作', 
      width: 120,
      render: (_, record) => (
        <Space>
          <Button type="text" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm 
            title="确认删除？" 
            description="删除后无法恢复"
            onConfirm={() => handleDelete(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">角色权限</h1>
        <p className="page-subtitle">管理系统角色和权限分配</p>
      </div>
      
      <Card 
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加角色
          </Button>
        }
        bodyStyle={{ padding: 0 }}
      >
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="id" 
          loading={loading} 
          pagination={false} 
        />
      </Card>
      
      <Modal 
        title={editingItem ? '编辑角色' : '添加角色'} 
        open={modal} 
        onOk={handleSave} 
        onCancel={() => setModal(false)}
        okText="保存"
        cancelText="取消"
        width={560}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
          <Form.Item 
            name="name" 
            label="角色名称" 
            rules={[{ required: true, message: '请输入角色名称' }]}
          >
            <Input placeholder="请输入角色名称" />
          </Form.Item>
          <Form.Item name="permissions" label="权限配置">
            <Checkbox.Group style={{ width: '100%' }}>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(2, 1fr)', 
                gap: 12 
              }}>
                {allPermissions.map(p => (
                  <Checkbox key={p.value} value={p.value} style={{ marginLeft: 0 }}>
                    {p.label}
                  </Checkbox>
                ))}
              </div>
            </Checkbox.Group>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Roles;
