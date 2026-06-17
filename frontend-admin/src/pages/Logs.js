import React, { useState, useEffect } from 'react';
import { Table, Card, Tag } from 'antd';
import { ClockCircleOutlined } from '@ant-design/icons';
import api from '../api';

const Logs = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

  const fetchData = async (page = 1) => {
    setLoading(true);
    const res = await api.get('/logs', { params: { page, pageSize: pagination.pageSize } });
    if (res.code === 200) {
      setData(res.data.list);
      setPagination({ ...pagination, current: page, total: res.data.total });
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const columns = [
    { 
      title: 'ID', 
      dataIndex: 'id', 
      width: 80,
      render: v => <span style={{ color: '#94a3b8' }}>#{v}</span>
    },
    { 
      title: '操作类型', 
      dataIndex: 'action',
      width: 160,
      render: v => <Tag color="blue">{v}</Tag>
    },
    { 
      title: '操作详情', 
      dataIndex: 'detail', 
      ellipsis: true,
      render: v => <span style={{ color: '#475569' }}>{v || '-'}</span>
    },
    { 
      title: 'IP地址', 
      dataIndex: 'ip',
      width: 140,
      render: v => (
        <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#64748b' }}>
          {v || '-'}
        </span>
      )
    },
    { 
      title: '操作时间', 
      dataIndex: 'created_at', 
      width: 180,
      render: v => (
        <span style={{ color: '#64748b' }}>
          <ClockCircleOutlined style={{ marginRight: 6 }} />
          {new Date(v).toLocaleString()}
        </span>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">操作日志</h1>
        <p className="page-subtitle">查看您的账号操作记录</p>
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

export default Logs;
