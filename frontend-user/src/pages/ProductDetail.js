import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Button, Space, message, InputNumber, Rate, List, Spin, Tag, Divider, Avatar } from 'antd';
import { HeartOutlined, HeartFilled, ShoppingCartOutlined, ShopOutlined, LeftOutlined, UserOutlined, PictureOutlined, CommentOutlined } from '@ant-design/icons';
import api from '../api';

const ProductDetail = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const fetchProduct = async () => {
    const res = await api.get(`/products/${id}`);
    if (res.code === 200) setProduct(res.data);
    setLoading(false);
  };

  const fetchReviews = async () => {
    const res = await api.get('/reviews', { params: { product_id: id, pageSize: 10 } });
    if (res.code === 200) setReviews(res.data.list);
  };

  const checkFavorite = async () => {
    if (!user) return;
    const res = await api.get('/favorites');
    if (res.code === 200) {
      setIsFavorite(res.data.list.some(f => f.product_id === parseInt(id)));
    }
  };

  useEffect(() => { fetchProduct(); fetchReviews(); checkFavorite(); }, [id, user]);

  const handleFavorite = async () => {
    if (!user) return message.warning('请先登录');
    if (isFavorite) {
      const res = await api.delete(`/favorites/${id}`);
      if (res.code === 200) { setIsFavorite(false); message.success('已取消收藏'); }
    } else {
      const res = await api.post('/favorites', { product_id: parseInt(id) });
      if (res.code === 200) { setIsFavorite(true); message.success('收藏成功'); }
    }
  };

  const handleBuy = async () => {
    if (!user) return message.warning('请先登录');
    const res = await api.post('/orders', { product_id: parseInt(id), quantity });
    if (res.code === 200) {
      message.success('🎉 下单成功');
      navigate('/orders');
    } else {
      message.error(res.message);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container">
        <div className="empty-state">
          <div className="empty-state-icon">😕</div>
          <div className="empty-state-title">商品不存在</div>
          <div className="empty-state-desc">该商品可能已下架或不存在</div>
          <Button type="primary" onClick={() => navigate('/')} style={{ marginTop: 24 }}>
            返回首页
          </Button>
        </div>
      </div>
    );
  }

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

      <Card style={{ marginBottom: 24 }} bodyStyle={{ padding: 32 }}>
        <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap' }}>
          {/* Product Image */}
          <div style={{ width: 480, maxWidth: '100%', flexShrink: 0 }}>
            {product.image ? (
              <img 
                src={product.image} 
                alt={product.name} 
                style={{ 
                  width: '100%', 
                  borderRadius: 16,
                  boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
                }}
                onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }}
              />
            ) : (
              <div style={{ 
                width: '100%', 
                height: 480, 
                background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                borderRadius: 16,
                fontSize: 80, color: '#94a3b8'
              }}>
                <PictureOutlined />
              </div>
            )}
          </div>

          {/* Product Info */}
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 16, color: '#0f172a' }}>
              {product.name}
            </h1>
            
            <div style={{ 
              fontSize: 36, 
              color: '#ef4444', 
              fontWeight: 700, 
              marginBottom: 24,
              letterSpacing: -1
            }}>
              ¥{product.price}
            </div>

            <div style={{ 
              background: '#f8fafc', 
              borderRadius: 12, 
              padding: 20, 
              marginBottom: 24 
            }}>
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>店铺</span>
                  <span style={{ fontWeight: 500 }}>
                    <ShopOutlined style={{ marginRight: 6 }} />
                    {product.Merchant?.shop_name}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>分类</span>
                  <span>{product.Category?.name || '未分类'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>库存</span>
                  <span>{product.stock || 0} 件</span>
                </div>
                {product.color && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>颜色</span>
                    <span>{product.color}</span>
                  </div>
                )}
                {product.shape && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>外形</span>
                    <span>{product.shape}</span>
                  </div>
                )}
              </Space>
            </div>

            <div style={{ marginBottom: 32 }}>
              <span style={{ color: '#64748b', marginRight: 16 }}>购买数量</span>
              <InputNumber 
                min={1} 
                max={product.stock || 99} 
                value={quantity} 
                onChange={setQuantity}
                size="large"
                style={{ width: 120 }}
              />
            </div>

            <Space size={16}>
              <Button 
                type="primary" 
                size="large" 
                icon={<ShoppingCartOutlined />} 
                onClick={handleBuy}
                style={{ height: 56, paddingLeft: 40, paddingRight: 40, fontSize: 16 }}
              >
                立即购买
              </Button>
              <Button 
                size="large" 
                icon={isFavorite ? <HeartFilled style={{ color: '#ef4444' }} /> : <HeartOutlined />}
                onClick={handleFavorite}
                style={{ height: 56, paddingLeft: 32, paddingRight: 32 }}
              >
                {isFavorite ? '已收藏' : '收藏'}
              </Button>
            </Space>
          </div>
        </div>
      </Card>

      {/* Product Description */}
      <Card title="📝 商品详情" style={{ marginBottom: 24 }}>
        <p style={{ color: '#475569', lineHeight: 1.8 }}>
          {product.description || '暂无商品详情'}
        </p>
        {product.features && (
          <>
            <Divider />
            <h4 style={{ marginBottom: 12, color: '#334155' }}>✨ 功能特点</h4>
            <p style={{ color: '#475569', lineHeight: 1.8 }}>{product.features}</p>
          </>
        )}
      </Card>

      {/* Reviews */}
      <Card title={<span><CommentOutlined /> 商品评价 ({reviews.length})</span>}>
        {reviews.length > 0 ? (
          <List 
            dataSource={reviews} 
            renderItem={item => (
              <List.Item style={{ padding: '20px 0' }}>
                <List.Item.Meta
                  avatar={
                    <Avatar 
                      style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
                      icon={<UserOutlined />}
                      size={44}
                    />
                  }
                  title={
                    <Space>
                      <span style={{ fontWeight: 500 }}>{item.User?.name || '匿名用户'}</span>
                      <Rate disabled defaultValue={item.rating} style={{ fontSize: 14 }} />
                    </Space>
                  }
                  description={
                    <div>
                      <p style={{ color: '#475569', marginTop: 8, marginBottom: 8 }}>{item.content}</p>
                      {item.reply && (
                        <div style={{ 
                          background: '#f1f5f9', 
                          padding: '12px 16px', 
                          borderRadius: 8,
                          marginTop: 12
                        }}>
                          <span style={{ color: '#6366f1', fontWeight: 500 }}>商家回复：</span>
                          <span style={{ color: '#64748b' }}>{item.reply}</span>
                        </div>
                      )}
                    </div>
                  }
                />
              </List.Item>
            )} 
          />
        ) : (
          <div className="empty-state" style={{ padding: 40 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>💭</div>
            <div style={{ color: '#64748b' }}>暂无评价，快来抢沙发吧</div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default ProductDetail;
