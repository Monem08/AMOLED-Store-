// State
let cart = [];
let wishlist = [];
let currency = 'BDT';
let exchangeRate = 0.0092;
let product = {};
let landing = {};
let promo = {};
const db = window.db;
const auth = window.auth;
const googleProvider = window.googleProvider;

// Init
document.addEventListener('DOMContentLoaded', () => {
    loadCart();
    loadWishlist();
    loadData();
    setupEvents();
    setupSocialProof();
    setupAuth();
});

// Auth
function setupAuth() {
    let isLogin = true;
    const authBtn = document.getElementById('authBtn');
    const toggleAuth = document.getElementById('toggleAuth');
    const authTitle = document.getElementById('authTitle');

    toggleAuth.onclick = () => {
        isLogin = !isLogin;
        authTitle.textContent = isLogin ? 'Login' : 'Signup';
        authBtn.textContent = isLogin ? 'Login' : 'Signup';
        toggleAuth.textContent = isLogin ? 'Need an account? Signup' : 'Have an account? Login';
    };

    authBtn.onclick = () => {
        const email = document.getElementById('authEmail').value;
        const password = document.getElementById('authPassword').value;
        if (isLogin) {
            auth.signInWithEmailAndPassword(email, password).catch(e => showToast(e.message, 'error'));
        } else {
            auth.createUserWithEmailAndPassword(email, password).catch(e => showToast(e.message, 'error'));
        }
    };

    document.getElementById('googleAuthBtn').onclick = () => {
        auth.signInWithPopup(googleProvider).catch(e => showToast(e.message, 'error'));
    };

    document.getElementById('logoutBtn').onclick = () => {
        auth.signOut();
    };

    auth.onAuthStateChanged(user => {
        if (user) {
            document.getElementById('userEmail').textContent = user.email;
            document.getElementById('profileEmail').textContent = user.email;
            document.getElementById('profileName').textContent = user.displayName || 'User';
            showPage('home');
            loadOrderHistory(user.uid);
        } else {
            showPage('auth');
        }
    });
}

function showPage(pageId) {
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    const navItem = document.querySelector(`[data-page="${pageId}"]`);
    if (navItem) navItem.classList.add('active');
    
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId + 'Page').classList.add('active');
    if (pageId === 'cart') updateCartDisplay();
}

async function loadOrderHistory(uid) {
    const snap = await db.ref('orders').orderByChild('uid').equalTo(uid).once('value');
    const orders = snap.val() || {};
    const container = document.getElementById('orderHistory');
    container.innerHTML = Object.values(orders).map(o => `
        <div style="background: var(--bg-card); padding: 15px; border-radius: 12px; margin-bottom: 10px;">
            <div>Order: ${o.orderId}</div>
            <div>Total: ৳${o.total}</div>
            <div>Status: ${o.status}</div>
        </div>
    `).join('');
}

// Load data
async function loadData() {
    showLoading(true);
    try {
        const [productSnap, landingSnap, promoSnap, flashSnap] = await Promise.all([
            db.ref('store/product').once('value'),
            db.ref('store/landing').once('value'),
            db.ref('store/promo').once('value'),
            db.ref('store/flashDeal').once('value')
        ]);

        product = productSnap.val() || {};
        landing = landingSnap.val() || {};
        promo = promoSnap.val() || {};
        const flash = flashSnap.val();

        displayProduct();
        displayLanding();
        if (flash && flash.countdownEnd) startCountdown(flash.countdownEnd, flash.bannerText);
    } catch (e) {
        console.error(e);
    }
    showLoading(false);
}

