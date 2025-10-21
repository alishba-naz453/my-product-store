let products = [];
let filteredProducts = [];
let cart = [];

// Page Navigation
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
}

// Initialize on Load
document.addEventListener('DOMContentLoaded', function() {
    const currentUser = localStorage.getItem('currentUser');
    if (currentUser) {
        showPage('productsPage');
        loadProducts();
    } else {
        showPage('signupPage'); // Default to signup page
    }
    loadTheme();
    setupEventListeners(); // Attach listeners once
});

// LocalStorage Helpers
function getUsers() {
    return JSON.parse(localStorage.getItem('users')) || [];
}

function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

// Sign Up Logic
document.getElementById('signupForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const errorEl = document.getElementById('signupError');
    const successEl = document.getElementById('signupSuccess');

    // Reset messages
    errorEl.style.display = 'none';
    successEl.style.display = 'none';

    // Validation
    if (password !== confirmPassword) {
        errorEl.textContent = 'Passwords do not match!';
        errorEl.style.display = 'block';
        return;
    }

    if (password.length < 6) {
        errorEl.textContent = 'Password must be at least 6 characters!';
        errorEl.style.display = 'block';
        return;
    }

    if (!email.includes('@')) {
        errorEl.textContent = 'Please enter a valid email!';
        errorEl.style.display = 'block';
        return;
    }

    const users = getUsers();
    if (users.find(user => user.email === email)) {
        errorEl.textContent = 'Email already exists! Please use a different one.';
        errorEl.style.display = 'block';
        return;
    }

    // Save user
    users.push({ email, password });
    saveUsers(users);
    successEl.textContent = 'Sign up successful! Redirecting to Sign In...';
    successEl.style.display = 'block';

    // Clear form
    document.getElementById('signupForm').reset();

    // Redirect after delay
    setTimeout(() => showPage('signinPage'), 2000);
});

// Sign In Logic
document.getElementById('signinForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('signinEmail').value.trim();
    const password = document.getElementById('signinPassword').value;
    const errorEl = document.getElementById('signinError');

    // Reset message
    errorEl.style.display = 'none';

    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        localStorage.setItem('currentUser', JSON.stringify(user));
        // Clear form
        document.getElementById('signinForm').reset();
        showPage('productsPage');
        loadProducts();
    } else {
        errorEl.textContent = 'Invalid email or password! Please try again.';
        errorEl.style.display = 'block';
    }
});

// Product Fetch and Display
async function loadProducts() {
    const loadingEl = document.getElementById('loading');
    const gridEl = document.getElementById('productsGrid');
    
    loadingEl.style.display = 'block';
    gridEl.innerHTML = '';

    try {
        const response = await fetch('https://fakestoreapi.com/products');
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        products = await response.json();
        filteredProducts = [...products];

        // Populate category filter dynamically
        const categories = [...new Set(products.map(p => p.category.trim()))].sort();
        const categorySelect = document.getElementById('categoryFilter');
        if (categorySelect) {
            categorySelect.innerHTML = '<option value="">All Categories</option>';
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.toLowerCase().trim();
                option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
                categorySelect.appendChild(option);
            });
        }

        // Display initial products
        displayProducts(filteredProducts);
    } catch (error) {
        console.error('Error fetching products:', error);
        gridEl.innerHTML = '<p style="text-align: center; color: var(--error-color); font-size: 18px;">Error loading products. Please check your internet connection and try again. (Debug: Open console for details)</p>';
    } finally {
        loadingEl.style.display = 'none';
    }
}

