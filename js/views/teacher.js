// Teacher Views: Overview, Exams Library, Smart Exam Creator (Paste + Visual Editor), Classes, Question Bank, Print A4

import { icon } from '../icons.js';
import {
  getState,
  getExamById,
  getClassById,
  createExam,
  updateExam,
  duplicateExam,
  deleteExam,
  createClass,
  deleteClass,
  addStudentsToClass,
  removeStudent,
  addToBank,
  removeFromBank,
  getSubmissionsByExam,
} from '../store.js';
import { parseExamText, SAMPLE_PARSER_TEXT } from '../parser.js';
import {
  escapeHtml,
  stripDiacritics,
  initials,
  formatScore,
  formatDateShort,
  formatDateTime,
  copyText,
  openModal,
  confirmDialog,
  toast,
  uid,
  getRank,
} from '../utils.js';

const SUBJECTS = ['Toán học', 'Tiếng Anh', 'Vật lý', 'Hóa học', 'Sinh học', 'Ngữ văn', 'Lịch sử', 'Địa lý', 'Tin học', 'GDCD'];
const OPT_LETTERS = ['A', 'B', 'C', 'D'];

export function typeLabel(type) {
  if (type === 'mcq') return 'Trắc nghiệm';
  if (type === 'truefalse') return 'Đúng / Sai';
  if (type === 'short') return 'Trả lời ngắn';
  if (type === 'essay') return 'Tự luận';
  return type;
}

