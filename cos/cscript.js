import { supabase } from '../config.js';

// =========================================================
// 0. FUNCȚIE PENTRU NOTIFICĂRI PROFESIONALE (TOAST)
// =========================================================
function showNotification(message, isError = true) {
    const existing = document.getElementById('ovifone-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'ovifone-toast';
    toast.style.position = 'fixed';
    toast.style.bottom = '40px';
    toast.style.left = '50%';
    toast.style.transform = 'translateX(-50%) translateY(150px)';
    toast.style.backgroundColor = isError ? '#fee2e2' : '#2b2b2b';
    toast.style.color = isError ? '#dc2626' : '#fff';
    toast.style.padding = '14px 24px';
    toast.style.borderRadius = '12px';
    toast.style.boxShadow = '0 15px 35px rgba(0,0,0,0.15)';
    toast.style.fontWeight = '600';
    toast.style.fontSize = '14px';
    toast.style.zIndex = '99999';
    toast.style.transition = 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
    toast.style.display = 'flex';
    toast.style.alignItems = 'center';
    toast.style.gap = '12px';
    
    const icon = isError ? 
        `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>` : 
        `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

    toast.innerHTML = `${icon} <span>${message}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => { toast.style.transform = 'translateX(-50%) translateY(0)'; }, 10);
    setTimeout(() => {
        toast.style.transform = 'translateX(-50%) translateY(150px)';
        setTimeout(() => toast.remove(), 400); 
    }, 3500);
}

