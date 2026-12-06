import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animate, inView, hover } from 'motion';

gsap.registerPlugin(ScrollTrigger);

// Satu kurva untuk semua gerak
const EASE = [0.22, 1, 0.36, 1];
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Kartu = permukaan putih bergaris tepi di area konten, bukan di dalam modal
const CARD_SELECTOR = 'main .bg-white.border:is(.rounded-xl, .rounded-2xl), [data-card]';

let lenis = null;

function setupCard(el, index) {
    if (el.dataset.motion || el.closest('.fixed')) return;
    el.dataset.motion = '1';

    // Masuk: muncul dan naik sedikit saat terlihat, berurutan dalam satu tampilan
    el.style.opacity = '0';
    inView(el, () => {
        animate(el, { opacity: [0, 1], y: [16, 0] }, { duration: 0.5, ease: EASE, delay: Math.min(index, 5) * 0.05 });
    }, { margin: '0px 0px -8% 0px' });

    // Hover: hanya kartu yang bisa diklik/dibaca, bukan kartu berisi form
    if (!el.querySelector('input, textarea, select') && el.offsetHeight < 420) {
        hover(el, () => {
            animate(el, { y: -2, boxShadow: '0 8px 24px rgba(0,0,0,0.06)' }, { duration: 0.18, ease: EASE });
            return () => animate(el, { y: 0, boxShadow: '0 0 0 rgba(0,0,0,0)' }, { duration: 0.18, ease: EASE });
        });
    }
}

function scanCards() {
    const fresh = [...document.querySelectorAll(CARD_SELECTOR)].filter(el => !el.dataset.motion);
    fresh.forEach(setupCard);
    if (fresh.length) ScrollTrigger.refresh();
}

// Dipasang sekali di dalam router: Lenis, sinkron GSAP, dan animasi kartu
export function MotionRoot() {
    const location = useLocation();

    useEffect(() => {
        if (reducedMotion()) return;

        lenis = new Lenis({ duration: 1.1, smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        const tick = (time) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);

        // Kartu dimuat setelah data API datang, jadi pantau DOM
        let frame = 0;
        const observer = new MutationObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(scanCards);
        });
        observer.observe(document.body, { childList: true, subtree: true });
        scanCards();

        return () => {
            observer.disconnect();
            gsap.ticker.remove(tick);
            lenis.destroy();
            lenis = null;
        };
    }, []);

    useEffect(() => {
        lenis?.scrollTo(0, { immediate: true });
        requestAnimationFrame(() => ScrollTrigger.refresh());
    }, [location.pathname]);

    return null;
}

// Judul muncul per kata saat masuk layar
export function RevealText({ children }) {
    const ref = useRef(null);
    const parts = React.Children.toArray(children);
    const text = parts.every(p => typeof p === 'string' || typeof p === 'number') ? parts.join('') : null;

    useEffect(() => {
        if (!text || !ref.current || reducedMotion()) return;
        const words = ref.current.querySelectorAll('[data-word]');
        const tween = gsap.fromTo(words,
            { opacity: 0, yPercent: 40 },
            {
                opacity: 1, yPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06,
                scrollTrigger: { trigger: ref.current, start: 'top 92%', once: true },
            });
        return () => { tween.scrollTrigger?.kill(); tween.kill(); };
    }, [text]);

    if (!text) return children;

    return (
        <span ref={ref} aria-label={text}>
            {text.split(/(\s+)/).map((word, i) => (/^\s+$/.test(word) || !word
                ? word
                : <span key={i} data-word aria-hidden="true" className="inline-block">{word}</span>))}
        </span>
    );
}
