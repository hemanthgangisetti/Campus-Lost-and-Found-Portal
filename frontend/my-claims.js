
const API_URL = "https://campus-lost-and-found-portal-lnas.onrender.com/api";

document.addEventListener("DOMContentLoaded", loadMyClaims);

async function loadMyClaims() {
    const container = document.getElementById("myClaimsContainer");
    const token = localStorage.getItem("token");

    if (!token) {
        container.textContent = "Please login to view your claims.";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/claims/my`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load claims.");
        }

        displayMyClaims(data.claims || []);

    } catch (error) {
        console.error(error);
        container.textContent = error.message;
    }
}

function displayMyClaims(claims) {
    const container = document.getElementById("myClaimsContainer");
    container.innerHTML = "";

    if (claims.length === 0) {
        container.textContent = "You have not submitted any claims yet.";
        return;
    }

    claims.forEach(claim => {
        const card = document.createElement("div");
        card.className = "item-card";

        const name = document.createElement("h3");
        name.textContent = claim.item?.name || "Item unavailable";

        const message = document.createElement("p");
        message.textContent = "Your Message: " + claim.message;

        const status = document.createElement("p");
        status.textContent = "Status: " + claim.status.toUpperCase();
        status.className = "claim-status " + claim.status;

        const date = document.createElement("p");
        date.textContent = "Submitted: " +
            new Date(claim.createdAt).toLocaleDateString();

        card.append(name, message, status, date);
        container.appendChild(card);
    });
}
