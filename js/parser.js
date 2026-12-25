// Smart Azota-style Vietnamese Exam Text Parser
// Supports:
//   - Trắc nghiệm 4 lựa chọn: Câu 1: ... A. ... *B. ... C. ... D. ...
//   - Đúng / Sai: Câu 2 [Đ/S]: ... a) [Đ] ... b) [S] ... c) [Đ] ... d) [S] ...
//   - Trả lời ngắn: Câu 3 [TLN]: ... Đáp án: 42
//   - Tự luận: Câu 4 [TL]: ... (2 điểm)
//   - Lời giải: Lời giải: ... hoặc Giải thích: ...
//   - Bảng đáp án cuối đề: ĐÁP ÁN: 1.B 2.A 3.C ...

import { uid } from './utils.js';

export const SAMPLE_PARSER_TEXT = `Câu 1: Tập xác định của hàm số y = log₂(x - 3) là:
A. (0; +∞)
*B. (3; +∞)
C. [3; +∞)
D. (-∞; 3)
Lời giải: Điều kiện xác định x - 3 > 0 ⇔ x > 3.

Câu 2: Nghiệm của phương trình 2^x = 16 là:
A. x = 2
B. x = 3
*C. x = 4
D. x = 8
Lời giải: Ta có 2^x = 2^4 ⇔ x = 4.

Câu 3 [Đ/S]: Cho hàm số f(x) = x² - 4x + 3. Xét tính đúng/sai của các mệnh đề sau:
a) [Đ] Đồ thị hàm số có trục đối xứng là đường thẳng x = 2.
b) [S] Giá trị nhỏ nhất của hàm số bằng 0.
c) [Đ] Hàm số đồng biến trên khoảng (2; +∞).
d) [Đ] Phương trình f(x) = 0 có hai nghiệm phân biệt x = 1 và x = 3.
Lời giải: Đỉnh parabol I(2; -1), nên GTNN bằng -1 (mệnh đề b sai).

Câu 4 [TLN]: Một lớp học có 18 học sinh nam và 22 học sinh nữ. Có bao nhiêu cách chọn ra 1 lớp trưởng?
Đáp án: 40
Lời giải: Theo quy tắc cộng có 18 + 22 = 40 cách chọn.

Câu 5 [TL] (2 điểm): Trình bày ứng dụng của đạo hàm trong việc khảo sát chiều biến thiên của hàm số và cho một ví dụ minh họa cụ thể.`;

const LETTER_INDEX = { A: 0, B: 1, C: 2, D: 3 };