// Display product
function displayProduct() {
    const gallery = document.getElementById('gallery');
    gallery.innerHTML = '';
    (product.images || []).forEach(img => {
        const div = document.createElement('div');
        div.className = 'gallery-img';
        div.innerHTML = `<img src="${img}">`;
        div.onclick = () => zoomImage(img);
        gallery.appendChild(div);
    });

    const badges = document.getElementById('badges');
    badges.innerHTML = '';
    if (product.badges) {
        if (product.badges.new) badges.innerHTML += '<span class="badge-new">NEW</span>';
        if (product.badges.hot) badges.innerHTML += '<span class="badge-hot">HOT</span>';
        if (product.badges.sale) badges.innerHTML += '<span class="badge-sale">SALE</span>';
    }

    document.getElementById('productName').textContent = product.name || '';
    document.getElementById('productTagline').textContent = product.tagline || '';

    const rating = product.rating || 4.5;
    const reviews = product.reviewCount || 0;
    const stars = document.getElementById('stars');
    stars.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
        const icon = i <= Math.floor(rating) ? 'fas fa-star' : 
                    i - rating < 1 ? 'fas fa-star-half-alt' : 'far fa-star';
        stars.innerHTML += `<i class="${icon}"></i>`;
    }
    document.getElementById('ratingText').textContent = `${rating} (${reviews} reviews)`;

    updatePrice();

    if (product.inStock !== false) {
        const stock = Math.floor(Math.random() * 10) + 3;
        const sold = Math.floor(Math.random() * 500) + 100;
        document.getElementById('stockCount').textContent = stock;
        document.getElementById('stockSold').textContent = sold + ' sold';
        document.getElementById('stockFill').style.width = (stock / 20 * 100) + '%';
        document.getElementById('stockIndicator').style.display = 'block';
    }

    updateWishlistBtn();
}

// Update price
function updatePrice() {
    const price = product.price || 0;
    const compare = product.comparePrice;
    const display = currency === 'BDT' ? price : price * exchangeRate;
    const displayCompare = compare ? (currency === 'BDT' ? compare : compare * exchangeRate) : null;
    const symbol = currency === 'BDT' ? '৳' : '$';

    document.getElementById('currentPrice').textContent = symbol + display.toFixed(2);

    if (displayCompare && displayCompare > display) {
        document.getElementById('oldPrice').textContent = symbol + displayCompare.toFixed(2);
        document.getElementById('oldPrice').style.display = 'inline';
        const discount = Math.round((displayCompare - display) / displayCompare * 100);
        document.getElementById('discountBadge').textContent = discount + '% OFF';
        document.getElementById('discountBadge').style.display = 'inline-block';
    } else {
        document.getElementById('oldPrice').style.display = 'none';
        document.getElementById('discountBadge').style.display = 'none';
    }
}

// Display landing
function displayLanding() {
    document.getElementById('heroTitle').textContent = landing.heroHeadline || 'Welcome to AMOLED Store';
    document.getElementById('ctaText').textContent = landing.ctaText || 'Shop Now';
    document.getElementById('newsletterText').textContent = landing.newsletter || 'Subscribe for exclusive offers';

    if (landing.whatsapp) {
        document.getElementById('whatsappBtn').href = `https://wa.me/${landing.whatsapp.replace(/[^0-9]/g, '')}`;
        document.getElementById('whatsappBtn').style.display = 'flex';
    }

    const highlights = document.getElementById('highlights');
    highlights.innerHTML = '';
    (landing.highlights || []).forEach(h => {
        highlights.innerHTML += `<div class="highlight"><i class="fas fa-check-circle"></i>${h}</div>`;
    });

    const trust = document.getElementById('trustBadges');
    trust.innerHTML = '';
    const icons = ['fas fa-shield-alt', 'fas fa-truck', 'fas fa-headset', 'fas fa-medal'];
    (landing.trustBadges || []).forEach((t, i) => {
        trust.innerHTML += `<div class="trust-badge"><i class="${icons[i % icons.length]}"></i><div>${t}</div></div>`;
    });

    const testimonials = document.getElementById('testimonials');
    testimonials.innerHTML = '';
    (landing.testimonials || []).forEach(t => {
        const initial = t.name.charAt(0).toUpperCase();
        testimonials.innerHTML += `
            <div class="testimonial">
                <div class="testimonial-header">
                    <div class="testimonial-avatar">${initial}</div>
                    <div>
                        <div style="font-weight: 600;">${t.name}</div>
                        <div class="testimonial-stars">★★★★★</div>
                    </div>
                </div>
                <div class="testimonial-text">${t.text}</div>
            </div>
        `;
    });
}

