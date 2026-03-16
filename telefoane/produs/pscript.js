import { supabase } from '../../config.js';

document.addEventListener('DOMContentLoaded', async () => {
    'use strict';

    // =========================================================
    // 0. FUNCȚIE PENTRU NOTIFICĂRI PROFESIONALE (TOAST)
    // =========================================================
    function showNotification(message, isError = true) {
        const existing = document.getElementById('ovifone-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'ovifone-toast';
        
        toast.style.cssText = `
            position: fixed;
            bottom: 40px;
            left: 50%;
            transform: translateX(-50%) translateY(150px);
            background-color: ${isError ? '#fee2e2' : '#2b2b2b'};
            color: ${isError ? '#dc2626' : '#fff'};
            padding: 14px 24px;
            border-radius: 12px;
            box-shadow: 0 15px 35px rgba(0,0,0,0.15);
            font-weight: 600;
            font-size: 14px;
            z-index: 99999;
            transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
            display: flex;
            align-items: center;
            gap: 12px;
        `;
        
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
    // 1. PRELUĂM DATELE (CITIRE CLASICĂ: ?id=X)
    // =========================================================
    const urlParams = new URLSearchParams(window.location.search);
    const produsId = urlParams.get('id');

    if (!produsId) {
        window.location.href = '../telefoane.html';
        return;
    }

    let pData = null;
    try {
        const { data: p, error } = await supabase.from('produse').select('*').eq('id', produsId).single();
        if (error || !p) throw error;
        pData = p;
    } catch (err) {
        console.error("Eroare la extragerea produsului:", err);
        return;
    }

    let basePrice = pData.pret || 0;
    let currentStorageMod = 0;
    let selectedStorageText = '';
    let selectedColorText = '';
    const stocDisponibil = pData.stoc || 0;

    document.title = pData.nume + " - Ovifone";
    document.querySelectorAll('.p-title, .s-title, .current').forEach(el => { if(el) el.textContent = pData.nume; });

    // ACTUALIZARE VIZUALĂ A STOCULUI PE PAGINĂ
    const stockStatus = document.querySelector('.stock-status');
    if (stockStatus) {
        if (stocDisponibil > 0) {
            stockStatus.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg> În stoc`;
            stockStatus.className = 'stock-status in-stock';
        } else {
            stockStatus.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg> Stoc Epuizat`;
            stockStatus.className = 'stock-status out-of-stock';
            stockStatus.style.color = '#dc2626'; 
            stockStatus.style.background = '#fee2e2';
        }
    }

    const mainImgEl = document.getElementById('main-product-image');
    if (mainImgEl && pData.imagine_url) { mainImgEl.src = pData.imagine_url; mainImgEl.alt = pData.nume; }
    const stickyThumbEl = document.querySelector('.sticky-thumb');
    if (stickyThumbEl && pData.imagine_url) stickyThumbEl.src = pData.imagine_url;

    const thumbnailsContainer = document.getElementById('gallery-thumbnails');
    if (thumbnailsContainer) {
        let toatePozele = [];
        if (pData.imagine_url) toatePozele.push(pData.imagine_url);
        if (pData.galerie) {
            const pozeGalerie = pData.galerie.split(',').filter(url => url.trim() !== '');
            toatePozele = toatePozele.concat(pozeGalerie);
        }
        thumbnailsContainer.innerHTML = toatePozele.map((url, i) => `
            <div class="thumbnail ${i === 0 ? 'active' : ''}" data-src="${url}"><img src="${url}" alt="Thumbnail ${i + 1}"></div>
        `).join('');
    }

    /* --- MAGIA PENTRU CULORI --- */
    const colorContainer = document.getElementById('color-selector');
    if (colorContainer && pData.culori) {
        const arr = pData.culori.split(',').map(c => c.trim());
        let firstColorName = '';

        colorContainer.innerHTML = arr.map((c, i) => {
            let colorName = c;
            let cssColor = '#333'; // Fallback negru/gri inchis

            // Verificam daca e formatul NOU: "Nume|#hex" (ex: "Porcelain|#cccccc")
            if (c.includes('|')) {
                const parts = c.split('|');
                colorName = parts[0].trim();
                cssColor = parts[1].trim();
            } else {
                // Fallback pt formatul VECHI (doar "Gold", "Silver", etc.)
                const cLow = c.toLowerCase();
                if(cLow.includes('gold') || cLow.includes('auriu')) cssColor = '#fcebd4';
                else if(cLow.includes('silver') || cLow.includes('alb')) cssColor = '#e3e4e5';
                else if(cLow.includes('black') || cLow.includes('negru')) cssColor = '#2b2b2b';
                else if(cLow.includes('titanium') || cLow.includes('titan')) cssColor = '#878681';
            }

            if (i === 0) firstColorName = colorName;

            return `<button class="color-btn ${i === 0 ? 'active' : ''}" data-color="${colorName}" title="${colorName}" style="background-color: ${cssColor}; border: 1px solid rgba(0,0,0,0.15);"></button>`;
        }).join('');
        
        selectedColorText = firstColorName; 
        const selName = document.getElementById('selected-color-name');
        if(selName) selName.textContent = selectedColorText;
    }

    const storageContainer = document.getElementById('storage-selector');
    if (storageContainer && pData.stocare) {
        const arr = pData.stocare.split(',').map(s => s.trim());
        selectedStorageText = arr[0]; 
        storageContainer.innerHTML = arr.map((s, i) => {
            const pMod = i * 400; 
            return `<button class="box-btn ${i === 0 ? 'active' : ''}" data-price-mod="${pMod}">${s}</button>`;
        }).join('');
    }

    // BATERIE
    let baterieText = pData.baterie ? pData.baterie.trim() : '100%';
    if (!baterieText.includes('%') && baterieText.match(/^[0-9]+$/)) {
        baterieText += '%';
    }
    const batElement = document.getElementById('produs-baterie-valoare');
    if (batElement) {
        batElement.textContent = baterieText;
    }

    const tabDescriere = document.getElementById('tab-descriere');
    if (tabDescriere) tabDescriere.innerHTML = pData.descriere ? `<div class="rich-text">${pData.descriere}</div>` : '<p>Fără descriere.</p>';
    
    const tabSpecs = document.getElementById('tab-specificatii');
    if (tabSpecs) tabSpecs.innerHTML = pData.specificatii ? pData.specificatii : '<p style="padding: 20px;">Fără specificații.</p>';

    // =========================================================
    // 2. PRODUSE SIMILARE DINAMICE (LINK CLASIC)
    // =========================================================
    const relGrid = document.getElementById('dynamic-related-grid');
    if (relGrid) {
        try {
            const { data: relatedProducts, error: relError } = await supabase
                .from('produse')
                .select('id, nume, pret, imagine_url')
                .neq('id', produsId)
                .order('created_at', { ascending: false })
                .limit(6); 
            
            if (!relError && relatedProducts && relatedProducts.length > 0) {
                relGrid.innerHTML = relatedProducts.map((rp, i) => {
                    const rpLink = `produs.html?id=${rp.id}`;
                    return `
                    <div class="rel-card" data-reveal-delay="${i * 65}" onclick="window.location.href='${rpLink}'">
                        <img src="${rp.imagine_url}" alt="${rp.nume}">
                        <h4>${rp.nume}</h4>
                        <span>De la ${rp.pret} lei</span>
                    </div>
                `}).join('');
            } else {
                const relSection = document.querySelector('.related-section');
                if (relSection) relSection.style.display = 'none';
            }
        } catch (e) {
            console.error("Eroare incarcare produse similare", e);
        }
    }

    const elements = {
        mainImage: document.getElementById('main-product-image'),
        thumbnails: Array.from(document.querySelectorAll('.thumbnail')),
        prevThumbBtn: document.getElementById('gallery-prev-btn'),
        nextThumbBtn: document.getElementById('gallery-next-btn'),
        colorBtns: document.querySelectorAll('.color-btn'),
        colorName: document.getElementById('selected-color-name'),
        storageBtns: document.querySelectorAll('#storage-selector .box-btn'),
        priceDisplay: document.getElementById('dynamic-price'),
        oldPriceDisplay: document.getElementById('dynamic-old-price'),
        stickyPrice: document.getElementById('sticky-price'),
        stickyOldPrice: document.getElementById('sticky-old-price'),
        stickyVariant: document.getElementById('sticky-variant'),
        qtyInput: document.getElementById('qty-input'),
        qtyMinus: document.querySelector('.qty-btn.minus'),
        qtyPlus: document.querySelector('.qty-btn.plus'),
        mainAddBtn: document.getElementById('main-add-cart'),
        stickyAddBtn: document.getElementById('sticky-add-cart'),
        stickyBar: document.getElementById('sticky-bar'),
        tabBtns: document.querySelectorAll('.tab-btn'),
        tabPanels: document.querySelectorAll('.tab-panel'),
        galleryContainer: document.getElementById('gallery-thumbnails'),
        badges: document.querySelectorAll('.cart-badge'),
        qtySelectorWrap: document.querySelector('.qty-selector')
    };

    if (stocDisponibil <= 0) {
        if (elements.mainAddBtn) {
            elements.mainAddBtn.disabled = true;
            elements.mainAddBtn.innerHTML = "STOC EPUIZAT";
            elements.mainAddBtn.style.backgroundColor = "#ccc";
            elements.mainAddBtn.style.cursor = "not-allowed";
        }
        if (elements.stickyAddBtn) {
            elements.stickyAddBtn.disabled = true;
            elements.stickyAddBtn.innerHTML = "STOC EPUIZAT";
            elements.stickyAddBtn.style.backgroundColor = "#ccc";
            elements.stickyAddBtn.style.cursor = "not-allowed";
        }
        if (elements.qtySelectorWrap) {
            elements.qtySelectorWrap.style.display = 'none'; 
        }
    }

    /* --- MOTOARE PAGINA --- */
    const BadgeEngine = {
        init() {
            this.update();
            window.addEventListener('cartUpdated', () => this.update());
        },
        update() {
            let total = 0;
            try { JSON.parse(localStorage.getItem('ovifone_cart') || '[]').forEach(item => { total += item.qty; }); } catch (e) { total = 0; }
            elements.badges.forEach(badge => { badge.textContent = total; badge.style.display = total > 0 ? 'flex' : 'none'; });
        }
    };

    const GalleryEngine = {
        currentIndex: 0, autoPlayInterval: null, autoPlayDelay: 3000, isIdle: true,
        init() {
            if(elements.thumbnails.length === 0) return;
            this.bindThumbnails(); this.bindArrows(); this.startAutoPlay(); this.bindHoverEvents(); this.initParallax();
            setTimeout(() => { if (elements.mainImage) elements.mainImage.classList.add('is-idle'); }, 1400);
        },
        changeImage(idx) {
            elements.thumbnails.forEach(t => t.classList.remove('active'));
            this.currentIndex = idx;
            const target = elements.thumbnails[this.currentIndex];
            target.classList.add('active');
            elements.mainImage.classList.remove('is-idle');
            elements.mainImage.classList.add('fade-out');
            setTimeout(() => {
                elements.mainImage.src = target.getAttribute('data-src');
                elements.mainImage.classList.remove('fade-out');
                setTimeout(() => { if (this.isIdle) elements.mainImage.classList.add('is-idle'); }, 600);
            }, 280);
            if (elements.galleryContainer) elements.galleryContainer.scrollTo({ left: target.offsetLeft - elements.galleryContainer.clientWidth / 2 + target.clientWidth / 2, behavior: 'smooth' });
        },
        nextImage() { this.changeImage((this.currentIndex + 1) % elements.thumbnails.length); },
        prevImage() { this.changeImage((this.currentIndex - 1 + elements.thumbnails.length) % elements.thumbnails.length); },
        bindThumbnails() { elements.thumbnails.forEach((t, i) => t.addEventListener('click', () => { this.changeImage(i); this.resetAutoPlay(); })); },
        bindArrows() {
            if (elements.prevThumbBtn) elements.prevThumbBtn.addEventListener('click', () => { this.prevImage(); this.resetAutoPlay(); });
            if (elements.nextThumbBtn) elements.nextThumbBtn.addEventListener('click', () => { this.nextImage(); this.resetAutoPlay(); });
        },
        startAutoPlay() { if (this.autoPlayInterval) clearInterval(this.autoPlayInterval); this.autoPlayInterval = setInterval(() => this.nextImage(), this.autoPlayDelay); },
        stopAutoPlay() { if (this.autoPlayInterval) { clearInterval(this.autoPlayInterval); this.autoPlayInterval = null; } },
        resetAutoPlay() { this.stopAutoPlay(); this.startAutoPlay(); },
        bindHoverEvents() {
            const area = document.querySelector('.product-gallery-area');
            if (!area) return;
            area.addEventListener('mouseenter', () => { this.isIdle = false; if(elements.mainImage) elements.mainImage.classList.remove('is-idle'); this.stopAutoPlay(); });
            area.addEventListener('mouseleave', () => { this.isIdle = true; if(elements.mainImage) elements.mainImage.classList.add('is-idle'); this.startAutoPlay(); });
        },
        initParallax() {
            const wrapper = document.querySelector('.main-image-wrapper');
            if (!wrapper || window.innerWidth < 769) return;
            wrapper.addEventListener('mousemove', e => {
                if (!elements.mainImage || elements.mainImage.classList.contains('fade-out')) return;
                const rect = wrapper.getBoundingClientRect();
                elements.mainImage.style.transform = `rotateX(${((e.clientY - (rect.top + rect.height / 2)) / rect.height) * -8}deg) rotateY(${((e.clientX - (rect.left + rect.width / 2)) / rect.width) * 10}deg) scale(1.04)`;
                elements.mainImage.classList.remove('is-idle');
            });
            wrapper.addEventListener('mouseleave', () => { if (!elements.mainImage) return; elements.mainImage.style.transform = ''; if (this.isIdle) elements.mainImage.classList.add('is-idle'); });
        }
    };

    function createRipple(btn, e) {
        const old = btn.querySelector('.btn-ripple'); if (old) old.remove();
        const ripple = document.createElement('span'); ripple.className = 'btn-ripple';
        const rect = btn.getBoundingClientRect();
        ripple.style.left = (e.clientX - rect.left) + 'px'; ripple.style.top  = (e.clientY - rect.top) + 'px';
        btn.appendChild(ripple); ripple.addEventListener('animationend', () => ripple.remove());
    }

    const PricingEngine = {
        init() {
            elements.colorBtns.forEach(btn => btn.addEventListener('click', e => {
                createRipple(btn, e); elements.colorBtns.forEach(b => b.classList.remove('active')); btn.classList.add('active');
                selectedColorText = btn.getAttribute('data-color'); if(elements.colorName) elements.colorName.textContent = selectedColorText; this.updateStickyVariantText();
            }));
            elements.storageBtns.forEach(btn => btn.addEventListener('click', e => {
                createRipple(btn, e); elements.storageBtns.forEach(b => b.classList.remove('active')); btn.classList.add('active');
                currentStorageMod = parseInt(btn.getAttribute('data-price-mod')) || 0; selectedStorageText = btn.textContent.trim(); this.calculateAndRenderPrice(true); this.updateStickyVariantText();
            }));
        },
        calculateAndRenderPrice(animate) {
            const finalPrice = basePrice + currentStorageMod;
            if (elements.priceDisplay) {
                elements.priceDisplay.innerHTML = finalPrice.toLocaleString('ro-RO') + '<span> lei</span>';
                if (animate) { elements.priceDisplay.classList.remove('is-popping'); void elements.priceDisplay.offsetWidth; elements.priceDisplay.classList.add('is-popping'); setTimeout(() => elements.priceDisplay.classList.remove('is-popping'), 500); }
            }
            const saveBadge = document.querySelector('.price-save');
            if (pData.pret_vechi && pData.pret_vechi > basePrice) {
                const oldPrice = pData.pret_vechi + currentStorageMod;
                if (elements.oldPriceDisplay) { elements.oldPriceDisplay.innerHTML = oldPrice.toLocaleString('ro-RO') + ' lei'; elements.oldPriceDisplay.style.display = 'block'; }
                if (elements.stickyOldPrice) { elements.stickyOldPrice.innerHTML = oldPrice.toLocaleString('ro-RO') + ' lei'; elements.stickyOldPrice.style.display = 'inline-block'; }
                if(saveBadge) { saveBadge.textContent = `Economisești ${oldPrice - finalPrice} lei`; saveBadge.style.display = 'inline-block'; }
            } else {
                if (elements.oldPriceDisplay) elements.oldPriceDisplay.style.display = 'none';
                if (elements.stickyOldPrice) elements.stickyOldPrice.style.display = 'none';
                if(saveBadge) saveBadge.style.display = 'none';
            }
            if (elements.stickyPrice) elements.stickyPrice.innerHTML = finalPrice.toLocaleString('ro-RO') + ' lei';
        },
        updateStickyVariantText() { if (elements.stickyVariant) elements.stickyVariant.textContent = selectedStorageText + ' • ' + selectedColorText; }
    };

    const QtyEngine = {
        init() {
            const bounce = btn => { btn.classList.remove('is-bouncing'); void btn.offsetWidth; btn.classList.add('is-bouncing'); btn.addEventListener('animationend', () => btn.classList.remove('is-bouncing'), { once: true }); };
            
            const limitaComanda = stocDisponibil > 5 ? 5 : stocDisponibil;

            if(elements.qtyMinus) elements.qtyMinus.addEventListener('click', () => {
                const v = parseInt(elements.qtyInput.value);
                if (v > 1) { elements.qtyInput.value = v - 1; this.animateQtyInput(); }
                bounce(elements.qtyMinus);
            });

            if(elements.qtyPlus) elements.qtyPlus.addEventListener('click', () => {
                const v = parseInt(elements.qtyInput.value);
                if (v < limitaComanda) { 
                    elements.qtyInput.value = v + 1; 
                    this.animateQtyInput(); 
                }
                else { 
                    showNotification(`Avem doar ${stocDisponibil} bucăți în stoc!`, true); 
                }
                bounce(elements.qtyPlus);
            });
        },
        animateQtyInput() { elements.qtyInput.style.transition = 'transform 0.2s cubic-bezier(0.34,1.56,0.64,1)'; elements.qtyInput.style.transform = 'scale(1.3)'; setTimeout(() => { elements.qtyInput.style.transform = ''; }, 200); }
    };

    const TabsEngine = {
        indicator: null,
        init() {
            const header = document.querySelector('.tabs-header');
            if (header) { this.indicator = document.createElement('div'); this.indicator.className = 'tab-indicator'; header.appendChild(this.indicator); this.moveIndicator(document.querySelector('.tab-btn.active')); }
            elements.tabBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    elements.tabBtns.forEach(b => b.classList.remove('active')); elements.tabPanels.forEach(p => p.classList.remove('active', 'tab-enter'));
                    btn.classList.add('active'); this.moveIndicator(btn);
                    const panel = document.getElementById('tab-' + btn.getAttribute('data-tab'));
                    if (panel) { panel.classList.add('active'); void panel.offsetWidth; panel.classList.add('tab-enter'); panel.addEventListener('animationend', () => panel.classList.remove('tab-enter'), { once: true }); }
                });
            });
        },
        moveIndicator(btn) { if (!this.indicator || !btn) return; const rect = btn.getBoundingClientRect(); const headerRect = btn.closest('.tabs-header').getBoundingClientRect(); this.indicator.style.left  = (rect.left - headerRect.left) + 'px'; this.indicator.style.width = rect.width + 'px'; }
    };

    const CartEngine = {
        init() {
            const btns = [elements.mainAddBtn, elements.stickyAddBtn].filter(Boolean);
            const addToCart = () => {
                if (stocDisponibil <= 0) return; 
                if (btns[0] && btns[0].classList.contains('is-added')) { window.location.href = '../../cos/cos.html'; return; }

                let cart = [];
                try { cart = JSON.parse(localStorage.getItem('ovifone_cart') || '[]'); } catch (e) { cart = []; }

                const title   = pData.nume; 
                const variant = selectedStorageText + ' • ' + selectedColorText;
                const qtyDorita = parseInt(elements.qtyInput?.value) || 1;

                let qtyInCosDeja = 0;
                cart.forEach(item => { if (item.title === title && item.variant === variant) qtyInCosDeja = item.qty; });
                
                if (qtyInCosDeja + qtyDorita > stocDisponibil) {
                    showNotification(`Nu poți adăuga. Ai deja ${qtyInCosDeja} în coș, iar stocul maxim este ${stocDisponibil}.`, true);
                    return;
                }

                const price = basePrice + currentStorageMod; 
                const img = pData.imagine_url;

                let found = false;
                cart.forEach(item => { if (item.title === title && item.variant === variant) { item.qty += qtyDorita; found = true; } });
                if (!found) cart.push({ title, price, variant, img, qty: qtyDorita });

                localStorage.setItem('ovifone_cart', JSON.stringify(cart));
                window.dispatchEvent(new Event('cartUpdated'));

                showNotification(`${qtyDorita} x ${title} adăugat în coș!`, false);

                btns.forEach(btn => btn.classList.add('is-adding'));
                setTimeout(() => {
                    btns.forEach(btn => {
                        btn.classList.remove('is-adding'); btn.classList.add('is-added');
                        btn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none" style="margin-right:8px;"><polyline points="20 6 9 17 4 12"/></svg>VEZI COȘUL`;
                    });
                }, 800);
            };
            btns.forEach(btn => btn.addEventListener('click', e => { e.preventDefault(); createRipple(btn, e); addToCart(); }));
        }
    };

    const StickyBarEngine = {
        init() {
            if (!elements.mainAddBtn || !elements.stickyBar) return;
            const observer = new IntersectionObserver(entries => { entries.forEach(entry => {
                if (!entry.isIntersecting && entry.boundingClientRect.top < 0) elements.stickyBar.classList.add('visible');
                else elements.stickyBar.classList.remove('visible');
            });}, { threshold: 0 });
            observer.observe(elements.mainAddBtn);
        }
    };

    function initRelatedCards() { 
        document.querySelectorAll('.rel-card').forEach(card => { 
            const img = card.querySelector('img'); 
            if (!img) return; 
            card.addEventListener('mouseenter', () => { img.style.transition = 'transform 0.4s cubic-bezier(0.22,1,0.36,1)'; img.style.transform = 'scale(1.08) translateY(-4px)'; }); 
            card.addEventListener('mouseleave', () => { img.style.transform = ''; }); 
        }); 
    }
    
    function initFeatureHover() { 
        document.querySelectorAll('.f-item').forEach(item => { 
            const icon = item.querySelector('svg'); 
            if (!icon) return; 
            item.addEventListener('mouseenter', () => { icon.style.transition = 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1), color 0.2s'; icon.style.transform = 'scale(1.3) rotate(-5deg)'; }); 
            item.addEventListener('mouseleave', () => { icon.style.transform = ''; }); 
        }); 
    }

    const ScrollReveal = {
        init() {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    const el = entry.target;
                    if (el.classList.contains('rel-card')) setTimeout(() => { el.style.animationDelay = '0s'; el.classList.add('is-visible'); }, el.dataset.revealDelay || 0);
                    else if (el.classList.contains('section-title') || el.classList.contains('tabs-section')) el.classList.add('is-visible');
                    observer.unobserve(el);
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
            
            document.querySelectorAll('.rel-card').forEach((card, i) => { card.dataset.revealDelay = i * 65; observer.observe(card); });
            const sectionTitle = document.querySelector('.section-title'); if (sectionTitle) observer.observe(sectionTitle);
            const tabsSection = document.querySelector('.tabs-section'); if (tabsSection) observer.observe(tabsSection);
        }
    };

    BadgeEngine.init(); GalleryEngine.init(); PricingEngine.init(); PricingEngine.calculateAndRenderPrice(false); PricingEngine.updateStickyVariantText();
    QtyEngine.init(); TabsEngine.init(); CartEngine.init(); StickyBarEngine.init(); 
    
    setTimeout(() => {
        initRelatedCards(); 
        initFeatureHover(); 
        ScrollReveal.init();
    }, 100);
});