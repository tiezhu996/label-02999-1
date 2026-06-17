import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Tag, Card, Avatar, Space } from 'antd';
import { UserOutlined, SettingOutlined, ClockCircleOutlined, SyncOutlined, CheckCircleOutlined } from '@ant-design/icons';
import api from '../api';

const statusConfig = { 
  0: { text: '待处理', color: 'orange', icon: <ClockCircleOutlined /> }, 
  1: { text: '处理中', color: 'blue', icon: <SyncOutlined spin /> }, 
  2: { text: '已处理', color: 'green', icon: <CheckCircleOutlined /> } 
};

const Complaints = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [modal, setModal] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async (page = 1) => {
    setLoading(true);
    const res = await api.get('/complaints', { params: { page, pageSize: pagination.pageSize } });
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
    const res = await api.put(`/complaints/${currentItem.id}`, values);
    if (res.code === 200) {
      message.success('处理成功');
      setModal(false);
      fetchData(pagination.current);
    }
  };

  const columns = [
    { 
      title: '投诉用户', 
      key: 'user',
      width: 160,
      render: (_, record) => (
        <Space>
          <Avatar 
            style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}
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
      title: '投诉类型', 
      dataIndex: 'type',
      width: 120,
      render: v => <Tag>{v}</Tag>
    },
    { 
      title: '投诉内容', 
      dataIndex: 'content', 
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
        <h1 className="page-title">投诉管理</h1>
        <p className="page-subtitle">处理用户提交的投诉信息</p>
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
        title="处理投诉" 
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
              { value: 2, label: <span><CheckCircleOutlined /> 已处理</span> }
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

export default Complaints;