// Countdown
function startCountdown(end, text) {
    const banner = document.getElementById('countdownBanner');
    function update() {
        const diff = end - Date.now();
        if (diff <= 0) {
            banner.classList.remove('active');
            return;
        }
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        banner.innerHTML = `
            <strong>⚡ ${text || 'Flash Deal!'}</strong>
            <div class="countdown">
                <div class="countdown-item"><div class="countdown-value">${d}</div><div class="countdown-label">Days</div></div>
                <div class="countdown-item"><div class="countdown-value">${h}</div><div class="countdown-label">Hours</div></div>
                <div class="countdown-item"><div class="countdown-value">${m}</div><div class="countdown-label">Mins</div></div>
                <div class="countdown-item"><div class="countdown-value">${s}</div><div class="countdown-label">Secs</div></div>
            </div>
        `;
        banner.classList.add('active');
    }
    update();
    setInterval(update, 1000);
}

// Events
function setupEvents() {
    document.querySelectorAll('.currency-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.currency-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currency = btn.dataset.curr;
            updatePrice();
            updateCartDisplay();
        };
    });

    document.querySelectorAll('.nav-item').forEach(item => {
        item.onclick = () => {
            showPage(item.dataset.page);
        };
    });

    document.getElementById('cartBtn').onclick = () => showPage('cart');

    document.getElementById('addToCartBtn').onclick = addToCart;
    document.getElementById('wishlistBtn').onclick = toggleWishlist;
    document.getElementById('shareBtn').onclick = shareProduct;
    document.getElementById('detailsBtn').onclick = showDetails;
    document.getElementById('ctaBtn').onclick = () => {
        document.querySelector('.product-info').scrollIntoView({ behavior: 'smooth' });
    };

    document.getElementById('newsletterForm').onsubmit = (e) => {
        e.preventDefault();
        showToast('Thank you for subscribing!');
        e.target.reset();
    };

    document.getElementById('checkoutForm').onsubmit = handleCheckout;

    document.querySelectorAll('.payment-method').forEach(m => {
        m.onclick = () => {
            document.querySelectorAll('.payment-method').forEach(x => x.classList.remove('selected'));
            m.classList.add('selected');
        };
    });
}

// Cart
function loadCart() {
    const saved = localStorage.getItem('cart');
    if (saved) cart = JSON.parse(saved);
    updateCartBadge();
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
}

function updateCartBadge() {
    const total = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartBadge').textContent = total;
}

function addToCart() {
    if (!product.name) return;
    const existing = cart.find(i => i.id === 'main');
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id: 'main',
            name: product.name,
            price: product.price,
            image: product.images[0],
            quantity: 1
        });
    }
    saveCart();
    showToast('Added to cart!');
}

function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    saveCart();
    updateCartDisplay();
}

function updateQty(id, change) {
    const item = cart.find(i => i.id === id);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(id);
        } else {
            saveCart();
            updateCartDisplay();
        }
    }
}

