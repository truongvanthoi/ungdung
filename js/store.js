// LocalStorage-backed state store with realistic Vietnamese demo seed data

import { uid, generateExamCode, gradeSubmission, computeFinalScore } from './utils.js';

const STORAGE_KEY = 'eduzota_state_v1';

// Neat SVG handwritten notebook sheet encoded as data URI for realistic essay grading demo
function makeMockHandwrittenSheet(title, lines) {
  const lineSvg = lines
    .map(
      (txt, i) => `
      <text x="54" y="${118 + i * 32}" font-family="'Segoe UI', 'Be Vietnam Pro', sans-serif" font-size="16" fill="#1e3a8a" font-style="italic">${txt}</text>
    `
    )
    .join('');

  const ruledLines = Array.from({ length: 12 })
    .map(
      (_, i) =>
        `<line x1="20" y1="${88 + i * 32}" x2="620" y2="${88 + i * 32}" stroke="#cbd5e1" stroke-width="1"/>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 460" width="640" height="460">
    <rect width="640" height="460" fill="#fffef7"/>
    <line x1="42" y1="0" x2="42" y2="460" stroke="#fca5a5" stroke-width="1.5"/>
    ${ruledLines}
    <text x="54" y="68" font-family="'Segoe UI', 'Be Vietnam Pro', sans-serif" font-size="18" font-weight="700" fill="#1e3a8a">${title}</text>
    <text x="480" y="68" font-family="'Segoe UI', sans-serif" font-size="12" fill="#64748b">Bài làm viết tay (mẫu)</text>
    ${lineSvg}
    <rect x="54" y="405" width="210" height="32" rx="6" fill="none" stroke="#1e3a8a" stroke-width="1.4" stroke-dasharray="4 3"/>
    <text x="68" y="426" font-family="'Segoe UI', sans-serif" font-size="14" font-weight="700" fill="#1e3a8a">KL: Sẵn sàng chấm &amp; đóng dấu</text>
  </svg>`;

  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function createSeedData() {
  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 86400000).toISOString();
  const daysLater = (d) => new Date(now + d * 86400000).toISOString();

  const classes = [
    {
      id: 'cls_12a1',
      name: '12A1 - Toán',
      grade: 'Khối 12',
      schoolYear: '2026 - 2027',
      color: 'blue',
      students: [
        { id: 'st_01', code: 'HS1201', name: 'Nguyễn Minh Anh', dob: '2009-03-14' },
        { id: 'st_02', code: 'HS1202', name: 'Trần Hoàng Nam', dob: '2009-07-22' },
        { id: 'st_03', code: 'HS1203', name: 'Lê Thảo Vy', dob: '2009-01-08' },
        { id: 'st_04', code: 'HS1204', name: 'Phạm Gia Huy', dob: '2009-11-19' },
        { id: 'st_05', code: 'HS1205', name: 'Võ Ngọc Hân', dob: '2009-05-30' },
        { id: 'st_06', code: 'HS1206', name: 'Đặng Quốc Bảo', dob: '2009-09-12' },
        { id: 'st_07', code: 'HS1207', name: 'Bùi Khánh Linh', dob: '2009-04-02' },
        { id: 'st_08', code: 'HS1208', name: 'Hoàng Đức Anh', dob: '2009-12-25' },
      ],
    },
    {
      id: 'cls_12a2',
      name: '12A2 - Tiếng Anh',
      grade: 'Khối 12',
      schoolYear: '2026 - 2027',
      color: 'emerald',
      students: [
        { id: 'st_11', code: 'HS1211', name: 'Ngô Thanh Tùng', dob: '2009-02-17' },
        { id: 'st_12', code: 'HS1212', name: 'Đỗ Phương Thảo', dob: '2009-08-05' },
        { id: 'st_13', code: 'HS1213', name: 'Phan Tuấn Kiệt', dob: '2009-06-21' },
        { id: 'st_14', code: 'HS1214', name: 'Trương Quỳnh Chi', dob: '2009-10-10' },
        { id: 'st_15', code: 'HS1215', name: 'Lý Hải Đăng', dob: '2009-03-28' },
      ],
    },
    {
      id: 'cls_11a3',
      name: '11A3 - Vật lý',
      grade: 'Khối 11',
      schoolYear: '2026 - 2027',
      color: 'amber',
      students: [
        { id: 'st_21', code: 'HS1101', name: 'Mai Bảo Trâm', dob: '2010-01-15' },
        { id: 'st_22', code: 'HS1102', name: 'Dương Minh Khôi', dob: '2010-05-09' },
        { id: 'st_23', code: 'HS1103', name: 'Tô Yến Nhi', dob: '2010-07-18' },
        { id: 'st_24', code: 'HS1104', name: 'Hồ Nhật Minh', dob: '2010-11-04' },
      ],
    },
  ];

  const exams = [
    {
      id: 'exam_toan12',
      code: 'TOAN12',
      title: 'Đề kiểm tra 1 tiết — Hàm số & Mũ Logarit (Cấu trúc 2025)',
      subject: 'Toán học',
      type: 'exam',
      classIds: ['cls_12a1'],
      durationMinutes: 45,
      deadline: daysLater(5),
      status: 'published',
      createdAt: daysAgo(4),
      settings: {
        shuffleQuestions: false,
        shuffleOptions: false,
        showResultImmediately: true,
        showExplanations: true,
        antiCheat: true,
        maxAttempts: 2,
      },
      questions: [
        {
          id: 'qt1',
          type: 'mcq',
          text: 'Tập xác định của hàm số y = log₃(2x - 4) là:',
          options: ['(0; +∞)', '(2; +∞)', '[2; +∞)', '(-∞; 2)'],
          correctIndex: 1,
          points: 1,
          explanation: 'Điều kiện xác định: 2x - 4 > 0 ⇔ x > 2. Vậy TXĐ D = (2; +∞).',
        },
        {
          id: 'qt2',
          type: 'mcq',
          text: 'Đạo hàm của hàm số y = e^(3x) là:',
          options: ['e^(3x)', '3e^(3x)', 'e^(3x)/3', '3x·e^(3x-1)'],
          correctIndex: 1,
          points: 1,
          explanation: "Áp dụng (e^u)' = u'·e^u với u = 3x ta được y' = 3e^(3x).",
        },
        {
          id: 'qt3',
          type: 'mcq',
          text: 'Hàm số y = x³ - 3x² + 2 đạt cực đại tại điểm nào sau đây?',
          options: ['x = 2', 'x = 1', 'x = 0', 'x = -1'],
          correctIndex: 2,
          points: 1,
          explanation: "y' = 3x² - 6x = 0 ⇔ x = 0 hoặc x = 2. y'' = 6x - 6, y''(0) = -6 < 0 nên đạt cực đại tại x = 0.",
        },
        {
          id: 'qt4',
          type: 'mcq',
          text: 'Số đường tiệm cận đứng của đồ thị hàm số y = (2x - 1) / (x - 3) là:',
          options: ['0', '1', '2', '3'],
          correctIndex: 1,
          points: 1,
          explanation: 'Mẫu số triệt tiêu tại x = 3 và tử số tại x = 3 là 5 ≠ 0 nên có 1 tiệm cận đứng x = 3.',
        },
        {
          id: 'qt5',
          type: 'truefalse',
          text: 'Cho hàm số f(x) = x² - 4x + 3. Xét tính đúng/sai của các mệnh đề sau:',
          statements: [
            { id: 'qt5a', label: 'a', text: 'Đồ thị hàm số có trục đối xứng là đường thẳng x = 2.', correct: true },
            { id: 'qt5b', label: 'b', text: 'Giá trị nhỏ nhất của hàm số trên ℝ bằng 0.', correct: false },
            { id: 'qt5c', label: 'c', text: 'Hàm số đồng biến trên khoảng (2; +∞).', correct: true },
            { id: 'qt5d', label: 'd', text: 'Phương trình f(x) = 0 có hai nghiệm phân biệt x = 1 và x = 3.', correct: true },
          ],
          points: 2,
          explanation: 'Đỉnh parabol I(2; -1) nên GTNN bằng -1 (mệnh đề b sai). Ba mệnh đề a, c, d đều đúng.',
        },
        {
          id: 'qt6',
          type: 'short',
          text: 'Tìm giá trị của x thỏa mãn phương trình 2^(x+1) = 32.',
          correctText: '4',
          points: 2,
          explanation: '2^(x+1) = 2^5 ⇔ x + 1 = 5 ⇔ x = 4.',
        },
        {
          id: 'qt7',
          type: 'essay',
          text: 'Giải bất phương trình log₂(x - 1) + log₂(x + 1) ≤ 3. Trình bày đầy đủ điều kiện xác định, các bước biến đổi và kết luận tập nghiệm.',
          points: 2,
          rubric: '• Điều kiện xác định x > 1 (0.5đ)\n• Biến đổi log₂(x² - 1) ≤ 3 ⇔ x² ≤ 9 (0.75đ)\n• Đối chiếu điều kiện kết luận S = (1; 3] (0.75đ)',
          explanation: 'ĐK: x > 1. BPT ⇔ x² - 1 ≤ 8 ⇔ -3 ≤ x ≤ 3. Kết hợp ĐK suy ra 1 < x ≤ 3.',
        },
      ],
    },
    {
      id: 'exam_eng12',
      code: 'ENG15P',
      title: 'Kiểm tra 15 phút — Tiếng Anh 12 (Unit 4: Urbanisation)',
      subject: 'Tiếng Anh',
      type: 'homework',
      classIds: ['cls_12a2'],
      durationMinutes: 15,
      deadline: daysLater(3),
      status: 'published',
      createdAt: daysAgo(2),
      settings: {
        shuffleQuestions: true,
        shuffleOptions: true,
        showResultImmediately: true,
        showExplanations: true,
        antiCheat: true,
        maxAttempts: 3,
      },
      questions: [
        {
          id: 'qe1',
          type: 'mcq',
          text: 'Rapid urbanisation has led to a severe housing ________ in many big cities.',
          options: ['shortage', 'benefit', 'luxury', 'opportunity'],
          correctIndex: 0,
          points: 2,
          explanation: '“housing shortage” là cụm danh từ cố định có nghĩa là sự thiếu hụt nhà ở.',
        },
        {
          id: 'qe2',
          type: 'mcq',
          text: 'It is high time the city council ________ better public transport infrastructure.',
          options: ['builds', 'built', 'has built', 'will build'],
          correctIndex: 1,
          points: 2,
          explanation: 'Cấu trúc “It is high time + S + V-ed (quá khứ đơn)” diễn tả việc cần làm ngay.',
        },
        {
          id: 'qe3',
          type: 'mcq',
          text: 'By the end of next year, the new metro line ________ completely.',
          options: ['will finish', 'finishes', 'will have been finished', 'finished'],
          correctIndex: 2,
          points: 2,
          explanation: 'Dấu hiệu “By the end of next year” dùng thì tương lai hoàn thành bị động.',
        },
        {
          id: 'qe4',
          type: 'mcq',
          text: 'Many young workers migrate to urban areas in search ________ well-paid jobs.',
          options: ['for', 'of', 'with', 'to'],
          correctIndex: 1,
          points: 2,
          explanation: 'Cụm giới từ cố định: “in search of sth” (tìm kiếm cái gì).',
        },
        {
          id: 'qe5',
          type: 'mcq',
          text: 'The more crowded the city becomes, ________ the traffic jams are.',
          options: ['the bad', 'the worst', 'the worse', 'worse than'],
          correctIndex: 2,
          points: 2,
          explanation: 'Cấu trúc so sánh kép: “The + comparative..., the + comparative...”. Bad → worse.',
        },
      ],
    },
    {
      id: 'exam_ly11',
      code: 'LY11DC',
      title: 'Bài tập Vật lý 11 — Dao động điều hòa & Sóng cơ',
      subject: 'Vật lý',
      type: 'homework',
      classIds: ['cls_11a3'],
      durationMinutes: 25,
      deadline: daysLater(7),
      status: 'published',
      createdAt: daysAgo(1),
      settings: {
        shuffleQuestions: false,
        shuffleOptions: false,
        showResultImmediately: true,
        showExplanations: true,
        antiCheat: false,
        maxAttempts: 5,
      },
      questions: [
        {
          id: 'ql1',
          type: 'mcq',
          text: 'Một vật dao động điều hòa với phương trình x = 6cos(4πt + π/3) cm. Biên độ dao động của vật là:',
          options: ['3 cm', '6 cm', '4π cm', '12 cm'],
          correctIndex: 1,
          points: 2.5,
          explanation: 'Trong phương trình x = A·cos(ωt + φ), biên độ A = 6 cm.',
        },
        {
          id: 'ql2',
          type: 'mcq',
          text: 'Chu kỳ dao động T của vật ở câu trên bằng:',
          options: ['0.25 s', '0.5 s', '1 s', '2 s'],
          correctIndex: 1,
          points: 2.5,
          explanation: 'T = 2π / ω = 2π / 4π = 0.5 s.',
        },
        {
          id: 'ql3',
          type: 'short',
          text: 'Sóng cơ có tần số f = 20 Hz truyền với tốc độ v = 60 m/s. Bước sóng λ (theo mét) bằng bao nhiêu?',
          correctText: '3',
          points: 2.5,
          explanation: 'λ = v / f = 60 / 20 = 3 m.',
        },
        {
          id: 'ql4',
          type: 'mcq',
          text: 'Tại vị trí cân bằng trong dao động điều hòa, đại lượng nào đạt độ lớn cực đại?',
          options: ['Li độ', 'Gia tốc', 'Tốc độ', 'Lực kéo về'],
          correctIndex: 2,
          points: 2.5,
          explanation: 'Tại VTCB (x = 0), tốc độ v_max = ωA đạt cực đại.',
        },
      ],
    },
    {
      id: 'exam_draft',
      code: 'VAN12D',
      title: 'Đề ôn tập Ngữ văn 12 — Nghị luận xã hội (Bản nháp)',
      subject: 'Ngữ văn',
      type: 'exam',
      classIds: [],
      durationMinutes: 60,
      deadline: null,
      status: 'draft',
      createdAt: daysAgo(1),
      settings: {
        shuffleQuestions: false,
        shuffleOptions: false,
        showResultImmediately: false,
        showExplanations: false,
        antiCheat: true,
        maxAttempts: 1,
      },
      questions: [
        {
          id: 'qv1',
          type: 'essay',
          text: 'Viết bài văn nghị luận (khoảng 600 chữ) trình bày suy nghĩ của anh/chị về vai trò của khả năng tự học trong kỷ nguyên trí tuệ nhân tạo.',
          points: 10,
          rubric: '• Mở bài đúng vấn đề (1.5đ)\n• Giải thích & bàn luận sâu sắc, có dẫn chứng (6đ)\n• Mở rộng, phản đề, liên hệ bản thân (1.5đ)\n• Chính tả, diễn đạt (1đ)',
          explanation: '',
        },
      ],
    },
  ];

  const questionBank = [
    {
      id: 'qb1',
      subject: 'Toán học',
      difficulty: 'Dễ',
      type: 'mcq',
      text: 'Giá trị của ∫₀¹ 2x dx bằng:',
      options: ['0', '1', '2', '4'],
      correctIndex: 1,
      points: 1,
      explanation: 'Nguyên hàm là x², thế cận từ 0 đến 1 được 1² - 0² = 1.',
    },
    {
      id: 'qb2',
      subject: 'Toán học',
      difficulty: 'Trung bình',
      type: 'mcq',
      text: 'Trong không gian Oxyz, tọa độ tâm mặt cầu (x - 1)² + (y + 2)² + z² = 9 là:',
      options: ['(1; -2; 0)', '(-1; 2; 0)', '(1; 2; 0)', '(2; -4; 0)'],
      correctIndex: 0,
      points: 1,
      explanation: 'Tâm I(a; b; c) đọc trực tiếp từ (x-a)²+(y-b)²+(z-c)²=R².',
    },
    {
      id: 'qb3',
      subject: 'Tiếng Anh',
      difficulty: 'Dễ',
      type: 'mcq',
      text: 'Choose the word whose underlined part differs in pronunciation: liked, watched, stopped, played.',
      options: ['liked', 'watched', 'stopped', 'played'],
      correctIndex: 3,
      points: 1,
      explanation: 'Ba từ đầu đuôi -ed phát âm là /t/, “played” phát âm là /d/.',
    },
    {
      id: 'qb4',
      subject: 'Vật lý',
      difficulty: 'Trung bình',
      type: 'mcq',
      text: 'Đơn vị của cường độ dòng điện trong hệ SI là:',
      options: ['Vôn (V)', 'Ôm (Ω)', 'Ampe (A)', 'Oát (W)'],
      correctIndex: 2,
      points: 1,
      explanation: 'Cường độ dòng điện có đơn vị chuẩn SI là Ampe (A).',
    },
    {
      id: 'qb5',
      subject: 'Hóa học',
      difficulty: 'Dễ',
      type: 'mcq',
      text: 'Kim loại nào sau đây dẫn điện tốt nhất?',
      options: ['Đồng (Cu)', 'Bạc (Ag)', 'Vàng (Au)', 'Nhôm (Al)'],
      correctIndex: 1,
      points: 1,
      explanation: 'Thứ tự dẫn điện: Ag > Cu > Au > Al > Fe.',
    },
    {
      id: 'qb6',
      subject: 'Toán học',
      difficulty: 'Khó',
      type: 'short',
      text: 'Có bao nhiêu số nguyên m ∈ [-5; 5] để hàm số y = x³ - 3mx + 1 đồng biến trên ℝ?',
      correctText: '6',
      points: 1,
      explanation: "y' = 3x² - 3m ≥ 0 ∀x ∈ ℝ ⇔ m ≤ 0. Các số nguyên m ∈ {-5,-4,-3,-2,-1,0} → có 6 số.",
    },
  ];

  // Helper to build seeded submissions
  const toanExam = exams[0];
  const engExam = exams[1];

  const makeToanSub = (id, studentName, studentCode, className, answers, essayScore, teacherComment, tabSwitches, durSec, daysBack, mockPhoto = false, stamps = []) => {
    const res = gradeSubmission(toanExam, answers);
    const finalScore = essayScore != null ? computeFinalScore(toanExam, res.autoPoints, essayScore) : null;
    return {
      id,
      examId: toanExam.id,
      studentName,
      studentCode,
      className,
      submittedAt: daysAgo(daysBack),
      durationSeconds: durSec,
      tabSwitches,
      answers,
      attachments: mockPhoto
        ? {
            qt7: [
              makeMockHandwrittenSheet(`Câu 7 (Tự luận) — ${studentName}`, [
                '1. Điều kiện xác định:',
                '   x - 1 > 0 và x + 1 > 0  ⇒  x > 1.',
                '2. Biến đổi bất phương trình:',
                '   log₂[(x - 1)(x + 1)] ≤ 3',
                '   ⇔ log₂(x² - 1) ≤ log₂(8)',
                '   ⇔ x² - 1 ≤ 8   (do cơ số 2 > 1)',
                '   ⇔ x² ≤ 9  ⇔  -3 ≤ x ≤ 3.',
                '3. Kết hợp ĐK x > 1 ⇒ Tập nghiệm S = (1; 3].',
              ]),
            ],
          }
        : {},
      autoPoints: res.autoPoints,
      maxAutoPoints: res.maxAutoPoints,
      maxEssayPoints: res.maxEssayPoints,
      details: res.details,
      correctCount: res.correctCount,
      wrongCount: res.wrongCount,
      skippedCount: res.skippedCount,
      essayScore,
      finalScore,
      status: essayScore != null ? 'graded' : 'pending_review',
      teacherComment,
      stamps,
    };
  };

  const makeEngSub = (id, studentName, studentCode, className, answers, tabSwitches, durSec, daysBack) => {
    const res = gradeSubmission(engExam, answers);
    return {
      id,
      examId: engExam.id,
      studentName,
      studentCode,
      className,
      submittedAt: daysAgo(daysBack),
      durationSeconds: durSec,
      tabSwitches,
      answers,
      attachments: {},
      autoPoints: res.autoPoints,
      maxAutoPoints: res.maxAutoPoints,
      maxEssayPoints: 0,
      details: res.details,
      correctCount: res.correctCount,
      wrongCount: res.wrongCount,
      skippedCount: res.skippedCount,
      essayScore: 0,
      finalScore: res.autoScore10,
      status: 'graded',
      teacherComment: '',
      stamps: [],
    };
  };

  const submissions = [
    makeToanSub(
      'sub_1',
      'Nguyễn Minh Anh',
      'HS1201',
      '12A1 - Toán',
      {
        qt1: 1,
        qt2: 1,
        qt3: 2,
        qt4: 1,
        qt5: { qt5a: true, qt5b: false, qt5c: true, qt5d: true },
        qt6: '4',
        qt7: 'Điều kiện xác định x > 1.\nTa có log₂(x² - 1) ≤ 3 ⇔ x² - 1 ≤ 8 ⇔ -3 ≤ x ≤ 3.\nKết hợp ĐK: S = (1; 3].',
      },
      2.0,
      'Bài làm xuất sắc! Trình bày sạch đẹp, đủ điều kiện xác định và kết luận chính xác.',
      0,
      1980,
      3,
      true,
      [
        { x: 54, y: 31, type: 'check' },
        { x: 68, y: 66, type: 'check' },
      ]
    ),
    makeToanSub(
      'sub_2',
      'Trần Hoàng Nam',
      'HS1202',
      '12A1 - Toán',
      {
        qt1: 1,
        qt2: 1,
        qt3: 0,
        qt4: 1,
        qt5: { qt5a: true, qt5b: false, qt5c: true, qt5d: false },
        qt6: '4',
        qt7: 'ĐK: x > 1. log₂((x-1)(x+1)) ≤ 3 ⇔ x² - 1 ≤ 8 ⇔ x ≤ 3. Vậy S = (1; 3].',
      },
      null,
      '',
      1,
      2310,
      2,
      true,
      []
    ),
    makeToanSub(
      'sub_3',
      'Lê Thảo Vy',
      'HS1203',
      '12A1 - Toán',
      {
        qt1: 1,
        qt2: 0,
        qt3: 2,
        qt4: 1,
        qt5: { qt5a: true, qt5b: true, qt5c: true, qt5d: true },
        qt6: '5',
        qt7: 'log₂(x² - 1) ≤ 3 ⇒ x² ≤ 9 ⇒ -3 ≤ x ≤ 3 (quên đối chiếu điều kiện x > 1).',
      },
      null,
      '',
      3,
      2450,
      1,
      false,
      []
    ),
    makeToanSub(
      'sub_4',
      'Phạm Gia Huy',
      'HS1204',
      '12A1 - Toán',
      {
        qt1: 1,
        qt2: 1,
        qt3: 2,
        qt4: 2,
        qt5: { qt5a: true, qt5b: false, qt5c: true, qt5d: true },
        qt6: '4',
        qt7: 'ĐK x > 1. Giải ra x² ≤ 9 kết hợp ĐK được 1 < x ≤ 3.',
      },
      1.5,
      'Đúng đáp số nhưng cần trình bày thêm bước trung gian khi biến đổi logarit.',
      0,
      2100,
      2,
      false,
      []
    ),
    makeToanSub(
      'sub_5',
      'Võ Ngọc Hân',
      'HS1205',
      '12A1 - Toán',
      {
        qt1: 2,
        qt2: 1,
        qt3: 2,
        qt4: 1,
        qt5: { qt5a: true, qt5b: false, qt5c: false, qt5d: true },
        qt6: '4',
        qt7: 'ĐK: x > 1. x² - 1 ≤ 8 ⇔ x² ≤ 9. Vậy 1 < x ≤ 3.',
      },
      1.75,
      'Làm tốt, lưu ý câu 1 điều kiện xác định của logarit là dấu > 0 (không lấy dấu =).',
      0,
      2220,
      1,
      false,
      []
    ),
    makeEngSub('sub_e1', 'Ngô Thanh Tùng', 'HS1211', '12A2 - Tiếng Anh', { qe1: 0, qe2: 1, qe3: 2, qe4: 1, qe5: 2 }, 0, 540, 1),
    makeEngSub('sub_e2', 'Đỗ Phương Thảo', 'HS1212', '12A2 - Tiếng Anh', { qe1: 0, qe2: 1, qe3: 0, qe4: 1, qe5: 2 }, 0, 620, 1),
    makeEngSub('sub_e3', 'Phan Tuấn Kiệt', 'HS1213', '12A2 - Tiếng Anh', { qe1: 0, qe2: 0, qe3: 2, qe4: 0, qe5: 2 }, 2, 710, 1),
    makeEngSub('sub_e4', 'Trương Quỳnh Chi', 'HS1214', '12A2 - Tiếng Anh', { qe1: 0, qe2: 1, qe3: 2, qe4: 1, qe5: 1 }, 0, 590, 0),
  ];

  return {
    teacher: {
      name: 'Cô Nguyễn Thu Hà',
      school: 'THPT Chu Văn An',
      subject: 'Toán học',
    },
    classes,
    exams,
    questionBank,
    submissions,
    drafts: {}, // active student exam drafts keyed by examId
    lastStudent: {
      name: 'Nguyễn Minh Anh',
      code: 'HS1201',
      className: '12A1 - Toán',
    },
  };
}

let state = loadState();
const listeners = new Set();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.exams) && Array.isArray(parsed.classes)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Không đọc được localStorage, khởi tạo dữ liệu mẫu:', e);
  }
  const seed = createSeedData();
  saveRaw(seed);
  return seed;
}

