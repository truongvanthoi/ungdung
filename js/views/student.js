// Student Portal, Check-in, Distraction-Free Exam Runner (Timer, Palette, Anti-cheat, Photo Upload), and Result Review

import { icon } from '../icons.js';
import {
  getState,
  getExamById,
  getExamByCode,
  getClassById,
  createSubmission,
  saveDraft,
  getDraft,
  clearDraft,
} from '../store.js';
import { renderScoreRing } from '../charts.js';
import {
  escapeHtml,
  formatDuration,
  formatDurationWords,
  formatDateShort,
  formatScore,
  getRank,
  openModal,
  confirmDialog,
  toast,
  resizeImageFile,
  shuffleArray,
} from '../utils.js';

const OPT_LETTERS = ['A', 'B', 'C', 'D'];
let activeTimer = null;
let activeVisibilityHandler = null;

export function cleanupExamRunner() {
  if (activeTimer) {
    clearInterval(activeTimer);
    activeTimer = null;
  }
  if (activeVisibilityHandler) {
    document.removeEventListener('visibilitychange', activeVisibilityHandler);
    activeVisibilityHandler = null;
  }
}

// =========================================================================
// 1. STUDENT PORTAL (Enter Exam Code + Browse Assigned Exams)
// =========================================================================
export function renderStudentPortal(container, ctx) {
  cleanupExamRunner();
  const state = getState();
  const published = state.exams.filter((e) => e.status === 'published');

  container.innerHTML = `
    <div class="student-portal">
      <div class="join-banner">
        <div style="position:relative;z-index:1;">
          <div class="badge" style="background:rgba(255,255,255,0.18);color:#fff;margin-bottom:12px;">
            ${icon('graduation', 'icon-sm')} Cổng học sinh EduZota
          </div>
          <h1>Làm bài thi trực tuyến nhanh chóng, tập trung &amp; minh bạch</h1>
          <p>Nhập mã đề do giáo viên cung cấp hoặc chọn bài tập được giao bên dưới để bắt đầu làm bài ngay — không cần cài đặt phần mềm.</p>
        </div>

        <div class="join-box">
          <label class="field-label" style="display:block;margin-bottom:8px;">Nhập mã đề thi (6 ký tự)</label>
          <div class="row" style="gap:8px;">
            <input id="student-code-input" class="input join-code-input" maxlength="10" placeholder="TOAN12" style="flex:1;" />
            <button id="student-join-btn" class="btn btn-primary btn-lg">${icon('arrowRight', 'icon-sm')} Vào thi</button>
          </div>
          <div class="quick-codes">
            <span class="text-xs text-muted">Mã dùng thử:</span>
            ${published
              .slice(0, 3)
              .map(
                (e) => `<button class="quick-code-btn" data-quick-code="${escapeHtml(e.code)}">${escapeHtml(e.code)}</button>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="row-between" style="margin-bottom:16px;">
        <div>
          <h2 style="font-size:19px;">Đề thi &amp; Bài tập đang mở (${published.length})</h2>
          <p class="text-sm text-muted">Chọn một đề bất kỳ để vào màn hình xác nhận thông tin học sinh</p>
        </div>
      </div>

      ${
        published.length === 0
          ? `<div class="card empty-state"><p>Hiện chưa có đề thi nào đang mở.</p></div>`
          : `<div class="grid grid-2">
              ${published
                .map((exam) => {
                  const hasDraft = Boolean(getDraft(exam.id));
                  const clsNames = (exam.classIds || [])
                    .map((cid) => getClassById(cid)?.name)
                    .filter(Boolean);
                  const hasEssay = exam.questions.some((q) => q.type === 'essay');
                  return `
                    <div class="exam-card">
                      <div class="row-between">
                        <div class="row" style="gap:6px;flex-wrap:wrap;">
                          <span class="badge ${exam.type === 'exam' ? 'badge-blue' : 'badge-emerald'}">${exam.type === 'exam' ? 'Đề thi' : 'Bài tập'}</span>
                          <span class="badge badge-slate">${escapeHtml(exam.subject)}</span>
                          ${hasDraft ? `<span class="badge badge-amber">Đang làm dở</span>` : ''}
                        </div>
                        <span class="code-chip" style="cursor:default;">${escapeHtml(exam.code)}</span>
                      </div>

                      <h3 class="exam-card-title">${escapeHtml(exam.title)}</h3>

                      <div class="exam-card-meta">
                        <span>${icon('clock', 'icon-sm')} ${exam.durationMinutes} phút</span>
                        <span>${icon('layers', 'icon-sm')} ${exam.questions.length} câu</span>
                        ${hasEssay ? `<span>${icon('image', 'icon-sm')} Có tự luận</span>` : ''}
                        ${exam.settings.antiCheat ? `<span style="color:var(--brand-700);">${icon('shield', 'icon-sm')} Giám sát tab</span>` : ''}
                      </div>

                      <div class="exam-card-footer">
                        <span class="text-xs text-muted">
                          ${clsNames.length ? escapeHtml(clsNames.join(', ')) : 'Tự do'} · Hạn: ${formatDateShort(exam.deadline)}
                        </span>
                        <button class="btn btn-primary btn-sm" data-start-exam="${exam.id}">
                          ${icon('play', 'icon-sm')} ${hasDraft ? 'Tiếp tục làm' : 'Bắt đầu làm bài'}
                        </button>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
      }
    </div>
  `;

  const tryJoin = (code) => {
    const exam = getExamByCode(code);
    if (!exam) {
      toast(`Không tìm thấy đề thi với mã "${code.toUpperCase()}"`, 'error');
      return;
    }
    if (exam.status !== 'published') {
      toast('Đề thi này hiện đang ở chế độ bản nháp (chưa mở).', 'warn');
      return;
    }
    openCheckinModal(exam, ctx);
  };

  const input = container.querySelector('#student-code-input');
  container.querySelector('#student-join-btn').addEventListener('click', () => {
    if (!input.value.trim()) return toast('Vui lòng nhập mã đề thi', 'warn');
    tryJoin(input.value);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) tryJoin(input.value);
  });
  container.querySelectorAll('[data-quick-code]').forEach((btn) =>
    btn.addEventListener('click', () => {
      input.value = btn.dataset.quickCode;
      tryJoin(btn.dataset.quickCode);
    })
  );
  container.querySelectorAll('[data-start-exam]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const exam = getExamById(btn.dataset.startExam);
      if (exam) openCheckinModal(exam, ctx);
    })
  );
}

// =========================================================================
// 2. CHECK-IN MODAL (Student Info + Exam Rules)
// =========================================================================
export function openCheckinModal(exam, ctx) {
  const state = getState();
  const last = state.lastStudent || { name: '', code: '', className: '' };
  const existingDraft = getDraft(exam.id);

  openModal({
    title: 'Xác nhận vào làm bài',
    body: `
      <div class="stack" style="gap:14px;">
        <div style="padding:12px 14px;border-radius:var(--radius-sm);background:var(--brand-50);border:1px solid var(--brand-100);">
          <div class="fw-700" style="color:var(--brand-900);margin-bottom:4px;">${escapeHtml(exam.title)}</div>
          <div class="text-xs" style="color:var(--brand-700);">
            Mã đề: <b>${escapeHtml(exam.code)}</b> · Thời gian: <b>${exam.durationMinutes} phút</b> · Số câu: <b>${exam.questions.length} câu</b>
          </div>
        </div>

        ${
          exam.settings.antiCheat
            ? `<div class="row" style="align-items:flex-start;gap:10px;padding:10px 12px;border-radius:var(--radius-sm);background:var(--amber-50);border:1px solid var(--amber-100);color:var(--amber-700);font-size:12.5px;">
                ${icon('shield', 'icon-sm')}
                <div><b>Lưu ý giám sát thi:</b> Đề thi có bật chế độ ghi nhận số lần rời khỏi tab/trình duyệt. Vui lòng giữ màn hình bài làm trong suốt thời gian thi.</div>
              </div>`
            : ''
        }

        <div class="field">
          <label class="field-label">Họ và tên học sinh *</label>
          <input id="ci-name" class="input" placeholder="VD: Nguyễn Minh Anh" value="${escapeHtml(existingDraft?.studentName || last.name)}" />
        </div>
        <div class="grid grid-2">
          <div class="field">
            <label class="field-label">Lớp học</label>
            <input id="ci-class" class="input" list="class-suggestions" placeholder="VD: 12A1 - Toán" value="${escapeHtml(existingDraft?.className || last.className)}" />
            <datalist id="class-suggestions">
              ${state.classes.map((c) => `<option value="${escapeHtml(c.name)}"></option>`).join('')}
            </datalist>
          </div>
          <div class="field">
            <label class="field-label">Mã học sinh / SBD</label>
            <input id="ci-code" class="input mono" placeholder="VD: HS1201" value="${escapeHtml(existingDraft?.studentCode || last.code)}" />
          </div>
        </div>

        ${
          existingDraft
            ? `<div class="row-between" style="padding:10px 12px;border-radius:var(--radius-sm);background:var(--emerald-50);border:1px solid var(--emerald-100);font-size:12.5px;color:var(--emerald-700);">
                <span>Hệ thống tìm thấy bài làm nháp đã lưu tự động.</span>
                <button type="button" class="btn btn-ghost btn-sm" id="discard-draft-btn" style="color:var(--rose-600);">Làm lại từ đầu</button>
              </div>`
            : ''
        }
      </div>
    `,
    footer: `
      <button class="btn btn-secondary" data-modal-close>Quay lại</button>
      <button class="btn btn-primary" id="ci-start-btn">${icon('play', 'icon-sm')} ${existingDraft ? 'Tiếp tục làm bài' : 'Bắt đầu tính giờ'}</button>
    `,
    onMount: (el, close) => {
      let useDraft = Boolean(existingDraft);
      el.querySelector('#discard-draft-btn')?.addEventListener('click', (e) => {
        clearDraft(exam.id);
        useDraft = false;
        e.target.closest('div').remove();
        toast('Đã xóa bản nháp cũ', 'info');
      });
      el.querySelector('#ci-start-btn').addEventListener('click', () => {
        const studentName = el.querySelector('#ci-name').value.trim();
        if (!studentName) return toast('Vui lòng nhập họ và tên học sinh', 'warn');
        const studentCode = el.querySelector('#ci-code').value.trim();
        const className = el.querySelector('#ci-class').value.trim() || 'Tự do';
        close();
        ctx.enterExamRunner({
          exam,
          studentName,
          studentCode,
          className,
          draft: useDraft ? existingDraft : null,
        });
      });
    },
  });
}

// =========================================================================
// 3. DISTRACTION-FREE EXAM RUNNER
// =========================================================================
export function renderExamRunner(container, ctx, session) {
  cleanupExamRunner();
  const { exam, studentName, studentCode, className, draft } = session;

  // Build question order (shuffle if enabled, preserve on resume)
  let questions = exam.questions.map((q) => ({ ...q }));
  if (!draft && exam.settings.shuffleQuestions) {
    questions = shuffleArray(questions);
  }
  const optionOrders = {};
  questions.forEach((q) => {
    if (q.type === 'mcq') {
      const indices = q.options.map((_, i) => i);
      optionOrders[q.id] = draft?.optionOrders?.[q.id]
        ? draft.optionOrders[q.id]
        : exam.settings.shuffleOptions
          ? shuffleArray(indices)
          : indices;
    }
  });

  let answers = draft?.answers ? JSON.parse(JSON.stringify(draft.answers)) : {};
  let attachments = draft?.attachments ? JSON.parse(JSON.stringify(draft.attachments)) : {};
  let flagged = new Set(draft?.flagged || []);
  let remainingSec = draft?.remainingSec != null ? Number(draft.remainingSec) : exam.durationMinutes * 60;
  let elapsedSec = draft?.elapsedSec != null ? Number(draft.elapsedSec) : 0;
  let tabSwitches = draft?.tabSwitches || 0;
  let viewMode = 'all'; // 'all' | 'single'
  let currentIdx = 0;
  let fontSize = 15.5;
  let submitted = false;

  const isAnswered = (q) => {
    const a = answers[q.id];
    if (q.type === 'mcq') return a != null && a !== '';
    if (q.type === 'short') return String(a ?? '').trim().length > 0;
    if (q.type === 'truefalse') {
      const stmts = q.statements || [];
      return a && stmts.some((s) => typeof a[s.id] === 'boolean');
    }
    if (q.type === 'essay') {
      return String(a ?? '').trim().length > 0 || (attachments[q.id] || []).length > 0;
    }
    return false;
  };

  const persistDraft = () => {
    if (submitted) return;
    saveDraft(exam.id, {
      studentName,
      studentCode,
      className,
      answers,
      attachments,
      flagged: [...flagged],
      remainingSec,
      elapsedSec,
      tabSwitches,
      optionOrders,
    });
  };

  const doSubmit = (auto = false) => {
    if (submitted) return;
    submitted = true;
    cleanupExamRunner();
    const sub = createSubmission({
      exam,
      studentName,
      studentCode,
      className,
      answers,
      attachments,
      durationSeconds: Math.max(1, elapsedSec),
      tabSwitches,
    });
    if (auto) toast('Hết giờ làm bài! Hệ thống đã tự động nộp bài.', 'warn', 4500);
    else toast('Đã nộp bài thành công!', 'success');
    ctx.showSubmissionResult(sub.id);
  };

  const renderQuestionCard = (q, idx) => {
    const isFlag = flagged.has(q.id);
    let inner = '';

    if (q.type === 'mcq') {
      const order = optionOrders[q.id] || q.options.map((_, i) => i);
      inner = `
        <div class="option-list">
          ${order
            .map((origIdx, displayIdx) => {
              const selected = answers[q.id] === origIdx;
              return `
                <button type="button" class="option-item ${selected ? 'selected' : ''}" data-mcq-pick="${q.id}:${origIdx}">
                  <span class="option-key">${OPT_LETTERS[displayIdx]}</span>
                  <span style="flex:1;">${escapeHtml(q.options[origIdx])}</span>
                </button>`;
            })
            .join('')}
        </div>`;
    } else if (q.type === 'truefalse') {
      const given = answers[q.id] || {};
      inner = `
        <table class="tf-table">
          <thead>
            <tr>
              <th style="text-align:left;">Mệnh đề</th>
              <th style="width:140px;text-align:center;">Lựa chọn</th>
            </tr>
          </thead>
          <tbody>
            ${(q.statements || [])
              .map(
                (s) => `
                <tr>
                  <td><b class="mono">${s.label})</b> ${escapeHtml(s.text)}</td>
                  <td style="text-align:center;white-space:nowrap;">
                    <button type="button" class="tf-pill ${given[s.id] === true ? 'active-true' : ''}" data-tf-pick="${q.id}:${s.id}:true">Đúng</button>
                    <button type="button" class="tf-pill ${given[s.id] === false ? 'active-false' : ''}" data-tf-pick="${q.id}:${s.id}:false" style="margin-left:4px;">Sai</button>
                  </td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`;
    } else if (q.type === 'short') {
      inner = `
        <div class="field" style="max-width:340px;">
          <label class="field-label">Nhập đáp án ngắn của bạn:</label>
          <input type="text" class="input mono" style="font-size:16px;" data-short-input="${q.id}" placeholder="VD: 42 hoặc 3.5" value="${escapeHtml(answers[q.id] || '')}" />
        </div>`;
    } else if (q.type === 'essay') {
      const imgs = attachments[q.id] || [];
      inner = `
        <div class="field">
          <label class="field-label">Trình bày lời giải trực tiếp:</label>
          <textarea class="textarea" rows="5" data-essay-input="${q.id}" placeholder="Gõ bài làm tự luận của bạn vào đây...">${escapeHtml(answers[q.id] || '')}</textarea>
        </div>
        <label class="upload-zone">
          ${icon('image', 'icon-lg')}
          <span class="fw-600 text-sm">Hoặc đính kèm ảnh chụp bài làm viết tay</span>
          <span class="text-xs text-muted">Hỗ trợ JPG, PNG (tự động nén gọn để nộp nhanh)</span>
          <input type="file" accept="image/*" multiple data-essay-upload="${q.id}" style="display:none;" />
        </label>
        ${
          imgs.length > 0
            ? `<div class="attachment-grid">
                ${imgs
                  .map(
                    (src, imIdx) => `
                    <div class="attachment-thumb">
                      <img src="${src}" alt="Ảnh đính kèm ${imIdx + 1}" />
                      <button type="button" class="attachment-remove" data-rm-img="${q.id}:${imIdx}" aria-label="Xóa ảnh">${icon('x', 'icon-sm')}</button>
                    </div>`
                  )
                  .join('')}
              </div>`
            : ''
        }`;
    }

    return `
      <div class="q-card ${isFlag ? 'flagged' : ''}" id="q-card-${idx}">
        <div class="q-header">
          <div class="row" style="gap:8px;flex-wrap:wrap;">
            <span class="q-num-pill">Câu ${idx + 1}</span>
            <span class="badge badge-slate">${q.points} điểm</span>
          </div>
          <button type="button" class="btn btn-sm ${isFlag ? 'btn-soft' : 'btn-ghost'}" data-flag-q="${q.id}" style="color:${isFlag ? 'var(--amber-700)' : 'var(--slate-500)'};background:${isFlag ? 'var(--amber-50)' : ''};">
            ${icon('flag', 'icon-sm')} ${isFlag ? 'Đã đánh dấu' : 'Đánh dấu'}
          </button>
        </div>
        <div class="q-text">${escapeHtml(q.text)}</div>
        ${inner}
      </div>`;
  };

  const renderPalette = () => {
    const done = questions.filter((q) => isAnswered(q)).length;
    const pct = questions.length ? Math.round((done / questions.length) * 100) : 0;
    const palEl = container.querySelector('#runner-palette-inner');
    if (!palEl) return;

    palEl.innerHTML = `
      <div class="row-between">
        <span class="fw-700" style="font-size:14px;">Phiếu trả lời</span>
        <span class="mono fw-700 text-xs" style="color:var(--brand-700);">${done}/${questions.length}</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill ${pct === 100 ? 'emerald' : ''}" style="width:${pct}%;"></div>
      </div>
      <div class="palette-grid">
        ${questions
          .map((q, idx) => {
            const cls = [
              'palette-btn',
              isAnswered(q) ? 'answered' : '',
              flagged.has(q.id) ? 'flagged' : '',
              viewMode === 'single' && idx === currentIdx ? 'current' : '',
            ].join(' ');
            return `<button type="button" class="${cls}" data-jump-q="${idx}">${idx + 1}</button>`;
          })
          .join('')}
      </div>
      <div class="palette-legend">
        <span><span class="legend-dot" style="background:var(--brand-600);"></span>Đã làm</span>
        <span><span class="legend-dot" style="background:var(--amber-500);"></span>Cần xem lại</span>
        <span><span class="legend-dot" style="background:#fff;border:1px solid var(--slate-300);"></span>Chưa làm</span>
      </div>
      <button class="btn btn-primary" id="palette-submit-btn" style="width:100%;margin-top:4px;">${icon('checkCircle', 'icon-sm')} Nộp bài thi</button>
    `;

    palEl.querySelectorAll('[data-jump-q]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.jumpQ);
        if (viewMode === 'single') {
          currentIdx = idx;
          renderQuestions();
          renderPalette();
        } else {
          document.getElementById(`q-card-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      })
    );
    palEl.querySelector('#palette-submit-btn').addEventListener('click', promptSubmit);
  };

  const renderQuestions = () => {
    const qArea = container.querySelector('#runner-questions-area');
    qArea.style.setProperty('--q-font-size', `${fontSize}px`);

    if (viewMode === 'single') {
      const q = questions[currentIdx];
      qArea.innerHTML = `
        ${renderQuestionCard(q, currentIdx)}
        <div class="row-between">
          <button class="btn btn-secondary" id="prev-q-btn" ${currentIdx === 0 ? 'disabled' : ''}>${icon('arrowLeft', 'icon-sm')} Câu trước</button>
          <span class="text-sm text-muted fw-600">Câu ${currentIdx + 1} / ${questions.length}</span>
          <button class="btn btn-primary" id="next-q-btn" ${currentIdx === questions.length - 1 ? 'disabled' : ''}>Câu tiếp ${icon('arrowRight', 'icon-sm')}</button>
        </div>
      `;
      qArea.querySelector('#prev-q-btn')?.addEventListener('click', () => {
        currentIdx = Math.max(0, currentIdx - 1);
        renderQuestions();
        renderPalette();
      });
      qArea.querySelector('#next-q-btn')?.addEventListener('click', () => {
        currentIdx = Math.min(questions.length - 1, currentIdx + 1);
        renderQuestions();
        renderPalette();
      });
    } else {
      qArea.innerHTML = questions.map((q, idx) => renderQuestionCard(q, idx)).join('');
    }

    // Bind question interactions
    qArea.querySelectorAll('[data-mcq-pick]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qid, oi] = btn.dataset.mcqPick.split(':');
        answers[qid] = Number(oi);
        persistDraft();
        renderQuestions();
        renderPalette();
      })
    );
    qArea.querySelectorAll('[data-tf-pick]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qid, stid, valStr] = btn.dataset.tfPick.split(':');
        if (!answers[qid]) answers[qid] = {};
        answers[qid][stid] = valStr === 'true';
        persistDraft();
        renderQuestions();
        renderPalette();
      })
    );
    qArea.querySelectorAll('[data-short-input]').forEach((inp) =>
      inp.addEventListener('input', () => {
        answers[inp.dataset.shortInput] = inp.value;
        persistDraft();
        renderPalette();
      })
    );
    qArea.querySelectorAll('[data-essay-input]').forEach((inp) =>
      inp.addEventListener('input', () => {
        answers[inp.dataset.essayInput] = inp.value;
        persistDraft();
        renderPalette();
      })
    );
    qArea.querySelectorAll('[data-essay-upload]').forEach((fileInput) =>
      fileInput.addEventListener('change', async () => {
        const qid = fileInput.dataset.essayUpload;
        const files = [...(fileInput.files || [])];
        if (!files.length) return;
        if (!attachments[qid]) attachments[qid] = [];
        for (const f of files.slice(0, 3)) {
          try {
            const dataUrl = await resizeImageFile(f);
            attachments[qid].push(dataUrl);
          } catch (err) {
            toast(err.message, 'error');
          }
        }
        persistDraft();
        renderQuestions();
        renderPalette();
        toast('Đã đính kèm ảnh bài làm', 'success');
      })
    );
    qArea.querySelectorAll('[data-rm-img]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qid, i] = btn.dataset.rmImg.split(':');
        attachments[qid]?.splice(Number(i), 1);
        persistDraft();
        renderQuestions();
        renderPalette();
      })
    );
    qArea.querySelectorAll('[data-flag-q]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const qid = btn.dataset.flagQ;
        if (flagged.has(qid)) flagged.delete(qid);
        else flagged.add(qid);
        persistDraft();
        renderQuestions();
        renderPalette();
      })
    );
  };

  const promptSubmit = () => {
    const unanswered = questions.length - questions.filter((q) => isAnswered(q)).length;
    confirmDialog({
      title: 'Xác nhận nộp bài',
      message:
        unanswered > 0
          ? `Bạn còn ${unanswered} câu chưa trả lời. Bạn vẫn muốn nộp bài ngay bây giờ chứ?`
          : 'Bạn đã hoàn thành tất cả các câu hỏi. Xác nhận nộp bài ngay?',
      confirmText: 'Nộp bài ngay',
      onConfirm: () => doSubmit(false),
    });
  };

  const updateTimerUI = () => {
    const tEl = container.querySelector('#runner-timer');
    if (!tEl) return;
    tEl.querySelector('span').textContent = formatDuration(remainingSec);
    tEl.className = 'runner-timer';
    if (remainingSec <= 60) tEl.classList.add('danger');
    else if (remainingSec <= 300) tEl.classList.add('warn');
  };

  container.innerHTML = `
    <div class="exam-runner">
      <header class="runner-header">
        <div class="row" style="min-width:0;gap:12px;">
          <button class="btn btn-ghost btn-icon btn-sm" id="exit-runner-btn" title="Thoát (lưu nháp)">${icon('arrowLeft')}</button>
          <div style="min-width:0;">
            <div class="fw-700" style="font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:380px;">${escapeHtml(exam.title)}</div>
            <div class="text-xs text-muted">${escapeHtml(studentName)} · ${escapeHtml(className)} ${studentCode ? `(${escapeHtml(studentCode)})` : ''}</div>
          </div>
        </div>

        <div class="row" style="gap:10px;flex-wrap:wrap;">
          ${
            exam.settings.antiCheat
              ? `<span id="cheat-badge" class="badge ${tabSwitches > 0 ? 'badge-rose' : 'badge-emerald'}">${icon('shield', 'icon-sm')} Thoát tab: ${tabSwitches}</span>`
              : ''
          }
          <div id="runner-timer" class="runner-timer">${icon('clock', 'icon-sm')} <span>${formatDuration(remainingSec)}</span></div>
          <button class="btn btn-primary btn-sm" id="header-submit-btn">Nộp bài</button>
        </div>
      </header>

      <div class="runner-layout">
        <div>
          <div class="row-between" style="margin-bottom:14px;">
            <div class="tabs">
              <button class="tab-btn active" data-vmode="all">Tất cả câu hỏi</button>
              <button class="tab-btn" data-vmode="single">Từng câu một</button>
            </div>
            <div class="row" style="gap:6px;">
              <button class="btn btn-secondary btn-sm" id="font-dec-btn" title="Giảm cỡ chữ">A-</button>
              <button class="btn btn-secondary btn-sm" id="font-inc-btn" title="Tăng cỡ chữ">A+</button>
            </div>
          </div>
          <div id="runner-questions-area" class="runner-questions"></div>
        </div>

        <aside class="runner-palette">
          <div id="runner-palette-inner" class="stack" style="gap:12px;"></div>
        </aside>
      </div>
    </div>
  `;

  container.querySelector('#exit-runner-btn').addEventListener('click', () => {
    persistDraft();
    cleanupExamRunner();
    toast('Đã lưu nháp bài làm của bạn', 'info');
    ctx.exitExamRunner();
  });
  container.querySelector('#header-submit-btn').addEventListener('click', promptSubmit);
  container.querySelectorAll('[data-vmode]').forEach((btn) =>
    btn.addEventListener('click', () => {
      viewMode = btn.dataset.vmode;
      container.querySelectorAll('[data-vmode]').forEach((b) => b.classList.toggle('active', b === btn));
      renderQuestions();
      renderPalette();
    })
  );
  container.querySelector('#font-dec-btn').addEventListener('click', () => {
    fontSize = Math.max(13, fontSize - 1);
    container.querySelector('#runner-questions-area').style.setProperty('--q-font-size', `${fontSize}px`);
  });
  container.querySelector('#font-inc-btn').addEventListener('click', () => {
    fontSize = Math.min(21, fontSize + 1);
    container.querySelector('#runner-questions-area').style.setProperty('--q-font-size', `${fontSize}px`);
  });

  renderQuestions();
  renderPalette();
  updateTimerUI();

  // Live countdown timer + periodic autosave
  activeTimer = setInterval(() => {
    if (submitted) return;
    elapsedSec++;
    remainingSec = Math.max(0, remainingSec - 1);
    updateTimerUI();
    if (elapsedSec % 5 === 0) persistDraft();
    if (remainingSec <= 0) {
      doSubmit(true);
    }
  }, 1000);

  // Anti-cheat tab switch detection
  if (exam.settings.antiCheat) {
    activeVisibilityHandler = () => {
      if (document.hidden && !submitted) {
        tabSwitches++;
        persistDraft();
        const badge = container.querySelector('#cheat-badge');
        if (badge) {
          badge.className = 'badge badge-rose';
          badge.innerHTML = `${icon('alert', 'icon-sm')} Thoát tab: ${tabSwitches}`;
        }
        toast(`Cảnh báo: Hệ thống ghi nhận bạn vừa rời khỏi màn hình thi (lần ${tabSwitches}).`, 'warn', 4000);
      }
    };
    document.addEventListener('visibilitychange', activeVisibilityHandler);
  }
}

// =========================================================================
// 4. INSTANT RESULT & DETAILED REVIEW SCREEN
// =========================================================================
export function renderResultView(container, ctx, subId) {
  cleanupExamRunner();
  const state = getState();
  const sub = state.submissions.find((s) => s.id === subId);
  const exam = sub ? getExamById(sub.examId) : null;

  if (!sub || !exam) {
    container.innerHTML = `<div class="student-portal"><div class="card empty-state"><h3>Không tìm thấy kết quả</h3></div></div>`;
    return;
  }

  const canShowScore = exam.settings.showResultImmediately || sub.status === 'graded';
  const canShowExp = exam.settings.showExplanations;
  const rk = getRank(sub.finalScore);

  container.innerHTML = `
    <div class="student-portal" style="max-width:920px;">
      <div class="row-between" style="margin-bottom:18px;">
        <button class="btn btn-secondary btn-sm" id="res-back-btn">${icon('arrowLeft', 'icon-sm')} Về cổng học sinh</button>
        <span class="badge ${rk.badge}">${rk.label}</span>
      </div>

      <div class="result-hero">
        ${canShowScore ? renderScoreRing(sub.finalScore) : `<div class="stat-icon tone-amber" style="width:110px;height:110px;border-radius:50%;">${icon('clock', 'icon-xl')}</div>`}
        <div class="stack" style="gap:10px;">
          <div>
            <h1 style="font-size:23px;">${sub.status === 'pending_review' ? 'Đã nộp bài thành công — Đang chờ chấm tự luận' : 'Kết quả bài làm của bạn'}</h1>
            <p class="text-sm text-muted" style="margin-top:4px;">${escapeHtml(exam.title)} · Thí sinh: <b>${escapeHtml(sub.studentName)}</b> (${escapeHtml(sub.className)})</p>
          </div>
          <div class="row" style="flex-wrap:wrap;gap:10px;">
            <span class="badge badge-emerald">${icon('checkCircle', 'icon-sm')} Đúng: ${sub.correctCount}</span>
            <span class="badge badge-rose">${icon('xCircle', 'icon-sm')} Sai: ${sub.wrongCount}</span>
            <span class="badge badge-slate">Bỏ qua: ${sub.skippedCount}</span>
            <span class="badge badge-blue">${icon('clock', 'icon-sm')} ${formatDurationWords(sub.durationSeconds)}</span>
            ${sub.tabSwitches > 0 ? `<span class="badge badge-rose">${icon('alert', 'icon-sm')} Rời tab: ${sub.tabSwitches} lần</span>` : ''}
          </div>
          ${
            sub.maxEssayPoints > 0
              ? `<p class="text-sm" style="color:var(--slate-700);">
                  Điểm phần tự động hiện có: <b class="mono">${sub.autoPoints}/${sub.maxAutoPoints} đ</b>.
                  ${sub.status === 'pending_review' ? 'Phần tự luận đang chờ giáo viên chấm để cộng vào tổng điểm cuối cùng.' : `Điểm tự luận: <b class="mono">${sub.essayScore}/${sub.maxEssayPoints} đ</b>.`}
                </p>`
              : ''
          }
          ${sub.teacherComment ? `<div class="explanation-box" style="margin-top:0;"><b>Nhận xét của giáo viên:</b> ${escapeHtml(sub.teacherComment)}</div>` : ''}
        </div>
      </div>

      ${
        canShowExp
          ? `
            <h2 style="font-size:17px;margin-bottom:14px;">Xem lại đáp án &amp; lời giải chi tiết</h2>
            <div class="stack" style="gap:14px;">
              ${exam.questions
                .map((q, idx) => {
                  const ans = sub.answers?.[q.id];
                  const d = sub.details?.[q.id] || {};
                  const statusBadge =
                    q.type === 'essay'
                      ? `<span class="badge badge-amber">Tự luận</span>`
                      : d.status === 'correct'
                        ? `<span class="badge badge-emerald">Chính xác (+${d.earned}đ)</span>`
                        : d.status === 'partial'
                          ? `<span class="badge badge-amber">Đúng ${d.rightSubs}/${d.totalSubs} ý (+${d.earned}đ)</span>`
                          : d.status === 'skipped'
                            ? `<span class="badge badge-slate">Bỏ qua</span>`
                            : `<span class="badge badge-rose">Chưa đúng</span>`;

                  return `
                    <div class="q-card">
                      <div class="q-header">
                        <div class="row" style="gap:8px;">
                          <span class="q-num-pill">Câu ${idx + 1}</span>
                          ${statusBadge}
                        </div>
                        <span class="text-xs text-muted fw-600">${q.points} điểm</span>
                      </div>
                      <div class="q-text" style="font-size:15px;">${escapeHtml(q.text)}</div>
                      ${
                        q.type === 'mcq'
                          ? `<div class="option-list">
                              ${q.options
                                .map((o, oi) => {
                                  const isCorrect = oi === Number(q.correctIndex);
                                  const isChosen = oi === Number(ans);
                                  const cls = isCorrect ? 'review-correct' : isChosen ? 'review-wrong' : '';
                                  return `
                                    <div class="option-item ${cls}">
                                      <span class="option-key">${OPT_LETTERS[oi]}</span>
                                      <span style="flex:1;">${escapeHtml(o)}</span>
                                      ${isCorrect ? icon('check', 'icon-sm') : isChosen ? icon('x', 'icon-sm') : ''}
                                    </div>`;
                                })
                                .join('')}
                            </div>`
                          : q.type === 'truefalse'
                            ? `<div class="stack" style="gap:6px;">
                                ${(q.statements || [])
                                  .map((s) => {
                                    const picked = ans?.[s.id];
                                    const match = picked === s.correct;
                                    return `
                                      <div class="row-between" style="padding:8px 12px;border-radius:6px;background:${match ? 'var(--emerald-50)' : 'var(--rose-50)'};font-size:13px;">
                                        <span><b class="mono">${s.label})</b> ${escapeHtml(s.text)}</span>
                                        <span class="text-xs fw-700">Bạn chọn: ${picked == null ? '—' : picked ? 'Đúng' : 'Sai'} · Đ/Á: ${s.correct ? 'Đúng' : 'Sai'}</span>
                                      </div>`;
                                  })
                                  .join('')}
                              </div>`
                            : q.type === 'short'
                              ? `<div class="row" style="gap:12px;flex-wrap:wrap;font-size:13.5px;">
                                  <span>Bạn trả lời: <b class="mono">${escapeHtml(ans || 'Bỏ qua')}</b></span>
                                  <span style="color:var(--emerald-700);">Đáp án đúng: <b class="mono">${escapeHtml(q.correctText)}</b></span>
                                </div>`
                              : `<div style="padding:10px 12px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border-color);font-size:13.5px;white-space:pre-wrap;">${escapeHtml(ans || '(Không nhập văn bản)')}</div>`
                      }
                      ${q.explanation ? `<div class="explanation-box"><b>Lời giải:</b> ${escapeHtml(q.explanation)}</div>` : ''}
                    </div>`;
                })
                .join('')}
            </div>`
          : `<div class="card card-pad text-sm text-muted">Giáo viên hiện đang ẩn đáp án chi tiết cho đề thi này.</div>`
      }
    </div>
  `;

  container.querySelector('#res-back-btn').addEventListener('click', () => ctx.exitExamRunner());
}
