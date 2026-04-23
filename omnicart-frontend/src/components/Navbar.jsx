import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, LogOut, Search } from 'lucide-react';

export default function Navbar({ cartCount, token, setToken, onSearch }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [focused, setFocused] = useState(false);

  const extractUserName = () => {
    if (!token) return 'Profile';
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.name || 'Profile';
    } catch {
      return 'Profile';
    }
  };

  const userName = extractUserName();
  const userRole = localStorage.getItem('role');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setToken(null);
    navigate('/login');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) onSearch({ search: searchTerm });
    navigate('/');
  };

  return (
    <nav
      style={{
        background: 'linear-gradient(135deg, #1a1e23 0%, #2d3339 50%, #1a1e23 100%)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
      className="sticky top-0 z-50 shadow-2xl"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">

          {/* Brand */}
          <Link
            to="/"
            onClick={() => onSearch && onSearch({})}
            className="flex items-center gap-2.5 flex-shrink-0 group"
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center font-black text-white text-lg shadow-lg group-hover:scale-105 transition-transform duration-200"
              style={{ background: 'linear-gradient(135deg, #17a2b8, #138496)' }}
            >
              P
            </div>
            <span className="font-bold text-white text-lg tracking-tight hidden sm:block">
              Pro<span style={{ color: '#17a2b8' }}>Shop</span>
            </span>
          </Link>

          {/* Search */}
          <form
            onSubmit={handleSearchSubmit}
            className={`flex-1 max-w-xl transition-all duration-300 ${focused ? 'max-w-2xl' : ''}`}
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm text-white placeholder-gray-500 outline-none transition-all duration-300"
                style={{
                  background: focused ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.06)',
                  border: focused ? '1px solid rgba(23,162,184,0.6)' : '1px solid rgba(255,255,255,0.08)',
                  boxShadow: focused ? '0 0 0 3px rgba(23,162,184,0.15)' : 'none',
                }}
              />
              {searchTerm && (
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 rounded-lg text-xs font-semibold text-white transition-colors"
                  style={{ background: 'linear-gradient(135deg, #17a2b8, #138496)' }}
                >
                  Go
                </button>
              )}
            </div>
          </form>

          {/* Right nav */}
          <div className="flex items-center gap-1 flex-shrink-0">
            {/* Cart */}
            <Link
              to="/checkout"
              className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-gray-300 hover:text-white hover:bg-white/10 transition-all duration-200 group"
            >
              <ShoppingCart className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium hidden sm:block">Cart</span>
              {cartCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full text-xs font-bold text-white flex items-center justify-center badge-pulse"
                  style={{ background: 'linear-gradient(135deg, #17a2b8, #138496)' }}
                >
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </Link>

            {/* Divider */}
            <div className="w-px h-6 bg-white/10 mx-1" />

            {token ? (
              <>
                <Link
                  to={userRole === 'admin' ? '/admin' : '/dashboard'}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-gray-300 hover:text-white hover:bg-white/10 transition-all duration-200"
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                  >
                    {(userRole === 'admin' ? 'A' : userName.charAt(0)).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium hidden md:block max-w-[100px] truncate">
                    {userRole === 'admin' ? 'Admin' : userName}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-2 rounded-xl text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 hover:-translate-y-px"
                style={{ background: 'linear-gradient(135deg, #17a2b8, #138496)' }}
              >
                <User className="w-4 h-4" />
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