function saveRaw(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Không thể lưu dữ liệu vào localStorage (có thể hết dung lượng):', e);
  }
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emit() {
  saveRaw(state);
  listeners.forEach((fn) => fn(state));
}

export function resetDemoData() {
  state = createSeedData();
  emit();
}

export function importFullState(newState) {
  if (!newState || !Array.isArray(newState.exams) || !Array.isArray(newState.classes)) {
    throw new Error('Cấu trúc tệp sao lưu không hợp lệ.');
  }
  state = newState;
  emit();
}

// Exam CRUD
export function getExamById(id) {
  return state.exams.find((e) => e.id === id);
}

export function getExamByCode(code) {
  const clean = String(code || '').trim().toUpperCase();
  return state.exams.find((e) => e.code.toUpperCase() === clean);
}

export function createExam(examData) {
  const existingCodes = new Set(state.exams.map((e) => e.code.toUpperCase()));
  let code = (examData.code || generateExamCode()).toUpperCase();
  while (existingCodes.has(code)) code = generateExamCode();

  const exam = {
    id: uid('exam'),
    code,
    title: examData.title || 'Đề thi mới',
    subject: examData.subject || 'Toán học',
    type: examData.type || 'exam',
    classIds: examData.classIds || [],
    durationMinutes: Number(examData.durationMinutes) || 45,
    deadline: examData.deadline || null,
    status: examData.status || 'published',
    createdAt: new Date().toISOString(),
    settings: {
      shuffleQuestions: false,
      shuffleOptions: false,
      showResultImmediately: true,
      showExplanations: true,
      antiCheat: true,
      maxAttempts: 2,
      ...(examData.settings || {}),
    },
    questions: examData.questions || [],
  };
  state.exams.unshift(exam);
  emit();
  return exam;
}

