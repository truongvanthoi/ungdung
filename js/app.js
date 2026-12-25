// Main EduZota Application Controller & Router

import { icon } from './icons.js';
import { getState, subscribe, resetDemoData, importFullState, getExamById } from './store.js';
import {
  renderOverview,
  renderExamsLibrary,
  renderCreator,
  renderClasses,
  renderQuestionBank,
} from './views/teacher.js';
import { renderGradingView, openGradeModal } from './views/grading.js';
import {
  renderStudentPortal,
  openCheckinModal,
  renderExamRunner,
  renderResultView,
  cleanupExamRunner,
} from './views/student.js';
import { downloadJSON, confirmDialog, toast, openModal } from './utils.js';

let role = 'teacher'; // 'teacher' | 'student'
let teacherRoute = 'overview'; // overview | exams | creator | classes | grading | bank
let routeParams = {};
let studentMode = 'portal'; // portal | runner | result
let studentSession = null;
let resultSubId = null;
let sidebarOpen = false;

const appRoot = document.getElementById('app');

const ctx = {
  navigate(route, params = {}) {
    cleanupExamRunner();
    role = 'teacher';
    teacherRoute = route;
    routeParams = params;
    sidebarOpen = false;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  setRole(newRole) {
    if (role === newRole && studentMode === 'portal') return;
    cleanupExamRunner();
    role = newRole;
    if (newRole === 'student') studentMode = 'portal';
    sidebarOpen = false;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  openGradeSubmission(subId) {
    openGradeModal(subId);
  },
  startExamAsPreview(examId) {
    const exam = getExamById(examId);
    if (!exam) return;
    openCheckinModal(exam, ctx);
  },
  enterExamRunner(session) {
    role = 'student';
    studentMode = 'runner';
    studentSession = session;
    renderApp();
    window.scrollTo({ top: 0 });
  },
  showSubmissionResult(subId) {
    role = 'student';
    studentMode = 'result';
    resultSubId = subId;
    renderApp();
    window.scrollTo({ top: 0 });
  },
  exitExamRunner() {
    cleanupExamRunner();
    role = 'student';
    studentMode = 'portal';
    studentSession = null;
    renderApp();
    window.scrollTo({ top: 0 });
  },
};

function renderTopbar() {
  return `
    <header class="topbar">
      <div class="topbar-left">
        ${
          role === 'teacher'
            ? `<button class="menu-toggle" id="sidebar-toggle-btn" aria-label="Mở menu">${icon('menu')}</button>`
            : ''
        }
        <button class="brand" id="brand-home-btn" aria-label="Về trang chủ EduZota">
          <span class="brand-mark">${icon('logo')}</span>
          <span class="brand-text">
            <span class="brand-name">EduZota</span>
            <span class="brand-tag">Tạo đề &amp; chấm thi thông minh</span>
          </span>
        </button>
      </div>

      <div class="topbar-center">
        <div class="role-switch" role="tablist" aria-label="Chuyển đổi vai trò">
          <button class="role-btn ${role === 'teacher' ? 'active' : ''}" data-role="teacher">
            ${icon('bookOpen', 'icon-sm')}
            <span>Giáo viên</span>
          </button>
          <button class="role-btn ${role === 'student' ? 'active' : ''}" data-role="student">
            ${icon('graduation', 'icon-sm')}
            <span>Học sinh</span>
          </button>
        </div>
      </div>

      <div class="topbar-right">
        <button class="btn btn-ghost btn-icon btn-sm" id="data-menu-btn" title="Sao lưu / khôi phục dữ liệu mẫu">
          ${icon('database', 'icon-sm')}
        </button>
      </div>
    </header>
  `;
}

function renderTeacherShell() {
  const state = getState();
  const pendingCount = state.submissions.filter((s) => s.status === 'pending_review').length;

  const navItems = [
    { id: 'overview', label: 'Tổng quan', icon: 'home' },
    { id: 'exams', label: 'Đề thi & Bài tập', icon: 'fileText', badge: state.exams.length, neutral: true },
    { id: 'creator', label: 'Tạo đề nhanh', icon: 'sparkles' },
    { id: 'grading', label: 'Chấm bài & Điểm số', icon: 'barChart', badge: pendingCount > 0 ? pendingCount : null },
    { id: 'classes', label: 'Lớp học & Học sinh', icon: 'users', badge: state.classes.length, neutral: true },
    { id: 'bank', label: 'Kho câu hỏi', icon: 'database' },
  ];

  appRoot.innerHTML = `
    ${renderTopbar()}
    <div class="teacher-shell">
      <div class="sidebar-backdrop ${sidebarOpen ? 'open' : ''}" id="sidebar-backdrop"></div>
      <aside class="sidebar ${sidebarOpen ? 'open' : ''}" id="teacher-sidebar">
        <button class="btn btn-primary sidebar-cta" data-nav="creator">${icon('plus', 'icon-sm')} Tạo đề thi mới</button>
        <div class="sidebar-label">Quản lý giảng dạy</div>
        ${navItems
          .map(
            (item) => `
            <button class="nav-item ${teacherRoute === item.id ? 'active' : ''}" data-nav="${item.id}">
              ${icon(item.icon)}
              <span>${item.label}</span>
              ${
                item.badge != null
                  ? `<span class="nav-badge ${item.neutral ? 'nav-badge-neutral' : ''}">${item.badge}</span>`
                  : ''
              }
            </button>`
          )
          .join('')}

        <div class="sidebar-footer">
          <div class="teacher-profile">
            <div class="avatar">TH</div>
            <div style="min-width:0;">
              <div class="fw-700" style="font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${state.teacher.name}</div>
              <div class="text-xs text-muted">${state.teacher.school}</div>
            </div>
          </div>
          <div class="text-xs text-muted" style="padding:2px 6px;line-height:1.4;">
            Dữ liệu lưu tự động trên trình duyệt (localStorage).
          </div>
        </div>
      </aside>
      <main class="main-content" id="main-view"></main>
    </div>
  `;

  bindTopbarEvents();
  appRoot.querySelector('#sidebar-toggle-btn')?.addEventListener('click', () => {
    sidebarOpen = !sidebarOpen;
    appRoot.querySelector('#teacher-sidebar')?.classList.toggle('open', sidebarOpen);
    appRoot.querySelector('#sidebar-backdrop')?.classList.toggle('open', sidebarOpen);
  });
  appRoot.querySelector('#sidebar-backdrop')?.addEventListener('click', () => {
    sidebarOpen = false;
    appRoot.querySelector('#teacher-sidebar')?.classList.remove('open');
    appRoot.querySelector('#sidebar-backdrop')?.classList.remove('open');
  });
  appRoot.querySelectorAll('[data-nav]').forEach((btn) =>
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.nav))
  );

  const main = appRoot.querySelector('#main-view');
  if (teacherRoute === 'overview') renderOverview(main, ctx);
  else if (teacherRoute === 'exams') renderExamsLibrary(main, ctx);
  else if (teacherRoute === 'creator') renderCreator(main, ctx, routeParams);
  else if (teacherRoute === 'classes') renderClasses(main, ctx);
  else if (teacherRoute === 'grading') renderGradingView(main, ctx, routeParams);
  else if (teacherRoute === 'bank') renderQuestionBank(main, ctx);
}

