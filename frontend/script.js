
console.log("Frontend JavaScript is running!");

const API_URL = "https://campus-lost-and-found-portal-lnas.onrender.com/api";

let allItems = [];

// ======================================
// LOAD ITEMS
// ======================================

async function loadItems() {
    const container = document.getElementById("itemsContainer");
    if (!container) return;

    container.innerHTML = "<p>Loading items...</p>";

    try {
        const response = await fetch(`${API_URL}/items`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load items");
        }

        allItems = data.items || [];
        applyItemFilters();

    } catch (error) {
        console.error("Error loading items:", error);
        container.innerHTML =
            "<p>Unable to load items. Please check the backend.</p>";
    }
}

// ======================================
// SEARCH AND FILTER
// ======================================

function applyItemFilters() {
    const container = document.getElementById("itemsContainer");
    if (!container) return;

    const search = document.getElementById("searchInput")?.value
        .trim().toLowerCase() || "";

    const selectedType =
        document.getElementById("typeFilter")?.value.toLowerCase() || "all";

    const selectedCategory =
        document.getElementById("categoryFilter")?.value.toLowerCase() || "all";

    const filteredItems = allItems.filter(item => {
        const name = (item.name || "").toLowerCase();
        const description = (item.description || "").toLowerCase();
        const type = (item.type || "").toLowerCase();
        const category = (item.category || "").toLowerCase();

        return (
            (name.includes(search) || description.includes(search)) &&
            (selectedType === "all" || type === selectedType) &&
            (selectedCategory === "all" || category === selectedCategory)
        );
    });

    if (filteredItems.length === 0) {
        container.innerHTML = "<p>No matching items found.</p>";
        return;
    }

    container.innerHTML = "";

    filteredItems.forEach(item => {
        const card = document.createElement("div");
        card.className = "item-card";

        const image = document.createElement("img");
        image.className = "browse-item-image";
        image.alt = item.name || "Reported item";

        image.src = getImageUrl(item.image);

        image.onerror = () => {
            image.onerror = null;
            image.src =
                "https://placehold.co/400x250/F3E3D5/704B39?text=No+Image";
        };

        const content = document.createElement("div");
        content.className = "browse-item-content";

        const name = document.createElement("h3");
        name.textContent = item.name || "Untitled Item";

        const description = document.createElement("p");
        description.textContent =
            item.description || "No description available";

        const category = document.createElement("p");
        category.textContent =
            `Category: ${item.category || "Not specified"}`;

        const location = document.createElement("p");
        location.textContent =
            `Location: ${item.location || "Not specified"}`;

        const type = document.createElement("span");
        type.className = `item-type ${item.type || ""}`;
        type.textContent = (item.type || "Unknown").toUpperCase();

        const status = document.createElement("p");
        status.textContent =
            `Status: ${item.status || "Open"}`;

        const buttons = document.createElement("div");
        buttons.className = "item-card-buttons";

        // VIEW DETAILS BUTTON
        const detailsButton = document.createElement("button");
        detailsButton.textContent = "View Details";
        detailsButton.className = "details-btn";

        detailsButton.addEventListener("click", () => {
            window.location.href =
                `item-details.html?id=${encodeURIComponent(item._id)}`;
        });

        // CLAIM BUTTON
        const claimButton = document.createElement("button");
        claimButton.textContent = "Claim This Item";
        claimButton.className = "claim-btn";

        claimButton.disabled =
            item.status !== "open" ||
            !item.type ||
            item.type.toLowerCase() !== "found";

        if (item.status !== "open") {
            claimButton.textContent = "Already Claimed";
        }

        if (item.type && item.type.toLowerCase() !== "found") {
            claimButton.textContent = "Lost Item";
        }

        claimButton.addEventListener("click", () => {
            submitClaim(item._id);
        });

        buttons.append(detailsButton, claimButton);

        content.append(
            name,
            type,
            description,
            category,
            location,
            status,
            buttons
        );

        card.append(image, content);
        container.appendChild(card);
    });
}

// ======================================
// IMAGE URL
// ======================================

