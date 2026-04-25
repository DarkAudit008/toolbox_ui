const BASE_URL = "";

export const registerUser = async (userData) => {
    try {
        const response = await fetch(`${BASE_URL}/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(userData)
        });
        return await response.json();
    } catch (error) {
        return { message: "Unable to connect to server. Is the backend running?" };
    }
};

export const loginUser = async (credentials) => {
    try {
        const response = await fetch(`${BASE_URL}/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(credentials)
        });
        return await response.json();
    } catch (error) {
        return { message: "Unable to connect to server. Is the backend running?" };
    }
};

export const createAd = async (adData) => {
    try {
        const response = await fetch(`${BASE_URL}/ads`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(adData)
        });
        return await response.json();
    } catch (error) {
        return { message: "Unable to connect to server. Is the backend running?" };
    }
};

export const getAdsByCategory = async (category) => {
    try {
        const response = await fetch(`${BASE_URL}/ads?category=${category}`);
        return await response.json();
    } catch (error) {
        return { message: "Unable to connect to server. Is the backend running?" };
    }
};

export const uploadImage = async (file) => {
    try {
        const formData = new FormData();
        formData.append('file', file);
        // Do NOT set Content-Type — browser sets it with the correct multipart boundary
        const response = await fetch(`${BASE_URL}/upload`, {
            method: "POST",
            body: formData
        });
        return await response.json();
    } catch (error) {
        return { message: "Image upload failed." };
    }
};

export const getContractorAds = async (contractorId) => {
    try {
        const response = await fetch(`${BASE_URL}/ads/contractor/${contractorId}`);
        return await response.json();
    } catch (error) {
        return { message: "Unable to connect to server. Is the backend running?" };
    }
};

export const updateAd = async (adId, adData) => {
    try {
        const response = await fetch(`${BASE_URL}/ads/${adId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(adData)
        });
        return await response.json();
    } catch (error) {
        return { message: "Unable to connect to server. Is the backend running?" };
    }
};

// ── MESSAGING ────────────────────────────────────────────────────────────────

export const startConversation = async ({ customer_id, contractor_id, ad_id, message }) => {
    try {
        const response = await fetch(`${BASE_URL}/conversations`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ customer_id, contractor_id, ad_id, message })
        });
        return await response.json();
    } catch (error) {
        return { message: "Unable to connect to server." };
    }
};

export const getInbox = async (userId) => {
    try {
        const response = await fetch(`${BASE_URL}/inbox/${userId}`);
        return await response.json();
    } catch (error) {
        return { conversations: [] };
    }
};

export const getUnreadCount = async (userId) => {
    try {
        const response = await fetch(`${BASE_URL}/inbox/${userId}/unread`);
        return await response.json();
    } catch (error) {
        return { count: 0 };
    }
};

export const getConversationMessages = async (convId, userId) => {
    try {
        const response = await fetch(`${BASE_URL}/conversations/${convId}/messages?user_id=${userId}`);
        return await response.json();
    } catch (error) {
        return { messages: [] };
    }
};

export const sendMessage = async (convId, senderId, content) => {
    try {
        const response = await fetch(`${BASE_URL}/conversations/${convId}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sender_id: senderId, content })
        });
        return await response.json();
    } catch (error) {
        return { message: "Unable to connect to server." };
    }
};

export const deleteAd = async (adId, contractorId) => {
    try {
        const response = await fetch(`${BASE_URL}/ads/${adId}`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contractor_id: contractorId })
        });
        return await response.json();
    } catch (error) {
        return { message: "Unable to connect to server. Is the backend running?" };
    }
};
