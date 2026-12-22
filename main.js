(() => {
	"use strict";

	const STORAGE_KEY = "flybotiot-wishlist-v1";
	const dialog = document.querySelector("#wishlist-dialog");
	const itemsContainer = document.querySelector(".wishlist-items");
	const emptyState = document.querySelector(".wishlist-empty");
	const countBadge = document.querySelector(".wishlist-count");
	const modalCount = document.querySelector(".wishlist-modal-count");
	const clearButton = document.querySelector(".wishlist-clear");
	const wishlist = new Map();

	if (!dialog || !itemsContainer || !countBadge || !modalCount) return;

	function readSavedItems() {
		try {
			const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
			return Array.isArray(saved) ? saved : [];
		} catch {
			return [];
		}
	}

	function saveItems() {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify([...wishlist.values()]));
		} catch {
			// The wishlist remains usable for this page view if storage is unavailable.
		}
	}

	function syncProductButtons() {
		document.querySelectorAll(".product-card").forEach((card) => {
			const name = card.querySelector(".product-details h3")?.textContent.trim();
			const button = card.querySelector(".wishlist");
			if (!name || !button) return;

			const saved = wishlist.has(name);
			button.classList.toggle("is-saved", saved);
			button.setAttribute("aria-pressed", String(saved));
			button.setAttribute("aria-label", `${saved ? "Remove" : "Add"} ${name} ${saved ? "from" : "to"} wishlist`);
		});
	}

	function renderWishlist() {
		const savedItems = [...wishlist.values()];
		const isEmpty = savedItems.length === 0;

		countBadge.textContent = String(savedItems.length);
		countBadge.setAttribute("aria-label", `${savedItems.length} saved ${savedItems.length === 1 ? "item" : "items"}`);
		modalCount.textContent = `(${savedItems.length})`;
		itemsContainer.replaceChildren();
		emptyState.classList.toggle("is-visible", isEmpty);
		clearButton.hidden = isEmpty;

		savedItems.forEach((item) => {
			const row = document.createElement("article");
			row.className = "wishlist-item";

			const image = document.createElement("img");
			image.src = item.image;
			image.alt = item.alt;
			image.loading = "lazy";

			const copy = document.createElement("div");
			copy.className = "wishlist-item-copy";
			const category = document.createElement("span");
			category.className = "wishlist-item-category";
			category.textContent = item.category;
			const name = document.createElement("h3");
			name.textContent = item.name;
			const price = document.createElement("span");
			price.className = "wishlist-item-price";
			price.textContent = item.price;
			copy.append(category, name, price);

			const removeButton = document.createElement("button");
			removeButton.type = "button";
			removeButton.className = "wishlist-remove";
			removeButton.dataset.removeWishlistItem = item.id;
			removeButton.setAttribute("aria-label", `Remove ${item.name} from wishlist`);
			removeButton.textContent = "×";
			row.append(image, copy, removeButton);
			itemsContainer.append(row);
		});

		syncProductButtons();
	}

	function openDialog() {
		if (!dialog.open) dialog.showModal();
	}

	document.querySelector(".wishlist-trigger")?.addEventListener("click", openDialog);
	document.querySelector(".wishlist-close")?.addEventListener("click", () => dialog.close());
	document.querySelector(".wishlist-browse")?.addEventListener("click", () => {
		dialog.close();
		document.querySelector("#featured")?.scrollIntoView({ behavior: "smooth" });
	});

	document.querySelectorAll(".product-card").forEach((card) => {
		const button = card.querySelector(".wishlist");
		if (!button) return;

		button.addEventListener("click", () => {
			const name = card.querySelector(".product-details h3")?.textContent.trim();
			const image = card.querySelector(".product-media img");
			if (!name || !image) return;

			if (wishlist.has(name)) {
				wishlist.delete(name);
			} else {
				wishlist.set(name, {
					id: name,
					name,
					category: card.querySelector(".product-category-label")?.textContent.trim() || "HARDWARE",
					price: card.querySelector(".price strong")?.textContent.trim() || "",
					image: image.currentSrc || image.src,
					alt: image.alt || name
				});
			}

			saveItems();
			renderWishlist();
			openDialog();
		});
	});

	itemsContainer.addEventListener("click", (event) => {
		const removeButton = event.target.closest("[data-remove-wishlist-item]");
		if (!removeButton) return;
		wishlist.delete(removeButton.dataset.removeWishlistItem);
		saveItems();
		renderWishlist();
	});

	clearButton.addEventListener("click", () => {
		wishlist.clear();
		saveItems();
		renderWishlist();
	});

	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) dialog.close();
	});

	readSavedItems().forEach((item) => {
		if (item && typeof item.id === "string" && typeof item.name === "string") wishlist.set(item.id, item);
	});
	renderWishlist();
})();