function getImageUrl(imagePath) {
    if (imagePath && imagePath.trim()) {
        return imagePath.startsWith("http")
            ? imagePath
            : `https://campus-lost-and-found-portal-lnas.onrender.com${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
    }

    return "https://placehold.co/400x250/F3E3D5/704B39?text=No+Image";
}

// ======================================
// SUBMIT CLAIM
// ======================================

async function submitClaim(itemId) {
    const token = localStorage.getItem("token");

    if (!token) {
        alert("Please login before claiming an item.");
        window.location.href = "login.html";
        return;
    }

    const message = prompt(
        "Explain why this item belongs to you:"
    );

    if (!message || !message.trim()) {
        alert("Please enter a claim message.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/claims/${itemId}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                message: message.trim()
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Claim submission failed.");
        }

        alert("Your claim has been submitted successfully!");

    } catch (error) {
        console.error("Claim error:", error);
        alert(error.message);
    }
}

// ======================================
// LOAD HOMEPAGE STATISTICS
// ======================================

async function loadHomepageStats() {
    try {
        const response = await fetch(`${API_URL}/dashboard/stats`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Unable to load statistics");
        }

        function animateCount(elementId, finalValue) {
            const element = document.getElementById(elementId);
            if (!element) return;

            const duration = 1200;
            const startTime = performance.now();

            function updateNumber(currentTime) {
                const progress = Math.min(
                    (currentTime - startTime) / duration,
                    1
                );

                const easedProgress = 1 - Math.pow(1 - progress, 3);

                element.textContent = Math.floor(
                    easedProgress * finalValue
                );

                if (progress < 1) {
                    requestAnimationFrame(updateNumber);
                }
            }

            requestAnimationFrame(updateNumber);
        }

        animateCount("totalItems", data.totalItems);
        animateCount("lostItems", data.lostItems);
        animateCount("foundItems", data.foundItems);

    } catch (error) {
        console.error("Statistics error:", error);
    }
}

// ======================================
// LOAD RECENT ITEMS
// ======================================

async function loadRecentItems() {
    const container = document.getElementById("recentItemsContainer");
    if (!container) return;

    container.innerHTML = "<p>Loading recent items...</p>";

    try {
        const response = await fetch(`${API_URL}/dashboard/recent`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load recent items");
        }

        const items = data.items || [];

        if (items.length === 0) {
            container.innerHTML =
                '<p class="no-items">No items reported yet.</p>';
            return;
        }

        container.innerHTML = "";

        items.forEach(item => {
            const card = document.createElement("div");
            card.className = "recent-item-card";

            const image = document.createElement("img");
            image.className = "recent-item-image";
            image.alt = item.name || "Reported item";
            image.src = getImageUrl(item.image);

            image.onerror = () => {
                image.onerror = null;
                image.src =
                    "https://placehold.co/400x250/F3E3D5/704B39?text=No+Image";
            };

            const content = document.createElement("div");
            content.className = "recent-item-content";

            const name = document.createElement("h3");
            name.textContent = item.name || "Untitled Item";

            const type = document.createElement("span");
            type.className = `item-type ${item.type || ""}`;
            type.textContent = (item.type || "Unknown").toUpperCase();

            const category = document.createElement("p");
            category.textContent =
                `Category: ${item.category || "Not specified"}`;

            const location = document.createElement("p");
            location.textContent =
                `Location: ${item.location || "Not specified"}`;

            const status = document.createElement("p");
            status.textContent =
                `Status: ${item.status || "Open"}`;

            const date = document.createElement("p");
            date.textContent = `Reported: ${
                item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString()
                    : "Date unavailable"
            }`;

            content.append(name, type, category, location, status, date);
            card.append(image, content);
            container.appendChild(card);
        });

    } catch (error) {
        console.error("Recent items error:", error);

        container.innerHTML =
            '<p class="no-items">Unable to load recent items. Check the browser console.</p>';
    }
}

// ======================================
// START FRONTEND
// ======================================

document.addEventListener("DOMContentLoaded", () => {
    loadItems();
    loadHomepageStats();
    loadRecentItems();

    const searchInput = document.getElementById("searchInput");
    const typeFilter = document.getElementById("typeFilter");
    const categoryFilter = document.getElementById("categoryFilter");

    if (searchInput) {
        searchInput.addEventListener("input", applyItemFilters);
    }

    if (typeFilter) {
        typeFilter.addEventListener("change", applyItemFilters);
    }

    if (categoryFilter) {
        categoryFilter.addEventListener("change", applyItemFilters);
    }
});
