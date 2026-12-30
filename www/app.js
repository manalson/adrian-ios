'use strict';

(function () {
  const WALLPAPERS = {
    light: {
      adrian: './assets/aero/adrian-water-garden.jpg',
      atlas:  './assets/aero/atlas-day-nature.jpg',
      hermes: './assets/aero/hermes-champagne-atrium.jpg',
      athena: './assets/aero/athena-glass-conservatory.jpg',
    },
    dark: {
      adrian: './assets/aero/adrian-water-garden-dark.jpg',
      atlas:  './assets/aero/atlas-night-nature.jpg',
      hermes: './assets/aero/hermes-champagne-atrium-dark.jpg',
      athena: './assets/aero/athena-glass-conservatory-dark.jpg',
    },
  };

  const MODEL_GROUPS = [
    {
      group: 'Auto',
      items: [
        { id: 'auto', label: 'All', pill: 'Auto', tip: 'Smart routing across OpenAI & Gemini per task & world', auto: true },
        { id: 'auto-openai', label: 'OpenAI', pill: 'OpenAI Auto', tip: 'Automatically chooses Astra 6.3, Sol 6.2, Terra 6.1, or Luna 6 + effort', auto: true },
        { id: 'auto-gemini', label: 'Gemini', pill: 'Gemini Auto', tip: 'Automatically chooses Carbon, Neon, Helium, or Hydrogen + effort', auto: true },
      ],
    },
    {
      group: 'Gemini',
      items: [
        { id: 'gemini-neon', label: 'Neon', pill: 'Neon', tip: 'Gemini Neon · Fast multimodal flagship', efforts: ['low', 'medium', 'high', 'xhigh'] },
        { id: 'gemini-carbon', label: 'Carbon', pill: 'Carbon', tip: 'Gemini Carbon · Deep architecture & reasoning', efforts: ['low', 'medium', 'high'] },
        { id: 'gemini-helium', label: 'Helium', pill: 'Helium', tip: 'Gemini Helium · Balanced daily work', efforts: ['low', 'medium', 'high', 'xhigh'] },
        { id: 'gemini-hydrogen', label: 'Hydrogen', pill: 'Hydrogen', tip: 'Gemini Hydrogen · Quick lightweight turns', efforts: ['low', 'medium', 'high', 'xhigh'] },
      ],
    },
    {
      group: 'OpenAI',
      items: [
        { id: 'gpt-6.3-astra', label: 'Astra 6.3', pill: 'Astra 6.3', tip: 'OpenAI Astra 6.3 · Frontier engineering & proofs', efforts: ['low', 'medium', 'high', 'xhigh'] },
        { id: 'codex', label: 'Sol 6.2', pill: 'Sol 6.2', tip: 'OpenAI Sol 6.2 · Balanced reasoning & code', efforts: ['low', 'medium', 'high', 'xhigh'] },
        { id: 'gpt-6.1-terra', label: 'Terra 6.1', pill: 'Terra 6.1', tip: 'OpenAI Terra 6.1 · Visual & analytical critique', efforts: ['low', 'medium', 'high', 'xhigh'] },
        { id: 'gpt-6-luna', label: 'Luna 6', pill: 'Luna 6', tip: 'OpenAI Luna 6 · Fast everyday responses', efforts: ['low', 'medium', 'high'] },
      ],
    },
    {
      group: 'Claude',
      items: [
        { id: 'claude-opus', label: 'Opus', pill: 'Opus', tip: 'Claude Opus · Maximum depth & prose', efforts: ['low', 'medium', 'high'] },
        { id: 'claude', label: 'Sonnet', pill: 'Sonnet', tip: 'Claude Sonnet · Fast balanced coding & writing', efforts: ['low', 'medium', 'high'] },
      ],
    },
  ];

  const MODELS = {};
  for (const g of MODEL_GROUPS) {
    for (const item of g.items) MODELS[item.id] = item;
  }

  const EFFORTS = {
    low:    { short: 'Low',   hint: 'Fastest concise response' },
    medium: { short: 'Med',   hint: 'Balanced speed & thoroughness' },
    high:   { short: 'High',  hint: 'Deep multi-step reasoning' },
    xhigh:  { short: 'XHigh', hint: 'Extended careful analysis' },
  };

  const PAPER_MODES = ['dots', 'grid', 'lined', 'blank'];
  const PAPER_LABELS = { dots: 'Dots', grid: 'Grid', lined: 'Lined', blank: 'Blank' };

  function migrateModelId(raw) {
    const s = String(raw || 'auto').trim().toLowerCase();
    if (MODELS[s]) return s;
    if (s === 'gpt' || s === 'sol') return 'codex';
    if (s === 'gemini') return 'gemini-helium';
    return 'auto';
  }

  const WORLD_NAMES = { adrian: 'Adrian', atlas: 'Atlas', hermes: 'Hermes', athena: 'Athena' };
  const WORLD_SVGS = {
    adrian: '<svg viewBox="0 0 32 32" width="13" height="13" fill="none"><path d="M7.6 21.5A10.2 10.2 0 1 1 25 11.6A8.8 8.8 0 1 0 10 20.3A10.2 10.2 0 0 1 7.6 21.5Z" fill="currentColor"/></svg>',
    atlas:  '<svg viewBox="0 0 32 26" width="13" height="11" fill="none"><path d="M3.2 21.5L13.8 4.8L22.2 21.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.2 21.5L21.4 11.2L28.6 21.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/></svg>',
    hermes: '<svg viewBox="0 0 32 26" width="13" height="11" fill="none"><path d="M3 19.5C9.5 18.6 16.2 13.4 28.2 4.2C24.5 11.4 19.4 15.8 11.8 18.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.2 21.4C12.8 20.6 18.8 17.2 25.4 11.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    athena: '<svg viewBox="0 0 32 30" width="13" height="12" fill="none"><path d="M9.2 12.2C9.2 7.8 12.1 5.2 16 5.2s6.8 2.6 6.8 7c0 5.4-2.8 10.6-6.8 12.8-4-2.2-6.8-7.4-6.8-12.8Z" stroke="currentColor" stroke-width="1.9"/><circle cx="13.1" cy="11.4" r="1.8" fill="currentColor"/><circle cx="18.9" cy="11.4" r="1.8" fill="currentColor"/></svg>',
  };

  const AGENT_COLORS_DARK  = { adrian: '#60a5fa', atlas: '#2dd4bf', hermes: '#f59e0b', athena: '#a78bfa' };
  const AGENT_COLORS_LIGHT = { adrian: '#0284c7', atlas: '#0f766e', hermes: '#c26a08', athena: '#6d28d9' };

  const store = {
    load() {
      try { return JSON.parse(localStorage.getItem('adrian_ios_state') || '{}'); } catch { return {}; }
    },
    save(patch) {
      const next = { ...this.load(), ...patch };
      try { localStorage.setItem('adrian_ios_state', JSON.stringify(next)); } catch {}
      return next;
    },
  };

  const saved = store.load();
  let world = WORLD_NAMES[saved.world] ? saved.world : 'adrian';
  let mode = saved.mode === 'dark' ? 'dark' : 'light';
  let selectedModel = migrateModelId(saved.model);
  let selectedEffort = EFFORTS[saved.effort] ? saved.effort : 'medium';
  let paperMode = PAPER_MODES.includes(saved.paper) ? saved.paper : 'dots';
  let athenaPane = 'chat'; // 'chat' | 'canvas' (used on < 820px portrait / phone)
  let drawerTab = 'chats'; // 'chats' | 'vault'
  let drawerQuery = '';
  let vaultFiles = [];
  let vaultLoading = false;
  let openVaultNote = null; // { path, content, basename }

  let bridgeUrl = saved.bridgeUrl || '';
  let bridgeToken = saved.bridgeToken || '';

  try {
    const loc = window.location;
    if (/^https?:$/i.test(loc.protocol) && loc.host && !bridgeUrl) {
      bridgeUrl = `${loc.protocol}//${loc.host}`;
    }
    const qTok = new URLSearchParams(loc.search || '').get('token');
    if (qTok && qTok.trim().length >= 8) {
      bridgeToken = qTok.trim();
    }
  } catch {}

  let bridgeConnected = Boolean(saved.bridgeConnected && bridgeUrl && bridgeToken);
  let chats = Array.isArray(saved.chats) ? saved.chats : [];
  let activeChat = null;
  let attachment = null;
  let sending = false;
  let activeAbort = null;
  let activeRouteLabel = '';

  const $ = id => document.getElementById(id);
  const bgLayer = $('bgLayer');
  const orbStage = $('orbStage');
  const orbCanvas = $('orbCanvas');
  const messagesEl = $('messages');
  const scrollBottomBtn = $('scrollBottomBtn');
  const draftInput = $('draftInput');
  const composerPill = $('composerPill');
  const sendBtn = $('sendBtn');
  const sendIcon = $('sendIcon');
  const attachChipRow = $('attachChipRow');
  const attachName = $('attachName');
  const chatsDrawer = $('chatsDrawer');
  const drawerBackdrop = $('drawerBackdrop');
  const drawerBody = $('drawerBody');
  const drawerSearchInput = $('drawerSearchInput');
  const modeIcon = $('modeIcon');
  const connDot = $('connDot');
  const modelBtn = $('modelBtn');
  const modelSpark = $('modelSpark');
  const modelLabel = $('modelLabel');
  const modelPopover = $('modelPopover');
  const modelGroupsEl = $('modelGroups');
  const modelCueEl = $('modelCue');
  const effortSectionEl = $('effortSection');
  const effortHintEl = $('effortHint');
  const effortSegEl = $('effortSeg');
  const settingsModal = $('settingsModal');
  const bridgeUrlInput = $('bridgeUrlInput');
  const bridgeTokenInput = $('bridgeTokenInput');
  const toggleTokenVis = $('toggleTokenVis');
  const bridgeStatus = $('bridgeStatus');
  const bridgeStatusText = $('bridgeStatusText');
  const noteModal = $('noteModal');
  const noteModalPath = $('noteModalPath');
  const noteModalTitle = $('noteModalTitle');
  const noteModalBody = $('noteModalBody');
  const attachVaultNoteBtn = $('attachVaultNoteBtn');
  const sketchLightbox = $('sketchLightbox');
  const lightboxImg = $('lightboxImg');
  const sketchCountBadge = $('sketchCountBadge');
  const skPaperBtn = $('skPaperBtn');
  const skZoomMeta = $('skZoomMeta');
  const skResetViewBtn = $('skResetViewBtn');
  const skRedoBtn = $('skRedo');

  // --- Instantiate REAL LuminousOrb ---
  const orb = new window.LuminousOrb(orbCanvas, { world, mode });

  orbCanvas.addEventListener('pointerdown', () => { orb.triggerBurst(); });
  orbStage.addEventListener('pointermove', e => {
    const r = orbCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    orb.setPointer(nx, ny);
  });
  orbStage.addEventListener('pointerleave', () => orb.setPointer(0, 0));

  // --- Smart Client-Side Auto Route Preview ---
  function previewAutoRoute(selection, text, hasSketch, hasAttach, prevModel) {
    const msg = String(text || '');
    const pm = String(prevModel || '').toLowerCase();
    const prevOpenAI = /gpt|codex|sol|astra|terra|luna/.test(pm);
    const prevGemini = /gemini|neon|carbon|helium|hydrogen/.test(pm);
    const deep = msg.length > 1100 || /\b(debug|architecture|refactor|derive|derivation|diagnose|prove|proof|implement|investigate|first principles|step-by-step)\b/i.test(msg);
    const medium = deep || hasSketch || hasAttach || world === 'atlas' || world === 'athena' || world === 'hermes' ||
      msg.length > 260 || /\b(compare|research|review|calculate|verify|analyze|explain|quiz|summarize|plan|deal|quote)\b/i.test(msg);

    const openaiPick = hasSketch
      ? { id: 'gpt-6.1-terra', effort: deep ? 'high' : 'medium' }
      : deep
        ? { id: 'gpt-6.3-astra', effort: 'high' }
        : medium
          ? { id: 'codex', effort: 'medium' }
          : { id: 'gpt-6-luna', effort: 'low' };

    const geminiPick = hasSketch
      ? { id: 'gemini-neon', effort: deep ? 'high' : 'medium' }
      : deep
        ? { id: 'gemini-carbon', effort: 'high' }
        : medium
          ? { id: world === 'athena' ? 'gemini-neon' : 'gemini-helium', effort: 'medium' }
          : { id: 'gemini-hydrogen', effort: 'low' };

    let pick = openaiPick;
    if (selection === 'auto-gemini') {
      pick = geminiPick;
    } else if (selection === 'auto') {
      const preferGemini = !hasSketch && (prevGemini || (!prevOpenAI && (world === 'athena' || (!medium && msg.length < 90))));
      pick = preferGemini ? geminiPick : openaiPick;
    }
    const m = MODELS[pick.id] || { label: pick.id };
    const eff = EFFORTS[pick.effort]?.short || 'Med';
    return { id: pick.id, effort: pick.effort, label: `Auto · ${m.label} · ${eff}` };
  }

  function formatDirectBadge(modelId, effort) {
    const m = MODELS[modelId] || { pill: modelId, label: modelId };
    if (m.auto) return m.pill;
    const allowed = Array.isArray(m.efforts) ? m.efforts : ['low', 'medium', 'high'];
    const effKey = allowed.includes(effort) ? effort : allowed[allowed.length - 1];
    return `${m.pill} · ${EFFORTS[effKey]?.short || 'Med'}`;
  }

  async function copyTextToClipboard(text, btn, defaultLabel = 'Copy') {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
    }
    if (btn) {
      btn.textContent = 'Copied ✓';
      setTimeout(() => { btn.textContent = defaultLabel; }, 1400);
    }
  }

  // --- Safe, Clean Markdown + Math + Code Cards + Tables Renderer ---
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const LATEX_SYMBOLS = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ',
    lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', omega: 'ω',
    Delta: 'Δ', Gamma: 'Γ', Lambda: 'Λ', Omega: 'Ω', Phi: 'Φ', Pi: 'Π', Sigma: 'Σ', Theta: 'Θ',
    cdot: '·', times: '×', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥',
    ne: '≠', neq: '≠', approx: '≈', equiv: '≡', infty: '∞', partial: '∂', nabla: '∇',
    int: '∫', sum: '∑', prod: '∏', sqrt: '√', to: '→', rightarrow: '→', Rightarrow: '⇒',
  };

  function formatMathHtml(raw, preEscaped = false) {
    let s = preEscaped ? raw.trim() : escapeHtml(raw.trim());
    s = s.replace(/\\dot\{([^{}]+)\}/g, '$1&#775;');
    s = s.replace(/\\ddot\{([^{}]+)\}/g, '$1&#776;');
    s = s.replace(/\\vec\{([^{}]+)\}/g, '$1&#8407;');
    s = s.replace(/\\hat\{([^{}]+)\}/g, '$1&#770;');
    s = s.replace(/\\bar\{([^{}]+)\}/g, '$1&#772;');
    s = s.replace(/\\text\{([^{}]+)\}/g, '<span style="font-style:normal">$1</span>');
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)');
    s = s.replace(/\\([a-zA-Z]+)/g, (full, cmd) => LATEX_SYMBOLS[cmd] || cmd);
    s = s.replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>');
    s = s.replace(/_([a-zA-Z0-9])/g, '<sub>$1</sub>');
    s = s.replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>');
    s = s.replace(/\^([a-zA-Z0-9+-])/g, '<sup>$1</sup>');
    s = s.replace(/\s-\s/g, ' &minus; ');
    return s;
  }

  function renderInline(str) {
    let s = escapeHtml(str);
    s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    s = s.replace(/\$([^$\n]+)\$/g, (_, m) => `<span class="md-math">${formatMathHtml(m, true)}</span>`);
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return s;
  }

  function renderMarkdown(md) {
    const src = String(md || '').replace(/\r\n/g, '\n');
    const blocks = [];
    let withTokens = src.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
      const idx = blocks.length;
      const cleanCode = code.replace(/\n$/, '');
      const langLabel = (lang || 'code').toUpperCase();
      blocks.push(
        `<div class="code-card">` +
        `<div class="code-card-head"><span>${escapeHtml(langLabel)}</span><button type="button" class="code-copy-btn">Copy</button></div>` +
        `<pre><code>${escapeHtml(cleanCode)}</code></pre>` +
        `</div>`
      );
      return `\u0000BLK${idx}\u0000`;
    });
    withTokens = withTokens.replace(/\$\$([\s\S]+?)\$\$/g, (_, math) => {
      const idx = blocks.length;
      blocks.push(`<div class="md-math-block">${formatMathHtml(math)}</div>`);
      return `\u0000BLK${idx}\u0000`;
    });

    const lines = withTokens.split('\n');
    const out = [];
    let listType = null;
    let para = [];

    const flushPara = () => {
      if (!para.length) return;
      out.push(`<p>${para.map(renderInline).join('<br>')}</p>`);
      para = [];
    };
    const closeList = () => {
      if (!listType) return;
      out.push(listType === 'ul' ? '</ul>' : '</ol>');
      listType = null;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      const blkMatch = trimmed.match(/^\u0000BLK(\d+)\u0000$/);
      if (blkMatch) {
        flushPara(); closeList();
        out.push(blocks[Number(blkMatch[1])]);
        continue;
      }
      if (!trimmed) {
        flushPara(); closeList();
        continue;
      }
      if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) {
        flushPara(); closeList();
        out.push('<hr>');
        continue;
      }
      if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
        flushPara(); closeList();
        const splitRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        const headers = splitRow(trimmed);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().includes('|')) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        i--;
        out.push(
          `<table><thead><tr>${headers.map(h => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>` +
          `<tbody>${rows.map(r => `<tr>${headers.map((_, ci) => `<td>${renderInline(r[ci] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`
        );
        continue;
      }
      const bqMatch = trimmed.match(/^>\s*(.+)$/);
      if (bqMatch) {
        flushPara(); closeList();
        out.push(`<blockquote>${renderInline(bqMatch[1])}</blockquote>`);
        continue;
      }
      const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        flushPara(); closeList();
        const lvl = hMatch[1].length;
        out.push(`<h${lvl}>${renderInline(hMatch[2])}</h${lvl}>`);
        continue;
      }
      const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
      if (ulMatch) {
        flushPara();
        if (listType !== 'ul') { closeList(); out.push('<ul>'); listType = 'ul'; }
        out.push(`<li>${renderInline(ulMatch[1])}</li>`);
        continue;
      }
      const olMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
      if (olMatch) {
        flushPara();
        if (listType !== 'ol') { closeList(); out.push('<ol>'); listType = 'ol'; }
        out.push(`<li>${renderInline(olMatch[1])}</li>`);
        continue;
      }
      closeList();
      para.push(line);
    }
    flushPara();
    closeList();
    return out.join('');
  }

  function wireCodeCopyButtons(rootEl) {
    for (const btn of rootEl.querySelectorAll('.code-copy-btn')) {
      btn.addEventListener('click', () => {
        const codeEl = btn.closest('.code-card')?.querySelector('code');
        if (codeEl) copyTextToClipboard(codeEl.textContent || '', btn, 'Copy');
      });
    }
  }

  function syncConnectionIndicator(state, message) {
    connDot.classList.remove('is-connected', 'is-preview', 'is-testing');
    bridgeStatus.classList.remove('is-connected', 'is-preview');
    if (state === 'connected') {
      connDot.classList.add('is-connected');
      connDot.title = 'Connected to PC';
      bridgeStatus.classList.add('is-connected');
      bridgeStatusText.textContent = message || 'Connected to your PC.';
    } else if (state === 'testing') {
      connDot.classList.add('is-testing');
      connDot.title = 'Testing PC connection…';
      bridgeStatus.classList.add('is-preview');
      bridgeStatusText.textContent = message || 'Testing connection…';
    } else {
      connDot.classList.add('is-preview');
      connDot.title = 'Local preview mode';
      bridgeStatus.classList.add('is-preview');
      bridgeStatusText.textContent = message || 'Local preview mode — connect your PC to sync live.';
    }
  }

  // --- Render & Sync Grouped Model & Effort Studio Popover ---
  function renderModelStudio() {
    const activeMeta = MODELS[selectedModel] || MODELS.auto;
    const isAuto = Boolean(activeMeta.auto);

    if (!isAuto && Array.isArray(activeMeta.efforts) && !activeMeta.efforts.includes(selectedEffort)) {
      selectedEffort = activeMeta.efforts[activeMeta.efforts.length - 1];
    }

    modelSpark.hidden = !isAuto;
    modelLabel.textContent = isAuto ? activeMeta.pill : formatDirectBadge(selectedModel, selectedEffort);
    modelCueEl.textContent = activeMeta.tip || activeMeta.label;

    modelGroupsEl.replaceChildren();
    for (const grp of MODEL_GROUPS) {
      const row = document.createElement('div');
      row.className = 'model-row';

      const lbl = document.createElement('span');
      lbl.className = 'model-group-label';
      lbl.textContent = grp.group;
      row.appendChild(lbl);

      const pills = document.createElement('div');
      pills.className = 'model-pills';
      for (const item of grp.items) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'model-pill-opt' + (item.id === selectedModel ? ' is-selected' : '');
        btn.textContent = item.label;
        btn.title = item.tip;
        btn.setAttribute('aria-pressed', item.id === selectedModel ? 'true' : 'false');
        btn.addEventListener('pointerenter', () => { modelCueEl.textContent = item.tip; });
        btn.addEventListener('pointerleave', () => { modelCueEl.textContent = (MODELS[selectedModel] || MODELS.auto).tip; });
        btn.addEventListener('click', e => {
          e.stopPropagation();
          selectedModel = item.id;
          renderModelStudio();
          if (item.auto) closeModelPopover();
        });
        pills.appendChild(btn);
      }
      row.appendChild(pills);
      modelGroupsEl.appendChild(row);
    }

    effortSectionEl.hidden = isAuto;
    if (!isAuto) {
      const allowed = Array.isArray(activeMeta.efforts) ? activeMeta.efforts : ['low', 'medium', 'high'];
      effortHintEl.textContent = EFFORTS[selectedEffort]?.hint || '';
      for (const btn of effortSegEl.querySelectorAll('.effort-btn')) {
        const eff = btn.dataset.effort;
        const ok = allowed.includes(eff);
        const active = eff === selectedEffort;
        btn.disabled = !ok;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-checked', active ? 'true' : 'false');
      }
    }

    store.save({ model: selectedModel, effort: selectedEffort });
  }

  for (const btn of effortSegEl.querySelectorAll('.effort-btn')) {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (btn.disabled) return;
      selectedEffort = btn.dataset.effort;
      renderModelStudio();
    });
  }

  function openModelPopover() {
    renderModelStudio();
    modelPopover.hidden = false;
    modelBtn.setAttribute('aria-expanded', 'true');
    composerPill.classList.add('is-picker-open');
  }
  function closeModelPopover() {
    modelPopover.hidden = true;
    modelBtn.setAttribute('aria-expanded', 'false');
    composerPill.classList.remove('is-picker-open');
  }

  function setAthenaPane(pane) {
    athenaPane = pane === 'canvas' ? 'canvas' : 'chat';
    document.body.dataset.athenaPane = athenaPane;
    for (const b of document.querySelectorAll('.athena-pane-btn')) {
      const active = b.dataset.athenaPane === athenaPane;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    if (athenaPane === 'canvas') {
      setTimeout(resizeSketch, 40);
    }
  }

  for (const b of document.querySelectorAll('.athena-pane-btn')) {
    b.addEventListener('click', () => setAthenaPane(b.dataset.athenaPane));
  }

  function updateModeIcon() {
    if (mode === 'dark') {
      modeIcon.innerHTML = '<circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />';
    } else {
      modeIcon.innerHTML = '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />';
    }
    for (const b of document.querySelectorAll('.drawer-mode-btn')) {
      const active = b.dataset.setMode === mode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', active ? 'true' : 'false');
    }
  }

  function syncTheme(animateStage = false) {
    document.body.dataset.world = world;
    document.body.dataset.mode = mode;
    document.body.dataset.paper = paperMode;
    document.body.dataset.athenaPane = athenaPane;
    document.body.dataset.conversing = activeChat && activeChat.messages.length ? 'true' : 'false';
    document.body.dataset.sending = sending ? 'true' : 'false';
    skPaperBtn.textContent = PAPER_LABELS[paperMode] || 'Dots';
    const wp = (WALLPAPERS[mode] || WALLPAPERS.light)[world] || WALLPAPERS.light.adrian;
    bgLayer.style.backgroundImage = `url("${wp}")`;
    for (const b of document.querySelectorAll('.agent-tab')) {
      b.classList.toggle('is-active', b.dataset.world === world);
    }
    draftInput.placeholder = world === 'athena'
      ? 'Ask Athena about a step…'
      : world === 'atlas'
        ? 'Check assumptions or engineering design…'
        : world === 'hermes'
          ? 'Which deals or leads need attention?'
          : 'What needs my attention today?';
    updateModeIcon();
    orb.setTheme(world, mode);
    orb.setActivity(sending ? 'thinking' : (draftInput.value.trim() ? 'typing' : 'idle'));
    if (animateStage && orbStage) {
      orbStage.style.animation = 'none';
      void orbStage.offsetWidth;
      orbStage.style.animation = '';
    }
    store.save({ world, mode, paper: paperMode });
    redrawSketch();
    renderDrawer();
  }

  function syncComposer() {
    const has = Boolean(draftInput.value.trim() || attachment);
    composerPill.classList.toggle('has-content', has);
    if (sending) {
      sendBtn.disabled = false;
      sendBtn.classList.add('is-stopping');
      sendBtn.title = 'Stop generating';
      sendBtn.setAttribute('aria-label', 'Stop generating');
      sendIcon.innerHTML = '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none" />';
    } else {
      sendBtn.disabled = !has;
      sendBtn.classList.remove('is-stopping');
      sendBtn.title = 'Send';
      sendBtn.setAttribute('aria-label', 'Send');
      sendIcon.innerHTML = '<path d="M12 19V5M5 12l7-7 7 7" />';
    }
    attachChipRow.hidden = !attachment;
    if (attachment) attachName.textContent = attachment.name;
    if (!sending) orb.setActivity(has ? 'typing' : 'idle');
  }

  function syncScrollBottomBtn() {
    const gap = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight;
    scrollBottomBtn.hidden = gap < 90;
  }
  messagesEl.addEventListener('scroll', syncScrollBottomBtn);
  scrollBottomBtn.addEventListener('click', () => {
    messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });
  });

  function renderMessages() {
    messagesEl.innerHTML = '';
    const msgs = activeChat?.messages || [];
    const lastIdx = msgs.length - 1;

    msgs.forEach((m, idx) => {
      if (m.role === 'user' && m.sketchDataUrl) {
        const thumb = document.createElement('div');
        thumb.className = 'msg-sketch-thumb';
        thumb.title = 'Tap to inspect sketch';
        const img = document.createElement('img');
        img.src = m.sketchDataUrl;
        img.alt = 'Apple Pencil sketch';
        thumb.appendChild(img);
        thumb.addEventListener('click', () => {
          lightboxImg.src = m.sketchDataUrl;
          sketchLightbox.hidden = false;
        });
        messagesEl.appendChild(thumb);
      } else if (m.role === 'user' && m.attachmentName) {
        const pill = document.createElement('div');
        pill.className = 'msg-attach-pill';
        pill.innerHTML = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.8h6.8L18.5 8.5v11.7H7a1.5 1.5 0 0 1-1.5-1.5V5.3A1.5 1.5 0 0 1 7 3.8Z"/><path d="M13.8 3.8v4.7h4.7"/></svg><span>${escapeHtml(m.attachmentName)}</span>`;
        messagesEl.appendChild(pill);
      }

      const card = document.createElement('div');
      card.className = `msg ${m.role === 'user' ? 'is-user' : 'is-assistant'}`;
      if (m.role !== 'user') {
        const ag = m.agent || world;
        const badgeText = m.modelLabel || (m.model ? (MODELS[m.model]?.pill || m.model) : '');
        const isAutoBadge = Boolean(m.autoRouted || /^Auto\b/i.test(badgeText));
        const meta = document.createElement('div');
        meta.className = 'msg-meta';
        meta.innerHTML =
          `<span class="msg-world-badge">${WORLD_SVGS[ag] || WORLD_SVGS.adrian}</span>` +
          `<span>${WORLD_NAMES[ag] || 'Adrian'}</span>` +
          (badgeText ? `<span class="msg-model-tag${isAutoBadge ? ' is-auto' : ''}">${escapeHtml(badgeText)}</span>` : '');
        card.appendChild(meta);

        const body = document.createElement('div');
        body.className = 'md-body';
        body.innerHTML = renderMarkdown(m.text);
        wireCodeCopyButtons(body);
        card.appendChild(body);

        const acts = document.createElement('div');
        acts.className = 'msg-actions';
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'msg-act-btn';
        copyBtn.textContent = 'Copy';
        copyBtn.addEventListener('click', () => copyTextToClipboard(m.text || '', copyBtn, 'Copy'));
        acts.appendChild(copyBtn);

        if (idx === lastIdx && !sending && idx >= 1 && msgs[idx - 1]?.role === 'user') {
          const retryBtn = document.createElement('button');
          retryBtn.type = 'button';
          retryBtn.className = 'msg-act-btn';
          retryBtn.textContent = 'Retry';
          retryBtn.title = 'Re-run with current model selection';
          retryBtn.addEventListener('click', () => {
            const prevUser = msgs[idx - 1];
            activeChat.messages.splice(idx - 1, 2);
            sendMessage(prevUser.sketchDataUrl || null, prevUser.text || '');
          });
          acts.appendChild(retryBtn);
        }
        card.appendChild(acts);
      } else {
        card.textContent = m.text;
      }
      messagesEl.appendChild(card);
    });

    if (sending) {
      const card = document.createElement('div');
      card.className = 'msg is-assistant';
      const meta = document.createElement('div');
      meta.className = 'msg-meta';
      meta.innerHTML =
        `<span class="msg-world-badge">${WORLD_SVGS[world] || WORLD_SVGS.adrian}</span>` +
        `<span>${WORLD_NAMES[world] || 'Adrian'}</span>` +
        (activeRouteLabel ? `<span class="msg-model-tag is-auto">${escapeHtml(activeRouteLabel)}</span>` : '');
      card.appendChild(meta);

      const wrap = document.createElement('div');
      wrap.className = 'msg-thinking-wrap';
      const dots = document.createElement('div');
      dots.className = 'msg-thinking';
      dots.setAttribute('aria-label', 'Thinking');
      dots.innerHTML = '<span></span><span></span><span></span>';
      wrap.appendChild(dots);
      if (activeRouteLabel) {
        const hint = document.createElement('span');
        hint.className = 'msg-thinking-route';
        hint.textContent = `Routing via ${activeRouteLabel.replace(/^Auto · /, '')}…`;
        wrap.appendChild(hint);
      }
      card.appendChild(wrap);
      messagesEl.appendChild(card);
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
    syncScrollBottomBtn();
    syncTheme();
  }

  function renderAgentTitle(elNode, title, agents) {
    const pal = mode === 'light' ? AGENT_COLORS_LIGHT : AGENT_COLORS_DARK;
    elNode.textContent = '';
    if (agents.length <= 1) {
      elNode.textContent = title;
      elNode.style.color = pal[agents[0]] || '';
      return;
    }
    let idx = 0;
    for (const ch of title) {
      if (/\s/.test(ch)) {
        elNode.appendChild(document.createTextNode(ch));
      } else {
        const s = document.createElement('span');
        s.textContent = ch;
        s.style.color = pal[agents[idx % agents.length]];
        elNode.appendChild(s);
        idx++;
      }
    }
  }

  // --- Live Obsidian Vault Browser & Chats Drawer ---
  async function loadVaultIndex() {
    if (!bridgeUrl || !bridgeToken || vaultLoading) return;
    vaultLoading = true;
    renderDrawer();
    try {
      const r = await fetch(`${bridgeUrl.replace(/\/+$/, '')}/api/vault/list`, {
        headers: { Authorization: `Bearer ${bridgeToken}` },
      });
      if (r.ok) {
        const d = await r.json();
        const files = Array.isArray(d.files) ? d.files : [];
        const pinned = new Set(['Adrian/Now.md', 'Adrian/Start.md', 'Adrian/Memory/Working Agreement.md']);
        files.sort((a, b) => {
          const ap = pinned.has(a.path) ? 1 : 0;
          const bp = pinned.has(b.path) ? 1 : 0;
          if (ap !== bp) return bp - ap;
          return (b.mtime || 0) - (a.mtime || 0);
        });
        vaultFiles = files;
      }
    } catch {}
    vaultLoading = false;
    renderDrawer();
  }

  async function openNotePreview(fileMeta) {
    if (!bridgeUrl || !bridgeToken) return;
    noteModalPath.textContent = fileMeta.path;
    noteModalTitle.textContent = fileMeta.basename || fileMeta.path;
    noteModalBody.innerHTML = '<p style="opacity:0.7">Loading vault note…</p>';
    openVaultNote = null;
    noteModal.hidden = false;
    try {
      const r = await fetch(`${bridgeUrl.replace(/\/+$/, '')}/api/vault/read?path=${encodeURIComponent(fileMeta.path)}`, {
        headers: { Authorization: `Bearer ${bridgeToken}` },
      });
      const d = await r.json();
      if (r.ok && typeof d.content === 'string') {
        openVaultNote = { path: fileMeta.path, basename: fileMeta.basename || fileMeta.path, content: d.content };
        noteModalBody.innerHTML = renderMarkdown(d.content);
        wireCodeCopyButtons(noteModalBody);
      } else {
        noteModalBody.innerHTML = `<p>${escapeHtml(d.error || 'Could not read note.')}</p>`;
      }
    } catch {
      noteModalBody.innerHTML = '<p>Could not reach your PC to read this note.</p>';
    }
  }

  attachVaultNoteBtn.addEventListener('click', () => {
    if (!openVaultNote) return;
    attachment = {
      name: openVaultNote.path,
      text: openVaultNote.content.slice(0, 12000),
    };
    noteModal.hidden = true;
    closeDrawer();
    syncComposer();
    draftInput.focus();
  });
  $('closeNoteModal').addEventListener('click', () => { noteModal.hidden = true; });
  noteModal.addEventListener('click', e => { if (e.target === noteModal) noteModal.hidden = true; });

  $('closeLightbox').addEventListener('click', () => { sketchLightbox.hidden = true; });
  sketchLightbox.addEventListener('click', e => { if (e.target === sketchLightbox) sketchLightbox.hidden = true; });

  function renderDrawer() {
    drawerBody.innerHTML = '';
    const q = drawerQuery.trim().toLowerCase();

    for (const t of document.querySelectorAll('.drawer-tab')) {
      const active = t.dataset.drawerTab === drawerTab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    drawerSearchInput.placeholder = drawerTab === 'vault' ? 'Search Obsidian vault…' : 'Filter chats…';

    if (drawerTab === 'vault') {
      if (!bridgeUrl || !bridgeToken) {
        const empty = document.createElement('div');
        empty.style.fontSize = '13px';
        empty.style.opacity = '0.75';
        empty.style.padding = '8px 4px';
        empty.textContent = 'Connect your PC (gear icon in top right) to browse and attach live Obsidian vault notes.';
        drawerBody.appendChild(empty);
        return;
      }
      if (vaultLoading && !vaultFiles.length) {
        const loading = document.createElement('div');
        loading.style.fontSize = '13px';
        loading.style.opacity = '0.72';
        loading.style.padding = '8px 4px';
        loading.textContent = 'Loading vault notes from PC…';
        drawerBody.appendChild(loading);
        return;
      }
      const filtered = q
        ? vaultFiles.filter(f => f.path.toLowerCase().includes(q) || (f.basename || '').toLowerCase().includes(q))
        : vaultFiles;
      const sec = document.createElement('div');
      sec.className = 'drawer-section-title';
      sec.textContent = `Vault notes (${filtered.length})`;
      drawerBody.appendChild(sec);

      for (const f of filtered.slice(0, 80)) {
        const row = document.createElement('div');
        row.className = 'drawer-chat-row';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'drawer-chat-btn';

        const ico = document.createElement('span');
        ico.className = 'drawer-chat-ico';
        ico.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.8h6.8L18.5 8.5v11.7H7a1.5 1.5 0 0 1-1.5-1.5V5.3A1.5 1.5 0 0 1 7 3.8Z"/><path d="M13.8 3.8v4.7h4.7"/></svg>';
        b.appendChild(ico);

        const txtWrap = document.createElement('span');
        txtWrap.className = 'drawer-chat-text';
        const tSpan = document.createElement('span');
        tSpan.className = 'drawer-chat-title';
        tSpan.textContent = f.basename || f.path;
        const sub = document.createElement('span');
        sub.className = 'drawer-note-sub';
        sub.textContent = f.path;
        txtWrap.appendChild(tSpan);
        txtWrap.appendChild(sub);
        b.appendChild(txtWrap);

        b.addEventListener('click', () => openNotePreview(f));
        row.appendChild(b);
        drawerBody.appendChild(row);
      }
      return;
    }

    const filteredChats = q
      ? chats.filter(c => (c.title || '').toLowerCase().includes(q))
      : chats;
    const sec = document.createElement('div');
    sec.className = 'drawer-section-title';
    sec.textContent = `Recent chats (${filteredChats.length})`;
    drawerBody.appendChild(sec);
    if (!filteredChats.length) {
      const empty = document.createElement('div');
      empty.style.fontSize = '13px';
      empty.style.opacity = '0.68';
      empty.style.padding = '6px 4px';
      empty.textContent = q ? 'No matching chats.' : 'No chats yet. Start a conversation below.';
      drawerBody.appendChild(empty);
      return;
    }
    for (const c of filteredChats) {
      const row = document.createElement('div');
      row.className = 'drawer-chat-row' + (activeChat && activeChat.id === c.id ? ' is-active' : '');

      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'drawer-chat-btn';
      const primaryWorld = c.screen || (Array.isArray(c.agents) && c.agents[0]) || 'adrian';
      const ico = document.createElement('span');
      ico.className = 'drawer-chat-ico';
      ico.innerHTML = WORLD_SVGS[primaryWorld] || WORLD_SVGS.adrian;
      b.appendChild(ico);

      const txtWrap = document.createElement('span');
      txtWrap.className = 'drawer-chat-text';
      const titleSpan = document.createElement('span');
      titleSpan.className = 'drawer-chat-title';
      const agents = Array.isArray(c.agents) && c.agents.length ? c.agents : [primaryWorld];
      renderAgentTitle(titleSpan, c.title || 'Untitled chat', agents);
      txtWrap.appendChild(titleSpan);
      b.appendChild(txtWrap);

      b.addEventListener('click', () => {
        activeChat = c;
        if (c.screen && WORLD_NAMES[c.screen]) world = c.screen;
        if (world === 'athena') setAthenaPane('chat');
        closeDrawer();
        renderMessages();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'drawer-del-btn';
      del.title = 'Delete chat';
      del.setAttribute('aria-label', 'Delete chat');
      del.textContent = '×';
      del.addEventListener('click', e => {
        e.stopPropagation();
        chats = chats.filter(x => x.id !== c.id);
        if (activeChat && activeChat.id === c.id) activeChat = null;
        store.save({ chats: chats.slice(0, 100) });
        pushSharedChats();
        renderMessages();
      });

      row.appendChild(b);
      row.appendChild(del);
      drawerBody.appendChild(row);
    }
  }

  for (const tabBtn of document.querySelectorAll('.drawer-tab')) {
    tabBtn.addEventListener('click', () => {
      drawerTab = tabBtn.dataset.drawerTab === 'vault' ? 'vault' : 'chats';
      if (drawerTab === 'vault' && !vaultFiles.length) loadVaultIndex();
      renderDrawer();
    });
  }
  drawerSearchInput.addEventListener('input', () => {
    drawerQuery = drawerSearchInput.value;
    renderDrawer();
  });

  async function pullSharedChats() {
    if (!bridgeUrl || !bridgeToken) return;
    try {
      const r = await fetch(`${bridgeUrl.replace(/\/+$/, '')}/api/chats`, {
        headers: { Authorization: `Bearer ${bridgeToken}` },
      });
      if (!r.ok) return;
      const d = await r.json();
      if (!Array.isArray(d.chats) || !d.chats.length) return;
      const byId = new Map();
      for (const c of [...d.chats, ...chats]) {
        if (!c || !c.id) continue;
        const prev = byId.get(c.id);
        if (!prev || (c.updated || 0) >= (prev.updated || 0)) byId.set(c.id, c);
      }
      chats = [...byId.values()].sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 100);
      store.save({ chats });
      renderDrawer();
    } catch {}
  }

  async function pushSharedChats() {
    if (!bridgeUrl || !bridgeToken || !bridgeConnected) return;
    try {
      await fetch(`${bridgeUrl.replace(/\/+$/, '')}/api/chats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bridgeToken}`,
        },
        body: JSON.stringify({ chats: chats.slice(0, 100) }),
      });
    } catch {}
  }

  function openDrawer() {
    closeModelPopover();
    if (drawerTab === 'vault' && !vaultFiles.length) loadVaultIndex();
    chatsDrawer.classList.add('is-open');
    chatsDrawer.setAttribute('aria-hidden', 'false');
    drawerBackdrop.hidden = false;
  }
  function closeDrawer() {
    chatsDrawer.classList.remove('is-open');
    chatsDrawer.setAttribute('aria-hidden', 'true');
    drawerBackdrop.hidden = true;
  }

  // Zero-dependency PDF text extraction for iOS / iPadOS file attachments
  async function extractPdfText(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const latin = new TextDecoder('latin1').decode(bytes);
    const inflate = async raw => {
      if (typeof DecompressionStream !== 'function') return null;
      for (const alg of ['deflate', 'deflate-raw']) {
        try {
          const ds = new DecompressionStream(alg);
          const w = ds.writable.getWriter();
          w.write(raw);
          w.close();
          const out = await new Response(ds.readable).arrayBuffer();
          return new TextDecoder('latin1').decode(new Uint8Array(out));
        } catch {}
      }
      return null;
    };
    const pieces = [];
    let pos = 0;
    while (pos < latin.length) {
      const sIdx = latin.indexOf('stream', pos);
      if (sIdx < 0) break;
      const eIdx = latin.indexOf('endstream', sIdx + 6);
      if (eIdx < 0) break;
      let start = sIdx + 6;
      if (latin[start] === '\r' && latin[start + 1] === '\n') start += 2;
      else if (latin[start] === '\n' || latin[start] === '\r') start += 1;
      const hdr = latin.slice(Math.max(0, sIdx - 320), sIdx);
      let rawText = '';
      if (/\/FlateDecode\b/.test(hdr)) rawText = (await inflate(bytes.subarray(start, eIdx))) || '';
      else if (!/\/DCTDecode|\/JPXDecode/.test(hdr)) rawText = latin.slice(start, eIdx);
      for (const m of rawText.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g)) {
        pieces.push(m[1].replace(/\\([()\\])/g, '$1'));
      }
      pos = eIdx + 9;
      if (pieces.join(' ').length > 12000) break;
    }
    return pieces.join(' ').replace(/\s+/g, ' ').trim();
  }

  function stopSending() {
    if (!sending) return;
    try { activeAbort?.abort(); } catch {}
    activeAbort = null;
    sending = false;
    activeRouteLabel = '';
    syncComposer();
    renderMessages();
  }

  async function sendMessage(sketchDataUrl = null, presetText = null) {
    if (sending) return;
    const raw = (presetText !== null ? presetText : draftInput.value).trim();
    if (!raw && !attachment && !sketchDataUrl) return;
    closeModelPopover();
    if (world === 'athena' && athenaPane === 'canvas') {
      setAthenaPane('chat');
    }
    orb.triggerBurst();

    const text = raw || (sketchDataUrl ? 'Review my Apple Pencil sketch step-by-step.' : `Attached ${attachment.name}. Review and update my plan.`);

    if (!activeChat) {
      activeChat = {
        id: 'c_' + Date.now(),
        title: text.slice(0, 48),
        screen: world,
        agents: [world],
        messages: [],
        updated: Date.now(),
      };
      chats = [activeChat, ...chats];
    }
    if (!activeChat.agents.includes(world)) activeChat.agents.push(world);

    const prevAssistant = [...activeChat.messages].reverse().find(m => m.role !== 'user');
    const curAttach = attachment;
    const curModel = selectedModel;
    const curEffort = selectedEffort;
    const curMeta = MODELS[curModel] || MODELS.auto;
    const isAuto = Boolean(curMeta.auto);
    const autoPreview = isAuto
      ? previewAutoRoute(curModel, text, Boolean(sketchDataUrl), Boolean(curAttach), prevAssistant?.model || '')
      : null;

    activeRouteLabel = isAuto ? autoPreview.label : formatDirectBadge(curModel, curEffort);

    activeChat.messages.push({
      role: 'user',
      text,
      agent: world,
      attachmentName: curAttach?.name || (sketchDataUrl ? 'Athena_Sketch.png' : ''),
      sketchDataUrl: sketchDataUrl || '',
    });
    activeChat.updated = Date.now();
    draftInput.value = '';
    draftInput.style.height = 'auto';
    attachment = null;
    sending = true;
    const aborter = new AbortController();
    activeAbort = aborter;
    syncComposer();
    renderMessages();

    let replyText = '';
    let resolvedModel = autoPreview ? autoPreview.id : curModel;
    let resolvedLabel = activeRouteLabel;

    if (bridgeUrl && bridgeToken) {
      try {
        const res = await fetch(`${bridgeUrl.replace(/\/+$/, '')}/api/chat`, {
          method: 'POST',
          signal: aborter.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${bridgeToken}`,
          },
          body: JSON.stringify({
            world,
            model: curModel,
            effort: isAuto ? 'auto' : curEffort,
            message: text,
            history: activeChat.messages.slice(-10).map(({ role, text: mText, model }) => ({ role, text: mText, model })),
            attachmentName: curAttach?.name || '',
            attachmentText: curAttach?.text || '',
            sketchDataUrl: sketchDataUrl || '',
          }),
        });
        const data = await res.json();
        replyText = data.reply || data.error || 'No response from your PC.';
        if (data.model && data.model !== 'bridge-local') resolvedModel = data.model;
        if (data.label) resolvedLabel = data.label;
        if (res.ok) {
          bridgeConnected = true;
          store.save({ bridgeConnected: true });
          syncConnectionIndicator('connected', 'Connected to your PC.');
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        bridgeConnected = false;
        syncConnectionIndicator('preview', 'Could not reach your PC. Check Wi-Fi / Tailscale.');
        replyText = `**Could not reach your PC** (\`${bridgeUrl}\`).\n\n- Make sure your PC and device are on the same **Wi-Fi** (or **Tailscale**)\n- Confirm the **Adrian Bridge** is running on port \`47821\``;
      }
    } else {
      replyText = `### Preview Mode (${WORLD_NAMES[world] || 'Adrian'} · ${resolvedLabel})\n\nTap the **gear icon** in the top right and enter your **PC Address** and **8-character Secret Key** to sync live with your Obsidian vault.`;
    }

    if (activeAbort !== aborter) return;
    activeAbort = null;
    activeChat.messages.push({
      role: 'assistant',
      text: replyText,
      agent: world,
      model: resolvedModel,
      modelLabel: resolvedLabel,
      autoRouted: isAuto,
    });
    activeChat.updated = Date.now();
    // Keep stored localStorage slim by trimming older inline base64 sketches beyond the 12 most recent
    let sketchKept = 0;
    for (const c of chats) {
      for (let i = (c.messages?.length || 0) - 1; i >= 0; i--) {
        if (c.messages[i].sketchDataUrl) {
          sketchKept++;
          if (sketchKept > 12) delete c.messages[i].sketchDataUrl;
        }
      }
    }
    store.save({ chats: chats.slice(0, 100) });
    pushSharedChats();
    sending = false;
    activeRouteLabel = '';
    syncComposer();
    renderMessages();
  }

  // --- Athena Apple Pencil Infinite Canvas (Smooth Curves, Colors, Redo, Pinch Zoom & Pan) ---
  const skCanvas = $('sketchCanvas');
  const skCtx = skCanvas.getContext('2d');
  let skTool = 'pen';
  let skColorChoice = 'auto'; // 'auto' | hex
  let strokes = [];
  let redoStack = [];
  let curStroke = null;
  let cam = { x: 0, y: 0, zoom: 1 };
  const activeTouches = new Map();
  let pinchRef = null;

  function syncSketchBadges() {
    skRedoBtn.disabled = redoStack.length === 0;
    sketchCountBadge.hidden = strokes.length === 0;
    sketchCountBadge.textContent = String(strokes.length);
    const pct = Math.round(cam.zoom * 100);
    skZoomMeta.textContent = `${pct}%`;
    skResetViewBtn.hidden = pct === 100 && Math.abs(cam.x) < 2 && Math.abs(cam.y) < 2;
  }

  function screenToWorldPt(sx, sy) {
    return [(sx - cam.x) / cam.zoom, (sy - cam.y) / cam.zoom];
  }

  function resolveStrokeColor(st) {
    if (st.colorChoice === 'auto' || !st.colorChoice) {
      return mode === 'light' ? '#18142c' : '#f8fafc';
    }
    return st.colorChoice;
  }

  function resizeSketch() {
    const r = skCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const tw = Math.round(r.width * dpr);
    const th = Math.round(r.height * dpr);
    if (skCanvas.width !== tw || skCanvas.height !== th) {
      skCanvas.width = tw;
      skCanvas.height = th;
    }
    redrawSketch();
  }

  function drawStrokeList(ctx, widthCss, heightCss, dpr, withBg = false) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (withBg) {
      ctx.fillStyle = mode === 'light' ? '#fafaff' : '#0f101a';
      ctx.fillRect(0, 0, widthCss, heightCss);
    } else {
      ctx.clearRect(0, 0, widthCss, heightCss);
    }
    ctx.translate(cam.x, cam.y);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const st of strokes) {
      const pts = st.pts;
      if (!pts || !pts.length) continue;
      ctx.strokeStyle = resolveStrokeColor(st);
      ctx.lineWidth = st.width;
      ctx.globalAlpha = st.alpha ?? 1;
      ctx.globalCompositeOperation = st.erase && !withBg ? 'destination-out' : 'source-over';
      if (st.erase && withBg) {
        ctx.strokeStyle = mode === 'light' ? '#fafaff' : '#0f101a';
      }
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      if (pts.length === 1) {
        ctx.lineTo(pts[0][0] + 0.1, pts[0][1] + 0.1);
      } else if (pts.length === 2) {
        ctx.lineTo(pts[1][0], pts[1][1]);
      } else {
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
          const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
          ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last[0], last[1]);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function redrawSketch() {
    if (!skCanvas.width || !skCanvas.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    drawStrokeList(skCtx, skCanvas.width / dpr, skCanvas.height / dpr, dpr, false);
    syncSketchBadges();
  }

  function exportSketchDataUrl() {
    resizeSketch();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const off = document.createElement('canvas');
    off.width = skCanvas.width || 1200;
    off.height = skCanvas.height || 800;
    const octx = off.getContext('2d');
    drawStrokeList(octx, off.width / dpr, off.height / dpr, dpr, true);
    return off.toDataURL('image/png');
  }

  skCanvas.addEventListener('pointerdown', e => {
    resizeSketch();
    const r = skCanvas.getBoundingClientRect();
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;

    if (e.pointerType === 'touch') {
      activeTouches.set(e.pointerId, { x: sx, y: sy });
      if (activeTouches.size === 2) {
        curStroke = null;
        const [a, b] = [...activeTouches.values()];
        pinchRef = {
          dist: Math.hypot(b.x - a.x, b.y - a.y) || 1,
          midX: (a.x + b.x) * 0.5,
          midY: (a.y + b.y) * 0.5,
          camX: cam.x,
          camY: cam.y,
          zoom: cam.zoom,
        };
        return;
      }
      if (strokes.some(s => s.isPen)) return; // Palm rejection when Apple Pencil is active
    }

    const erase = skTool === 'eraser';
    const isHighlight = skTool === 'accent';
    const chosenColor = isHighlight && skColorChoice === 'auto' ? '#8b5cf6' : skColorChoice;
    curStroke = {
      colorChoice: chosenColor,
      alpha: isHighlight ? 0.38 : 1,
      width: erase ? 22 : (isHighlight ? 15 : (e.pointerType === 'pen' ? Math.max(1.8, (e.pressure || 0.5) * 4.4) : 2.6)),
      erase,
      isPen: e.pointerType === 'pen',
      pts: [screenToWorldPt(sx, sy)],
    };
    strokes.push(curStroke);
    redoStack = [];
    redrawSketch();
  });

  skCanvas.addEventListener('pointermove', e => {
    const r = skCanvas.getBoundingClientRect();
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;

    if (e.pointerType === 'touch' && activeTouches.has(e.pointerId)) {
      activeTouches.set(e.pointerId, { x: sx, y: sy });
      if (activeTouches.size === 2 && pinchRef) {
        const [a, b] = [...activeTouches.values()];
        const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const midX = (a.x + b.x) * 0.5;
        const midY = (a.y + b.y) * 0.5;
        const nextZoom = Math.max(0.5, Math.min(3.2, pinchRef.zoom * (dist / pinchRef.dist)));
        const wx = (pinchRef.midX - pinchRef.camX) / pinchRef.zoom;
        const wy = (pinchRef.midY - pinchRef.camY) / pinchRef.zoom;
        cam.zoom = nextZoom;
        cam.x = midX - wx * nextZoom;
        cam.y = midY - wy * nextZoom;
        redrawSketch();
        return;
      }
    }

    if (!curStroke) return;
    curStroke.pts.push(screenToWorldPt(sx, sy));
    redrawSketch();
  });

  function endPointer(e) {
    activeTouches.delete(e.pointerId);
    if (activeTouches.size < 2) pinchRef = null;
    curStroke = null;
  }
  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);

  skCanvas.addEventListener('wheel', e => {
    e.preventDefault();
    const r = skCanvas.getBoundingClientRect();
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    const nextZoom = Math.max(0.5, Math.min(3.2, cam.zoom * factor));
    const wx = (sx - cam.x) / cam.zoom;
    const wy = (sy - cam.y) / cam.zoom;
    cam.zoom = nextZoom;
    cam.x = sx - wx * nextZoom;
    cam.y = sy - wy * nextZoom;
    redrawSketch();
  }, { passive: false });

  window.addEventListener('resize', resizeSketch);

  for (const b of document.querySelectorAll('.sk-btn[data-tool]')) {
    b.addEventListener('click', () => {
      skTool = b.dataset.tool;
      for (const x of document.querySelectorAll('.sk-btn[data-tool]')) x.classList.toggle('is-active', x === b);
    });
  }
  for (const sw of document.querySelectorAll('.sk-swatch')) {
    sw.addEventListener('click', () => {
      skColorChoice = sw.dataset.color || 'auto';
      for (const x of document.querySelectorAll('.sk-swatch')) x.classList.toggle('is-active', x === sw);
      if (skTool === 'eraser') {
        skTool = 'pen';
        for (const x of document.querySelectorAll('.sk-btn[data-tool]')) x.classList.toggle('is-active', x.dataset.tool === 'pen');
      }
    });
  }
  skPaperBtn.addEventListener('click', () => {
    const nextIdx = (PAPER_MODES.indexOf(paperMode) + 1) % PAPER_MODES.length;
    paperMode = PAPER_MODES[nextIdx];
    syncTheme();
  });
  skResetViewBtn.addEventListener('click', () => {
    cam = { x: 0, y: 0, zoom: 1 };
    redrawSketch();
  });
  $('skUndo').addEventListener('click', () => {
    const popped = strokes.pop();
    if (popped) redoStack.push(popped);
    redrawSketch();
  });
  skRedoBtn.addEventListener('click', () => {
    const restored = redoStack.pop();
    if (restored) strokes.push(restored);
    redrawSketch();
  });
  $('skClear').addEventListener('click', () => {
    strokes = [];
    redoStack = [];
    redrawSketch();
  });
  $('skSend').addEventListener('click', () => {
    sendMessage(exportSketchDataUrl());
  });

  // Athena starter prompt buttons
  for (const pb of document.querySelectorAll('.athena-prompt-btn')) {
    pb.addEventListener('click', () => {
      sendMessage(null, pb.dataset.prompt || '');
    });
  }
  $('athenaNewBtn').addEventListener('click', () => {
    activeChat = null;
    renderMessages();
  });

  // --- Wire Controls ---
  for (const b of document.querySelectorAll('[data-world]')) {
    b.addEventListener('click', () => {
      const next = b.dataset.world;
      const changed = next !== world;
      world = next;
      closeModelPopover();
      syncTheme(changed);
      if (world === 'athena') setTimeout(resizeSketch, 60);
    });
  }
  $('brandBtn').addEventListener('click', () => {
    world = 'adrian';
    activeChat = null;
    closeModelPopover();
    renderMessages();
    orb.triggerBurst();
  });
  $('modeBtn').addEventListener('click', () => {
    mode = mode === 'light' ? 'dark' : 'light';
    syncTheme();
  });
  for (const mb of document.querySelectorAll('.drawer-mode-btn')) {
    mb.addEventListener('click', () => {
      mode = mb.dataset.setMode === 'dark' ? 'dark' : 'light';
      syncTheme();
    });
  }
  $('chatsBtn').addEventListener('click', openDrawer);
  drawerBackdrop.addEventListener('click', closeDrawer);
  $('newChatBtn').addEventListener('click', () => {
    activeChat = null;
    drawerTab = 'chats';
    closeDrawer();
    renderMessages();
  });

  modelBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (modelPopover.hidden) openModelPopover();
    else closeModelPopover();
  });
  document.addEventListener('click', e => {
    if (!modelPopover.hidden && !modelPopover.contains(e.target) && !modelBtn.contains(e.target)) {
      closeModelPopover();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModelPopover();
      if (!settingsModal.hidden) settingsModal.hidden = true;
      if (!noteModal.hidden) noteModal.hidden = true;
      if (!sketchLightbox.hidden) sketchLightbox.hidden = true;
      if (chatsDrawer.classList.contains('is-open')) closeDrawer();
    }
  });

  $('attachBtn').addEventListener('click', () => $('fileInput').click());
  $('fileInput').addEventListener('change', async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    let text = '';
    if (f.name.toLowerCase().endsWith('.pdf')) {
      text = await extractPdfText(await f.arrayBuffer());
    } else if ((f.type || '').startsWith('text/') || /\.(md|txt|json|csv|js|py|rs)$/i.test(f.name)) {
      text = await f.text();
    }
    attachment = { name: f.name, text: text.slice(0, 12000) };
    syncComposer();
  });
  $('attachClear').addEventListener('click', () => { attachment = null; syncComposer(); });

  draftInput.addEventListener('input', () => {
    draftInput.style.height = 'auto';
    draftInput.style.height = Math.min(120, draftInput.scrollHeight) + 'px';
    syncComposer();
  });
  draftInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
  sendBtn.addEventListener('click', () => {
    if (sending) stopSending();
    else sendMessage();
  });

  toggleTokenVis.addEventListener('click', () => {
    const hiddenNow = bridgeTokenInput.type === 'password';
    bridgeTokenInput.type = hiddenNow ? 'text' : 'password';
    toggleTokenVis.setAttribute('aria-label', hiddenNow ? 'Hide Secret Key' : 'Show Secret Key');
  });

  $('settingsBtn').addEventListener('click', () => {
    closeModelPopover();
    bridgeUrlInput.value = bridgeUrl;
    bridgeTokenInput.value = bridgeToken;
    settingsModal.hidden = false;
  });
  $('closeSettings').addEventListener('click', () => { settingsModal.hidden = true; });
  settingsModal.addEventListener('click', e => {
    if (e.target === settingsModal) settingsModal.hidden = true;
  });
  $('saveBridgeBtn').addEventListener('click', () => {
    bridgeUrl = bridgeUrlInput.value.trim().replace(/\/+$/, '');
    bridgeToken = bridgeTokenInput.value.trim();
    if (!bridgeUrl || !bridgeToken) {
      bridgeConnected = false;
      store.save({ bridgeUrl, bridgeToken, bridgeConnected: false });
      syncConnectionIndicator('preview', 'Cleared — running in local preview mode.');
    } else {
      store.save({ bridgeUrl, bridgeToken });
      syncConnectionIndicator(bridgeConnected ? 'connected' : 'preview', 'Saved! Tap Test Connection to verify.');
    }
  });
  $('testBridgeBtn').addEventListener('click', async () => {
    const u = bridgeUrlInput.value.trim().replace(/\/+$/, '');
    const t = bridgeTokenInput.value.trim();
    if (!u || !t) {
      syncConnectionIndicator('preview', 'Enter both PC Address and Secret Key first.');
      return;
    }
    syncConnectionIndicator('testing', 'Testing connection to your PC…');
    try {
      const r = await fetch(`${u}/api/health`, { headers: { Authorization: `Bearer ${t}` } });
      const d = await r.json();
      if (d.ok) {
        bridgeUrl = u;
        bridgeToken = t;
        bridgeConnected = true;
        store.save({ bridgeUrl, bridgeToken, bridgeConnected: true });
        syncConnectionIndicator('connected', 'Connected to your PC!');
        pullSharedChats();
        loadVaultIndex();
      } else {
        bridgeConnected = false;
        store.save({ bridgeConnected: false });
        syncConnectionIndicator('preview', d.error || 'Could not verify secret key.');
      }
    } catch {
      bridgeConnected = false;
      store.save({ bridgeConnected: false });
      syncConnectionIndicator('preview', 'Could not reach your PC. Check Wi-Fi / Tailscale and make sure Adrian is open.');
    }
  });

  // Verification hook for automated visual QA
  window.__adrianTest = {
    setState(opts = {}) {
      if (opts.world && WORLD_NAMES[opts.world]) world = opts.world;
      if (opts.mode) mode = opts.mode;
      if (opts.paper && PAPER_MODES.includes(opts.paper)) paperMode = opts.paper;
      if (opts.athenaPane) setAthenaPane(opts.athenaPane);
      if (opts.drawerTab) drawerTab = opts.drawerTab;
      if (opts.vaultFiles) vaultFiles = opts.vaultFiles;
      if (opts.effort && EFFORTS[opts.effort]) selectedEffort = opts.effort;
      if (opts.model && MODELS[migrateModelId(opts.model)]) {
        selectedModel = migrateModelId(opts.model);
      }
      if (opts.strokes) {
        strokes = opts.strokes;
      }
      renderModelStudio();
      if (opts.chat !== undefined) activeChat = opts.chat;
      if (opts.chats) chats = opts.chats;
      renderMessages();
      if (opts.openModel) openModelPopover();
      else closeModelPopover();
      if (opts.openDrawer) openDrawer();
      else closeDrawer();
      if (opts.openSettings) {
        bridgeUrlInput.value = bridgeUrl || 'http://192.168.1.106:47821';
        bridgeTokenInput.value = bridgeToken || 'PJST-D5ZF';
        settingsModal.hidden = false;
      } else {
        settingsModal.hidden = true;
      }
      if (opts.openNote) {
        openVaultNote = opts.openNote;
        noteModalPath.textContent = opts.openNote.path;
        noteModalTitle.textContent = opts.openNote.basename || opts.openNote.path;
        noteModalBody.innerHTML = renderMarkdown(opts.openNote.content || '');
        wireCodeCopyButtons(noteModalBody);
        noteModal.hidden = false;
      } else {
        noteModal.hidden = true;
      }
      if (world === 'athena') setTimeout(resizeSketch, 30);
    },
  };

  renderModelStudio();
  syncConnectionIndicator(
    bridgeConnected ? 'connected' : 'preview',
    bridgeConnected ? 'Connected to your PC.' : 'Local preview mode — connect your PC to sync live.'
  );
  syncTheme();
  syncComposer();
  if (bridgeUrl && bridgeToken) pullSharedChats();
})();
