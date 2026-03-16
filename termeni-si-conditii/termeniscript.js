document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    // 1. ANIMATII DE INTRARE LA SCROLL
    const revealElements = document.querySelectorAll('[data-reveal="true"]');
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const delay = el.getAttribute('data-delay') || 0;
                setTimeout(() => el.classList.add('is-revealed'), parseInt(delay));
                observer.unobserve(el);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -20px 0px" });
    
    revealElements.forEach(el => revealObserver.observe(el));

    // 2. SCROLL SPY (Sincronizarea Cuprinsului cu sectiunea vizibila)
    const sections = document.querySelectorAll('.l-section');
    const navLinks = document.querySelectorAll('.ls-nav a');

    // Functie pt a sterge clasa activa de pe toate linkurile
    function removeActiveClasses() {
        navLinks.forEach(link => link.classList.remove('active'));
    }

    // Observer pentru a vedea ce sectiune este pe ecran
    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                removeActiveClasses();
                const id = entry.target.getAttribute('id');
                const activeLink = document.querySelector(`.ls-nav a[href="#${id}"]`);
                if (activeLink) {
                    activeLink.classList.add('active');
                }
            }
        });
    }, { 
        // Se declanseaza cand sectiunea ajunge in zona de sus-mijloc a ecranului
        rootMargin: "-120px 0px -60% 0px" 
    });

    sections.forEach(section => sectionObserver.observe(section));

    // 3. SMOOTH SCROLL LA CLICK PE CUPRINS
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            const targetSection = document.getElementById(targetId);
            
            if (targetSection) {
                // Scroll lin catre sectiune
                targetSection.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });
});