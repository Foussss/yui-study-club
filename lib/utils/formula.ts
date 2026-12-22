/**
 * จัดสูตรเคมีในข้อความ Quiz ให้แสดงผลถูกต้อง:
 * - ลบเศษคำเพี้ยนอย่าง "ext" ที่โผล่คั่นหลังเลขในสูตร (เช่น C6extH12extO6)
 * - เติมตัวห้อย (subscript) ให้สูตรเคมีที่มาแบบไม่มีตัวห้อย เช่น C6H12O6 -> $C_6H_{12}O_6$
 * นอกเหนือจากนั้นคืนข้อความเดิม ไม่กระทบเนื้อหาอื่น
 */

const ELEMENTS = "Cl|Br|Na|Ca|Mg|Fe|Zn|Cu|Al|Si|H|C|O|N|S|P|F|I|K";
const PLAIN_FORMULA_RE = new RegExp(
  `(?:(?:${ELEMENTS})\\d+){2,}|H2O|CO2`,
  "g",
);
const MATH_FORMULA_RE = /(?:[A-Z][a-z]?\d+){2,}|H2O|CO2/g;

function subscriptFormula(formula: string): string {
  return formula.replace(
    /([A-Z][a-z]?)(\d+)/g,
    (_match, element: string, num: string) =>
      num.length === 1 ? `${element}_${num}` : `${element}_{${num}}`,
  );
}

function isCaretToken(token: string): boolean {
  return (
    token.includes("^") &&
    /^[A-Za-z0-9()+\-*/^.{},=<>×·÷π√_']+$/.test(token) &&
    /[\w.)]\^/.test(token)
  );
}

function isBareCoefficient(token: string): boolean {
  return /^(\d+|[A-Za-z]|\([^()]+\)|\d+[A-Za-z])$/.test(token);
}

/** ห่อข้อความคณิตศาสตร์แบบเพี้ยน ๆ ที่มีเครื่องหมาย ^ (เช่น 5x^4, n x^{n+1}) ให้เป็นสมการ $...$ */
function wrapCaretMath(segment: string): string {
  return segment
    .split(/(\$[^$]+\$)/g)
    .map((part) => {
      if (part.startsWith("$") || !part.includes("^")) return part;

      const tokens = part.split(/(\s+)/);
      const consumed = new Set<number>();

      for (let i = 0; i < tokens.length; i++) {
        if (i % 2 !== 0 || consumed.has(i) || !isCaretToken(tokens[i])) {
          continue;
        }

        let start = i;
        const caretIndex = tokens[i].indexOf("^");
        const beforeCaret = tokens[i].slice(0, caretIndex);

        // นิพจน์วงเล็บที่แยกด้วยช่องว่าง เช่น "(x + h)^2": ย้อนรวม token จนวงเล็บสมดุล
        if (beforeCaret.includes(")")) {
          let balance =
            (beforeCaret.match(/\(/g)?.length ?? 0) -
            (beforeCaret.match(/\)/g)?.length ?? 0);
          let j = i;
          while (balance < 0 && j >= 2) {
            j -= 2;
            balance +=
              (tokens[j].match(/\(/g)?.length ?? 0) -
              (tokens[j].match(/\)/g)?.length ?? 0);
          }
          if (balance === 0) start = j;
        }

        if (
          start === i &&
          i >= 2 &&
          isBareCoefficient(tokens[i - 2]) &&
          !consumed.has(i - 2)
        ) {
          start = i - 2;
          consumed.add(i - 1);
        }

        const mathText = tokens
          .slice(start, i + 1)
          .join("")
          .trim();
        for (let k = start; k < i; k++) tokens[k] = "";
        tokens[i] = `$${mathText}$`;
      }

      return tokens.join("");
    })
    .join("");
}

const LATEX_ATOM = String.raw`\\(?:[A-Za-z]+)(?:\{[^{}]*\})*(?:_(?:\{[^{}]+\}|[^{}]+)|\^(?:\{[^{}]+\}|[^{}]+))?`;
const LATEX_RUN_RE = new RegExp(`(?:${LATEX_ATOM}\\s*)+`, "g");
const LATEX_ATOM_RE = new RegExp(LATEX_ATOM, "g");
const STRUCTURAL_COMMAND_RE = /\\(?:frac|dfrac|tfrac|sqrt|overline|hat|bar|vec|sum|int|binom)/;

