document.addEventListener('DOMContentLoaded', () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timing = { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };

    function toggle(item, opening) {
        const answer = item.querySelector('.faq-answer');
        const startHeight = item.open ? answer.offsetHeight : 0;

        if (item._animation) item._animation.cancel();
        item._closing = !opening;

        if (reduceMotion) {
            item.open = opening;
            item._closing = false;
            return;
        }

        item.open = true;
        const endHeight = opening ? answer.scrollHeight : 0;

        item._animation = answer.animate(
            [
                { height: `${startHeight}px`, opacity: opening ? 0.2 : 1 },
                { height: `${endHeight}px`, opacity: opening ? 1 : 0 }
            ],
            timing
        );

        const animation = item._animation;
        const finish = () => {
            if (item._animation !== animation) return;
            clearTimeout(item._timer);
            item._animation = null;
            item._closing = false;
            item.open = opening;
        };

        clearTimeout(item._timer);
        animation.onfinish = finish;
        item._timer = setTimeout(() => {
            animation.cancel();
            finish();
        }, timing.duration + 80);
    }

    document.querySelectorAll('.faq-item').forEach(item => {
        item.querySelector('.faq-question').addEventListener('click', (event) => {
            event.preventDefault();
            toggle(item, !item.open || item._closing);
        });
    });

    function openFromHash() {
        const id = decodeURIComponent(window.location.hash.slice(1));
        const target = id && document.getElementById(id);
        if (target && target.classList.contains('faq-item')) target.open = true;
    }

    openFromHash();
    window.addEventListener('hashchange', openFromHash);
});
