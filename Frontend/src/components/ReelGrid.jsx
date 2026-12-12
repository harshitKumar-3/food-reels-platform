import React from 'react';
import '../styles/profile.css';
import { formatPrice } from '../utils/formatPrice';

// Grid display for reels with thumbnails
// Props:
// - items: Array of video items
// - onItemClick: (item) => void
const ReelGrid = ({ items = [], onItemClick, emptyTitle = "No food reels yet.", emptySubtitle = "" }) => {
  if (items.length === 0) {
    return (
      <div className="profile-grid-empty">
        <p>{emptyTitle}</p>
        {emptySubtitle && <p>{emptySubtitle}</p>}
      </div>
    );
  }

  return (
    <section className="profile-grid" aria-label="Food reels">
      {items.map((item) => {
        const formattedPrice = formatPrice(item.price);
        return (
          <div
            key={item._id}
            className="profile-grid-item"
            onClick={() => onItemClick(item)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onItemClick(item);
              }
            }}
            style={{ cursor: 'pointer' }}
            title={item.description || item.name}
          >
            <video
              className="profile-grid-video"
              src={item.video?.startsWith('http') ? item.video : `https://ik.imagekit.io/yrluxyi6l/${item.video}`}
              muted
              playsInline
              preload="metadata"
            />
            <span className="profile-grid-play" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
            </span>
            {(item.name || formattedPrice || item.likeCount > 0) && (
              <div className="profile-grid-overlay">
                {item.name && <span className="profile-grid-name">{item.name}</span>}
                <div className="profile-grid-meta">
                  {formattedPrice ? (
                    <span className="profile-grid-price">{formattedPrice}</span>
                  ) : (
                    <span />
                  )}
                  <span className="profile-grid-likes">♥ {item.likeCount ?? 0}</span>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
};

export default ReelGrid;
