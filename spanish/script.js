tailwind.config = {
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                lightBg: '#f8f8f9',
                cardBg: '#ffffff',
                accent: '#FFB605',
                accentHover: '#e5a304',
                textMuted: '#71717a'
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif']
            }
        }
    }
};

const projects = [
    {
        id: '1',
        title: 'App de Cinex',
        href: 'project-cinex_app.html',
        category: 'UI/UX',
        tags: ['UI/UX'],
        year: '2015',
        image: 'images/cinex/cinex_hero.avif',
        description: 'Diseño UX y arquitectura móvil para comprar entradas de cine de forma rápida y sencilla.',
        client: 'Evenpro',
        deliverables: 'Brand Guidelines, Stationery, Editorial Book, Web System'
    },
    {
        id: '2',
        title: 'Ticketmundo',
        href: 'project-ticketmundo.html',
        category: 'Operations',
        tags: ['Operations'],
        year: '2019',
        image: 'images/ticketmundo/ticketmundo - hero.avif',
        description: 'Operaciones de diseño y producción gráfica para eventos, venta de entradas y gestión de marca.',
        client: 'Kinetix Mobility',
        deliverables: 'Spatial UI Kit, Design System, Interactive Prototypes'
    },
    {
        id: '3',
        title: 'Publicidad Altavista',
        href: 'project-publicidad_altavista.html',
        category: 'Branding',
        tags: ['Branding', 'Visual System'],
        year: '2013',
        image: 'images/altavista/altavista_hero.avif',
        description: 'Identidad corporativa B2B y sistema visual para generar confianza institucional.',
        client: 'Monolith Press',
        deliverables: 'Editorial Layout, Typography, Print Production Direction'
    },
    {
        id: '4',
        title: 'Opera Deli',
        href: 'project-opera_deli.html',
        category: 'Branding',
        tags: ['Branding'],
        year: '2024',
        image: 'images/opera_deli/opera_deli_hero.avif',
        description: 'Renovación de marca e identidad visual para una panadería y delicatessen de estilo europeo.',
        client: 'SoundWave Labs',
        deliverables: 'Web App Architecture, UI Design, Micro-animations'
    },
];

const projectTagLabels = {
    Branding: 'Identidad de marca',
    'Visual System': 'Sistema Visual',
    Operations: 'Operaciones'
};

function initializeMobileMenu() {
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    if (!mobileBtn || !mobileMenu) return;

    mobileBtn.addEventListener('click', () => {
        mobileMenu.classList.toggle('hidden');
    });

    document.querySelectorAll('#mobile-menu a').forEach(link => {
        link.addEventListener('click', () => mobileMenu.classList.add('hidden'));
    });
}