// =========================================================================
// 1. OVERVIEW
// =========================================================================
export function renderOverview(container, ctx) {
  const state = getState();
  const totalStudents = state.classes.reduce((sum, c) => sum + c.students.length, 0);
  const pendingSubs = state.submissions.filter((s) => s.status === 'pending_review');
  const gradedSubs = state.submissions.filter((s) => s.finalScore != null);
  const avgScore = gradedSubs.length
    ? gradedSubs.reduce((sum, s) => sum + Number(s.finalScore), 0) / gradedSubs.length
    : null;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Xin chào, ${escapeHtml(state.teacher.name)}</h1>
        <p class="page-subtitle">${escapeHtml(state.teacher.school)} · Quản lý đề thi, lớp học và chấm bài tập trung</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" data-nav="classes">${icon('users', 'icon-sm')} Thêm học sinh</button>
        <button class="btn btn-primary" data-nav="creator">${icon('sparkles', 'icon-sm')} Tạo đề nhanh</button>
      </div>
    </div>

    <div class="grid grid-4" style="margin-bottom:22px;">
      <div class="stat-card">
        <div>
          <div class="stat-label">Tổng số đề thi</div>
          <div class="stat-value">${state.exams.length}</div>
          <div class="stat-meta">${state.exams.filter((e) => e.status === 'published').length} đang mở · ${state.exams.filter((e) => e.status === 'draft').length} nháp</div>
        </div>
        <div class="stat-icon tone-blue">${icon('fileText', 'icon-lg')}</div>
      </div>

      <div class="stat-card">
        <div>
          <div class="stat-label">Tổng số học sinh</div>
          <div class="stat-value">${totalStudents}</div>
          <div class="stat-meta">Trên ${state.classes.length} lớp học</div>
        </div>
        <div class="stat-icon tone-emerald">${icon('users', 'icon-lg')}</div>
      </div>

      <div class="stat-card">
        <div>
          <div class="stat-label">Tự luận chờ chấm</div>
          <div class="stat-value" style="color:${pendingSubs.length > 0 ? 'var(--amber-600)' : 'var(--slate-900)'};">${pendingSubs.length}</div>
          <div class="stat-meta">${state.submissions.length} lượt nộp bài</div>
        </div>
        <div class="stat-icon tone-amber">${icon('edit', 'icon-lg')}</div>
      </div>

      <div class="stat-card">
        <div>
          <div class="stat-label">Điểm trung bình</div>
          <div class="stat-value">${formatScore(avgScore)}</div>
          <div class="stat-meta">Từ ${gradedSubs.length} bài đã chấm</div>
        </div>
        <div class="stat-icon tone-rose">${icon('award', 'icon-lg')}</div>
      </div>
    </div>

    <div class="grid grid-2" style="align-items:start;grid-template-columns:minmax(0,1.55fr) minmax(0,0.85fr);">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${icon('fileText', 'icon-sm')} Đề thi &amp; Bài tập gần đây</h2>
          <button class="btn btn-ghost btn-sm" data-nav="exams">Xem tất cả ${icon('arrowRight', 'icon-sm')}</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tên đề</th>
                <th>Mã đề</th>
                <th>Lượt nộp</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${state.exams
                .slice(0, 5)
                .map((exam) => {
                  const subs = getSubmissionsByExam(exam.id);
                  const pend = subs.filter((s) => s.status === 'pending_review').length;
                  return `
                    <tr>
                      <td>
                        <div class="fw-600" style="color:var(--slate-900);max-width:290px;">${escapeHtml(exam.title)}</div>
                        <div class="text-xs text-muted">${escapeHtml(exam.subject)} · ${exam.questions.length} câu · ${exam.durationMinutes} phút</div>
                      </td>
                      <td>
                        <button class="code-chip" data-copy-code="${escapeHtml(exam.code)}" title="Nhấn để sao chép mã đề">${escapeHtml(exam.code)} ${icon('copy', 'icon-sm')}</button>
                      </td>
                      <td>
                        <span class="fw-600">${subs.length}</span>
                        ${pend > 0 ? `<span class="badge badge-amber" style="margin-left:4px;">${pend} chờ</span>` : ''}
                      </td>
                      <td>
                        ${exam.status === 'published'
                          ? `<span class="badge badge-emerald">Đang mở</span>`
                          : `<span class="badge badge-slate">Bản nháp</span>`}
                      </td>
                      <td style="text-align:right;white-space:nowrap;">
                        <button class="btn btn-soft btn-sm" data-open-grading="${exam.id}">Kết quả</button>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="stack" style="gap:16px;">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('clock', 'icon-sm')} Bài tự luận cần chấm</h2>
            ${pendingSubs.length > 0 ? `<span class="badge badge-amber">${pendingSubs.length} bài</span>` : ''}
          </div>
          <div class="card-body" style="padding:12px 16px;">
            ${
              pendingSubs.length === 0
                ? `<p class="text-sm text-muted" style="padding:14px 4px;text-align:center;">Tất cả bài tự luận đã được chấm xong!</p>`
                : `<div class="stack" style="gap:10px;">
                    ${pendingSubs
                      .slice(0, 5)
                      .map((sub) => {
                        const exam = getExamById(sub.examId);
                        return `
                          <div class="row-between" style="padding:10px 12px;border:1px solid var(--border-color);border-radius:var(--radius-sm);background:var(--bg-subtle);">
                            <div class="row" style="min-width:0;">
                              <div class="avatar avatar-amber">${escapeHtml(initials(sub.studentName))}</div>
                              <div style="min-width:0;">
                                <div class="fw-600" style="font-size:13.5px;">${escapeHtml(sub.studentName)}</div>
                                <div class="text-xs text-muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px;">${escapeHtml(exam?.title || '')}</div>
                              </div>
                            </div>
                            <button class="btn btn-primary btn-sm" data-grade-sub="${sub.id}">Chấm ngay</button>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
            }
          </div>
        </div>

        <div class="card card-pad" style="background:linear-gradient(135deg,#eef3fe 0%,#f8fbff 100%);border-color:var(--brand-100);">
          <div class="row" style="align-items:flex-start;">
            <div class="stat-icon tone-blue">${icon('sparkles')}</div>
            <div style="flex:1;">
              <h3 style="font-size:14.5px;margin-bottom:4px;">Tách đề tự động từ Word / văn bản</h3>
              <p class="text-sm text-muted" style="margin-bottom:12px;">Dán nội dung đề có sẵn (Trắc nghiệm, Đúng/Sai 2025, Trả lời ngắn, Tự luận) để tạo đề thi online chỉ trong 10 giây.</p>
              <div class="row" style="flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm" data-nav="creator">Mở trình tạo đề</button>
                <button class="btn btn-secondary btn-sm" data-switch-student>Thử làm bài (Học sinh)</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((btn) =>
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.nav))
  );
  container.querySelectorAll('[data-copy-code]').forEach((btn) =>
    btn.addEventListener('click', () => copyText(btn.dataset.copyCode, `Đã sao chép mã đề ${btn.dataset.copyCode}`))
  );
  container.querySelectorAll('[data-open-grading]').forEach((btn) =>
    btn.addEventListener('click', () => ctx.navigate('grading', { examId: btn.dataset.openGrading }))
  );
  container.querySelectorAll('[data-grade-sub]').forEach((btn) =>
    btn.addEventListener('click', () => ctx.openGradeSubmission(btn.dataset.gradeSub))
  );
  container.querySelector('[data-switch-student]')?.addEventListener('click', () => ctx.setRole('student'));
}

// =========================================================================
// 2. EXAMS LIBRARY
// =========================================================================
let examFilter = { q: '', status: 'all', type: 'all' };

export function renderExamsLibrary(container, ctx) {
  const state = getState();

  const renderList = () => {
    const query = stripDiacritics(examFilter.q);
    const filtered = state.exams.filter((e) => {
      if (examFilter.status !== 'all' && e.status !== examFilter.status) return false;
      if (examFilter.type !== 'all' && e.type !== examFilter.type) return false;
      if (query) {
        const hay = stripDiacritics(`${e.title} ${e.subject} ${e.code}`);
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const listEl = container.querySelector('#exams-grid-wrap');
    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="card empty-state">
          <div class="empty-icon">${icon('fileText', 'icon-xl')}</div>
          <h3>Không tìm thấy đề thi nào</h3>
          <p class="text-sm">Thử đổi từ khóa tìm kiếm hoặc tạo đề thi mới.</p>
          <button class="btn btn-primary btn-sm" id="empty-create-btn">${icon('plus', 'icon-sm')} Tạo đề mới</button>
        </div>
      `;
      listEl.querySelector('#empty-create-btn')?.addEventListener('click', () => ctx.navigate('creator'));
      return;
    }

    listEl.innerHTML = `
      <div class="grid grid-2">
        ${filtered
          .map((exam) => {
            const subs = getSubmissionsByExam(exam.id);
            const pend = subs.filter((s) => s.status === 'pending_review').length;
            const assignedClasses = (exam.classIds || [])
              .map((cid) => getClassById(cid)?.name)
              .filter(Boolean);
            const hasEssay = exam.questions.some((q) => q.type === 'essay');

            return `
              <div class="exam-card">
                <div class="row-between">
                  <div class="row" style="gap:6px;flex-wrap:wrap;">
                    <span class="badge ${exam.type === 'exam' ? 'badge-blue' : 'badge-emerald'}">${exam.type === 'exam' ? 'Đề thi' : 'Bài tập'}</span>
                    <span class="badge badge-slate">${escapeHtml(exam.subject)}</span>
                    ${exam.status === 'draft' ? `<span class="badge badge-amber">Bản nháp</span>` : ''}
                    ${hasEssay ? `<span class="badge badge-slate">Có tự luận</span>` : ''}
                  </div>
                  <button class="code-chip" data-copy-code="${escapeHtml(exam.code)}" title="Sao chép mã đề">${escapeHtml(exam.code)} ${icon('copy', 'icon-sm')}</button>
                </div>

                <h3 class="exam-card-title">${escapeHtml(exam.title)}</h3>

                <div class="exam-card-meta">
                  <span>${icon('clock', 'icon-sm')} ${exam.durationMinutes} phút</span>
                  <span>${icon('layers', 'icon-sm')} ${exam.questions.length} câu hỏi</span>
                  <span>${icon('clipboard', 'icon-sm')} ${subs.length} lượt nộp ${pend > 0 ? `<b style="color:var(--amber-600);">(${pend} chờ chấm)</b>` : ''}</span>
                  ${exam.settings.antiCheat ? `<span style="color:var(--brand-700);">${icon('shield', 'icon-sm')} Chống gian lận</span>` : ''}
                </div>

                <div class="text-xs text-muted">
                  Lớp được giao: ${assignedClasses.length ? `<b style="color:var(--slate-700);">${escapeHtml(assignedClasses.join(', '))}</b>` : 'Mở tự do theo mã đề'} · Hạn nộp: ${formatDateShort(exam.deadline)}
                </div>

                <div class="exam-card-footer">
                  <div class="row" style="gap:6px;flex-wrap:wrap;">
                    <button class="btn btn-soft btn-sm" data-open-grading="${exam.id}">${icon('barChart', 'icon-sm')} Điểm số</button>
                    <button class="btn btn-secondary btn-sm" data-preview-exam="${exam.id}">${icon('play', 'icon-sm')} Làm thử</button>
                    <button class="btn btn-secondary btn-sm" data-print-exam="${exam.id}" title="In đề / xuất PDF A4">${icon('printer', 'icon-sm')}</button>
                  </div>
                  <div class="row" style="gap:4px;">
                    <button class="btn btn-ghost btn-icon btn-sm" data-toggle-status="${exam.id}" title="${exam.status === 'published' ? 'Chuyển sang bản nháp' : 'Xuất bản đề'}">
                      ${icon(exam.status === 'published' ? 'eye' : 'checkCircle', 'icon-sm')}
                    </button>
                    <button class="btn btn-ghost btn-icon btn-sm" data-edit-exam="${exam.id}" title="Chỉnh sửa đề">${icon('edit', 'icon-sm')}</button>
                    <button class="btn btn-ghost btn-icon btn-sm" data-dup-exam="${exam.id}" title="Nhân bản đề">${icon('copy', 'icon-sm')}</button>
                    <button class="btn btn-ghost btn-icon btn-sm" data-del-exam="${exam.id}" title="Xóa đề" style="color:var(--rose-600);">${icon('trash', 'icon-sm')}</button>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    listEl.querySelectorAll('[data-copy-code]').forEach((btn) =>
      btn.addEventListener('click', () => copyText(btn.dataset.copyCode, `Đã sao chép mã đề ${btn.dataset.copyCode}`))
    );
    listEl.querySelectorAll('[data-open-grading]').forEach((btn) =>
      btn.addEventListener('click', () => ctx.navigate('grading', { examId: btn.dataset.openGrading }))
    );
    listEl.querySelectorAll('[data-preview-exam]').forEach((btn) =>
      btn.addEventListener('click', () => ctx.startExamAsPreview(btn.dataset.previewExam))
    );
    listEl.querySelectorAll('[data-print-exam]').forEach((btn) =>
      btn.addEventListener('click', () => openPrintModal(getExamById(btn.dataset.printExam)))
    );
    listEl.querySelectorAll('[data-edit-exam]').forEach((btn) =>
      btn.addEventListener('click', () => ctx.navigate('creator', { editExamId: btn.dataset.editExam, mode: 'visual' }))
    );
    listEl.querySelectorAll('[data-dup-exam]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const copy = duplicateExam(btn.dataset.dupExam);
        if (copy) toast(`Đã nhân bản thành mã đề ${copy.code}`, 'success');
      })
    );
    listEl.querySelectorAll('[data-toggle-status]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const exam = getExamById(btn.dataset.toggleStatus);
        if (!exam) return;
        const next = exam.status === 'published' ? 'draft' : 'published';
        updateExam(exam.id, { status: next });
        toast(next === 'published' ? 'Đã mở đề cho học sinh làm bài' : 'Đã chuyển đề về bản nháp', 'success');
      })
    );
    listEl.querySelectorAll('[data-del-exam]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const exam = getExamById(btn.dataset.delExam);
        if (!exam) return;
        confirmDialog({
          title: 'Xóa đề thi',
          message: `Bạn có chắc muốn xóa "${exam.title}" cùng toàn bộ bài nộp liên quan?`,
          confirmText: 'Xóa đề',
          danger: true,
          onConfirm: () => {
            deleteExam(exam.id);
            toast('Đã xóa đề thi', 'info');
          },
        });
      })
    );
  };

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Đề thi &amp; Bài tập</h1>
        <p class="page-subtitle">Quản lý toàn bộ đề kiểm tra, chia sẻ mã đề, in bản A4 và theo dõi lượt nộp bài</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" data-nav="creator">${icon('plus', 'icon-sm')} Tạo đề mới</button>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-group">
        <div class="input-icon-wrap" style="min-width:250px;flex:1;max-width:360px;">
          ${icon('search', 'icon-sm')}
          <input id="exam-search" class="input" type="search" placeholder="Tìm tên đề, môn học, mã đề..." value="${escapeHtml(examFilter.q)}" />
        </div>
        <select id="exam-status-filter" class="select" style="width:auto;min-width:140px;">
          <option value="all" ${examFilter.status === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
          <option value="published" ${examFilter.status === 'published' ? 'selected' : ''}>Đang mở</option>
          <option value="draft" ${examFilter.status === 'draft' ? 'selected' : ''}>Bản nháp</option>
        </select>
        <select id="exam-type-filter" class="select" style="width:auto;min-width:130px;">
          <option value="all" ${examFilter.type === 'all' ? 'selected' : ''}>Mọi loại đề</option>
          <option value="exam" ${examFilter.type === 'exam' ? 'selected' : ''}>Đề thi</option>
          <option value="homework" ${examFilter.type === 'homework' ? 'selected' : ''}>Bài tập</option>
        </select>
      </div>
    </div>

    <div id="exams-grid-wrap"></div>
  `;

  container.querySelector('[data-nav="creator"]').addEventListener('click', () => ctx.navigate('creator'));
  container.querySelector('#exam-search').addEventListener('input', (e) => {
    examFilter.q = e.target.value;
    renderList();
  });
  container.querySelector('#exam-status-filter').addEventListener('change', (e) => {
    examFilter.status = e.target.value;
    renderList();
  });
  container.querySelector('#exam-type-filter').addEventListener('change', (e) => {
    examFilter.type = e.target.value;
    renderList();
  });

  renderList();
}

// =========================================================================
// 3. SMART EXAM CREATOR (Paste-to-Exam & Visual Editor)
// =========================================================================
export function renderCreator(container, ctx, params = {}) {
  const state = getState();
  const editingExam = params.editExamId ? getExamById(params.editExamId) : null;

  let draft = editingExam
    ? JSON.parse(JSON.stringify(editingExam))
    : {
        title: '',
        subject: 'Toán học',
        type: 'exam',
        durationMinutes: 45,
        deadline: '',
        status: 'published',
        classIds: state.classes[0] ? [state.classes[0].id] : [],
        settings: {
          shuffleQuestions: false,
          shuffleOptions: false,
          showResultImmediately: true,
          showExplanations: true,
          antiCheat: true,
          maxAttempts: 2,
        },
        questions: params.prefillQuestions ? JSON.parse(JSON.stringify(params.prefillQuestions)) : [],
      };

  let mode = params.mode || (editingExam || (params.prefillQuestions && params.prefillQuestions.length) ? 'visual' : 'paste');
  let rawText = mode === 'paste' && draft.questions.length === 0 ? SAMPLE_PARSER_TEXT : '';
  let warnings = [];

  if (mode === 'paste' && rawText) {
    const parsed = parseExamText(rawText);
    draft.questions = parsed.questions;
    warnings = parsed.warnings;
  }

  const totalPoints = () =>
    Math.round(draft.questions.reduce((acc, q) => acc + Number(q.points || 0), 0) * 100) / 100;

  const render = () => {
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${editingExam ? 'Chỉnh sửa đề thi' : 'Tạo đề thi & Bài tập nhanh'}</h1>
          <p class="page-subtitle">Dán văn bản để hệ thống tự tách câu hỏi chuẩn Azota, hoặc biên tập thủ công từng câu</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" id="creator-cancel-btn">${icon('arrowLeft', 'icon-sm')} Quay lại</button>
          <button class="btn btn-secondary" id="creator-save-draft">Lưu nháp</button>
          <button class="btn btn-primary" id="creator-publish-btn">${icon('check', 'icon-sm')} ${editingExam ? 'Cập nhật đề' : 'Xuất bản & lấy mã'}</button>
        </div>
      </div>

      <!-- Exam Metadata Card -->
      <div class="card card-pad" style="margin-bottom:18px;">
        <div class="grid grid-4" style="gap:14px;">
          <div class="field" style="grid-column:span 2;">
            <label class="field-label">Tên đề thi / Bài tập *</label>
            <input id="ex-title" class="input" placeholder="VD: Kiểm tra giữa kỳ 1 — Toán 12" value="${escapeHtml(draft.title)}" />
          </div>
          <div class="field">
            <label class="field-label">Môn học</label>
            <select id="ex-subject" class="select">
              ${SUBJECTS.map((s) => `<option value="${s}" ${draft.subject === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Phân loại</label>
            <select id="ex-type" class="select">
              <option value="exam" ${draft.type === 'exam' ? 'selected' : ''}>Đề thi / Kiểm tra</option>
              <option value="homework" ${draft.type === 'homework' ? 'selected' : ''}>Bài tập về nhà</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label">Thời gian làm bài (phút)</label>
            <input id="ex-duration" class="input" type="number" min="1" max="300" value="${draft.durationMinutes}" />
          </div>
          <div class="field">
            <label class="field-label">Hạn nộp bài</label>
            <input id="ex-deadline" class="input" type="date" value="${draft.deadline ? String(draft.deadline).slice(0, 10) : ''}" />
          </div>
          <div class="field" style="grid-column:span 2;">
            <label class="field-label">Giao cho lớp học</label>
            <div class="row" style="flex-wrap:wrap;gap:12px;padding-top:6px;">
              ${state.classes
                .map(
                  (c) => `
                  <label class="checkbox-row">
                    <input type="checkbox" data-cls-check="${c.id}" ${(draft.classIds || []).includes(c.id) ? 'checked' : ''} />
                    <span>${escapeHtml(c.name)}</span>
                  </label>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="divider"></div>
        <div class="row" style="flex-wrap:wrap;gap:16px 24px;">
          <label class="checkbox-row">
            <input type="checkbox" id="opt-antiCheat" ${draft.settings.antiCheat ? 'checked' : ''} />
            <span>${icon('shield', 'icon-sm')} Giám sát chuyển tab (chống gian lận)</span>
          </label>
          <label class="checkbox-row">
            <input type="checkbox" id="opt-shuffleQ" ${draft.settings.shuffleQuestions ? 'checked' : ''} />
            <span>Trộn thứ tự câu hỏi</span>
          </label>
          <label class="checkbox-row">
            <input type="checkbox" id="opt-shuffleO" ${draft.settings.shuffleOptions ? 'checked' : ''} />
            <span>Trộn đáp án A/B/C/D</span>
          </label>
          <label class="checkbox-row">
            <input type="checkbox" id="opt-showRes" ${draft.settings.showResultImmediately ? 'checked' : ''} />
            <span>Hiện điểm ngay sau khi nộp</span>
          </label>
          <label class="checkbox-row">
            <input type="checkbox" id="opt-showExp" ${draft.settings.showExplanations ? 'checked' : ''} />
            <span>Cho xem đáp án &amp; lời giải</span>
          </label>
        </div>
      </div>

      <!-- Mode Tabs -->
      <div class="row-between" style="margin-bottom:14px;">
        <div class="tabs">
          <button class="tab-btn ${mode === 'paste' ? 'active' : ''}" data-mode="paste">${icon('sparkles', 'icon-sm')} Dán văn bản tự tách câu</button>
          <button class="tab-btn ${mode === 'visual' ? 'active' : ''}" data-mode="visual">${icon('edit', 'icon-sm')} Soạn thảo trực quan (${draft.questions.length})</button>
        </div>
        <div class="row" style="gap:10px;">
          <span class="badge badge-blue">Tổng: ${draft.questions.length} câu</span>
          <span class="badge badge-emerald">Tổng điểm: ${totalPoints()} đ</span>
        </div>
      </div>

      <div id="creator-body"></div>
    `;

    bindMetaInputs();
    container.querySelector('#creator-cancel-btn').addEventListener('click', () => ctx.navigate('exams'));
    container.querySelector('#creator-save-draft').addEventListener('click', () => saveExam('draft'));
    container.querySelector('#creator-publish-btn').addEventListener('click', () => saveExam('published'));
    container.querySelectorAll('[data-mode]').forEach((btn) =>
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode;
        render();
      })
    );

    const body = container.querySelector('#creator-body');
    if (mode === 'paste') renderPasteMode(body);
    else renderVisualMode(body);
  };

  const bindMetaInputs = () => {
    container.querySelector('#ex-title').addEventListener('input', (e) => (draft.title = e.target.value));
    container.querySelector('#ex-subject').addEventListener('change', (e) => (draft.subject = e.target.value));
    container.querySelector('#ex-type').addEventListener('change', (e) => (draft.type = e.target.value));
    container.querySelector('#ex-duration').addEventListener('input', (e) => (draft.durationMinutes = Number(e.target.value) || 15));
    container.querySelector('#ex-deadline').addEventListener('change', (e) => (draft.deadline = e.target.value ? new Date(e.target.value + 'T23:59:59').toISOString() : null));
    container.querySelectorAll('[data-cls-check]').forEach((chk) =>
      chk.addEventListener('change', () => {
        const cid = chk.dataset.clsCheck;
        if (chk.checked) {
          if (!draft.classIds.includes(cid)) draft.classIds.push(cid);
        } else {
          draft.classIds = draft.classIds.filter((x) => x !== cid);
        }
      })
    );
    container.querySelector('#opt-antiCheat').addEventListener('change', (e) => (draft.settings.antiCheat = e.target.checked));
    container.querySelector('#opt-shuffleQ').addEventListener('change', (e) => (draft.settings.shuffleQuestions = e.target.checked));
    container.querySelector('#opt-shuffleO').addEventListener('change', (e) => (draft.settings.shuffleOptions = e.target.checked));
    container.querySelector('#opt-showRes').addEventListener('change', (e) => (draft.settings.showResultImmediately = e.target.checked));
    container.querySelector('#opt-showExp').addEventListener('change', (e) => (draft.settings.showExplanations = e.target.checked));
  };

  const renderPasteMode = (body) => {
    body.innerHTML = `
      <div class="creator-split">
        <div class="card card-pad stack">
          <div class="row-between">
            <h3 class="card-title">${icon('clipboard', 'icon-sm')} Nội dung đề thi (Copy từ Word / Docs)</h3>
            <div class="row" style="gap:6px;">
              <button class="btn btn-soft btn-sm" id="load-sample-btn">Nạp đề mẫu</button>
              <button class="btn btn-ghost btn-sm" id="clear-raw-btn">Xóa trắng</button>
            </div>
          </div>
          <div class="syntax-guide">
            <b>Cú pháp nhận diện thông minh:</b>
            Đặt dấu <code>*</code> trước đáp án đúng (VD: <code>*B. ...</code>),
            hoặc ghi <code>ĐÁP ÁN: 1.B 2.C</code> cuối đề.
            Hỗ trợ <code>[Đ/S]</code> (Đúng/Sai 4 ý 2025), <code>[TLN]</code> (Trả lời ngắn), <code>[TL]</code> (Tự luận) và <code>Lời giải:</code>.
          </div>
          <textarea id="raw-exam-input" class="textarea parser-textarea" placeholder="Dán đề thi của bạn vào đây...">${escapeHtml(rawText)}</textarea>
          <div class="row-between">
            <span class="text-xs text-muted">Tự động nhận diện theo thời gian thực khi bạn nhập hoặc dán</span>
            <button class="btn btn-primary btn-sm" id="switch-visual-btn">Chỉnh sửa chi tiết →</button>
          </div>
        </div>

        <div class="card card-pad stack">
          <div class="row-between">
            <h3 class="card-title">${icon('eye', 'icon-sm')} <span>Xem trước (<span id="pv-count">${draft.questions.length}</span> câu)</span></h3>
            <span class="badge badge-emerald" id="pv-pts">${totalPoints()} điểm</span>
          </div>
          <div id="pv-warnings"></div>
          <div id="pv-list" class="preview-q-list"></div>
        </div>
      </div>
    `;

    const updatePreview = () => {
      const warnEl = body.querySelector('#pv-warnings');
      const listEl = body.querySelector('#pv-list');
      body.querySelector('#pv-count').textContent = draft.questions.length;
      body.querySelector('#pv-pts').textContent = `${totalPoints()} điểm`;

      warnEl.innerHTML = warnings.length
        ? `<div class="syntax-guide" style="background:var(--amber-50);border-color:var(--amber-100);color:var(--amber-700);">
            ${warnings.map((w) => `<div>• ${escapeHtml(w)}</div>`).join('')}
           </div>`
        : '';

      if (draft.questions.length === 0) {
        listEl.innerHTML = `<div class="empty-state" style="padding:36px 16px;"><p class="text-sm">Chưa nhận diện được câu hỏi nào. Hãy thử nhấn <b>Nạp đề mẫu</b>.</p></div>`;
        return;
      }

      listEl.innerHTML = draft.questions
        .map(
          (q, idx) => `
          <div class="preview-q">
            <div class="row-between" style="margin-bottom:6px;">
              <div class="row" style="gap:6px;">
                <span class="badge badge-blue">Câu ${idx + 1}</span>
                <span class="badge badge-slate">${typeLabel(q.type)}</span>
              </div>
              <span class="text-xs fw-700 text-muted">${q.points} đ</span>
            </div>
            <div style="font-size:13.5px;font-weight:500;white-space:pre-wrap;color:var(--slate-900);">${escapeHtml(q.text)}</div>
            ${
              q.type === 'mcq'
                ? q.options
                    .map(
                      (opt, oi) => `
                      <div class="preview-opt ${Number(q.correctIndex) === oi ? 'correct' : ''}">
                        <span class="mono fw-700">${OPT_LETTERS[oi]}.</span>
                        <span style="flex:1;">${escapeHtml(opt)}</span>
                        ${Number(q.correctIndex) === oi ? icon('check', 'icon-sm') : ''}
                      </div>`
                    )
                    .join('')
                : q.type === 'truefalse'
                  ? `<div class="stack" style="gap:5px;margin-top:8px;">
                      ${(q.statements || [])
                        .map(
                          (s) => `
                          <div class="preview-opt ${s.correct ? 'correct' : ''}" style="margin-top:0;">
                            <b class="mono">${s.label})</b>
                            <span style="flex:1;">${escapeHtml(s.text)}</span>
                            <span class="badge ${s.correct ? 'badge-emerald' : 'badge-rose'}">${s.correct ? 'Đúng' : 'Sai'}</span>
                          </div>`
                        )
                        .join('')}
                    </div>`
                  : q.type === 'short'
                    ? `<div class="preview-opt correct" style="margin-top:8px;">Đáp án ngắn: <b class="mono">${escapeHtml(q.correctText || '—')}</b></div>`
                    : `<div class="text-xs text-muted" style="margin-top:8px;font-style:italic;">Học sinh nhập nội dung hoặc tải ảnh bài làm viết tay.</div>`
            }
            ${q.explanation ? `<div class="text-xs text-muted" style="margin-top:8px;"><b>Lời giải:</b> ${escapeHtml(q.explanation)}</div>` : ''}
          </div>`
        )
        .join('');
    };

    const textarea = body.querySelector('#raw-exam-input');
    textarea.addEventListener('input', () => {
      rawText = textarea.value;
      const res = parseExamText(rawText);
      draft.questions = res.questions;
      warnings = res.warnings;
      updatePreview();
    });
    body.querySelector('#load-sample-btn').addEventListener('click', () => {
      rawText = SAMPLE_PARSER_TEXT;
      textarea.value = rawText;
      const res = parseExamText(rawText);
      draft.questions = res.questions;
      warnings = res.warnings;
      updatePreview();
      toast('Đã nạp đề mẫu gồm đủ 4 dạng câu hỏi', 'success');
    });
    body.querySelector('#clear-raw-btn').addEventListener('click', () => {
      rawText = '';
      textarea.value = '';
      draft.questions = [];
      warnings = [];
      updatePreview();
    });
    body.querySelector('#switch-visual-btn').addEventListener('click', () => {
      mode = 'visual';
      render();
    });

    updatePreview();
  };

  const renderVisualMode = (body) => {
    body.innerHTML = `
      <div class="stack" style="gap:14px;">
        ${
          draft.questions.length === 0
            ? `<div class="card empty-state"><p>Chưa có câu hỏi nào. Hãy thêm câu hỏi bên dưới hoặc chuyển sang tab <b>Dán văn bản tự tách câu</b>.</p></div>`
            : draft.questions
                .map(
                  (q, idx) => `
                  <div class="editor-q-card" data-q-idx="${idx}">
                    <div class="row-between">
                      <div class="row" style="gap:8px;flex-wrap:wrap;">
                        <span class="q-num-pill">Câu ${idx + 1}</span>
                        <span class="badge badge-slate">${typeLabel(q.type)}</span>
                        <label class="row" style="gap:5px;font-size:12.5px;">
                          <span class="text-muted">Điểm:</span>
                          <input type="number" step="0.25" min="0" class="input" style="width:74px;padding:4px 8px;" data-q-pts="${idx}" value="${q.points}" />
                        </label>
                      </div>
                      <div class="row" style="gap:4px;">
                        <button class="btn btn-ghost btn-icon btn-sm" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Di chuyển lên">${icon('arrowUp', 'icon-sm')}</button>
                        <button class="btn btn-ghost btn-icon btn-sm" data-move-down="${idx}" ${idx === draft.questions.length - 1 ? 'disabled' : ''} title="Di chuyển xuống">${icon('arrowDown', 'icon-sm')}</button>
                        <button class="btn btn-ghost btn-icon btn-sm" data-save-bank="${idx}" title="Lưu vào kho câu hỏi">${icon('database', 'icon-sm')}</button>
                        <button class="btn btn-ghost btn-icon btn-sm" data-del-q="${idx}" style="color:var(--rose-600);" title="Xóa câu">${icon('trash', 'icon-sm')}</button>
                      </div>
                    </div>

                    <textarea class="textarea" rows="2" placeholder="Nhập nội dung câu hỏi..." data-q-text="${idx}">${escapeHtml(q.text)}</textarea>

                    ${
                      q.type === 'mcq'
                        ? `<div class="stack" style="gap:8px;">
                            ${q.options
                              .map(
                                (opt, oi) => `
                                <div class="editor-opt-row">
                                  <button type="button" class="opt-letter-btn ${Number(q.correctIndex) === oi ? 'is-correct' : ''}" data-set-correct="${idx}:${oi}" title="Đánh dấu đáp án đúng">${OPT_LETTERS[oi]}</button>
                                  <input class="input" style="flex:1;" placeholder="Đáp án ${OPT_LETTERS[oi]}..." data-opt-text="${idx}:${oi}" value="${escapeHtml(opt)}" />
                                </div>`
                              )
                              .join('')}
                            <span class="text-xs text-muted">Nhấn vào chữ cái A/B/C/D để chọn đáp án đúng (màu xanh lá).</span>
                          </div>`
                        : q.type === 'truefalse'
                          ? `<div class="stack" style="gap:8px;">
                              ${(q.statements || [])
                                .map(
                                  (s, si) => `
                                  <div class="editor-opt-row">
                                    <span class="mono fw-700" style="width:22px;">${s.label})</span>
                                    <input class="input" style="flex:1;" data-tf-text="${idx}:${si}" value="${escapeHtml(s.text)}" />
                                    <button type="button" class="tf-pill ${s.correct ? 'active-true' : 'active-false'}" data-tf-toggle="${idx}:${si}">${s.correct ? 'Đúng' : 'Sai'}</button>
                                  </div>`
                                )
                                .join('')}
                            </div>`
                          : q.type === 'short'
                            ? `<div class="field">
                                <label class="field-label">Đáp án chính xác (tự động chấm)</label>
                                <input class="input" style="max-width:260px;" data-short-ans="${idx}" value="${escapeHtml(q.correctText || '')}" placeholder="VD: 42 hoặc 3.5" />
                              </div>`
                            : `<div class="field">
                                <label class="field-label">Hướng dẫn chấm / Tiêu chí (Rubric)</label>
                                <textarea class="textarea" rows="2" data-q-rubric="${idx}" placeholder="Nhập thang điểm gợi ý khi chấm bài...">${escapeHtml(q.rubric || '')}</textarea>
                              </div>`
                    }

                    <div class="field">
                      <label class="field-label">Lời giải / Giải thích (tùy chọn)</label>
                      <input class="input" data-q-exp="${idx}" value="${escapeHtml(q.explanation || '')}" placeholder="Hiển thị cho học sinh sau khi nộp bài nếu được bật" />
                    </div>
                  </div>`
                )
                .join('')
        }

        <div class="card card-pad" style="border-style:dashed;background:var(--bg-subtle);">
          <div class="row-between">
            <span class="fw-600 text-sm" style="color:var(--slate-700);">Thêm câu hỏi mới:</span>
            <div class="row" style="flex-wrap:wrap;gap:8px;">
              <button class="btn btn-secondary btn-sm" data-add-q="mcq">${icon('plus', 'icon-sm')} Trắc nghiệm</button>
              <button class="btn btn-secondary btn-sm" data-add-q="truefalse">${icon('plus', 'icon-sm')} Đúng / Sai</button>
              <button class="btn btn-secondary btn-sm" data-add-q="short">${icon('plus', 'icon-sm')} Trả lời ngắn</button>
              <button class="btn btn-secondary btn-sm" data-add-q="essay">${icon('plus', 'icon-sm')} Tự luận</button>
            </div>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-q-text]').forEach((el) =>
      el.addEventListener('input', () => (draft.questions[el.dataset.qText].text = el.value))
    );
    body.querySelectorAll('[data-q-pts]').forEach((el) =>
      el.addEventListener('input', () => (draft.questions[el.dataset.qPts].points = parseFloat(el.value) || 0))
    );
    body.querySelectorAll('[data-q-exp]').forEach((el) =>
      el.addEventListener('input', () => (draft.questions[el.dataset.qExp].explanation = el.value))
    );
    body.querySelectorAll('[data-q-rubric]').forEach((el) =>
      el.addEventListener('input', () => (draft.questions[el.dataset.qRubric].rubric = el.value))
    );
    body.querySelectorAll('[data-opt-text]').forEach((el) =>
      el.addEventListener('input', () => {
        const [qi, oi] = el.dataset.optText.split(':').map(Number);
        draft.questions[qi].options[oi] = el.value;
      })
    );
    body.querySelectorAll('[data-set-correct]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qi, oi] = btn.dataset.setCorrect.split(':').map(Number);
        draft.questions[qi].correctIndex = oi;
        renderVisualMode(body);
      })
    );
    body.querySelectorAll('[data-tf-text]').forEach((el) =>
      el.addEventListener('input', () => {
        const [qi, si] = el.dataset.tfText.split(':').map(Number);
        draft.questions[qi].statements[si].text = el.value;
      })
    );
    body.querySelectorAll('[data-tf-toggle]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qi, si] = btn.dataset.tfToggle.split(':').map(Number);
        const st = draft.questions[qi].statements[si];
        st.correct = !st.correct;
        renderVisualMode(body);
      })
    );
    body.querySelectorAll('[data-short-ans]').forEach((el) =>
      el.addEventListener('input', () => (draft.questions[el.dataset.shortAns].correctText = el.value))
    );
    body.querySelectorAll('[data-move-up]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.moveUp);
        if (i <= 0) return;
        [draft.questions[i - 1], draft.questions[i]] = [draft.questions[i], draft.questions[i - 1]];
        renderVisualMode(body);
      })
    );
    body.querySelectorAll('[data-move-down]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.moveDown);
        if (i >= draft.questions.length - 1) return;
        [draft.questions[i], draft.questions[i + 1]] = [draft.questions[i + 1], draft.questions[i]];
        renderVisualMode(body);
      })
    );
    body.querySelectorAll('[data-del-q]').forEach((btn) =>
      btn.addEventListener('click', () => {
        draft.questions.splice(Number(btn.dataset.delQ), 1);
        render();
      })
    );
    body.querySelectorAll('[data-save-bank]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const q = draft.questions[Number(btn.dataset.saveBank)];
        addToBank({ ...JSON.parse(JSON.stringify(q)), id: undefined, subject: draft.subject, difficulty: 'Trung bình' });
        toast('Đã lưu câu hỏi vào Kho câu hỏi', 'success');
      })
    );
    body.querySelectorAll('[data-add-q]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const type = btn.dataset.addQ;
        const base = { id: uid('q'), type, text: '', points: type === 'essay' ? 2 : 1, explanation: '' };
        if (type === 'mcq') Object.assign(base, { options: ['', '', '', ''], correctIndex: 0 });
        if (type === 'truefalse') {
          Object.assign(base, {
            statements: ['a', 'b', 'c', 'd'].map((label) => ({ id: uid('st'), label, text: '', correct: true })),
          });
        }
        if (type === 'short') Object.assign(base, { correctText: '' });
        if (type === 'essay') Object.assign(base, { rubric: '' });
        draft.questions.push(base);
        render();
      })
    );
  };

  const saveExam = (status) => {
    if (!draft.title.trim()) {
      toast('Vui lòng nhập tên đề thi trước khi lưu', 'warn');
      container.querySelector('#ex-title')?.focus();
      return;
    }
    if (draft.questions.length === 0) {
      toast('Đề thi cần ít nhất 1 câu hỏi', 'warn');
      return;
    }

    if (editingExam) {
      updateExam(editingExam.id, { ...draft, status });
      toast('Đã cập nhật đề thi thành công', 'success');
      ctx.navigate('exams');
    } else {
      const created = createExam({ ...draft, status });
      if (status === 'published') {
        openModal({
          title: 'Đã xuất bản đề thi!',
          body: `
            <div style="text-align:center;padding:12px 0;">
              <div class="stat-icon tone-emerald" style="margin:0 auto 14px;width:54px;height:54px;">${icon('checkCircle', 'icon-xl')}</div>
              <h3 style="font-size:18px;margin-bottom:6px;">${escapeHtml(created.title)}</h3>
              <p class="text-sm text-muted" style="margin-bottom:18px;">Gửi mã đề này cho học sinh để vào làm bài ngay:</p>
              <div style="display:inline-flex;align-items:center;gap:12px;padding:14px 24px;border-radius:12px;background:var(--brand-50);border:1.5px solid var(--brand-200);">
                <span class="mono" style="font-size:28px;font-weight:800;letter-spacing:0.16em;color:var(--brand-700);">${escapeHtml(created.code)}</span>
                <button class="btn btn-primary btn-sm" id="modal-copy-code">${icon('copy', 'icon-sm')} Sao chép</button>
              </div>
            </div>
          `,
          footer: `
            <button class="btn btn-secondary" data-modal-close>Quản lý đề thi</button>
            <button class="btn btn-primary" id="modal-try-student">Thử làm bài ngay</button>
          `,
          onMount: (el, close) => {
            el.querySelector('#modal-copy-code').addEventListener('click', () => copyText(created.code, 'Đã sao chép mã đề'));
            el.querySelector('#modal-try-student').addEventListener('click', () => {
              close();
              ctx.startExamAsPreview(created.id);
            });
          },
          onClose: () => ctx.navigate('exams'),
        });
      } else {
        toast('Đã lưu bản nháp đề thi', 'success');
        ctx.navigate('exams');
      }
    }
  };

  render();
}

// =========================================================================
// 4. CLASSES & STUDENT ROSTER
// =========================================================================
let activeClassId = null;

export function renderClasses(container) {
  const state = getState();
  if (!activeClassId || !getClassById(activeClassId)) {
    activeClassId = state.classes[0]?.id || null;
  }

  const cls = getClassById(activeClassId);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Lớp học &amp; Học sinh</h1>
        <p class="page-subtitle">Quản lý danh sách lớp, thêm nhanh hàng loạt học sinh và theo dõi lịch sử làm bài</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="add-class-btn">${icon('plus', 'icon-sm')} Tạo lớp mới</button>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:280px minmax(0,1fr);align-items:start;">
      <div class="stack" style="gap:10px;">
        ${
          state.classes.length === 0
            ? `<div class="card card-pad text-sm text-muted">Chưa có lớp học nào.</div>`
            : state.classes
                .map(
                  (c) => `
                  <button class="card card-pad" data-select-class="${c.id}" style="text-align:left;cursor:pointer;border-color:${c.id === activeClassId ? 'var(--brand-500)' : 'var(--border-color)'};background:${c.id === activeClassId ? 'var(--brand-50)' : '#fff'};">
                    <div class="row-between">
                      <span class="fw-700" style="font-size:15px;color:${c.id === activeClassId ? 'var(--brand-800)' : 'var(--slate-900)'};">${escapeHtml(c.name)}</span>
                      <span class="badge ${c.id === activeClassId ? 'badge-blue' : 'badge-slate'}">${c.students.length} HS</span>
                    </div>
                    <div class="text-xs text-muted" style="margin-top:4px;">${escapeHtml(c.grade)} · Năm học ${escapeHtml(c.schoolYear)}</div>
                  </button>`
                )
                .join('')
        }
      </div>

      <div>
        ${
          !cls
            ? `<div class="card empty-state"><h3>Chưa chọn lớp học</h3><p class="text-sm">Hãy tạo lớp học đầu tiên để thêm học sinh.</p></div>`
            : `
              <div class="card">
                <div class="card-header">
                  <div>
                    <h2 class="card-title" style="font-size:17px;">${escapeHtml(cls.name)}</h2>
                    <div class="text-xs text-muted" style="margin-top:2px;">${escapeHtml(cls.grade)} · ${cls.students.length} học sinh · Năm học ${escapeHtml(cls.schoolYear)}</div>
                  </div>
                  <div class="row" style="gap:6px;flex-wrap:wrap;">
                    <button class="btn btn-primary btn-sm" id="import-students-btn">${icon('plus', 'icon-sm')} Thêm học sinh</button>
                    <button class="btn btn-danger-soft btn-sm" id="del-class-btn">${icon('trash', 'icon-sm')} Xóa lớp</button>
                  </div>
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th style="width:52px;">STT</th>
                        <th>Mã HS</th>
                        <th>Họ và tên</th>
                        <th>Bài đã nộp</th>
                        <th>Điểm TB</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      ${
                        cls.students.length === 0
                          ? `<tr><td colspan="6" style="text-align:center;color:var(--slate-500);padding:28px;">Chưa có học sinh nào trong lớp. Nhấn <b>Thêm học sinh</b> để dán danh sách nhanh.</td></tr>`
                          : cls.students
                              .map((st, idx) => {
                                const stSubs = state.submissions.filter(
                                  (s) =>
                                    stripDiacritics(s.studentName) === stripDiacritics(st.name) ||
                                    (s.studentCode && s.studentCode === st.code)
                                );
                                const graded = stSubs.filter((s) => s.finalScore != null);
                                const avg = graded.length
                                  ? graded.reduce((a, b) => a + Number(b.finalScore), 0) / graded.length
                                  : null;
                                const rk = avg != null ? getRank(avg) : null;
                                return `
                                  <tr>
                                    <td class="text-muted">${idx + 1}</td>
                                    <td><span class="mono fw-600" style="font-size:12.5px;">${escapeHtml(st.code)}</span></td>
                                    <td>
                                      <div class="row">
                                        <div class="avatar">${escapeHtml(initials(st.name))}</div>
                                        <span class="fw-600">${escapeHtml(st.name)}</span>
                                      </div>
                                    </td>
                                    <td>${stSubs.length} bài</td>
                                    <td>
                                      ${avg != null ? `<span class="fw-700">${formatScore(avg)}</span> <span class="badge ${rk.badge}" style="margin-left:4px;">${rk.label}</span>` : '<span class="text-muted">—</span>'}
                                    </td>
                                    <td style="text-align:right;">
                                      <button class="btn btn-ghost btn-icon btn-sm" data-rm-st="${st.id}" style="color:var(--rose-600);" title="Xóa học sinh">${icon('trash', 'icon-sm')}</button>
                                    </td>
                                  </tr>`;
                              })
                              .join('')
                      }
                    </tbody>
                  </table>
                </div>
              </div>`
        }
      </div>
    </div>
  `;

  container.querySelectorAll('[data-select-class]').forEach((btn) =>
    btn.addEventListener('click', () => {
      activeClassId = btn.dataset.selectClass;
      renderClasses(container);
    })
  );

  container.querySelector('#add-class-btn').addEventListener('click', () => {
    openModal({
      title: 'Tạo lớp học mới',
      body: `
        <div class="stack" style="gap:14px;">
          <div class="field">
            <label class="field-label">Tên lớp học *</label>
            <input id="nc-name" class="input" placeholder="VD: 10A1 - Hóa học" />
          </div>
          <div class="grid grid-2">
            <div class="field">
              <label class="field-label">Khối</label>
              <select id="nc-grade" class="select">
                <option>Khối 12</option><option>Khối 11</option><option>Khối 10</option>
                <option>Khối 9</option><option>Khối 8</option><option>Khối 7</option><option>Khối 6</option>
              </select>
            </div>
            <div class="field">
              <label class="field-label">Năm học</label>
              <input id="nc-year" class="input" value="2026 - 2027" />
            </div>
          </div>
        </div>
      `,
      footer: `
        <button class="btn btn-secondary" data-modal-close>Hủy</button>
        <button class="btn btn-primary" id="nc-submit">Tạo lớp</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#nc-submit').addEventListener('click', () => {
          const name = el.querySelector('#nc-name').value.trim();
          if (!name) return toast('Vui lòng nhập tên lớp', 'warn');
          const c = createClass({
            name,
            grade: el.querySelector('#nc-grade').value,
            schoolYear: el.querySelector('#nc-year').value.trim(),
          });
          activeClassId = c.id;
          close();
          toast(`Đã tạo lớp ${c.name}`, 'success');
        });
      },
    });
  });

  if (cls) {
    container.querySelector('#import-students-btn').addEventListener('click', () => {
      openModal({
        title: `Thêm học sinh vào ${cls.name}`,
        body: `
          <div class="stack" style="gap:10px;">
            <p class="text-sm text-muted">Dán danh sách học sinh, <b>mỗi dòng một học sinh</b> (có thể kèm mã sau dấu gạch ngang, VD: <code>Nguyễn Văn An - HS1299</code>).</p>
            <textarea id="bulk-st-input" class="textarea" rows="8" placeholder="Nguyễn Văn An&#10;Trần Thị Bình - HS1290&#10;Lê Minh Quân"></textarea>
          </div>
        `,
        footer: `
          <button class="btn btn-secondary" data-modal-close>Hủy</button>
          <button class="btn btn-primary" id="bulk-st-ok">Thêm vào lớp</button>
        `,
        onMount: (el, close) => {
          el.querySelector('#bulk-st-ok').addEventListener('click', () => {
            const lines = el.querySelector('#bulk-st-input').value.split('\n');
            const n = addStudentsToClass(cls.id, lines);
            close();
            toast(n > 0 ? `Đã thêm ${n} học sinh vào lớp` : 'Không có học sinh hợp lệ', n > 0 ? 'success' : 'warn');
          });
        },
      });
    });

    container.querySelector('#del-class-btn').addEventListener('click', () => {
      confirmDialog({
        title: 'Xóa lớp học',
        message: `Xóa lớp "${cls.name}" và danh sách học sinh bên trong?`,
        confirmText: 'Xóa lớp',
        danger: true,
        onConfirm: () => {
          deleteClass(cls.id);
          activeClassId = null;
          toast('Đã xóa lớp học', 'info');
        },
      });
    });

    container.querySelectorAll('[data-rm-st]').forEach((btn) =>
      btn.addEventListener('click', () => {
        removeStudent(cls.id, btn.dataset.rmSt);
        toast('Đã xóa học sinh khỏi lớp', 'info');
      })
    );
  }
}

// =========================================================================
// 5. QUESTION BANK
// =========================================================================
let bankFilter = { subject: 'all', q: '' };
const selectedBankIds = new Set();

export function renderQuestionBank(container, ctx) {
  const state = getState();

  const renderList = () => {
    const query = stripDiacritics(bankFilter.q);
    const items = state.questionBank.filter((q) => {
      if (bankFilter.subject !== 'all' && q.subject !== bankFilter.subject) return false;
      if (query && !stripDiacritics(q.text).includes(query)) return false;
      return true;
    });

    const el = container.querySelector('#bank-list');
    if (items.length === 0) {
      el.innerHTML = `<div class="card empty-state"><p>Không có câu hỏi nào phù hợp.</p></div>`;
      return;
    }

    el.innerHTML = `
      <div class="stack" style="gap:12px;">
        ${items
          .map(
            (q) => `
            <div class="card card-pad" style="display:flex;gap:14px;align-items:flex-start;">
              <input type="checkbox" style="width:18px;height:18px;margin-top:3px;accent-color:var(--brand-600);" data-pick-qb="${q.id}" ${selectedBankIds.has(q.id) ? 'checked' : ''} />
              <div style="flex:1;min-width:0;">
                <div class="row-between" style="margin-bottom:6px;">
                  <div class="row" style="gap:6px;flex-wrap:wrap;">
                    <span class="badge badge-blue">${escapeHtml(q.subject)}</span>
                    <span class="badge badge-slate">${typeLabel(q.type)}</span>
                    <span class="badge ${q.difficulty === 'Khó' ? 'badge-rose' : q.difficulty === 'Dễ' ? 'badge-emerald' : 'badge-amber'}">${escapeHtml(q.difficulty || 'Trung bình')}</span>
                  </div>
                  <button class="btn btn-ghost btn-icon btn-sm" data-del-qb="${q.id}" style="color:var(--rose-600);">${icon('trash', 'icon-sm')}</button>
                </div>
                <div class="fw-600" style="margin-bottom:6px;">${escapeHtml(q.text)}</div>
                ${
                  q.type === 'mcq'
                    ? `<div class="grid grid-2" style="gap:6px;">
                        ${q.options
                          .map(
                            (o, oi) => `<div class="text-xs" style="padding:5px 9px;border-radius:6px;background:${oi === q.correctIndex ? 'var(--emerald-50)' : 'var(--bg-subtle)'};color:${oi === q.correctIndex ? 'var(--emerald-700)' : 'var(--slate-600)'};font-weight:${oi === q.correctIndex ? '700' : '400'};">${OPT_LETTERS[oi]}. ${escapeHtml(o)}</div>`
                          )
                          .join('')}
                      </div>`
                    : `<div class="text-xs" style="color:var(--emerald-700);">Đáp án: <b class="mono">${escapeHtml(q.correctText || '—')}</b></div>`
                }
              </div>
            </div>`
          )
          .join('')}
      </div>
    `;

    el.querySelectorAll('[data-pick-qb]').forEach((chk) =>
      chk.addEventListener('change', () => {
        if (chk.checked) selectedBankIds.add(chk.dataset.pickQb);
        else selectedBankIds.delete(chk.dataset.pickQb);
        updateAssembleBtn();
      })
    );
    el.querySelectorAll('[data-del-qb]').forEach((btn) =>
      btn.addEventListener('click', () => {
        removeFromBank(btn.dataset.delQb);
        selectedBankIds.delete(btn.dataset.delQb);
        toast('Đã xóa câu hỏi khỏi kho', 'info');
      })
    );
  };

  const updateAssembleBtn = () => {
    const btn = container.querySelector('#assemble-exam-btn');
    btn.disabled = selectedBankIds.size === 0;
    btn.innerHTML = `${icon('sparkles', 'icon-sm')} Tạo đề từ ${selectedBankIds.size} câu đã chọn`;
  };

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Kho câu hỏi</h1>
        <p class="page-subtitle">Lưu trữ câu hỏi theo môn học &amp; độ khó, chọn nhanh để ráp thành đề thi mới</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="assemble-exam-btn" disabled>${icon('sparkles', 'icon-sm')} Tạo đề từ 0 câu đã chọn</button>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-group">
        <div class="input-icon-wrap" style="min-width:240px;max-width:340px;flex:1;">
          ${icon('search', 'icon-sm')}
          <input id="bank-search" class="input" type="search" placeholder="Tìm nội dung câu hỏi..." value="${escapeHtml(bankFilter.q)}" />
        </div>
        <select id="bank-subject" class="select" style="width:auto;min-width:150px;">
          <option value="all">Tất cả môn học</option>
          ${SUBJECTS.map((s) => `<option value="${s}" ${bankFilter.subject === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </div>
    </div>

    <div id="bank-list"></div>
  `;

  container.querySelector('#bank-search').addEventListener('input', (e) => {
    bankFilter.q = e.target.value;
    renderList();
  });
  container.querySelector('#bank-subject').addEventListener('change', (e) => {
    bankFilter.subject = e.target.value;
    renderList();
  });
  container.querySelector('#assemble-exam-btn').addEventListener('click', () => {
    const picked = state.questionBank
      .filter((q) => selectedBankIds.has(q.id))
      .map((q) => ({ ...JSON.parse(JSON.stringify(q)), id: uid('q') }));
    selectedBankIds.clear();
    ctx.navigate('creator', { prefillQuestions: picked, mode: 'visual' });
  });

  renderList();
  updateAssembleBtn();
}

// =========================================================================
// 6. PRINTABLE A4 EXAM MODAL
// =========================================================================
export function openPrintModal(exam) {
  if (!exam) return;
  let showKey = false;

  const buildSheet = () => `
    <div class="print-sheet">
      <div class="print-header-grid">
        <div>
          <div style="font-size:13px;">SỞ GD&amp;ĐT ..........................</div>
          <div style="font-weight:700;font-size:13.5px;">${escapeHtml(getState().teacher.school.toUpperCase())}</div>
          <div style="font-size:12px;margin-top:4px;font-style:italic;">(Đề thi gồm ${exam.questions.length} câu)</div>
        </div>
        <div>
          <div style="font-weight:700;font-size:14px;">${escapeHtml(exam.title.toUpperCase())}</div>
          <div style="font-size:13px;">Môn: <b>${escapeHtml(exam.subject)}</b> — Thời gian: <b>${exam.durationMinutes} phút</b></div>
          <div style="margin-top:6px;display:inline-block;border:1.5px solid #000;padding:2px 10px;font-weight:700;font-size:12.5px;">Mã đề: ${escapeHtml(exam.code)}</div>
        </div>
      </div>
      <div style="border-top:1px solid #000;border-bottom:1px solid #000;padding:7px 0;margin-bottom:16px;font-size:13px;">
        Họ và tên học sinh: .................................................... Lớp: ................ SBD: .................
      </div>

      ${exam.questions
        .map(
          (q, idx) => `
          <div class="print-q">
            <div><b>Câu ${idx + 1}</b> (${q.points} điểm): ${escapeHtml(q.text)}</div>
            ${
              q.type === 'mcq'
                ? `<div class="print-opts-grid">
                    ${q.options
                      .map(
                        (o, oi) =>
                          `<div><b>${OPT_LETTERS[oi]}.</b> ${escapeHtml(o)} ${showKey && oi === q.correctIndex ? '<b>(Đ)</b>' : ''}</div>`
                      )
                      .join('')}
                  </div>`
                : q.type === 'truefalse'
                  ? `<div style="margin-top:4px;padding-left:14px;">
                      ${(q.statements || [])
                        .map((s) => `<div><b>${s.label})</b> ${escapeHtml(s.text)} ${showKey ? `<b>[${s.correct ? 'Đúng' : 'Sai'}]</b>` : ''}</div>`)
                        .join('')}
                    </div>`
                  : q.type === 'short'
                    ? `<div style="margin-top:4px;">Trả lời: ${showKey ? `<b>${escapeHtml(q.correctText)}</b>` : '...........................................'}</div>`
                    : `<div style="margin-top:8px;border-bottom:1px dotted #999;height:22px;"></div>
                       <div style="border-bottom:1px dotted #999;height:22px;"></div>`
            }
          </div>`
        )
        .join('')}
      <div style="text-align:center;margin-top:20px;font-weight:700;font-size:13px;">—————— HẾT ——————</div>
    </div>
  `;

  openModal({
    title: 'Xem trước bản in A4 / Xuất PDF',
    size: 'modal-xl',
    body: `<div id="print-container">${buildSheet()}</div>`,
    footer: `
      <label class="checkbox-row no-print" style="margin-right:auto;">
        <input type="checkbox" id="toggle-print-key" />
        <span>Kèm đáp án giáo viên</span>
      </label>
      <button class="btn btn-secondary no-print" data-modal-close>Đóng</button>
      <button class="btn btn-primary no-print" id="do-print-btn">${icon('printer', 'icon-sm')} In đề / Lưu PDF</button>
    `,
    onMount: (el) => {
      el.querySelector('#toggle-print-key').addEventListener('change', (e) => {
        showKey = e.target.checked;
        el.querySelector('#print-container').innerHTML = buildSheet();
      });
      el.querySelector('#do-print-btn').addEventListener('click', () => window.print());
    },
  });
}