export function parseExamText(rawText) {
  if (!rawText || !rawText.trim()) {
    return { questions: [], warnings: [] };
  }

  let text = rawText.replace(/\r\n/g, '\n').trim();
  const warnings = [];
  const answerKeyMap = {};

  // 1. Extract trailing answer key section if present (e.g., "ĐÁP ÁN:\n1.B 2.A 3.C")
  const keySectionMatch = text.match(/\n\s*(?:BẢNG\s+)?ĐÁP\s*ÁN\s*(?:THAM\s*KHẢO)?\s*[:\-]?\s*\n?([\s\S]+)$/i);
  if (keySectionMatch && !/Câu\s+\d+/i.test(keySectionMatch[1])) {
    const keyBody = keySectionMatch[1];
    const pairRegex = /(\d+)\s*[.\-:)\s]\s*([A-D])\b/gi;
    let m;
    let count = 0;
    while ((m = pairRegex.exec(keyBody)) !== null) {
      answerKeyMap[Number(m[1])] = LETTER_INDEX[m[2].toUpperCase()];
      count++;
    }
    if (count > 0) {
      text = text.slice(0, keySectionMatch.index).trim();
    }
  }

  // 2. Split into question blocks starting with "Câu <n>" or "Bài <n>"
  const blockRegex = /(?:^|\n)(?=(?:Câu|Bài|Question)\s*\d+\s*[\[:.)\-])/gi;
  const parts = text.split(blockRegex).map((p) => p.trim()).filter(Boolean);

  const questions = [];

  parts.forEach((block, idx) => {
    const headMatch = block.match(/^(?:Câu|Bài|Question)\s*(\d+)\s*(\[[^\]]+\])?\s*(?:\(([\d.,]+)\s*(?:điểm|đ|pts?)\))?\s*[:.)\-]?\s*([\s\S]*)$/i);
    if (!headMatch) return;

    const qNum = Number(headMatch[1]) || idx + 1;
    const tag = (headMatch[2] || '').toUpperCase();
    const inlinePts = headMatch[3] ? parseFloat(headMatch[3].replace(',', '.')) : null;
    let body = (headMatch[4] || '').trim();

    // Check optional points right at start of body
    let points = inlinePts;
    if (points == null) {
      const ptsMatch = body.match(/^\(([\d.,]+)\s*(?:điểm|đ)\)\s*/i);
      if (ptsMatch) {
        points = parseFloat(ptsMatch[1].replace(',', '.'));
        body = body.slice(ptsMatch[0].length).trim();
      }
    }

    // Extract explanation
    let explanation = '';
    const expMatch = body.match(/\n\s*(?:Lời\s*giải|Giải\s*thích|HDG|Hướng\s*dẫn(?:\s*giải)?)\s*[:\-]\s*([\s\S]*)$/i);
    if (expMatch) {
      explanation = expMatch[1].trim();
      body = body.slice(0, expMatch.index).trim();
    }

    // Determine type: Essay
    if (tag.includes('TL') && !tag.includes('TLN')) {
      questions.push({
        id: uid('q'),
        type: 'essay',
        text: body,
        points: points ?? 2,
        explanation,
        rubric: 'Đủ ý chính, lập luận logic, trình bày sạch sẽ.',
      });
      return;
    }

    // Determine type: Short Answer
    if (tag.includes('TLN') || tag.includes('NGẮN')) {
      let correctText = '';
      const ansMatch = body.match(/\n\s*(?:Đáp\s*án|ĐA|KQ)\s*[:\-]\s*(.+)$/i);
      if (ansMatch) {
        correctText = ansMatch[1].trim();
        body = body.slice(0, ansMatch.index).trim();
      } else {
        warnings.push(`Câu ${qNum} (Trả lời ngắn) chưa có dòng "Đáp án: ...".`);
      }
      questions.push({
        id: uid('q'),
        type: 'short',
        text: body,
        correctText,
        points: points ?? 1,
        explanation,
      });
      return;
    }

    // Determine type: True / False statements (a) b) c) d))
    const tfMatches = [...body.matchAll(/(?:^|\n)\s*([a-d])\)\s*(?:\[(Đ|D|S|ĐÚNG|SAI|TRUE|FALSE)\]\s*)?(.+)/gi)];
    if (tag.includes('Đ/S') || tag.includes('DS') || (tfMatches.length >= 2 && !/(?:^|\n)\s*\*?[A-D][.)]\s/m.test(body))) {
      const firstIdx = tfMatches.length > 0 ? tfMatches[0].index : body.length;
      const stem = body.slice(0, firstIdx).trim();
      const statements = tfMatches.map((m) => {
        const flag = (m[2] || '').toUpperCase();
        const isTrue = flag === 'Đ' || flag === 'D' || flag === 'ĐÚNG' || flag === 'TRUE';
        const rawStmt = m[3].trim();
        const hasStar = rawStmt.startsWith('*');
        return {
          id: uid('st'),
          label: m[1].toLowerCase(),
          text: hasStar ? rawStmt.slice(1).trim() : rawStmt,
          correct: flag ? isTrue : hasStar,
        };
      });
      questions.push({
        id: uid('q'),
        type: 'truefalse',
        text: stem,
        statements,
        points: points ?? 1,
        explanation,
      });
      return;
    }

    // Default: Multiple Choice (A/B/C/D)
    // Support both multi-line and inline options ("A. ... B. ... C. ... D. ...")
    const optSplitRegex = /(?:^|\n|\s{2,}|\t)(?=\*?[A-D][.)]\s+)/;
    const chunks = body.split(optSplitRegex);
    const stemParts = [];
    const options = [];
    let correctIndex = null;

    chunks.forEach((chunk) => {
      const trimmed = chunk.trim();
      const optMatch = trimmed.match(/^(\*)?([A-D])[.)]\s+([\s\S]+)$/);
      if (optMatch && options.length < 4) {
        const isStarred = Boolean(optMatch[1]);
        const letter = optMatch[2].toUpperCase();
        let optText = optMatch[3].trim();
        // Also accept trailing asterisk or "(đúng)"
        let trailingCorrect = false;
        if (/\s*\*\s*$/.test(optText)) {
          trailingCorrect = true;
          optText = optText.replace(/\s*\*\s*$/, '').trim();
        }
        const idxOpt = options.length;
        options.push(optText);
        if (isStarred || trailingCorrect) {
          correctIndex = idxOpt;
        } else if (correctIndex == null && answerKeyMap[qNum] === LETTER_INDEX[letter]) {
          correctIndex = idxOpt;
        }
      } else {
        stemParts.push(trimmed);
      }
    });

    if (options.length >= 2) {
      if (correctIndex == null && answerKeyMap[qNum] != null && answerKeyMap[qNum] < options.length) {
        correctIndex = answerKeyMap[qNum];
      }
      if (correctIndex == null) {
        correctIndex = 0;
        warnings.push(`Câu ${qNum} chưa đánh dấu đáp án đúng (* trước lựa chọn), tạm chọn A.`);
      }
      questions.push({
        id: uid('q'),
        type: 'mcq',
        text: stemParts.join('\n').trim(),
        options,
        correctIndex,
        points: points ?? 1,
        explanation,
      });
    } else {
      // Fallback as essay if no options detected
      questions.push({
        id: uid('q'),
        type: 'essay',
        text: body,
        points: points ?? 1,
        explanation,
        rubric: 'Chấm theo ý chính của bài làm.',
      });
    }
  });

  return { questions, warnings };
}
