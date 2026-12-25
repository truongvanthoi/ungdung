// Grading & Analytics Workbench: Histogram, Question Accuracy, Submission Table, Split-pane Essay Grading with Stamp Annotations, CSV Export

import { icon } from '../icons.js';
import {
  getState,
  getExamById,
  getSubmissionsByExam,
  getSubmissionById,
  updateSubmissionGrade,
  deleteSubmission,
} from '../store.js';
import { renderHistogram, renderQuestionAccuracy } from '../charts.js';
import {
  escapeHtml,
  stripDiacritics,
  initials,
  formatScore,
  getRank,
  formatDurationWords,
  formatDateTime,
  downloadCSV,
  openModal,
  confirmDialog,
  toast,
  computeFinalScore,
} from '../utils.js';

const OPT_LETTERS = ['A', 'B', 'C', 'D'];
let selectedExamId = null;
let subSearch = '';
let subStatusFilter = 'all';

export function renderGradingView(container, ctx, params = {}) {
  const state = getState();
  if (params.examId) selectedExamId = params.examId;
  if (!selectedExamId || !getExamById(selectedExamId)) {
    selectedExamId = state.exams[0]?.id || null;
  }

  const exam = getExamById(selectedExamId);
  if (!exam) {
    container.innerHTML = `<div class="card empty-state"><h3>Chưa có đề thi nào để chấm</h3></div>`;
    return;
  }

  const allSubs = getSubmissionsByExam(exam.id);
  const gradedSubs = allSubs.filter((s) => s.finalScore != null);
  const pendingCount = allSubs.filter((s) => s.status === 'pending_review').length;
  const scores = gradedSubs.map((s) => Number(s.finalScore));
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const maxS = scores.length ? Math.max(...scores) : null;
  const passCount = scores.filter((s) => s >= 5).length;

  const renderTable = () => {
    const q = stripDiacritics(subSearch);
    const list = allSubs.filter((s) => {
      if (subStatusFilter !== 'all' && s.status !== subStatusFilter) return false;
      if (q && !stripDiacritics(`${s.studentName} ${s.studentCode} ${s.className}`).includes(q)) return false;
      return true;
    });

    const wrap = container.querySelector('#sub-table-wrap');
    if (list.length === 0) {
      wrap.innerHTML = `<div class="empty-state" style="padding:36px;"><p class="text-sm">Chưa có bài nộp nào khớp bộ lọc.</p></div>`;
      return;
    }

    wrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Học sinh</th>
            <th>Lớp</th>
            <th>Trắc nghiệm</th>
            <th>Tự luận</th>
            <th>Tổng điểm</th>
            <th>Giám sát</th>
            <th>Nộp lúc</th>
            <th style="text-align:right;">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          ${list
            .map((sub) => {
              const rk = getRank(sub.finalScore);
              return `
                <tr>
                  <td>
                    <div class="row">
                      <div class="avatar ${sub.status === 'pending_review' ? 'avatar-amber' : ''}">${escapeHtml(initials(sub.studentName))}</div>
                      <div>
                        <div class="fw-600">${escapeHtml(sub.studentName)}</div>
                        <div class="text-xs text-muted mono">${escapeHtml(sub.studentCode || '—')}</div>
                      </div>
                    </div>
                  </td>
                  <td>${escapeHtml(sub.className)}</td>
                  <td>
                    <span class="mono fw-600">${sub.autoPoints}/${sub.maxAutoPoints}</span>
                    <div class="text-xs text-muted">${sub.correctCount} đúng · ${sub.wrongCount} sai</div>
                  </td>
                  <td>
                    ${
                      sub.maxEssayPoints > 0
                        ? sub.essayScore != null
                          ? `<span class="mono fw-600">${sub.essayScore}/${sub.maxEssayPoints}</span>`
                          : `<span class="badge badge-amber">Chờ chấm</span>`
                        : '<span class="text-muted text-xs">Không có</span>'
                    }
                  </td>
                  <td>
                    <span class="fw-700" style="font-size:15px;color:var(--slate-900);">${formatScore(sub.finalScore)}</span>
                    <div style="margin-top:2px;"><span class="badge ${rk.badge}">${rk.label}</span></div>
                  </td>
                  <td>
                    ${
                      sub.tabSwitches > 0
                        ? `<span class="badge badge-rose">${icon('alert', 'icon-sm')} ${sub.tabSwitches} lần thoát</span>`
                        : `<span class="badge badge-emerald">${icon('shield', 'icon-sm')} Sạch</span>`
                    }
                  </td>
                  <td class="text-xs text-muted">
                    ${formatDateTime(sub.submittedAt)}
                    <div>${formatDurationWords(sub.durationSeconds)}</div>
                  </td>
                  <td style="text-align:right;white-space:nowrap;">
                    <button class="btn ${sub.status === 'pending_review' ? 'btn-primary' : 'btn-soft'} btn-sm" data-grade-id="${sub.id}">
                      ${sub.status === 'pending_review' ? 'Chấm bài' : 'Chi tiết'}
                    </button>
                    <button class="btn btn-ghost btn-icon btn-sm" data-del-sub="${sub.id}" style="color:var(--rose-600);" title="Xóa bài nộp">${icon('trash', 'icon-sm')}</button>
                  </td>
                </tr>`;
            })
            .join('')}
        </tbody>
      </table>
    `;

    wrap.querySelectorAll('[data-grade-id]').forEach((btn) =>
      btn.addEventListener('click', () => openGradeModal(btn.dataset.gradeId))
    );
    wrap.querySelectorAll('[data-del-sub]').forEach((btn) =>
      btn.addEventListener('click', () => {
        confirmDialog({
          title: 'Xóa bài nộp',
          message: 'Bạn có chắc muốn xóa bài làm này khỏi bảng điểm?',
          confirmText: 'Xóa',
          danger: true,
          onConfirm: () => {
            deleteSubmission(btn.dataset.delSub);
            toast('Đã xóa bài nộp', 'info');
          },
        });
      })
    );
  };

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Chấm bài &amp; Thống kê điểm</h1>
        <p class="page-subtitle">Xem phổ điểm, phân tích câu hay sai, chấm tự luận đóng dấu và xuất bảng điểm Excel</p>
      </div>
      <div class="page-actions">
        <select id="grading-exam-select" class="select" style="min-width:260px;max-width:360px;">
          ${state.exams
            .map(
              (e) => `<option value="${e.id}" ${e.id === exam.id ? 'selected' : ''}>[${e.code}] ${escapeHtml(e.title)}</option>`
            )
            .join('')}
        </select>
        <button class="btn btn-secondary" id="export-csv-btn" ${allSubs.length === 0 ? 'disabled' : ''}>${icon('download', 'icon-sm')} Xuất Excel (CSV)</button>
      </div>
    </div>

    <div class="grid grid-4" style="margin-bottom:18px;">
      <div class="stat-card">
        <div>
          <div class="stat-label">Lượt nộp bài</div>
          <div class="stat-value">${allSubs.length}</div>
          <div class="stat-meta">${pendingCount > 0 ? `${pendingCount} bài chờ chấm tự luận` : 'Đã hoàn tất chấm'}</div>
        </div>
        <div class="stat-icon tone-blue">${icon('clipboard', 'icon-lg')}</div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Điểm trung bình</div>
          <div class="stat-value">${formatScore(avg)}</div>
          <div class="stat-meta">Thang điểm 10</div>
        </div>
        <div class="stat-icon tone-emerald">${icon('barChart', 'icon-lg')}</div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Điểm cao nhất</div>
          <div class="stat-value">${formatScore(maxS)}</div>
          <div class="stat-meta">Trong ${gradedSubs.length} bài đã chấm</div>
        </div>
        <div class="stat-icon tone-amber">${icon('award', 'icon-lg')}</div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Tỷ lệ đạt (≥ 5.0)</div>
          <div class="stat-value">${scores.length ? Math.round((passCount / scores.length) * 100) + '%' : '—'}</div>
          <div class="stat-meta">${passCount}/${scores.length} học sinh đạt</div>
        </div>
        <div class="stat-icon tone-rose">${icon('checkCircle', 'icon-lg')}</div>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom:18px;grid-template-columns:minmax(0,1.25fr) minmax(0,0.85fr);">
      <div class="card card-pad">
        <div class="row-between" style="margin-bottom:10px;">
          <h2 class="card-title">${icon('barChart', 'icon-sm')} Phổ điểm lớp học</h2>
          <span class="text-xs text-muted">${scores.length} bài đã có điểm</span>
        </div>
        <div class="chart-box">${renderHistogram(scores)}</div>
      </div>
      <div class="card card-pad">
        <div class="row-between" style="margin-bottom:12px;">
          <h2 class="card-title">${icon('checkCircle', 'icon-sm')} Tỷ lệ làm đúng từng câu</h2>
          <span class="text-xs text-muted">Tự động</span>
        </div>
        ${renderQuestionAccuracy(exam, allSubs)}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Danh sách bài nộp (${allSubs.length})</h2>
        <div class="row" style="gap:8px;flex-wrap:wrap;">
          <div class="input-icon-wrap" style="min-width:210px;">
            ${icon('search', 'icon-sm')}
            <input id="sub-search-input" class="input" style="padding-top:7px;padding-bottom:7px;" placeholder="Tìm tên hoặc mã HS..." value="${escapeHtml(subSearch)}" />
          </div>
          <select id="sub-status-select" class="select" style="width:auto;padding-top:7px;padding-bottom:7px;">
            <option value="all" ${subStatusFilter === 'all' ? 'selected' : ''}>Tất cả</option>
            <option value="pending_review" ${subStatusFilter === 'pending_review' ? 'selected' : ''}>Chờ chấm tự luận</option>
            <option value="graded" ${subStatusFilter === 'graded' ? 'selected' : ''}>Đã chấm xong</option>
          </select>
        </div>
      </div>
      <div id="sub-table-wrap" class="table-wrap"></div>
    </div>
  `;

  container.querySelector('#grading-exam-select').addEventListener('change', (e) => {
    selectedExamId = e.target.value;
    renderGradingView(container, ctx, { examId: selectedExamId });
  });
  container.querySelector('#sub-search-input').addEventListener('input', (e) => {
    subSearch = e.target.value;
    renderTable();
  });
  container.querySelector('#sub-status-select').addEventListener('change', (e) => {
    subStatusFilter = e.target.value;
    renderTable();
  });
  container.querySelector('#export-csv-btn').addEventListener('click', () => {
    const headers = ['Họ tên', 'Mã HS', 'Lớp', 'Điểm trắc nghiệm', 'Điểm tự luận', 'Tổng điểm (10)', 'Xếp loại', 'Số câu đúng', 'Số câu sai', 'Thoát tab', 'Thời gian làm', 'Nộp lúc', 'Nhận xét GV'];
    const rows = allSubs.map((s) => [
      s.studentName,
      s.studentCode,
      s.className,
      `${s.autoPoints}/${s.maxAutoPoints}`,
      s.maxEssayPoints > 0 ? (s.essayScore ?? 'Chờ chấm') : '—',
      formatScore(s.finalScore),
      getRank(s.finalScore).label,
      s.correctCount,
      s.wrongCount,
      s.tabSwitches,
      formatDurationWords(s.durationSeconds),
      formatDateTime(s.submittedAt),
      s.teacherComment || '',
    ]);
    downloadCSV(`BangDiem_${exam.code}.csv`, headers, rows);
    toast(`Đã xuất file BangDiem_${exam.code}.csv (mở tốt bằng Excel)`, 'success');
  });

  renderTable();
}

// Split-pane Essay Grading & Stamp Annotation Modal
export function openGradeModal(subId) {
  const sub = getSubmissionById(subId);
  if (!sub) return;
  const exam = getExamById(sub.examId);
  if (!exam) return;

  let stamps = JSON.parse(JSON.stringify(sub.stamps || []));
  let activeStamp = 'check'; // check | cross | note
  let essayScore = sub.essayScore != null ? sub.essayScore : sub.maxEssayPoints > 0 ? 0 : 0;
  let teacherComment = sub.teacherComment || '';

  const essayQuestions = exam.questions.filter((q) => q.type === 'essay');
  const firstEssayWithImg = essayQuestions.find((q) => (sub.attachments?.[q.id] || []).length > 0);
  const previewScore = () => computeFinalScore(exam, sub.autoPoints, essayScore);

  const renderStamps = (el) => {
    const layer = el.querySelector('#stamp-layer');
    if (!layer) return;
    layer.innerHTML = stamps
      .map(
        (st, i) => `
        <button type="button" class="stamp-marker stamp-${st.type}" data-rm-stamp="${i}"
                style="left:${st.x}%;top:${st.y}%;" title="Nhấn để xóa dấu chấm">
          ${st.type === 'check' ? '✓' : st.type === 'cross' ? '✕' : '!'}
        </button>`
      )
      .join('');
    layer.querySelectorAll('[data-rm-stamp]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        stamps.splice(Number(b.dataset.rmStamp), 1);
        renderStamps(el);
      })
    );
  };

  openModal({
    title: `Chấm bài — ${sub.studentName} (${sub.className})`,
    size: 'modal-xl',
    body: `
      <div class="grading-split">
        <div class="stack" style="gap:14px;">
          <div class="row-between" style="padding:10px 14px;background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:var(--radius-sm);">
            <div class="text-sm">
              <b>${escapeHtml(exam.title)}</b>
              <div class="text-xs text-muted">Mã HS: ${escapeHtml(sub.studentCode || '—')} · Thời gian: ${formatDurationWords(sub.durationSeconds)} · Chuyển tab: <b style="color:${sub.tabSwitches > 0 ? 'var(--rose-600)' : 'var(--emerald-600)'};">${sub.tabSwitches} lần</b></div>
            </div>
            <span class="badge ${getRank(sub.finalScore).badge}">Hiện tại: ${formatScore(sub.finalScore)} đ</span>
          </div>

          ${
            essayQuestions.length === 0
              ? `<p class="text-sm text-muted">Đề này không có câu tự luận.</p>`
              : essayQuestions
                  .map((q) => {
                    const textAns = sub.answers?.[q.id] || '';
                    const imgs = sub.attachments?.[q.id] || [];
                    return `
                      <div class="card card-pad stack" style="gap:10px;">
                        <div class="row-between">
                          <span class="badge badge-blue">Tự luận · ${q.points} điểm</span>
                          ${imgs.length > 0 ? `<span class="text-xs text-muted">Nhấn lên ảnh để đóng dấu ✓ / ✕ / !</span>` : ''}
                        </div>
                        <div class="fw-600" style="font-size:13.5px;">${escapeHtml(q.text)}</div>
                        ${q.rubric ? `<div class="explanation-box" style="margin-top:0;"><b>Thang điểm gợi ý:</b><br/><span style="white-space:pre-wrap;">${escapeHtml(q.rubric)}</span></div>` : ''}
                        ${textAns ? `<div style="padding:10px 12px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border-color);white-space:pre-wrap;font-size:13.5px;">${escapeHtml(textAns)}</div>` : ''}
                        ${
                          imgs.length > 0
                            ? `
                              <div class="row-between">
                                <span class="text-xs fw-600 text-muted">Công cụ đóng dấu bài làm:</span>
                                <div class="stamp-toolbar">
                                  <button type="button" class="btn btn-sm ${activeStamp === 'check' ? 'btn-success' : 'btn-secondary'}" data-stamp-tool="check">✓ Đúng</button>
                                  <button type="button" class="btn btn-sm ${activeStamp === 'cross' ? 'btn-danger' : 'btn-secondary'}" data-stamp-tool="cross">✕ Sai</button>
                                  <button type="button" class="btn btn-sm btn-secondary" data-stamp-tool="note" style="color:var(--amber-700);">! Lưu ý</button>
                                  <button type="button" class="btn btn-ghost btn-sm" id="clear-stamps-btn">Xóa dấu</button>
                                </div>
                              </div>
                              <div class="essay-paper-canvas" id="essay-canvas">
                                <img src="${imgs[0]}" alt="Ảnh bài làm tự luận" />
                                <div id="stamp-layer"></div>
                              </div>
                              ${imgs.slice(1).map((im) => `<img src="${im}" style="width:100%;border-radius:8px;border:1px solid var(--border-color);" alt="Trang bài làm bổ sung" />`).join('')}
                            `
                            : ''
                        }
                      </div>`;
                  })
                  .join('')
          }

          <!-- Quick review of auto-graded questions -->
          <div class="card card-pad stack" style="gap:8px;">
            <h3 class="card-title" style="font-size:14px;">Chi tiết phần chấm tự động (${sub.autoPoints}/${sub.maxAutoPoints} đ)</h3>
            ${exam.questions
              .map((q, idx) => ({ q, idx }))
              .filter(({ q }) => q.type !== 'essay')
              .map(({ q, idx }) => {
                const d = sub.details?.[q.id] || {};
                const ans = sub.answers?.[q.id];
                const ok = d.status === 'correct';
                return `
                  <div class="row-between" style="padding:7px 10px;border-radius:6px;background:${ok ? 'var(--emerald-50)' : d.status === 'skipped' ? 'var(--slate-50)' : 'var(--rose-50)'};font-size:12.5px;">
                    <div style="min-width:0;flex:1;">
                      <b>Câu ${idx + 1}:</b>
                      ${
                        q.type === 'mcq'
                          ? `HS chọn <b>${ans != null ? OPT_LETTERS[ans] : 'Bỏ qua'}</b> · Đáp án <b>${OPT_LETTERS[q.correctIndex]}</b>`
                          : q.type === 'short'
                            ? `HS ghi <b>${escapeHtml(ans || 'Bỏ qua')}</b> · Đáp án <b>${escapeHtml(q.correctText)}</b>`
                            : `Đúng ${d.rightSubs ?? 0}/${d.totalSubs ?? 4} mệnh đề`
                      }
                    </div>
                    <span class="mono fw-700" style="color:${ok ? 'var(--emerald-700)' : 'var(--rose-700)'};">${d.earned ?? 0}/${q.points} đ</span>
                  </div>`;
              })
              .join('')}
          </div>
        </div>

        <!-- Right Grading Panel -->
        <div class="card card-pad stack" style="gap:16px;position:sticky;top:0;">
          <div style="text-align:center;padding:16px;border-radius:var(--radius-md);background:linear-gradient(135deg,#eef3fe,#f8fbff);border:1px solid var(--brand-100);">
            <div class="text-xs fw-700" style="color:var(--brand-700);text-transform:uppercase;letter-spacing:0.05em;">Tổng điểm dự kiến</div>
            <div id="live-final-score" style="font-size:42px;font-weight:800;color:var(--brand-700);line-height:1.1;margin:6px 0;">${formatScore(previewScore())}</div>
            <div class="text-xs text-muted">Tự động: ${sub.autoPoints}/${sub.maxAutoPoints} đ + Tự luận: <span id="live-essay-score">${essayScore}</span>/${sub.maxEssayPoints} đ</div>
          </div>

          ${
            sub.maxEssayPoints > 0
              ? `
                <div class="field">
                  <label class="field-label">Điểm phần tự luận (tối đa ${sub.maxEssayPoints} đ)</label>
                  <input id="input-essay-score" type="number" step="0.25" min="0" max="${sub.maxEssayPoints}" class="input mono" style="font-size:18px;font-weight:700;" value="${essayScore}" />
                  <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px;">
                    ${[0, 0.25, 0.5, 0.75, 1]
                      .map((ratio) => {
                        const v = Math.round(sub.maxEssayPoints * ratio * 100) / 100;
                        return `<button type="button" class="btn btn-secondary btn-sm" data-quick-score="${v}">${v} đ</button>`;
                      })
                      .join('')}
                  </div>
                </div>`
              : ''
          }

          <div class="field">
            <label class="field-label">Lời phê &amp; Nhận xét của giáo viên</label>
            <textarea id="input-teacher-comment" class="textarea" rows="3" placeholder="Nhập lời nhận xét, động viên hoặc góp ý cho học sinh...">${escapeHtml(teacherComment)}</textarea>
            <div class="row" style="flex-wrap:wrap;gap:5px;margin-top:4px;">
              ${[
                'Bài làm xuất sắc, trình bày sạch đẹp!',
                'Cần chú ý điều kiện xác định.',
                'Làm tốt, cố gắng phát huy thêm nhé!',
              ]
                .map(
                  (msg) => `<button type="button" class="btn btn-ghost btn-sm" style="font-size:11.5px;background:var(--slate-100);" data-quick-msg="${escapeHtml(msg)}">${escapeHtml(msg)}</button>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `,
    footer: `
      <button class="btn btn-secondary" data-modal-close>Đóng</button>
      <button class="btn btn-primary" id="save-grade-btn">${icon('check', 'icon-sm')} Lưu điểm &amp; hoàn tất</button>
    `,
    onMount: (el, close) => {
      const updateLive = () => {
        el.querySelector('#live-final-score').textContent = formatScore(previewScore());
        const es = el.querySelector('#live-essay-score');
        if (es) es.textContent = essayScore;
      };

      const scoreInput = el.querySelector('#input-essay-score');
      if (scoreInput) {
        scoreInput.addEventListener('input', () => {
          essayScore = Math.max(0, Math.min(sub.maxEssayPoints, parseFloat(scoreInput.value) || 0));
          updateLive();
        });
        el.querySelectorAll('[data-quick-score]').forEach((btn) =>
          btn.addEventListener('click', () => {
            essayScore = Number(btn.dataset.quickScore);
            scoreInput.value = essayScore;
            updateLive();
          })
        );
      }

      const commentInput = el.querySelector('#input-teacher-comment');
      el.querySelectorAll('[data-quick-msg]').forEach((btn) =>
        btn.addEventListener('click', () => {
          commentInput.value = btn.dataset.quickMsg;
        })
      );

      // Stamp annotation canvas
      if (firstEssayWithImg) {
        const canvas = el.querySelector('#essay-canvas');
        renderStamps(el);
        el.querySelectorAll('[data-stamp-tool]').forEach((btn) =>
          btn.addEventListener('click', () => {
            activeStamp = btn.dataset.stampTool;
            el.querySelectorAll('[data-stamp-tool]').forEach((b) => {
              b.className = 'btn btn-sm btn-secondary';
            });
            if (activeStamp === 'check') btn.className = 'btn btn-sm btn-success';
            else if (activeStamp === 'cross') btn.className = 'btn btn-sm btn-danger';
            else btn.className = 'btn btn-sm btn-soft';
          })
        );
        el.querySelector('#clear-stamps-btn')?.addEventListener('click', () => {
          stamps = [];
          renderStamps(el);
        });
        canvas.addEventListener('click', (e) => {
          if (e.target.closest('[data-rm-stamp]')) return;
          const rect = canvas.getBoundingClientRect();
          const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
          const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
          stamps.push({ x, y, type: activeStamp });
          renderStamps(el);
        });
      }

      el.querySelector('#save-grade-btn').addEventListener('click', () => {
        updateSubmissionGrade(sub.id, {
          essayScore,
          teacherComment: commentInput.value.trim(),
          stamps,
        });
        close();
        toast(`Đã lưu điểm ${formatScore(previewScore())} cho ${sub.studentName}`, 'success');
      });
    },
  });
}
