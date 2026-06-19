// Scroll Animation Sequence Engine - Shubham Cold Coffee

const frameCount = 26;
// Pad frame number to match file pattern: ezgif-frame-001.jpg to ezgif-frame-026.jpg
const getFramePath = (index) => {
    const paddedIndex = index.toString().padStart(3, '0');
    return `ezgif-frame-${paddedIndex}.jpg`;
};

const images = [];
let loadedCount = 0;

// Setup asset loading
function preloadAssets() {
    for (let i = 1; i <= frameCount; i++) {
        const img = new Image();
        img.src = getFramePath(i);
        img.onload = () => {
            loadedCount++;
            const progress = Math.round((loadedCount / frameCount) * 100);
            
            // Update loading bar UI elements
            const loaderBar = document.getElementById('loader-bar');
            const loaderText = document.getElementById('loader-text');
            if (loaderBar) loaderBar.style.width = `${progress}%`;
            if (loaderText) loaderText.innerText = `Loading Assets (${progress}%)`;
            
            if (loadedCount === frameCount) {
                // Fade out loader with slight delay for visual smoothness
                setTimeout(() => {
                    const preloader = document.getElementById('preloader');
                    if (preloader) {
                        preloader.classList.add('fade-out');
                    }
                    initScrollAnimation();
                }, 500);
            }
        };
        img.onerror = () => {
            console.error(`Failed to load image: ${getFramePath(i)}`);
            loadedCount++;
            if (loadedCount === frameCount) {
                document.getElementById('preloader').classList.add('fade-out');
                initScrollAnimation();
            }
        };
        images.push(img);
    }
}

function initScrollAnimation() {
    const canvas = document.getElementById('animation-canvas');
    if (!canvas) return;
    
    const context = canvas.getContext('2d');
    const sequenceContainer = document.getElementById('scroll-sequence-container');
    if (!sequenceContainer) return;
    
    // Maintain tracking variable for actual drawn frame
    let lastDrawnIndex = -1;

    // Center and scale the image onto the canvas (mimics background-size: cover)
    function resizeCanvas() {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
        context.scale(dpr, dpr);
        
        // Force redraw on resize
        if (lastDrawnIndex !== -1) {
            drawFrame(lastDrawnIndex);
        }
    }

    function drawFrame(index) {
        if (!images[index]) return;
        const img = images[index];
        
        const canvasWidth = window.innerWidth;
        const canvasHeight = window.innerHeight;
        
        // Avoid using zero dimension to prevent crashes
        const imgWidth = img.naturalWidth || img.width || 1920;
        const imgHeight = img.naturalHeight || img.height || 1080;
        
        const imgRatio = imgWidth / imgHeight;
        const canvasRatio = canvasWidth / canvasHeight;
        
        let drawWidth, drawHeight, x, y;
        
        if (canvasRatio > imgRatio) {
            drawWidth = canvasWidth;
            drawHeight = canvasWidth / imgRatio;
            x = 0;
            y = (canvasHeight - drawHeight) / 2;
        } else {
            drawWidth = canvasHeight * imgRatio;
            drawHeight = canvasHeight;
            x = (canvasWidth - drawWidth) / 2;
            y = 0;
        }
        
        context.clearRect(0, 0, canvasWidth, canvasHeight);
        context.drawImage(img, x, y, drawWidth, drawHeight);
        lastDrawnIndex = index;
    }

    // Scroll interpolation tracking variables
    let targetScrollPercent = 0;
    let currentScrollPercent = 0;

    // Handle scroll calculation relative ONLY to the scroll sequence container
    function handleScroll() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const containerTop = sequenceContainer.offsetTop;
        const containerHeight = sequenceContainer.offsetHeight;
        
        // Calculate scroll bounds within this section
        const scrollRange = containerHeight - window.innerHeight;
        const relativeScroll = scrollTop - containerTop;
        
        // Clamp relative scroll percent to [0, 1]
        let percent = scrollRange <= 0 ? 0 : relativeScroll / scrollRange;
        percent = Math.min(1, Math.max(0, percent));
        
        targetScrollPercent = percent;
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', resizeCanvas, { passive: true });

    // Core Animation loop using requestAnimationFrame
    function updateLoop() {
        // Linear interpolation (damping) to create high-end organic scroll feel
        const delta = targetScrollPercent - currentScrollPercent;
        currentScrollPercent += delta * 0.08;
        
        // Prevent overshoot
        if (Math.abs(delta) < 0.0001) {
            currentScrollPercent = targetScrollPercent;
        }

        // Map scroll percent to frame indices (0 to frameCount - 1)
        const targetFrameFloat = currentScrollPercent * (frameCount - 1);
        const roundedIndex = Math.min(frameCount - 1, Math.max(0, Math.round(targetFrameFloat)));
        
        if (roundedIndex !== lastDrawnIndex) {
            drawFrame(roundedIndex);
        }
        
        requestAnimationFrame(updateLoop);
    }

    // Initialize layout dimensions
    resizeCanvas();
    // Start drawing the first frame immediately
    drawFrame(0);
    // Start animation loop
    requestAnimationFrame(updateLoop);

    // Scroll reveals using IntersectionObserver
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            } else {
                // If it's a story card overlay in the scroll sequence container,
                // let it fade out when scrolling up to allow reverse playback replayability
                if (entry.target.closest('#scroll-sequence-container')) {
                    entry.target.classList.remove('visible');
                }
            }
        });
    }, observerOptions);

    document.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));

    // Smooth marquee pause on mobile touch
    const marquee = document.querySelector('.animate-marquee');
    if (marquee) {
        marquee.addEventListener('touchstart', () => {
            marquee.style.animationPlayState = 'paused';
        });
        marquee.addEventListener('touchend', () => {
            marquee.style.animationPlayState = 'running';
        });
    }
}

