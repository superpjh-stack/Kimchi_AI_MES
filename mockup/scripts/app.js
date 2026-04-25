/* ============================================================
   KImchi AI MES — Mockup Interaction Script
   ============================================================ */

'use strict';

// ── Mobile Sidebar Toggle ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.querySelector('.mobile-hamburger');
  const sidebar   = document.querySelector('.sidebar');
  const overlay   = document.createElement('div');
  overlay.className = 'sidebar-overlay';
  overlay.style.cssText = [
    'position:fixed', 'inset:0', 'background:rgba(0,0,0,0.4)',
    'z-index:99', 'display:none'
  ].join(';');
  document.body.appendChild(overlay);

  function openSidebar()  { sidebar?.classList.add('open');  overlay.style.display = 'block'; }
  function closeSidebar() { sidebar?.classList.remove('open'); overlay.style.display = 'none'; }

  hamburger?.addEventListener('click', () =>
    sidebar?.classList.contains('open') ? closeSidebar() : openSidebar()
  );
  overlay.addEventListener('click', closeSidebar);

  // ── Nav active highlight ──────────────────────────────────────
  const currentPage = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    if (item.dataset.page === currentPage) item.classList.add('active');
    item.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
    });
  });

  // ── Tab switching ─────────────────────────────────────────────
  document.querySelectorAll('.tab-item').forEach(tab => {
    tab.addEventListener('click', () => {
      const bar = tab.closest('.tab-bar');
      bar?.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      if (target) {
        document.querySelectorAll('.tab-panel').forEach(p => {
          p.style.display = p.id === target ? '' : 'none';
        });
      }
    });
  });

  // ── Radio pass/fail selection ─────────────────────────────────
  document.querySelectorAll('.radio-option').forEach(opt => {
    opt.addEventListener('click', () => {
      const group = opt.closest('.radio-group');
      group?.querySelectorAll('.radio-option').forEach(o => {
        o.classList.remove('selected-pass', 'selected-fail', 'selected-cond');
      });
      const val = opt.dataset.value;
      if (val === 'pass') opt.classList.add('selected-pass');
      else if (val === 'fail') opt.classList.add('selected-fail');
      else if (val === 'cond') opt.classList.add('selected-cond');
    });
  });

  // ── Real-time clock in header ─────────────────────────────────
  const clockEl = document.getElementById('realtime-clock');
  function updateClock() {
    if (!clockEl) return;
    const now = new Date();
    clockEl.textContent = now.toLocaleString('ko-KR', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }
  updateClock();
  setInterval(updateClock, 1000);

  // ── Simulated AI alert pulse ──────────────────────────────────
  const alertBadge = document.getElementById('alert-count');
  if (alertBadge) {
    setInterval(() => {
      alertBadge.style.transform = 'scale(1.3)';
      setTimeout(() => { alertBadge.style.transform = ''; }, 200);
    }, 5000);
  }

  // ── Progress bar animation on load ───────────────────────────
  document.querySelectorAll('.progress-fill[data-pct]').forEach(bar => {
    const pct = bar.dataset.pct;
    bar.style.width = '0%';
    setTimeout(() => { bar.style.width = pct + '%'; }, 300);
  });

  // ── Sensor value live simulation ─────────────────────────────
  const sensorValues = document.querySelectorAll('[data-sensor]');
  if (sensorValues.length > 0) {
    setInterval(() => {
      sensorValues.forEach(el => {
        const type  = el.dataset.sensor;
        const base  = parseFloat(el.dataset.base  || '0');
        const noise = parseFloat(el.dataset.noise || '0.1');
        const val   = (base + (Math.random() - 0.5) * 2 * noise).toFixed(2);
        el.textContent = val;
        // color change if out of range
        const min = parseFloat(el.dataset.min || '-Infinity');
        const max = parseFloat(el.dataset.max || 'Infinity');
        el.style.color = (parseFloat(val) < min || parseFloat(val) > max)
          ? 'var(--color-accent)'
          : 'var(--color-primary)';
      });
    }, 2000);
  }

  // ── Toast notification helper ─────────────────────────────────
  window.showToast = function(msg, type = 'success') {
    const toast = document.createElement('div');
    const colors = {
      success: { bg: '#f0fdf4', border: '#16a34a', text: '#14532d' },
      error:   { bg: '#fff5f5', border: '#dc2626', text: '#991b1b' },
      warning: { bg: '#fffbeb', border: '#d97706', text: '#92400e' },
    };
    const c = colors[type] || colors.success;
    toast.style.cssText = [
      'position:fixed', 'bottom:24px', 'right:24px',
      `background:${c.bg}`, `border:1px solid ${c.border}`,
      `color:${c.text}`,
      'padding:12px 20px', 'border-radius:8px',
      'font-size:14px', 'font-weight:600',
      'box-shadow:0 4px 12px rgba(0,0,0,0.12)',
      'z-index:9999', 'transition:opacity 0.3s',
      'max-width:320px'
    ].join(';');
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; }, 2500);
    setTimeout(() => { toast.remove(); }, 2800);
  };

  // ── Form submit feedback ──────────────────────────────────────
  document.querySelectorAll('form[data-mock-submit]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const msg = form.dataset.mockSubmit || '저장되었습니다.';
      window.showToast(msg, 'success');
    });
  });
});

// ── Data loader helper ────────────────────────────────────────
async function loadMockData(filename) {
  try {
    const res = await fetch(`../data/${filename}`);
    return await res.json();
  } catch {
    console.warn(`[Mock] Could not load ${filename}`);
    return null;
  }
}
