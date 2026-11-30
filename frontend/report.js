// Check whether the user is logged in
const token = localStorage.getItem("token");

if (!token) {
    alert("Please login first to report an item.");
    window.location.href = "login.html";
}
const API_URL = "https://campus-lost-and-found-portal-lnas.onrender.com/api";

// Get form elements
const form =
    document.getElementById("lostItemForm") ||
    document.getElementById("foundItemForm");

const imageInput = document.getElementById("image");
const imagePreview = document.getElementById("imagePreview");
const formMessage = document.getElementById("formMessage");

// ======================================
// IMAGE PREVIEW
// ======================================

imageInput.addEventListener("change", function () {
    const file = this.files[0];

    if (!file) {
        imagePreview.style.display = "none";
        imagePreview.removeAttribute("src");
        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        alert("Please select a JPG, PNG or WEBP image.");
        this.value = "";
        imagePreview.style.display = "none";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("Image size must be less than 5 MB.");
        this.value = "";
        imagePreview.style.display = "none";
        return;
    }

    imagePreview.src = URL.createObjectURL(file);
    imagePreview.style.display = "block";
});

// ======================================
// SUBMIT ITEM WITH IMAGE
// ======================================

form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
        formMessage.textContent =
            "Please log in before reporting an item.";

        formMessage.style.color = "red";
        return;
    }

    const formData = new FormData(form);

    try {
        formMessage.textContent = "Submitting your item...";
        formMessage.style.color = "#704B39";

        const response = await fetch(`${API_URL}/items`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to submit item.");
        }

        formMessage.textContent =
            "Item reported successfully!";

        formMessage.style.color = "green";

        form.reset();
        imagePreview.style.display = "none";
        imagePreview.removeAttribute("src");

    } catch (error) {
        console.error("Submission error:", error);

        formMessage.textContent = error.message;
        formMessage.style.color = "red";
    }
});

