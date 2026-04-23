import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import API_BASE from '../../config/api';

export default function Checkout() {
    const navigate = useNavigate();
    const { refreshCart } = useCart();

    const extractUserInfo = () => {
        const token = localStorage.getItem('token');
        if (!token) return { address: '', mobile: '', name: 'John Doe', email: 'john@example.com' };
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return {
                address: payload.address || '',
                mobile: payload.mobile || '',
                name: payload.name || 'Current User',
                email: payload.email || 'user@example.com'
            };
        } catch {
            return { address: '', mobile: '', name: 'John Doe', email: 'john@example.com' };
        }
    };

    const initialUser = extractUserInfo();

    const [cart, setCart] = useState({ items: [], total: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [orderId, setOrderId] = useState(null);

    const [shippingAddress, setShippingAddress] = useState(initialUser.address);
    const [mobileNumber, setMobileNumber] = useState(initialUser.mobile);       

    const [showPayment, setShowPayment] = useState(false);
    const [paymentProcessing, setPaymentProcessing] = useState(false);
    const [cardDetails, setCardDetails] = useState({
        number: '',
        expiry: '',
        cvc: '',
        name: ''
    });

    const fetchCart = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                navigate('/Login');
                return;
            }
            const res = await fetch(`${API_BASE}/cart`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to load cart');
            const data = await res.json();
            setCart(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCart();
    }, []);

    const handleRemoveItem = async (productId) => {
        if (!productId) {
            setError('Invalid product ID');
            return;
        }
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/cart/remove/${productId}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to remove item');
            fetchCart();
            refreshCart(); // sync navbar count
        } catch (err) {
            setError(err.message);
        }
    };

    const handleAddItem = async (productId) => {
        if (!productId) {
            setError('Invalid product ID');
            return;
        }
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/cart/add`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ productId })
            });
            if (!res.ok) throw new Error('Failed to add item');
            fetchCart();
            refreshCart(); // sync navbar count
        } catch (err) {
            setError(err.message);
        }
    };

    const handleProceedToPayment = (e) => {
        e.preventDefault();
        if (!shippingAddress || !mobileNumber) {
            setError('Please provide shipping address and mobile number to check out.');
            return;
        }
        setError(null);
        setShowPayment(true);
    };

    const processDummyPayment = async (e) => {
        e.preventDefault();
        if (!cardDetails.number || !cardDetails.expiry || !cardDetails.cvc || !cardDetails.name) {
            setError('Please fill in all card details.');
            return;
        }
        
        setPaymentProcessing(true);
        setError(null);

        // Simulate secure network delay for payment processing
        setTimeout(async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await fetch(`${API_BASE}/cart/checkout`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ shippingAddress, mobileNumber })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Checkout failed');      

                setOrderId(data.orderId || Math.random().toString(36).substr(2, 9).toUpperCase());
                setSuccess(true);
                setShowPayment(false);
                setCart({ items: [], total: 0 });
                refreshCart(); // sync navbar to 0 after checkout
            } catch (err) {
                setError(err.message);
                setShowPayment(false); // Hide dummy modal to show error
            } finally {
                setPaymentProcessing(false);
            }
        }, 1500);
    };

    if (loading) return <div className="text-center py-10">Loading Cart...</div>;

    const itemsTotal = (cart.items || []).reduce((acc, item) => {
        const price = item.price || 0;  
        return acc + (price * (item.quantity || 1));
    }, 0);
    const shipping = itemsTotal > 0 ? 10.00 : 0;
    const tax = itemsTotal * 0.15;
    const finalTotal = itemsTotal + shipping + tax;

    return (
        <div className="max-w-7xl mx-auto py-10 px-4">
            <h1 className="text-3xl text-gray-700 tracking-tight font-medium mb-6">
                {success ? `Order ${orderId}` : 'Checkout'}
            </h1>

            {error && <div className="bg-red-50 text-red-600 p-4 border border-red-200 rounded mb-6">{error}</div>}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                {/* Left Column: Shipping, Payment, Items */}
                <div className="md:col-span-2 space-y-8">

                    {/* Shipping */}
                    <div className="border-b border-gray-200 pb-8">
                        <h2 className="text-2xl text-gray-700 font-medium mb-4">Shipping</h2>
                        <div className="text-gray-600 mb-4 space-y-1">
                            <p><strong>Name:</strong> {initialUser.name}</p>    
                            <p><strong>Email:</strong> <a href={`mailto:${initialUser.email}`} className="text-[#343a40] underline">{initialUser.email}</a></p> 
                            <div className="mt-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Address & Mobile</label>
                                {!success ? (
                                    <div className="flex flex-col sm:flex-row gap-2">
                                        <input
                                            type="text"
                                            value={shippingAddress}
                                            onChange={(e) => setShippingAddress(e.target.value)}
                                            placeholder="Enter address"
                                            className="border border-gray-200 p-2 rounded w-full focus:outline-none focus:border-gray-400"
                                        />
                                        <input
                                            type="text"
                                            value={mobileNumber}
                                            onChange={(e) => setMobileNumber(e.target.value)}
                                            placeholder="Mobile"
                                            className="border border-gray-200 p-2 rounded w-full sm:w-1/3 focus:outline-none focus:border-gray-400"
                                        />
                                    </div>
                                ) : (
                                    <p>{shippingAddress}, {mobileNumber}</p>    
                                )}
                            </div>
                        </div>
                        {success ? (
                            <div className="bg-green-100 text-green-800 p-3 rounded text-sm w-full font-medium">Delivered at {new Date().toLocaleString()}</div>
                        ) : (
                            <div className="bg-red-100 text-red-800 p-3 rounded text-sm w-full font-medium">Not Delivered</div>
                        )}
                    </div>

                    {/* Payment Method */}
                    <div className="border-b border-gray-200 pb-8">
                        <h2 className="text-2xl text-gray-700 font-medium mb-4">Payment Method</h2>
                        <div className="text-gray-600 mb-4">
                            <p><strong>Method:</strong> Credit Card</p>
                        </div>
                        {success ? (
                            <div className="bg-green-100 text-green-800 p-3 rounded text-sm w-full font-medium">Paid on {new Date().toLocaleString()}</div>     
                        ) : (
                            <div className="bg-yellow-100 text-yellow-800 p-3 rounded text-sm w-full font-medium">Pending Payment</div>
                        )}
                    </div>

                    {/* Order Items */}
                    <div>
                        <h2 className="text-2xl text-gray-700 font-medium mb-4">Order Items</h2>
                        {(cart.items || []).length === 0 && !success ? (        
                            <div className="bg-gray-100 text-gray-600 p-4 rounded text-sm">Your cart is empty <Link to="/" className="text-[#343a40] underline font-medium ml-2">Go Back to Shop</Link></div>
                        ) : (
                            <div className="divide-y divide-gray-200">
                                {(cart.items || []).map((item, index) => {      
                                    const prodPrice = item.price || 0;
                                    const prodId = item.productId || item._id; // depending on backend structure
                                    return (
                                    <div key={index} className="py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                                        <div className="flex items-center gap-4 w-full sm:w-auto">
                                            {item.imageUrl ? (
                                                <img src={item.imageUrl} alt={item.name} className="w-16 h-16 object-cover rounded shadow-sm border border-gray-200" />
                                            ) : (
                                                <div className="w-16 h-16 bg-gray-100 rounded flex items-center justify-center text-xs text-gray-400 border border-gray-200">No Img</div> 
                                            )}
                                            <Link to={`/product/${prodId}`} className="text-gray-800 font-semibold hover:underline hover:text-blue-600 truncate max-w-[200px] sm:max-w-xs">
                                                {item.name || 'Product'}
                                            </Link>
                                        </div>
                                        <div className="text-gray-600 font-mono text-sm flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                                            {!success && (
                                                <div className="flex items-center">
                                                    <button onClick={() => handleRemoveItem(prodId)} className="text-red-500 hover:text-red-700 p-2 rounded-full transition" title="Remove">
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            )}
                                            <div className="flex flex-col items-end">
                                                <span className="text-xs text-gray-400">{item.quantity} x ${prodPrice.toFixed(2)}</span>
                                                <span className="font-bold text-gray-800 text-base">${(item.quantity * prodPrice).toFixed(2)}</span>
                                            </div>
                                        </div>
                                    </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>

                </div>

                {/* Right Column: Order Summary */}
                <div className="md:col-span-1">
                    <div className="border border-gray-200 rounded p-0 overflow-hidden shadow-sm">
                        <h2 className="text-xl text-gray-800 tracking-tight font-bold p-4 border-b border-gray-200 bg-gray-50">Order Summary</h2>
                        <div className="divide-y divide-gray-200 bg-white">
                            <div className="p-4 flex justify-between text-gray-600">
                                <span className="font-medium">Items</span>
                                <span>${itemsTotal.toFixed(2)}</span>
                            </div>
                            <div className="p-4 flex justify-between text-gray-600">
                                <span className="font-medium">Shipping</span>
                                <span>${shipping.toFixed(2)}</span>
                            </div>
                            <div className="p-4 flex justify-between text-gray-600">
                                <span className="font-medium">Tax (15%)</span>
                                <span>${tax.toFixed(2)}</span>
                            </div>
                            <div className="p-5 flex justify-between text-gray-900 font-bold text-lg bg-gray-50 border-t-2 border-gray-200">       
                                <span>Total</span>
                                <span>${finalTotal.toFixed(2)}</span>
                            </div>
                        </div>

                        {!success && (
                            <div className="p-4 border-t border-gray-200 bg-white">
                                <button
                                    onClick={handleProceedToPayment}
                                    disabled={(cart.items || []).length === 0}  
                                    className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow flex justify-center items-center gap-2"      
                                >
                                    💳 Pay with Card
                                </button>
                            </div>
                        )}
                        {success && (
                            <div className="p-4 border-t border-gray-200 bg-white flex justify-center">
                                <div className="w-full bg-green-50 text-green-700 font-bold py-3 rounded text-center border border-green-200">
                                    ✓ Payment Successful
                                </div>
                            </div>
                        )}
                    </div>
                </div>

            </div>

            {/* Dummy Payment Modal */}
            {showPayment && !success && (
                <div className="fixed inset-0 backdrop-blur-sm bg-gray-900 bg-opacity-40 flex items-center justify-center z-50 p-4 transition-all">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative animate-fade-in-up border border-gray-100">
                        <button 
                            onClick={() => setShowPayment(false)}
                            className="absolute top-5 right-5 text-gray-400 hover:text-gray-800 text-3xl font-light leading-none disabled:opacity-50 transition"
                            disabled={paymentProcessing}
                        >
                            &times;
                        </button>
                        
                        <div className="flex items-center gap-3 mb-6 text-gray-900">
                            <span className="text-3xl">💳</span>
                            <h2 className="text-2xl font-black tracking-tight">Complete Payment</h2>
                        </div>
                        
                        <div className="bg-indigo-50 text-indigo-800 p-4 rounded-xl text-sm mb-8 border border-indigo-100 font-medium">
                            <span className="font-bold text-indigo-900 tracking-wide uppercase text-xs mr-2">Demo Mode:</span> 
                            Use any dummy card details below to test the checkout process.
                        </div>

                        <form onSubmit={processDummyPayment} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Cardholder Name</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="John Doe"
                                    value={cardDetails.name}
                                    onChange={(e) => setCardDetails({...cardDetails, name: e.target.value})}
                                    className="w-full border border-gray-300 p-2.5 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Card Number</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        required
                                        maxLength="19"
                                        placeholder="4242 4242 4242 4242"
                                        value={cardDetails.number}
                                        onChange={(e) => {
                                            // Auto-format with spaces
                                            let val = e.target.value.replace(/\D/g, '');
                                            val = val.replace(/(.{4})/g, '$1 ').trim();
                                            setCardDetails({...cardDetails, number: val});
                                        }}
                                        className="w-full border border-gray-300 p-2.5 pl-10 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono"
                                    />
                                    <span className="absolute left-3 top-3 text-gray-400">💳</span>
                                </div>
                            </div>

                            <div className="flex gap-4">
                                <div className="w-1/2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="MM/YY"
                                        maxLength="5"
                                        value={cardDetails.expiry}
                                        onChange={(e) => {
                                            let val = e.target.value.replace(/\D/g, '');
                                            if (val.length >= 2) {
                                                val = val.substring(0,2) + '/' + val.substring(2,4);
                                            }
                                            setCardDetails({...cardDetails, expiry: val});
                                        }}
                                        className="w-full border border-gray-300 p-2.5 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-center"
                                    />
                                </div>
                                <div className="w-1/2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">CVC</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="123"
                                        maxLength="4"
                                        value={cardDetails.cvc}
                                        onChange={(e) => setCardDetails({...cardDetails, cvc: e.target.value.replace(/\D/g, '')})}
                                        className="w-full border border-gray-300 p-2.5 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-center"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={paymentProcessing}
                                className={`w-full mt-6 text-white font-bold py-4 px-4 rounded-xl shadow-lg transition-all flex justify-center items-center gap-2 
                                    ${paymentProcessing ? 'bg-indigo-400 cursor-wait' : 'bg-indigo-600 hover:bg-indigo-700 hover:-translate-y-0.5'}`}
                            >
                                {paymentProcessing ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Processing...
                                    </>
                                ) : (
                                    `Pay \$${finalTotal.toFixed(2)}`
                                )}
                            </button>
                        </form>
                        
                        <div className="mt-4 flex justify-center items-center gap-4 text-gray-400 text-xs">
                            <span className="flex items-center gap-1">🔒 256-bit SSL Secured</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
