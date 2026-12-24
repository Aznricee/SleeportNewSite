const DETAILS_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';
const DETAILS_PREFIX = DETAILS_LANG === 'en' ? '/en' : '';
const DETAILS_SITE_URL = 'https://sleeport.dp.ua';

const DETAILS_LABELS = {
    uk: {
        titleSuffix: 'номер у готелі Sleeport у Дніпрі',
        categoryBadge: 'КАТЕГОРІЯ НОМЕРА',
        defaultCapacity: 'до 2 гостей',
        areaUnknown: 'Затишна',
        areaUnit: 'м²',
        defaultBed: 'Комфортне спальне місце',
        priceOnRequest: 'Уточнюйте ціну',
        currency: 'грн',
        photo: 'фото',
        of: 'з',
        home: 'Головна',
        rooms: 'Номери',
        locale: 'uk-UA'
    },
    en: {
        titleSuffix: 'Sleeport Hotel in Dnipro',
        categoryBadge: 'ROOM CATEGORY',
        defaultCapacity: 'up to 2 guests',
        areaUnknown: 'On request',
        areaUnit: 'm²',
        defaultBed: 'Comfortable bed',
        priceOnRequest: 'Price on request',
        currency: 'UAH',
        photo: 'photo',
        of: 'of',
        home: 'Home',
        rooms: 'Rooms',
        locale: 'en-US'
    }
}[DETAILS_LANG];

