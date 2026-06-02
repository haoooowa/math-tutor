/**
 * PPT Template Engine — generates HTML slide decks using reveal.js + KaTeX.
 * Supports 4 lesson templates: concept-intro, worked-example, topic-review, error-analysis.
 */

export type PPTTemplate = 'concept_intro' | 'worked_example' | 'topic_review' | 'error_analysis';

interface SlideContent {
  type: string;
  title?: string;
  body?: string;
  formula?: string;
  steps?: { title: string; content: string }[];
  tip?: string;
}

interface PPTConfig {
  template: PPTTemplate;
  title: string;
  gradeLabel: string;
  knowledgePointName: string;
  slides: SlideContent[];
  primaryColor: string;
}

const PRIMARY_COLORS: Record<string, string> = {
  primary: '#67C23A',
  middle: '#4A90D9',
  high: '#E6A23C',
};

function revealJsBoilerplate(title: string, slidesHtml: string, primaryColor: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/reveal.min.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
  <style>
    :root {
      --primary: ${primaryColor};
      --bg: #f8f9fc;
      --card-bg: #ffffff;
      --text: #2c3e50;
      --text-secondary: #7f8c8d;
      --border: #e8ecf1;
    }
    .reveal { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif; }
    .reveal .slides { text-align: left; }
    .reveal .slides section {
      padding: 40px 50px;
      height: 100%;
      display: flex !important;
      flex-direction: column;
      justify-content: center;
    }
    .slide-title { font-size: 1.8em; font-weight: 700; color: var(--text); margin-bottom: 0.5em; }
    .slide-subtitle { font-size: 1.1em; color: var(--text-secondary); }
    .slide-body { font-size: 1.15em; line-height: 1.8; color: var(--text); margin: 0.8em 0; }
    .formula-block { background: var(--bg); border-left: 4px solid var(--primary); padding: 16px 24px; margin: 16px 0; border-radius: 0 8px 8px 0; font-size: 1.1em; }
    .step-card { background: var(--card-bg); border: 1px solid var(--border); border-radius: 10px; padding: 16px 20px; margin: 10px 0; }
    .step-num { display: inline-block; width: 28px; height: 28px; background: var(--primary); color: #fff; border-radius: 50%; text-align: center; line-height: 28px; font-size: 0.85em; font-weight: 700; margin-right: 10px; }
    .step-title { font-weight: 600; color: var(--text); }
    .step-content { margin-top: 6px; color: var(--text-secondary); font-size: 0.95em; }
    .tip-box { background: #fff8e1; border: 1px solid #ffe082; border-radius: 8px; padding: 12px 18px; margin: 12px 0; font-size: 0.95em; color: #e65100; }
    .tip-box::before { content: '💡 '; }
    .error-box { background: #fce4ec; border: 1px solid #f48fb1; border-radius: 8px; padding: 12px 18px; margin: 12px 0; }
    .error-box::before { content: '❌ '; }
    .correct-box { background: #e8f5e9; border: 1px solid #a5d6a7; border-radius: 8px; padding: 12px 18px; margin: 12px 0; }
    .correct-box::before { content: '✅ '; }
    .summary-item { padding: 8px 0; border-bottom: 1px solid var(--border); }
    .summary-item:last-child { border-bottom: none; }
    .summary-num { color: var(--primary); font-weight: 700; margin-right: 8px; }
    .center-text { text-align: center; }
    .title-page h1 { font-size: 2.4em; color: var(--primary); margin-bottom: 0.3em; }
    .title-page h2 { font-size: 1.2em; color: var(--text-secondary); font-weight: 400; }
    .end-page h2 { font-size: 1.8em; color: var(--primary); }
  </style>
</head>
<body>
  <div class="reveal">
    <div class="slides">
      ${slidesHtml}
    </div>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/reveal.min.js"></script>
  <script>
    Reveal.initialize({
      hash: true,
      transition: 'slide',
      transitionSpeed: 'default',
      controls: true,
      progress: true,
      center: false,
    });
  </script>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMath(text: string): string {
  // Render inline math $...$ and block math $$...$$
  return text
    .replace(/\$\$(.+?)\$\$/g, (_, math) => {
      try {
        return katexRenderToString(math.trim(), true);
      } catch {
        return `$${math}$`;
      }
    })
    .replace(/\$(.+?)\$/g, (_, math) => {
      try {
        return katexRenderToString(math.trim(), false);
      } catch {
        return `$${math}$`;
      }
    });
}

// Simple KaTeX HTML generation (server-side approximation)
// In production, use a proper KaTeX server-side renderer
function katexRenderToString(formula: string, displayMode: boolean): string {
  // Simple replacement for common symbols when KaTeX SSR isn't available
  const encoded = escapeHtml(formula);
  if (displayMode) {
    return `<span class="formula-block">\\(${encoded}\\)</span>`;
  }
  return `\\(${encoded}\\)`;
}

function buildSlide(slide: SlideContent, index: number): string {
  let html = '<section>';

  switch (slide.type) {
    case 'title':
      html += `<div class="title-page center-text">
        <h1>${escapeHtml(slide.title || '')}</h1>
        ${slide.body ? `<h2>${renderMath(slide.body)}</h2>` : ''}
      </div>`;
      break;

    case 'concept':
      html += `<h2 class="slide-title">${escapeHtml(slide.title || '')}</h2>
        <div class="slide-body">${renderMath(slide.body || '')}</div>`;
      if (slide.formula) {
        html += `<div class="formula-block">${renderMath(slide.formula)}</div>`;
      }
      if (slide.tip) {
        html += `<div class="tip-box">${escapeHtml(slide.tip)}</div>`;
      }
      break;

    case 'steps':
      html += `<h2 class="slide-title">${escapeHtml(slide.title || '')}</h2>`;
      if (slide.steps) {
        for (let i = 0; i < slide.steps.length; i++) {
          const step = slide.steps[i];
          html += `<div class="step-card">
            <span class="step-num">${i + 1}</span>
            <span class="step-title">${escapeHtml(step?.title || '')}</span>
            <div class="step-content">${renderMath(step?.content || '')}</div>
          </div>`;
        }
      }
      break;

    case 'example':
      html += `<h2 class="slide-title">${escapeHtml(slide.title || '例题')}</h2>
        <div class="slide-body">${renderMath(slide.body || '')}</div>`;
      if (slide.tip) {
        html += `<div class="tip-box">${escapeHtml(slide.tip)}</div>`;
      }
      break;

    case 'summary':
      html += `<h2 class="slide-title">${escapeHtml(slide.title || '总结')}</h2>
        <div class="slide-body">${renderMath(slide.body || '')}</div>`;
      break;

    case 'error':
      html += `<h2 class="slide-title">${escapeHtml(slide.title || '常见错误')}</h2>
        <div class="error-box">${renderMath(slide.body || '')}</div>`;
      if (slide.tip) {
        html += `<div class="correct-box">${renderMath(slide.tip)}</div>`;
      }
      break;

    default:
      html += `<h2 class="slide-title">${escapeHtml(slide.title || '')}</h2>
        <div class="slide-body">${renderMath(slide.body || '')}</div>`;
  }

  html += '</section>';
  return html;
}

/**
 * Generate a complete reveal.js HTML slide deck.
 */
export function generatePPT(config: PPTConfig): string {
  const slidesHtml = config.slides.map((s, i) => buildSlide(s, i)).join('\n');

  const titleSlide = `<section class="title-page center-text">
    <h1>${escapeHtml(config.title)}</h1>
    <h2>${escapeHtml(config.gradeLabel)} · ${escapeHtml(config.knowledgePointName)}</h2>
  </section>`;

  const endSlide = `<section class="end-page center-text">
    <h2>本课结束</h2>
    <p class="slide-subtitle">${escapeHtml(config.title)}</p>
  </section>`;

  const allSlides = titleSlide + '\n' + slidesHtml + '\n' + endSlide;

  const gradeKey = config.gradeLabel.includes('一') || config.gradeLabel.includes('二') || config.gradeLabel.includes('三') ||
    config.gradeLabel.includes('四') || config.gradeLabel.includes('五') || config.gradeLabel.includes('六')
    ? 'primary'
    : config.gradeLabel.includes('初') ? 'middle' : 'high';

  const color = (PRIMARY_COLORS as Record<string, string>)[gradeKey] || PRIMARY_COLORS.middle!;
  return revealJsBoilerplate(config.title, allSlides, color);
}

/**
 * Build a concept introduction PPT.
 */
export function buildConceptIntroPPT(params: {
  title: string;
  gradeLabel: string;
  knowledgePointName: string;
  definition: string;
  keyFormula?: string;
  examples: { problem: string; hint?: string }[];
  tips: string;
}): string {
  const slides: SlideContent[] = [
    { type: 'concept', title: '概念定义', body: params.definition, formula: params.keyFormula, tip: params.tips },
    ...params.examples.map((ex, i) => ({
      type: 'example' as const,
      title: `例 ${i + 1}`,
      body: ex.problem,
      tip: ex.hint,
    })),
    { type: 'summary', title: '本课小结', body: params.definition.split('\n')[0] || params.definition },
  ];

  return generatePPT({
    template: 'concept_intro',
    title: params.title,
    gradeLabel: params.gradeLabel,
    knowledgePointName: params.knowledgePointName,
    slides,
    primaryColor: '#4A90D9',
  });
}

/**
 * Build a worked example walkthrough PPT.
 */
export function buildWorkedExamplePPT(params: {
  title: string;
  gradeLabel: string;
  knowledgePointName: string;
  problem: string;
  steps: { title: string; content: string }[];
  answer: string;
  keyTakeaway: string;
}): string {
  const slides: SlideContent[] = [
    { type: 'example', title: '题目', body: params.problem },
    { type: 'steps', title: '解题步骤', steps: params.steps },
    { type: 'concept', title: '答案', body: params.answer, tip: params.keyTakeaway },
  ];

  return generatePPT({
    template: 'worked_example',
    title: params.title,
    gradeLabel: params.gradeLabel,
    knowledgePointName: params.knowledgePointName,
    slides,
    primaryColor: '#4A90D9',
  });
}

/**
 * Build a topic review PPT.
 */
export function buildTopicReviewPPT(params: {
  title: string;
  gradeLabel: string;
  knowledgePointName: string;
  concepts: { name: string; summary: string }[];
  keyFormulas: string[];
}): string {
  const slides: SlideContent[] = [
    ...params.concepts.map((c) => ({
      type: 'concept' as const,
      title: c.name,
      body: c.summary,
    })),
    ...params.keyFormulas.map((f) => ({
      type: 'concept' as const,
      title: '重要公式',
      formula: f,
    })),
    { type: 'summary', title: '复习要点', body: params.concepts.map((c) => `• ${c.name}`).join('\n') },
  ];

  return generatePPT({
    template: 'topic_review',
    title: params.title,
    gradeLabel: params.gradeLabel,
    knowledgePointName: params.knowledgePointName,
    slides,
    primaryColor: '#67C23A',
  });
}

/**
 * Build an error analysis PPT.
 */
export function buildErrorAnalysisPPT(params: {
  title: string;
  gradeLabel: string;
  knowledgePointName: string;
  commonMistakes: { mistake: string; correction: string; explanation: string }[];
}): string {
  const slides: SlideContent[] = params.commonMistakes.map((m) => ({
    type: 'error' as const,
    title: '常见错误',
    body: m.mistake,
    tip: `${m.correction}\n\n${m.explanation}`,
  }));

  return generatePPT({
    template: 'error_analysis',
    title: params.title,
    gradeLabel: params.gradeLabel,
    knowledgePointName: params.knowledgePointName,
    slides,
    primaryColor: '#E6A23C',
  });
}
