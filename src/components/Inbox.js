import React, { useState, useEffect, useRef, useCallback } from "react";
import { getInbox, getConversationMessages, sendMessage } from "../services/api";
import "./Inbox.css";

const formatTime = (iso) => {
    if (!iso) return "";
    const d    = new Date(iso);
    const now  = new Date();
    const diff = Math.floor((now - d) / 86400000); // days
    if (diff === 0) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (diff === 1) return "Yesterday";
    if (diff < 7)  return d.toLocaleDateString([], { weekday: "short" });
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
};

const Inbox = ({ userId, userRole, onBack }) => {
    const [subView,       setSubView]       = useState("list");
    const [conversations, setConversations] = useState([]);
    const [selectedConv,  setSelectedConv]  = useState(null);
    const [messages,      setMessages]      = useState([]);
    const [replyText,     setReplyText]     = useState("");
    const [loading,       setLoading]       = useState(true);
    const [sending,       setSending]       = useState(false);

    const messagesEndRef = useRef(null);
    const pollingRef     = useRef(null);
    const textareaRef    = useRef(null);

    // ── FETCH LIST ──────────────────────────────────────────────────────────
    const fetchConversations = useCallback(async () => {
        const res = await getInbox(userId);
        if (res.conversations) setConversations(res.conversations);
        setLoading(false);
    }, [userId]);

    useEffect(() => { fetchConversations(); }, [fetchConversations]);

    // ── SCROLL TO BOTTOM when messages change ───────────────────────────────
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // ── POLL for new messages every 8 s while in chat ───────────────────────
    useEffect(() => {
        if (subView !== "chat" || !selectedConv) return;
        pollingRef.current = setInterval(async () => {
            const res = await getConversationMessages(selectedConv.id, userId);
            if (res.messages) setMessages(res.messages);
        }, 8000);
        return () => clearInterval(pollingRef.current);
    }, [subView, selectedConv, userId]);

    // ── OPEN CONVERSATION ───────────────────────────────────────────────────
    const openConversation = async (conv) => {
        setSelectedConv(conv);
        const res = await getConversationMessages(conv.id, userId);
        if (res.messages) setMessages(res.messages);
        // Zero out unread locally
        setConversations(prev =>
            prev.map(c => c.id === conv.id ? { ...c, unread_count: 0 } : c)
        );
        setSubView("chat");
    };

    // ── SEND REPLY ──────────────────────────────────────────────────────────
    const handleSend = async () => {
        if (!replyText.trim() || sending) return;
        setSending(true);
        const text = replyText.trim();
        const res  = await sendMessage(selectedConv.id, userId, text);
        if (res.message === "Message sent!") {
            setMessages(prev => [...prev, {
                id:          Date.now(),
                sender_id:   userId,
                sender_name: "You",
                content:     text,
                created_at:  new Date().toISOString(),
                is_read:     false,
            }]);
            setReplyText("");
            textareaRef.current?.focus();
        }
        setSending(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
    };

    const getOtherName = (conv) =>
        userRole === "customer" ? conv.contractor_name : conv.customer_name;

    const totalUnread = conversations.reduce((s, c) => s + (c.unread_count || 0), 0);

    // ── RENDER: LIST VIEW ───────────────────────────────────────────────────
    if (subView === "list") {
        return (
            <div className="inbox-wrap">
                <div className="inbox-topbar">
                    <button className="ib-back-btn" onClick={onBack}>← Back</button>
                    <h2 className="inbox-title">
                        Inbox
                        {totalUnread > 0 && <span className="ib-badge">{totalUnread}</span>}
                    </h2>
                    <button className="ib-refresh-btn" title="Refresh" onClick={fetchConversations}>↻</button>
                </div>

                {loading ? (
                    <p className="ib-empty">Loading…</p>
                ) : conversations.length === 0 ? (
                    <div className="ib-empty">
                        <p>📭 No messages yet.</p>
                        {userRole === "customer" && (
                            <p>Browse a contractor listing and click <strong>Contact Contractor</strong> to start a conversation.</p>
                        )}
                        {userRole === "contractor" && (
                            <p>Customers will appear here once they message you.</p>
                        )}
                    </div>
                ) : (
                    <div className="conv-list">
                        {conversations.map(conv => (
                            <div
                                key={conv.id}
                                className={`conv-item${conv.unread_count > 0 ? " unread" : ""}`}
                                onClick={() => openConversation(conv)}
                            >
                                <div className="conv-avatar">
                                    {getOtherName(conv).charAt(0).toUpperCase()}
                                </div>
                                <div className="conv-meta">
                                    <div className="conv-row">
                                        <span className="conv-name">{getOtherName(conv)}</span>
                                        <span className="conv-time">{formatTime(conv.last_message_time)}</span>
                                    </div>
                                    {conv.ad_company && (
                                        <p className="conv-ad">Re: {conv.ad_company}</p>
                                    )}
                                    <p className="conv-preview">{conv.last_message || "No messages yet"}</p>
                                </div>
                                {conv.unread_count > 0 && (
                                    <span className="conv-unread-badge">{conv.unread_count}</span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    // ── RENDER: CHAT VIEW ───────────────────────────────────────────────────
    return (
        <div className="inbox-wrap chat-mode">
            <div className="inbox-topbar">
                <button
                    className="ib-back-btn"
                    onClick={() => { clearInterval(pollingRef.current); setSubView("list"); fetchConversations(); }}
                >← Back</button>
                <div className="chat-header-info">
                    <span className="chat-other-name">{getOtherName(selectedConv)}</span>
                    {selectedConv.ad_company && (
                        <span className="chat-ad-ref">Re: {selectedConv.ad_company}</span>
                    )}
                </div>
            </div>

            <div className="messages-area">
                {messages.length === 0 && (
                    <p className="ib-empty">No messages yet. Say hello!</p>
                )}
                {messages.map(msg => (
                    <div
                        key={msg.id}
                        className={`bubble ${msg.sender_id === userId ? "mine" : "theirs"}`}
                    >
                        <p className="bubble-text">{msg.content}</p>
                        <span className="bubble-time">{formatTime(msg.created_at)}</span>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <div className="reply-bar">
                <textarea
                    ref={textareaRef}
                    className="reply-input"
                    value={replyText}
                    onChange={e => setReplyText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message… (Enter to send, Shift+Enter for new line)"
                    rows={2}
                />
                <button
                    className="send-btn"
                    onClick={handleSend}
                    disabled={!replyText.trim() || sending}
                >
                    {sending ? "…" : "Send"}
                </button>
            </div>
        </div>
    );
};

export default Inbox;
