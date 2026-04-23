import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User, ArrowRight, ShoppingBag } from 'lucide-react';
import API_BASE from '../../config/api';

export default function Login({ setToken }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isRegister, setIsRegister] = useState(false);
    const [error, setError] = useState(null);
    const [successMsg, setSuccessMsg] = useState(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccessMsg(null);
        setLoading(true);

        const url = isRegister
            ? `${API_BASE}/users/register`
            : `${API_BASE}/users/login`;

        try {
            const bodyPayload = isRegister ? { name, email, password } : { email, password };
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bodyPayload)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || data.message || 'Operation failed');

            if (isRegister) {
                setSuccessMsg('Account created! Please sign in.');
                setIsRegister(false);
            } else {
                localStorage.setItem('token', data.token);
                if (data.user?.role) localStorage.setItem('role', data.user.role);
                if (setToken) setToken(data.token);
                navigate('/');
                window.location.reload();
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const inputClass = `w-full pl-10 pr-4 py-3 rounded-xl text-gray-800 text-sm font-medium outline-none border transition-all duration-200 placeholder-gray-400
        bg-white border-gray-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-100`;

    return (
        <div className="min-h-[calc(100vh-64px)] flex">
            {/* Left panel — branding */}
            <div
                className="hidden lg:flex lg:w-1/2 flex-col items-center justify-center p-16 relative overflow-hidden"
                style={{ background: 'linear-gradient(145deg, #1a1e23 0%, #2d3339 100%)' }}
            >
                {/* Decorative circles */}
                <div
                    className="absolute w-96 h-96 rounded-full opacity-10 -top-24 -left-24"
                    style={{ background: 'radial-gradient(circle, #17a2b8, transparent)' }}
                />
                <div
                    className="absolute w-72 h-72 rounded-full opacity-10 -bottom-16 -right-16"
                    style={{ background: 'radial-gradient(circle, #6366f1, transparent)' }}
                />

                <div className="relative z-10 text-center">
                    <div
                        className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-4xl font-black mx-auto mb-6 shadow-2xl"
                        style={{ background: 'linear-gradient(135deg, #17a2b8, #138496)' }}
                    >
                        P
                    </div>
                    <h1 className="text-4xl font-black text-white mb-3 tracking-tight">
                        Pro<span style={{ color: '#17a2b8' }}>Shop</span>
                    </h1>
                    <p className="text-gray-400 text-lg leading-relaxed max-w-sm">
                        Discover premium products with lightning-fast checkout and real-time inventory.
                    </p>

                    <div className="mt-12 grid grid-cols-3 gap-6">
                        {['10K+ Products', 'Secure Payment', 'Fast Delivery'].map((item, i) => (
                            <div key={i} className="text-center">
                                <div
                                    className="w-12 h-12 rounded-xl mx-auto mb-2 flex items-center justify-center"
                                    style={{ background: 'rgba(23,162,184,0.15)', border: '1px solid rgba(23,162,184,0.3)' }}
                                >
                                    <ShoppingBag className="w-5 h-5" style={{ color: '#17a2b8' }} />
                                </div>
                                <p className="text-xs text-gray-400 font-medium">{item}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right panel — form */}
            <div className="flex-1 flex items-center justify-center p-8 bg-[#f0f2f5]">
                <div className="w-full max-w-md">
                    <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
                        <div className="mb-8">
                            <h2 className="text-2xl font-bold text-gray-900 mb-1">
                                {isRegister ? 'Create your account' : 'Welcome back'}
                            </h2>
                            <p className="text-gray-500 text-sm">
                                {isRegister ? 'Join thousands of happy shoppers' : 'Sign in to continue shopping'}
                            </p>
                        </div>

                        {error && (
                            <div className="mb-5 flex items-start gap-3 bg-red-50 border border-red-100 text-red-700 p-4 rounded-xl text-sm">
                                <span className="text-red-500 text-base leading-none mt-0.5">✕</span>
                                {error}
                            </div>
                        )}
                        {successMsg && (
                            <div className="mb-5 flex items-start gap-3 bg-green-50 border border-green-100 text-green-700 p-4 rounded-xl text-sm">
                                <span className="text-green-500 text-base leading-none mt-0.5">✓</span>
                                {successMsg}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {isRegister && (
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Full name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required={isRegister}
                                        className={inputClass}
                                    />
                                </div>
                            )}
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="email"
                                    placeholder="Email address"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    className={inputClass}
                                />
                            </div>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="password"
                                    placeholder="Password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 hover:opacity-90 hover:-translate-y-px disabled:opacity-60 disabled:cursor-not-allowed shadow-lg mt-2"
                                style={{ background: loading ? '#9ca3af' : 'linear-gradient(135deg, #1a1e23, #343a40)' }}
                            >
                                {loading ? (
                                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4" />
                                        <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                ) : (
                                    <>
                                        {isRegister ? 'Create Account' : 'Sign In'}
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-6 pt-6 border-t border-gray-100 text-center">
                            <p className="text-sm text-gray-500">
                                {isRegister ? 'Already have an account?' : "Don't have an account?"}
                                <button
                                    type="button"
                                    onClick={() => { setIsRegister(!isRegister); setError(null); setSuccessMsg(null); }}
                                    className="ml-2 font-semibold hover:underline transition-colors"
                                    style={{ color: '#17a2b8' }}
                                >
                                    {isRegister ? 'Sign In' : 'Create one'}
                                </button>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
