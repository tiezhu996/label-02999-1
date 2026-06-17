import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, message, Card, Space, Avatar, Modal } from 'antd';
import { ShopOutlined, SendOutlined, ClockCircleOutlined, CreditCardOutlined, CheckCircleOutlined, CloseCircleOutlined, ToolOutlined } from '@ant-design/icons';
import api from '../api';

const statusConfig = {
  1: { text: '待付款', color: 'orange', icon: <ClockCircleOutlined /> },
  2: { text: '已付款', color: 'blue', icon: <CreditCardOutlined /> },
  3: { text: '已发货', color: 'cyan', icon: <SendOutlined /> },
  4: { text: '已完成', color: 'green', icon: <CheckCircleOutlined /> },
  5: { text: '已取消', color: 'default', icon: <CloseCircleOutlined /> },
  6: { text: '售后中', color: 'red', icon: <ToolOutlined /> }
};

const Orders = ({ role, userId }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

  const fetchData = async (page = 1) => {
    setLoading(true);
    const res = await api.get('/orders', { params: { page, pageSize: pagination.pageSize } });
    if (res.code === 200) {
      setData(res.data.list);
      setPagination(p => ({ ...p, current: page, total: res.data.total }));
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleShip = (record) => {
    Modal.confirm({
      title: '确认发货',
      content: `确认为订单 ${record.order_no} 发货？`,
      okText: '确认发货',
      cancelText: '取消',
      onOk: async () => {
        const res = await api.put(`/orders/${record.id}/ship`);
        if (res.code === 200) {
          message.success('发货成功');
          fetchData(pagination.current);
        } else {
          message.error(res.message);
        }
      }
    });
  };

  const columns = [
    {
      title: '商品信息',
      render: (_, record) => (
        <Space>
          <Avatar shape="square" size={48} src={record.Product?.image} icon={<ShopOutlined />} />
          <div>
            <div style={{ fontWeight: 500 }}>{record.Product?.name}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>x{record.quantity}</div>
          </div>
        </Space>
      )
    },
    { title: '订单号', dataIndex: 'order_no', width: 180 },
    {
      title: '买家',
      render: (_, record) => record.User?.name || '-'
    },
    {
      title: '金额',
      dataIndex: 'total_price',
      width: 120,
      render: v => <span style={{ color: '#ef4444', fontWeight: 600 }}>¥{v}</span>
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: v => {
        const cfg = statusConfig[v] || {};
        return <Tag color={cfg.color} icon={cfg.icon}>{cfg.text}</Tag>;
      }
    },
    {
      title: '下单时间',
      dataIndex: 'created_at',
      width: 180,
      render: v => v ? new Date(v).toLocaleString('zh-CN') : '-'
    },
    {
      title: '操作',
      width: 120,
      render: (_, record) => (
        <Space>
          {record.status === 2 && (
            <Button
              size="small"
              icon={<SendOutlined />}
              onClick={() => handleShip(record)}
              style={{ background: '#3b82f6', borderColor: '#3b82f6', color: '#fff' }}
            >
              发货
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 className="page-title">订单管理</h2>
        <p className="page-subtitle">管理所有订单信息</p>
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
    </div>
  );
};

export default Orders;