export function updateExam(id, patch) {
  const idx = state.exams.findIndex((e) => e.id === id);
  if (idx === -1) return null;
  state.exams[idx] = { ...state.exams[idx], ...patch };
  emit();
  return state.exams[idx];
}

export function duplicateExam(id) {
  const orig = getExamById(id);
  if (!orig) return null;
  return createExam({
    ...JSON.parse(JSON.stringify(orig)),
    code: generateExamCode(),
    title: `${orig.title} (Bản sao)`,
    status: 'draft',
  });
}

export function deleteExam(id) {
  state.exams = state.exams.filter((e) => e.id !== id);
  state.submissions = state.submissions.filter((s) => s.examId !== id);
  delete state.drafts[id];
  emit();
}

// Class & Student CRUD
export function getClassById(id) {
  return state.classes.find((c) => c.id === id);
}

export function createClass({ name, grade, schoolYear, color }) {
  const cls = {
    id: uid('cls'),
    name,
    grade: grade || 'Khối 12',
    schoolYear: schoolYear || '2026 - 2027',
    color: color || 'blue',
    students: [],
  };
  state.classes.push(cls);
  emit();
  return cls;
}

export function deleteClass(id) {
  state.classes = state.classes.filter((c) => c.id !== id);
  state.exams.forEach((e) => {
    e.classIds = (e.classIds || []).filter((cid) => cid !== id);
  });
  emit();
}

