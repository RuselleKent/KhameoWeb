"""A local-only page (GET /v1/dev/documents) to try the document sectioning with your own files."""

PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Brain · Document sections</title>
<style>
  body { font: 14px/1.5 system-ui, sans-serif; margin: 32px auto; max-width: 980px; color: #1f2a2a; padding: 0 16px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .muted { color: #6b7777; }
  form { display: flex; gap: 12px; align-items: center; margin: 16px 0; flex-wrap: wrap; }
  button { background: #2c5a57; color: #fff; border: 0; border-radius: 8px; padding: 8px 14px; cursor: pointer; }
  button:disabled { opacity: .5; cursor: wait; }
  .warn { background: #fdf0e6; color: #8a3d0b; border-radius: 8px; padding: 8px 12px; margin: 8px 0; }
  .error { background: #fbe4e2; color: #9b1c12; border-radius: 8px; padding: 8px 12px; margin: 8px 0; }
  .section { border: 1px solid #e3e8e7; border-radius: 12px; padding: 12px 16px; margin: 12px 0; }
  .section h2 { font-size: 16px; margin: 0 0 6px; }
  .slides { display: flex; gap: 8px; flex-wrap: wrap; }
  .slides figure { margin: 0; width: 180px; font-size: 12px; }
  .slides img { width: 180px; border-radius: 6px; border: 1px solid #e3e8e7; display: block; }
  .script { white-space: pre-wrap; background: #f6f5f1; border-radius: 8px; padding: 8px 12px; }
  ul { margin: 6px 0 0; }
</style>
</head>
<body>
<h1>Document sections</h1>
<p class="muted">Upload slides (.pptx or .pdf) or a script (.docx, .txt, .md or .pdf). Nothing is kept except the slide
pictures, in the Brain's dev-files folder.</p>

<form id="slides"><strong>Slides</strong><input type="file" name="file" accept=".pptx,.pdf" required>
<button>Split into sections</button></form>
<form id="script"><strong>Script</strong><input type="file" name="file" accept=".docx,.txt,.md,.pdf" required>
<button>Split into sections</button></form>

<p id="status" class="muted"></p>
<div id="out"></div>

<script>
const out = document.getElementById('out');
const status = document.getElementById('status');
const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

for (const kind of ['slides', 'script']) {
  const form = document.getElementById(kind);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    out.innerHTML = '';
    status.textContent = 'Reading the file…';
    const started = performance.now();
    try {
      const response = await fetch(`/v1/dev/documents/${kind}`, { method: 'POST', body: new FormData(form) });
      const data = await response.json();
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      if (!response.ok) {
        status.textContent = '';
        out.innerHTML = `<div class="error">${esc(data.errors?.file?.[0] ?? data.message)}</div>`;
        return;
      }
      status.textContent = `${data.sections.length} sections in ${seconds} s · split by ${data.ai ? 'the AI' : 'rules (AI off or failing)'}`;
      out.innerHTML = data.warnings.map((w) => `<div class="warn">${esc(w.message)}</div>`).join('') +
        (kind === 'slides' ? slidesHtml(data) : scriptHtml(data));
    } catch (error) {
      status.textContent = '';
      out.innerHTML = `<div class="error">Couldn't reach the Brain: ${esc(error.message)}</div>`;
    } finally {
      button.disabled = false;
    }
  });
}

function slidesHtml(data) {
  return data.sections.map((section) => {
    const slides = data.slides.filter((s) => s.number >= section.first_slide && s.number <= section.last_slide);
    return `<div class="section"><h2>${esc(section.title)} <span class="muted">· slides ${section.first_slide}–${section.last_slide}</span></h2>
      <div class="slides">${slides.map((s) => `<figure>${s.image_url ? `<img src="${s.image_url}" alt="">` : '<div class="muted">(no picture)</div>'}
      <figcaption>${s.number}. ${esc(s.title || '(no title)')}</figcaption></figure>`).join('')}</div></div>`;
  }).join('');
}

function scriptHtml(data) {
  return `<p class="muted">${data.words} words</p>` + data.sections.map((section) =>
    `<div class="section"><h2>${esc(section.title)}</h2><div class="script">${esc(section.script)}</div>
     <strong>Key points</strong><ul>${section.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>`).join('');
}
</script>
</body>
</html>
"""