function renderProjects(filter = 'all') {
    const grid = document.getElementById('projects-grid');
    if (!grid) return;

    grid.innerHTML = '';
    const filteredProjects = filter === 'all'
        ? projects
        : projects.filter(project => project.category.toLowerCase() === filter.toLowerCase() || project.tags.includes(filter));

    filteredProjects.forEach(project => {
        const card = document.createElement('article');
        card.className = 'project-card group cursor-pointer bg-white rounded-2xl border border-zinc-200 overflow-hidden flex flex-col justify-between shadow-sm';
        card.addEventListener('click', () => {
            window.location.href = project.href;
        });
        card.innerHTML = `
            <div class="img-wrapper relative w-full aspect-[16/10] overflow-hidden bg-zinc-100">
                <img src="${project.image}" alt="${project.title}" class="w-full h-full object-cover opacity-95 group-hover:opacity-100" loading="lazy" onerror="this.src='https://placehold.co/1200x800/f4f4f5/09090b?text=${encodeURIComponent(project.title)}'">
                <div class="absolute inset-0 bg-gradient-to-t from-zinc-950/40 via-transparent to-transparent opacity-40"></div>
            </div>
            <div class="p-6 sm:p-8 flex flex-col justify-between flex-grow">
                <div class="space-y-2">
                    <div class="flex flex-wrap gap-2 mb-3">
                        ${project.tags.map(tag => `<span class="text-[10px] uppercase font-mono tracking-wider px-2.5 py-1 rounded-md bg-zinc-100 text-zinc-600">${projectTagLabels[tag] || tag}</span>`).join('')}
                    </div>
                    <h3 class="text-xl sm:text-2xl font-bold text-zinc-900 transition-colors flex items-center justify-between">
                        <span class="project-title">${project.title}</span>
                        <i class="fa-solid fa-arrow-up-right text-sm text-zinc-400 project-arrow transition-transform"></i>
                    </h3>
                    <p class="text-zinc-600 text-sm line-clamp-2 font-light pt-1">${project.description}</p>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

function initializeFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const hoverClasses = ['hover:text-white', 'hover:bg-[#FFB605]', 'hover:font-semibold', 'hover:shadow-sm'];

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(button => {
                button.classList.remove('bg-[#FFB605]', 'text-white', 'font-semibold', 'shadow-sm');
                button.classList.add('bg-white', 'text-zinc-600', 'border', 'border-zinc-200');
                button.classList.add(...hoverClasses);
            });
            btn.classList.remove('bg-white', 'text-zinc-600', 'border', 'border-zinc-200');
            btn.classList.remove(...hoverClasses);
            btn.classList.add('bg-[#FFB605]', 'text-white', 'font-semibold', 'shadow-sm');
            renderProjects(btn.getAttribute('data-filter'));
        });
    });
}

function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    if (!toast || !toastMessage) return;

    toastMessage.innerText = message;
    toast.classList.remove('opacity-0', 'translate-y-20');
    toast.classList.add('opacity-100', 'translate-y-0');
    setTimeout(() => {
        toast.classList.remove('opacity-100', 'translate-y-0');
        toast.classList.add('opacity-0', 'translate-y-20');
    }, 3000);
}

function initializeProjectTypeDropdown() {
    const toggle = document.getElementById('project-type-toggle');
    const menu = document.getElementById('project-type-menu');
    const value = document.getElementById('project-type-value');
    const hiddenInput = document.querySelector('input[name="project_type"]');
    const options = document.querySelectorAll('.project-type-option');

    if (!toggle || !menu || !value || !hiddenInput || !options.length) return;

    const closeMenu = () => {
        menu.classList.add('hidden');
        toggle.setAttribute('aria-expanded', 'false');
    };

    const openMenu = () => {
        menu.classList.remove('hidden');
        toggle.setAttribute('aria-expanded', 'true');
    };

    toggle.addEventListener('click', () => {
        if (menu.classList.contains('hidden')) {
            openMenu();
        } else {
            closeMenu();
        }
    });

    options.forEach(option => {
        option.addEventListener('click', () => {
            const optionValue = option.dataset.value;
            value.textContent = optionValue;
            hiddenInput.value = optionValue;
            closeMenu();
        });
    });

    document.addEventListener('click', event => {
        const target = event.target;
        if (!toggle.contains(target) && !menu.contains(target)) {
            closeMenu();
        }
    });
}

function initializeContactForm() {
    const copyButton = document.querySelector('[data-copy-email]');
    const form = document.getElementById('contact-form');

    initializeProjectTypeDropdown();

    copyButton?.addEventListener('click', async () => {
        const email = copyButton.dataset.copyEmail;
        if (navigator.clipboard) {
            await navigator.clipboard.writeText(email);
        } else {
            const input = document.createElement('input');
            input.value = email;
            document.body.appendChild(input);
            input.select();
            document.execCommand('copy');
            input.remove();
        }
        showToast('Email copied to clipboard!');
    });

    form?.addEventListener('submit', async event => {
        event.preventDefault();
        const submitButton = form.querySelector('button[type="submit"]');
        if (!submitButton || submitButton.disabled) return;

        const originalButtonText = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = 'Sending...';

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            });
            if (!response.ok) throw new Error(`Formspree returned ${response.status}`);

            showToast('Thank you! Your message has been sent.');
            form.reset();
            const value = document.getElementById('project-type-value');
            if (value) value.textContent = 'Brand Identity & Strategy';
            const hiddenInput = form.querySelector('input[name="project_type"]');
            if (hiddenInput) hiddenInput.value = 'Brand Identity & Strategy';
        } catch (error) {
            console.error('Contact form submission failed:', error);
            showToast('Could not send your message. Please try again.');
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;
        }
    });
}

function initializeImageGalleries() {
    const modal = document.getElementById('image-gallery-modal');
    const modalImage = document.getElementById('gallery-image');
    const caption = document.getElementById('gallery-caption');
    const counter = document.getElementById('gallery-counter');
    const closeButton = document.getElementById('gallery-close');
    const fullscreenButton = document.getElementById('gallery-fullscreen');
    const previousButton = document.getElementById('gallery-prev');
    const nextButton = document.getElementById('gallery-next');

    if (!modal || !modalImage || !caption || !counter) return;

    let currentGallery = [];
    let currentIndex = 0;

    const renderImage = () => {
        const image = currentGallery[currentIndex];
        if (!image) return;

        modalImage.src = image.src;
        modalImage.alt = image.alt;
        caption.textContent = image.alt;
        counter.textContent = `${currentIndex + 1} / ${currentGallery.length}`;
        previousButton?.classList.toggle('hidden', currentGallery.length < 2);
        nextButton?.classList.toggle('hidden', currentGallery.length < 2);
    };

    const closeGallery = () => {
        modal.classList.add('opacity-0', 'pointer-events-none');
        document.body.style.overflow = '';
        if (document.fullscreenElement === modal) {
            document.exitFullscreen().catch(error => {
                console.error('Could not exit gallery fullscreen:', error);
            });
        }
    };

    fullscreenButton?.addEventListener('click', async () => {
        try {
            if (document.fullscreenElement === modal) {
                await document.exitFullscreen();
            } else {
                await modal.requestFullscreen();
            }
        } catch (error) {
            console.error('Could not toggle image fullscreen:', error);
        }
    });

    document.addEventListener('fullscreenchange', () => {
        const isFullscreen = document.fullscreenElement === modal;
        fullscreenButton?.setAttribute('aria-label', isFullscreen ? 'Salir de pantalla completa' : 'Ver imagen en pantalla completa');
        fullscreenButton?.setAttribute('title', isFullscreen ? 'Salir de pantalla completa' : 'Ver imagen en pantalla completa');
        const icon = fullscreenButton?.querySelector('i');
        icon?.classList.toggle('fa-expand', !isFullscreen);
        icon?.classList.toggle('fa-compress', isFullscreen);
    });

    document.querySelectorAll('img[data-gallery]').forEach(image => {
        image.addEventListener('click', () => {
            const galleryName = image.dataset.gallery;
            const getGallerySource = item => item.dataset.gallerySource
                ? new URL(item.dataset.gallerySource, document.baseURI).href
                : item.src;
            currentGallery = [...document.querySelectorAll(`img[data-gallery="${galleryName}"]`)].map(item => ({
                src: getGallerySource(item),
                alt: item.alt
            }));
            currentIndex = currentGallery.findIndex(item => item.src === getGallerySource(image));
            renderImage();
            modal.classList.remove('opacity-0', 'pointer-events-none');
            document.body.style.overflow = 'hidden';
        });
    });

    previousButton?.addEventListener('click', () => {
        currentIndex = (currentIndex - 1 + currentGallery.length) % currentGallery.length;
        renderImage();
    });

    nextButton?.addEventListener('click', () => {
        currentIndex = (currentIndex + 1) % currentGallery.length;
        renderImage();
    });

    closeButton?.addEventListener('click', closeGallery);
    modal.addEventListener('click', event => {
        if (event.target === modal) closeGallery();
    });
    document.addEventListener('keydown', event => {
        if (modal.classList.contains('pointer-events-none')) return;
        if (event.key === 'Escape') closeGallery();
        if (event.key === 'ArrowLeft') previousButton?.click();
        if (event.key === 'ArrowRight') nextButton?.click();
    });
}

function initializeScrollToTop() {
    const button = document.getElementById('scroll-to-top');
    if (!button) return;

    const footer = document.querySelector('footer');

    const updateVisibility = () => {
        const isVisible = window.scrollY > 300;
        button.classList.toggle('is-visible', isVisible);
        button.setAttribute('aria-hidden', String(!isVisible));
    };

    const updateFooterOverlap = () => {
        if (!footer) return;

        const buttonRect = button.getBoundingClientRect();
        const footerRect = footer.getBoundingClientRect();
        const isOverFooter = buttonRect.bottom >= footerRect.top && buttonRect.top <= footerRect.bottom;

        button.classList.toggle('over-footer', isOverFooter);
    };

    window.addEventListener('scroll', () => {
        updateVisibility();
        updateFooterOverlap();
    }, { passive: true });

    window.addEventListener('resize', updateFooterOverlap);
    button.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    updateVisibility();
    updateFooterOverlap();
}

function initializeLanguageScrollRestoration() {
    const storageKey = 'language-switch-scroll-position';
    const savedPosition = sessionStorage.getItem(storageKey);

    if (savedPosition) {
        sessionStorage.removeItem(storageKey);
        const separatorIndex = savedPosition.lastIndexOf('|');
        const targetPath = savedPosition.slice(0, separatorIndex);
        const scrollY = Number(savedPosition.slice(separatorIndex + 1));

        if (targetPath === window.location.pathname && Number.isFinite(scrollY)) {
            const previousScrollBehavior = document.documentElement.style.scrollBehavior;
            document.documentElement.style.scrollBehavior = 'auto';
            window.scrollTo(0, scrollY);
            document.documentElement.style.scrollBehavior = previousScrollBehavior;
        }
    }

    document.querySelectorAll('a[aria-label="Español"], a[aria-label="English"]').forEach(link => {
        link.addEventListener('click', () => {
            const targetPath = new URL(link.href).pathname;
            sessionStorage.setItem(storageKey, `${targetPath}|${window.scrollY}`);
        });
    });
}

function initializeResumeModal() {
    const button = document.getElementById('resume-button');
    const modal = document.getElementById('resume-modal');
    const closeButton = document.getElementById('resume-close');

    if (!button || !(modal instanceof HTMLDialogElement) || !closeButton) return;

    button.addEventListener('click', () => modal.showModal());
    closeButton.addEventListener('click', () => modal.close());
    modal.addEventListener('click', event => {
        if (event.target === modal) modal.close();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initializeMobileMenu();
    initializeFilters();
    initializeContactForm();
    initializeImageGalleries();
    initializeScrollToTop();
    initializeLanguageScrollRestoration();
    initializeResumeModal();
    renderProjects();
});
