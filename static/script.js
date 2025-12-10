const textEl = document.getElementById('text');
const btn = document.getElementById('analyze');
const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');

async function analyze() {
  const text = (textEl.value || '').trim();
  if (!text) return;
  btn.disabled = true;
  statusEl.textContent = 'Analyzing...';
  resultEl.style.display = 'none';
  try {
    const res = await fetch('/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    const data = await res.json();
    statusEl.textContent = '';
    btn.disabled = false;
    if (!res.ok) {
      resultEl.style.display = 'block';
      resultEl.innerHTML = `<div class="small">${data.error || 'Error'}</div>`;
      return;
    }
    const pred = data.prediction ?? '';
    const probs = Array.isArray(data.probabilities) ? data.probabilities : [];
    let html = '';
    html += `<div class="pred">${pred || 'No prediction'}</div>`;
    if (probs.length) {
      html += '<div class="probs">';
      for (const [label, p] of probs) {
        const pct = Math.round(p * 1000) / 10;
        html += `<div class="prob"><span>${label}</span><span>${pct}%</span></div>`;
      }
      html += '</div>';
    } else {
      html += '<div class="small">Probability breakdown unavailable.</div>';
    }
    html += '<div class="probs"><div style="font-weight:600;margin:8px 0 4px">Recommended Books</div><div id="booksBlock"><div class="small">Loading suggestions...</div></div></div>';
    resultEl.innerHTML = html;
    resultEl.style.display = 'block';

    try {
      const r = await fetch('/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emotion: pred, text })
      });
      const bj = await r.json();
      const items = Array.isArray(bj.items) ? bj.items : [];
      if (items.length) {
        let bhtml = '';
        for (const it of items) {
          const t = it.title || '';
          const a = (it.authors || []).join(', ');
          const d = it.description || '';
          const img = it.thumbnail || '';
          const link = it.infoLink || '#';
          bhtml += `<div class="prob" style="gap:12px;align-items:center">` +
                   (img ? `<img src="${img}" alt="${t}" style="width:40px;height:60px;object-fit:cover;border-radius:6px">` : '') +
                   `<div style="flex:1">` +
                   `<div style="font-weight:600">${t}</div>` +
                   `<div class="small">${a}</div>` +
                   `</div>` +
                   `<a href="${link}" target="_blank" rel="noopener" style="color:#3b82f6">Open</a>` +
                   `</div>`;
        }
        const block = document.getElementById('booksBlock');
        if (block) block.innerHTML = bhtml;
      } else {
        const block = document.getElementById('booksBlock');
        if (block) block.innerHTML = '<div class="small">No suggestions found.</div>';
      }
    } catch (e) {
      const block = document.getElementById('booksBlock');
      if (block) block.innerHTML = '<div class="small">Failed to load books.</div>';
    }
  } catch (e) {
    statusEl.textContent = '';
    btn.disabled = false;
    resultEl.style.display = 'block';
    resultEl.innerHTML = '<div class="small">Failed to reach server.</div>';
  }
}

btn.addEventListener('click', analyze);
textEl.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'enter') analyze();
});
