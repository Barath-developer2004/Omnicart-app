import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { useCart } from './context/CartContext';
import API_BASE from './config/api';
import Navbar from './components/Navbar';
import Home from './pages/Shop/Home';
import AdminDashboard from './pages/Admin/AdminDashboard';
import UserDashboard from './pages/User/UserDashboard';
import Checkout from './pages/Shop/Checkout';
import ProductDetails from './pages/Shop/ProductDetails';
import Login from './pages/Auth/Login';

export default function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { cartCount, refreshCart } = useCart();
  const [toast, setToast] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);    
  const navigate = useNavigate();

  useEffect(() => {
    // Check if token exists in localStorage on mount
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      setToken(savedToken);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = (queryOptions = {}) => {
    setLoading(true);
    let url = `${API_BASE}/products?`;
    if (queryOptions.search) url += `search=${queryOptions.search}&`;
    if (queryOptions.category) url += `category=${queryOptions.category}&`;
    if (queryOptions.minPrice) url += `minPrice=${queryOptions.minPrice}&`;
    if (queryOptions.maxPrice) url += `maxPrice=${queryOptions.maxPrice}&`;

    fetch(url)
      .then(res => res.json())
      .then(data => {
        setProducts(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch', err);
        setLoading(false);
      });
  };

  const handleAddToCart = async (product) => {
    try {
      const activeToken = localStorage.getItem('token') || token;
      if (!activeToken) {
        setToast({ type: 'error', msg: 'Please log in to add items to your cart!' });
        setTimeout(() => setToast(null), 3000);
        navigate('/login');
        return;
      }

      const res = await fetch(`${API_BASE}/cart/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${activeToken}` },
        body: JSON.stringify({ productId: product._id, quantity: 1 })
      });
      const data = await res.json();

      if (!res.ok || data.message === 'Not enough inventory to lock') {
        setToast({ type: 'error', msg: 'Transaction Failed: Item currently Out of Stock!' });
        setTimeout(() => setToast(null), 3000);
      } else {
        setToast({ type: 'success', msg: `${product.name} locked into your cart!` });
        setTimeout(() => setToast(null), 3000);
        refreshCart(); // ← sync the real count from the server
      }
    } catch (error) {
      setToast({ type: 'error', msg: 'Network error communicating with DB.' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const ProtectedAdminRoute = ({ children }) => {
    const role = localStorage.getItem('role');
    if (role !== 'admin') {
      return <div className="text-center mt-20 font-bold text-red-500 text-2xl">403 - Forbidden Access</div>;
    }
    return children;
  };

  const ProtectedUserRoute = ({ children }) => {
    const activeToken = localStorage.getItem('token') || token;
    if (!activeToken) {
      return <Login setToken={setToken} />;
    }
    return children;
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] relative">
      {toast && (
        <div
          className={`toast-in fixed top-20 right-4 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-white text-sm font-semibold max-w-xs`}
          style={{
            background: toast.type === 'success'
              ? 'linear-gradient(135deg, #10b981, #059669)'
              : 'linear-gradient(135deg, #ef4444, #dc2626)',
            border: '1px solid rgba(255,255,255,0.2)'
          }}
        >
          <span className="text-lg">{toast.type === 'success' ? '✓' : '✕'}</span>
          {toast.msg}
        </div>
      )}
      <Navbar cartCount={cartCount} token={token} setToken={setToken} onSearch={fetchProducts} />
      <Routes>
        <Route path="/" element={<Home products={products} loading={loading} handleAddToCart={handleAddToCart} onFilter={fetchProducts} />} />
        <Route path="/shop" element={<Home products={products} loading={loading} handleAddToCart={handleAddToCart} onFilter={fetchProducts} />} />
        <Route path="/product/:id" element={<ProductDetails />} />
        
        {/* Guarded Authentication Routes */}
        <Route path="/admin" element={
          <ProtectedAdminRoute>
            <AdminDashboard />
          </ProtectedAdminRoute>
        } />
        
        <Route path="/dashboard" element={
          <ProtectedUserRoute>
            <UserDashboard />
          </ProtectedUserRoute>
        } />
        
        <Route path="/checkout" element={
          <ProtectedUserRoute>
            <Checkout />
          </ProtectedUserRoute>
        } />
        
        <Route path="/login" element={<Login setToken={setToken} />} />
      </Routes>
    </div>
  );
}