export function addStudentsToClass(classId, namesList) {
  const cls = getClassById(classId);
  if (!cls) return 0;
  let added = 0;
  namesList.forEach((raw) => {
    const line = raw.trim();
    if (!line) return;
    // Support "Name - Code" or plain "Name"
    const [namePart, codePart] = line.split(/[-–|;\t]/).map((s) => s.trim());
    if (!namePart) return;
    const seq = cls.students.length + 1;
    const code = codePart || `HS${String(1000 + Math.floor(Math.random() * 8999)).slice(0, 4)}${seq}`;
    cls.students.push({
      id: uid('st'),
      code,
      name: namePart,
      dob: '',
    });
    added++;
  });
  emit();
  return added;
}

export function removeStudent(classId, studentId) {
  const cls = getClassById(classId);
  if (!cls) return;
  cls.students = cls.students.filter((s) => s.id !== studentId);
  emit();
}

// Question Bank CRUD
export function addToBank(qData) {
  const item = { id: uid('qb'), ...qData };
  state.questionBank.unshift(item);
  emit();
  return item;
}

export function removeFromBank(id) {
  state.questionBank = state.questionBank.filter((q) => q.id !== id);
  emit();
}

// Submissions CRUD
export function getSubmissionsByExam(examId) {
  return state.submissions
    .filter((s) => s.examId === examId)
    .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
}