// Shopping Cart State & Actions
let cart = [];

// Load cart from localStorage
function loadCart() {
    try {
        const stored = localStorage.getItem('shubham_coffee_cart');
        if (stored) {
            cart = JSON.parse(stored);
        }
    } catch (e) {
        console.error('Failed to load cart', e);
    }
}

// Save cart to localStorage
function saveCart() {
    try {
        localStorage.setItem('shubham_coffee_cart', JSON.stringify(cart));
    } catch (e) {
        console.error('Failed to save cart', e);
    }
}

// Toast Notifications System
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    // Styling classes matching tailwind glassmorphism
    toast.className = `flex items-center gap-3 bg-surface-container-high border border-outline-variant/30 text-on-surface py-3.5 px-5 rounded-2xl shadow-xl transition-all duration-500 translate-x-12 opacity-0 pointer-events-auto max-w-sm`;
    
    let icon = 'check_circle';
    let iconColor = 'text-secondary';
    if (type === 'error') {
        icon = 'error';
        iconColor = 'text-red-400';
    } else if (type === 'info') {
        icon = 'info';
        iconColor = 'text-primary';
    }
    
    toast.innerHTML = `
        <span class="material-symbols-outlined ${iconColor} flex-shrink-0">${icon}</span>
        <p class="font-body-md text-sm text-on-surface-variant flex-grow">${message}</p>
        <button class="text-outline/40 hover:text-primary transition-colors flex items-center justify-center">
            <span class="material-symbols-outlined text-lg">close</span>
        </button>
    `;
    
    // Close button click listener
    toast.querySelector('button').addEventListener('click', () => {
        removeToast(toast);
    });
    
    container.appendChild(toast);
    
    // Animate in next frame
    requestAnimationFrame(() => {
        toast.classList.remove('translate-x-12', 'opacity-0');
    });
    
    // Auto remove after 4 seconds
    const timeout = setTimeout(() => {
        removeToast(toast);
    }, 4000);
    
    toast.dataset.timeoutId = timeout;
}

function removeToast(toast) {
    if (toast.dataset.timeoutId) {
        clearTimeout(parseInt(toast.dataset.timeoutId));
    }
    toast.classList.add('translate-x-12', 'opacity-0');
    setTimeout(() => {
        toast.remove();
    }, 500);
}

