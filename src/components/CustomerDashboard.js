import React, { useState, useEffect } from "react";
import { CATEGORIES } from "../config/categories";
import { getAdsByCategory, startConversation, getUnreadCount } from "../services/api";
import Inbox from "./Inbox";
import './CustomerDashboard.css';

const CustomerDashboard = ({ name, userId, onLogout }) => {
    const [view,             setView]             = useState("categories");
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [ads,              setAds]              = useState([]);
    const [loading,          setLoading]          = useState(false);
    const [unreadCount,      setUnreadCount]      = useState(0);

    // Message modal state
    const [activeAd,      setActiveAd]      = useState(null); // ad being messaged
    const [messageText,   setMessageText]   = useState("");
    const [modalStatus,   setModalStatus]   = useState("idle"); // idle | sending | sent | error
    const [modalError,    setModalError]    = useState("");

    // Fetch unread count on load and whenever inbox is closed
    const refreshUnread = async () => {
        const res = await getUnreadCount(userId);
        if (res.count !== undefined) setUnreadCount(res.count);
    };

    useEffect(() => { refreshUnread(); }, [userId]);

    // ── CATEGORY ────────────────────────────────────────────────────────────
    const handleCategoryClick = async (category) => {
        setSelectedCategory(category);
        setLoading(true);
        setView("ads");
        const response = await getAdsByCategory(category.key);
        setAds(response.ads || []);
        setLoading(false);
    };

    const handleBack = () => {
        setView("categories");
        setSelectedCategory(null);
        setAds([]);
    };

    // ── MESSAGE MODAL ────────────────────────────────────────────────────────
    const openModal = (ad) => {
        setActiveAd(ad);
        setMessageText("");
        setModalStatus("idle");
        setModalError("");
    };

    const closeModal = () => {
        setActiveAd(null);
        setModalStatus("idle");
    };

    const handleSendMessage = async () => {
        if (!messageText.trim()) return;
        setModalStatus("sending");
        const res = await startConversation({
            customer_id:   userId,
            contractor_id: activeAd.contractor_id,
            ad_id:         activeAd.id,
            message:       messageText.trim()
        });
        if (res.conversation_id) {
            setModalStatus("sent");
            refreshUnread();
        } else {
            setModalStatus("error");
            setModalError(res.message || "Something went wrong.");
        }
    };

    // ── RENDER ───────────────────────────────────────────────────────────────
    return (
        <div className="customer-dashboard">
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

            {/* ── INBOX ── */}
            {view === "inbox" && (
                <Inbox
                    userId={userId}
                    userRole="customer"
                    onBack={() => { setView("categories"); refreshUnread(); }}
                />
            )}

            {/* ── CATEGORIES ── */}
            {view === "categories" && (
                <div className="categories-view">
                    <h3>Please choose a category to hire a contractor</h3>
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
            )}

            {/* ── ADS ── */}
            {view === "ads" && (
                <div className="ads-view">
                    <button className="back-btn" onClick={handleBack}>← Back to Categories</button>
                    <h3>{selectedCategory?.name} Contractors</h3>

                    {loading ? (
                        <p>Loading contractors...</p>
                    ) : ads.length === 0 ? (
                        <div className="no-ads">
                            <p>No contractors available in this category yet.</p>
                            <p>Check back later!</p>
                        </div>
                    ) : (
                        <div className="ads-grid">
                            {ads.map((ad) => (
                                <div key={ad.id} className="ad-card">
                                    <div className="ad-images">
                                        {ad.images && ad.images.length > 0 ? (
                                            <img src={ad.images[0]} alt={ad.company_name} />
                                        ) : (
                                            <div className="no-image">No image available</div>
                                        )}
                                    </div>
                                    <div className="ad-content">
                                        <h4>{ad.company_name}</h4>
                                        <p className="ad-price">💰 {ad.price}</p>
                                        <p className="ad-description">{ad.description}</p>
                                        <p className="ad-address">📍 {ad.address}</p>
                                        <div className="ad-contact">
                                            <p>👤 {ad.contractor_name}</p>
                                            <p>📧 {ad.contractor_email}</p>
                                            <p>📞 {ad.contractor_phone}</p>
                                        </div>
                                        <p className="ad-date">Posted: {new Date(ad.created_at).toLocaleDateString()}</p>
                                        <button
                                            className="contact-btn"
                                            onClick={() => openModal(ad)}
                                        >
                                            📩 Contact Contractor
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── MESSAGE MODAL ── */}
            {activeAd && (
                <div className="modal-backdrop" onClick={closeModal}>
                    <div className="message-modal" onClick={e => e.stopPropagation()}>
                        <button className="modal-close-btn" onClick={closeModal}>×</button>

                        <h3 className="modal-title">Contact Contractor</h3>
                        <p className="modal-subtitle">
                            <strong>{activeAd.company_name}</strong>
                            <span className="modal-dot">·</span>
                            {activeAd.contractor_name}
                        </p>

                        {modalStatus === "sent" ? (
                            <div className="modal-sent">
                                <p>✅ Message sent!</p>
                                <div className="modal-sent-actions">
                                    <button
                                        className="view-inbox-btn"
                                        onClick={() => { closeModal(); setView("inbox"); }}
                                    >
                                        View in Inbox →
                                    </button>
                                    <button className="modal-dismiss-btn" onClick={closeModal}>
                                        Close
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <textarea
                                    className="modal-textarea"
                                    placeholder="Type your message here…"
                                    value={messageText}
                                    onChange={e => setMessageText(e.target.value)}
                                    rows={4}
                                    disabled={modalStatus === "sending"}
                                />
                                {modalStatus === "error" && (
                                    <p className="modal-error">{modalError}</p>
                                )}
                                <div className="modal-footer">
                                    <button className="modal-cancel-btn" onClick={closeModal}>
                                        Cancel
                                    </button>
                                    <button
                                        className="modal-send-btn"
                                        onClick={handleSendMessage}
                                        disabled={!messageText.trim() || modalStatus === "sending"}
                                    >
                                        {modalStatus === "sending" ? "Sending…" : "Send Message"}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomerDashboard;