export function getSubmissionById(id) {
  return state.submissions.find((s) => s.id === id);
}

export function createSubmission({ exam, studentName, studentCode, className, answers, attachments, durationSeconds, tabSwitches }) {
  const res = gradeSubmission(exam, answers);
  const sub = {
    id: uid('sub'),
    examId: exam.id,
    studentName: studentName.trim(),
    studentCode: (studentCode || '').trim(),
    className: (className || 'Tự do').trim(),
    submittedAt: new Date().toISOString(),
    durationSeconds,
    tabSwitches,
    answers,
    attachments: attachments || {},
    autoPoints: res.autoPoints,
    maxAutoPoints: res.maxAutoPoints,
    maxEssayPoints: res.maxEssayPoints,
    details: res.details,
    correctCount: res.correctCount,
    wrongCount: res.wrongCount,
    skippedCount: res.skippedCount,
    essayScore: res.hasEssay ? null : 0,
    finalScore: res.hasEssay ? null : res.autoScore10,
    status: res.hasEssay ? 'pending_review' : 'graded',
    teacherComment: '',
    stamps: [],
  };
  state.submissions.unshift(sub);
  state.lastStudent = { name: sub.studentName, code: sub.studentCode, className: sub.className };
  delete state.drafts[exam.id];
  emit();
  return sub;
}

export function updateSubmissionGrade(subId, { essayScore, teacherComment, stamps }) {
  const sub = getSubmissionById(subId);
  if (!sub) return null;
  const exam = getExamById(sub.examId);
  if (!exam) return null;
  sub.essayScore = essayScore != null ? Number(essayScore) : 0;
  sub.teacherComment = teacherComment ?? sub.teacherComment;
  if (stamps) sub.stamps = stamps;
  sub.finalScore = computeFinalScore(exam, sub.autoPoints, sub.essayScore);
  sub.status = 'graded';
  emit();
  return sub;
}

export function deleteSubmission(id) {
  state.submissions = state.submissions.filter((s) => s.id !== id);
  emit();
}

// Draft auto-save for Student Exam Runner
export function saveDraft(examId, draft) {
  state.drafts[examId] = { ...draft, savedAt: Date.now() };
  saveRaw(state);
}

export function getDraft(examId) {
  return state.drafts[examId] || null;
}

export function clearDraft(examId) {
  delete state.drafts[examId];
  saveRaw(state);
}
