import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API, { clearAuthToken } from "../../utils/api";
import socket from '../../utils/socket';
import { formatPrice } from '../../utils/formatPrice';
import '../../styles/profile.css';
import '../../styles/orders.css';
import ReelGrid from '../../components/ReelGrid';
import ReelViewer from '../../components/ReelViewer';
import logo from "../../assets/logo.png";

const FoodPartnerDashboard = () => {
    const [foodPartner, setFoodPartner] = useState(null);
    const [foodItems, setFoodItems] = useState([]);
    const [totalMeals, setTotalMeals] = useState(0);
    const [loading, setLoading] = useState(true);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [selectedReelIndex, setSelectedReelIndex] = useState(0);

    // ─── Order management state ───────────────────────────────────────────────
    const [orders, setOrders] = useState([]);
    const [statusUpdating, setStatusUpdating] = useState({}); // { [orderId]: true/false }
    const [statusError, setStatusError] = useState({});       // { [orderId]: errorMsg }

    const navigate = useNavigate();

    // ─── Fetch partner orders ─────────────────────────────────────────────────
    const fetchPartnerOrders = async () => {
        try {
            const res = await API.get('/api/orders/partner');
            setOrders(res.data.orders || []);
        } catch (err) {
            console.error('Error fetching partner orders:', err);
        }
    };

    // ─── Update order status ──────────────────────────────────────────────────
    const handleUpdateStatus = async (orderId, newStatus) => {
        setStatusUpdating((prev) => ({ ...prev, [orderId]: true }));
        setStatusError((prev) => ({ ...prev, [orderId]: '' }));
        try {
            const res = await API.patch(`/api/orders/${orderId}/status`, { status: newStatus });
            const updated = res.data.order;
            setOrders((prev) =>
                prev.map((o) => (o._id === updated._id ? { ...o, ...updated } : o))
            );
        } catch (err) {
            const msg = err.response?.data?.message || 'Failed to update order status.';
            setStatusError((prev) => ({ ...prev, [orderId]: msg }));
        } finally {
            setStatusUpdating((prev) => ({ ...prev, [orderId]: false }));
        }
    };

    useEffect(() => {
        let isMounted = true;

        const fetchFoodPartnerData = async (attempt = 1) => {
            try {
                const profileResponse = await API.get("/api/auth/food-partner/profile");

                if (!isMounted) return;

                const currentPartner = profileResponse.data.foodPartner;
                setFoodPartner(currentPartner);

                // ── Join partner socket room for real-time new order notifications ──
                if (currentPartner?._id) {
                    socket.emit('join_partner', currentPartner._id);
                }

                // ── Fetch initial orders ──
                fetchPartnerOrders();

                let partnerFoodItems = [];

                try {
                    const foodResponse = await API.get("/api/food/food-partner/foods");
                    partnerFoodItems = foodResponse.data.foodItems || [];
                } catch {
                    console.warn("Protected foods failed, trying fallback...");
                }

                if (partnerFoodItems.length === 0 && currentPartner?._id) {
                    const fallbackResponse = await API.get(`/api/food/food-partner/${currentPartner._id}`);
                    partnerFoodItems = fallbackResponse.data.foodPartner?.foodItems || [];
                }

                if (!isMounted) return;

                const mappedFoodItems = partnerFoodItems.map((item) => ({
                    ...item,
                    foodPartner: item.foodPartner && typeof item.foodPartner === 'object'
                        ? item.foodPartner
                        : { _id: currentPartner?._id, name: currentPartner?.name, address: currentPartner?.address },
                    isLiked: item.isLiked !== undefined
                        ? Boolean(item.isLiked)
                        : (Array.isArray(item.likes) && currentPartner?._id
                            ? item.likes.map(String).includes(String(currentPartner._id))
                            : false),
                    isSaved: item.isSaved !== undefined
                        ? Boolean(item.isSaved)
                        : (Array.isArray(item.saves) && currentPartner?._id
                            ? item.saves.map(String).includes(String(currentPartner._id))
                            : false),
                }));

                setFoodItems(mappedFoodItems);
                setTotalMeals(mappedFoodItems.length);
                setLoading(false);

            } catch (error) {
                console.error("Dashboard error:", error);

                const status = error?.response?.status;

                if (attempt < 2) {
                    setTimeout(() => fetchFoodPartnerData(attempt + 1), 500);
                    return;
                }

                if (status === 401 || status === 403) {
                    
                    navigate("/food-partner/login");
                }

                setLoading(false);
            }
        };

        fetchFoodPartnerData();

        // ── Real-time: new order arrives ──────────────────────────────────────
        const handleNewOrder = (newOrder) => {
            if (!isMounted) return;
            setOrders((prev) => [newOrder, ...prev]);
        };

        socket.on('new_order', handleNewOrder);

        return () => {
            isMounted = false;
            socket.off('new_order', handleNewOrder);
        };
    }, [navigate]);

    const handleLogout = async () => {
        try {
            await API.get("/api/auth/food-partner/logout");
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            clearAuthToken();
            navigate("/food-partner/login");
        }
    };

    const likeVideo = async (item) => {
        try {
            const response = await API.post("/api/food/like", { foodId: item._id });
            const nowLiked = response.data.like;
            const serverLikeCount = response.data.likeCount;
            setFoodItems(prev => prev.map(v => v._id === item._id ? {
                ...v,
                isLiked: nowLiked,
                likeCount: serverLikeCount !== undefined
                    ? serverLikeCount
                    : (nowLiked ? (v.likeCount || 0) + 1 : Math.max(0, (v.likeCount || 0) - 1)),
                likes: nowLiked
                    ? Array.from(new Set([...(v.likes || []).filter(Boolean).map(String), String(foodPartner?._id)]))
                    : (v.likes || []).filter(id => id && String(id) !== String(foodPartner?._id))
            } : v));
        } catch (error) {
            console.error("Like error:", error);
        }
    };

    const saveVideo = async (item) => {
        try {
            const response = await API.post("/api/food/save", { foodId: item._id });
            const nowSaved = response.data.save;
            const serverSavesCount = response.data.savesCount;
            setFoodItems(prev => prev.map(v => v._id === item._id ? {
                ...v,
                isSaved: nowSaved,
                savesCount: serverSavesCount !== undefined
                    ? serverSavesCount
                    : (nowSaved ? (v.savesCount || 0) + 1 : Math.max(0, (v.savesCount || 0) - 1)),
                saves: nowSaved
                    ? Array.from(new Set([...(v.saves || []).filter(Boolean).map(String), String(foodPartner?._id)]))
                    : (v.saves || []).filter(id => id && String(id) !== String(foodPartner?._id))
            } : v));
        } catch (error) {
            console.error("Save error:", error);
        }
    };

    const deleteReel = (reelId) => {
        setFoodItems(prev => prev.filter(v => String(v._id) !== String(reelId)));
        setViewerOpen(false); // close the viewer when the open reel is deleted
        setTotalMeals(prev => Math.max(0, prev - 1));
    };

    const getStatusBadgeClass = (status) => {
        switch (status) {
            case 'Delivered': return 'order-status-badge order-status-badge--delivered';
            case 'Cancelled': return 'order-status-badge order-status-badge--cancelled';
            case 'Placed':    return 'order-status-badge order-status-badge--placed';
            case 'Preparing':
            default:          return 'order-status-badge order-status-badge--preparing';
        }
    };

    if (loading) {
        return (
            <div className="profile-page">
                <div className="orders-loading">Loading your dashboard…</div>
            </div>
        );
    }

    const totalLikes = foodItems.reduce((sum, item) => sum + (item.likeCount || 0), 0);

    return (
        <div className="profile-page">
            {/* ─── Dashboard Hero Card ────────────────────────────────────── */}
            <section className="dashboard-hero-card">
                <div className="dashboard-hero-top">
                    <div className="dashboard-identity">
                        <img
                            className="dashboard-avatar"
                            src={logo}
                            alt={foodPartner?.name || "Restaurant"}
                        />

                        <div className="dashboard-identity-details">
                            <div className="dashboard-title-row">
                                <h1 className="dashboard-partner-name">
                                    {foodPartner?.name || "Restaurant"}
                                </h1>
                                <span className="dashboard-partner-badge">Food Partner</span>
                            </div>

                            <div className="dashboard-meta-list">
                                {foodPartner?.address && (
                                    <span className="dashboard-meta-item">
                                        <span className="dashboard-meta-icon" aria-hidden="true">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                                                <circle cx="12" cy="10" r="3"/>
                                            </svg>
                                        </span>
                                        {foodPartner.address}
                                    </span>
                                )}
                                {foodPartner?.contactName && (
                                    <span className="dashboard-meta-item">
                                        <span className="dashboard-meta-icon" aria-hidden="true">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                                                <circle cx="12" cy="7" r="4"/>
                                            </svg>
                                        </span>
                                        {foodPartner.contactName}
                                    </span>
                                )}
                                {foodPartner?.phone && (
                                    <span className="dashboard-meta-item">
                                        <span className="dashboard-meta-icon" aria-hidden="true">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                                            </svg>
                                        </span>
                                        {foodPartner.phone}
                                    </span>
                                )}
                                {foodPartner?.email && (
                                    <span className="dashboard-meta-item">
                                        <span className="dashboard-meta-icon" aria-hidden="true">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <rect width="20" height="16" x="2" y="4" rx="2"/>
                                                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                                            </svg>
                                        </span>
                                        {foodPartner.email}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="dashboard-actions">
                        <button
                            type="button"
                            className="dashboard-btn-primary"
                            onClick={() => navigate('/create-food')}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M5 12h14"/>
                                <path d="M12 5v14"/>
                            </svg>
                            Create Food
                        </button>
                        <button
                            type="button"
                            className="dashboard-btn-secondary"
                            onClick={handleLogout}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                                <polyline points="16 17 21 12 16 7"/>
                                <line x1="21" y1="12" x2="9" y2="12"/>
                            </svg>
                            Logout
                        </button>
                    </div>
                </div>

                {/* Separate Statistic Cards */}
                <div className="dashboard-stats-grid">
                    <div className="dashboard-stat-card">
                        <div className="dashboard-stat-content">
                            <span className="dashboard-stat-label">Total Meals</span>
                            <span className="dashboard-stat-value">{totalMeals}</span>
                        </div>
                        <div className="dashboard-stat-icon" aria-hidden="true">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect width="18" height="18" x="3" y="3" rx="2"/>
                                <path d="m10 8 6 4-6 4V8Z"/>
                            </svg>
                        </div>
                    </div>

                    <div className="dashboard-stat-card">
                        <div className="dashboard-stat-content">
                            <span className="dashboard-stat-label">Total Likes</span>
                            <span className="dashboard-stat-value">{totalLikes}</span>
                        </div>
                        <div className="dashboard-stat-icon dashboard-stat-icon--likes" aria-hidden="true">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-8.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>
                            </svg>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── Incoming Orders Section ─────────────────────────────────── */}
            <section className="dashboard-section">
                <div className="dashboard-section-header">
                    <h2 className="dashboard-section-title">
                        Incoming Orders
                        <span className="dashboard-section-count">{orders.length}</span>
                    </h2>
                </div>

                {orders.length === 0 ? (
                    <div className="dashboard-orders-empty">
                        No orders yet. Orders placed by customers will appear here in real time.
                    </div>
                ) : (
                    <div className="dashboard-orders-grid">
                        {orders.map((order) => {
                            const food = order.food || {};
                            const customer = order.user || {};
                            const isUpdating = !!statusUpdating[order._id];
                            const dateStr = order.createdAt
                                ? new Date(order.createdAt).toLocaleDateString([], {
                                    month: 'short', day: 'numeric',
                                    hour: '2-digit', minute: '2-digit',
                                })
                                : '';
                            const itemPriceText = formatPrice(order.itemPrice ?? food.price);
                            const totalAmountText = formatPrice(order.totalAmount);

                            return (
                                <div key={order._id} className="order-card">
                                    {/* Header: food name + status badge */}
                                    <div className="order-card-header">
                                        <div>
                                            <div className="order-card-food-name">
                                                {food.name || 'Food Item'}
                                            </div>
                                            <div className="order-card-partner-name">
                                                Customer: {customer.fullName || customer.email || 'Unknown'}
                                            </div>
                                        </div>
                                        <span className={getStatusBadgeClass(order.status)}>
                                            {order.status}
                                        </span>
                                    </div>

                                    {/* Details grid */}
                                    <div className="order-card-details">
                                        <div>
                                            <span className="order-card-detail-label">Qty: </span>
                                            <strong>{order.quantity}</strong>
                                        </div>
                                        <div>
                                            <span className="order-card-detail-label">Phone: </span>
                                            <strong>{order.contactPhone}</strong>
                                        </div>
                                        {itemPriceText && (
                                            <div>
                                                <span className="order-card-detail-label">Item Price: </span>
                                                <strong>{itemPriceText}</strong>
                                            </div>
                                        )}
                                        {totalAmountText && (
                                            <div>
                                                <span className="order-card-detail-label">Total: </span>
                                                <strong>{totalAmountText}</strong>
                                            </div>
                                        )}
                                        <div className="order-card-detail-full">
                                            <span className="order-card-detail-label">Deliver to: </span>
                                            {order.deliveryAddress}
                                        </div>
                                        {dateStr && (
                                            <div className="order-card-timestamp">
                                                Ordered: {dateStr}
                                            </div>
                                        )}
                                    </div>

                                    {/* Status action buttons */}
                                    {order.status === 'Placed' && (
                                        <div className="order-card-actions">
                                            <button
                                                className="order-action-btn order-action-btn--prepare"
                                                disabled={isUpdating}
                                                onClick={() => handleUpdateStatus(order._id, 'Preparing')}
                                            >
                                                {isUpdating ? 'Updating…' : '🍳 Mark as Preparing'}
                                            </button>
                                        </div>
                                    )}

                                    {order.status === 'Preparing' && (
                                        <div className="order-card-actions">
                                            <button
                                                className="order-action-btn order-action-btn--deliver"
                                                disabled={isUpdating}
                                                onClick={() => handleUpdateStatus(order._id, 'Delivered')}
                                            >
                                                {isUpdating ? 'Updating…' : '✓ Mark Delivered'}
                                            </button>
                                            <button
                                                className="order-action-btn order-action-btn--cancel"
                                                disabled={isUpdating}
                                                onClick={() => handleUpdateStatus(order._id, 'Cancelled')}
                                            >
                                                {isUpdating ? 'Updating…' : '✕ Cancel Order'}
                                            </button>
                                        </div>
                                    )}

                                    {/* Inline error if status update failed */}
                                    {statusError[order._id] && (
                                        <p className="order-card-error">{statusError[order._id]}</p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* ─── Food Reels Section ───────────────────────────────────────── */}
            <section className="dashboard-section">
                <div className="dashboard-section-header">
                    <h2 className="dashboard-section-title">
                        Your Food Reels
                        <span className="dashboard-section-count">{foodItems.length}</span>
                    </h2>
                </div>

                <ReelGrid
                    items={foodItems}
                    emptyTitle="You haven't uploaded any food reels yet."
                    emptySubtitle='Click "Create Food" above to upload your first dish reel!'
                    onItemClick={(item) => {
                        const index = foodItems.findIndex(f => f._id === item._id);
                        setSelectedReelIndex(index);
                        setViewerOpen(true);
                    }}
                />
            </section>

            {viewerOpen && (
                <ReelViewer
                    items={foodItems}
                    initialIndex={selectedReelIndex}
                    onClose={() => setViewerOpen(false)}
                    onLike={likeVideo}
                    onSave={saveVideo}
                    currentUserId={foodPartner?._id}
                    currentUserRole="food-partner"
                    onDeleteReel={deleteReel}
                />
            )}
        </div>
    );
};

export default FoodPartnerDashboard;