function updateCartDisplay() {
    const container = document.getElementById('cartContent');

    if (cart.length === 0) {
        container.innerHTML = `
            <div class="cart-empty">
                <i class="fas fa-shopping-cart"></i>
                <h3>Your cart is empty</h3>
                <p style="color: var(--text-secondary);">Add products to get started!</p>
            </div>
        `;
        return;
    }

    let subtotal = 0;
    let html = '<div class="cart-items">';

    cart.forEach(item => {
        const price = currency === 'BDT' ? item.price : item.price * exchangeRate;
        const symbol = currency === 'BDT' ? '৳' : '$';
        subtotal += item.price * item.quantity;

        html += `
            <div class="cart-item">
                <div class="cart-item-img">
                    <img src="${item.image}">
                </div>
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">${symbol}${price.toFixed(2)}</div>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div class="qty-control">
                            <button class="qty-btn" onclick="updateQty('${item.id}', -1)">
                                <i class="fas fa-minus"></i>
                            </button>
                            <span style="min-width: 30px; text-align: center; font-weight: 600;">${item.quantity}</span>
                            <button class="qty-btn" onclick="updateQty('${item.id}', 1)">
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                        <i class="fas fa-trash remove-item" onclick="removeFromCart('${item.id}')"></i>
                    </div>
                </div>
            </div>
        `;
    });

    html += '</div>';

    let discount = 0;
    const delivery = 60;
    const appliedPromo = localStorage.getItem('appliedPromo');
    if (appliedPromo && promo.code === appliedPromo && promo.active) {
        if (subtotal >= (promo.minCart || 0)) {
            if (promo.type === 'percent') {
                discount = subtotal * (promo.value / 100);
            } else {
                discount = promo.value;
            }
        }
    }

    const total = subtotal - discount + delivery;
    const displaySubtotal = currency === 'BDT' ? subtotal : subtotal * exchangeRate;
    const displayDiscount = currency === 'BDT' ? discount : discount * exchangeRate;
    const displayDelivery = currency === 'BDT' ? delivery : delivery * exchangeRate;
    const displayTotal = currency === 'BDT' ? total : total * exchangeRate;
    const symbol = currency === 'BDT' ? '৳' : '$';

    html += `
        <div class="cart-summary">
            <h3 style="margin-bottom: 15px;">Order Summary</h3>
            <div class="promo-input">
                <input type="text" placeholder="Promo code" id="promoInput" value="${appliedPromo || ''}" style="text-transform: uppercase;">
                <button onclick="applyPromo()">Apply</button>
            </div>
            <div class="summary-row">
                <span>Subtotal</span>
                <span>${symbol}${displaySubtotal.toFixed(2)}</span>
            </div>
            ${discount > 0 ? `
                <div class="summary-row" style="color: var(--success);">
                    <span>Discount</span>
                    <span>-${symbol}${displayDiscount.toFixed(2)}</span>
                </div>
            ` : ''}
            <div class="summary-row">
                <span>Delivery</span>
                <span>${symbol}${displayDelivery.toFixed(2)}</span>
            </div>
            <div class="summary-row">
                <span>Total</span>
                <span style="color: var(--primary);">${symbol}${displayTotal.toFixed(2)}</span>
            </div>
            <button class="btn btn-primary" onclick="openCheckout()" style="width: 100%; margin-top: 20px;">
                <i class="fas fa-credit-card"></i>
                Proceed to Checkout
            </button>
        </div>
    `;

    container.innerHTML = html;
}

function applyPromo() {
    const input = document.getElementById('promoInput').value.trim().toUpperCase();
    if (!input) {
        localStorage.removeItem('appliedPromo');
        updateCartDisplay();
        return;
    }
    if (promo.code === input && promo.active) {
        const subtotal = cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
        if (subtotal >= (promo.minCart || 0)) {
            localStorage.setItem('appliedPromo', input);
            showToast('Promo applied!');
            updateCartDisplay();
        } else {
            showToast(`Minimum ৳${promo.minCart} required`, 'error');
        }
    } else {
        showToast('Invalid promo code', 'error');
    }
}

// Wishlist
function loadWishlist() {
    const saved = localStorage.getItem('wishlist');
    if (saved) wishlist = JSON.parse(saved);
    updateWishlistBtn();
}

function toggleWishlist() {
    const idx = wishlist.indexOf('main');
    if (idx > -1) {
        wishlist.splice(idx, 1);
        showToast('Removed from wishlist');
    } else {
        wishlist.push('main');
        showToast('Added to wishlist!');
    }
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    updateWishlistBtn();
}

function updateWishlistBtn() {
    const btn = document.getElementById('wishlistBtn');
    const inList = wishlist.includes('main');
    if (inList) {
        btn.classList.add('active');
        btn.querySelector('i').className = 'fas fa-heart';
    } else {
        btn.classList.remove('active');
        btn.querySelector('i').className = 'far fa-heart';
    }
}

// Share
function shareProduct() {
    if (navigator.share) {
        navigator.share({
            title: product.name,
            text: product.tagline,
            url: window.location.href
        });
    } else {
        navigator.clipboard.writeText(window.location.href);
        showToast('Link copied!');
    }
}

