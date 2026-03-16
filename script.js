import { supabase } from './config.js'; // Conectarea la baza de date

document.addEventListener('DOMContentLoaded', async () => {
    // 1. REVEAL ANIMATIONS
    const revealElements = document.querySelectorAll('[data-reveal="true"]');
    const revealOptions = { threshold: 0.15, rootMargin: "0px 0px -50px 0px" };
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;
                const delay = element.getAttribute('data-delay') || 0;
                setTimeout(() => element.classList.add('is-revealed'), parseInt(delay));
                observer.unobserve(element);
            }
        });
    }, revealOptions);
    revealElements.forEach(el => revealObserver.observe(el));

    // 2. NAVBAR SCROLL — doar clasa, fara override de culoare (culoarea e in navbar.js)
    const globalNav = document.getElementById('global-nav');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 20) {
            globalNav?.classList.add('is-scrolled');
        } else {
            globalNav?.classList.remove('is-scrolled');
        }
    }, { passive: true });

    // 3. PRODUCT CAROUSEL - GENERAT DINAMIC DIN BAZA DE DATE SUPABASE
    const track = document.getElementById('phones-track');
    const btnPrev = document.querySelector('.prev-btn');
    const btnNext = document.querySelector('.next-btn');

    if (track) {
        try {
            // Extragem DOAR telefoanele din baza ta de date care sunt in stoc
           const { data: telefoane, error } = await supabase
                .from('produse')
                .select('*')
                .eq('categorie', 'telefoane') // REPARAT: Acum caută exact categoria ta!
                // .gt('stoc', 0) 
                .limit(8);

            if (error) throw error;

            if (telefoane && telefoane.length > 0) {
                // Generam cartonasul pentru fiecare telefon gasit
                track.innerHTML = telefoane.map((tel, index) => {
                    
                    // Logica inteligenta pentru Banderola Diagonala (Ribbon)
                    let ribbonHtml = '';
                    if (tel.pret_vechi && tel.pret_vechi > tel.pret) {
                        // Daca are pret vechi mai mare, automat e la REDUCERE
                        ribbonHtml = `<div class="corner-ribbon">Sale!</div>`;
                    } else if (index === 0 || index === 2) {
                        // Daca nu are reducere, punem un badge albastru cu NOU la primele din lista (poti scoate daca nu vrei)
                        ribbonHtml = `<div class="corner-ribbon nou">Nou!</div>`;
                    }

                    // Formatarea corecta a pretului (cu punct pentru mii)
                    const pretFormatat = tel.pret ? tel.pret.toLocaleString('ro-RO') + ' lei' : '';
                    const pretVechiFormatat = tel.pret_vechi ? tel.pret_vechi.toLocaleString('ro-RO') + ' lei' : '';

                    return `
    <div class="premium-card">
        <a href="telefoane/produs/produs.html?id=${tel.id}" class="premium-card-inner" style="text-decoration: none; color: inherit; display: flex; flex-direction: column; height: 100%;">
            ${ribbonHtml}
            <div class="premium-media">
                <img src="${tel.imagine_url}" alt="${tel.nume}" loading="lazy">
            </div>
            <div class="premium-info">
                <h3 class="premium-name">${tel.nume}</h3>
                <div class="premium-pricing">
                    <span class="price-current">${pretFormatat}</span>
                    ${tel.pret_vechi && tel.pret_vechi > tel.pret ? `<span class="price-old">${pretVechiFormatat}</span>` : ''}
                </div>
            </div>
        </a>
    </div>
`;
                }).join('');
            } else {
                track.innerHTML = `<p style="padding: 20px; font-weight: 500; text-align: center; width: 100%;">Nu există telefoane în stoc momentan.</p>`;
            }
        } catch (err) {
            console.error("Eroare la încărcarea telefoanelor pe pagina principală:", err);
            track.innerHTML = `<p style="padding: 20px; color: red;">A apărut o eroare la conexiunea cu magazinul.</p>`;
        }

        // Activăm mecanismul de rotire (carousel) DOAR după ce s-au adăugat produsele pe ecran
        if (btnPrev && btnNext) {
            let scrollAmount = track.offsetWidth > 800 ? 320 : 300;
            let autoPlayTimer;

            const moveNext = () => {
                const maxScrollLeft = track.scrollWidth - track.clientWidth;
                if (track.scrollLeft >= maxScrollLeft - 10) track.scrollTo({ left: 0, behavior: 'smooth' });
                else track.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            };
            const startPlay = () => { autoPlayTimer = setInterval(moveNext, 2500); };
            const stopPlay = () => { clearInterval(autoPlayTimer); };

            btnNext.addEventListener('click', () => { stopPlay(); moveNext(); startPlay(); });
            btnPrev.addEventListener('click', () => { stopPlay(); track.scrollBy({ left: -scrollAmount, behavior: 'smooth' }); startPlay(); });

            track.addEventListener('mouseenter', stopPlay);
            track.addEventListener('mouseleave', startPlay);
            track.addEventListener('touchstart', stopPlay, {passive: true});
            track.addEventListener('touchend', startPlay, {passive: true});
            startPlay();

            track.addEventListener('scroll', () => {
                const maxScrollLeft = track.scrollWidth - track.clientWidth;
                if (track.scrollLeft <= 0) { btnPrev.style.opacity = '0.5'; btnPrev.style.pointerEvents = 'none'; } 
                else { btnPrev.style.opacity = '1'; btnPrev.style.pointerEvents = 'auto'; }

                if (track.scrollLeft >= maxScrollLeft - 5) { btnNext.style.opacity = '0.5'; btnNext.style.pointerEvents = 'none'; } 
                else { btnNext.style.opacity = '1'; btnNext.style.pointerEvents = 'auto'; }
            }, { passive: true });
            
            setTimeout(() => track.dispatchEvent(new Event('scroll')), 150);
        }
    }

    // 4. SISTEMUL INTELIGENT DE CAUTARE (TRENDS & ANALYTICS)
    const searchBtn = document.querySelector('.search-btn');
    const searchModal = document.getElementById('search-modal');
    const closeBtn = document.querySelector('.close-btn');
    const searchInput = document.querySelector('.search-input');
    const searchSubmitBtn = document.querySelector('.search-submit');
    const suggestionsContainer = document.getElementById('dynamic-search-suggestions');

    if (searchBtn && searchModal && closeBtn && searchInput) {
        const updatePopularSearches = () => {
            if (!suggestionsContainer) return;
            let trends = JSON.parse(localStorage.getItem('ovi_search_trends') || '{}');
            let sortedTrends = Object.entries(trends).sort((a, b) => b[1] - a[1]);
            let top3 = sortedTrends.slice(0, 3).map(item => item[0]);

            if (top3.length === 0) {
                top3 = ['iPhone 15 Pro', 'Samsung Galaxy S24', 'Căști Wireless'];
            }

            let html = '<span class="suggestion-title">Căutări populare:</span>';
            top3.forEach(term => {
                const displayTerm = term.charAt(0).toUpperCase() + term.slice(1);
                html += `<button type="button" class="suggestion-tag">${displayTerm}</button>`;
            });
            suggestionsContainer.innerHTML = html;
        };

        const openSearch = () => {
            updatePopularSearches();
            searchModal.classList.add('is-active');
            document.body.style.overflow = 'hidden';
            setTimeout(() => searchInput.focus(), 100);
        };

        const closeSearch = () => {
            searchModal.classList.remove('is-active');
            document.body.style.overflow = '';
            searchInput.value = '';
        };

        const executeSearch = () => {
            const query = searchInput.value.trim();
            if (query !== '') {
                const safeQuery = query.toLowerCase();
                let trends = JSON.parse(localStorage.getItem('ovi_search_trends') || '{}');
                trends[safeQuery] = (trends[safeQuery] || 0) + 1;
                localStorage.setItem('ovi_search_trends', JSON.stringify(trends));

                const navElement = document.querySelector('ovifone-nav');
                const baseUrl = navElement ? navElement.getAttribute('base') : './';
                window.location.href = baseUrl + 'cautare.html?search=' + encodeURIComponent(query);
            }
        };
        searchBtn.addEventListener('click', openSearch);
        closeBtn.addEventListener('click', closeSearch);
        if (searchSubmitBtn) searchSubmitBtn.addEventListener('click', executeSearch);

        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') executeSearch();
            if (e.key === 'Escape') closeSearch();
        });

        searchModal.addEventListener('click', (e) => {
            if (e.target === searchModal) closeSearch();
            const tag = e.target.closest('.suggestion-tag');
            if (tag) {
                e.preventDefault();
                searchInput.value = tag.textContent.trim();
                executeSearch();
            }
        });
    }

    // 5. MOBILE MENU TOGGLE
    const menuToggle = document.querySelector('.menu-toggle');
    if (menuToggle && globalNav) {
        menuToggle.addEventListener('click', () => {
            globalNav.classList.toggle('menu-open');
            if (globalNav.classList.contains('menu-open')) {
                document.body.style.overflow = 'hidden';
            } else {
                document.body.style.overflow = '';
            }
        });
    }
});

