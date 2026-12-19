import React, { useState, useEffect } from 'react';
import '../../styles/profile.css';
import { useParams, useNavigate } from 'react-router-dom';
import API from "../../utils/api";
import logo from "../../assets/logo.png";
import ReelGrid from '../../components/ReelGrid';
import ReelViewer from '../../components/ReelViewer';

const Profile = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [profile, setProfile] = useState(null);
    const [videos, setVideos] = useState([]);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [currentUserRole, setCurrentUserRole] = useState('user');
    const [viewerOpen, setViewerOpen] = useState(false);
    const [selectedReelIndex, setSelectedReelIndex] = useState(0);

    useEffect(() => {
        let isMounted = true;

        const fetchData = async () => {
            try {
                let myUserId = null;
                let myRole = 'user';

                try {
                    const userRes = await API.get('/api/auth/me');
                    myUserId = userRes.data?.user?._id;
                    myRole = userRes.data?.user?.role || 'user';
                    if (isMounted) {
                        setCurrentUserId(myUserId);
                        setCurrentUserRole(myRole);
                    }
                } catch {
                    // Non-blocking: unauthenticated users can still view public partner profile
                }

                const response = await API.get(`/api/food/food-partner/${id}`);
                if (!isMounted) return;

                const partner = response.data.foodPartner;
                setProfile(partner);

                const mappedVideos = (partner.foodItems || []).map((item) => ({
                    ...item,
                    foodPartner: item.foodPartner && typeof item.foodPartner === 'object'
                        ? item.foodPartner
                        : { _id: partner._id, name: partner.name, address: partner.address },
                    isLiked: item.isLiked !== undefined
                        ? Boolean(item.isLiked)
                        : (Array.isArray(item.likes) && myUserId ? item.likes.map(String).includes(String(myUserId)) : false),
                    isSaved: item.isSaved !== undefined
                        ? Boolean(item.isSaved)
                        : (Array.isArray(item.saves) && myUserId ? item.saves.map(String).includes(String(myUserId)) : false),
                }));

                setVideos(mappedVideos);

            } catch (error) {
                console.error("Profile fetch error:", error);
            }
        };

        fetchData();
        return () => {
            isMounted = false;
        };
    }, [id]);

    const likeVideo = async (item) => {
        try {
            const response = await API.post("/api/food/like", { foodId: item._id });
            const nowLiked = response.data.like;
            const serverLikeCount = response.data.likeCount;
            setVideos((prev) =>
                prev.map((v) =>
                    v._id === item._id
                        ? {
                            ...v,
                            isLiked: nowLiked,
                            likeCount: serverLikeCount !== undefined
                                ? serverLikeCount
                                : (nowLiked ? (v.likeCount || 0) + 1 : Math.max(0, (v.likeCount || 0) - 1)),
                            likes: nowLiked
                                ? Array.from(new Set([...(v.likes || []).filter(Boolean).map(String), String(currentUserId)]))
                                : (v.likes || []).filter(id => id && String(id) !== String(currentUserId))
                          }
                        : v
                )
            );
        } catch (error) {
            console.error("Like error:", error);
        }
    };

    const saveVideo = async (item) => {
        try {
            const response = await API.post("/api/food/save", { foodId: item._id });
            const nowSaved = response.data.save;
            const serverSavesCount = response.data.savesCount;
            setVideos((prev) =>
                prev.map((v) =>
                    v._id === item._id
                        ? {
                            ...v,
                            isSaved: nowSaved,
                            savesCount: serverSavesCount !== undefined
                                ? serverSavesCount
                                : (nowSaved ? (v.savesCount || 0) + 1 : Math.max(0, (v.savesCount || 0) - 1)),
                            saves: nowSaved
                                ? Array.from(new Set([...(v.saves || []).filter(Boolean).map(String), String(currentUserId)]))
                                : (v.saves || []).filter(id => id && String(id) !== String(currentUserId))
                          }
                        : v
                )
            );
        } catch (error) {
            console.error("Save error:", error);
        }
    };

    const deleteReel = (reelId) => {
        setVideos((prev) => prev.filter((v) => String(v._id) !== String(reelId)));
        setViewerOpen(false);
    };

    const handleReelClick = (item) => {
        const index = videos.findIndex((v) => v._id === item._id);
        setSelectedReelIndex(index >= 0 ? index : 0);
        setViewerOpen(true);
    };

    const trimmedName = typeof profile?.name === 'string' ? profile.name.trim() : '';
    const trimmedAddress = typeof profile?.address === 'string' ? profile.address.trim() : '';
    const trimmedContact = typeof profile?.contactName === 'string' ? profile.contactName.trim() : '';
    const trimmedPhone = typeof profile?.phone === 'string' ? profile.phone.trim() : '';
    const trimmedEmail = typeof profile?.email === 'string' ? profile.email.trim() : '';
    const sanitizedPhoneHref = trimmedPhone ? trimmedPhone.replace(/[^\d+]/g, '') : '';

    return (
        <main className="profile-page">
            <section className="store-hero-card" aria-label="Store details">
                <div className="store-topbar">
                    <button
                        type="button"
                        className="store-back-btn"
                        onClick={() => navigate(-1)}
                        aria-label="Go back"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="m15 18-6-6 6-6" />
                        </svg>
                        Back
                    </button>
                </div>

                <div className="store-identity">
                    <img
                        className="store-avatar"
                        src={logo}
                        alt={trimmedName || "Store profile"}
                    />

                    <div className="store-identity-details">
                        <div className="store-title-row">
                            <h1 className="store-name">
                                {trimmedName || "Store"}
                            </h1>
                            <span className="store-badge">Food Partner</span>
                        </div>

                        {(trimmedAddress || trimmedContact || trimmedPhone || trimmedEmail) && (
                            <div className="store-meta-grid">
                                {trimmedContact && (
                                    <div className="store-meta-item">
                                        <span className="store-meta-icon" aria-hidden="true">
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                                                <circle cx="12" cy="7" r="4" />
                                            </svg>
                                        </span>
                                        <span className="store-meta-text">{trimmedContact}</span>
                                    </div>
                                )}

                                {trimmedPhone && (
                                    <div className="store-meta-item">
                                        <span className="store-meta-icon" aria-hidden="true">
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                            </svg>
                                        </span>
                                        {sanitizedPhoneHref ? (
                                            <a className="store-meta-link" href={`tel:${sanitizedPhoneHref}`}>
                                                {trimmedPhone}
                                            </a>
                                        ) : (
                                            <span className="store-meta-text">{trimmedPhone}</span>
                                        )}
                                    </div>
                                )}

                                {trimmedEmail && (
                                    <div className="store-meta-item">
                                        <span className="store-meta-icon" aria-hidden="true">
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <rect width="20" height="16" x="2" y="4" rx="2" />
                                                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                            </svg>
                                        </span>
                                        <a className="store-meta-link" href={`mailto:${trimmedEmail}`}>
                                            {trimmedEmail}
                                        </a>
                                    </div>
                                )}

                                {trimmedAddress && (
                                    <div className="store-meta-item store-meta-item--full">
                                        <span className="store-meta-icon" aria-hidden="true">
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                                                <circle cx="12" cy="10" r="3" />
                                            </svg>
                                        </span>
                                        <span className="store-meta-text">{trimmedAddress}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="store-stats-grid">
                    <div className="store-stat-card">
                        <div className="store-stat-content">
                            <span className="store-stat-label">Total Meals</span>
                            <span className="store-stat-value">{videos.length}</span>
                        </div>
                        <div className="store-stat-icon" aria-hidden="true">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect width="18" height="18" x="3" y="3" rx="2" />
                                <path d="m10 8 6 4-6 4V8Z" />
                            </svg>
                        </div>
                    </div>

                    <div className="store-stat-card">
                        <div className="store-stat-content">
                            <span className="store-stat-label">Customer Served</span>
                            <span className="store-stat-value">{profile?.customersServed || 0}</span>
                        </div>
                        <div className="store-stat-icon store-stat-icon--served" aria-hidden="true">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                        </div>
                    </div>
                </div>
            </section>

            <hr className="profile-sep" />

            <div style={{ padding: '0 20px 80px 20px' }}>
                <ReelGrid
                    items={videos}
                    onItemClick={handleReelClick}
                />
            </div>

            {viewerOpen && (
                <ReelViewer
                    items={videos}
                    initialIndex={selectedReelIndex}
                    onClose={() => setViewerOpen(false)}
                    onLike={likeVideo}
                    onSave={saveVideo}
                    currentUserId={currentUserId}
                    currentUserRole={currentUserRole}
                    onDeleteReel={deleteReel}
                />
            )}
        </main>
    );
};

export default Profile;