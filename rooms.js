const ROOMS_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';
const ROOMS_PREFIX = ROOMS_LANG === 'en' ? '/en' : '';

const ROOMS_LABELS = {
    uk: {
        loadError: 'Не вдалося завантажити інформацію про номери. Спробуйте оновити сторінку або зателефонуйте до готелю.',
        empty: 'Наразі категорії номерів не опубліковані.',
        category: 'КАТЕГОРІЯ',
        inRoom: 'У номері:',
        details: 'Детальніше',
        book: 'Забронювати',
        priceOnRequest: 'Уточнюйте ціну',
        photo: 'фото',
        prevPhoto: 'Попереднє фото',
        nextPhoto: 'Наступне фото',
        moreAbout: 'Детальніше про номер',
        fallbackAlt: 'Номер готелю',
        currency: 'грн',
        period: 'доба',
        fallbackTitle: 'Номери',
        contactsLink: 'Контакти готелю ↗',
        showAmenities: 'Показати зручності',
        hideAmenities: 'Сховати зручності',
        locale: 'uk-UA'
    },
    en: {
        loadError: 'Unable to load rooms. Please refresh the page or call the hotel.',
        empty: 'Room categories are currently not published.',
        category: 'CATEGORY',
        inRoom: 'In the room:',
        details: 'Details',
        book: 'Book now',
        priceOnRequest: 'Check price',
        photo: 'photo',
        prevPhoto: 'Previous image',
        nextPhoto: 'Next image',
        moreAbout: 'More details about',
        fallbackAlt: 'Hotel Room',
        currency: 'UAH',
        period: 'night',
        fallbackTitle: 'Rooms',
        contactsLink: 'Hotel Contacts ↗',
        showAmenities: 'Show amenities',
        hideAmenities: 'Hide amenities',
        locale: 'en-US'
    }
}[ROOMS_LANG];

function hasPrice(value) {
    return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function createPhotoBlock(room, images, detailsUrl) {
    const photoLink = document.createElement('a');
    photoLink.className = 'room-photo';
    photoLink.href = detailsUrl;
    photoLink.setAttribute('aria-label', `${ROOMS_LABELS.moreAbout} ${room.name || ''}`);

    const img = document.createElement('img');
    img.src = images[0] || '';
    img.alt = room.imageAlt || room.name || ROOMS_LABELS.fallbackAlt;
    img.loading = 'lazy';
    img.decoding = 'async';
    photoLink.appendChild(img);

    if (images.length > 1) {
        let currentIndex = 0;

        const makeArrow = (className, label, symbol, step) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `room-card-arrow ${className}`;
            button.setAttribute('aria-label', label);
            button.textContent = symbol;
            button.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                switchImage(step);
            });
            return button;
        };

        const counter = document.createElement('span');
        counter.className = 'room-photo-counter';
        counter.textContent = `1 / ${images.length}`;

        function switchImage(step) {
            currentIndex = (currentIndex + step + images.length) % images.length;
            img.src = images[currentIndex];
            img.alt = `${room.name} — ${ROOMS_LABELS.photo} ${currentIndex + 1}`;
            counter.textContent = `${currentIndex + 1} / ${images.length}`;
        }

        photoLink.append(
            makeArrow('room-card-prev', ROOMS_LABELS.prevPhoto, '←', -1),
            makeArrow('room-card-next', ROOMS_LABELS.nextPhoto, '→', 1),
            counter
        );
    }

    return photoLink;
}