// Toggle Cart Drawer
function toggleCart(open = true) {
    const drawer = document.getElementById('cart-drawer');
    const overlay = document.getElementById('cart-overlay');
    const panel = document.getElementById('cart-panel');
    if (!drawer || !overlay || !panel) return;
    
    if (open) {
        drawer.classList.remove('invisible');
        // Force reflow to register animation
        drawer.offsetWidth;
        overlay.classList.remove('opacity-0');
        overlay.classList.add('opacity-100');
        panel.classList.remove('translate-x-full');
        panel.classList.add('translate-x-0');
    } else {
        panel.classList.remove('translate-x-0');
        panel.classList.add('translate-x-full');
        overlay.classList.remove('opacity-100');
        overlay.classList.add('opacity-0');
        setTimeout(() => {
            drawer.classList.add('invisible');
        }, 500);
    }
}

// Update Cart Badge and Render items
function updateCartUI() {
    const container = document.getElementById('cart-items-container');
    const subtotalEl = document.getElementById('cart-subtotal');
    const badgeEl = document.getElementById('cart-badge');
    if (!container || !subtotalEl || !badgeEl) return;
    
    let totalItems = 0;
    let subtotal = 0;
    
    container.innerHTML = '';
    
    if (cart.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-on-surface-variant">
                <span class="material-symbols-outlined text-4xl mb-2 text-outline/40">shopping_cart_off</span>
                <p class="font-body-md">Your cart is currently empty.</p>
            </div>
        `;
        badgeEl.classList.remove('scale-100');
        badgeEl.classList.add('scale-0');
    } else {
        cart.forEach((item, index) => {
            totalItems += item.quantity;
            subtotal += item.price * item.quantity;
            
            const itemEl = document.createElement('div');
            itemEl.className = 'flex items-center gap-4 bg-surface p-4 rounded-2xl border border-outline-variant/10';
            itemEl.innerHTML = `
                <img src="${item.image}" alt="${item.name}" class="w-16 h-16 object-cover rounded-xl bg-background border border-outline-variant/10 flex-shrink-0" />
                <div class="flex-grow">
                    <h4 class="font-headline-sm text-sm text-primary mb-0.5">${item.name}</h4>
                    <p class="font-body-md text-xs text-secondary mb-2">$${item.price.toFixed(2)}</p>
                    <div class="flex items-center gap-2">
                        <button class="quantity-dec-btn w-6 h-6 flex items-center justify-center rounded-lg bg-surface-container border border-outline-variant/20 text-on-surface-variant hover:text-primary transition-colors focus:outline-none" data-index="${index}">-</button>
                        <span class="font-body-md text-xs w-6 text-center text-on-surface">${item.quantity}</span>
                        <button class="quantity-inc-btn w-6 h-6 flex items-center justify-center rounded-lg bg-surface-container border border-outline-variant/20 text-on-surface-variant hover:text-primary transition-colors focus:outline-none" data-index="${index}">+</button>
                    </div>
                </div>
                <button class="cart-remove-btn text-outline/30 hover:text-red-400 transition-colors p-2 flex items-center justify-center animate-pulse-on-hover" data-index="${index}">
                    <span class="material-symbols-outlined text-xl">delete</span>
                </button>
            `;
            container.appendChild(itemEl);
        });
        
        badgeEl.innerText = totalItems;
        badgeEl.classList.remove('scale-0');
        badgeEl.classList.add('scale-100');
    }
    
    subtotalEl.innerText = `$${subtotal.toFixed(2)}`;
}

// Add item to cart
function addToCart(id, name, price, image) {
    const existing = cart.find(item => item.id === id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ id, name, price: parseFloat(price), image, quantity: 1 });
    }
    saveCart();
    updateCartUI();
    showToast(`Added ${name} to cart!`);
    toggleCart(true);
}

// Init Cart drawer, Toast notifications, and Form events
function initEcommerce() {
    loadCart();
    updateCartUI();
    
    // Add to cart buttons
    document.querySelectorAll('.buy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.dataset.id;
            const name = btn.dataset.name;
            const price = btn.dataset.price;
            const image = btn.dataset.image;
            addToCart(id, name, price, image);
        });
    });
    
    // Delegated actions for quantity and remove buttons
    const cartContainer = document.getElementById('cart-items-container');
    if (cartContainer) {
        cartContainer.addEventListener('click', (e) => {
            const decBtn = e.target.closest('.quantity-dec-btn');
            const incBtn = e.target.closest('.quantity-inc-btn');
            const removeBtn = e.target.closest('.cart-remove-btn');
            
            if (decBtn) {
                const idx = parseInt(decBtn.dataset.index);
                if (cart[idx].quantity > 1) {
                    cart[idx].quantity -= 1;
                } else {
                    cart.splice(idx, 1);
                }
                saveCart();
                updateCartUI();
            } else if (incBtn) {
                const idx = parseInt(incBtn.dataset.index);
                cart[idx].quantity += 1;
                saveCart();
                updateCartUI();
            } else if (removeBtn) {
                const idx = parseInt(removeBtn.dataset.index);
                const removedName = cart[idx].name;
                cart.splice(idx, 1);
                saveCart();
                updateCartUI();
                showToast(`Removed ${removedName} from cart.`, 'info');
            }
        });
    }
    
    // Open/Close toggle controls
    const toggleBtn = document.getElementById('cart-toggle-btn');
    const closeBtn = document.getElementById('cart-close-btn');
    const overlay = document.getElementById('cart-overlay');
    const continueBtn = document.getElementById('cart-continue-btn');
    
    if (toggleBtn) toggleBtn.addEventListener('click', () => toggleCart(true));
    if (closeBtn) closeBtn.addEventListener('click', () => toggleCart(false));
    if (overlay) overlay.addEventListener('click', () => toggleCart(false));
    if (continueBtn) continueBtn.addEventListener('click', () => toggleCart(false));
    
    // Simulated Checkout
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            if (cart.length === 0) {
                showToast('Your cart is empty!', 'error');
                return;
            }
            showToast('Processing payment... Order placed successfully! Thank you.', 'success');
            cart = [];
            saveCart();
            updateCartUI();
            setTimeout(() => {
                toggleCart(false);
            }, 1800);
        });
    }
    
    // Contact Form handling & validation
    const contactForm = document.querySelector('section form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const inputs = contactForm.querySelectorAll('input, textarea');
            let nameVal = '';
            let emailVal = '';
            let msgVal = '';
            
            inputs.forEach(input => {
                if (input.placeholder === 'YOUR NAME') nameVal = input.value.trim();
                else if (input.placeholder === 'EMAIL ADDRESS') emailVal = input.value.trim();
                else if (input.placeholder === 'HOW CAN WE ASSIST?') msgVal = input.value.trim();
            });
            
            if (!nameVal || !emailVal || !msgVal) {
                showToast('Please fill in all required contact fields.', 'error');
                return;
            }
            
            if (!emailVal.includes('@') || !emailVal.includes('.')) {
                showToast('Please provide a valid email address.', 'error');
                return;
            }
            
            showToast('Message sent! Our coffee concierge will contact you shortly.', 'success');
            contactForm.reset();
        });
    }
    
    // Newsletter Form handling
    const newsletterDiv = document.querySelector('.md:col-span-4');
    if (newsletterDiv) {
        const input = newsletterDiv.querySelector('input');
        const joinBtn = newsletterDiv.querySelector('button');
        if (input && joinBtn) {
            joinBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const emailVal = input.value.trim();
                if (!emailVal || !emailVal.includes('@') || !emailVal.includes('.')) {
                    showToast('Please enter a valid newsletter email.', 'error');
                    return;
                }
                showToast('Joined! You are now subscribed to Shubham Newsletter.', 'success');
                input.value = '';
            });
        }
    }
}

// Bootstrap all processes
window.addEventListener('DOMContentLoaded', () => {
    preloadAssets();
    initEcommerce();
});
