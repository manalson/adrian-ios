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

  const MODELS = {
    auto:   { label: 'Auto' },
    gpt:    { label: 'GPT / Sol' },
    gemini: { label: 'Gemini' },
    claude: { label: 'Claude' },
  };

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
  let world = saved.world || 'adrian';
  let mode = saved.mode || 'light';
  let selectedModel = MODELS[saved.model] ? saved.model : 'auto';
  let bridgeUrl = saved.bridgeUrl || '';
  let bridgeToken = saved.bridgeToken || '';
  let bridgeConnected = Boolean(saved.bridgeConnected && bridgeUrl && bridgeToken);
  let chats = Array.isArray(saved.chats) ? saved.chats : [];
  let activeChat = null;
  let attachment = null;
  let sending = false;

  const $ = id => document.getElementById(id);
  const bgLayer = $('bgLayer');
  const orbStage = $('orbStage');
  const orbCanvas = $('orbCanvas');
  const messagesEl = $('messages');
  const draftInput = $('draftInput');
  const composerPill = $('composerPill');
  const sendBtn = $('sendBtn');
  const attachChipRow = $('attachChipRow');
  const attachName = $('attachName');
  const chatsDrawer = $('chatsDrawer');
  const drawerBackdrop = $('drawerBackdrop');
  const drawerBody = $('drawerBody');
  const modeIcon = $('modeIcon');
  const connDot = $('connDot');
  const modelBtn = $('modelBtn');
  const modelLabel = $('modelLabel');
  const modelPopover = $('modelPopover');
  const settingsModal = $('settingsModal');
  const bridgeUrlInput = $('bridgeUrlInput');
  const bridgeTokenInput = $('bridgeTokenInput');
  const bridgeStatus = $('bridgeStatus');
  const bridgeStatusText = $('bridgeStatusText');

  // --- Instantiate REAL LuminousOrb ---
  const orb = new window.LuminousOrb(orbCanvas, { world, mode });

  orbCanvas.addEventListener('pointerdown', () => {
    orb.triggerBurst();
  });
  orbStage.addEventListener('pointermove', e => {
    const r = orbCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    orb.setPointer(nx, ny);
  });
  orbStage.addEventListener('pointerleave', () => orb.setPointer(0, 0));

  // --- Safe, Clean Markdown Renderer for Assistant Messages ---
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderInline(str) {
    let s = escapeHtml(str);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return s;
  }

  function renderMarkdown(md) {
    const src = String(md || '').replace(/\r\n/g, '\n');
    const codeBlocks = [];
    const withTokens = src.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, _lang, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
      return `\u0000CODE${idx}\u0000`;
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

    for (const line of lines) {
      const trimmed = line.trim();
      const codeMatch = trimmed.match(/^\u0000CODE(\d+)\u0000$/);
      if (codeMatch) {
        flushPara(); closeList();
        out.push(codeBlocks[Number(codeMatch[1])]);
        continue;
      }
      if (!trimmed) {
        flushPara(); closeList();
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

  function syncModelUI() {
    modelLabel.textContent = (MODELS[selectedModel] || MODELS.auto).label;
    for (const opt of modelPopover.querySelectorAll('.model-opt')) {
      const sel = opt.dataset.model === selectedModel;
      opt.classList.toggle('is-selected', sel);
      opt.setAttribute('aria-checked', sel ? 'true' : 'false');
    }
    store.save({ model: selectedModel });
  }

  function openModelPopover() {
    modelPopover.hidden = false;
    modelBtn.setAttribute('aria-expanded', 'true');
    composerPill.classList.add('is-picker-open');
  }
  function closeModelPopover() {
    modelPopover.hidden = true;
    modelBtn.setAttribute('aria-expanded', 'false');
    composerPill.classList.remove('is-picker-open');
  }

  function updateModeIcon() {
    if (mode === 'dark') {
      modeIcon.innerHTML = '<circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />';
    } else {
      modeIcon.innerHTML = '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />';
    }
  }

  function syncTheme(animateStage = false) {
    document.body.dataset.world = world;
    document.body.dataset.mode = mode;
    document.body.dataset.conversing = activeChat && activeChat.messages.length ? 'true' : 'false';
    document.body.dataset.sending = sending ? 'true' : 'false';
    const wp = (WALLPAPERS[mode] || WALLPAPERS.light)[world] || WALLPAPERS.light.adrian;
    bgLayer.style.backgroundImage = `url("${wp}")`;
    for (const b of document.querySelectorAll('.agent-tab')) {
      b.classList.toggle('is-active', b.dataset.world === world);
    }
    draftInput.placeholder = world === 'athena'
      ? 'Ask Athena about a step…'
      : world === 'atlas'
        ? 'Message Atlas…'
        : world === 'hermes'
          ? 'Message Hermes…'
          : 'What needs my attention today?';
    updateModeIcon();
    orb.setTheme(world, mode);
    orb.setActivity(sending ? 'thinking' : (draftInput.value.trim() ? 'typing' : 'idle'));
    if (animateStage && orbStage) {
      orbStage.style.animation = 'none';
      void orbStage.offsetWidth;
      orbStage.style.animation = '';
    }
    store.save({ world, mode });
    renderDrawer();
  }

  function syncComposer() {
    const has = Boolean(draftInput.value.trim() || attachment);
    composerPill.classList.toggle('has-content', has);
    sendBtn.disabled = sending || !has;
    attachChipRow.hidden = !attachment;
    if (attachment) attachName.textContent = attachment.name;
    if (!sending) orb.setActivity(has ? 'typing' : 'idle');
  }

  function renderMessages() {
    messagesEl.innerHTML = '';
    const msgs = activeChat?.messages || [];
    for (const m of msgs) {
      if (m.role === 'user' && m.attachmentName) {
        const pill = document.createElement('div');
        pill.className = 'msg-attach-pill';
        pill.innerHTML = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.8h6.8L18.5 8.5v11.7H7a1.5 1.5 0 0 1-1.5-1.5V5.3A1.5 1.5 0 0 1 7 3.8Z"/><path d="M13.8 3.8v4.7h4.7"/></svg><span>${escapeHtml(m.attachmentName)}</span>`;
        messagesEl.appendChild(pill);
      }

      const card = document.createElement('div');
      card.className = `msg ${m.role === 'user' ? 'is-user' : 'is-assistant'}`;
      if (m.role !== 'user') {
        const ag = m.agent || world;
        const meta = document.createElement('div');
        meta.className = 'msg-meta';
        meta.innerHTML = `<span class="msg-world-badge">${WORLD_SVGS[ag] || WORLD_SVGS.adrian}</span><span>${WORLD_NAMES[ag] || 'Adrian'}</span>${m.model && m.model !== 'auto' ? `<span class="msg-model-tag">${escapeHtml(MODELS[m.model]?.label || m.model)}</span>` : ''}`;
        card.appendChild(meta);

        const body = document.createElement('div');
        body.className = 'md-body';
        body.innerHTML = renderMarkdown(m.text);
        card.appendChild(body);
      } else {
        card.textContent = m.text;
      }
      messagesEl.appendChild(card);
    }

    if (sending) {
      const card = document.createElement('div');
      card.className = 'msg is-assistant';
      const meta = document.createElement('div');
      meta.className = 'msg-meta';
      meta.innerHTML = `<span class="msg-world-badge">${WORLD_SVGS[world] || WORLD_SVGS.adrian}</span><span>${WORLD_NAMES[world] || 'Adrian'}</span>`;
      card.appendChild(meta);
      const dots = document.createElement('div');
      dots.className = 'msg-thinking';
      dots.setAttribute('aria-label', 'Thinking');
      dots.innerHTML = '<span></span><span></span><span></span>';
      card.appendChild(dots);
      messagesEl.appendChild(card);
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
    syncTheme();
  }

  function renderAgentTitle(btn, title, agents) {
    const pal = mode === 'light' ? AGENT_COLORS_LIGHT : AGENT_COLORS_DARK;
    btn.textContent = '';
    if (agents.length <= 1) {
      btn.textContent = title;
      btn.style.color = pal[agents[0]] || '';
      return;
    }
    let idx = 0;
    for (const ch of title) {
      if (/\s/.test(ch)) {
        btn.appendChild(document.createTextNode(ch));
      } else {
        const s = document.createElement('span');
        s.textContent = ch;
        s.style.color = pal[agents[idx % agents.length]];
        btn.appendChild(s);
        idx++;
      }
    }
  }

  function renderDrawer() {
    drawerBody.innerHTML = '';
    const sec = document.createElement('div');
    sec.className = 'drawer-section-title';
    sec.textContent = `Recent chats (${chats.length})`;
    drawerBody.appendChild(sec);
    if (!chats.length) {
      const empty = document.createElement('div');
      empty.style.fontSize = '13px';
      empty.style.opacity = '0.68';
      empty.style.padding = '6px 4px';
      empty.textContent = 'No chats yet. Start a conversation below.';
      drawerBody.appendChild(empty);
      return;
    }
    for (const c of chats) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'drawer-chat-btn';
      const agents = Array.isArray(c.agents) && c.agents.length ? c.agents : [c.screen || 'adrian'];
      renderAgentTitle(b, c.title || 'Untitled chat', agents);
      b.addEventListener('click', () => {
        activeChat = c;
        if (c.screen) world = c.screen;
        closeDrawer();
        renderMessages();
      });
      drawerBody.appendChild(b);
    }
  }

  function openDrawer() {
    closeModelPopover();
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

  async function sendMessage(sketchDataUrl = null, presetText = null) {
    const raw = (presetText !== null ? presetText : draftInput.value).trim();
    if (sending || (!raw && !attachment && !sketchDataUrl)) return;
    closeModelPopover();
    orb.triggerBurst();

    const text = raw || (sketchDataUrl ? 'Review my Apple Pencil sketch.' : `Attached ${attachment.name}. Review and update my plan.`);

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
    const curAttach = attachment;
    activeChat.messages.push({
      role: 'user',
      text,
      agent: world,
      attachmentName: curAttach?.name || (sketchDataUrl ? 'Athena_Sketch.png' : ''),
    });
    activeChat.updated = Date.now();
    const curModel = selectedModel;
    draftInput.value = '';
    draftInput.style.height = 'auto';
    attachment = null;
    sending = true;
    syncComposer();
    renderMessages();

    let replyText = '';
    if (bridgeUrl && bridgeToken) {
      try {
        const res = await fetch(`${bridgeUrl.replace(/\/+$/, '')}/api/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${bridgeToken}`,
          },
          body: JSON.stringify({
            world,
            model: curModel,
            message: text,
            history: activeChat.messages.slice(-10),
            attachmentName: curAttach?.name || '',
            attachmentText: curAttach?.text || '',
            sketchDataUrl: sketchDataUrl || '',
          }),
        });
        const data = await res.json();
        replyText = data.reply || data.error || 'No response from your PC.';
        if (res.ok) {
          bridgeConnected = true;
          store.save({ bridgeConnected: true });
          syncConnectionIndicator('connected', 'Connected to your PC.');
        }
      } catch {
        bridgeConnected = false;
        syncConnectionIndicator('preview', 'Could not reach your PC. Check Tailscale.');
        replyText = `**Could not reach your PC** (\`${bridgeUrl}\`).\n\n- Turn on **Tailscale** on this device\n- Make sure **Adrian** is running on your PC`;
      }
    } else {
      const mLabel = (MODELS[curModel] || MODELS.auto).label;
      replyText = `### Preview Mode (${WORLD_NAMES[world] || 'Adrian'} · ${mLabel})\n\nTap the **gear icon** in the top right and enter your **PC Address** and **Secret Key** to sync live with your Obsidian vault.`;
    }

    activeChat.messages.push({ role: 'assistant', text: replyText, agent: world, model: curModel });
    store.save({ chats: chats.slice(0, 100) });
    sending = false;
    syncComposer();
    renderMessages();
  }

  // --- iPad Apple Pencil Infinite Canvas (Athena) ---
  const skCanvas = $('sketchCanvas');
  const skCtx = skCanvas.getContext('2d');
  let skTool = 'pen';
  let strokes = [];
  let curStroke = null;

  function resizeSketch() {
    const r = skCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (skCanvas.width !== Math.round(r.width * dpr) || skCanvas.height !== Math.round(r.height * dpr)) {
      skCanvas.width = Math.round(r.width * dpr);
      skCanvas.height = Math.round(r.height * dpr);
      redrawSketch();
    }
  }
  function redrawSketch() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    skCtx.save();
    skCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    skCtx.clearRect(0, 0, skCanvas.width / dpr, skCanvas.height / dpr);
    skCtx.lineCap = 'round';
    skCtx.lineJoin = 'round';
    for (const st of strokes) {
      if (st.pts.length < 2) continue;
      skCtx.strokeStyle = st.color;
      skCtx.lineWidth = st.width;
      skCtx.globalAlpha = st.alpha ?? 1;
      skCtx.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over';
      skCtx.beginPath();
      skCtx.moveTo(st.pts[0][0], st.pts[0][1]);
      for (let i = 1; i < st.pts.length; i++) skCtx.lineTo(st.pts[i][0], st.pts[i][1]);
      skCtx.stroke();
    }
    skCtx.restore();
  }
  skCanvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && strokes.some(s => s.isPen)) return;
    resizeSketch();
    const r = skCanvas.getBoundingClientRect();
    const erase = skTool === 'eraser';
    const isHighlight = skTool === 'accent';
    const color = isHighlight ? '#a78bfa' : (mode === 'light' ? '#18142c' : '#f8fafc');
    curStroke = {
      color,
      alpha: isHighlight ? 0.45 : 1,
      width: erase ? 22 : (isHighlight ? 14 : (e.pointerType === 'pen' ? Math.max(1.8, (e.pressure || 0.5) * 4.2) : 2.6)),
      erase,
      isPen: e.pointerType === 'pen',
      pts: [[e.clientX - r.left, e.clientY - r.top]],
    };
    strokes.push(curStroke);
  });
  skCanvas.addEventListener('pointermove', e => {
    if (!curStroke) return;
    const r = skCanvas.getBoundingClientRect();
    curStroke.pts.push([e.clientX - r.left, e.clientY - r.top]);
    redrawSketch();
  });
  window.addEventListener('pointerup', () => { curStroke = null; });
  window.addEventListener('resize', resizeSketch);

  for (const b of document.querySelectorAll('.sk-btn[data-tool]')) {
    b.addEventListener('click', () => {
      skTool = b.dataset.tool;
      for (const x of document.querySelectorAll('.sk-btn[data-tool]')) x.classList.toggle('is-active', x === b);
    });
  }
  $('skUndo').addEventListener('click', () => { strokes.pop(); redrawSketch(); });
  $('skClear').addEventListener('click', () => { strokes = []; redrawSketch(); });
  $('skSend').addEventListener('click', () => {
    resizeSketch();
    sendMessage(skCanvas.toDataURL('image/png'));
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
  $('chatsBtn').addEventListener('click', openDrawer);
  drawerBackdrop.addEventListener('click', closeDrawer);
  $('newChatBtn').addEventListener('click', () => {
    activeChat = null;
    closeDrawer();
    renderMessages();
  });

  // Model Picker events
  modelBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (modelPopover.hidden) openModelPopover();
    else closeModelPopover();
  });
  for (const opt of modelPopover.querySelectorAll('.model-opt')) {
    opt.addEventListener('click', e => {
      e.stopPropagation();
      selectedModel = opt.dataset.model;
      syncModelUI();
      closeModelPopover();
    });
  }
  document.addEventListener('click', e => {
    if (!modelPopover.hidden && !modelPopover.contains(e.target) && !modelBtn.contains(e.target)) {
      closeModelPopover();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModelPopover();
      if (!settingsModal.hidden) settingsModal.hidden = true;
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
  sendBtn.addEventListener('click', () => sendMessage());

  // Settings Modal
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
    bridgeUrl = bridgeUrlInput.value.trim();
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
      } else {
        bridgeConnected = false;
        store.save({ bridgeConnected: false });
        syncConnectionIndicator('preview', d.error || 'Could not verify secret key.');
      }
    } catch {
      bridgeConnected = false;
      store.save({ bridgeConnected: false });
      syncConnectionIndicator('preview', 'Could not reach your PC. Check Tailscale and make sure Adrian is open.');
    }
  });

  // Expose tiny verification hook for automated visual QA without affecting runtime
  window.__adrianTest = {
    setState(opts = {}) {
      if (opts.world) world = opts.world;
      if (opts.mode) mode = opts.mode;
      if (opts.model && MODELS[opts.model]) { selectedModel = opts.model; syncModelUI(); }
      if (opts.chat !== undefined) activeChat = opts.chat;
      if (opts.chats) chats = opts.chats;
      renderMessages();
      if (opts.openModel) openModelPopover();
      else closeModelPopover();
      if (opts.openDrawer) openDrawer();
      else closeDrawer();
      if (world === 'athena') setTimeout(resizeSketch, 30);
    },
  };

  syncModelUI();
  syncConnectionIndicator(
    bridgeConnected ? 'connected' : 'preview',
    bridgeConnected ? 'Connected to your PC.' : 'Local preview mode — connect your PC to sync live.'
  );
  syncTheme();
  syncComposer();
})();