const KNOWN_LATEX_COMMAND = String.raw`\\(?:times|cdot|frac|dfrac|tfrac|sqrt|text|mathrm|mathbf|mathit|cos|sin|tan|cot|sec|csc|ln|log|lim|Delta|delta|alpha|beta|gamma|theta|lambda|mu|pi|sigma|phi|omega|rightarrow|to|leq|geq|neq|approx|pm|mp|sum|int|prod|infty|partial|nabla|overline|hat|bar|vec)(?:\{[^{}]*\})*(?:_(?:\{[^{}]+\}|[^{}]+)|\^(?:\{[^{}]+\}|[^{}]+))?`;
const SINGLE_COMMAND_RE = new RegExp(KNOWN_LATEX_COMMAND, "g");

/**
 * โมเดลรุ่นเก่าบางครั้งส่งคำสั่ง LaTeX ดิบมาโดยไม่ครอบ $...$ เช่น
 * \text{C}\text{6}\text{H}\text{12}\text{O}_6 → จะแสดงเป็นตัวหนังสือ `\text{...}` แทนสมการ
 * ฟังก์ชันนี้ห่อทั้งกลุ่มที่อยู่ติดกัน และคำสั่งเดี่ยว ๆ ที่หลุดอยู่ในประโยค
 * โดยไม่แตะข้อมูลต้นฉบับ
 */
function wrapLatexCommands(segment: string): string {
  const wrapKnownSingles = (text: string): string =>
    text
      .split(/(\$[^$]+\$)/g)
      .map((part) =>
        part.startsWith("$")
          ? part
          : part.replace(SINGLE_COMMAND_RE, (cmd) => `$${cmd}$`),
      )
      .join("");

  return segment
    .split(/(\$[^$]+\$)/g)
    .map((part) => {
      if (part.startsWith("$")) return part;

      const withRuns = part.replace(LATEX_RUN_RE, (run) => {
        const trimmed = run.trim();
        const atoms = trimmed.match(LATEX_ATOM_RE) ?? [];
        if (atoms.length < 2 && !STRUCTURAL_COMMAND_RE.test(trimmed)) {
          return run;
        }

        const plain = trimmed
          .replace(/\\(?:text|mathrm|mathbf|mathit)\{([^{}]*)\}/g, "$1")
          .replace(/\\(?:cdot|times)/g, "")
          .trim();

        const plainFormula = plain.replace(/_\{?(\d+)\}?/g, "$1");
        if (/^[A-Za-z0-9]+$/.test(plainFormula) && /\d/.test(plainFormula)) {
          if (/^(?:[A-Z][a-z]?\d*)+$/.test(plainFormula)) {
            return `$${subscriptFormula(plainFormula)}$`;
          }
        }

        return `$${trimmed}$`;
      });

      // ห่อคำสั่งฟังก์ชันคณิตพร้อมวงเล็บที่หลุดนอก $...$ เช่น \cos(\pi) → $\cos(\pi)$
      const withFuncs = withRuns.replace(
        /(^|[^\\A-Za-z])\\((?:cos|sin|tan|cot|sec|csc|ln|log|lim))\(([^()]*)\)/g,
        (_m, prefix: string, cmd: string, arg: string) =>
          `${prefix}$\\${cmd}(${arg})$`,
      );

      return wrapKnownSingles(withFuncs);
    })
    .join("");
}