// 6. GLOBAL CART BADGE SYSTEM
document.addEventListener('DOMContentLoaded', () => {
    const updateGlobalBadge = () => {
        const badges = document.querySelectorAll('.cart-badge');
        const data = localStorage.getItem('ovifone_cart');
        let totalItems = 0;

        if (data) {
            const cart = JSON.parse(data);
            for (let i = 0; i < cart.length; i++) {
                totalItems += cart[i].qty;
            }
        }

        badges.forEach(badge => {
            if (totalItems > 0) {
                badge.textContent = totalItems;
                badge.style.display = 'flex';
                badge.style.background = '#ff5930'; 
                badge.style.color = 'white';
            } else {
                badge.style.display = 'none';
            }
        });
    };

    updateGlobalBadge();
    window.addEventListener('storage', updateGlobalBadge);
    window.addEventListener('cartUpdated', updateGlobalBadge);
});

// 7. SISTEM GLOBAL DE COOKIES
document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('ovi_cookies_preferences')) return;

    const cookieBanner = document.createElement('div');
    cookieBanner.className = 'cookie-banner';
    cookieBanner.innerHTML = `
        <div class="cookie-header">
            <div class="cookie-icon">
                <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"></path><path d="M8.5 8.5v.01"></path><path d="M16 12.5v.01"></path><path d="M12 16v.01"></path><path d="M11 12v.01"></path><path d="M8 14v.01"></path>
                </svg>
            </div>
            <h4 class="cookie-title">Respectăm intimitatea ta</h4>
        </div>
        <p class="cookie-text">Folosim cookie-uri pentru a-ți oferi cea mai bună experiență pe site. Continuând navigarea, ești de acord cu politica noastră.</p>
        <div class="cookie-actions">
            <button class="cookie-btn cookie-btn-outline" id="cookie-settings-btn">Setări</button>
            <button class="cookie-btn cookie-btn-primary" id="cookie-accept-all-btn">Acceptă toate</button>
        </div>
    `;

    const cookieModalOverlay = document.createElement('div');
    cookieModalOverlay.className = 'cookie-modal-overlay';
    cookieModalOverlay.innerHTML = `
        <div class="cookie-modal">
            <div class="cm-header">
                <h3>Setări Confidențialitate</h3>
                <button class="cm-close" id="cm-close-btn"><svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
            </div>
            <div class="cm-body">
                <p class="cm-desc">Când vizitezi site-ul nostru, stocăm informații prin intermediul browser-ului tău.</p>
                <div class="cm-row">
                    <div class="cm-info">
                        <h4>Strict Necesare <span class="required-badge">Obligatoriu</span></h4>
                        <p>Aceste cookie-uri sunt esențiale. Nu pot fi oprite.</p>
                    </div>
                    <label class="ios-switch"><input type="checkbox" checked disabled><span class="ios-slider"></span></label>
                </div>
                <div class="cm-row">
                    <div class="cm-info">
                        <h4>Analiză și Performanță</h4>
                    </div>
                    <label class="ios-switch"><input type="checkbox" id="cookie-analytics" checked><span class="ios-slider"></span></label>
                </div>
                <div class="cm-row">
                    <div class="cm-info">
                        <h4>Marketing</h4>
                    </div>
                    <label class="ios-switch"><input type="checkbox" id="cookie-marketing"><span class="ios-slider"></span></label>
                </div>
            </div>
            <div class="cm-footer">
                <button class="cookie-btn cookie-btn-outline" style="flex: none; padding: 0 20px;" id="cm-save-btn">Salvează preferințele</button>
                <button class="cookie-btn cookie-btn-primary" style="flex: none; padding: 0 24px;" id="cm-accept-all-btn">Permite toate</button>
            </div>
        </div>
    `;

    document.body.appendChild(cookieBanner);
    document.body.appendChild(cookieModalOverlay);
    setTimeout(() => { cookieBanner.classList.add('show'); }, 1000);

    function saveCookies(analytics, marketing) {
        localStorage.setItem('ovi_cookies_preferences', JSON.stringify({ necessary: true, analytics, marketing, timestamp: new Date().toISOString() }));
        cookieBanner.classList.remove('show');
        cookieModalOverlay.classList.remove('show');
        setTimeout(() => { cookieBanner.remove(); cookieModalOverlay.remove(); document.body.style.overflow = ''; }, 500);
    }

    document.getElementById('cookie-accept-all-btn').addEventListener('click', () => saveCookies(true, true));
    document.getElementById('cookie-settings-btn').addEventListener('click', () => { cookieBanner.classList.remove('show'); cookieModalOverlay.classList.add('show'); document.body.style.overflow = 'hidden'; });
    document.getElementById('cm-close-btn').addEventListener('click', () => { cookieModalOverlay.classList.remove('show'); document.body.style.overflow = ''; cookieBanner.classList.add('show'); });
    document.getElementById('cm-accept-all-btn').addEventListener('click', () => saveCookies(true, true));
    document.getElementById('cm-save-btn').addEventListener('click', () => saveCookies(document.getElementById('cookie-analytics').checked, document.getElementById('cookie-marketing').checked));
    cookieModalOverlay.addEventListener('click', (e) => { if (e.target === cookieModalOverlay) { cookieModalOverlay.classList.remove('show'); document.body.style.overflow = ''; cookieBanner.classList.add('show'); }});
});