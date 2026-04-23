import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ShoppingCart, ChevronLeft, ChevronRight, Star, Zap } from 'lucide-react';

function StarRating({ reviews = [] }) {
    const avg = reviews.length > 0
        ? Math.round(reviews.reduce((a, r) => a + r.rating, 0) / reviews.length)
        : 0;
    return (
        <div className="flex items-center gap-1.5">
            <div className="flex">
                {[...Array(5)].map((_, i) => (
                    <Star
                        key={i}
                        className={`w-3 h-3 ${i < avg ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200'}`}
                    />
                ))}
            </div>
            <span className="text-xs text-gray-400 font-medium">({reviews.length})</span>
        </div>
    );
}

function ProductCard({ p, handleAddToCart, index }) {
    const isHot = p.name?.toLowerCase().includes('macbook') || p.name?.toLowerCase().includes('pro');
    return (
        <div
            className="group relative bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-teal-200 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 card-in flex flex-col"
            style={{ animationDelay: `${index * 50}ms` }}
        >
            {/* Badge */}
            {isHot && (
                <div
                    className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full text-white text-xs font-bold flex items-center gap-1"
                    style={{ background: 'linear-gradient(135deg, #17a2b8, #138496)' }}
                >
                    <Zap className="w-3 h-3" />
                    HOT
                </div>
            )}

            {/* Image */}
            <Link to={`/product/${p._id}`} className="block relative overflow-hidden bg-gray-50" style={{ height: '200px' }}>
                {p.imageUrl ? (
                    <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500"
                        style={{ '--tw-scale-x': 1.08, '--tw-scale-y': 1.08 }}
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 text-sm font-medium">
                        No Image
                    </div>
                )}
                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </Link>

            {/* Content */}
            <div className="p-4 flex flex-col flex-grow">
                <p className="text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#17a2b8' }}>
                    {p.category}
                </p>
                <Link to={`/product/${p._id}`}>
                    <h3 className="font-semibold text-gray-800 text-sm leading-snug mb-2 hover:text-teal-600 transition-colors line-clamp-2">
                        {p.name}
                    </h3>
                </Link>
                <StarRating reviews={p.reviews} />

                <div className="mt-auto pt-3 flex items-center justify-between">
                    <div>
                        <span className="text-xl font-bold text-gray-900">${p.price}</span>
                    </div>
                    <button
                        onClick={() => handleAddToCart(p)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white transition-all duration-200 hover:opacity-90 hover:scale-105 active:scale-95 shadow-sm"
                        style={{ background: 'linear-gradient(135deg, #343a40, #1a1e23)' }}
                    >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Add
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function Home({ products, loading, handleAddToCart, onFilter }) {
    const [currentSlide, setCurrentSlide] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    useEffect(() => { setCurrentPage(1); }, [products]);

    const totalPages = Math.ceil(products.length / itemsPerPage);
    const displayedProducts = products.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    const heroSlides = products.slice(0, 5);

    useEffect(() => {
        if (heroSlides.length === 0) return;
        const t = setInterval(() => setCurrentSlide(p => (p + 1) % heroSlides.length), 4500);
        return () => clearInterval(t);
    }, [heroSlides.length]);

    const goSlide = (dir) => {
        setCurrentSlide(p => (p + dir + heroSlides.length) % heroSlides.length);
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

            {/* ── Hero Carousel ── */}
            {heroSlides.length > 0 && (
                <div
                    className="relative rounded-2xl overflow-hidden mb-10 shadow-xl"
                    style={{ minHeight: '340px', background: 'linear-gradient(135deg, #1a1e23, #2d3339)' }}
                >
                    {heroSlides.map((slide, idx) => (
                        <div
                            key={slide._id || idx}
                            className={`absolute inset-0 flex flex-col md:flex-row transition-all duration-700 ${idx === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                        >
                            {/* Text side */}
                            <div className="flex-1 flex flex-col justify-center px-10 py-12 md:py-0">
                                <div
                                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-4 w-fit"
                                    style={{ background: 'rgba(23,162,184,0.2)', color: '#17a2b8', border: '1px solid rgba(23,162,184,0.4)' }}
                                >
                                    <Zap className="w-3 h-3" /> FEATURED PICK
                                </div>
                                <h2 className="text-2xl md:text-4xl font-black text-white mb-3 leading-tight">
                                    {slide.name}
                                </h2>
                                <p className="text-gray-400 text-sm mb-2 line-clamp-2 max-w-sm">{slide.description || slide.category}</p>
                                <p className="text-2xl font-bold mb-6" style={{ color: '#17a2b8' }}>${slide.price}</p>
                                <Link
                                    to={`/product/${slide._id}`}
                                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white w-fit transition-all duration-200 hover:opacity-90 hover:-translate-y-px shadow-lg"
                                    style={{ background: 'linear-gradient(135deg, #17a2b8, #138496)' }}
                                >
                                    Shop Now <ChevronRight className="w-4 h-4" />
                                </Link>
                            </div>
                            {/* Image side */}
                            <div className="hidden md:flex items-center justify-center w-96 p-8 relative">
                                <div
                                    className="absolute inset-0 opacity-20"
                                    style={{ background: 'radial-gradient(circle at center, #17a2b8, transparent 70%)' }}
                                />
                                <img
                                    src={slide.imageUrl || ''}
                                    alt={slide.name}
                                    className="max-h-64 object-contain drop-shadow-2xl z-10 relative hover:scale-105 transition-transform duration-500"
                                />
                            </div>
                        </div>
                    ))}

                    {/* Arrows */}
                    <button
                        onClick={() => goSlide(-1)}
                        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white flex items-center justify-center transition-all border border-white/10"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => goSlide(1)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white flex items-center justify-center transition-all border border-white/10"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>

                    {/* Dots */}
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
                        {heroSlides.map((_, i) => (
                            <button
                                key={i}
                                onClick={() => setCurrentSlide(i)}
                                className={`rounded-full transition-all duration-300 ${i === currentSlide ? 'w-6 h-2' : 'w-2 h-2 bg-white/30'}`}
                                style={i === currentSlide ? { background: '#17a2b8', height: '8px' } : {}}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* ── Products Grid ── */}
            {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                    {[...Array(8)].map((_, i) => (
                        <div key={i} className="rounded-2xl overflow-hidden bg-white border border-gray-100">
                            <div className="skeleton h-48 w-full" />
                            <div className="p-4 space-y-2">
                                <div className="skeleton h-3 w-1/3 rounded" />
                                <div className="skeleton h-4 w-3/4 rounded" />
                                <div className="skeleton h-3 w-1/2 rounded" />
                                <div className="skeleton h-8 w-full rounded-xl mt-3" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <>
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">Latest Products</h2>
                            <p className="text-gray-400 text-sm mt-0.5">{products.length} items available</p>
                        </div>
                    </div>

                    {products.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-24 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
                                <ShoppingCart className="w-7 h-7 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-700 mb-2">No products found</h3>
                            <p className="text-gray-400 text-sm">Try adjusting your search or filters.</p>
                            <button
                                onClick={() => onFilter({})}
                                className="mt-4 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
                                style={{ background: 'linear-gradient(135deg, #17a2b8, #138496)' }}
                            >
                                Clear Filters
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                            {displayedProducts.map((p, idx) => (
                                <ProductCard key={p._id} p={p} handleAddToCart={handleAddToCart} index={idx} />
                            ))}
                        </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-3 mt-10">
                            <button
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                                className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500 hover:border-teal-400 hover:text-teal-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all bg-white shadow-sm"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>

                            {[...Array(totalPages)].map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => setCurrentPage(i + 1)}
                                    className={`w-9 h-9 rounded-xl text-sm font-semibold transition-all ${currentPage === i + 1
                                        ? 'text-white shadow-lg'
                                        : 'bg-white border border-gray-200 text-gray-600 hover:border-teal-300'
                                    }`}
                                    style={currentPage === i + 1 ? { background: 'linear-gradient(135deg, #343a40, #1a1e23)' } : {}}
                                >
                                    {i + 1}
                                </button>
                            ))}

                            <button
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                                className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500 hover:border-teal-400 hover:text-teal-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all bg-white shadow-sm"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
