import React, { useState, useEffect, useCallback, useRef } from "react";
import { CATEGORIES } from "../config/categories";
import { createAd, updateAd, deleteAd, getContractorAds, uploadImage, getUnreadCount } from "../services/api";
import Inbox from "./Inbox";
import './ContractorDashboard.css';

const MAX_IMAGES = 15;

const EMPTY_FORM = {
    company_name: "",
    address: "",
    description: "",
    price: ""
};

const ContractorDashboard = ({ name, userId, onLogout }) => {
    const [view, setView]                 = useState("main");
    const [unreadCount, setUnreadCount]   = useState(0);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [editingAd, setEditingAd]       = useState(null);
    const [formData, setFormData]         = useState(EMPTY_FORM);

    // imageItems: [{ id, preview, serverUrl, uploading }]
    const [imageItems, setImageItems]     = useState([]);
    const [dragIdx, setDragIdx]           = useState(null);

    const [myListings, setMyListings]     = useState([]);
    const [loadingListings, setLoadingListings] = useState(true);
    const [message, setMessage]           = useState("");
    const [loading, setLoading]           = useState(false);

    const fileInputRef = useRef(null);

    // ── FETCH MY LISTINGS ───────────────────────────────────────────────────
    const fetchListings = useCallback(async () => {
        setLoadingListings(true);
        const response = await getContractorAds(userId);
        if (response.ads) setMyListings(response.ads);
        setLoadingListings(false);
    }, [userId]);

    useEffect(() => { fetchListings(); }, [fetchListings]);

    const refreshUnread = useCallback(async () => {
        const res = await getUnreadCount(userId);
        if (res.count !== undefined) setUnreadCount(res.count);
    }, [userId]);

    useEffect(() => { refreshUnread(); }, [refreshUnread]);

    // ── IMAGE UPLOAD ────────────────────────────────────────────────────────
    const handleFileSelect = async (e) => {
        const files = Array.from(e.target.files);
        const slots = MAX_IMAGES - imageItems.length;
        if (slots <= 0) return;
        const toUpload = files.slice(0, slots);

        // Add spinner placeholders immediately so the user sees feedback
        const placeholders = toUpload.map(file => ({
            id: Math.random().toString(36).slice(2),
            preview: URL.createObjectURL(file),
            serverUrl: null,
            uploading: true
        }));
        setImageItems(prev => [...prev, ...placeholders]);

        // Upload sequentially, update each placeholder as it completes
        for (let i = 0; i < toUpload.length; i++) {
            const result = await uploadImage(toUpload[i]);
            const pid    = placeholders[i].id;
            if (result.url) {
                setImageItems(prev => prev.map(item =>
                    item.id === pid ? { ...item, serverUrl: result.url, uploading: false } : item
                ));
            } else {
                setImageItems(prev => prev.filter(item => item.id !== pid));
            }
        }

        // Reset input so the same file can be re-selected
        e.target.value = '';
    };

    const handleRemoveImage = (id) => {
        setImageItems(prev => prev.filter(item => item.id !== id));
    };

    // ── DRAG-AND-DROP REORDER ───────────────────────────────────────────────
    const handleDragStart = (e, index) => {
        e.dataTransfer.effectAllowed = 'move';
        setDragIdx(index);
    };

    const handleDragEnter = (index) => {
        if (dragIdx === null || dragIdx === index) return;
        setImageItems(prev => {
            const next = [...prev];
            const [moved] = next.splice(dragIdx, 1);
            next.splice(index, 0, moved);
            return next;
        });
        setDragIdx(index);
    };

    const handleDragEnd = () => setDragIdx(null);

    // ── CREATE ──────────────────────────────────────────────────────────────
    const handleCategoryClick = (category) => {
        setSelectedCategory(category);
        setEditingAd(null);
        setFormData(EMPTY_FORM);
        setImageItems([]);
        setMessage("");
        setView("form");
    };

    // ── EDIT ────────────────────────────────────────────────────────────────
    const handleEditClick = (ad) => {
        const existingImages = (ad.images || []).map((url, i) => ({
            id: `existing-${i}-${Date.now()}`,
            preview: url,
            serverUrl: url,
            uploading: false
        }));
        setEditingAd(ad);
        setImageItems(existingImages);
        setFormData({
            company_name: ad.company_name,
            address:      ad.address,
            description:  ad.description,
            price:        ad.price
        });
        const cat = CATEGORIES.find(c => c.key === ad.category) || { key: ad.category, name: ad.category };
        setSelectedCategory(cat);
        setMessage("");
        setView("form");
    };

    // ── DELETE ───────────────────────────────────────────────────────────────
    const handleDeleteClick = async (adId) => {
        if (!window.confirm("Are you sure you want to delete this listing?")) return;
        const response = await deleteAd(adId, userId);
        if (response.message === "Ad deleted successfully!") {
            setMyListings(prev => prev.filter(ad => ad.id !== adId));
        } else {
            alert("Error deleting listing: " + response.message);
        }
    };

    // ── FORM ────────────────────────────────────────────────────────────────
    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const confirmedImages = imageItems.filter(img => img.serverUrl).map(img => img.serverUrl);
        const stillUploading  = imageItems.some(img => img.uploading);
        if (stillUploading) {
            setMessage("⏳ Please wait — images are still uploading.");
            return;
        }

        setLoading(true);

        const payload = {
            contractor_id: userId,
            category:      selectedCategory.key,
            ...formData,
            images: confirmedImages
        };

        let response;
        if (editingAd) {
            response = await updateAd(editingAd.id, payload);
        } else {
            response = await createAd(payload);
        }

        setLoading(false);

        const successMsg = editingAd ? "Ad updated successfully!" : "Ad created successfully!";
        if (response.message === successMsg) {
            setMessage(editingAd ? "✅ Listing updated!" : "✅ Ad posted successfully!");
            await fetchListings();
            setTimeout(() => {
                setView("main");
                setMessage("");
                setEditingAd(null);
            }, 1500);
        } else {
            setMessage("❌ Error: " + response.message);
        }
    };

    const handleBack = () => {
        setView("main");
        setSelectedCategory(null);
        setEditingAd(null);
        setFormData(EMPTY_FORM);
        setImageItems([]);
        setMessage("");
    };

    // ── RENDER ───────────────────────────────────────────────────────────────
    return (
        <div className="contractor-dashboard">
            <div className="dashboard-header">
                <h2>Welcome, {name}!</h2>
                <div className="header-actions">
                    <button
                        className="inbox-btn"
                        onClick={() => { setView("inbox"); refreshUnread(); }}
                    >
                        📬 Inbox
                        {unreadCount > 0 && <span className="inbox-badge">{unreadCount}</span>}
                    </button>
                    <button className="logout-btn" onClick={onLogout}>Logout</button>
                </div>
            </div>

            {/* ── INBOX VIEW ── */}
            {view === "inbox" && (
                <Inbox
                    userId={userId}
                    userRole="contractor"
                    onBack={() => { setView("main"); refreshUnread(); }}
                />
            )}

            {/* ── MAIN VIEW ── */}
            {view === "main" && (
                <div>
                    {/* MY LISTINGS */}
                    <div className="my-listings-section">
                        <h3>My Listings</h3>
                        {loadingListings ? (
                            <p className="listings-empty">Loading your listings…</p>
                        ) : myListings.length === 0 ? (
                            <p className="listings-empty">You haven't posted any ads yet. Choose a category below to get started!</p>
                        ) : (
                            <div className="listings-grid">
                                {myListings.map(ad => (
                                    <div key={ad.id} className="listing-card">
                                        <div className="listing-image">
                                            {ad.images && ad.images.length > 0
                                                ? <img src={ad.images[0]} alt={ad.company_name} />
                                                : <div className="no-image">No image</div>
                                            }
                                        </div>
                                        <div className="listing-content">
                                            <span className="listing-category">
                                                {CATEGORIES.find(c => c.key === ad.category)?.name || ad.category}
                                            </span>
                                            <h4>{ad.company_name}</h4>
                                            <p className="listing-price">💰 {ad.price}</p>
                                            <p className="listing-description">{ad.description}</p>
                                            <p className="listing-address">📍 {ad.address}</p>
                                            <p className="listing-date">Posted: {new Date(ad.created_at).toLocaleDateString()}</p>
                                            <div className="listing-actions">
                                                <button className="edit-btn" onClick={() => handleEditClick(ad)}>✏️ Edit</button>
                                                <button className="delete-btn" onClick={() => handleDeleteClick(ad.id)}>🗑️ Delete</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* CHOOSE CATEGORY */}
                    <div className="categories-view">
                        <h3>Please choose a category to post an ad</h3>
                        <div className="categories-grid">
                            {CATEGORIES.map((category) => (
                                <div
                                    key={category.key}
                                    className="category-card"
                                    onClick={() => handleCategoryClick(category)}
                                >
                                    <img src={category.image} alt={category.name} />
                                    <h4>{category.name}</h4>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* ── FORM VIEW ── */}
            {view === "form" && (
                <div className="ad-form-view">
                    <button className="back-btn" onClick={handleBack}>← Back</button>
                    <h3>{editingAd ? `Edit Listing — ${selectedCategory?.name}` : `Post an Ad — ${selectedCategory?.name}`}</h3>

                    {message && <div className="message">{message}</div>}

                    <form onSubmit={handleSubmit} className="ad-form">

                        <div className="form-group">
                            <label>Company Name *</label>
                            <input
                                type="text" name="company_name"
                                value={formData.company_name}
                                onChange={handleInputChange}
                                required placeholder="Enter your company name"
                            />
                        </div>

                        <div className="form-group">
                            <label>Address *</label>
                            <input
                                type="text" name="address"
                                value={formData.address}
                                onChange={handleInputChange}
                                required placeholder="Enter your business address"
                            />
                        </div>

                        <div className="form-group">
                            <label>Description *</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                required rows="5"
                                placeholder="Describe your services…"
                            />
                        </div>

                        <div className="form-group">
                            <label>Price *</label>
                            <input
                                type="text" name="price"
                                value={formData.price}
                                onChange={handleInputChange}
                                required placeholder="e.g., $50/hour or Starting from $500"
                            />
                        </div>

                        {/* IMAGE UPLOAD */}
                        <div className="form-group">
                            <label>Images (up to {MAX_IMAGES})</label>
                            <p className="helper-text">
                                The first image is the main image shown to customers.
                                Drag thumbnails to reorder. Click × to remove.
                            </p>

                            <div className="image-upload-gallery">
                                {imageItems.map((item, index) => (
                                    <div
                                        key={item.id}
                                        className={`image-thumb${dragIdx === index ? ' dragging' : ''}`}
                                        draggable={!item.uploading}
                                        onDragStart={(e) => handleDragStart(e, index)}
                                        onDragEnter={() => handleDragEnter(index)}
                                        onDragEnd={handleDragEnd}
                                        onDragOver={(e) => e.preventDefault()}
                                    >
                                        {index === 0 && (
                                            <span className="main-badge">Main</span>
                                        )}
                                        <img src={item.preview} alt={`Upload ${index + 1}`} />
                                        {item.uploading && (
                                            <div className="upload-overlay">
                                                <div className="upload-spinner" />
                                                <span>Uploading…</span>
                                            </div>
                                        )}
                                        <button
                                            type="button"
                                            className="remove-img-btn"
                                            onClick={() => handleRemoveImage(item.id)}
                                        >×</button>
                                    </div>
                                ))}

                                {imageItems.length < MAX_IMAGES && (
                                    <div
                                        className="add-image-tile"
                                        onClick={() => fileInputRef.current.click()}
                                    >
                                        <span className="add-icon">+</span>
                                        <span>Add Images</span>
                                        <span className="add-count">
                                            {imageItems.length}/{MAX_IMAGES}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Hidden file input — accepts multiple images */}
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleFileSelect}
                                style={{ display: 'none' }}
                            />
                        </div>

                        <button type="submit" className="submit-btn" disabled={loading}>
                            {loading
                                ? (editingAd ? "Saving…" : "Posting…")
                                : (editingAd ? "Save Changes" : "Post Ad")}
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};

export default ContractorDashboard;