function isMathLike(inner: string): boolean {
  const trimmed = inner.trim();
  if (!trimmed) return false;
  if (/[\u0E00-\u0E7F\n]/.test(inner)) return false;
  // อนุญาต backslash เพื่อไม่ให้ repairInlineDelimiters ถอด $ ออกจาก $...$ ที่มี \cos, \pi ฯลฯ
  return /^[\sA-Za-z0-9()+\-*/^.{},=<>×·÷π√_':;|!%°∞∑∫→≤≥≠≈±\\]+$/.test(inner);
}

/** ซ่อมเครื่องหมาย $ ที่จับคู่ผิด/หลุดเดี่ยวในข้อความ: คู่ที่ไม่ใช่สมการจริงจะถอด $ ออก เหลือเนื้อความธรรมดา */
function repairInlineDelimiters(segment: string): string {
  let result = "";
  let i = 0;

  while (i < segment.length) {
    const dollar = segment.indexOf("$", i);
    if (dollar === -1) {
      result += segment.slice(i);
      break;
    }

    result += segment.slice(i, dollar);
    const close = segment.indexOf("$", dollar + 1);
    if (close === -1) {
      // $ หลุดเดี่ยวไม่มีคู่ปิด: ทิ้งเครื่องหมายไปเลย
      i = dollar + 1;
      continue;
    }

    const inner = segment.slice(dollar + 1, close);
    if (isMathLike(inner)) {
      result += `$${inner}$`;
    } else {
      // คู่ที่เนื้อหาไม่ใช่สมการ: ถอด $ ทั้งคู่ออก เก็บเนื้อไว้เป็นข้อความธรรมดา
      result += inner;
    }
    i = close + 1;
  }

  return result;
}

/** ซ่อมเครื่องหมาย $ ทั้งข้อความ โดยคงบล็อกสมการแบบ $$...$$ ที่ถูกต้องไว้ */
function repairMathDelimiters(text: string): string {
  return text
    .split(/(\$\$[\s\S]+?\$\$)/g)
    .map((part) =>
      part.startsWith("$$") ? part : repairInlineDelimiters(part),
    )
    .join("");
}

export function normalizeChemicalFormulas(text: string): string {
  // โมเดลบางครั้งใช้ \(...\) / \[...\] แทน $...$ / $$...$$
  const normalized = text
    .replace(/\\\(([\s\S]+?)\\\)/g, (_m, inner: string) => `$${inner}$`)
    .replace(/\\\[([\s\S]+?)\\\]/g, (_m, inner: string) => `$$${inner}$$`);
  // ตัดอักษรต่างถิ่นที่หลุดมาในประโยคไทย (คันจิ/คานะ/ฮันกึล/จีน/ลาว) — prompt บังคับตอบไทยล้วน
  const deNoised = normalized.replace(
    /[\u3040-\u30FF\uAC00-\uD7AF\u4E00-\u9FFF\u0E80-\u0EFF]/g,
    "",
  );
  const repaired = repairMathDelimiters(deNoised);
  const cleaned = repaired
    .replace(/(\d)ext(?=[A-Z])/g, "$1")
    .replace(/(^|[\s(])ext(?=[A-Z][a-z]?\d)/g, "$1");

  const processPart = (part: string): string => {
    if (part.startsWith("$")) {
      let inner = part.slice(1, -1);
      // เลขชี้กำลังเศษส่วนซ้อน (\frac ใน exponent) ให้เปลี่ยนเป็นแบบทับเส้น x^(1/2) อ่านง่ายกว่า
      inner = inner.replace(
        /([A-Za-z0-9}])\^\{\\frac\{([^{}]+)\}\{([^{}]+)\}\}/g,
        "$1^($2/$3)",
      );
      if (inner.includes("_")) return `$${inner}$`;
      const fixed = inner.replace(MATH_FORMULA_RE, (match) =>
        subscriptFormula(match),
      );
      return `$${fixed}$`;
    }

    // ข้อความธรรมดา: ห่อสูตรเคมีที่ไม่มีตัวห้อยให้กลายเป็นสมการตัวห้อย
    const withChemicals = part.replace(PLAIN_FORMULA_RE, (match) =>
      match === "H2O" || match === "CO2" || /\d/.test(match)
        ? `$${subscriptFormula(match)}$`
        : match,
    );
    return wrapCaretMath(wrapLatexCommands(withChemicals));
  };

  // บล็อกสมการแบบ $$...$$ ปล่อยไว้ตามเดิม ไม่ให้ตัวแปลงอื่นแตะต้องข้างใน
  return cleaned
    .split(/(\$\$[\s\S]+?\$\$)/g)
    .map((part) =>
      part.startsWith("$$")
        ? part
        : part
            .split(/(\$[^$]+\$)/g)
            .map(processPart)
            .join(""),
    )
    .join("");
}
