(() => {
  "use strict";

  const STORAGE_KEY = "flybotiot-wishlist-v1";
  const CART_STORAGE_KEY = "flybotiot-cart-v1";
  const dialog = document.querySelector("#wishlist-dialog");
  const cartDialog = document.querySelector("#cart-dialog");
  const itemsContainer = document.querySelector(".wishlist-items");
  const cartItemsContainer = document.querySelector(".cart-items");
  const emptyState = document.querySelector(".wishlist-empty");
  const cartEmptyState = document.querySelector(".cart-empty");
  const countBadge = document.querySelector(".wishlist-count");
  const cartCountBadge = document.querySelector(".cart-count");
  const modalCount = document.querySelector(".wishlist-modal-count");
  const cartModalCount = document.querySelector(".cart-modal-count");
  const cartSubtotal = document.querySelector(".cart-subtotal");
  const clearButton = document.querySelector(".wishlist-clear");
  const cartClearButton = document.querySelector(".cart-clear");
  const productGrid = document.querySelector("#product-grid");
  const arrivalGrid = document.querySelector("#arrival-grid");
  const wishlist = new Map();
  const cart = new Map();
  const productCatalog = new Map();

  if (
    !dialog ||
    !cartDialog ||
    !itemsContainer ||
    !cartItemsContainer ||
    !countBadge ||
    !cartCountBadge ||
    !modalCount ||
    !cartModalCount ||
    !productGrid ||
    !arrivalGrid
  )
    return;

  function readSavedItems() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function readSavedCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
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

  function saveCart() {
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify([...cart.values()]),
      );
    } catch {
      // The cart remains usable for this page view if storage is unavailable.
    }
  }

  function makeElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function formatPrice(amount) {
    return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
  }

  function makeIcon(symbol) {
    const icon = document.createElement("i");
    const iconName =
      symbol === "icon-heart" ? "heart" : symbol.replace("icon-", "");
    icon.className = `bi bi-${iconName}`;
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }

  function renderProductCard(product) {
    const card = makeElement("article", "product-card");
    card.dataset.productId = product.id;

    const media = makeElement("div", "product-media");
    const image = makeElement("img");
    image.src = product.image;
    image.alt = product.alt || product.name;
    image.loading = "lazy";
    media.append(image);

    const discount =
      product.originalPrice > product.price
        ? Math.round((1 - product.price / product.originalPrice) * 100)
        : 0;
    if (discount > 0)
      media.append(makeElement("span", "sale-badge", `-${discount}%`));

    const wishlistButton = makeElement("button", "wishlist");
    wishlistButton.type = "button";
    wishlistButton.setAttribute(
      "aria-label",
      `Add ${product.name} to wishlist`,
    );
    wishlistButton.setAttribute("aria-pressed", "false");
    wishlistButton.append(makeIcon("icon-heart"));
    media.append(
      wishlistButton,
      makeElement("span", "product-quick", product.badge || "MAKER PICK"),
    );

    const details = makeElement("div", "product-details");
    details.append(
      makeElement("div", "product-category-label", product.category),
    );
    details.append(makeElement("h3", "", product.name));
    details.append(
      makeElement("p", "product-description", product.description),
    );

    const rating = makeElement("div", "rating");
    const stars = makeElement("span", "stars", "★★★★★");
    stars.setAttribute("aria-label", `${product.rating} out of 5 stars`);
    const ratingValue = makeElement("span", "", `${product.rating} `);
    ratingValue.append(makeElement("i", "", `(${product.reviews})`));
    rating.append(stars, ratingValue);
    details.append(rating);

    const buyRow = makeElement("div", "product-buy-row");
    const price = makeElement("div", "price");
    if (product.originalPrice > product.price) {
      price.append(makeElement("del", "", formatPrice(product.originalPrice)));
    }
    price.append(makeElement("strong", "", formatPrice(product.price)));
    const addButton = makeElement("button", "add-button", "+");
    addButton.type = "button";
    addButton.setAttribute("aria-label", `Add ${product.name} to cart`);
    buyRow.append(price, addButton);
    details.append(buyRow);
    card.append(media, details);
    return card;
  }

  function renderArrivalCard(product, index) {
    const card = makeElement("article", "arrival-card");
    const media = makeElement("div", "arrival-image");
    const image = makeElement("img");
    image.src = product.image;
    image.alt = product.alt || product.name;
    image.loading = "lazy";
    media.append(image, makeElement("span", "new-badge", "NEW DROP"));
    media.append(
      makeElement(
        "span",
        "arrival-code",
        `FB / ${String(index + 1).padStart(2, "0")}`,
      ),
    );

    const info = makeElement("div", "arrival-info");
    const copy = makeElement("div");
    copy.append(
      makeElement("span", "product-category-label", product.category),
    );
    copy.append(makeElement("h3", "", product.name));
    copy.append(makeElement("p", "", product.description));
    const price = makeElement("strong", "", formatPrice(product.price));
    if (product.originalPrice > product.price)
      price.append(makeElement("del", "", formatPrice(product.originalPrice)));
    info.append(copy, price);

    const link = makeElement("a", "arrival-link", "Explore product");
    link.href = "#featured";
    link.setAttribute("aria-label", `Explore ${product.name}`);
    link.append(makeElement("span", "", "↗"));
    card.append(media, info, link);
    return card;
  }

  function renderCatalog(products) {
    productCatalog.clear();
    products.forEach((product) => productCatalog.set(product.id, product));
    const featuredProducts = products.filter(
      (product) => product.featured !== false,
    );
    const newProducts = products.filter((product) => product.isNew === true);
    productGrid.replaceChildren(...featuredProducts.map(renderProductCard));
    arrivalGrid.replaceChildren(...newProducts.map(renderArrivalCard));
    syncProductButtons();
  }

  async function loadCatalog() {
    try {
      const response = await fetch("product_data.json", { cache: "no-store" });
      if (!response.ok)
        throw new Error(`Catalog request failed (${response.status})`);

      const products = await response.json();
      if (!Array.isArray(products))
        throw new Error("The product catalog must be a JSON array.");

      const validProducts = products.filter(
        (product) =>
          product &&
          typeof product.id === "string" &&
          typeof product.name === "string" &&
          typeof product.image === "string" &&
          Number.isFinite(product.price) &&
          Number.isFinite(product.originalPrice),
      );
      if (validProducts.length === 0)
        throw new Error("No valid products were found in the catalog.");

      // Migrate saved entries created by the earlier name-keyed wishlist.
      validProducts.forEach((product) => {
        if (wishlist.has(product.name) && !wishlist.has(product.id)) {
          const savedItem = wishlist.get(product.name);
          wishlist.delete(product.name);
          wishlist.set(product.id, { ...savedItem, id: product.id });
        }
      });

      renderCatalog(validProducts);
      saveItems();
      renderWishlist();
    } catch (error) {
      console.error("Unable to load FlyBotIot products:", error);
      productGrid.replaceChildren(
        makeElement(
          "p",
          "catalog-status catalog-error",
          "Products could not be loaded. Run this site with a local web server and check product_data.json.",
        ),
      );
      arrivalGrid.replaceChildren(
        makeElement(
          "p",
          "catalog-status catalog-error",
          "New arrivals are unavailable until the catalog loads.",
        ),
      );
    }
  }

  function syncProductButtons() {
    document.querySelectorAll(".product-card").forEach((card) => {
      const productId = card.dataset.productId;
      const name = card
        .querySelector(".product-details h3")
        ?.textContent.trim();
      const button = card.querySelector(".wishlist");
      if (!productId || !name || !button) return;

      const saved = wishlist.has(productId);
      button.classList.toggle("is-saved", saved);
      const icon = button.querySelector("i");
      if (icon) icon.className = `bi ${saved ? "bi-heart-fill" : "bi-heart"}`;
      button.setAttribute("aria-pressed", String(saved));
      button.setAttribute(
        "aria-label",
        `${saved ? "Remove" : "Add"} ${name} ${saved ? "from" : "to"} wishlist`,
      );
    });
  }

  function renderWishlist() {
    const savedItems = [...wishlist.values()];
    const isEmpty = savedItems.length === 0;

    countBadge.textContent = String(savedItems.length);
    countBadge.setAttribute(
      "aria-label",
      `${savedItems.length} saved ${savedItems.length === 1 ? "item" : "items"}`,
    );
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
      removeButton.setAttribute(
        "aria-label",
        `Remove ${item.name} from wishlist`,
      );
      removeButton.textContent = "×";
      row.append(image, copy, removeButton);
      itemsContainer.append(row);
    });

    syncProductButtons();
  }

  function renderCart() {
    const cartItems = [...cart.values()];
    const itemCount = cartItems.reduce(
      (total, item) => total + item.quantity,
      0,
    );
    const subtotal = cartItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0,
    );
    const isEmpty = cartItems.length === 0;

    cartCountBadge.textContent = String(itemCount);
    cartCountBadge.setAttribute(
      "aria-label",
      `${itemCount} ${itemCount === 1 ? "item" : "items"} in cart`,
    );
    cartModalCount.textContent = `(${itemCount})`;
    cartDialog.setAttribute(
      "aria-label",
      `Shopping cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`,
    );
    cartDialog.classList.toggle("has-items", !isEmpty);
    cartItemsContainer.replaceChildren();
    cartEmptyState.classList.toggle("is-visible", isEmpty);
    cartClearButton.hidden = isEmpty;
    cartSubtotal.textContent = formatPrice(subtotal);

    cartItems.forEach((item) => {
      const row = makeElement("article", "cart-item");
      row.dataset.cartId = item.id;

      const image = makeElement("img");
      image.src = item.image;
      image.alt = item.alt || item.name;
      image.loading = "lazy";

      const copy = makeElement("div", "cart-item-copy");
      copy.append(
        makeElement(
          "span",
          "wishlist-item-category",
          item.category || "HARDWARE",
        ),
      );
      copy.append(makeElement("h3", "", item.name));
      copy.append(
        makeElement(
          "span",
          "cart-unit-price",
          `${formatPrice(item.price)} each`,
        ),
      );

      const controls = makeElement("div", "cart-item-controls");
      const quantity = makeElement("div", "cart-quantity");
      const decrease = makeElement("button", "cart-quantity-button", "−");
      decrease.type = "button";
      decrease.dataset.cartAction = "decrease";
      decrease.setAttribute("aria-label", `Decrease ${item.name} quantity`);
      decrease.disabled = item.quantity <= 1;
      const quantityValue = makeElement(
        "span",
        "cart-quantity-value",
        String(item.quantity),
      );
      const increase = makeElement("button", "cart-quantity-button", "+");
      increase.type = "button";
      increase.dataset.cartAction = "increase";
      increase.setAttribute("aria-label", `Increase ${item.name} quantity`);
      quantity.append(decrease, quantityValue, increase);

      const lineTotal = makeElement(
        "strong",
        "cart-line-total",
        formatPrice(item.price * item.quantity),
      );
      const remove = makeElement("button", "wishlist-remove cart-remove", "×");
      remove.type = "button";
      remove.dataset.cartAction = "remove";
      remove.setAttribute("aria-label", `Remove ${item.name} from cart`);
      controls.append(quantity, lineTotal, remove);
      row.append(image, copy, controls);
      cartItemsContainer.append(row);
    });
  }

  function addProductToCart(productId) {
    const product = productCatalog.get(productId);
    if (!product) return;

    const current = cart.get(productId);
    cart.set(productId, {
      ...product,
      quantity: current ? current.quantity + 1 : 1,
    });
    saveCart();
    renderCart();
    if (!cartDialog.open) cartDialog.showModal();
  }

  function openDialog() {
    if (!dialog.open) dialog.showModal();
  }

  document
    .querySelector(".wishlist-trigger")
    ?.addEventListener("click", openDialog);
  document
    .querySelector(".wishlist-close")
    ?.addEventListener("click", () => dialog.close());
  document.querySelector(".wishlist-browse")?.addEventListener("click", () => {
    dialog.close();
    document.querySelector("#featured")?.scrollIntoView({ behavior: "smooth" });
  });
  document.querySelector(".cart-trigger")?.addEventListener("click", () => {
    if (!cartDialog.open) cartDialog.showModal();
  });
  document
    .querySelector(".cart-close")
    ?.addEventListener("click", () => cartDialog.close());
  document.querySelector(".cart-browse")?.addEventListener("click", () => {
    cartDialog.close();
    document.querySelector("#featured")?.scrollIntoView({ behavior: "smooth" });
  });

  productGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".wishlist");
    const addButton = event.target.closest(".add-button");
    const card = (button || addButton)?.closest(".product-card");
    const productId = card?.dataset.productId;
    if (addButton && productId) {
      addProductToCart(productId);
      return;
    }
    const name = card?.querySelector(".product-details h3")?.textContent.trim();
    const image = card?.querySelector(".product-media img");
    if (!button || !productId || !name || !image) return;

    if (wishlist.has(productId)) {
      wishlist.delete(productId);
    } else {
      wishlist.set(productId, {
        id: productId,
        name,
        category:
          card.querySelector(".product-category-label")?.textContent.trim() ||
          "HARDWARE",
        price: card.querySelector(".price strong")?.textContent.trim() || "",
        image: image.currentSrc || image.src,
        alt: image.alt || name,
      });
    }

    saveItems();
    renderWishlist();
    openDialog();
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

  cartItemsContainer.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-cart-action]");
    const row = actionButton?.closest(".cart-item");
    const item = row ? cart.get(row.dataset.cartId) : null;
    if (!actionButton || !item) return;

    switch (actionButton.dataset.cartAction) {
      case "increase":
        item.quantity += 1;
        break;
      case "decrease":
        if (item.quantity > 1) item.quantity -= 1;
        break;
      case "remove":
        cart.delete(item.id);
        break;
      default:
        return;
    }

    saveCart();
    renderCart();
  });

  cartClearButton.addEventListener("click", () => {
    cart.clear();
    saveCart();
    renderCart();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  cartDialog.addEventListener("click", (event) => {
    if (event.target === cartDialog) cartDialog.close();
  });

  readSavedItems().forEach((item) => {
    if (item && typeof item.id === "string" && typeof item.name === "string")
      wishlist.set(item.id, item);
  });
  renderWishlist();
  readSavedCart().forEach((item) => {
    if (
      item &&
      typeof item.id === "string" &&
      Number.isFinite(item.price) &&
      Number.isFinite(item.quantity) &&
      item.quantity > 0
    ) {
      cart.set(item.id, item);
    }
  });
  renderCart();
  loadCatalog();
})();
