import React, { useEffect, useMemo, useRef, useState } from 'react';
import API from "../../utils/api"
import '../../styles/create-food.css';
import { useNavigate } from 'react-router-dom';

const CreateFood = () => {
    const [ name, setName ] = useState('');
    const [ price, setPrice ] = useState('');
    const [ description, setDescription ] = useState('');
    const [ videoFile, setVideoFile ] = useState(null);
    const [ videoURL, setVideoURL ] = useState('');
    const [ fileError, setFileError ] = useState('');
    const [ priceError, setPriceError ] = useState('');
    const [ submitError, setSubmitError ] = useState('');
    const [ isSubmitting, setIsSubmitting ] = useState(false);
    const fileInputRef = useRef(null);

    const navigate = useNavigate();

    // Check if food partner is logged in on mount
    useEffect(() => {
        const checkAuth = async () => {
            try {
                await API.get("/api/auth/food-partner/profile");
            } catch (error) {
                if (error.response?.status === 401 || error.response?.status === 403) {
                    navigate("/food-partner/login");
                }
            }
        };
        checkAuth();
    }, [navigate]);

    // Handle video file change
    useEffect(() => {
        if (!videoFile) {
            setVideoURL('');
            return;
        }
        const url = URL.createObjectURL(videoFile);
        setVideoURL(url);
        return () => URL.revokeObjectURL(url);
    }, [ videoFile ]);

    const onFileChange = (e) => {
        const file = e.target.files && e.target.files[ 0 ];
        if (!file) { setVideoFile(null); setFileError(''); return; }
        if (!file.type.startsWith('video/')) { setFileError('Please select a valid video file.'); return; }
        setFileError('');
        setVideoFile(file);
    };

    const onDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const file = e.dataTransfer?.files?.[ 0 ];
        if (!file) { return; }
        if (!file.type.startsWith('video/')) { setFileError('Please drop a valid video file.'); return; }
        setFileError('');
        setVideoFile(file);
    };

    const onDragOver = (e) => {
        e.preventDefault();
    };

    const openFileDialog = () => fileInputRef.current?.click();

    const validatePriceValue = (raw) => {
        const trimmed = String(raw).trim();
        if (!trimmed) return 'Price is required.';
        const parsed = Number(trimmed);
        const normalized = Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : NaN;
        if (!Number.isFinite(normalized) || normalized <= 0) {
            return 'Price must be greater than 0.';
        }
        return '';
    };

    const onPriceChange = (e) => {
        const val = e.target.value;
        setPrice(val);
        if (String(val).trim() === '') {
            setPriceError('');
        } else {
            setPriceError(validatePriceValue(val));
        }
    };

    const onPriceBlur = () => {
        setPriceError(validatePriceValue(price));
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        setSubmitError('');

        const pError = validatePriceValue(price);
        if (pError) {
            setPriceError(pError);
            return;
        }
        if (!name.trim() || !videoFile) return;

        const normalizedPrice = Math.round(Number(price) * 100) / 100;
        const formData = new FormData();
        formData.append('name', name.trim());
        formData.append('price', String(normalizedPrice));
        formData.append('description', description);
        formData.append('video', videoFile);

        setIsSubmitting(true);
        try {
            const response = await API.post("/api/food", formData);
            console.log(response.data);
            navigate("/food-partner/dashboard");
        } catch (error) {
            console.error("Create food error:", error);
            setSubmitError(error.response?.data?.message || "Failed to upload food. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const isDisabled = useMemo(() => !name.trim() || !videoFile || isSubmitting, [ name, videoFile, isSubmitting ]);

    return (
        <div className="create-food-page">
            <div className="create-food-card">
                <header className="create-food-header">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <h1 className="create-food-title" style={{ margin: 0 }}>Create Food</h1>
                        <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => navigate('/food-partner/dashboard')}
                            style={{ fontSize: '14px', padding: '6px 12px', cursor: 'pointer' }}
                        >
                            ← Dashboard
                        </button>
                    </div>
                    <p className="create-food-subtitle">Upload a short video, set its name, price, and add a description.</p>
                </header>

                {submitError && <div className="error-text" style={{marginBottom: "16px"}}>{submitError}</div>}
                <form className="create-food-form" onSubmit={onSubmit} noValidate>
                    <div className="field-group">
                        <label htmlFor="foodVideo">Food Video</label>
                        <input
                            id="foodVideo"
                            ref={fileInputRef}
                            className="file-input-hidden"
                            type="file"
                            accept="video/*"
                            onChange={onFileChange}
                        />

                        <div
                            className="file-dropzone"
                            role="button"
                            tabIndex={0}
                            onClick={openFileDialog}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFileDialog(); } }}
                            onDrop={onDrop}
                            onDragOver={onDragOver}
                        >
                            <div className="file-dropzone-inner">
                                <svg className="file-icon" width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                    <path d="M10.8 3.2a1 1 0 0 1 .4-.08h1.6a1 1 0 0 1 1 1v1.6h1.6a1 1 0 0 1 1 1v1.6h1.6a1 1 0 0 1 1 1v7.2a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6.4a1 1 0 0 1 1-1h1.6V3.2a1 1 0 0 1 1-1h1.6a1 1 0 0 1 .6.2z" stroke="currentColor" strokeWidth="1.5" />
                                    <path d="M9 12.75v-1.5c0-.62.67-1 1.2-.68l4.24 2.45c.53.3.53 1.05 0 1.35L10.2 16.82c-.53.31-1.2-.06-1.2-.68v-1.5" fill="currentColor" />
                                </svg>
                                <div className="file-dropzone-text">
                                    <strong>Tap to upload</strong> or drag and drop
                                </div>
                                <div className="file-hint">MP4, WebM, MOV • Up to ~100MB</div>
                            </div>
                        </div>

                        {fileError && <p className="error-text" role="alert">{fileError}</p>}

                        {videoFile && (
                            <div className="file-chip" aria-live="polite">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                                    <path d="M9 12.75v-1.5c0-.62.67-1 1.2-.68l4.24 2.45c.53.3.53 1.05 0 1.35L10.2 16.82c-.53.31-1.2-.06-1.2-.68v-1.5" />
                                </svg>
                                <span className="file-chip-name">{videoFile.name}</span>
                                <span className="file-chip-size">{(videoFile.size / 1024 / 1024).toFixed(1)} MB</span>
                                <div className="file-chip-actions">
                                    <button type="button" className="btn-ghost" onClick={openFileDialog}>Change</button>
                                    <button type="button" className="btn-ghost danger" onClick={() => { setVideoFile(null); setFileError(''); }}>Remove</button>
                                </div>
                            </div>
                        )}
                    </div>

                    {videoURL && (
                        <div className="video-preview">
                            <video className="video-preview-el" src={videoURL} controls playsInline preload="metadata" />
                        </div>
                    )}

                    <div className="field-group">
                        <label htmlFor="foodName">Name</label>
                        <input
                            id="foodName"
                            type="text"
                            placeholder="e.g., Spicy Paneer Wrap"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>

                    <div className="field-group">
                        <label htmlFor="foodPrice">Price (₹) *</label>
                        <div className={`price-input-wrapper ${priceError ? 'price-input-wrapper--error' : ''}`}>
                            <span className="price-currency-prefix" aria-hidden="true">₹</span>
                            <input
                                id="foodPrice"
                                name="price"
                                type="number"
                                inputMode="decimal"
                                min="0.01"
                                step="0.01"
                                placeholder="e.g., 199"
                                value={price}
                                onChange={onPriceChange}
                                onBlur={onPriceBlur}
                                required
                                aria-invalid={Boolean(priceError)}
                            />
                        </div>
                        {priceError && <p className="error-text" role="alert">{priceError}</p>}
                    </div>

                    <div className="field-group">
                        <label htmlFor="foodDesc">Description</label>
                        <textarea
                            id="foodDesc"
                            rows={4}
                            placeholder="Write a short description: ingredients, taste, spice level, etc."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </div>

                    <div className="form-actions">
                        <button className="btn-primary" type="submit" disabled={isDisabled}>
                            {isSubmitting ? 'Uploading…' : 'Save Food'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateFood;
