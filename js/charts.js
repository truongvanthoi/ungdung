// Pure SVG charts (no external chart library needed)

import { escapeHtml } from './utils.js';

export function renderScoreRing(score, size = 128) {
  const s = score == null ? 0 : Math.max(0, Math.min(10, Number(score)));
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const dash = (s / 10) * c;
  const color =
    score == null
      ? 'var(--amber-500)'
      : s >= 8
        ? 'var(--emerald-500)'
        : s >= 6.5
          ? 'var(--brand-600)'
          : s >= 5
            ? 'var(--amber-500)'
            : 'var(--rose-500)';

  return `
    <div class="score-ring" style="width:${size}px;height:${size}px;">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--slate-100)" stroke-width="10" />
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="10"
                stroke-linecap="round" stroke-dasharray="${dash} ${c}" />
      </svg>
      <div class="score-ring-text">
        <span class="score-big" style="color:${color};">${score == null ? '—' : s % 1 === 0 ? s.toFixed(1) : s}</span>
        <span class="score-of">${score == null ? 'chờ chấm' : '/ 10 điểm'}</span>
      </div>
    </div>
  `;
}

export function renderHistogram(scores = []) {
  const bins = [
    { label: '0–2', min: 0, max: 2, count: 0, color: '#f43f5e' },
    { label: '2–4', min: 2, max: 4, count: 0, color: '#fb7185' },
    { label: '4–5', min: 4, max: 5, count: 0, color: '#f59e0b' },
    { label: '5–6.5', min: 5, max: 6.5, count: 0, color: '#fbbf24' },
    { label: '6.5–8', min: 6.5, max: 8, count: 0, color: '#2a63e8' },
    { label: '8–9', min: 8, max: 9, count: 0, color: '#10b981' },
    { label: '9–10', min: 9, max: 10.01, count: 0, color: '#059669' },
  ];

  scores.forEach((sc) => {
    if (sc == null || Number.isNaN(Number(sc))) return;
    const v = Number(sc);
    const bin = bins.find((b) => v >= b.min && v < b.max) || bins[bins.length - 1];
    bin.count++;
  });

  const maxCount = Math.max(1, ...bins.map((b) => b.count));
  const w = 520;
  const h = 190;
  const padL = 28;
  const padR = 14;
  const padT = 24;
  const padB = 34;
  const chartW = w - padL - padR;
  const chartH = h - padT - padB;
  const barGap = 14;
  const barW = (chartW - barGap * (bins.length - 1)) / bins.length;

  const tickVals = maxCount === 1
    ? [0, 1]
    : [...new Set([0, Math.round(maxCount / 2), maxCount])];

  const gridLines = tickVals
    .map((val) => {
      const y = padT + chartH - (val / maxCount) * chartH;
      return `
        <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#94a3b8">${val}</text>
      `;
    })
    .join('');

  const bars = bins
    .map((b, i) => {
      const bh = (b.count / maxCount) * chartH;
      const x = padL + i * (barW + barGap);
      const y = padT + chartH - bh;
      return `
        <g>
          <rect x="${x}" y="${y}" width="${barW}" height="${Math.max(2, bh)}" rx="5" fill="${b.count > 0 ? b.color : '#e2e8f0'}" />
          <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${b.count > 0 ? '#0f172a' : '#94a3b8'}">${b.count}</text>
          <text x="${x + barW / 2}" y="${h - 10}" text-anchor="middle" font-size="11" font-weight="600" fill="#475569">${escapeHtml(b.label)}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" role="img" aria-label="Biểu đồ phổ điểm">
      ${gridLines}
      ${bars}
    </svg>
  `;
}

export function renderQuestionAccuracy(exam, submissions = []) {
  const autoQuestions = exam.questions
    .map((q, idx) => ({ q, num: idx + 1 }))
    .filter(({ q }) => q.type !== 'essay');

  if (autoQuestions.length === 0) {
    return `<p class="text-sm text-muted">Đề thi chỉ có câu hỏi tự luận.</p>`;
  }
  if (submissions.length === 0) {
    return `<p class="text-sm text-muted">Chưa có bài nộp để thống kê.</p>`;
  }

  return `
    <div class="stack" style="gap:10px;">
      ${autoQuestions
        .map(({ q, num }) => {
          let right = 0;
          submissions.forEach((sub) => {
            const d = sub.details?.[q.id];
            if (d?.status === 'correct') right++;
          });
          const pct = Math.round((right / submissions.length) * 100);
          const tone = pct >= 75 ? 'emerald' : pct >= 45 ? 'amber' : 'rose';
          return `
            <div class="acc-row">
              <span class="fw-600" style="color:var(--slate-700);">Câu ${num}</span>
              <div class="progress-track">
                <div class="progress-fill ${tone}" style="width:${pct}%;"></div>
              </div>
              <span class="mono fw-700" style="text-align:right;font-size:12px;color:var(--slate-700);">${pct}%</span>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}