document.addEventListener('DOMContentLoaded', async () => {
    const labels = DETAILS_LABELS;
    const loadingEl = document.getElementById('details-loading');
    const errorEl = document.getElementById('details-error');
    const contentEl = document.getElementById('details-content');

    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.getElementById('lightbox-close');
    const lightboxPrev = document.getElementById('lightbox-prev-btn');
    const lightboxNext = document.getElementById('lightbox-next-btn');

    let lbImages = [];
    let lbIndex = 0;
    let lbTitle = '';

    const hasPrice = (value) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));

    function showError() {
        loadingEl.hidden = true;
        contentEl.hidden = true;
        errorEl.hidden = false;
    }

    /* Лайтбокс: стрілки, Esc, ←/→ */
    function updateLightboxView() {
        lightboxImg.src = lbImages[lbIndex] || '';
        lightboxImg.alt = lbTitle;
        lightboxCaption.textContent = lbImages.length > 1
            ? `${lbTitle} (${lbIndex + 1} ${labels.of} ${lbImages.length})`
            : lbTitle;
    }

    function openLightbox(images, startIndex, title) {
        lbImages = images;
        lbIndex = startIndex;
        lbTitle = title || '';
        updateLightboxView();

        const single = lbImages.length <= 1;
        lightboxPrev.hidden = single;
        lightboxNext.hidden = single;

        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function stepLightbox(step) {
        if (lbImages.length <= 1) return;
        lbIndex = (lbIndex + step + lbImages.length) % lbImages.length;
        updateLightboxView();
    }

    function closeLightbox() {
        lightbox.classList.remove('active');
        lightboxImg.removeAttribute('src');
        document.body.style.overflow = '';
    }

    function setupGallery(room) {
        const mainImg = document.getElementById('main-view-image');
        const thumbsContainer = document.getElementById('gallery-thumbs');
        const prevBtn = document.getElementById('details-prev-btn');
        const nextBtn = document.getElementById('details-next-btn');
        const images = Array.isArray(room.gallery) && room.gallery.length > 0 ? room.gallery : [room.image];
        let currentIndex = 0;

        thumbsContainer.replaceChildren();

        function updateMainView(index) {
            currentIndex = (index + images.length) % images.length;
            mainImg.src = images[currentIndex] || '';
            mainImg.alt = `${room.name} — ${labels.photo} ${currentIndex + 1}`;
            thumbsContainer.querySelectorAll('.details-thumb-btn').forEach((button, idx) => {
                button.classList.toggle('active', idx === currentIndex);
            });
        }

        images.forEach((src, index) => {
            const thumbBtn = document.createElement('button');
            thumbBtn.type = 'button';
            thumbBtn.className = 'details-thumb-btn';

            const thumbImg = document.createElement('img');
            thumbImg.src = src;
            thumbImg.alt = `${room.name} — ${labels.photo} ${index + 1}`;
            thumbImg.loading = 'lazy';
            thumbImg.decoding = 'async';

            thumbBtn.appendChild(thumbImg);
            thumbBtn.addEventListener('click', () => updateMainView(index));
            thumbsContainer.appendChild(thumbBtn);
        });

        if (images.length <= 1) {
            prevBtn.hidden = true;
            nextBtn.hidden = true;
        } else {
            prevBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                updateMainView(currentIndex - 1);
            });
            nextBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                updateMainView(currentIndex + 1);
            });
        }

        mainImg.addEventListener('click', () => openLightbox(images, currentIndex, room.name));
        updateMainView(0);
    }

    function injectRoomSchema(room) {
        const roomId = encodeURIComponent(room.id);
        const pageUrl = `${DETAILS_SITE_URL}${DETAILS_PREFIX}/room-details?category=${roomId}`;
        const schema = {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'BreadcrumbList',
                    'itemListElement': [
                        { '@type': 'ListItem', 'position': 1, 'name': labels.home, 'item': `${DETAILS_SITE_URL}${DETAILS_PREFIX}/` },
                        { '@type': 'ListItem', 'position': 2, 'name': labels.rooms, 'item': `${DETAILS_SITE_URL}${DETAILS_PREFIX}/rooms` },
                        { '@type': 'ListItem', 'position': 3, 'name': room.name, 'item': pageUrl }
                    ]
                },
                {
                    '@type': 'HotelRoom',
                    '@id': `${pageUrl}#room`,
                    'name': room.name,
                    'description': room.fullDescription || room.description,
                    'bed': room.bedType,
                    'occupancy': {
                        '@type': 'QuantitativeValue',
                        'maxValue': Math.max(...(String(room.capacity || '2').match(/\d+/g) || ['2']).map(Number))
                    },
                    ...(room.area ? { 'floorSize': { '@type': 'QuantitativeValue', 'value': Number.parseFloat(room.area), 'unitCode': 'MTK' } } : {}),
                    'containedInPlace': { '@type': 'Hotel', '@id': `${DETAILS_SITE_URL}/#hotel`, 'name': 'Sleeport Hotel' },
                    ...(hasPrice(room.price) ? {
                        'offers': {
                            '@type': 'Offer',
                            'price': Number(room.price),
                            'priceCurrency': 'UAH',
                            'availability': 'https://schema.org/InStock',
                            'url': `${DETAILS_SITE_URL}${DETAILS_PREFIX}/booking?room=${roomId}`
                        }
                    } : {})
                }
            ]
        };

        document.getElementById('room-schema-jsonld')?.remove();

        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.id = 'room-schema-jsonld';
        script.textContent = JSON.stringify(schema);
        document.head.appendChild(script);
    }

    // Панель унизу екрана на телефоні: видима, поки картка бронювання ще нижче екрана
    function setupBookingBar() {
        const bar = document.getElementById('mobile-booking-bar');
        new IntersectionObserver(([entry]) => {
            bar.classList.toggle('visible', !entry.isIntersecting && entry.boundingClientRect.top > 0);
        }).observe(document.querySelector('.details-booking-card'));
    }

    function renderRoomDetails(room, data) {
        const currency = data.currency || labels.currency;
        const priceText = hasPrice(room.price)
            ? `${new Intl.NumberFormat(labels.locale).format(Number(room.price))} ${currency}`
            : labels.priceOnRequest;

        document.title = `${room.name} — ${labels.titleSuffix}`;
        document.getElementById('room-category-badge').textContent =
            `${String(room.number || '').padStart(2, '0')} / ${labels.categoryBadge}`;
        document.getElementById('room-title').textContent = room.name || '';
        document.getElementById('room-short-desc').textContent = room.description || '';
        document.getElementById('room-full-description').textContent = room.fullDescription || room.description || '';
        document.getElementById('spec-capacity').textContent = room.capacity || labels.defaultCapacity;
        document.getElementById('spec-area').textContent = room.area ? `${room.area} ${labels.areaUnit}` : labels.areaUnknown;
        document.getElementById('spec-bed').textContent = room.bedType || labels.defaultBed;
        document.getElementById('spec-price').textContent = priceText;
        document.getElementById('sidebar-price-val').textContent = priceText;
        document.getElementById('bar-price-val').textContent = priceText;
        ['book-room-btn', 'bar-book-btn'].forEach(id => {
            document.getElementById(id).href = `${DETAILS_PREFIX}/booking?room=${encodeURIComponent(room.id)}`;
        });

        const amenitiesList = document.getElementById('room-amenities');
        const amenities = Array.isArray(room.amenities) && room.amenities.length > 0
            ? room.amenities
            : [...(data.commonFeatures || []), ...(room.features || [])];

        amenitiesList.replaceChildren();
        amenities.forEach(feature => {
            const item = document.createElement('li');
            item.textContent = feature;
            amenitiesList.appendChild(item);
        });

        setupGallery(room);
        injectRoomSchema(room);
    }

    lightboxClose.addEventListener('click', closeLightbox);
    lightboxPrev.addEventListener('click', (event) => {
        event.stopPropagation();
        stepLightbox(-1);
    });
    lightboxNext.addEventListener('click', (event) => {
        event.stopPropagation();
        stepLightbox(1);
    });
    lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (event) => {
        if (!lightbox.classList.contains('active')) return;
        if (event.key === 'Escape') closeLightbox();
        if (event.key === 'ArrowLeft') stepLightbox(-1);
        if (event.key === 'ArrowRight') stepLightbox(1);
    });

    const categoryId = new URLSearchParams(window.location.search).get('category');
    if (!categoryId) {
        document.querySelector('main').removeAttribute('data-loading');
        showError();
        return;
    }

    try {
        const response = await fetch(`${DETAILS_PREFIX}/rooms.json`);
        if (!response.ok) throw new Error(`rooms.json: ${response.status}`);

        const data = await response.json();
        const room = (data.rooms || []).find(item => item.id === categoryId && item.visible !== false);

        if (!room) {
            showError();
            return;
        }

        renderRoomDetails(room, data);
        loadingEl.hidden = true;
        contentEl.hidden = false;
        setupBookingBar();
    } catch (error) {
        console.error(error);
        showError();
    } finally {
        document.querySelector('main').removeAttribute('data-loading');
    }
});
