import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Empty, Spin, Button, message, Pagination } from 'antd';
import { DeleteOutlined, LeftOutlined, ShopOutlined, PictureOutlined, HeartOutlined } from '@ant-design/icons';
import api from '../api';

const Favorites = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 12, total: 0 });
  const navigate = useNavigate();

  const fetchFavorites = async (page = 1) => {
    setLoading(true);
    const res = await api.get('/favorites', { params: { page, pageSize: pagination.pageSize } });
    if (res.code === 200) {
      setFavorites(res.data.list);
      setPagination({ ...pagination, current: page, total: res.data.total });
    }
    setLoading(false);
  };

  useEffect(() => { fetchFavorites(); }, []);

  const handleRemove = async (e, productId) => {
    e.stopPropagation();
    const res = await api.delete(`/favorites/${productId}`);
    if (res.code === 200) {
      message.success('已取消收藏');
      fetchFavorites(pagination.current);
    }
  };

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
          <HeartOutlined style={{ marginRight: 8, color: '#ef4444' }} />我的收藏
        </h1>
        <p style={{ color: '#64748b' }}>
          共收藏了 <strong style={{ color: '#6366f1' }}>{pagination.total}</strong> 件商品
        </p>
      </div>

      <Spin spinning={loading}>
        {favorites.length > 0 ? (
          <>
            <div className="product-grid">
              {favorites.map((item, index) => (
                <div 
                  key={item.id} 
                  className="product-card" 
                  onClick={() => navigate(`/product/${item.Product?.id}`)}
                >
                  <div className="product-image-wrapper">
                    {item.Product?.image ? (
                      <img 
                        src={item.Product.image} 
                        alt={item.Product.name} 
                        className="product-image"
                        onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }}
                      />
                    ) : (
                      <div 
                        className="product-image" 
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          color: '#94a3b8',
                          fontSize: 48
                        }}
                      >
                        <PictureOutlined />
                      </div>
                    )}
                  </div>
                  <div className="product-info">
                    <div className="product-name">{item.Product?.name}</div>
                    <div className="product-price">¥{item.Product?.price}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                      <span className="product-shop">
                        <ShopOutlined style={{ fontSize: 12 }} />
                        {item.Product?.Merchant?.shop_name}
                      </span>
                      <Button 
                        size="small" 
                        icon={<DeleteOutlined />} 
                        danger 
                        onClick={(e) => handleRemove(e, item.product_id)}
                        style={{ borderRadius: 8 }}
                      >
                        取消
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: 48 }}>
              <Pagination 
                current={pagination.current} 
                total={pagination.total} 
                pageSize={pagination.pageSize}
                onChange={fetchFavorites}
                showSizeChanger={false}
              />
            </div>
          </>
        ) : (
          <Card>
            <div className="empty-state">
              <div className="empty-state-icon">💔</div>
              <div className="empty-state-title">收藏夹是空的</div>
              <div className="empty-state-desc">去逛逛，收藏喜欢的商品吧</div>
              <Button type="primary" onClick={() => navigate('/')} style={{ marginTop: 24 }}>
                去逛逛
              </Button>
            </div>
          </Card>
        )}
      </Spin>
    </div>
  );
};

export default Favorites;
