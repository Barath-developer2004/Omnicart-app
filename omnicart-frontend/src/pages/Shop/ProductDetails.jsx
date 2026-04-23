import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Star, ArrowLeft, ShoppingCart, Send, Package, MessageSquare } from 'lucide-react';
import API_BASE from '../../config/api';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [toast, setToast] = useState(null);
  
  useEffect(() => {
    fetch(`${API_BASE}/products/` + id)
      .then(res => res.json())
      .then(data => {
        setProduct(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching product:', err);
        setLoading(false);
      });
  }, [id]);

  const handleSecureCheckout = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setToast({ type: 'error', msg: 'You must be logged in to add items to cart.' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/cart/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ productId: product._id })
      });

      const data = await res.json();
      if (res.ok) {
        navigate('/checkout');
      } else {
        setToast({ type: 'error', msg: data.error || 'Failed to lock transaction' });
      }
    } catch (err) {
      setToast({ type: 'error', msg: 'Network error adding to cart' });
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    if (!token) {
      setToast({ type: 'error', msg: 'You must be logged in to leave a review.' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/products/` + id + '/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ rating, comment })
      });
      
      const data = await res.json();
      if (res.ok) {
        setProduct(data.product);
        setComment('');
        setRating(5);
        setToast({ type: 'success', msg: 'Review successfully posted!' });
      } else {
        setToast({ type: 'error', msg: data.error || 'Failed to post review' });
      }
    } catch (err) {
      setToast({ type: 'error', msg: 'Network error submitting review' });
    }
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-32">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  if (!product || product.error) {
    return (
      <div className="p-8 max-w-7xl mx-auto text-center py-20">
        <h2 className="text-3xl font-bold text-red-600">Product not found!</h2>
        <Link to="/" className="text-indigo-600 font-bold mt-4 inline-block hover:underline">Return to Shop</Link>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto relative px-4 md:px-8">
      {toast && (
        <div className={`fixed top-4 right-4 p-4 rounded-lg shadow-2xl text-white font-bold z-50 transition-all ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
          {toast.msg}
        </div>
      )}

      {/* Back to Shop */}
      <Link to="/shop" className="inline-flex items-center text-indigo-600 font-bold hover:text-indigo-800 mb-8 transition">
        <ArrowLeft className="w-5 h-5 mr-2" /> Back to Catalog
      </Link>

      {/* Main Product Presentation */}
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden mb-12 flex flex-col md:flex-row">
        
        {/* Left: Image Viewer */}
        <div className="md:w-1/2 p-8 md:p-12 flex items-center justify-center border-b md:border-b-0 md:border-r border-gray-100 relative group overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-gray-50 to-white -z-10"></div>
          <img 
            src={product.imageUrl || 'https://via.placeholder.com/600'} 
            alt={product.name} 
            className="w-full max-w-md object-contain drop-shadow-2xl transform transition-transform duration-700 hover:scale-110 cursor-crosshair z-10"
          />
        </div>

        {/* Right: Product Meta */}
        <div className="md:w-1/2 p-10 md:p-14 flex flex-col justify-center">
          <div className="uppercase text-indigo-600 font-black tracking-widest text-sm mb-3 bg-indigo-50 inline-block px-3 py-1 rounded-full self-start">{product.category}</div>
          
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-4 leading-tight">{product.name}</h1>
          
          {/* Average Rating Block */}
          {(() => {
              const reviews = product.reviews || [];
              const avgRating = reviews.length > 0 
                  ? Math.round(reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length) 
                  : 0;
              return (
                  <div className="flex items-center gap-2 mb-6">
                      <div className="flex">
                          {[...Array(5)].map((_, i) => (
                              <Star key={i} className={`w-5 h-5 ${i < avgRating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200 fill-gray-100'}`} />
                          ))}
                      </div>
                      <span className="text-sm font-bold text-gray-600">
                          {avgRating.toFixed(1)} <span className="font-medium text-gray-400 mx-1">•</span> ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                      </span>
                  </div>
              );
          })()}

          <p className="text-gray-500 text-lg mb-8 leading-relaxed max-w-prose">{product.description}</p>
          
          <div className="flex flex-wrap gap-4 mb-8">
            {product.dynamic_attributes && Object.entries(product.dynamic_attributes).map(([key, value]) => (
              <div key={key} className="bg-white text-gray-700 px-4 py-2 rounded-lg font-bold text-sm border border-gray-200 flex items-center shadow-sm">
                <span className="capitalize mr-2 text-indigo-500">{key}:</span> {value}
              </div>
            ))}
          </div>

          <div className="mt-auto pt-8 border-t border-gray-100 mb-2">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 space-y-4 md:space-y-0">
              <span className="text-5xl font-black text-gray-900">${product.price}</span>
              <div className="flex items-center bg-gray-50 px-5 py-3 border border-gray-100 shadow-inner rounded-xl text-gray-700 font-bold">
                <Package className="w-5 h-5 mr-3 text-indigo-600" />
                {product.stock_available > 0 ? (
                    <span className="text-green-600 tracking-wide">{product.stock_available} in stock</span>
                ) : (
                  <span className="text-red-500 uppercase tracking-wide">Out of Stock</span>
                )}
              </div>
            </div>
            
            <button
              disabled={product.stock_available === 0}
              onClick={handleSecureCheckout}
              className={`w-full py-5 text-xl font-bold rounded-2xl flex items-center justify-center transition-all transform shadow-xl hover:shadow-2xl focus:ring-4 focus:ring-offset-2 ${product.stock_available > 0 ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:-translate-y-1 focus:ring-indigo-200' : 'bg-gray-100 text-gray-400 cursor-not-allowed border outline-none shadow-none'}`}
            >
              <ShoppingCart className="w-6 h-6 mr-3" />
              {product.stock_available > 0 ? 'Add to Cart' : 'Sold Out'}
            </button>
          </div>
        </div>
      </div>

      {/* Community Reviews Section */}
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-gray-900 px-10 py-6 text-white text-2xl font-black tracking-wide flex items-center">
            <Star className="w-6 h-6 mr-3 text-yellow-400 fill-yellow-400" />
            Customer Reviews
        </div>
        
        <div className="p-10 md:p-14 flex flex-col md:flex-row gap-12">
            {/* Review List */}
            <div className="md:w-2/3 space-y-6">
            {(!product.reviews || product.reviews.length === 0) ? (
                <div className="flex flex-col items-center justify-center py-12 px-6 bg-gray-50 rounded-2xl border border-dashed border-gray-300 text-center">
                    <MessageSquare className="w-12 h-12 text-gray-300 mb-4" />
                    <h3 className="text-xl font-bold text-gray-500 mb-2">No reviews yet</h3>
                    <p className="text-gray-400">Be the first to review {product.name}!</p>
                </div>
            ) : (
                product.reviews.map((review, idx) => (
                <div key={idx} className="bg-white border border-gray-100 shadow-sm transition p-6 rounded-2xl hover:shadow-md">
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center space-x-1">
                        {[...Array(5)].map((_, i) => (
                            <Star key={i} className={`w-5 h-5 ${i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200 fill-gray-100'}`} />
                        ))}
                        </div>
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">{new Date(review.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-gray-700 font-medium mb-4 text-lg leading-relaxed">"{review.comment}"</p>
                    <div className="text-sm font-black text-indigo-600 bg-indigo-50 inline-block px-3 py-1 rounded-md">
                    @{review.userName}
                    </div>
                </div>
                ))
            )}
            </div>

            {/* Add Review Form */}
            <div className="md:w-1/3">
                <div className="bg-gray-50 rounded-3xl p-8 border border-gray-100 shadow-inner sticky top-24">
                <h4 className="text-2xl font-black mb-6 text-gray-900 border-b border-gray-200 pb-4">Write a Review</h4>
                <form onSubmit={handleAddReview}>
                    <div className="mb-6">
                    <label className="block text-sm font-black text-gray-700 mb-3 tracking-wide uppercase">Rate this product</label>
                    <div className="flex space-x-2 bg-white p-3 rounded-xl border border-gray-200 inline-flex shadow-sm">
                        {[1, 2, 3, 4, 5].map(num => (
                        <button 
                            key={num} 
                            type="button" 
                            onClick={() => setRating(num)}
                            className="focus:outline-none transform transition hover:scale-125"
                        >
                            <Star className={`w-8 h-8 ${num <= rating ? 'fill-yellow-400 text-yellow-400 drop-shadow-sm' : 'text-gray-200 fill-gray-100'}`} />
                        </button>
                        ))}
                    </div>
                    </div>
                    
                    <div className="mb-6">
                    <label className="block text-sm font-black text-gray-700 mb-3 tracking-wide uppercase">Your Experience</label>
                    <textarea 
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        required
                        className="w-full bg-white border border-gray-200 shadow-sm rounded-xl p-4 font-medium focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition resize-none"
                        rows="4" 
                        placeholder="What did you like about this product?"
                    ></textarea>
                    </div>
                    
                    <button type="submit" className="w-full bg-gray-900 text-white font-black tracking-wide uppercase py-4 px-8 rounded-xl hover:bg-indigo-600 transition-colors flex items-center justify-center shadow-lg hover:shadow-xl focus:ring-4 focus:ring-gray-300">
                    <Send className="w-5 h-5 mr-3" /> Post Review
                    </button>
                </form>
                </div>
            </div>
        </div>
      </div>
      
      {/* Footer whitespace buffer */}
      <div className="h-32"></div>
    </div>
  );
}