// Display Products
function displayProducts(prods) {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = '';

    if (prods.length === 0) {
        grid.innerHTML = '<p class="no-products">No products found matching your filters. Try "All Categories" or adjust search.</p>';
        return;
    }

    prods.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';

        // Safe rating handling
        const rating = product.rating || { rate: 0, count: 0 };
        const fullStars = Math.floor(rating.rate);
        let starsHtml = '';
        for (let i = 0; i < 5; i++) {
            starsHtml += i < fullStars ? '⭐' : '☆';
        }
        const ratingText = rating.rate > 0 ? ` (${rating.rate.toFixed(1)}/5 - ${rating.count} reviews)` : ' No rating';

        card.innerHTML = `
            <img src="${product.image}" alt="${product.title}" class="product-image" 
                 onerror="this.src='https://via.placeholder.com/280x220?text=No+Image&color=ddd&textColor=666'">
            <div class="product-info">
                <div class="product-title">${product.title}</div>
                <div class="product-price">$${product.price.toFixed(2)}</div>
                <div class="product-category">${product.category}</div>
                <div class="rating">
                    <span class="stars">${starsHtml}</span>
                    <span style="font-size: 12px; color: var(--secondary-color);">${ratingText}</span>
                </div>
                <button onclick="addToCart(${product.id})">Add to Cart</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Add to Cart Function
function addToCart(productId) {
    const product = products.find(item => item.id === productId);
    if (!product) {
        alert('Product not found!');
        return;
    }

    const existingProduct = cart.find(item => item.id === product.id);
    if (existingProduct) {
        existingProduct.quantity += 1; // Increase quantity if already in cart
    } else {
        cart.push({ ...product, quantity: 1 }); // Add new product to cart
    }
    alert(`${product.title} has been added to your cart!`);
}

// View Cart Function
function viewCart() {
    showPage('cartPage');
    displayCartItems();
}

// Display Cart Items
function displayCartItems() {
    const cartItemsContainer = document.getElementById('cartItems');
    const cartTotalContainer = document.getElementById('cartTotal');
    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p>Your cart is empty.</p>';
        cartTotalContainer.innerHTML = '';
        return;
    }

    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        cartItemsContainer.innerHTML += `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.title}">
                <div>${item.title} (x${item.quantity}) - $${itemTotal.toFixed(2)}</div>
            </div>
        `;
    });

    cartTotalContainer.innerHTML = `Total: $${total.toFixed(2)}`;
}

// Place Order Function
function placeOrder() {
    if (cart.length === 0) {
        alert('Your cart is empty. Add items to your cart before placing an order.');
        return;
    }
    alert('Your order has been placed successfully!');
    cart = []; // Clear the cart after placing the order
    showPage('productsPage'); // Redirect to products page
}

// Filter Logic
function setupEventListeners() {
    const categoryFilter = document.getElementById('categoryFilter');
    const priceFilter = document.getElementById('priceFilter');
    const searchInput = document.getElementById('searchInput');

    if (categoryFilter) categoryFilter.addEventListener('change', applyFilters);
    if (priceFilter) priceFilter.addEventListener('change', applyFilters);
    if (searchInput) {
        searchInput.addEventListener('input', applyFilters);
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                applyFilters();
            }
        });
    }
}

function applyFilters() {
    const category = document.getElementById('categoryFilter')?.value || '';
    const maxPrice = parseFloat(document.getElementById('priceFilter')?.value) || Infinity;
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase().trim() || '';

    filteredProducts = products.filter(product => {
        const matchesCategory = !category || product.category.trim().toLowerCase() === category.trim().toLowerCase();
        const matchesPrice = product.price <= maxPrice;
        const description = product.description || '';
        const matchesSearch = !searchTerm || 
            product.title.toLowerCase().includes(searchTerm) || 
            description.toLowerCase().includes(searchTerm);

        return matchesCategory && matchesPrice && matchesSearch;
    });

    displayProducts(filteredProducts);
}

// Logout Function 
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentUser');
        // Clear filters
        document.getElementById('categoryFilter').value = '';
        document.getElementById('priceFilter').value = '';
        document.getElementById('searchInput').value = '';
        showPage('signinPage');
    }
}

// Dark Mode Toggle 
function toggleTheme() {
    const body = document.body;
    const currentTheme = body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    body.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);

    // Update button text and icon dynamically
    const toggleBtn = document.querySelector('.theme-toggle');
    if (toggleBtn) {
        if (newTheme === 'dark') {
            toggleBtn.innerHTML = '☀️ Light Mode';
        } else {
            toggleBtn.innerHTML = '🌙 Dark Mode';
        }
    }
}

// Load Saved Theme 
function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.body.setAttribute('data-theme', savedTheme);

    // Update button text/icon on load
    const toggleBtn = document.querySelector('.theme-toggle');
    if (toggleBtn) {
        if (savedTheme === 'dark') {
            toggleBtn.innerHTML = '☀️ Light Mode';
        } else {
            toggleBtn.innerHTML = '🌙 Dark Mode';
        }
    }
}

// Handle browser back/forward
window.addEventListener('popstate', function() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        showPage('signupPage');
    }
});