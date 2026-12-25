// Shared utilities: formatting, Vietnamese normalization, CSV export, toast, modal

export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function generateExamCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function stripDiacritics(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatScore(val) {
  if (val == null || Number.isNaN(Number(val))) return '—';
  const rounded = Math.round(Number(val) * 100) / 100;
  return rounded % 1 === 0 ? rounded.toFixed(1) : String(rounded);
}

export function getRank(score) {
  if (score == null) return { label: 'Chờ chấm', badge: 'badge-amber' };
  if (score >= 9) return { label: 'Xuất sắc', badge: 'badge-emerald' };
  if (score >= 8) return { label: 'Giỏi', badge: 'badge-emerald' };
  if (score >= 6.5) return { label: 'Khá', badge: 'badge-blue' };
  if (score >= 5) return { label: 'Trung bình', badge: 'badge-amber' };
  return { label: 'Cần cố gắng', badge: 'badge-rose' };
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function formatDurationWords(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m === 0) return `${sec} giây`;
  return sec === 0 ? `${m} phút` : `${m}p ${sec}s`;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(iso) {
  if (!iso) return 'Không giới hạn';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Không giới hạn';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function copyText(text, label = 'Đã sao chép') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      () => toast(label, 'success'),
      () => fallbackCopy(text, label)
    );
  } else {
    fallbackCopy(text, label);
  }
}

function fallbackCopy(text, label) {
  const el = document.createElement('textarea');
  el.value = text;
  el.style.position = 'fixed';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.select();
  try {
    document.execCommand('copy');
    toast(label, 'success');
  } catch {
    toast('Không thể sao chép tự động', 'warn');
  }
  document.body.removeChild(el);
}