function createRoomCard(room, data) {
    const article = document.createElement('article');
    article.className = 'room-card';

    const roomId = encodeURIComponent(room.id || '');
    const detailsUrl = `${ROOMS_PREFIX}/room-details?category=${roomId}`;
    const images = Array.isArray(room.gallery) && room.gallery.length > 0
        ? room.gallery
        : (room.image ? [room.image] : []);

    const info = document.createElement('div');
    info.className = 'room-info';

    const category = document.createElement('span');
    category.className = 'room-category';
    category.textContent = `${String(room.number || '').padStart(2, '0')} / ${ROOMS_LABELS.category}`;

    const title = document.createElement('h2');
    const titleLink = document.createElement('a');
    titleLink.className = 'room-title-link';
    titleLink.href = detailsUrl;
    titleLink.textContent = room.name || '';
    title.appendChild(titleLink);

    const description = document.createElement('p');
    description.className = 'room-description content-text';
    description.textContent = room.description || '';

    const listTitle = document.createElement('p');
    listTitle.className = 'room-list-title';
    listTitle.textContent = ROOMS_LABELS.inRoom;

    const features = document.createElement('ul');
    features.className = 'room-features';
    (room.features || []).forEach(feature => {
        const item = document.createElement('li');
        item.textContent = feature;
        features.appendChild(item);
    });

    const price = document.createElement('div');
    price.className = 'room-price';
    const amount = document.createElement('strong');
    const period = document.createElement('span');
    period.textContent = ` / ${data.pricePeriod || ROOMS_LABELS.period}`;
    amount.textContent = hasPrice(room.price)
        ? `${new Intl.NumberFormat(ROOMS_LABELS.locale).format(Number(room.price))} ${data.currency || ROOMS_LABELS.currency}`
        : ROOMS_LABELS.priceOnRequest;
    price.append(amount, period);

    const actions = document.createElement('div');
    actions.className = 'room-actions';

    const details = document.createElement('a');
    details.className = 'room-details-button';
    details.href = detailsUrl;
    details.textContent = ROOMS_LABELS.details;

    const booking = document.createElement('a');
    booking.className = 'room-book-button';
    booking.href = `${ROOMS_PREFIX}/booking?room=${roomId}`;
    booking.textContent = ROOMS_LABELS.book;

    actions.append(details, booking);
    info.append(category, title, description, listTitle, features, price, actions);
    article.append(createPhotoBlock(room, images, detailsUrl), info);

    return article;
}

async function loadRoomsPage() {
    const list = document.getElementById('rooms-list');
    const main = document.querySelector('main');

    try {
        const response = await fetch(`${ROOMS_PREFIX}/rooms.json`);
        if (!response.ok) throw new Error(`rooms.json: ${response.status}`);

        const data = await response.json();
        await window.siteNoticeReady;

        setText('rooms-title', data.title || ROOMS_LABELS.fallbackTitle);
        setText('common-title', data.commonTitle || '');
        setText('common-description', data.commonDescription || '');
        setText('common-note', data.commonNote || '');
        setText('add-note', data.addNote || '');
        setText('rooms-bottom-note', data.bottomNote || '');
        setText('contacts-link', data.contactsLinkText || ROOMS_LABELS.contactsLink);

        const commonFeatures = document.getElementById('common-features');
        commonFeatures.replaceChildren();
        (data.commonFeatures || []).forEach(feature => {
            const item = document.createElement('li');
            item.textContent = feature;
            commonFeatures.appendChild(item);
        });

        const visibleRooms = (data.rooms || []).filter(room => room.visible !== false);
        list.replaceChildren();

        if (visibleRooms.length === 0) {
            list.textContent = ROOMS_LABELS.empty;
            return;
        }

        const fragment = document.createDocumentFragment();
        visibleRooms.forEach(room => fragment.appendChild(createRoomCard(room, data)));
        list.appendChild(fragment);
    } catch (error) {
        console.error(error);
        list.textContent = ROOMS_LABELS.loadError;
    } finally {
        main.removeAttribute('data-loading');
    }
}

// На телефоні список зручностей згорнутий; на ширших екранах кнопка прихована (style.css)
function setupCommonToggle() {
    const button = document.getElementById('common-toggle');
    const details = document.getElementById('common-details');
    button.addEventListener('click', () => {
        const open = details.classList.toggle('open');
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? ROOMS_LABELS.hideAmenities : ROOMS_LABELS.showAmenities;
    });
}

document.addEventListener('DOMContentLoaded', () => {
    setupCommonToggle();
    loadRoomsPage();
});
