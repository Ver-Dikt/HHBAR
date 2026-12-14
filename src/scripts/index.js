document.addEventListener('DOMContentLoaded', () => {
    const lockPageScroll = () => document.body.classList.add('modal-open');
    const unlockPageScroll = () => document.body.classList.remove('modal-open');
    window.hhbarLockPageScroll = lockPageScroll;
    window.hhbarUnlockPageScroll = unlockPageScroll;

    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    let modalReturnFocus = null;

    function getFocusableElements(container) {
        return Array.from(container.querySelectorAll(focusableSelector)).filter(el => el.offsetParent !== null || el === document.activeElement);
    }

    function openModal(modal, opener = document.activeElement, focusTarget = null) {
        if (!modal) return;
        modalReturnFocus = opener instanceof HTMLElement ? opener : document.activeElement;
        modal.classList.add('active');
        lockPageScroll();
        window.setTimeout(() => {
            const target = focusTarget || getFocusableElements(modal)[0] || modal;
            target?.focus?.({ preventScroll: true });
        }, 0);
    }

    function closeModal(modal) {
        if (!modal?.classList.contains('active')) return;
        modal.classList.remove('active');
        if (!document.querySelector('.gallery-modal.active')) unlockPageScroll();
        modalReturnFocus?.focus?.({ preventScroll: true });
        modalReturnFocus = null;
    }

    function trapFocus(e, modal) {
        if (e.key !== 'Tab' || !modal?.classList.contains('active')) return;
        const focusable = getFocusableElements(modal);
        if (!focusable.length) { e.preventDefault(); return; }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    // =========================================
    // PARTICLE BACKGROUND
    // =========================================
    const pCanvas = document.getElementById('particleCanvas');
    const particlesEnabled = window.innerWidth > 768 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
    const particleHero = document.getElementById('home');
    const particleHeroBounds = particleHero?.getBoundingClientRect();
    let particlesVisible = !particleHeroBounds || (particleHeroBounds.bottom > 0 && particleHeroBounds.top < innerHeight);
    if (!particlesEnabled) pCanvas.hidden = true;
    const pCtx = pCanvas.getContext('2d');
    let particles = [];
    let pMouse = { x: null, y: null, radius: 150 };
    let animationId;

    function resizePCanvas() {
        pCanvas.width = window.innerWidth;
        pCanvas.height = window.innerHeight;
    }
    resizePCanvas();
    window.addEventListener('resize', resizePCanvas);

    class Particle {
        constructor() {
            this.x = Math.random() * pCanvas.width;
            this.y = Math.random() * pCanvas.height;
            this.size = Math.random() * 2 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.5;
            this.speedY = (Math.random() - 0.5) * 0.5;
            this.color = Math.random() > 0.5 ? 'rgba(0, 243, 255, ' : 'rgba(255, 0, 255, ';
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0 || this.x > pCanvas.width) this.speedX *= -1;
            if (this.y < 0 || this.y > pCanvas.height) this.speedY *= -1;

            if (pMouse.x != null) {
                let dx = pMouse.x - this.x;
                let dy = pMouse.y - this.y;
                let distance = Math.sqrt(dx*dx + dy*dy);
                if (distance < pMouse.radius) {
                    const force = (pMouse.radius - distance) / pMouse.radius;
                    this.x -= dx * force * 0.02;
                    this.y -= dy * force * 0.02;
                }
            }
        }
        draw() {
            pCtx.fillStyle = this.color + (Math.random() * 0.3 + 0.2) + ')';
            pCtx.beginPath();
            pCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            pCtx.fill();
        }
    }

    function initParticles() {
        particles = [];
        const count = particlesEnabled ? 48 : 0;
        for (let i = 0; i < count; i++) particles.push(new Particle());
    }
    initParticles();

    function connectParticles() {
        const maxDist = 120;
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                let dx = particles[i].x - particles[j].x;
                let dy = particles[i].y - particles[j].y;
                let dist = Math.sqrt(dx*dx + dy*dy);
                if (dist < maxDist) {
                    pCtx.strokeStyle = 'rgba(0, 243, 255, ' + (0.1 * (1 - dist/maxDist)) + ')';
                    pCtx.lineWidth = 0.5;
                    pCtx.beginPath();
                    pCtx.moveTo(particles[i].x, particles[i].y);
                    pCtx.lineTo(particles[j].x, particles[j].y);
                    pCtx.stroke();
                }
            }
        }
    }

    let lastParticleFrame = 0;
    function animateParticles(now = 0) {
        if (!particlesEnabled || document.hidden || !particlesVisible) return;
        if (now - lastParticleFrame >= 1000 / 30) {
            lastParticleFrame = now;
            pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
            particles.forEach(p => { p.update(); p.draw(); });
            connectParticles();
        }
        animationId = requestAnimationFrame(animateParticles);
    }
    animateParticles();
    if (particleHero && 'IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            if (particlesVisible === entry.isIntersecting) return;
            particlesVisible = entry.isIntersecting;
            cancelAnimationFrame(animationId);
            if (particlesVisible && !document.hidden) animationId = requestAnimationFrame(animateParticles);
        }).observe(particleHero);
    }

    document.addEventListener('mousemove', (e) => {
        if (!particlesVisible) return;
        pMouse.x = e.clientX;
        pMouse.y = e.clientY;
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            cancelAnimationFrame(animationId);
        } else if (particlesEnabled && particlesVisible) {
            animationId = requestAnimationFrame(animateParticles);
        }
    });

    // =========================================
    // MAGNETIC BUTTONS
    // =========================================
    function bindMagneticButton(btn) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        if (btn.dataset.magneticReady) return;
        btn.dataset.magneticReady = 'true';
        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
        });
        btn.addEventListener('mouseleave', () => {
            btn.style.transform = 'translate(0, 0)';
        });
        btn.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            ripple.classList.add('ripple');
            const rect = this.getBoundingClientRect();
            ripple.style.left = (e.clientX - rect.left) + 'px';
            ripple.style.top = (e.clientY - rect.top) + 'px';
            this.appendChild(ripple);
            setTimeout(() => ripple.remove(), 600);
        });
    }

    document.querySelectorAll('.magnetic-btn').forEach(bindMagneticButton);

    // =========================================
    // THEME TOGGLE
    // =========================================
    const footerThemeToggle = document.getElementById('footerThemeToggle');
    const body = document.body;
    footerThemeToggle.addEventListener('click', () => {
        body.classList.toggle('magenta-mode');
        const isMagenta = body.classList.contains('magenta-mode');
        footerThemeToggle.textContent = isMagenta ? 'Акцент: пурпурный' : 'Акцент: бирюзовый';
        footerThemeToggle.setAttribute('aria-label', 'Сменить цветовой акцент');
    });

    // =========================================
    // MOBILE MENU
    // =========================================
    const menuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');

    const setMobileNavOpen = (open) => {
        navLinks.classList.toggle('active', open);
        menuBtn.setAttribute('aria-expanded', open);
        menuBtn.setAttribute('aria-label', open ? 'Закрыть навигацию' : 'Открыть навигацию');
        menuBtn.innerHTML = open ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
    };

    menuBtn.addEventListener('click', () => {
        setMobileNavOpen(!navLinks.classList.contains('active'));
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && navLinks.classList.contains('active')) {
            setMobileNavOpen(false);
            menuBtn.focus();
        }
    });

    document.querySelectorAll('.nav-links a, .mobile-nav a').forEach(link => {
        link.addEventListener('click', () => {
            setMobileNavOpen(false);
            document.querySelectorAll('.nav-links a, .mobile-nav a').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });

    // =========================================
    // EVENTS FROM JSON
    // =========================================
    const eventsGrid = document.getElementById('eventsGrid');

    function createEventCard(event) {
        const card = document.createElement('article');
        card.className = 'event-card';

        const poster = document.createElement('img');
        poster.className = 'event-poster';
        poster.alt = event.title;
        poster.loading = 'lazy';
        poster.decoding = 'async';
        const posterButton = document.createElement('button');
        posterButton.type = 'button';
        posterButton.className = 'event-poster-button';
        posterButton.setAttribute('aria-label', 'Подробнее: ' + event.title);
        posterButton.setAttribute('aria-expanded', 'false');
        posterButton.append(poster);

        const info = document.createElement('div');
        info.className = 'event-info';
        const date = document.createElement('time');
        date.dateTime = event.datetime;
        date.textContent = event.date;
        const title = document.createElement('h3');
        title.textContent = event.title;
        info.append(date, title);

        if (event.description.length) {
            const lines = event.description.flatMap(paragraph => paragraph.split('\n')).map(line => line.trim()).filter(Boolean);
            const first = lines.find(line => line.length > 45 && !line.startsWith('Билеты:')) || lines[0] || '';
            const preview = document.createElement('p');
            preview.className = 'event-preview';
            preview.textContent = first;
            info.append(preview);

            const details = document.createElement('details');
            details.className = 'event-description';
            const summary = document.createElement('summary');
            const more = document.createElement('span');
            more.className = 'event-more';
            more.textContent = 'Подробнее';
            const less = document.createElement('span');
            less.className = 'event-less';
            less.textContent = 'Свернуть';
            summary.append(more, less);
            details.append(summary);

            const full = document.createElement('div');
            full.className = 'event-full-description';
            for (const text of event.description) {
                const paragraph = document.createElement('p');
                paragraph.textContent = text;
                full.append(paragraph);
            }
            details.append(full);
            info.append(details);

            posterButton.addEventListener('click', () => { details.open = !details.open; });
            details.addEventListener('toggle', () => {
                posterButton.setAttribute('aria-expanded', String(details.open));
            });
        } else {
            posterButton.disabled = true;
        }

        if (!event.archived) {
            const booking = document.createElement('a');
            booking.href = event.bookingUrl;
            booking.className = 'btn';
            booking.textContent = 'Забронировать столик';
            info.append(booking);
        }
        card.append(posterButton, info);
        poster.addEventListener('error', () => {
            posterButton.classList.add('event-poster-unavailable');
            posterButton.removeChild(poster);
            const placeholder = document.createElement('span');
            placeholder.textContent = 'Афиша пока недоступна';
            posterButton.append(placeholder);
        }, { once: true });
        poster.src = event.image;
        return card;
    }

    async function loadEvents() {
        if (!eventsGrid) return;
        try {
            let data = window.HHBAR_EVENTS;
            if (!Array.isArray(data)) {
                const response = await fetch('src/data/events.json', { cache: 'no-store' });
                if (!response.ok) throw new Error(`events.json ${response.status}`);
                data = await response.json();
            }
            if (!Array.isArray(data)) return;
            const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
            const events = data.slice(0, 100).map(item => HHData.eventData(item, location.href, today))
                .filter(Boolean).sort((a, b) => a.datetime.localeCompare(b.datetime));
            const upcoming = events.filter(event => !event.archived);
            const archived = events.filter(event => event.archived).reverse();
            if (upcoming.length) eventsGrid.replaceChildren(...upcoming.map(createEventCard));
            const archive = document.getElementById('eventsArchive');
            const archiveGrid = document.getElementById('eventsArchiveGrid');
            archiveGrid.replaceChildren(...archived.map(createEventCard));
            archive.hidden = archived.length === 0;
        } catch (error) {
            console.warn('Не удалось обновить афишу', error);
        }
    }

    loadEvents();

    // =========================================
    // GALLERY SLIDER MODAL
    // =========================================
    const galleryModal = document.getElementById('galleryModal');
    const modalSlides = document.querySelectorAll('.modal-gallery-slide');
    const modalPrevBtn = document.getElementById('modalPrevBtn');
    const modalNextBtn = document.getElementById('modalNextBtn');
    const modalCounter = document.getElementById('modalCounter');
    const closeGalleryModal = document.getElementById('closeGalleryModal');
    const galleryItems = document.querySelectorAll('.gallery-item');
    let currentModalSlide = 0;
    let currentGallerySet = 0;

    function showModalSlide(index) {
        modalSlides.forEach(slide => slide.classList.remove('active'));
        modalSlides[index].classList.add('active');
        modalCounter.textContent = `${index + 1} / ${modalSlides.length}`;
        currentModalSlide = index;
    }

    galleryItems.forEach((item) => {
        item.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            item.click();
        });
        item.addEventListener('click', () => {
            currentGallerySet = parseInt(item.dataset.galleryIndex);
            modalSlides.forEach((slide, slideIndex) => {
                const imgPath = `img/gallery/g${currentGallerySet + 1}/${slideIndex + 1}.jpg`;
                slide.style.backgroundImage = `url('${imgPath}')`;
            });
            currentModalSlide = 0;
            showModalSlide(0);
            openModal(galleryModal, item, closeGalleryModal);
        });
    });

    modalPrevBtn.addEventListener('click', () => {
        currentModalSlide = (currentModalSlide - 1 + modalSlides.length) % modalSlides.length;
        showModalSlide(currentModalSlide);
    });

    modalNextBtn.addEventListener('click', () => {
        currentModalSlide = (currentModalSlide + 1) % modalSlides.length;
        showModalSlide(currentModalSlide);
    });

    closeGalleryModal.addEventListener('click', () => {
        closeModal(galleryModal);
    });

    galleryModal.addEventListener('click', (e) => {
        if(e.target === galleryModal) {
            closeModal(galleryModal);
        }
    });

    document.addEventListener('keydown', (e) => {
        const activeModal = document.querySelector('.gallery-modal.active');
        if (!activeModal) return;
        if (e.key === 'Escape') closeModal(activeModal);
        trapFocus(e, activeModal);
    });

    // TOAST NOTIFICATION
    function showToast(message, isError = false) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = 'toast' + (isError ? ' error' : '');
        toast.classList.add('active');
        setTimeout(() => toast.classList.remove('active'), 4000);
    }

    // =========================================
    // SCROLL TEXT REVEAL
    // =========================================
    function initTextReveal() {
        document.querySelectorAll('.reveal-text').forEach(el => {
            const text = el.textContent;
            el.innerHTML = '';
            text.split(' ').forEach((word, i) => {
                const span = document.createElement('span');
                span.classList.add('word');
                span.textContent = word + ' ';
                span.style.transitionDelay = (i * 0.05) + 's';
                el.appendChild(span);
            });
            setTimeout(() => el.classList.add('visible'), 100);
        });
    }
    initTextReveal();

    // =========================================
    // SCROLL ANIMATIONS
    // =========================================
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) entry.target.classList.add("active");
        });
    }, { threshold: 0.1 });
    document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

    // =========================================
    // SMOOTH SCROLL
    // =========================================
    document.querySelectorAll("a[href^=\"#\"]").forEach(anchor => {
        anchor.addEventListener("click", function(e) {
            const href = this.getAttribute("href");
            if (!href || href === "#" || !href.startsWith("#")) return;
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        });
    });

    // =========================================
    // BACK TO TOP
    // =========================================
    const backToTop = document.createElement("button");
    backToTop.className = "back-to-top";
    backToTop.innerHTML = "<i class=\"fas fa-arrow-up\"></i>";
    backToTop.setAttribute("aria-label", "Наверх");
    document.body.appendChild(backToTop);

    backToTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    let scrollTimeout;
    window.addEventListener("scroll", () => {
        if (scrollTimeout) clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
            if (window.pageYOffset > 500) {
                backToTop.classList.add("active");
            } else {
                backToTop.classList.remove("active");
            }
        }, 100);
    });


});
