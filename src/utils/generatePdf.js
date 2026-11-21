export function generatePdf({ topic, results, reviewItems }) {
  const { total, correct, wrong, skipped, score } = results
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0
  const date = new Date().toLocaleDateString('bn-BD', {
    year: 'numeric', month: 'long', day: 'numeric',
  })

  const wrongItems   = reviewItems.filter(i => !i.isCorrect && !i.isSkipped)
  const skippedItems = reviewItems.filter(i => i.isSkipped)

  function renderOptions(item) {
    return Object.entries(item.question.options).map(([key, val]) => {
      const isCorrect = key === item.correct
      const isWrong   = key === item.selected && !item.isCorrect
      const bg    = isCorrect ? '#d1fae5' : isWrong ? '#fee2e2' : '#f9fafb'
      const color = isCorrect ? '#065f46' : isWrong ? '#7f1d1d' : '#374151'
      const fw    = isCorrect || isWrong ? '700' : '400'
      const tag   = isCorrect
        ? ' <span style="margin-left:auto;color:#059669;font-size:11px;font-weight:700;">✓ সঠিক</span>'
        : isWrong
          ? ' <span style="margin-left:auto;color:#dc2626;font-size:11px;font-weight:700;">✗ আপনার উত্তর</span>'
          : ''
      return `
        <div style="display:flex;align-items:flex-start;gap:8px;padding:7px 10px;border-radius:6px;background:${bg};color:${color};font-weight:${fw};margin-bottom:5px;border:1px solid ${isCorrect ? '#6ee7b7' : isWrong ? '#fca5a5' : '#e5e7eb'};">
          <span style="font-weight:800;min-width:18px;">${key}</span>
          <span style="flex:1;">${val}</span>${tag}
        </div>`
    }).join('')
  }

  function renderSkippedOptions(item) {
    return Object.entries(item.question.options).map(([key, val]) => {
      const isCorrect = key === item.correct
      const bg    = isCorrect ? '#d1fae5' : '#f9fafb'
      const color = isCorrect ? '#065f46' : '#374151'
      const fw    = isCorrect ? '700' : '400'
      const tag   = isCorrect
        ? ' <span style="margin-left:auto;color:#059669;font-size:11px;font-weight:700;">✓ সঠিক</span>'
        : ''
      return `
        <div style="display:flex;align-items:flex-start;gap:8px;padding:7px 10px;border-radius:6px;background:${bg};color:${color};font-weight:${fw};margin-bottom:5px;border:1px solid ${isCorrect ? '#6ee7b7' : '#e5e7eb'};">
          <span style="font-weight:800;min-width:18px;">${key}</span>
          <span style="flex:1;">${val}</span>${tag}
        </div>`
    }).join('')
  }

  function sectionItems(items, renderFn) {
    if (items.length === 0) return '<p style="color:#6b7280;padding:12px 0;">কোনো প্রশ্ন নেই।</p>'
    return items.map((item, i) => {
      const expl = item.question.explanation
        ? `<div style="margin-top:8px;padding:10px 12px;background:#fffbeb;border:1px solid #fde68a;border-radius:6px;font-size:12px;color:#78350f;line-height:1.6;">
            <strong style="display:block;margin-bottom:4px;font-size:11px;">ব্যাখ্যা:</strong>${item.question.explanation}
          </div>`
        : ''
      const examBadge = item.question.exam
        ? `<span style="font-size:10px;background:#ede9fe;color:#5b21b6;border-radius:10px;padding:2px 8px;font-weight:700;">${item.question.exam}</span>`
        : ''
      return `
        <div style="margin-bottom:18px;padding:14px;border-radius:10px;border:1px solid #e5e7eb;background:#ffffff;page-break-inside:avoid;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
            <span style="font-size:11px;font-weight:800;color:#6b7280;">#${i + 1}</span>
            ${examBadge}
          </div>
          <p style="font-size:13.5px;font-weight:600;color:#111827;margin:0 0 10px;line-height:1.55;">${item.question.question}</p>
          ${renderFn(item)}
          ${expl}
        </div>`
    }).join('')
  }

  const wrongSection = wrongItems.length > 0 ? `
    <div style="margin-bottom:32px;">
      <h2 style="font-size:16px;font-weight:800;color:#dc2626;margin:0 0 14px;padding-bottom:8px;border-bottom:2px solid #fecaca;display:flex;align-items:center;gap:8px;">
        ✗ ভুল উত্তর <span style="font-size:13px;font-weight:600;color:#ef4444;background:#fee2e2;border-radius:20px;padding:2px 10px;">${wrongItems.length} টি</span>
      </h2>
      ${sectionItems(wrongItems, renderOptions)}
    </div>` : ''

  const skippedSection = skippedItems.length > 0 ? `
    <div style="margin-bottom:32px;">
      <h2 style="font-size:16px;font-weight:800;color:#374151;margin:0 0 14px;padding-bottom:8px;border-bottom:2px solid #e5e7eb;display:flex;align-items:center;gap:8px;">
        — এড়ানো প্রশ্ন <span style="font-size:13px;font-weight:600;color:#6b7280;background:#f3f4f6;border-radius:20px;padding:2px 10px;">${skippedItems.length} টি</span>
      </h2>
      ${sectionItems(skippedItems, renderSkippedOptions)}
    </div>` : ''

  const nothingToShow = wrongItems.length === 0 && skippedItems.length === 0

  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>পরীক্ষার রিপোর্ট — ${topic.subject}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700;800&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Hind Siliguri', Arial, sans-serif;
      background: #f3f4f6;
      color: #111827;
      padding: 24px 16px;
    }
    .page {
      max-width: 720px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 8px 32px rgba(0,0,0,0.12);
    }
    .header {
      background: linear-gradient(135deg, #0a0919 0%, #1e1b4b 100%);
      color: white;
      padding: 28px 28px 24px;
    }
    .header-title {
      font-size: 20px;
      font-weight: 800;
      margin-bottom: 4px;
    }
    .header-sub {
      font-size: 13px;
      opacity: 0.7;
      margin-bottom: 20px;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }
    .summary-box {
      background: rgba(255,255,255,0.1);
      border-radius: 8px;
      padding: 10px 8px;
      text-align: center;
    }
    .summary-num {
      font-size: 22px;
      font-weight: 900;
      line-height: 1;
      display: block;
    }
    .summary-label {
      font-size: 10px;
      opacity: 0.72;
      margin-top: 3px;
      display: block;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .summary-box.wrong  .summary-num { color: #fca5a5; }
    .summary-box.skip   .summary-num { color: #d1d5db; }
    .summary-box.cor    .summary-num { color: #6ee7b7; }
    .summary-box.score  .summary-num { color: #a5b4fc; }
    .content { padding: 28px; }
    .date-line {
      font-size: 11.5px;
      color: #6b7280;
      margin-bottom: 24px;
      text-align: right;
    }
    .all-good {
      text-align: center;
      padding: 40px 20px;
      color: #059669;
      font-size: 18px;
      font-weight: 700;
    }
    @media print {
      body { background: white; padding: 0; }
      .page { box-shadow: none; border-radius: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div class="header-title">পরীক্ষার রিপোর্ট</div>
      <div class="header-sub">${topic.subject}</div>
      <div class="summary-grid">
        <div class="summary-box cor">
          <span class="summary-num">${correct}</span>
          <span class="summary-label">সঠিক</span>
        </div>
        <div class="summary-box wrong">
          <span class="summary-num">${wrong}</span>
          <span class="summary-label">ভুল</span>
        </div>
        <div class="summary-box skip">
          <span class="summary-num">${skipped}</span>
          <span class="summary-label">এড়ানো</span>
        </div>
        <div class="summary-box score">
          <span class="summary-num">${percentage}%</span>
          <span class="summary-label">স্কোর</span>
        </div>
      </div>
    </div>

    <div class="content">
      <div class="date-line">তারিখ: ${date} &nbsp;|&nbsp; মোট প্রশ্ন: ${total}</div>

      ${nothingToShow
        ? '<div class="all-good">🏆 অভিনন্দন! কোনো ভুল বা এড়ানো প্রশ্ন নেই।</div>'
        : wrongSection + skippedSection
      }
    </div>
  </div>

  <script>
    window.onload = function() { window.print(); }
  </script>
</body>
</html>`

  const win = window.open('', '_blank')
  if (!win) return
  win.document.write(html)
  win.document.close()
}
