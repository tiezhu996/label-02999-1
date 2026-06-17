import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Form, Input, message, Tag, Rate, Card, Avatar, Tooltip } from 'antd';
import { MessageOutlined, EyeOutlined, EyeInvisibleOutlined, UserOutlined } from '@ant-design/icons';
import api from '../api';

const Reviews = ({ role, userId }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [replyModal, setReplyModal] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async (page = 1) => {
    setLoading(true);
    const res = await api.get('/reviews', { params: { page, pageSize: pagination.pageSize } });
    if (res.code === 200) {
      setData(res.data.list);
      setPagination({ ...pagination, current: page, total: res.data.total });
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleReply = (record) => {
    setCurrentItem(record);
    form.setFieldsValue({ reply: record.reply });
    setReplyModal(true);
  };

  const handleSaveReply = async () => {
    const values = await form.validateFields();
    const res = await api.put(`/reviews/${currentItem.id}/reply`, values);
    if (res.code === 200) {
      message.success('回复成功');
      setReplyModal(false);
      fetchData(pagination.current);
    }
  };

  const handleToggleStatus = async (id, status) => {
    const res = await api.put(`/reviews/${id}/status`, { status: status === 1 ? 0 : 1 });
    if (res.code === 200) {
      message.success('操作成功');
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
            style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
            icon={<UserOutlined />}
          />
          <span style={{ fontWeight: 500 }}>{record.User?.name || '匿名'}</span>
        </Space>
      )
    },
    { 
      title: '商品', 
      dataIndex: 'Product', 
      render: v => v?.name || '-',
      ellipsis: true
    },
    { 
      title: '评分', 
      dataIndex: 'rating', 
      width: 140,
      render: v => <Rate disabled defaultValue={v} style={{ fontSize: 14 }} />
    },
    { 
      title: '评价内容', 
      dataIndex: 'content', 
      ellipsis: true,
      render: v => <span style={{ color: '#475569' }}>{v || '-'}</span>
    },
    { 
      title: '商家回复', 
      dataIndex: 'reply', 
      ellipsis: true, 
      render: v => v ? (
        <span style={{ color: '#6366f1' }}>{v}</span>
      ) : (
        <span style={{ color: '#94a3b8' }}>未回复</span>
      )
    },
    { 
      title: '状态', 
      dataIndex: 'status', 
      width: 100,
      render: v => (
        <Tag color={v === 1 ? 'green' : 'default'}>
          {v === 1 ? '显示' : '隐藏'}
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
      width: 120, 
      render: (_, record) => (
        <Space>
          {role === 'merchant' && (
            <Tooltip title="回复">
              <Button type="text" icon={<MessageOutlined />} onClick={() => handleReply(record)} />
            </Tooltip>
          )}
          {role === 'admin' && (
            <Tooltip title={record.status === 1 ? '隐藏' : '显示'}>
              <Button 
                type="text" 
                icon={record.status === 1 ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                onClick={() => handleToggleStatus(record.id, record.status)}
              />
            </Tooltip>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">评价管理</h1>
        <p className="page-subtitle">
          {role === 'merchant' ? '查看和回复用户对商品的评价' : '管理系统中的所有商品评价'}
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
        title="回复评价" 
        open={replyModal} 
        onOk={handleSaveReply} 
        onCancel={() => setReplyModal(false)}
        okText="发送回复"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
          <Form.Item 
            name="reply" 
            label="回复内容" 
            rules={[{ required: true, message: '请输入回复内容' }]}
          >
            <Input.TextArea rows={4} placeholder="请输入您的回复..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Reviews;
