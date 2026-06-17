import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Space, Modal, Form, message, Tag, Switch, Card, Avatar, Tooltip } from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined, ShopOutlined, ReloadOutlined, CheckCircleOutlined, StopOutlined } from '@ant-design/icons';
import api from '../api';

const Merchants = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [keyword, setKeyword] = useState('');
  const [editModal, setEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async (page = 1) => {
    setLoading(true);
    const res = await api.get('/merchants', { params: { page, pageSize: pagination.pageSize, keyword } });
    if (res.code === 200) {
      setData(res.data.list);
      setPagination({ ...pagination, current: page, total: res.data.total });
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleEdit = (record) => {
    setEditingItem(record);
    form.setFieldsValue({ ...record, status: record.status === 1 });
    setEditModal(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    const res = await api.put(`/merchants/${editingItem.id}`, { ...values, status: values.status ? 1 : 0 });
    if (res.code === 200) {
      message.success('修改成功');
      setEditModal(false);
      fetchData(pagination.current);
    } else {
      message.error(res.message);
    }
  };

  const handleDelete = (id) => {
    Modal.confirm({
      title: '确认删除',
      content: '删除后无法恢复，确定要删除该商家吗？',
      okText: '确认删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        const res = await api.delete(`/merchants/${id}`);
        if (res.code === 200) {
          message.success('删除成功');
          fetchData(pagination.current);
        }
      }
    });
  };

  const columns = [
    { 
      title: '商家信息', 
      key: 'info',
      render: (_, record) => (
        <Space>
          <Avatar 
            style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
            icon={<ShopOutlined />}
            size={44}
          />
          <div>
            <div style={{ fontWeight: 500, color: '#1e293b' }}>{record.shop_name}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>@{record.username}</div>
          </div>
        </Space>
      )
    },
    { title: '主营类目', dataIndex: 'category', render: v => v || '-' },
    { title: '手机号', dataIndex: 'phone' },
    { title: '地址', dataIndex: 'address', ellipsis: true, render: v => v || '-' },
    { 
      title: '状态', 
      dataIndex: 'status', 
      width: 100,
      render: v => (
        <Tag color={v === 1 ? 'green' : 'red'} style={{ borderRadius: 12 }} icon={v === 1 ? <CheckCircleOutlined /> : <StopOutlined />}>
          {v === 1 ? '正常' : '禁用'}
        </Tag>
      )
    },
    { 
      title: '注册时间', 
      dataIndex: 'created_at', 
      width: 180,
      render: v => new Date(v).toLocaleString() 
    },
    {
      title: '操作', 
      width: 120,
      render: (_, record) => (
        <Space>
          <Tooltip title="编辑">
            <Button type="text" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          </Tooltip>
          <Tooltip title="删除">
            <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)} />
          </Tooltip>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">商家管理</h1>
        <p className="page-subtitle">管理系统中的所有入驻商家</p>
      </div>
      
      <Card className="search-bar">
        <Space size={16} wrap>
          <Input 
            placeholder="搜索用户名或店铺名" 
            value={keyword} 
            onChange={e => setKeyword(e.target.value)} 
            style={{ width: 280 }}
            prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
            onPressEnter={() => fetchData(1)}
            allowClear
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchData(1)}>
            搜索
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => { setKeyword(''); fetchData(1); }}>
            重置
          </Button>
        </Space>
      </Card>
      
      <Card bodyStyle={{ padding: 0 }}>
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="id" 
          loading={loading}
          pagination={{ 
            ...pagination, 
            onChange: fetchData,
            showSizeChanger: false,
            showTotal: total => `共 ${total} 条记录`
          }} 
        />
      </Card>
      
      <Modal 
        title="编辑商家" 
        open={editModal} 
        onOk={handleSave} 
        onCancel={() => setEditModal(false)}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
          <Form.Item name="shop_name" label="店铺名称">
            <Input placeholder="请输入店铺名称" />
          </Form.Item>
          <Form.Item name="category" label="主营类目">
            <Input placeholder="请输入主营类目" />
          </Form.Item>
          <Form.Item name="phone" label="手机号">
            <Input placeholder="请输入手机号" />
          </Form.Item>
          <Form.Item name="address" label="地址">
            <Input placeholder="请输入地址" />
          </Form.Item>
          <Form.Item name="status" label="账号状态" valuePropName="checked">
            <Switch checkedChildren="正常" unCheckedChildren="禁用" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Merchants;