function renderStudentShell() {
  if (studentMode === 'runner' && studentSession) {
    renderExamRunner(appRoot, ctx, studentSession);
    return;
  }

  appRoot.innerHTML = `${renderTopbar()}<div id="student-view"></div>`;
  bindTopbarEvents();
  const view = appRoot.querySelector('#student-view');
  if (studentMode === 'result' && resultSubId) {
    renderResultView(view, ctx, resultSubId);
  } else {
    renderStudentPortal(view, ctx);
  }
}

function bindTopbarEvents() {
  appRoot.querySelector('#brand-home-btn')?.addEventListener('click', () => {
    if (role === 'teacher') ctx.navigate('overview');
    else ctx.exitExamRunner();
  });
  appRoot.querySelectorAll('[data-role]').forEach((btn) =>
    btn.addEventListener('click', () => ctx.setRole(btn.dataset.role))
  );
  appRoot.querySelector('#data-menu-btn')?.addEventListener('click', openDataBackupModal);
}

function openDataBackupModal() {
  openModal({
    title: 'Quản lý dữ liệu cục bộ',
    body: `
      <div class="stack" style="gap:12px;">
        <p class="text-sm text-muted">Toàn bộ đề thi, lớp học và bài nộp được lưu trực tiếp trong trình duyệt của bạn. Bạn có thể xuất tệp sao lưu JSON hoặc khôi phục dữ liệu mẫu bất kỳ lúc nào.</p>
        <div class="grid grid-2">
          <button class="btn btn-secondary" id="bk-export">${icon('download', 'icon-sm')} Xuất sao lưu JSON</button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            ${icon('upload', 'icon-sm')} Nhập tệp JSON
            <input type="file" accept="application/json" id="bk-import" style="display:none;" />
          </label>
        </div>
        <div class="divider"></div>
        <button class="btn btn-danger-soft" id="bk-reset">${icon('refresh', 'icon-sm')} Khôi phục dữ liệu mẫu ban đầu</button>
      </div>
    `,
    onMount: (el, close) => {
      el.querySelector('#bk-export').addEventListener('click', () => {
        downloadJSON('EduZota_Backup.json', getState());
        toast('Đã tải xuống tệp sao lưu JSON', 'success');
      });
      el.querySelector('#bk-import').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            importFullState(JSON.parse(reader.result));
            close();
            toast('Đã khôi phục dữ liệu từ tệp JSON', 'success');
          } catch (err) {
            toast('Lỗi tệp sao lưu: ' + err.message, 'error');
          }
        };
        reader.readAsText(file);
      });
      el.querySelector('#bk-reset').addEventListener('click', () => {
        close();
        confirmDialog({
          title: 'Khôi phục dữ liệu mẫu',
          message: 'Tất cả đề thi và bài nộp bạn tạo mới sẽ được thay bằng dữ liệu mẫu ban đầu. Tiếp tục?',
          confirmText: 'Khôi phục',
          danger: true,
          onConfirm: () => {
            resetDemoData();
            toast('Đã khôi phục dữ liệu mẫu', 'success');
          },
        });
      });
    },
  });
}

function renderApp() {
  if (role === 'teacher') renderTeacherShell();
  else renderStudentShell();
}

// Re-render current view automatically on store updates (except while actively typing in creator or running an exam)
subscribe(() => {
  if (role === 'student' && studentMode === 'runner') return;
  if (role === 'teacher' && teacherRoute === 'creator') return;
  renderApp();
});

renderApp();
