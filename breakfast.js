const MENU_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';
const MENU_PREFIX = MENU_LANG === 'en' ? '/en' : '';

const MENU_LABELS = {
    uk: {
        pageTitle: 'Сніданки та кава',
        breakfastTitle: 'Меню сніданків',
        coffeeTitle: 'Кавове меню',
        currency: 'грн',
        priceOnRequest: 'Уточнюйте ціну',
        breakfastError: 'Не вдалося завантажити меню сніданків.',
        coffeeError: 'Не вдалося завантажити кавове меню.',
        coffeeEmpty: 'Інформація про кавове меню наразі готується.',
        itemsEmpty: 'Інформація про позиції меню наразі готується.',
        locale: 'uk-UA'
    },
    en: {
        pageTitle: 'Breakfast and coffee',
        breakfastTitle: 'Breakfast menu',
        coffeeTitle: 'Coffee menu',
        currency: 'UAH',
        priceOnRequest: 'Price on request',
        breakfastError: 'The breakfast menu could not be loaded.',
        coffeeError: 'The coffee menu could not be loaded.',
        coffeeEmpty: 'Coffee menu is currently being updated.',
        itemsEmpty: 'Menu items are currently being updated.',
        locale: 'en-US'
    }
}[MENU_LANG];

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function createEmptyMessage(text) {
    const message = document.createElement('p');
    message.className = 'menu-empty content-text';
    message.textContent = text;
    return message;
}

function isVisible(item) {
    return item.visible !== false;
}

function renderServiceInfo(container, serviceInfo) {
    if (!container) return;

    container.replaceChildren();

    const visibleItems = Array.isArray(serviceInfo?.items) ? serviceInfo.items.filter(isVisible) : [];
    container.hidden = visibleItems.length === 0;
    if (container.hidden) return;

    if (serviceInfo.title) {
        const heading = document.createElement('h2');
        heading.className = 'section-title';
        heading.textContent = serviceInfo.title;
        container.appendChild(heading);
    }

    const list = document.createElement('div');
    list.className = 'service-info-list';

    visibleItems.forEach(item => {
        const card = document.createElement('div');
        card.className = 'service-info-item';

        const label = document.createElement('span');
        label.className = 'service-info-label';
        label.textContent = item.label || '';

        const value = document.createElement('strong');
        value.className = 'service-info-val';
        value.textContent = item.value || '';

        card.append(label, value);

        if (item.sub) {
            const sub = document.createElement('span');
            sub.className = 'service-info-sub';
            sub.textContent = item.sub;
            card.appendChild(sub);
        }

        list.appendChild(card);
    });

    container.appendChild(list);
}

function renderMenu(container, items, currency) {
    if (!container) return;

    container.replaceChildren();

    const visibleItems = items.filter(isVisible);
    if (visibleItems.length === 0) {
        container.appendChild(createEmptyMessage(MENU_LABELS.itemsEmpty));
        return;
    }

    const priceFormat = new Intl.NumberFormat(MENU_LABELS.locale);

    visibleItems.forEach(item => {
        const card = document.createElement('article');
        card.className = 'menu-card';

        if (item.image && item.image.trim() !== '') {
            const imageContainer = document.createElement('div');
            imageContainer.className = 'menu-card-image';

            const image = document.createElement('img');
            image.src = item.image;
            image.alt = item.imageAlt || item.name || '';
            image.loading = 'lazy';
            image.decoding = 'async';
            image.addEventListener('error', () => imageContainer.remove(), { once: true });

            imageContainer.appendChild(image);
            card.appendChild(imageContainer);
        }

        const content = document.createElement('div');
        content.className = 'menu-card-content';

        const title = document.createElement('h3');
        title.className = 'block-title';
        title.textContent = item.name || '';
        content.appendChild(title);

        if (item.description) {
            const description = document.createElement('p');
            description.className = 'menu-card-description content-text';
            description.textContent = item.description;
            content.appendChild(description);
        }

        const footer = document.createElement('div');
        footer.className = 'menu-card-footer';

        const price = document.createElement('span');
        price.className = 'menu-card-price';
        const validPrice = item.price !== null && item.price !== undefined && item.price !== ''
            && Number.isFinite(Number(item.price)) && Number(item.price) >= 0;
        price.textContent = validPrice
            ? `${priceFormat.format(Number(item.price))} ${currency}`
            : MENU_LABELS.priceOnRequest;
        footer.appendChild(price);

        if (item.details) {
            const details = document.createElement('span');
            details.className = 'menu-card-details';
            details.textContent = item.details;
            footer.appendChild(details);
        }

        content.appendChild(footer);
        card.appendChild(content);
        container.appendChild(card);
    });
}

function renderCoffeeCategories(container, categories, currency) {
    if (!container) return;

    container.replaceChildren();

    (Array.isArray(categories) ? categories : []).forEach(category => {
        const visibleItems = (category.items || []).filter(isVisible);
        if (visibleItems.length === 0) return;

        const section = document.createElement('section');
        section.className = 'coffee-category';

        const heading = document.createElement('h3');
        heading.className = 'coffee-category-title block-title';
        heading.textContent = category.title || '';

        const list = document.createElement('div');
        list.className = 'menu-grid';
        renderMenu(list, visibleItems, currency);

        section.append(heading, list);
        container.appendChild(section);
    });

    if (!container.children.length) {
        container.appendChild(createEmptyMessage(MENU_LABELS.coffeeEmpty));
    }
}

async function loadBreakfastPage() {
    const breakfastList = document.getElementById('breakfast-list');
    const coffeeList = document.getElementById('coffee-list');

    try {
        const response = await fetch(`${MENU_PREFIX}/breakfast.json`);
        if (!response.ok) throw new Error(`breakfast.json: ${response.status}`);

        const data = await response.json();
        const currency = data.currency || MENU_LABELS.currency;

        setText('page-title', data.pageTitle || MENU_LABELS.pageTitle);
        setText('page-description', data.pageDescription || '');
        setText('breakfast-title', data.breakfast?.title || MENU_LABELS.breakfastTitle);
        setText('breakfast-description', data.breakfast?.description || '');
        setText('coffee-title', data.coffee?.title || MENU_LABELS.coffeeTitle);
        setText('coffee-description', data.coffee?.description || '');
        setText('menu-note', data.note || '');

        renderServiceInfo(document.getElementById('service-info'), data.serviceInfo);
        renderMenu(breakfastList, data.breakfast?.items || [], currency);
        renderCoffeeCategories(coffeeList, data.coffee?.categories || [], currency);
    } catch (error) {
        console.error(error);
        if (breakfastList) breakfastList.textContent = MENU_LABELS.breakfastError;
        if (coffeeList) coffeeList.textContent = MENU_LABELS.coffeeError;
    } finally {
        document.querySelector('main').removeAttribute('data-loading');
    }
}

document.addEventListener('DOMContentLoaded', loadBreakfastPage);
