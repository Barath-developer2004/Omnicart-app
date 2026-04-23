import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API_BASE from '../../config/api';

export default function UserDashboard() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    const extractUserInfo = () => {
        const token = localStorage.getItem('token');
        if (!token) return { name: '', email: '' };
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return {
                name: payload.name || '',
                email: payload.email || ''
            };
        } catch {
            return { name: '', email: '' };
        }
    };

    const initialUser = extractUserInfo();

    const [name, setName] = useState(initialUser.name);
    const [email, setEmail] = useState(initialUser.email);
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [updateMessage, setUpdateMessage] = useState('');

    useEffect(() => {
        fetchUserOrders();
    }, []);

    const fetchUserOrders = async () => {
        // ... (existing code, keeping it for space or just update specific block)
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                navigate('/');
                return;
            }

            const res = await fetch(`${API_BASE}/orders/my-orders`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error('Failed to fetch orders');

            const data = await res.json();
            setOrders(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateProfile = async () => {
        if (password && password !== confirmPassword) {
            setUpdateMessage('Passwords do not match');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/users/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name, email, password })
            });

            if (res.ok) {
                const data = await res.json();
                if (data.token) {
                    localStorage.setItem('token', data.token); // update the token with new info
                }
                setUpdateMessage('Profile updated successfully');
                setPassword('');
                setConfirmPassword('');
            } else {
                setUpdateMessage('Failed to update profile');
            }
        } catch (err) {
            setUpdateMessage('Error updating profile');
        }
    };

    if (loading) return <div className="text-center py-10">Loading orders...</div>;
    if (error) return <div className="text-red-500 text-center py-10">{error}</div>;

    return (
        <div className="max-w-7xl mx-auto py-10 px-4 grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="md:col-span-1">
                <h2 className="text-2xl text-gray-700 tracking-tight font-medium mb-6">User Profile</h2>
                <form className="space-y-4">
                    <div>
                        <label className="block text-gray-600 text-sm mb-2">Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full border border-gray-200 bg-gray-50 p-2 text-gray-700 rounded focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-gray-600 text-sm mb-2">Email Address</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full border border-gray-200 bg-gray-50 p-2 text-gray-700 rounded focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-gray-600 text-sm mb-2">Password</label>
                        <input
                            type="password"
                            placeholder="Enter password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full border border-gray-200 bg-white p-2 text-gray-700 rounded outline-none focus:border-gray-400"
                        />
                    </div>
                    <div>
                        <label className="block text-gray-600 text-sm mb-2">Confirm Password</label>
                        <input
                            type="password"
                            placeholder="Confirm password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full border border-gray-200 bg-white p-2 text-gray-700 rounded outline-none focus:border-gray-400"
                        />
                    </div>
                    {updateMessage && (
                        <div className={`p-2 text-sm rounded ${updateMessage.includes('success') ? 'bg-green-50 text-green-600 border border-green-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
                            {updateMessage}
                        </div>
                    )}
                    <div className="pt-2">
                        <button type="button" onClick={handleUpdateProfile} className="bg-[#343a40] text-gray-300 hover:text-white font-medium py-2 px-4 rounded text-sm transition">
                            Update
                        </button>
                    </div>
                </form>
            </div>

            <div className="md:col-span-3">
                <h2 className="text-2xl text-gray-700 tracking-tight font-medium mb-6">My Orders</h2>
                {orders.length === 0 ? (
                    <div className="bg-gray-100 p-4 text-gray-600 rounded">You haven't placed any orders yet.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-gray-200 text-gray-500 uppercase tracking-wider text-xs">
                                    <th className="font-medium p-3">ID</th>
                                    <th className="font-medium p-3">DATE</th>
                                    <th className="font-medium p-3">TOTAL</th>
                                    <th className="font-medium p-3 text-center">PAID</th>
                                    <th className="font-medium p-3 text-center">DELIVERED</th>
                                    <th className="font-medium p-3"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {orders.map((order, index) => (
                                    <tr key={order._id} className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                                        <td className="p-3 text-gray-600 font-mono">{order._id}</td>
                                        <td className="p-3 text-gray-600">{new Date(order.createdAt).toISOString().split('T')[0]}</td>
                                        <td className="p-3 text-gray-600">${order.totalAmount}</td>
                                        <td className="p-3 text-center">
                                            {order.status === 'Completed' || order.status === 'Shipped' || order.status === 'Delivered' ? (
                                                <span className="text-green-600 font-bold text-lg">✓</span>
                                            ) : (
                                                <span className="text-red-500 font-bold text-lg">✗</span>
                                            )}
                                        </td>
                                        <td className="p-3 text-center">
                                            {order.status === 'Delivered' || order.status === 'Completed' ? (
                                                <span className="text-green-600 font-bold text-lg">✓</span>
                                            ) : (
                                                <span className="text-red-500 font-bold text-lg">✗</span>
                                            )}
                                        </td>
                                        <td className="p-3 text-right">
                                            <button className="bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs px-3 py-1 rounded transition">
                                                Details
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