export function downloadCSV(filename, headers, rows) {
  const esc = (v) => {
    const s = String(v ?? '');
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csvContent =
    '\uFEFF' + // UTF-8 BOM for Microsoft Excel Vietnamese compatibility
    [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function resizeImageFile(file, maxWidth = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được ảnh'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp không phải hình ảnh hợp lệ'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Toast system
export function toast(message, type = 'info', duration = 3000) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, duration);
}

// Modal system
let activeModalClose = null;

export function openModal({ title, body, footer = '', size = '', onMount, onClose }) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  closeModal(true);

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal ${size}" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h2 class="modal-title">${escapeHtml(title)}</h2>
        <button class="btn btn-ghost btn-icon btn-sm" data-modal-close aria-label="Đóng">
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
    </div>
  `;

  const handleClose = () => {
    if (backdrop.parentNode) backdrop.remove();
    document.removeEventListener('keydown', onKey);
    activeModalClose = null;
    if (onClose) onClose();
  };

  const onKey = (e) => {
    if (e.key === 'Escape') handleClose();
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) handleClose();
  });
  backdrop.querySelectorAll('[data-modal-close]').forEach((btn) => {
    btn.addEventListener('click', handleClose);
  });
  document.addEventListener('keydown', onKey);

  root.appendChild(backdrop);
  activeModalClose = handleClose;
  if (onMount) onMount(backdrop, handleClose);
  return handleClose;
}

export function closeModal(silent = false) {
  if (activeModalClose) {
    const fn = activeModalClose;
    activeModalClose = null;
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
    if (!silent) fn();
  }
}

export function confirmDialog({ title = 'Xác nhận', message, confirmText = 'Đồng ý', danger = false, onConfirm }) {
  openModal({
    title,
    body: `<p style="color:var(--slate-700);line-height:1.6;">${escapeHtml(message)}</p>`,
    footer: `
      <button class="btn btn-secondary" data-modal-close>Hủy bỏ</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirm-ok-btn">${escapeHtml(confirmText)}</button>
    `,
    onMount: (el, close) => {
      el.querySelector('#confirm-ok-btn').addEventListener('click', () => {
        close();
        if (onConfirm) onConfirm();
      });
    },
  });
}

// Evaluate a student's submission automatically on a 10-point Vietnamese scale
export function gradeSubmission(exam, answers = {}) {
  let maxAutoPoints = 0;
  let earnedAutoPoints = 0;
  let hasEssay = false;
  let maxEssayPoints = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  const details = {};

  for (const q of exam.questions) {
    const pts = Number(q.points ?? 1);
    const ans = answers[q.id];

    if (q.type === 'essay') {
      hasEssay = true;
      maxEssayPoints += pts;
      details[q.id] = { status: 'essay' };
      continue;
    }

    maxAutoPoints += pts;

    if (q.type === 'mcq') {
      if (ans == null || ans === '') {
        skippedCount++;
        details[q.id] = { status: 'skipped', earned: 0 };
      } else if (Number(ans) === Number(q.correctIndex)) {
        correctCount++;
        earnedAutoPoints += pts;
        details[q.id] = { status: 'correct', earned: pts };
      } else {
        wrongCount++;
        details[q.id] = { status: 'wrong', earned: 0 };
      }
    } else if (q.type === 'truefalse') {
      // Vietnamese 2025 THPT partial scoring rule: 1 right=10%, 2=25%, 3=50%, 4=100%
      const stmts = q.statements || [];
      const given = ans || {};
      const answeredCount = stmts.filter((s) => typeof given[s.id] === 'boolean').length;
      if (answeredCount === 0) {
        skippedCount++;
        details[q.id] = { status: 'skipped', earned: 0, rightSubs: 0, totalSubs: stmts.length };
      } else {
        let rightSubs = 0;
        stmts.forEach((s) => {
          if (given[s.id] === s.correct) rightSubs++;
        });
        let ratio = 0;
        if (stmts.length === 4) {
          ratio = [0, 0.1, 0.25, 0.5, 1][rightSubs] ?? 0;
        } else {
          ratio = stmts.length > 0 ? rightSubs / stmts.length : 0;
        }
        const earned = Math.round(pts * ratio * 100) / 100;
        earnedAutoPoints += earned;
        if (rightSubs === stmts.length) correctCount++;
        else wrongCount++;
        details[q.id] = {
          status: rightSubs === stmts.length ? 'correct' : 'partial',
          earned,
          rightSubs,
          totalSubs: stmts.length,
        };
      }
    } else if (q.type === 'short') {
      const cleaned = String(ans ?? '').trim().replace(/,/g, '.').toLowerCase();
      const target = String(q.correctText ?? '').trim().replace(/,/g, '.').toLowerCase();
      if (!cleaned) {
        skippedCount++;
        details[q.id] = { status: 'skipped', earned: 0 };
      } else if (cleaned === target) {
        correctCount++;
        earnedAutoPoints += pts;
        details[q.id] = { status: 'correct', earned: pts };
      } else {
        wrongCount++;
        details[q.id] = { status: 'wrong', earned: 0 };
      }
    }
  }

  const totalMaxPoints = maxAutoPoints + maxEssayPoints;
  const autoScore10 = maxAutoPoints > 0 && !hasEssay
    ? Math.round((earnedAutoPoints / maxAutoPoints) * 1000) / 100
    : totalMaxPoints > 0
      ? Math.round((earnedAutoPoints / totalMaxPoints) * 1000) / 100
      : 0;

  return {
    autoPoints: Math.round(earnedAutoPoints * 100) / 100,
    maxAutoPoints: Math.round(maxAutoPoints * 100) / 100,
    maxEssayPoints: Math.round(maxEssayPoints * 100) / 100,
    totalMaxPoints: Math.round(totalMaxPoints * 100) / 100,
    autoScore10,
    hasEssay,
    correctCount,
    wrongCount,
    skippedCount,
    details,
  };
}

export function computeFinalScore(exam, autoPoints, essayScore = 0) {
  const totalMax = exam.questions.reduce((acc, q) => acc + Number(q.points ?? 1), 0);
  if (totalMax <= 0) return 0;
  const earned = Number(autoPoints || 0) + Number(essayScore || 0);
  return Math.min(10, Math.round((earned / totalMax) * 1000) / 100);
}
