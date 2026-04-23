import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API_BASE from '../../config/api';

export default function AdminDashboard() {
    const [orders, setOrders] = useState([]);
    const [users, setUsers] = useState([]);
    const [products, setProducts] = useState([]);
    const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'products', 'users'
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [successMsg, setSuccessMsg] = useState('');
    const navigate = useNavigate();

    const [editingProductId, setEditingProductId] = useState(null);
    const [productForm, setProductForm] = useState({
        name: '', description: '', price: '', category: '', imageUrl: '', initial_stock: '15'
    });

    useEffect(() => {
        fetchAdminData();
    }, []);

    const fetchAdminData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                navigate('/');
                return;
            }

            // Fetch Orders
            const ordersRes = await fetch(`${API_BASE}/orders`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!ordersRes.ok) {
                if (ordersRes.status === 403) throw new Error('Access Denied. Admins only.');
                throw new Error('Failed to load orders');
            }
            const ordersData = await ordersRes.json();
            setOrders(ordersData);

            // Fetch Users
            const usersRes = await fetch(`${API_BASE}/users`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (usersRes.ok) {
                const usersData = await usersRes.json();
                setUsers(usersData);
            }

            // Fetch Products
            const productsRes = await fetch(`${API_BASE}/products`);
            if (productsRes.ok) {
                const productsData = await productsRes.json();
                setProducts(productsData);
            }

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const [imageFile, setImageFile] = useState(null);

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file); // Hold the raw physical file to send to AWS S3   
            
            // Still keep a preview reader so the Admin can see what they are uploading right now
            const reader = new FileReader();
            reader.onloadend = () => {
                setProductForm({ ...productForm, imageUrl: reader.result });    
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAddOrUpdateProduct = async (e) => {
        e.preventDefault();
        setSuccessMsg('');
        setError(null);
        try {
            const token = localStorage.getItem('token');
            const url = editingProductId 
                ? `${API_BASE}/products/${editingProductId}`
                : `${API_BASE}/products`;
            const method = editingProductId ? 'PUT' : 'POST';

            let options = {};

            // Creating a new product? We need FormData so we can hurl the physical file to the AWS pipeline
            if (!editingProductId && imageFile) {
                const formData = new FormData();
                formData.append('name', productForm.name);
                formData.append('description', productForm.description);
                formData.append('price', productForm.price);
                formData.append('category', productForm.category);
                formData.append('initial_stock', productForm.initial_stock);
                if (productForm.dynamic_attributes) formData.append('dynamic_attributes', JSON.stringify(productForm.dynamic_attributes));
                
                // Append the physical binary file. The backend Multer interceptor is looking for the key 'imageFile'
                formData.append('imageFile', imageFile);

                options = {
                    method: method,
                    headers: { 'Authorization': `Bearer ${token}` }, // Note: No Content-Type header on purpose! The browser auto-sets dynamic boundaries for FormData
                    body: formData
                };
            } else {
                // Standard JSON for text-only updates, or manually pasting a URL
                options = {
                    method: method,
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(productForm)
                };
            }

            const res = await fetch(url, options);

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `Failed to ${editingProductId ? 'update' : 'add'} product`);
            setSuccessMsg(`Product ${editingProductId ? 'updated' : 'added'} successfully (and routed via AWS)!`);
            cancelEdit();
            fetchAdminData();
            setImageFile(null);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleEditProduct = (product) => {
        setEditingProductId(product._id);
        setProductForm({
            name: product.name || '',
            description: product.description || '',
            price: product.price || '',
            category: product.category || '',
            imageUrl: product.imageUrl || '',
            initial_stock: product.initial_stock || ''
        });
        window.scrollTo(0, 0);
    };

    const cancelEdit = () => {
        setEditingProductId(null);
        setImageFile(null);
        setProductForm({ name: '', description: '', price: '', category: '', imageUrl: '', initial_stock: '15' });
    };

    const handleDeleteProduct = async (productId) => {
        if (!confirm('Are you sure you want to delete this product?')) return;  
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/products/${productId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to delete product');
            fetchAdminData();
        } catch (err) {
            setError(err.message);
        }
    };

    const handleUpdateOrderStatus = async (orderId, newStatus) => {
        if (!confirm(`Are you sure you want to mark this order as ${newStatus}?`)) return;
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/orders/${orderId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: newStatus })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to update order status');
            setSuccessMsg(`Order marked as ${newStatus} successfully.`);
            setTimeout(() => setSuccessMsg(''), 3000);
            fetchAdminData();
        } catch (err) {
            setError(err.message);
            setTimeout(() => setError(null), 4000);
        }
    };

    const handleDeleteUser = async (userId) => {
        if (!confirm('Are you sure you want to delete this user?')) return;     
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/users/${userId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error('Failed to delete user');
            fetchAdminData();
        } catch (err) {
            setError(err.message);
        }
    };

    if (loading) return <div className="text-center py-10 text-gray-600 text-lg">Loading Admin Dashboard...</div>;

    return (
        <div className="max-w-7xl mx-auto py-10 px-4">
            <h1 className="text-4xl text-gray-800 tracking-tight font-bold mb-10">Admin Dashboard</h1>

            {error && <div className="bg-red-50 text-red-600 p-4 border border-red-200 rounded mb-6 text-base">{error}</div>}
            {successMsg && <div className="bg-green-50 text-green-600 p-4 border border-green-200 rounded mb-6 text-base">{successMsg}</div>}

            <div className="flex gap-6 mb-8 pb-4 border-b border-gray-200">     
                <button
                    className={`text-lg font-semibold transition pb-4 -mb-[17px] border-b-4 ${activeTab === 'orders' ? 'text-[#343a40] border-[#343a40]' : 'text-gray-500 border-transparent hover:text-gray-800'}`}
                    onClick={() => setActiveTab('orders')}
                >
                    Orders
                </button>
                <button
                    className={`text-lg font-semibold transition pb-4 -mb-[17px] border-b-4 ${activeTab === 'users' ? 'text-[#343a40] border-[#343a40]' : 'text-gray-500 border-transparent hover:text-gray-800'}`}
                    onClick={() => setActiveTab('users')}
                >
                    Users
                </button>
                <button
                    className={`text-lg font-semibold transition pb-4 -mb-[17px] border-b-4 ${activeTab === 'products' ? 'text-[#343a40] border-[#343a40]' : 'text-gray-500 border-transparent hover:text-gray-800'}`}
                    onClick={() => setActiveTab('products')}
                >
                    Products
                </button>
            </div>

            {/* Orders Tab */}
            {activeTab === 'orders' && (
                <div>
                    <h2 className="text-3xl text-gray-800 font-semibold mb-6">Recent Orders</h2>
                    {orders.length === 0 ? (
                        <div className="bg-gray-100 p-6 text-gray-700 text-lg rounded">No orders placed yet.</div>
                    ) : (
                        <div className="overflow-x-auto shadow-sm border border-gray-200 rounded-lg">
                            <table className="w-full text-left border-collapse text-base bg-white">
                                <thead>
                                    <tr className="border-b border-gray-200 bg-gray-50 text-gray-700 uppercase tracking-wider text-sm">
                                        <th className="font-bold p-4">ID</th> 
                                        <th className="font-bold p-4">USER</th>
                                        <th className="font-bold p-4">DATE</th>
                                        <th className="font-bold p-4">TOTAL</th>
                                        <th className="font-bold p-4 text-center">STATUS</th>
                                        <th className="font-bold p-4 text-right">ACTIONS</th>   
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">    
                                    {orders.map((order, index) => {
                                        const user = users.find(u => (u.id || u._id || '').toString() === order.userId?.toString());   
                                        return (
                                        <tr key={order._id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50 hover:bg-gray-100'}>
                                            <td className="p-4 text-gray-700 font-mono">{(order._id || '').toString().substring(0, 8)}...</td>
                                            <td className="p-4 text-gray-900 font-semibold">{user ? (user.name || user.email) : 'Unknown'}</td>
                                            <td className="p-4 text-gray-700">{order.createdAt ? new Date(order.createdAt).toISOString().split('T')[0] : 'N/A'}</td>
                                            <td className="p-4 text-gray-900 font-semibold">${order.totalAmount}</td>
                                            <td className="p-4 text-center">    
                                                {order.status === 'Cancelled' ? (
                                                    <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-bold">Cancelled</span>
                                                ) : order.status === 'Completed' || order.status === 'Delivered' ? (
                                                    <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold">{order.status}</span>
                                                ) : order.status === 'Shipped' ? (
                                                    <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">Shipped</span>
                                                ) : order.status === 'Processing' ? (
                                                    <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-bold">Processing</span>
                                                ) : (
                                                    <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-bold">{order.status}</span>
                                                )}
                                            </td>

                                {/* Status Progression Map: what statuses are available to move to */}
                                {(() => {
                                    const terminalStatuses = ['Completed', 'Delivered', 'Cancelled'];
                                    const isTerminal = terminalStatuses.includes(order.status);
                                    const nextStatusMap = {
                                        'Pending':    ['Processing', 'Cancelled'],
                                        'Processing': ['Shipped', 'Cancelled'],
                                        'Shipped':    ['Delivered', 'Completed'],
                                    };
                                    const nextStatuses = nextStatusMap[order.status] || [];

                                    return (
                                        <td className="p-4 text-right">
                                            <div className="flex justify-end gap-2 flex-wrap">
                                                {!isTerminal && nextStatuses.map(s => (
                                                    <button
                                                        key={s}
                                                        onClick={() => handleUpdateOrderStatus(order._id, s)}
                                                        className={`font-medium px-3 py-1.5 rounded text-sm transition text-white ${
                                                            s === 'Cancelled'
                                                                ? 'bg-red-600 hover:bg-red-700'
                                                                : 'bg-blue-600 hover:bg-blue-700'
                                                        }`}
                                                    >
                                                        {s === 'Cancelled' ? 'Cancel' : `→ ${s}`}
                                                    </button>
                                                ))}
                                                {isTerminal && (
                                                    <span className="text-gray-400 text-sm italic">No actions</span>
                                                )}
                                            </div>
                                        </td>
                                    );
                                })()}
                                        </tr>
                                    )})}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Users Tab */}
            {activeTab === 'users' && (
                <div>
                    <h2 className="text-3xl text-gray-800 font-semibold mb-6">Manage Users</h2>
                    {users.length === 0 ? (
                        <div className="bg-gray-100 p-6 text-gray-700 text-lg rounded">No users found.</div>
                    ) : (
                        <div className="overflow-x-auto shadow-sm border border-gray-200 rounded-lg">
                            <table className="w-full text-left border-collapse text-base bg-white">
                                <thead>
                                    <tr className="border-b border-gray-200 bg-gray-50 text-gray-700 uppercase tracking-wider text-sm">
                                        <th className="font-bold p-4">ID</th> 
                                        <th className="font-bold p-4">NAME</th>
                                        <th className="font-bold p-4">EMAIL</th>
                                        <th className="font-bold p-4 text-center">ADMIN</th>
                                        <th className="font-bold p-4 text-right">ACTIONS</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">    
                                    {users.map((user, index) => {
                                        const identifier = user.id || user._id; // handling Postgres (id) or Mongo (_id) properly
                                        return (
                                        <tr key={identifier} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50 hover:bg-gray-100'}>
                                            <td className="p-4 text-gray-700 font-mono">{(identifier || '').toString().substring(0, 8)}...</td>
                                            <td className="p-4 text-gray-900 font-semibold">{user.name || 'N/A'}</td>
                                            <td className="p-4 text-blue-700 font-medium"><a href={`mailto:${user.email}`} className="hover:underline">{user.email}</a></td>
                                            <td className="p-4 text-center text-xl">    
                                                {user.isAdmin || user.role === 'admin' ? (
                                                    <span className="text-green-600 font-bold">&#10003;</span>
                                                ) : (
                                                    <span className="text-red-500 font-bold">&#10005;</span>
                                                )}
                                            </td>
                                            <td className="p-4 text-right flex justify-end gap-3">
                                                <button
                                                    onClick={() => handleDeleteUser(identifier)}
                                                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition font-bold shadow-sm"
                                                >
                                                    Delete User
                                                </button>
                                            </td>
                                        </tr>
                                    )})}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Products Tab */}
            {activeTab === 'products' && (
                <div>
                    <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-10 shadow-sm transition-all duration-300">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl text-gray-800 font-bold">{editingProductId ? 'Edit Product details' : 'Add New Product'}</h2>
                            {editingProductId && (
                                <button onClick={cancelEdit} className="text-gray-500 hover:text-red-600 underline font-medium">Cancel Edit</button>
                            )}
                        </div>
                        <form onSubmit={handleAddOrUpdateProduct} className="space-y-6"> 
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-gray-800 font-semibold mb-2">Product Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={productForm.name}
                                        onChange={(e) => setProductForm({...productForm, name: e.target.value})}
                                        className="w-full border border-gray-300 bg-white p-3 text-gray-800 text-lg rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"       
                                    />
                                </div>
                                <div>
                                    <label className="block text-gray-800 font-semibold mb-2">Price ($)</label>
                                    <input
                                        type="number"
                                        required
                                        value={productForm.price}
                                        onChange={(e) => setProductForm({...productForm, price: e.target.value})}
                                        className="w-full border border-gray-300 bg-white p-3 text-gray-800 text-lg rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"       
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-gray-800 font-semibold mb-2">Description</label>
                                <textarea
                                    required
                                    value={productForm.description}
                                    onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                                    className="w-full border border-gray-300 bg-white p-3 text-gray-800 text-lg rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 h-32"      
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div>
                                    <label className="block text-gray-800 font-semibold mb-2">Category</label>
                                    <input
                                        type="text"
                                        required
                                        value={productForm.category}
                                        onChange={(e) => setProductForm({...productForm, category: e.target.value})}
                                        className="w-full border border-gray-300 bg-white p-3 text-gray-800 text-lg rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-gray-800 font-semibold mb-2">Product Image (Upload to AWS)</label>
                                    <div className="flex flex-col gap-2">
                                        <input
                                            type="text"
                                            placeholder="Paste image URL here... (or use uploader below)"
                                            value={productForm.imageUrl && !productForm.imageUrl.startsWith('data:') ? productForm.imageUrl : ''}
                                            onChange={(e) => setProductForm({...productForm, imageUrl: e.target.value})}
                                            className="w-full border border-gray-300 bg-white p-3 text-gray-800 text-base rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                                        />
                                        <div className="flex items-center gap-2 w-full bg-blue-50 border border-blue-200 rounded p-2 relative overflow-hidden">
                                            <span className="font-bold text-blue-800 px-2 flex items-center gap-2">
                                                ☁️ AWS S3 Upload:
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleImageUpload}
                                                className="w-full text-blue-900 text-base font-medium file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                                            />
                                        </div>
                                    </div>
                                    {productForm.imageUrl && !productForm.imageUrl.startsWith('data:') && (
                                         <p className="text-xs text-green-600 mt-2 font-bold">✓ Live external image URL assigned</p>
                                    )}
                                    {imageFile && (
                                         <p className="text-xs text-blue-600 mt-2 font-bold bg-blue-100 p-2 rounded">✓ File selected: {imageFile.name}. Ready to blast to AWS S3!</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-gray-800 font-semibold mb-2">Internal Stock (Optional Override)</label>
                                    <input
                                        type="number"
                                        value={productForm.initial_stock}
                                        onChange={(e) => setProductForm({...productForm, initial_stock: e.target.value})}
                                        placeholder={editingProductId ? "Leave blank to keep stock" : "10"}
                                        className="w-full border border-gray-300 bg-white p-3 text-gray-800 text-lg rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    />
                                </div>
                            </div>
                            <button type="submit" className={`text-white text-lg font-bold py-4 px-8 rounded-md transition-colors shadow flex items-center justify-center gap-2 ${editingProductId ? 'bg-blue-600 hover:bg-blue-700 w-full' : 'bg-[#343a40] hover:bg-black'}`}>
                                {editingProductId ? 'Update Existing Product' : '+ Add Product to Store'}
                            </button>
                        </form>
                    </div>

                    <h2 className="text-3xl text-gray-800 font-semibold mb-6">Manage Products</h2>
                    {products.length === 0 ? (
                        <div className="bg-gray-100 p-6 text-gray-700 text-lg rounded">No products found.</div>
                    ) : (
                        <div className="overflow-x-auto shadow-sm border border-gray-200 rounded-lg">
                            <table className="w-full text-left border-collapse text-base bg-white">
                                <thead>
                                    <tr className="border-b border-gray-200 bg-gray-50 text-gray-700 uppercase tracking-wider text-sm">
                                        <th className="font-bold p-4">IMAGE</th>
                                        <th className="font-bold p-4">NAME</th>
                                        <th className="font-bold p-4 text-center">PRICE</th>
                                        <th className="font-bold p-4">CATEGORY</th>
                                        <th className="font-bold p-4 text-right">ACTIONS</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {products.map((product, index) => (
                                        <tr key={product._id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50 hover:bg-gray-100'}>
                                            <td className="p-4">
                                                {product.imageUrl ? (
                                                    <img src={product.imageUrl} alt={product.name} className="w-16 h-16 object-cover rounded shadow-sm border border-gray-200" />
                                                ) : (
                                                    <div className="w-16 h-16 bg-gray-200 rounded border border-gray-300 flex items-center justify-center text-xs text-gray-500 font-bold">No Img</div>
                                                )}
                                            </td>
                                            <td className="p-4 text-gray-900 font-semibold">{product.name}</td>
                                            <td className="p-4 text-center text-gray-800 font-bold">${product.price}</td>
                                            <td className="p-4 text-gray-700">{product.category}</td>
                                            <td className="p-4 text-right flex justify-end gap-2 items-center h-full pt-6">
                                                <button
                                                    onClick={() => handleEditProduct(product)}
                                                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition font-bold shadow-sm"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteProduct(product._id)}
                                                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition font-bold shadow-sm"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
