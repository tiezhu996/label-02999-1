import React, { useState, useEffect } from 'react';
import { Input, Select, Space, Pagination, Empty, Spin, Button } from 'antd';
import { SearchOutlined, FilterOutlined, ReloadOutlined, ShopOutlined, PictureOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 12, total: 0 });
  const [filters, setFilters] = useState({ keyword: '', category_id: '', id: '', color: '', shape: '', features: '' });
  const [showFilters, setShowFilters] = useState(false);
  const navigate = useNavigate();

  const fetchProducts = async (page = 1) => {
    setLoading(true);
    const params = { page, pageSize: pagination.pageSize, status: 1, ...filters };
    Object.keys(params).forEach(k => !params[k] && delete params[k]);
    const res = await api.get('/products', { params });
    if (res.code === 200) {
      setProducts(res.data.list);
      setPagination({ ...pagination, current: page, total: res.data.total });
    }
    setLoading(false);
  };

  const fetchCategories = async () => {
    const res = await api.get('/categories');
    if (res.code === 200) setCategories(res.data);
  };

  useEffect(() => { fetchProducts(); fetchCategories(); }, []);

  const handleSearch = () => fetchProducts(1);

  const handleFilterChange = (key, value) => {
    setFilters({ ...filters, [key]: value });
  };

  const handleReset = () => {
    setFilters({ keyword: '', category_id: '', id: '', color: '', shape: '', features: '' });
    fetchProducts(1);
  };

  return (
    <div className="container">
      {/* Hero Section */}
      <div className="hero-section fade-in-up">
        <h1 className="hero-title">发现精选好物</h1>
        <p className="hero-subtitle">浏览数千种优质商品，找到您心仪的宝贝</p>
      </div>

      {/* Search Section */}
      <div className="search-section fade-in-up" style={{ animationDelay: '0.1s' }}>
        <Space size={12} wrap style={{ width: '100%' }}>
          <Input 
            placeholder="搜索商品名称..." 
            value={filters.keyword} 
            onChange={e => handleFilterChange('keyword', e.target.value)}
            style={{ width: 280, minWidth: 200 }}
            prefix={<SearchOutlined style={{ color: '#94a3b8', fontSize: 16 }} />}
            onPressEnter={handleSearch}
            allowClear
            size="large"
          />
          <Select 
            placeholder="选择分类" 
            value={filters.category_id || undefined} 
            onChange={v => handleFilterChange('category_id', v)}
            style={{ width: 160, minWidth: 120 }}
            allowClear 
            options={categories.map(c => ({ value: c.id, label: c.name }))}
            size="large"
          />
          <Button 
            type="primary" 
            icon={<SearchOutlined />} 
            onClick={handleSearch}
            size="large"
          >
            搜索
          </Button>
          <Button 
            icon={<FilterOutlined />} 
            onClick={() => setShowFilters(!showFilters)}
            size="large"
          >
            {showFilters ? '收起' : '筛选'}
          </Button>
          <Button 
            icon={<ReloadOutlined />} 
            onClick={handleReset}
            size="large"
          >
            重置
          </Button>
        </Space>
        
        {showFilters && (
          <div className="fade-in" style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
            <Space size={12} wrap>
              <Input 
                placeholder="商品ID精确查询" 
                value={filters.id} 
                onChange={e => handleFilterChange('id', e.target.value)}
                style={{ width: 160 }}
                onPressEnter={handleSearch}
              />
              <Input 
                placeholder="颜色" 
                value={filters.color} 
                onChange={e => handleFilterChange('color', e.target.value)}
                style={{ width: 120 }}
                onPressEnter={handleSearch}
              />
              <Input 
                placeholder="外形" 
                value={filters.shape} 
                onChange={e => handleFilterChange('shape', e.target.value)}
                style={{ width: 120 }}
                onPressEnter={handleSearch}
              />
              <Input 
                placeholder="功能特性" 
                value={filters.features} 
                onChange={e => handleFilterChange('features', e.target.value)}
                style={{ width: 160 }}
                onPressEnter={handleSearch}
              />
            </Space>
          </div>
        )}
      </div>

      {/* Products */}
      <Spin spinning={loading}>
        {products.length > 0 ? (
          <>
            <div className="product-grid">
              {products.map((product, index) => (
                <div 
                  key={product.id} 
                  className="product-card" 
                  onClick={() => navigate(`/product/${product.id}`)}
                >
                  <div className="product-image-wrapper">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="product-image"
                        onError={(e) => { e.target.onerror = null; e.target.src = ''; e.target.style.display = 'none'; if (e.target.nextElementSibling) e.target.nextElementSibling.style.display = 'flex'; }}
                      />
                    ) : null}
                    <div 
                      className="product-image" 
                      style={{ 
                        display: product.image ? 'none' : 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        color: '#94a3b8',
                        fontSize: 48
                      }}
                    >
                      <PictureOutlined />
                    </div>
                  </div>
                  <div className="product-info">
                    <div className="product-name">{product.name}</div>
                    <div className="product-price">¥{product.price}</div>
                    <div className="product-shop">
                      <ShopOutlined style={{ fontSize: 12 }} />
                      {product.Merchant?.shop_name || '官方店铺'}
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
                onChange={fetchProducts} 
                showTotal={total => (
                  <span style={{ color: '#64748b' }}>
                    共发现 <strong style={{ color: '#6366f1' }}>{total}</strong> 件商品
                  </span>
                )}
                showSizeChanger={false}
              />
            </div>
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon"><SearchOutlined /></div>
            <div className="empty-state-title">暂无商品</div>
            <div className="empty-state-desc">试试其他搜索条件吧</div>
          </div>
        )}
      </Spin>
    </div>
  );
};

export default Home;
