import { supabase } from '../config.js';

// =========================================================
// 0. SISTEM PROFESIONAL DE NOTIFICĂRI (OVIFONE TOAST)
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
        padding: 14px 28px;
        border-radius: 16px;
        box-shadow: 0 20px 40px rgba(0,0,0,0.15);
        font-weight: 700;
        font-size: 14px;
        z-index: 100000;
        transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
        display: flex;
        align-items: center;
        gap: 12px;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
    `;
    
    const icon = isError ? 
        `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>` : 
        `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

    toast.innerHTML = `${icon} <span>${message}</span>`;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.transform = 'translateX(-50%) translateY(0)';
    });

    setTimeout(() => {
        toast.style.transform = 'translateX(-50%) translateY(150px)';
        setTimeout(() => toast.remove(), 500); 
    }, 3500);
}

document.addEventListener('DOMContentLoaded', async () => {
    'use strict';

    const DOM = {
        gridContainer: document.getElementById('product-grid'),
        originalProductCards: [], 
        filterCheckboxes: document.querySelectorAll('.shop-sidebar-ultra input[type="checkbox"]'),
        resultsCounterNode: document.querySelector('.results-counter-ultra strong'),
        activeTagsContainer: document.querySelector('.active-filters-tags'),
        mobileFilterTrigger: document.querySelector('.mobile-filter-trigger-ultra'),
        sidebarElement: document.querySelector('.shop-sidebar-ultra'),
        closeSidebarButton: document.querySelector('.close-filters-btn'),
        emptyStateMessage: document.getElementById('no-results'),
        resetFiltersButton: document.getElementById('reset-filters-btn'),
        triggerResetBtn: document.getElementById('trigger-reset-btn'),
        triggerSearchBtn: document.getElementById('trigger-search-btn'),
        cartBadgeIcons: document.querySelectorAll('.cart-badge'),
        pageTitle: document.querySelector('.page-title-ultra'),
        pageSubtitle: document.querySelector('.page-subtitle-ultra')
    };

    if (DOM.resultsCounterNode) {
        DOM.resultsCounterNode.textContent = ''; 
    }

    // =========================================================
    // 1. DATA FETCHING (SUPABASE INTEGRATION)
    // =========================================================
    try {
        const { data: produse, error } = await supabase
            .from('produse')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (produse && produse.length > 0) {
            produse.forEach(produs => {
                const brandAttr = (produs.brand || '').toLowerCase();
                const storageScurt = produs.stocare ? produs.stocare.split(',')[0].trim() : '128GB';
                const storageAttr = storageScurt.replace(/[^0-9]/g, ''); 
                
                // AICI E SCHIMBAREA: PRELUĂM STAREA DIN BAZA DE DATE!
                const conditionAttr = produs.stare || 'SH';
                
                const stocDisponibil = produs.stoc || 0;
                
                // Formatare baterie
                let baterieText = produs.baterie ? produs.baterie.trim() : '100%';
                if (!baterieText.includes('%') && baterieText.match(/^[0-9]+$/)) {
                    baterieText += '%';
                }

                // LINK CLASIC ȘI SIGUR
                const linkProdus = 'produs/produs.html?id=' + produs.id;

                const card = document.createElement('div');
                card.className = 'dark-product-card product-item';
                card.setAttribute('data-brand', brandAttr);
                card.setAttribute('data-condition', conditionAttr);
                card.setAttribute('data-storage', storageAttr);
                card.setAttribute('data-price', produs.pret);
                card.setAttribute('data-stoc', stocDisponibil);
                card.setAttribute('data-date', new Date(produs.created_at).getTime());
                
                card.style.opacity = '0';
                card.style.willChange = 'transform, opacity';

                let bgText = brandAttr === 'apple' ? 'iPhone' : (brandAttr === 'samsung' ? 'Galaxy' : produs.brand || 'Telefon');

                card.innerHTML = `
                    <div class="bg-text">${bgText}</div>
                    <div class="img-container">
                        <a href="${linkProdus}" style="display: contents;">
                            <img src="${produs.imagine_url}" alt="${produs.nume}" decoding="async" loading="lazy">
                        </a>
                    </div>
                    <div class="container-info">
                        <h2>${produs.nume}</h2>
                        <p class="variant-text">${storageScurt} • Bat: ${baterieText}</p>
                        <div class="price-wrapper">
                            ${produs.pret_vechi ? `<span class="old-price">${produs.pret_vechi} lei</span>` : ''}
                            <h3 class="price">${produs.pret}.<small>00</small> lei</h3>
                        </div>
                        <div class="cartBtn-wrap">
                            <button class="cartBtn ${stocDisponibil <= 0 ? 'disabled' : ''}" 
                                ${stocDisponibil <= 0 ? 'style="background-color: #ccc; cursor: not-allowed; color: #666;"' : ''}
                                data-nume="${produs.nume}" 
                                data-pret="${produs.pret}" 
                                data-img="${produs.imagine_url}" 
                                data-variant="${storageScurt} • ${produs.culori ? produs.culori.split(',')[0].trim() : 'Standard'}"
                                data-stoc="${stocDisponibil}">
                                <svg class="cart" fill="currentColor" viewBox="0 0 576 512" height="1em" xmlns="http://www.w3.org/2000/svg"><path d="M0 24C0 10.7 10.7 0 24 0H69.5c22 0 41.5 12.8 50.6 32h411c26.3 0 45.5 25 38.6 50.4l-41 152.3c-8.5 31.4-37 53.3-69.5 53.3H170.7l5.4 28.5c2.2 11.3 12.1 19.5 23.6 19.5H488c13.3 0 24 10.7 24 24s-10.7 24-24 24H199.7c-34.6 0-64.3-24.6-70.7-58.5L77.4 54.5c-.7-3.8-4-6.5-7.9-6.5H24C10.7 48 0 37.3 0 24zM128 464a48 48 0 1 1 96 0 48 48 0 1 1 -96 0zm336-48a48 48 0 1 1 0 96 48 48 0 1 1 0-96z"></path></svg>
                                ${stocDisponibil <= 0 ? 'STOC EPUIZAT' : 'ADAUGĂ ÎN COȘ'}
                                <svg xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 640 512" class="product"><path d="M211.8 0c7.8 0 14.3 5.7 16.7 13.2C240.8 51.9 277.1 80 320 80s79.2-28.1 91.5-66.8C413.9 5.7 420.4 0 428.2 0h12.6c22.5 0 44.2 7.9 61.5 22.3L628.5 127.4c6.6 5.5 10.7 13.5 11.4 22.1s-2.1 17.1-7.8 23.6l-56 64c-11.4 13.1-31.2 14.6-44.6 3.5L480 197.7V448c0 35.3-28.7 64-64 64H224c-35.3 0-64-28.7-64-64V197.7l-51.5 42.9c-13.3 11.1-33.1 9.6-44.6-3.5l-56-64c-5.7-6.5-8.5-15-7.8-23.6s4.8-16.6 11.4-22.1L137.7 22.3C155 7.9 176.7 0 199.2 0h12.6z"></path></svg>
                            </button>
                        </div>
                    </div>
                `;
                DOM.originalProductCards.push(card);
            });
        }
    } catch (err) {
        console.error("Eroare fatală la extragerea datelor din Supabase:", err);
    }

    // =========================================================
    // 2. CART SYNC
    // =========================================================
    const GlobalCartSync = {
        init() {
            this.refreshBadgeData();
            window.addEventListener('cartUpdated', () => this.refreshBadgeData());
            window.addEventListener('storage', () => this.refreshBadgeData());
        },
        refreshBadgeData() {
            let total = 0;
            try {
                const cart = JSON.parse(localStorage.getItem('ovifone_cart') || '[]');
                cart.forEach(item => { total += item.qty; });
            } catch (e) {
                total = 0;
            }
            DOM.cartBadgeIcons.forEach(badge => {
                badge.textContent = total;
                badge.style.display = total > 0 ? 'flex' : 'none';
            });
        }
    };

    // =========================================================
    // 3. SIDEBAR CONTROL
    // =========================================================
    const SidebarControl = {
        init() {
            if (!DOM.mobileFilterTrigger || !DOM.sidebarElement || !DOM.closeSidebarButton) return;
            this.backdrop = document.createElement('div');
            this.backdrop.className = 'sidebar-backdrop';
            document.body.appendChild(this.backdrop);
            
            DOM.mobileFilterTrigger.addEventListener('click', () => this.open());
            DOM.closeSidebarButton.addEventListener('click', () => this.close());
            this.backdrop.addEventListener('click', () => this.close());
        },
        open() {
            DOM.sidebarElement.classList.add('is-open');
            this.backdrop.classList.add('is-visible');
            document.body.style.overflow = 'hidden';
        },
        close() {
            DOM.sidebarElement.classList.remove('is-open');
            this.backdrop.classList.remove('is-visible');
            document.body.style.overflow = '';
        }
    };

    // =========================================================
    // 4. PRODUCT ENGINE (FILTRE ȘI SORTARE)
    // =========================================================
    const ProductEngine = {
        currentSortCriteria: 'popular',
        currentPage: 1,
        itemsPerPage: 9,
        filteredProductsArray: [],
        searchQuery: '',
        isAnimating: false,

        init() {
            const urlParams = new URLSearchParams(window.location.search);
            const searchParam = urlParams.get('search');

            if (searchParam) {
                this.searchQuery = searchParam.toLowerCase().trim();
                const searchInputEl = document.querySelector('.search-input');
                if (searchInputEl) searchInputEl.value = searchParam;
                if (DOM.pageTitle) DOM.pageTitle.textContent = `Rezultate pentru "${searchParam}"`;
                if (DOM.pageSubtitle) DOM.pageSubtitle.style.display = 'none';
                if (DOM.sidebarElement) DOM.sidebarElement.style.display = 'none';
                
                const shopLayout = document.querySelector('.shop-layout-ultra');
                if (shopLayout) shopLayout.style.gridTemplateColumns = '1fr';
                if (DOM.mobileFilterTrigger) DOM.mobileFilterTrigger.style.display = 'none';
            }

            DOM.filterCheckboxes.forEach(cb => {
                cb.addEventListener('change', () => this.executeFilteringAndSorting());
            });

            this.initCustomSortDropdown();

            if (DOM.resetFiltersButton) DOM.resetFiltersButton.addEventListener('click', () => this.clearAllActiveFilters());
            if (DOM.triggerResetBtn) DOM.triggerResetBtn.addEventListener('click', () => this.clearAllActiveFilters());
            
            if (DOM.triggerSearchBtn) {
                DOM.triggerSearchBtn.addEventListener('click', () => {
                    const btn = document.querySelector('.search-btn');
                    if (btn) btn.click();
                });
            }

            this.executeFilteringAndSorting();
        },

        initCustomSortDropdown() {
            const wrapper = document.getElementById('custom-sort');
            if (!wrapper) return;
            
            const trigger = wrapper.querySelector('.custom-sort-trigger');
            const options = wrapper.querySelectorAll('.custom-option');
            const selectedText = wrapper.querySelector('.sort-selected-text');

            trigger.addEventListener('click', e => {
                e.stopPropagation();
                wrapper.classList.toggle('is-open');
            });
            
            document.addEventListener('click', () => wrapper.classList.remove('is-open'));

            options.forEach(option => {
                option.addEventListener('click', e => {
                    e.stopPropagation();
                    options.forEach(o => o.classList.remove('selected'));
                    option.classList.add('selected');
                    selectedText.textContent = option.textContent;
                    this.currentSortCriteria = option.getAttribute('data-value');
                    wrapper.classList.remove('is-open');
                    this.executeFilteringAndSorting();
                });
            });
        },

        executeFilteringAndSorting() {
            requestAnimationFrame(() => {
                const activeBrands     = Array.from(document.querySelectorAll('[data-filter-group="brand"] input:checked')).map(i => i.value);
                const activeStorages   = Array.from(document.querySelectorAll('[data-filter-group="storage"] input:checked')).map(i => i.value);
                const activeConditions = Array.from(document.querySelectorAll('[data-filter-group="condition"] input:checked')).map(i => i.value);

                const filtered = DOM.originalProductCards.filter(card => {
                    const brand     = card.getAttribute('data-brand') || '';
                    const storage   = card.getAttribute('data-storage') || '';
                    const condition = card.getAttribute('data-condition') || '';
                    const titleEl   = card.querySelector('h2');
                    const title     = titleEl ? titleEl.textContent.toLowerCase() : '';

                    const matchBrand     = activeBrands.length === 0     || activeBrands.includes(brand);
                    const matchStorage   = activeStorages.length === 0   || activeStorages.includes(storage);
                    const matchCondition = activeConditions.length === 0 || activeConditions.includes(condition);
                    const matchSearch    = this.searchQuery === '' || title.includes(this.searchQuery) || brand.toLowerCase().includes(this.searchQuery);

                    return matchBrand && matchStorage && matchCondition && matchSearch;
                });

                filtered.sort((a, b) => {
                    const pa = parseInt(a.getAttribute('data-price')) || 0;
                    const pb = parseInt(b.getAttribute('data-price')) || 0;
                    if (this.currentSortCriteria === 'price-asc')  return pa - pb;
                    if (this.currentSortCriteria === 'price-desc') return pb - pa;
                    if (this.currentSortCriteria === 'newest') {
                        return parseInt(b.getAttribute('data-date') || 0) - parseInt(a.getAttribute('data-date') || 0);
                    }
                    return 0;
                });

                this.filteredProductsArray = filtered;
                this.currentPage = 1;
                this.renderActiveFilterTags();
                this.renderCurrentPage('filter');
            });
        },

        renderActiveFilterTags() {
            if (!DOM.activeTagsContainer) return;
            DOM.activeTagsContainer.innerHTML = '';

            const activeBrands = Array.from(document.querySelectorAll('[data-filter-group="brand"] input:checked'));
            const activeConditions = Array.from(document.querySelectorAll('[data-filter-group="condition"] input:checked'));
            const activeStorages = Array.from(document.querySelectorAll('[data-filter-group="storage"] input:checked'));
            const allActive = [...activeBrands, ...activeConditions, ...activeStorages];

            allActive.forEach((input, idx) => {
                const labelEl = input.closest('label');
                const textEl = labelEl ? (labelEl.querySelector('.lbl-text') || labelEl.querySelector('.chip-ultra')) : null;
                const text = textEl ? textEl.textContent.trim() : input.value;
                
                const tag = document.createElement('span');
                tag.className = 'filter-tag';
                tag.innerHTML = `<span>${text}</span><button class="remove-tag" aria-label="Șterge filtru"><svg viewBox="0 0 24 24" width="10" height="10" stroke="currentColor" stroke-width="3" fill="none"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>`;
                tag.style.opacity = '0';
                tag.style.transform = 'translateY(-6px) scale(0.85)';
                
                setTimeout(() => {
                    tag.style.transition = 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
                    tag.style.opacity = '1';
                    tag.style.transform = 'translateY(0) scale(1)';
                }, idx * 50);
                
                tag.querySelector('.remove-tag').addEventListener('click', () => {
                    tag.style.transform = 'scale(0.8)';
                    tag.style.opacity = '0';
                    setTimeout(() => { input.checked = false; this.executeFilteringAndSorting(); }, 200);
                });
                
                DOM.activeTagsContainer.appendChild(tag);
            });

            if (allActive.length > 1) {
                const clearBtn = document.createElement('button');
                clearBtn.className = 'clear-all-tags';
                clearBtn.innerHTML = `<svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2.5" fill="none"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg> Șterge toate`;
                clearBtn.addEventListener('click', () => this.clearAllActiveFilters());
                setTimeout(() => { clearBtn.style.transition = 'all 0.3s ease'; DOM.activeTagsContainer.appendChild(clearBtn); }, allActive.length * 50 + 50);
            }
            
            this.updateMobileFilterBadge(allActive.length);
        },

        updateMobileFilterBadge(count) {
            if (!DOM.mobileFilterTrigger) return;
            let badge = DOM.mobileFilterTrigger.querySelector('.filter-count-badge');
            if (count > 0) {
                if (!badge) { 
                    badge = document.createElement('span'); 
                    badge.className = 'filter-count-badge'; 
                    DOM.mobileFilterTrigger.appendChild(badge); 
                }
                badge.textContent = count;
                badge.classList.remove('badge-pop'); 
                void badge.offsetWidth; 
                badge.classList.add('badge-pop');
            } else {
                if (badge) badge.remove();
            }
        },

        navigatePage(newPage, direction) {
            if (this.isAnimating) return;
            this.isAnimating = true;
            
            const currentCards = Array.from(DOM.gridContainer.querySelectorAll('.dark-product-card'));
            if (currentCards.length === 0) { 
                this.currentPage = newPage; 
                this.renderCurrentPage(direction); 
                this.isAnimating = false; 
                return; 
            }
            
            const exitClass = direction === 'next' ? 'card-exit-left' : 'card-exit-right';
            currentCards.forEach((card, i) => { 
                card.style.animationDelay = (i * 0.03) + 's'; 
                card.classList.add(exitClass); 
            });
            
            setTimeout(() => {
                this.currentPage = newPage;
                this.renderCurrentPage(direction);
                const gridTop = DOM.gridContainer.getBoundingClientRect().top + window.pageYOffset - 130;
                window.scrollTo({ top: Math.max(0, gridTop), behavior: 'smooth' });
                setTimeout(() => { this.isAnimating = false; }, 500);
            }, 310);
        },

        renderCurrentPage(direction) {
            const totalPages = Math.ceil(this.filteredProductsArray.length / this.itemsPerPage);
            if (this.currentPage > totalPages && totalPages > 0) this.currentPage = totalPages;
            const start = (this.currentPage - 1) * this.itemsPerPage;
            const toShow = this.filteredProductsArray.slice(start, start + this.itemsPerPage);

            DOM.gridContainer.innerHTML = '';
            let enterClass = direction === 'next' ? 'card-enter-right' : (direction === 'prev' ? 'card-enter-left' : 'card-enter-fade');

            toShow.forEach((card) => {
                const clone = card.cloneNode(true);
                clone.style.display = 'flex';
                clone.style.opacity = '0';
                clone.style.willChange = 'transform, opacity';
                DOM.gridContainer.appendChild(clone);
            });

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    const newCards = Array.from(DOM.gridContainer.children);
                    newCards.forEach((clone, i) => {
                        clone.style.opacity = '';
                        clone.style.animationFillMode = 'both';
                        clone.style.animationDelay = (i * 0.06) + 's';
                        clone.classList.add(enterClass);
                    });
                    if (DOM.resultsCounterNode) DOM.resultsCounterNode.textContent = this.filteredProductsArray.length;
                });
            });

            if (DOM.emptyStateMessage) {
                if (this.filteredProductsArray.length === 0) {
                    DOM.emptyStateMessage.style.display = 'flex';
                    DOM.emptyStateMessage.classList.remove('hidden');
                    
                    if (this.searchQuery !== '') {
                        // Varianta pentru cautare ratata
                        DOM.emptyStateMessage.innerHTML = `
                            <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding: 40px 20px;">
                                <div style="width: 80px; height: 80px; border-radius: 50%; background: #fee2e2; color: #dc2626; display:flex; align-items:center; justify-content:center; margin-bottom: 24px;">
                                    <svg viewBox="0 0 24 24" width="32" height="32" stroke="currentColor" stroke-width="2" fill="none"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                                </div>
                                <h3 style="font-size: 24px; font-weight: 800; margin-bottom: 12px; color: #1d1d1f;">Niciun rezultat găsit</h3>
                                <p style="font-size: 15px; color: #86868b; margin-bottom: 30px; max-width: 400px;">Ne pare rău, nu avem produse pentru <strong>"${this.searchQuery}"</strong>.</p>
                                <button id="st-cauta-btn" style="background: var(--color-accent); color: white; border: none; padding: 14px 32px; border-radius: 12px; font-weight: 700; font-size: 15px; cursor: pointer; transition: 0.2s;">CAUTĂ DIN NOU</button>
                            </div>
                        `;
                        document.getElementById('st-cauta-btn').addEventListener('click', () => {
                            const btn = document.querySelector('.search-btn'); if (btn) btn.click();
                        });
                    } else {
                        // Varianta pentru filtru ratat (Stoc zero)
                        DOM.emptyStateMessage.innerHTML = `
                            <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding: 40px 20px;">
                                <div style="width: 80px; height: 80px; border-radius: 50%; background: #f5f5f7; color: #86868b; display:flex; align-items:center; justify-content:center; margin-bottom: 24px;">
                                    <svg viewBox="0 0 24 24" width="32" height="32" stroke="currentColor" stroke-width="2" fill="none"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
                                </div>
                                <h3 style="font-size: 24px; font-weight: 800; margin-bottom: 12px; color: #1d1d1f;">Niciun produs găsit</h3>
                                <p style="font-size: 15px; color: #86868b; margin-bottom: 30px; max-width: 400px;">Nu avem stoc pentru combinația de filtre aleasă.</p>
                                <button id="st-reset-btn" style="background: #1d1d1f; color: white; border: none; padding: 14px 32px; border-radius: 12px; font-weight: 700; font-size: 15px; cursor: pointer; transition: 0.2s;">RESETEAZĂ FILTRELE</button>
                            </div>
                        `;
                        document.getElementById('st-reset-btn').addEventListener('click', () => {
                            this.clearAllActiveFilters();
                        });
                    }
                } else {
                    DOM.emptyStateMessage.style.display = 'none';
                    DOM.emptyStateMessage.classList.add('hidden');
                }
            }

            this.renderPaginationUI(totalPages);
            this.rebindAddToCartButtons();
        },

        renderPaginationUI(totalPages) {
            let container = document.getElementById('dynamic-pagination-wrap');
            if (!container) { 
                container = document.createElement('div'); 
                container.id = 'dynamic-pagination-wrap'; 
                container.className = 'pagination-ultra'; 
                DOM.gridContainer.parentNode.insertBefore(container, DOM.gridContainer.nextSibling); 
            }
            container.innerHTML = '';
            
            if (totalPages <= 1) return;
            
            const prevBtn = document.createElement('button'); 
            prevBtn.className = 'page-btn page-btn-arrow' + (this.currentPage === 1 ? ' disabled' : ''); 
            prevBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none"><polyline points="15 18 9 12 15 6"/></svg>';
            prevBtn.addEventListener('click', () => { if (this.currentPage > 1) this.navigatePage(this.currentPage - 1, 'prev'); });
            container.appendChild(prevBtn);
            
            this.getPaginationRange(this.currentPage, totalPages).forEach(item => {
                if (item === '...') { 
                    const dots = document.createElement('span'); 
                    dots.className = 'page-dots'; 
                    dots.textContent = '…'; 
                    container.appendChild(dots); 
                } else { 
                    const btn = document.createElement('button'); 
                    btn.className = 'page-btn' + (this.currentPage === item ? ' active' : ''); 
                    btn.textContent = item; 
                    btn.addEventListener('click', () => { 
                        const dir = item > this.currentPage ? 'next' : 'prev'; 
                        this.navigatePage(item, dir); 
                    }); 
                    container.appendChild(btn); 
                }
            });
            
            const nextBtn = document.createElement('button'); 
            nextBtn.className = 'page-btn page-btn-arrow' + (this.currentPage === totalPages ? ' disabled' : ''); 
            nextBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none"><polyline points="9 18 15 12 9 6"/></svg>';
            nextBtn.addEventListener('click', () => { if (this.currentPage < totalPages) this.navigatePage(this.currentPage + 1, 'next'); });
            container.appendChild(nextBtn);
        },

        getPaginationRange(current, total) {
            if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
            if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
            if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
            return [1, '...', current - 1, current, current + 1, '...', total];
        },

        rebindAddToCartButtons() {
            DOM.gridContainer.querySelectorAll('.cartBtn:not(.disabled)').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    if (btn.classList.contains('is-added')) { window.location.href = '../cos/cos.html'; return; }

                    const title = btn.getAttribute('data-nume');
                    const price = parseInt(btn.getAttribute('data-pret'));
                    const variant = btn.getAttribute('data-variant');
                    const img = btn.getAttribute('data-img');
                    const stocMax = parseInt(btn.getAttribute('data-stoc')) || 0;

                    let cart = [];
                    try { cart = JSON.parse(localStorage.getItem('ovifone_cart') || '[]'); } catch (err) { cart = []; }

                    let qtyInCosDeja = 0;
                    const existentItem = cart.find(i => i.title === title && i.variant === variant);
                    if (existentItem) qtyInCosDeja = existentItem.qty;

                    if (qtyInCosDeja + 1 > stocMax) {
                        showNotification(`Nu poți adăuga. Stoc maxim: ${stocMax} bucăți.`, true);
                        return;
                    }

                    if (existentItem) {
                        existentItem.qty++;
                    } else {
                        cart.push({ title, price, variant, img, qty: 1 });
                    }

                    localStorage.setItem('ovifone_cart', JSON.stringify(cart));
                    window.dispatchEvent(new Event('cartUpdated'));

                    showNotification(`Adăugat în coș: ${title}`, false);
                    btn.classList.add('is-adding');
                    setTimeout(() => {
                        btn.classList.remove('is-adding');
                        btn.classList.add('is-added');
                        btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.5" fill="none" style="margin-right:8px;"><polyline points="20 6 9 17 4 12"/></svg>VEZI COȘUL';
                    }, 800);
                });
            });
        },

        clearAllActiveFilters() {
            DOM.filterCheckboxes.forEach(cb => { cb.checked = false; });
            this.searchQuery = '';
            
            if (DOM.pageTitle) DOM.pageTitle.textContent = 'Telefoane';
            if (DOM.pageSubtitle) DOM.pageSubtitle.style.display = 'block';
            
            const searchInputEl = document.querySelector('.search-input');
            if (searchInputEl) searchInputEl.value = '';
            if (DOM.sidebarElement) DOM.sidebarElement.style.display = '';
            
            const shopLayout = document.querySelector('.shop-layout-ultra');
            if (shopLayout) shopLayout.style.gridTemplateColumns = '';
            if (DOM.mobileFilterTrigger) DOM.mobileFilterTrigger.style.display = '';
            
            window.history.replaceState({}, document.title, window.location.pathname);
            this.executeFilteringAndSorting();
        }
    };

    // INIȚIALIZARE TOTALĂ
    GlobalCartSync.init();
    SidebarControl.init();
    ProductEngine.init();
});