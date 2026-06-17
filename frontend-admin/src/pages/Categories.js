import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Form, Input, InputNumber, message, Popconfirm, Card, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, FolderOutlined, FolderOpenOutlined } from '@ant-design/icons';
import api from '../api';

const Categories = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    const res = await api.get('/categories');
    if (res.code === 200) {
      const list = res.data;
      const tree = list.filter(i => i.parent_id === 0).map(p => {
        const children = list.filter(c => c.parent_id === p.id);
        return children.length > 0 ? { ...p, children } : { ...p };
      });
      setData(tree);
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleAdd = (parentId = 0) => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({ parent_id: parentId });
    setModal(true);
  };

  const handleEdit = (record) => {
    setEditingItem(record);
    form.setFieldsValue(record);
    setModal(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    const res = editingItem
      ? await api.put(`/categories/${editingItem.id}`, values)
      : await api.post('/categories', values);
    if (res.code === 200) {
      message.success(editingItem ? '修改成功' : '添加成功');
      setModal(false);
      fetchData();
    } else {
      message.error(res.message);
    }
  };

  const handleDelete = async (id) => {
    const res = await api.delete(`/categories/${id}`);
    if (res.code === 200) {
      message.success('删除成功');
      fetchData();
    }
  };

  const columns = [
    { 
      title: '分类名称', 
      dataIndex: 'name',
      render: (v, record) => (
        <Space>
          {record.parent_id === 0 ? (
            <FolderOpenOutlined style={{ color: '#6366f1' }} />
          ) : (
            <FolderOutlined style={{ color: '#94a3b8' }} />
          )}
          <span style={{ fontWeight: record.parent_id === 0 ? 500 : 400 }}>{v}</span>
          {record.parent_id === 0 && record.children?.length > 0 && (
            <Tag color="blue" style={{ marginLeft: 8 }}>
              {record.children.length} 个子分类
            </Tag>
          )}
        </Space>
      )
    },
    { 
      title: '排序', 
      dataIndex: 'sort_order', 
      width: 100,
      render: v => <span style={{ color: '#64748b' }}>{v}</span>
    },
    { 
      title: '创建时间', 
      dataIndex: 'created_at', 
      width: 180,
      render: v => new Date(v).toLocaleString() 
    },
    {
      title: '操作', 
      width: 280, 
      render: (_, record) => (
        <Space>
          {record.parent_id === 0 && (
            <Button 
              size="small" 
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => handleAdd(record.id)}
            >
              添加子分类
            </Button>
          )}
          <Button 
            type="text" 
            icon={<EditOutlined />} 
            onClick={() => handleEdit(record)}
          />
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
        <h1 className="page-title">分类管理</h1>
        <p className="page-subtitle">管理商品的分类体系</p>
      </div>
      
      <Card 
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => handleAdd()}>
            添加一级分类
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
          expandable={{
            defaultExpandAllRows: true,
          }}
        />
      </Card>
      
      <Modal 
        title={editingItem ? '编辑分类' : '添加分类'} 
        open={modal} 
        onOk={handleSave} 
        onCancel={() => setModal(false)}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
          <Form.Item 
            name="name" 
            label="分类名称" 
            rules={[{ required: true, message: '请输入分类名称' }]}
          >
            <Input placeholder="请输入分类名称" />
          </Form.Item>
          <Form.Item name="parent_id" hidden>
            <Input />
          </Form.Item>
          <Form.Item name="sort_order" label="排序" initialValue={0}>
            <InputNumber min={0} style={{ width: '100%' }} placeholder="数字越小越靠前" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Categories;
