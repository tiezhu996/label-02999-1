import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Tag, Card, Avatar, Space } from 'antd';
import { UserOutlined, SettingOutlined, ClockCircleOutlined, SyncOutlined, CheckCircleOutlined, CloseCircleOutlined, DollarOutlined, RollbackOutlined, SwapOutlined } from '@ant-design/icons';
import api from '../api';

const statusConfig = { 
  0: { text: '待处理', color: 'orange', icon: <ClockCircleOutlined /> }, 
  1: { text: '处理中', color: 'blue', icon: <SyncOutlined spin /> }, 
  2: { text: '已完成', color: 'green', icon: <CheckCircleOutlined /> }, 
  3: { text: '已拒绝', color: 'red', icon: <CloseCircleOutlined /> } 
};

const typeConfig = { 1: { text: '退款', icon: <DollarOutlined /> }, 2: { text: '退货', icon: <RollbackOutlined /> }, 3: { text: '换货', icon: <SwapOutlined /> } };

const AfterSales = ({ role, userId }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [modal, setModal] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async (page = 1) => {
    setLoading(true);
    const res = await api.get('/aftersales', { params: { page, pageSize: pagination.pageSize } });
    if (res.code === 200) {
      setData(res.data.list);
      setPagination({ ...pagination, current: page, total: res.data.total });
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleProcess = (record) => {
    setCurrentItem(record);
    form.setFieldsValue({ status: record.status, reply: record.reply });
    setModal(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    const endpoint = role === 'admin' ? `/aftersales/${currentItem.id}/admin` : `/aftersales/${currentItem.id}`;
    const res = await api.put(endpoint, values);
    if (res.code === 200) {
      message.success('处理成功');
      setModal(false);
      fetchData(pagination.current);
    }
  };

  const columns = [
    { 
      title: '用户', 
      key: 'user',
      width: 160,
      render: (_, record) => (
        <Space>
          <Avatar 
            style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}
            icon={<UserOutlined />}
          />
          <div>
            <div style={{ fontWeight: 500 }}>{record.User?.name || '-'}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{record.User?.phone}</div>
          </div>
        </Space>
      )
    },
    { 
      title: '订单号', 
      dataIndex: 'Order', 
      width: 180,
      render: v => (
        <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{v?.order_no || '-'}</span>
      )
    },
    { 
      title: '商品', 
      dataIndex: 'Order', 
      render: v => v?.Product?.name || '-',
      ellipsis: true
    },
    { 
      title: '类型', 
      dataIndex: 'type', 
      width: 100,
      render: v => <Tag color="purple" icon={typeConfig[v]?.icon}>{typeConfig[v]?.text}</Tag>
    },
    { 
      title: '原因', 
      dataIndex: 'reason', 
      ellipsis: true,
      render: v => <span style={{ color: '#475569' }}>{v}</span>
    },
    { 
      title: '处理回复', 
      dataIndex: 'reply', 
      ellipsis: true, 
      render: v => v ? (
        <span style={{ color: '#10b981' }}>{v}</span>
      ) : (
        <span style={{ color: '#94a3b8' }}>未回复</span>
      )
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
      title: '时间', 
      dataIndex: 'created_at', 
      width: 160,
      render: v => new Date(v).toLocaleString() 
    },
    { 
      title: '操作', 
      width: 100,
      render: (_, record) => (
        <Button 
          type="primary" 
          size="small"
          icon={<SettingOutlined />}
          onClick={() => handleProcess(record)}
          style={{ background: '#3b82f6', borderColor: '#3b82f6', color: '#fff' }}
        >
          处理
        </Button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">售后管理</h1>
        <p className="page-subtitle">
          {role === 'merchant' ? '处理用户的售后申请' : '管理系统中的所有售后申请'}
        </p>
      </div>
      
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
        title="处理售后" 
        open={modal} 
        onOk={handleSave} 
        onCancel={() => setModal(false)}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
          <Form.Item name="status" label="处理状态">
            <Select options={[
              { value: 0, label: <span><ClockCircleOutlined /> 待处理</span> }, 
              { value: 1, label: <span><SyncOutlined /> 处理中</span> },
              { value: 2, label: <span><CheckCircleOutlined /> 已完成</span> }, 
              { value: 3, label: <span><CloseCircleOutlined /> 已拒绝</span> }
            ]} />
          </Form.Item>
          <Form.Item name="reply" label="处理回复">
            <Input.TextArea rows={4} placeholder="请输入处理结果..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AfterSales;
