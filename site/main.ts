import { isWinter } from '../src/core/season';

if (isWinter(new Date())) document.documentElement.classList.add('winter');

// clips run only while they are on screen, and only if the visitor wants moving pictures
const root = document.documentElement, clips = [...document.querySelectorAll('video')], buttons = document.querySelectorAll<HTMLButtonElement>('.clip-toggle');
const visible = new Set<HTMLVideoElement>();
let moving = !matchMedia('(prefers-reduced-motion: reduce)').matches;

function apply() {
  root.classList.toggle('still', !moving);
  for (const b of buttons) b.setAttribute('aria-label', moving ? 'Pause the clips' : 'Play the clips');
  // play() is refused in low power mode: the poster stays
  for (const c of clips) if (moving && visible.has(c)) c.play().catch(() => {}); else c.pause();
}
for (const b of buttons) b.addEventListener('click', () => { moving = !moving; apply(); });

const watch = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const clip = target.querySelector('video')!;
    if (isIntersecting) { visible.add(clip); target.classList.add('seen'); } else visible.delete(clip);
  }
  apply();
}, { threshold: 0.3 });
for (const c of clips) watch.observe(c.closest('section')!);
root.classList.add('ready');
apply();
