import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Input, Rate, Select, message, Space, Avatar } from 'antd';
import { LeftOutlined, ShopOutlined, ClockCircleOutlined, CreditCardOutlined, SendOutlined, CheckCircleOutlined, CloseCircleOutlined, ToolOutlined, ShoppingOutlined, DollarOutlined, RollbackOutlined, SwapOutlined, FrownOutlined, CarOutlined, QuestionCircleOutlined, AlertOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const statusConfig = {
  1: { text: '待付款', color: 'orange', icon: <ClockCircleOutlined /> }, 
  2: { text: '已付款', color: 'blue', icon: <CreditCardOutlined /> },
  3: { text: '已发货', color: 'cyan', icon: <SendOutlined /> }, 
  4: { text: '已完成', color: 'green', icon: <CheckCircleOutlined /> },
  5: { text: '已取消', color: 'default', icon: <CloseCircleOutlined /> }, 
  6: { text: '售后中', color: 'red', icon: <ToolOutlined /> }
};

const Orders = ({ user }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [reviewModal, setReviewModal] = useState(false);
  const [aftersaleModal, setAftersaleModal] = useState(false);
  const [complaintModal, setComplaintModal] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [reviewForm] = Form.useForm();
  const [aftersaleForm] = Form.useForm();
  const [complaintForm] = Form.useForm();
  const navigate = useNavigate();

  const fetchOrders = async (page = 1) => {
    setLoading(true);
    const res = await api.get('/orders', { params: { page, pageSize: pagination.pageSize } });
    if (res.code === 200) {
      setOrders(res.data.list);
      setPagination({ ...pagination, current: page, total: res.data.total });
    }
    setLoading(false);
  };

  useEffect(() => { fetchOrders(); }, []);

  const handlePay = async (order) => {
    Modal.confirm({
      title: '确认付款',
      content: `确认为订单 ${order.order_no} 付款 ¥${order.total_price}？`,
      okText: '确认付款',
      cancelText: '取消',
      onOk: async () => {
        const res = await api.put(`/orders/${order.id}/pay`);
        if (res.code === 200) {
          message.success('付款成功');
          fetchOrders(pagination.current);
        } else {
          message.error(res.message);
        }
      }
    });
  };

  const handleComplete = async (order) => {
    Modal.confirm({
      title: '确认收货',
      content: '确认已收到商品？',
      okText: '确认收货',
      cancelText: '取消',
      onOk: async () => {
        const res = await api.put(`/orders/${order.id}/complete`);
        if (res.code === 200) {
          message.success('确认收货成功');
          fetchOrders(pagination.current);
        } else {
          message.error(res.message);
        }
      }
    });
  };

  const handleCancel = async (order) => {
    Modal.confirm({
      title: '取消订单',
      content: '确认取消该订单？取消后库存将恢复。',
      okText: '确认取消',
      cancelText: '返回',
      okButtonProps: { danger: true },
      onOk: async () => {
        const res = await api.put(`/orders/${order.id}/cancel`);
        if (res.code === 200) {
          message.success('订单已取消');
          fetchOrders(pagination.current);
        } else {
          message.error(res.message);
        }
      }
    });
  };

  const handleReview = (order) => {
    setCurrentOrder(order);
    reviewForm.resetFields();
    setReviewModal(true);
  };

  const submitReview = async () => {
    try {
      const values = await reviewForm.validateFields();
      const res = await api.post('/reviews', { order_id: currentOrder.id, ...values });
      if (res.code === 200) {
        message.success('🎉 评价成功，感谢您的反馈');
        setReviewModal(false);
        fetchOrders(pagination.current);
      } else {
        message.error(res.message);
      }
    } catch (err) {
      // form validation failed, do nothing
    }
  };

  const handleAftersale = (order) => {
    setCurrentOrder(order);
    aftersaleForm.resetFields();
    setAftersaleModal(true);
  };

  const submitAftersale = async () => {
    try {
      const values = await aftersaleForm.validateFields();
      const res = await api.post('/aftersales', { order_id: currentOrder.id, ...values });
      if (res.code === 200) {
        message.success('售后申请已提交');
        setAftersaleModal(false);
        fetchOrders(pagination.current);
      } else {
        message.error(res.message);
      }
    } catch (err) {
      // form validation failed, do nothing
    }
  };

  const handleComplaint = (order) => {
    setCurrentOrder(order);
    complaintForm.resetFields();
    setComplaintModal(true);
  };

  const submitComplaint = async () => {
    try {
      const values = await complaintForm.validateFields();
      const res = await api.post('/complaints', {
        order_id: currentOrder.id,
        merchant_id: currentOrder.merchant_id,
        ...values
      });
      if (res.code === 200) {
        message.success('投诉已提交，我们会尽快处理');
        setComplaintModal(false);
      } else {
        message.error(res.message);
      }
    } catch (err) {
      // form validation failed, do nothing
    }
  };

  const columns = [
    { 
      title: '商品信息', 
      key: 'product',
      render: (_, record) => (
        <Space>
          {record.Product?.image ? (
            <img 
              src={record.Product.image} 
              alt="" 
              style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }}
              onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }}
            />
          ) : (
            <div style={{ 
              width: 64, height: 64, borderRadius: 8, 
              background: '#f1f5f9', display: 'flex', 
              alignItems: 'center', justifyContent: 'center',
              fontSize: 24, color: '#94a3b8'
            }}>
              <ShoppingOutlined />
            </div>
          )}
          <div>
            <div style={{ fontWeight: 500, color: '#1e293b', marginBottom: 4 }}>{record.Product?.name}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              <ShopOutlined style={{ marginRight: 4 }} />
              {record.Merchant?.shop_name}
            </div>
          </div>
        </Space>
      )
    },
    { 
      title: '订单号', 
      dataIndex: 'order_no', 
      width: 180,
      render: v => <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{v}</span>
    },
    { title: '数量', dataIndex: 'quantity', width: 80, align: 'center' },
    { 
      title: '金额', 
      dataIndex: 'total_price', 
      width: 100, 
      render: v => <span style={{ color: '#ef4444', fontWeight: 600 }}>¥{v}</span>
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
      title: '下单时间', 
      dataIndex: 'created_at', 
      width: 180, 
      render: v => new Date(v).toLocaleString() 
    },
    { 
      title: '操作', 
      width: 280, 
      render: (_, record) => (
        <Space size={4} style={{ flexWrap: 'nowrap' }}>
          {record.status === 1 && (
            <Button size="small" type="primary" onClick={() => handlePay(record)}>
              付款
            </Button>
          )}
          {record.status === 1 && (
            <Button size="small" danger onClick={() => handleCancel(record)}>
              取消
            </Button>
          )}
          {record.status === 2 && (
            <Button size="small" danger onClick={() => handleCancel(record)}>
              取消
            </Button>
          )}
          {record.status === 3 && (
            <Button size="small" style={{ background: '#10b981', borderColor: '#10b981', color: '#fff' }} onClick={() => handleComplete(record)}>
              确认收货
            </Button>
          )}
          {record.status === 4 && !record.Review && (
            <Button size="small" style={{ background: '#f59e0b', borderColor: '#f59e0b', color: '#fff' }} onClick={() => handleReview(record)}>
              评价
            </Button>
          )}
          {record.status === 4 && record.Review && (
            <Button size="small" disabled>
              已评价
            </Button>
          )}
          {[2, 3, 4].includes(record.status) && (
            <Button size="small" onClick={() => handleAftersale(record)}>
              售后
            </Button>
          )}
          <Button size="small" danger ghost onClick={() => handleComplaint(record)}>
            投诉
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div className="container">
      <Button 
        type="text" 
        icon={<LeftOutlined />} 
        onClick={() => navigate(-1)}
        style={{ marginBottom: 24, color: '#64748b' }}
      >
        返回
      </Button>

      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
          <ShoppingOutlined style={{ marginRight: 8 }} />我的订单
        </h1>
        <p style={{ color: '#64748b' }}>
          共 <strong style={{ color: '#6366f1' }}>{pagination.total}</strong> 个订单
        </p>
      </div>

      <Card bodyStyle={{ padding: 0 }}>
        <Table 
          columns={columns} 
          dataSource={orders} 
          rowKey="id" 
          loading={loading}
          pagination={{ 
            ...pagination, 
            onChange: fetchOrders,
            showSizeChanger: false,
            showTotal: total => `共 ${total} 条记录`
          }}
          locale={{ 
            emptyText: (
              <div className="empty-state" style={{ padding: 60 }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>🛒</div>
                <div style={{ color: '#64748b' }}>暂无订单</div>
              </div>
            )
          }}
        />
      </Card>

      {/* Review Modal */}
      <Modal 
        title="✨ 评价订单" 
        open={reviewModal} 
        onOk={submitReview} 
        onCancel={() => setReviewModal(false)}
        okText="提交评价"
        cancelText="取消"
      >
        <Form form={reviewForm} layout="vertical" style={{ marginTop: 24 }}>
          <Form.Item name="rating" label="商品评分" rules={[{ required: true, message: '请选择评分' }]}>
            <Rate style={{ fontSize: 32 }} />
          </Form.Item>
          <Form.Item name="content" label="评价内容">
            <Input.TextArea rows={4} placeholder="分享您的购物体验..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Aftersale Modal */}
      <Modal 
        title={<span><ToolOutlined /> 申请售后</span>} 
        open={aftersaleModal} 
        onOk={submitAftersale} 
        onCancel={() => setAftersaleModal(false)}
        okText="提交申请"
        cancelText="取消"
      >
        <Form form={aftersaleForm} layout="vertical" style={{ marginTop: 24 }}>
          <Form.Item name="type" label="售后类型" rules={[{ required: true, message: '请选择售后类型' }]}>
            <Select 
              placeholder="请选择"
              options={[
                { value: 1, label: <span><DollarOutlined /> 退款</span> }, 
                { value: 2, label: <span><RollbackOutlined /> 退货</span> }, 
                { value: 3, label: <span><SwapOutlined /> 换货</span> }
              ]} 
            />
          </Form.Item>
          <Form.Item name="reason" label="售后原因" rules={[{ required: true, message: '请填写售后原因' }]}>
            <Input.TextArea rows={4} placeholder="请详细描述您的问题..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Complaint Modal */}
      <Modal 
        title={<span><AlertOutlined /> 投诉</span>} 
        open={complaintModal} 
        onOk={submitComplaint} 
        onCancel={() => setComplaintModal(false)}
        okText="提交投诉"
        cancelText="取消"
      >
        <Form form={complaintForm} layout="vertical" style={{ marginTop: 24 }}>
          <Form.Item name="type" label="投诉类型" rules={[{ required: true, message: '请选择投诉类型' }]}>
            <Select 
              placeholder="请选择"
              options={[
                { value: '商品问题', label: <span><ShoppingOutlined /> 商品问题</span> },
                { value: '服务态度', label: <span><FrownOutlined /> 服务态度</span> },
                { value: '物流问题', label: <span><CarOutlined /> 物流问题</span> },
                { value: '其他', label: <span><QuestionCircleOutlined /> 其他</span> }
              ]} 
            />
          </Form.Item>
          <Form.Item name="content" label="投诉内容" rules={[{ required: true, message: '请填写投诉内容' }]}>
            <Input.TextArea rows={4} placeholder="请详细描述您遇到的问题..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Orders;
