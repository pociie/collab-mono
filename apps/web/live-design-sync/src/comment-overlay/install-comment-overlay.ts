// =============================================================
// Comment overlay — 라이브 앱 프리뷰(claude.ai/design 캔버스) 위에 "부분별 코멘트"
// UI 를 입힙니다. react 앱 트리와 분리된 바닐라 DOM 으로 동작하며(zero-touch),
// 클릭한 요소의 앵커(route·selector·module·text·rect)와 코멘트를 comment-sink 로
// POST 합니다. 기존 코멘트는 핀으로 표시합니다.
//
// 저장: comment-sink.mjs (http://localhost:13099). CLI(Claude)가 jsonl 을 읽어 반영.
// =============================================================
const SINK: string =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_COMMENT_SINK_ORIGIN ??
  'http://localhost:13099';

interface Anchor {
  route: string;
  view: string;
  selector: string;
  module: string;
  text: string;
  rect: { x: number; y: number; w: number; h: number; docY: number };
}
interface CommentRec extends Anchor { id: string; comment: string; status: string; }

let installed = false;

export function installCommentOverlay(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  // ---------- styles ----------
  const style = document.createElement('style');
  style.textContent = `
    #__ds_comment_root, #__ds_comment_root * { box-sizing: border-box; }
    #__ds_comment_root { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; font-family: var(--font-sans, system-ui); }
    #__ds_comment_root .ui { pointer-events: auto; }
    .__ds_toggle { position: fixed; right: 16px; bottom: 16px; height: 38px; padding: 0 14px; display: inline-flex; align-items: center; gap: 8px;
      border-radius: 999px; border: 1px solid rgba(0,0,0,.12); background: #fff; color: #26282E; font-size: 13px; font-weight: 600; cursor: pointer;
      box-shadow: 0 6px 20px rgba(15,17,21,.18); }
    .__ds_toggle[data-on="1"] { background: #6671C7; color: #fff; border-color: #6671C7; }
    .__ds_toggle .dot { width: 8px; height: 8px; border-radius: 50%; background: #9097A4; }
    .__ds_toggle .dot[data-sink="ok"] { background: #1F9D55; }
    .__ds_toggle .dot[data-sink="bad"] { background: #D14343; }
    .__ds_hl { position: fixed; z-index: 2147482000; pointer-events: none; border: 2px solid #6671C7; background: rgba(102,113,199,.12); border-radius: 4px; display: none; }
    .__ds_pop { position: fixed; z-index: 2147483100; width: 280px; background: #fff; border: 1px solid rgba(0,0,0,.12); border-radius: 10px;
      box-shadow: 0 16px 40px rgba(15,17,21,.22); padding: 10px; display: flex; flex-direction: column; gap: 8px; }
    .__ds_pop .meta { font-size: 11px; color: #646A75; font-family: ui-monospace, monospace; word-break: break-all; }
    .__ds_pop textarea { width: 100%; min-height: 64px; resize: vertical; border: 1px solid #E1E4EA; border-radius: 6px; padding: 7px; font: inherit; font-size: 13px; }
    .__ds_pop .row { display: flex; gap: 6px; justify-content: flex-end; }
    .__ds_pop button { height: 30px; padding: 0 12px; border-radius: 6px; border: 1px solid transparent; font-size: 13px; font-weight: 600; cursor: pointer; }
    .__ds_pop .send { background: #6671C7; color: #fff; }
    .__ds_pop .cancel { background: #ECEEF2; color: #26282E; }
    .__ds_pin { position: fixed; z-index: 2147482500; width: 20px; height: 20px; margin: -10px 0 0 -10px; border-radius: 50% 50% 50% 2px;
      background: #6671C7; color: #fff; font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 2px 6px rgba(15,17,21,.3); cursor: pointer; pointer-events: auto; }
  `;
  document.head.appendChild(style);

  // ---------- root ----------
  const root = document.createElement('div');
  root.id = '__ds_comment_root';
  document.body.appendChild(root);

  const toggle = document.createElement('button');
  toggle.className = '__ds_toggle ui';
  toggle.innerHTML = `<span class="dot"></span>💬 Comment`;
  toggle.dataset.on = '0';
  root.appendChild(toggle);

  const hl = document.createElement('div');
  hl.className = '__ds_hl';
  root.appendChild(hl);

  let active = false;
  let pop: HTMLElement | null = null;

  // ---------- sink connectivity ----------
  const sinkDot = toggle.querySelector('.dot') as HTMLElement;
  fetch(`${SINK}/`, { cache: 'no-store' })
    .then(() => { sinkDot.dataset.sink = 'ok'; loadPins(); })
    .catch(() => { sinkDot.dataset.sink = 'bad'; });

  // ---------- helpers ----------
  function isOurs(el: Element | null): boolean {
    return !!el && (el.closest('#__ds_comment_root') != null);
  }

  function moduleHint(el: Element): string {
    let node: Element | null = el;
    for (let i = 0; node && i < 6; i++, node = node.parentElement) {
      for (const cls of Array.from(node.classList)) {
        const m = cls.match(/^([A-Za-z][\w-]*?)__([A-Za-z][\w-]*)/); // name__local__hash
        if (m) return `${m[1]}.${m[2]}`;
      }
    }
    return '';
  }

  function cssPath(el: Element): string {
    const parts: string[] = [];
    let node: Element | null = el;
    while (node && node !== document.body && parts.length < 6) {
      let part = stableSelectorPart(node);
      if (!part) {
        part = node.tagName.toLowerCase();
        const cls = Array.from(node.classList).find(Boolean);
        if (cls) part += `.${cls}`;
        const parent = node.parentElement;
        if (parent) {
          const sibs = Array.from(parent.children).filter(c => c.tagName === node!.tagName);
          if (sibs.length > 1) part += `:nth-of-type(${sibs.indexOf(node) + 1})`;
        }
      }
      parts.unshift(part);
      node = node.parentElement;
    }
    return parts.join(' > ');
  }

  function stableSelectorPart(el: Element): string {
    const component = el.getAttribute('data-component');
    if (component) return `[data-component="${escapeAttr(component)}"]`;
    const slot = el.getAttribute('data-slot');
    if (slot) return `[data-slot="${escapeAttr(slot)}"]`;
    const state = el.getAttribute('data-state');
    if (state) return `[data-state="${escapeAttr(state)}"]`;
    return '';
  }

  function escapeAttr(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  function anchorFor(el: Element): Anchor {
    const r = el.getBoundingClientRect();
    const view = (document.querySelector('.nav-item.is-active')?.textContent ?? '').trim().replace(/\s+/g, ' ');
    return {
      route: location.pathname + location.search + location.hash,
      view,
      selector: cssPath(el),
      module: moduleHint(el),
      text: (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 120),
      rect: { x: r.left, y: r.top, w: r.width, h: r.height, docY: r.top + window.scrollY },
    };
  }

  // ---------- comment mode ----------
  function setActive(on: boolean) {
    active = on;
    toggle.dataset.on = on ? '1' : '0';
    hl.style.display = 'none';
    if (!on) closePop();
  }

  function onMove(e: MouseEvent) {
    if (!active || pop) return;
    hl.style.display = 'none';
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || isOurs(el)) return;
    const r = el.getBoundingClientRect();
    Object.assign(hl.style, { display: 'block', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  }

  function onClick(e: MouseEvent) {
    if (!active || pop) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || isOurs(el)) return;
    e.preventDefault();
    e.stopPropagation();
    hl.style.display = 'none';
    openPop(anchorFor(el), e.clientX, e.clientY);
  }

  function openPop(anchor: Anchor, x: number, y: number) {
    closePop();
    pop = document.createElement('div');
    pop.className = '__ds_pop ui';
    const left = Math.min(x, window.innerWidth - 296);
    const top = Math.min(y, window.innerHeight - 180);
    Object.assign(pop.style, { left: `${left}px`, top: `${top}px` });
    pop.innerHTML = `
      <div class="meta">${anchor.view ? anchor.view + ' · ' : ''}${anchor.module || anchor.selector}</div>
      <textarea placeholder="이 부분에 대한 코멘트…"></textarea>
      <div class="row"><button class="cancel ui">취소</button><button class="send ui">코멘트</button></div>`;
    root.appendChild(pop);
    const ta = pop.querySelector('textarea') as HTMLTextAreaElement;
    ta.focus();
    (pop.querySelector('.cancel') as HTMLElement).onclick = closePop;
    (pop.querySelector('.send') as HTMLElement).onclick = async () => {
      const comment = ta.value.trim();
      if (!comment) return closePop();
      try {
        await fetch(`${SINK}/comments`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...anchor, comment }),
        });
        closePop();
        loadPins();
      } catch {
        ta.style.borderColor = '#D14343';
        ta.value = comment + '\n\n[전송 실패 — comment-sink 가 켜져 있는지 확인]';
      }
    };
  }

  function closePop() { pop?.remove(); pop = null; }

  // ---------- pins ----------
  let pins: { el: HTMLElement; docY: number; x: number }[] = [];
  async function loadPins() {
    pins.forEach(p => p.el.remove());
    pins = [];
    try {
      const route = location.pathname + location.search + location.hash;
      const res = await fetch(`${SINK}/comments?status=open&route=${encodeURIComponent(route)}`, { cache: 'no-store' });
      const items: CommentRec[] = await res.json();
      items.forEach((c, i) => {
        if (!c.rect) return;
        const el = document.createElement('div');
        el.className = '__ds_pin ui';
        el.textContent = String(i + 1);
        el.title = c.comment;
        root.appendChild(el);
        pins.push({ el, docY: c.rect.docY ?? c.rect.y, x: c.rect.x });
      });
      positionPins();
    } catch { /* sink off */ }
  }
  function positionPins() {
    for (const p of pins) {
      p.el.style.left = `${p.x + 6}px`;
      p.el.style.top = `${p.docY - window.scrollY + 6}px`;
    }
  }

  // ---------- wiring ----------
  toggle.addEventListener('click', () => setActive(!active));
  document.addEventListener('mousemove', onMove, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setActive(false); });
  window.addEventListener('scroll', positionPins, true);
  window.addEventListener('resize', positionPins);

  // eslint-disable-next-line no-console
  console.info(`[live-design-sync] comment overlay ready → sink ${SINK}`);
}