// Details
function showDetails() {
    document.getElementById('detailsContent').innerHTML = `
        <h3 style="margin-bottom: 15px;">Description</h3>
        <p style="color: var(--text-secondary); line-height: 1.8; margin-bottom: 30px;">
            ${product.description || 'No description.'}
        </p>
        <h3 style="margin-bottom: 15px;">Specifications</h3>
        <div style="background: var(--bg-dark); border-radius: 12px; padding: 15px;">
            ${(product.specs || []).map(s => `
                <div style="padding: 10px 0; border-bottom: 1px solid var(--border);">
                    <i class="fas fa-check" style="color: var(--primary); margin-right: 10px;"></i>${s}
                </div>
            `).join('')}
        </div>
    `;
    document.getElementById('detailsModal').classList.add('active');
}

function closeDetails() {
    document.getElementById('detailsModal').classList.remove('active');
}

// Zoom
function zoomImage(src) {
    document.getElementById('zoomImg').src = src;
    document.getElementById('zoomModal').classList.add('active');
}

function closeZoom() {
    document.getElementById('zoomModal').classList.remove('active');
}

// Checkout
function openCheckout() {
    if (cart.length === 0) {
        showToast('Cart is empty', 'error');
        return;
    }
    document.getElementById('checkoutModal').classList.add('active');
}

function closeCheckout() {
    document.getElementById('checkoutModal').classList.remove('active');
}

async function handleCheckout(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const data = {
        customerName: form.get('name'),
        phone: form.get('phone'),
        address: form.get('address'),
        note: form.get('note'),
        paymentMethod: document.querySelector('.payment-method.selected').dataset.method
    };

    const subtotal = cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    let discount = 0;
    const delivery = 60;
    const appliedPromo = localStorage.getItem('appliedPromo');
    if (appliedPromo && promo.code === appliedPromo && promo.active) {
        if (subtotal >= (promo.minCart || 0)) {
            if (promo.type === 'percent') {
                discount = subtotal * (promo.value / 100);
            } else {
                discount = promo.value;
            }
        }
    }
    const total = subtotal - discount + delivery;
    const orderId = 'ORD-' + Date.now();

    const order = {
        orderId,
        uid: auth.currentUser.uid,
        ...data,
        items: cart,
        subtotal,
        discount,
        delivery,
        total,
        status: 'Pending',
        createdAt: Date.now()
    };

    try {
        showLoading(true);
        await db.ref('orders/' + orderId).set(order);
        cart = [];
        saveCart();
        localStorage.removeItem('appliedPromo');
        closeCheckout();
        document.getElementById('orderIdDisplay').textContent = orderId;
        document.getElementById('successModal').classList.add('active');
        showLoading(false);
    } catch (e) {
        showLoading(false);
        showToast('Order failed', 'error');
    }
}

function closeSuccess() {
    document.getElementById('successModal').classList.remove('active');
    showPage('home');
}

// FAQ
function toggleFaq(el) {
    el.parentElement.classList.toggle('active');
}

// Social proof
function setupSocialProof() {
    const names = ['Sarah Khan', 'Ahmed Ali', 'Fatima Rahman', 'Hassan Mahmud', 'Aisha Sultana'];
    const cities = ['Dhaka', 'Chittagong', 'Sylhet', 'Rajshahi', 'Khulna'];

    function show() {
        const name = names[Math.floor(Math.random() * names.length)];
        const city = cities[Math.floor(Math.random() * cities.length)];
        const mins = Math.floor(Math.random() * 30) + 1;

        const proof = document.getElementById('socialProof');
        proof.innerHTML = `
            <div class="social-proof-avatar"></div>
            <div>
                <div style="font-size: 13px;"><strong>${name}</strong> from ${city} just purchased</div>
                <div style="color: var(--text-secondary); font-size: 11px;">${mins} minutes ago</div>
            </div>
        `;

        proof.classList.add('show');
        setTimeout(() => proof.classList.remove('show'), 5000);
    }

    setInterval(show, 15000);
    setTimeout(show, 3000);
}

// Utils
function showToast(msg, type = 'success') {
    const toast = document.getElementById('toast');
    const icon = toast.querySelector('i');
    toast.className = `toast ${type}`;
    icon.className = type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
    document.getElementById('toastMsg').textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function showLoading(show) {
    document.getElementById('loading').classList.toggle('active', show);
}
