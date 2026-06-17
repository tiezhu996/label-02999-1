import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Space, Modal, Form, InputNumber, Select, message, Tag, Image, Card, Tooltip, Empty } from 'antd';
import { PlusOutlined, SearchOutlined, EditOutlined, StopOutlined, CheckOutlined, CloseOutlined, ReloadOutlined, EyeOutlined, ClockCircleOutlined, CheckCircleOutlined, MinusCircleOutlined, CloseCircleOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../api';

const statusConfig = { 
  0: { text: '待审核', color: 'orange', icon: <ClockCircleOutlined /> }, 
  1: { text: '已上架', color: 'green', icon: <CheckCircleOutlined /> }, 
  2: { text: '已下架', color: 'default', icon: <MinusCircleOutlined /> }, 
  3: { text: '已拒绝', color: 'red', icon: <CloseCircleOutlined /> } 
};

const Products = ({ role, userId }) => {
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [keyword, setKeyword] = useState('');
  const [modal, setModal] = useState(false);
  const [detailModal, setDetailModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);
  const [form] = Form.useForm();

  const [statusFilter, setStatusFilter] = useState(undefined);

  const fetchData = async (page = 1) => {
    setLoading(true);
    const params = { page, pageSize: pagination.pageSize, keyword };
    if (role === 'merchant') params.merchant_id = userId;
    if (statusFilter !== undefined) params.status = statusFilter;
    const res = await api.get('/products', { params });
    if (res.code === 200) {
      setData(res.data.list);
      setPagination({ ...pagination, current: page, total: res.data.total });
    }
    setLoading(false);
  };

  const fetchCategories = async () => {
    const res = await api.get('/categories');
    if (res.code === 200) setCategories(res.data);
  };

  useEffect(() => { fetchData(); fetchCategories(); }, []);

  const handleAdd = () => {
    setEditingItem(null);
    form.resetFields();
    setModal(true);
  };

  const handleEdit = (record) => {
    setEditingItem(record);
    form.setFieldsValue(record);
    setModal(true);
  };

  const handleView = (record) => {
    setViewingItem(record);
    setDetailModal(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    const res = editingItem
      ? await api.put(`/products/${editingItem.id}`, values)
      : await api.post('/products', values);
    if (res.code === 200) {
      message.success(editingItem ? '修改成功' : '创建成功，等待审核');
      setModal(false);
      fetchData(pagination.current);
    } else {
      message.error(res.message);
    }
  };

  const handleOffline = async (id) => {
    Modal.confirm({
      title: '确认下架',
      content: '下架后用户将无法看到该商品，确定要下架吗？',
      okText: '确认下架',
      cancelText: '取消',
      onOk: async () => {
        const res = await api.put(`/products/${id}/offline`);
        if (res.code === 200) {
          message.success('下架成功');
          fetchData(pagination.current);
        }
      }
    });
  };

  const handleAudit = async (id, status) => {
    const res = await api.put(`/products/${id}/audit`, { status });
    if (res.code === 200) {
      message.success(status === 1 ? '审核通过' : '审核拒绝');
      fetchData(pagination.current);
    }
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除商品「${record.name}」吗？此操作不可恢复。`,
      okText: '确认删除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        const res = await api.delete(`/products/${record.id}`);
        if (res.code === 200) {
          message.success('删除成功');
          fetchData(pagination.current);
        } else {
          message.error(res.message || '删除失败');
        }
      }
    });
  };

  const columns = [
    { 
      title: '商品信息', 
      key: 'info',
      width: 320,
      render: (_, record) => (
        <Space>
          {record.image ? (
            <Image 
              src={record.image} 
              width={64} 
              height={64} 
              style={{ borderRadius: 8, objectFit: 'cover' }}
              preview={false}
              fallback="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiBmaWxsPSIjZjFmNWY5IiByeD0iOCIvPjx0ZXh0IHg9IjMyIiB5PSIzNiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iIzk0YTNiOCIgZm9udC1zaXplPSIxMiI+5peg5Zu+PC90ZXh0Pjwvc3ZnPg=="
            />
          ) : (
            <div style={{ 
              width: 64, height: 64, borderRadius: 8, 
              background: '#f1f5f9', display: 'flex', 
              alignItems: 'center', justifyContent: 'center',
              color: '#94a3b8', fontSize: 12
            }}>
              暂无图片
            </div>
          )}
          <div>
            <div style={{ fontWeight: 500, color: '#1e293b', marginBottom: 4 }}>{record.name}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              {record.Category?.name || '未分类'} · {record.Merchant?.shop_name}
            </div>
          </div>
        </Space>
      )
    },
    { 
      title: '价格', 
      dataIndex: 'price', 
      width: 120,
      render: v => <span style={{ color: '#ef4444', fontWeight: 600, fontSize: 16 }}>¥{v}</span>
    },
    { 
      title: '库存', 
      dataIndex: 'stock', 
      width: 80,
      render: v => v || 0
    },
    { 
      title: '状态', 
      dataIndex: 'status', 
      width: 120,
      render: v => (
        <Tag color={statusConfig[v]?.color} icon={statusConfig[v]?.icon}>
          {statusConfig[v]?.text}
        </Tag>
      )
    },
    { 
      title: '创建时间', 
      dataIndex: 'created_at', 
      width: 180,
      render: v => new Date(v).toLocaleString() 
    },
    {
      title: '操作', 
      width: 200, 
      render: (_, record) => (
        <Space>
          <Tooltip title="查看详情">
            <Button type="text" icon={<EyeOutlined />} onClick={() => handleView(record)} />
          </Tooltip>
          {role === 'merchant' && (
            <>
              <Tooltip title="编辑">
                <Button type="text" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
              </Tooltip>
              {record.status === 1 && (
                <Tooltip title="下架">
                  <Button type="text" danger icon={<StopOutlined />} onClick={() => handleOffline(record.id)} />
                </Tooltip>
              )}
            </>
          )}
          {role === 'admin' && record.status === 0 && (
            <>
              <Tooltip title="通过">
                <Button 
                  type="text" 
                  style={{ color: '#10b981' }}
                  icon={<CheckOutlined />} 
                  onClick={() => handleAudit(record.id, 1)} 
                />
              </Tooltip>
              <Tooltip title="拒绝">
                <Button 
                  type="text" 
                  danger 
                  icon={<CloseOutlined />} 
                  onClick={() => handleAudit(record.id, 3)} 
                />
              </Tooltip>
            </>
          )}
          {role === 'admin' && (
            <Tooltip title="删除">
              <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)} />
            </Tooltip>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">商品管理</h1>
        <p className="page-subtitle">
          {role === 'admin' ? '管理与审核平台所有商品' : '管理您店铺的所有商品'}
        </p>
      </div>
      
      <Card className="search-bar">
        <Space size={16} wrap>
          <Input 
            placeholder="搜索商品名称" 
            value={keyword} 
            onChange={e => setKeyword(e.target.value)} 
            style={{ width: 280 }}
            prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
            onPressEnter={() => fetchData(1)}
            allowClear
          />
          {role === 'admin' && (
            <Select
              placeholder="商品状态"
              value={statusFilter}
              onChange={v => setStatusFilter(v)}
              allowClear
              style={{ width: 140 }}
              options={[
                { value: 0, label: <span><ClockCircleOutlined /> 待审核</span> },
                { value: 1, label: <span><CheckCircleOutlined /> 已上架</span> },
                { value: 2, label: <span><MinusCircleOutlined /> 已下架</span> },
                { value: 3, label: <span><CloseCircleOutlined /> 已拒绝</span> },
              ]}
            />
          )}
          <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchData(1)}>
            搜索
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => { setKeyword(''); setStatusFilter(undefined); fetchData(1); }}>
            重置
          </Button>
          {role === 'merchant' && (
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              创建商品
            </Button>
          )}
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
          locale={{ emptyText: <Empty description="暂无商品" /> }}
        />
      </Card>
      
      <Modal 
        title={editingItem ? '编辑商品' : '创建商品'} 
        open={modal} 
        onOk={handleSave} 
        onCancel={() => setModal(false)} 
        width={640}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
          <Form.Item name="name" label="商品名称" rules={[{ required: true, message: '请输入商品名称' }]}>
            <Input placeholder="请输入商品名称" />
          </Form.Item>
          <Space size={16} style={{ display: 'flex' }}>
            <Form.Item name="category_id" label="商品分类" style={{ flex: 1 }}>
              <Select 
                placeholder="选择分类"
                options={categories.map(c => ({ value: c.id, label: c.name }))} 
                allowClear
              />
            </Form.Item>
            <Form.Item name="price" label="商品价格" rules={[{ required: true, message: '请输入价格' }]} style={{ flex: 1 }}>
              <InputNumber 
                min={0} 
                precision={2} 
                style={{ width: '100%' }} 
                placeholder="0.00"
                prefix="¥"
              />
            </Form.Item>
            <Form.Item name="stock" label="库存数量" style={{ flex: 1 }}>
              <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
            </Form.Item>
          </Space>
          <Form.Item name="image" label="商品图片">
            <Input placeholder="请输入图片URL" />
          </Form.Item>
          <Space size={16} style={{ display: 'flex' }}>
            <Form.Item name="color" label="颜色" style={{ flex: 1 }}>
              <Input placeholder="如：红色、蓝色" />
            </Form.Item>
            <Form.Item name="shape" label="外形" style={{ flex: 1 }}>
              <Input placeholder="如：圆形、方形" />
            </Form.Item>
          </Space>
          <Form.Item name="description" label="商品说明">
            <Input.TextArea rows={3} placeholder="请输入商品详细说明" />
          </Form.Item>
          <Form.Item name="features" label="功能特点">
            <Input.TextArea rows={2} placeholder="请输入商品功能特点" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="商品详情"
        open={detailModal}
        onCancel={() => setDetailModal(false)}
        footer={null}
        width={600}
      >
        {viewingItem && (
          <div style={{ padding: '16px 0' }}>
            <div style={{ display: 'flex', gap: 24, marginBottom: 24 }}>
              {viewingItem.image ? (
                <Image src={viewingItem.image} width={200} style={{ borderRadius: 12 }} fallback="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YxZjVmOSIgcng9IjEyIi8+PHRleHQgeD0iMTAwIiB5PSIxMDQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM5NGEzYjgiIGZvbnQtc2l6ZT0iMTYiPuaXoOWbvueJhzwvdGV4dD48L3N2Zz4=" />
              ) : (
                <div style={{ 
                  width: 200, height: 200, borderRadius: 12, 
                  background: '#f1f5f9', display: 'flex', 
                  alignItems: 'center', justifyContent: 'center',
                  color: '#94a3b8'
                }}>
                  暂无图片
                </div>
              )}
              <div style={{ flex: 1 }}>
                <h2 style={{ marginBottom: 8 }}>{viewingItem.name}</h2>
                <div style={{ color: '#ef4444', fontSize: 24, fontWeight: 600, marginBottom: 16 }}>
                  ¥{viewingItem.price}
                </div>
                <Space direction="vertical" size={8}>
                  <div><span style={{ color: '#64748b' }}>分类：</span>{viewingItem.Category?.name || '-'}</div>
                  <div><span style={{ color: '#64748b' }}>店铺：</span>{viewingItem.Merchant?.shop_name}</div>
                  <div><span style={{ color: '#64748b' }}>库存：</span>{viewingItem.stock || 0}</div>
                  <div><span style={{ color: '#64748b' }}>颜色：</span>{viewingItem.color || '-'}</div>
                  <div><span style={{ color: '#64748b' }}>外形：</span>{viewingItem.shape || '-'}</div>
                </Space>
              </div>
            </div>
            {viewingItem.description && (
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ marginBottom: 8, color: '#334155' }}>商品说明</h4>
                <p style={{ color: '#64748b' }}>{viewingItem.description}</p>
              </div>
            )}
            {viewingItem.features && (
              <div>
                <h4 style={{ marginBottom: 8, color: '#334155' }}>功能特点</h4>
                <p style={{ color: '#64748b' }}>{viewingItem.features}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Products;
