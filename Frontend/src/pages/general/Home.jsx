import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API, { clearAuthToken } from "../../utils/api";
import '../../styles/reels.css';
import ReelFeed from '../../components/ReelFeed';

const Home = () => {
    const [videos, setVideos] = useState([]);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [currentUserRole, setCurrentUserRole] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const navigate = useNavigate();

    const fetchData = useCallback(async () => {
        setLoading(true);
        setLoadError('');
        try {
            const [userRes, foodRes] = await Promise.all([
                API.get("/api/auth/me"),
                API.get("/api/food"),
            ]);

            const userId = userRes.data.user._id;
            const role = userRes.data.user.role || 'user';
            setCurrentUserId(userId);
            setCurrentUserRole(role);

            const rawItems = foodRes.data.foodItems || foodRes.data.foods || [];
            const items = rawItems.map((item) => {
                const safeLikes = Array.isArray(item.likes) ? item.likes.filter(Boolean).map(String) : [];
                const safeSaves = Array.isArray(item.saves) ? item.saves.filter(Boolean).map(String) : [];
                return {
                    ...item,
                    likes: safeLikes,
                    saves: safeSaves,
                    isLiked: item.isLiked !== undefined
                        ? Boolean(item.isLiked)
                        : safeLikes.includes(String(userId)),
                    isSaved: item.isSaved !== undefined
                        ? Boolean(item.isSaved)
                        : safeSaves.includes(String(userId)),
                };
            });

            setVideos(items);
        } catch (error) {
            const status = error?.response?.status;
            if (status === 401 || status === 403) {
                clearAuthToken();
                navigate('/');
            } else {
                console.error('Error fetching videos:', error);
                setLoadError(error?.response?.data?.message || 'Failed to load food reels. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const likeVideo = async (item) => {
        try {
            const response = await API.post("/api/food/like", {
                foodId: item._id
            });

            const nowLiked = response.data.like; // true = just liked, false = unliked
            const serverLikeCount = response.data.likeCount;

            setVideos(prev =>
                prev.map(v =>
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
            const response = await API.post("/api/food/save", {
                foodId: item._id
            });

            const nowSaved = response.data.save; // true = just saved, false = unsaved
            const serverSavesCount = response.data.savesCount;

            setVideos(prev =>
                prev.map(v =>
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
        setVideos(prev => prev.filter(v => String(v._id) !== String(reelId)));
    };

    if (loading) {
        return (
            <div className="reels-page">
                <div className="empty-state"><p>Loading food reels…</p></div>
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="reels-page">
                <div className="empty-state" style={{ gap: '12px', textAlign: 'center', padding: '0 24px' }}>
                    <p>{loadError}</p>
                    <button type="button" className="reel-btn reel-btn--primary" onClick={fetchData}>
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <ReelFeed
            items={videos}
            onLike={likeVideo}
            onSave={saveVideo}
            currentUserId={currentUserId}
            currentUserRole={currentUserRole}
            onDeleteReel={deleteReel}
            emptyMessage="No videos available."
        />
    );
};

export default Home;