// =========================================================
// 1. LOGICA DE BAZĂ A COȘULUI
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
    'use strict';
    
    const elements = {
        container: document.getElementById('cart-items-wrapper'),
        emptyState: document.getElementById('empty-cart-state'),
        gridLayout: document.getElementById('cart-grid-layout'),
        subtotalText: document.getElementById('summary-subtotal'),
        totalText: document.getElementById('summary-total'),
        badgesArray: document.querySelectorAll('.cart-badge')
    };

    const CartManager = {
        init() {
            this.syncCartBadge();
            if (elements.container) {
                this.buildCartUI();
            }
            window.addEventListener('cartUpdated', () => {
                this.syncCartBadge();
                if (elements.container) {
                    this.buildCartUI();
                }
            });
            window.addEventListener('storage', () => {
                this.syncCartBadge();
                if (elements.container) {
                    this.buildCartUI();
                }
            });
        },
        
        fetchCartFromStorage() {
            const rawStorageData = localStorage.getItem('ovifone_cart');
            if (rawStorageData) {
                try {
                    const parsedDataArray = JSON.parse(rawStorageData);
                    if (Array.isArray(parsedDataArray)) return parsedDataArray;
                } catch (e) { return []; }
            }
            return [];
        },
        
        saveCartToStorage(newDataArray) {
            localStorage.setItem('ovifone_cart', JSON.stringify(newDataArray));
            window.dispatchEvent(new Event('cartUpdated'));
        },
        
        syncCartBadge() {
            const currentProductsList = this.fetchCartFromStorage();
            let accumulatedQuantity = 0;
            currentProductsList.forEach(item => { accumulatedQuantity += item.qty; });
            
            elements.badgesArray.forEach((badgeNode) => {
                badgeNode.textContent = accumulatedQuantity.toString();
                if (accumulatedQuantity > 0) {
                    badgeNode.style.display = 'flex';
                    badgeNode.style.backgroundColor = '#ff3b30';
                    badgeNode.style.color = '#ffffff';
                    badgeNode.classList.remove('badge-bump');
                    void badgeNode.offsetWidth;
                    badgeNode.classList.add('badge-bump');
                } else {
                    badgeNode.style.display = 'none';
                }
            });
        },
        
        buildCartUI() {
            const cartItemsList = this.fetchCartFromStorage();
            if (cartItemsList.length === 0) {
                elements.gridLayout.style.display = 'none';
                elements.emptyState.style.display = 'flex';
                const crossSellContainer = document.getElementById('cross-sell-container');
                if (crossSellContainer) crossSellContainer.style.display = 'none'; 
                return;
            }
            
            elements.gridLayout.style.display = 'grid';
            elements.emptyState.style.display = 'none';
            elements.container.innerHTML = '';
            
            let runningTotalPrice = 0;
            
            for (let i = 0; i < cartItemsList.length; i++) {
                const productObject = cartItemsList[i];
                const totalItemPrice = productObject.price * productObject.qty;
                runningTotalPrice += totalItemPrice;
                
                const itemContainerDiv = document.createElement('div');
                itemContainerDiv.className = 'cart-item';
                
                itemContainerDiv.innerHTML = `
                    <div class="ci-img-wrapper"><img src="${productObject.img}" alt="Produs"></div>
                    <div class="ci-details">
                        <h3 class="ci-title">${productObject.title}</h3>
                        <span class="ci-variant">${productObject.variant}</span>
                    </div>
                    <div class="ci-qty-selector">
                        <button class="ci-qty-btn minus" data-target-index="${i}">-</button>
                        <input type="text" value="${productObject.qty}" class="ci-qty-input" readonly>
                        <button class="ci-qty-btn plus" data-target-index="${i}">+</button>
                    </div>
                    <div class="ci-price-display">${totalItemPrice.toLocaleString('ro-RO')},00 lei</div>
                    <button class="ci-remove-btn" data-target-index="${i}">
                        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                    </button>
                `;
                elements.container.appendChild(itemContainerDiv);
            }
            
            const subtotalFormatted = runningTotalPrice.toLocaleString('ro-RO') + ',00 lei';
            elements.subtotalText.textContent = subtotalFormatted;

            const totalFinalCuLivrare = runningTotalPrice > 0 ? runningTotalPrice + 30 : 0;
            const formattedFinalTotal = totalFinalCuLivrare.toLocaleString('ro-RO') + ',00 lei';
            elements.totalText.textContent = formattedFinalTotal;

            [elements.subtotalText, elements.totalText].forEach(el => {
                if (el) {
                    el.classList.remove('total-updated');
                    void el.offsetWidth;
                    el.classList.add('total-updated');
                }
            });
            
            this.attachDOMEventListeners();
        },
        
        attachDOMEventListeners() {
            document.querySelectorAll('.ci-qty-btn.minus').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    const idx = parseInt(e.currentTarget.getAttribute('data-target-index'));
                    const cart = this.fetchCartFromStorage();
                    if (cart[idx].qty > 1) {
                        cart[idx].qty--;
                        this.saveCartToStorage(cart);
                    }
                });
            });
            
            document.querySelectorAll('.ci-qty-btn.plus').forEach((btn) => {
                btn.addEventListener('click', async (e) => {
                    const idx = parseInt(e.currentTarget.getAttribute('data-target-index'));
                    const cart = this.fetchCartFromStorage();
                    const currentItem = cart[idx];
                    
                    if (!currentItem) return;

                    const curBtn = e.currentTarget;
                    curBtn.style.opacity = '0.5';
                    curBtn.style.pointerEvents = 'none';

                    try {
                        const { data: pData, error } = await supabase.from('produse').select('stoc').eq('nume', currentItem.title).single();
                        const stocDisponibil = (pData && !error) ? pData.stoc : 0;
                        
                        if (currentItem.qty < stocDisponibil && currentItem.qty < 5) {
                            cart[idx].qty++;
                            this.saveCartToStorage(cart);
                        } else {
                            showNotification(`Nu poți adăuga. Stoc maxim: ${stocDisponibil} buc.`, true);
                        }
                    } catch (error) {
                        console.error(error);
                    } finally {
                        curBtn.style.opacity = '1';
                        curBtn.style.pointerEvents = 'auto';
                    }
                });
            });
            
            document.querySelectorAll('.ci-remove-btn').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    const idx = parseInt(e.currentTarget.getAttribute('data-target-index'));
                    const cart = this.fetchCartFromStorage();
                    const cardEl = e.currentTarget.closest('.cart-item');
                    if (cardEl) {
                        cardEl.style.transition = 'all 0.38s cubic-bezier(0.4, 0, 0.2, 1)';
                        cardEl.style.opacity = '0';
                        cardEl.style.transform = 'translateX(60px) scale(0.95)';
                        cardEl.style.maxHeight = cardEl.offsetHeight + 'px';
                        setTimeout(() => {
                            cardEl.style.maxHeight = '0';
                            cardEl.style.marginBottom = '0';
                            cardEl.style.paddingTop = '0';
                            cardEl.style.paddingBottom = '0';
                        }, 200);
                        setTimeout(() => {
                            cart.splice(idx, 1);
                            this.saveCartToStorage(cart);
                        }, 420);
                    } else {
                        cart.splice(idx, 1);
                        this.saveCartToStorage(cart);
                    }
                });
            });
        }
    };

    // =========================================================
    // 2. CROSS-SELL DINAMIC (STRICT)
    // =========================================================
    const CrossSellManager = {
        async init() {
            try {
                // Extragem produsele cu stoc
                const { data: produse, error } = await supabase.from('produse').select('*').gt('stoc', 0);
                if (error) throw error;
                this.produse = produse || [];
                
                this.renderRecommendations();
                window.addEventListener('cartUpdated', () => this.renderRecommendations());
            } catch(e) {
                console.error("Eroare la preluarea Cross-Sell:", e);
            }
        },

        renderRecommendations() {
            const grid = document.getElementById('dynamic-cross-sell-grid');
            const container = document.getElementById('cross-sell-container');
            if (!grid || !container) return;

            const cart = CartManager.fetchCartFromStorage();
            if (cart.length === 0) {
                container.style.display = 'none';
                return;
            }

            const cartTitles = cart.map(i => i.title);
            let cartCategories = [];
            
            // Verificăm exact din ce categorie fac parte produsele adăugate în coș
            cartTitles.forEach(title => {
                const p = this.produse.find(pr => pr.nume === title);
                if (p && p.categorie) cartCategories.push(p.categorie.toLowerCase());
            });

            // Tratăm telefoanele și tabletele la comun. Dacă ai un telefon, nu îți mai arătăm telefoane sau tablete.
            if (cartCategories.includes('telefoane') || cartCategories.includes('tablete')) {
                cartCategories.push('telefoane', 'tablete');
            }
            // Tratăm husele și foliile la comun.
            if (cartCategories.includes('huse') || cartCategories.includes('folii')) {
                cartCategories.push('huse', 'folii');
            }

            // REGULA STRICTĂ: Filtrează produsele ignorând total categoriile pe care deja le ai în coș
            let available = this.produse.filter(p => {
                const cat = (p.categorie || '').toLowerCase();
                return !cartTitles.includes(p.nume) && !cartCategories.includes(cat);
            });

            // Limităm la maxim 4 (dacă sunt doar 2 produse complementare în baza de date, va arăta 2. Dacă e 0, ascunde tot).
            available = available.slice(0, 4);

            if (available.length === 0) {
                container.style.display = 'none';
                return;
            } else {
                container.style.display = 'block';
            }

            // Randăm produsele permise
            grid.innerHTML = available.map(prod => {
                let variant = 'Standard';
                const cat = (prod.categorie || '').toLowerCase();
                if (cat === 'telefoane' || cat === 'tablete') {
                    const st = prod.stocare ? prod.stocare.split(',')[0].trim() : '128GB';
                    variant = `${st} • Bat: ${prod.baterie || '100%'}`;
                } else if (cat === 'casti') {
                    variant = prod.conectivitate || 'Audio';
                } else if (cat === 'huse' || cat === 'folii') {
                    variant = prod.material || 'Protecție';
                } else if (cat === 'accesorii') {
                    variant = prod.conector || 'Accesoriu';
                }
                
                if (prod.culori) variant += ` • ${prod.culori.split(',')[0].trim()}`;

                return `
                    <div class="recommendation-card">
                        <div class="rec-img"><img src="${prod.imagine_url}" alt="${prod.nume}"></div>
                        <h4 style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; display: block;" title="${prod.nume}">${prod.nume}</h4>
                        <span class="rec-price">${prod.pret} lei</span>
                        <button class="btn-add-rec" data-nume="${prod.nume}" data-pret="${prod.pret}" data-img="${prod.imagine_url}" data-variant="${variant}" data-stoc="${prod.stoc}">Adaugă</button>
                    </div>
                `;
            }).join('');

            // Adăugăm evenimentele de click
            grid.querySelectorAll('.btn-add-rec').forEach(btn => {
                btn.addEventListener('click', () => {
                    const title = btn.getAttribute('data-nume');
                    const price = parseInt(btn.getAttribute('data-pret'));
                    const variant = btn.getAttribute('data-variant');
                    const img = btn.getAttribute('data-img');
                    const stocMax = parseInt(btn.getAttribute('data-stoc'));

                    let currentCart = CartManager.fetchCartFromStorage();
                    let existing = currentCart.find(i => i.title === title && i.variant === variant);
                    let qtyDeja = existing ? existing.qty : 0;

                    if (qtyDeja + 1 > stocMax) {
                        showNotification(`Nu poți adăuga. Stoc maxim: ${stocMax} bucăți.`, true);
                        return;
                    }

                    if (existing) {
                        existing.qty++;
                    } else {
                        currentCart.push({ title, price, variant, img, qty: 1 });
                    }

                    CartManager.saveCartToStorage(currentCart); 
                    showNotification(`Adăugat în coș: ${title}`, false);
                    
                    btn.textContent = "Adăugat!";
                    btn.style.background = "#10b981";
                    btn.style.color = "white";
                });
            });
        }
    };

    CartManager.init();
    CrossSellManager.init();
});