
const API_URL = "https://campus-lost-and-found-portal-lnas.onrender.com/api";

document.addEventListener("DOMContentLoaded", loadItemDetails);

// ======================================
// LOAD ITEM DETAILS
// ======================================

async function loadItemDetails() {
    const container = document.getElementById("itemDetailsContainer");

    const params = new URLSearchParams(window.location.search);
    const itemId = params.get("id");

    if (!itemId) {
        container.textContent = "No item selected.";
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/items/${encodeURIComponent(itemId)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load item details."
            );
        }

        displayItemDetails(data.item);

    } catch (error) {
        console.error("Item details error:", error);
        container.textContent = error.message;
    }
}

// ======================================
// DISPLAY ITEM DETAILS
// ======================================

function displayItemDetails(item) {
    const container = document.getElementById("itemDetailsContainer");

    container.innerHTML = "";

    const card = document.createElement("div");
    card.className = "item-details-card";

    const image = document.createElement("img");
    image.className = "item-details-image";
    image.alt = item.name || "Item image";

    if (item.image) {
        image.src = item.image.startsWith("http")
            ? item.image
            : `https://campus-lost-and-found-portal-lnas.onrender.com${item.image.startsWith("/") ? "" : "/"}${item.image}`;
    } else {
        image.src =
            "https://placehold.co/600x400/F3E3D5/704B39?text=No+Image";
    }

    image.onerror = () => {
        image.onerror = null;
        image.src =
            "https://placehold.co/600x400/F3E3D5/704B39?text=No+Image";
    };

    const content = document.createElement("div");
    content.className = "item-details-content";

    const name = document.createElement("h2");
    name.textContent = item.name || "Untitled Item";

    const type = document.createElement("span");
    type.className = `item-type ${item.type || ""}`;
    type.textContent = (item.type || "Unknown").toUpperCase();

    const description = document.createElement("p");
    description.textContent =
        `Description: ${item.description || "Not available"}`;

    const category = document.createElement("p");
    category.textContent =
        `Category: ${item.category || "Not specified"}`;

    const location = document.createElement("p");
    location.textContent =
        `Location: ${item.location || "Not specified"}`;

    const date = document.createElement("p");
    date.textContent = `Date: ${
        item.date
            ? new Date(item.date).toLocaleDateString()
            : "Not specified"
    }`;

    const status = document.createElement("p");
    status.textContent = `Status: ${item.status || "Open"}`;

    const reporter = document.createElement("p");
    reporter.textContent =
        `Reported by: ${item.reportedBy?.name || "Student"}`;

    content.append(
        name,
        type,
        description,
        category,
        location,
        date,
        status,
        reporter
    );

    // CLAIM BUTTON
    if (item.type === "found" && item.status === "open") {
        const claimButton = document.createElement("button");

        claimButton.textContent = "Claim This Item";
        claimButton.className = "claim-btn";

        claimButton.addEventListener("click", async () => {
            await submitClaim(item._id, claimButton);
        });

        content.appendChild(claimButton);
    }

    card.append(image, content);
    container.appendChild(card);
}

// ======================================
// SUBMIT CLAIM
// ======================================

async function submitClaim(itemId, claimButton) {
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

    if (claimButton) {
        claimButton.disabled = true;
        claimButton.textContent = "Submitting...";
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
            throw new Error(
                data.message || "Claim submission failed."
            );
        }

        // SUCCESS MESSAGE
        alert(
            "Success! Your claim has been submitted successfully.\n\n" +
            "Claim Status: Pending Approval\n\n" +
            "The item owner or administrator will review your claim."
        );

        if (claimButton) {
            claimButton.textContent = "Claim Submitted";
            claimButton.disabled = true;
        }

    } catch (error) {
        console.error("Claim error:", error);

        alert("Unable to submit claim: " + error.message);

        if (claimButton) {
            claimButton.disabled = false;
            claimButton.textContent = "Claim This Item";
        }
    }
}
