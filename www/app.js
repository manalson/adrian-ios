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

  const ORB_PALETTES = {
    adrian: { core: [248, 253, 255], p: [48, 168, 255], s: [12, 92, 212], rim: [214, 242, 255] },
    atlas:  { core: [240, 255, 252], p: [42, 186, 172], s: [14, 112, 118], rim: [190, 246, 238] },
    hermes: { core: [255, 250, 236], p: [244, 166, 56], s: [186, 98, 18], rim: [255, 232, 174] },
    athena: { core: [252, 246, 255], p: [168, 118, 248], s: [98, 56, 204], rim: [232, 214, 255] },
  };

  const AGENT_COLORS_DARK  = { adrian: '#60a5fa', atlas: '#2dd4bf', hermes: '#f59e0b', athena: '#c084fc' };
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
  let bridgeUrl = saved.bridgeUrl || '';
  let bridgeToken = saved.bridgeToken || '';
  let chats = Array.isArray(saved.chats) ? saved.chats : [];
  let activeChat = null;
  let attachment = null;
  let sending = false;

  const $ = id => document.getElementById(id);
  const bgLayer = $('bgLayer');
  const messagesEl = $('messages');
  const draftInput = $('draftInput');
  const composerPill = $('composerPill');
  const sendBtn = $('sendBtn');
  const attachChipRow = $('attachChipRow');
  const attachName = $('attachName');
  const chatsDrawer = $('chatsDrawer');
  const drawerBackdrop = $('drawerBackdrop');
  const drawerBody = $('drawerBody');

  function syncTheme() {
    document.body.dataset.world = world;
    document.body.dataset.mode = mode;
    document.body.dataset.conversing = activeChat && activeChat.messages.length ? 'true' : 'false';
    const wp = (WALLPAPERS[mode] || WALLPAPERS.light)[world] || WALLPAPERS.light.adrian;
    bgLayer.style.backgroundImage = `url("${wp}")`;
    for (const b of document.querySelectorAll('.agent-tab')) {
      b.classList.toggle('is-active', b.dataset.world === world);
    }
    draftInput.placeholder = world === 'athena'
      ? 'Ask Athena to walk through a step…'
      : world === 'atlas'
        ? 'Message Atlas…'
        : world === 'hermes'
          ? 'Message Hermes…'
          : 'What needs my attention today?';
    store.save({ world, mode });
    renderDrawer();
  }

  function syncComposer() {
    const has = Boolean(draftInput.value.trim() || attachment);
    composerPill.classList.toggle('has-content', has);
    sendBtn.disabled = sending || !has;
    attachChipRow.hidden = !attachment;
    if (attachment) attachName.textContent = attachment.name;
  }

  function renderMessages() {
    messagesEl.innerHTML = '';
    const msgs = activeChat?.messages || [];
    for (const m of msgs) {
      const card = document.createElement('div');
      card.className = `msg ${m.role === 'user' ? 'is-user' : 'is-assistant'}`;
      if (m.role !== 'user') {
        const meta = document.createElement('div');
        meta.className = 'msg-meta';
        meta.textContent = (m.agent || world).toUpperCase();
        card.appendChild(meta);
      }
      const body = document.createElement('div');
      body.textContent = m.text;
      card.appendChild(body);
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
      empty.style.opacity = '0.65';
      empty.textContent = 'No chats yet.';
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

  async function sendMessage(sketchDataUrl = null) {
    const raw = draftInput.value.trim();
    if (sending || (!raw && !attachment && !sketchDataUrl)) return;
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
    activeChat.messages.push({ role: 'user', text, agent: world });
    activeChat.updated = Date.now();
    const curAttach = attachment;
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
            message: text,
            history: activeChat.messages.slice(-10),
            attachmentName: curAttach?.name || '',
            attachmentText: curAttach?.text || '',
            sketchDataUrl: sketchDataUrl || '',
          }),
        });
        const data = await res.json();
        replyText = data.reply || data.error || 'No response from PC bridge.';
      } catch (err) {
        replyText = `Could not reach PC bridge (${bridgeUrl}). Make sure Tailscale is on and adrian-mobile-server.cjs is running on your PC.`;
      }
    } else {
      replyText = `Preview mode (${world.toUpperCase()}): Open Settings (gear icon) and enter your PC Tailscale URL + token from adrian-mobile-server.cjs to connect live to your Obsidian vault.`;
    }

    activeChat.messages.push({ role: 'assistant', text: replyText, agent: world });
    store.save({ chats: chats.slice(0, 100) });
    sending = false;
    syncComposer();
    renderMessages();
  }

  // --- Classic 3D Refractive Glass Orb ---
  const orbCanvas = $('orbCanvas');
  const orbCtx = orbCanvas.getContext('2d');
  let orbTime = 0;
  function drawOrb() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = orbCanvas.clientWidth || 240;
    const h = orbCanvas.clientHeight || 240;
    if (orbCanvas.width !== Math.round(w * dpr) || orbCanvas.height !== Math.round(h * dpr)) {
      orbCanvas.width = Math.round(w * dpr);
      orbCanvas.height = Math.round(h * dpr);
    }
    orbTime += 0.014;
    const P = ORB_PALETTES[world] || ORB_PALETTES.adrian;
    const cx = w * 0.5, cy = h * 0.5 + Math.sin(orbTime * 1.4) * 3;
    const r = Math.min(w, h) * 0.38;
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    orbCtx.save();
    orbCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    orbCtx.clearRect(0, 0, w, h);

    // Outer halo
    const halo = orbCtx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.45);
    halo.addColorStop(0, rgba(P.p, 0.32));
    halo.addColorStop(1, rgba(P.p, 0));
    orbCtx.fillStyle = halo;
    orbCtx.beginPath(); orbCtx.arc(cx, cy, r * 1.45, 0, Math.PI * 2); orbCtx.fill();

    // Sphere body
    const body = orbCtx.createRadialGradient(cx - r * 0.32, cy - r * 0.34, r * 0.06, cx, cy, r);
    body.addColorStop(0, rgba(P.core, 0.94));
    body.addColorStop(0.38, rgba(P.p, 0.62));
    body.addColorStop(0.84, rgba(P.s, 0.78));
    body.addColorStop(1, rgba(P.rim, 0.88));
    orbCtx.fillStyle = body;
    orbCtx.beginPath(); orbCtx.arc(cx, cy, r, 0, Math.PI * 2); orbCtx.fill();

    // Glossy specular crescent
    orbCtx.fillStyle = 'rgba(255,255,255,0.52)';
    orbCtx.beginPath();
    orbCtx.ellipse(cx - r * 0.28, cy - r * 0.36, r * 0.32, r * 0.14, -0.52, 0, Math.PI * 2);
    orbCtx.fill();

    // Crisp rim
    orbCtx.strokeStyle = rgba(P.rim, 0.85);
    orbCtx.lineWidth = 1.4;
    orbCtx.beginPath(); orbCtx.arc(cx, cy, r, 0, Math.PI * 2); orbCtx.stroke();
    orbCtx.restore();
    requestAnimationFrame(drawOrb);
  }
  requestAnimationFrame(drawOrb);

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
      skCtx.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over';
      skCtx.beginPath();
      skCtx.moveTo(st.pts[0][0], st.pts[0][1]);
      for (let i = 1; i < st.pts.length; i++) skCtx.lineTo(st.pts[i][0], st.pts[i][1]);
      skCtx.stroke();
    }
    skCtx.restore();
  }
  skCanvas.addEventListener('pointerdown', e => {
    // Automatic Apple Pencil palm rejection when pen is used
    if (e.pointerType === 'touch' && strokes.some(s => s.isPen)) return;
    resizeSketch();
    const r = skCanvas.getBoundingClientRect();
    const erase = skTool === 'eraser';
    const color = skTool === 'accent' ? '#c084fc' : (mode === 'light' ? '#18142c' : '#f8fafc');
    curStroke = {
      color,
      width: erase ? 22 : (e.pointerType === 'pen' ? Math.max(1.8, (e.pressure || 0.5) * 4.2) : 2.6),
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

  // --- Wire Controls ---
  for (const b of document.querySelectorAll('[data-world]')) {
    b.addEventListener('click', () => {
      world = b.dataset.world;
      syncTheme();
      if (world === 'athena') setTimeout(resizeSketch, 60);
    });
  }
  $('brandBtn').addEventListener('click', () => {
    world = 'adrian';
    activeChat = null;
    renderMessages();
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
  const settingsModal = $('settingsModal');
  const bridgeUrlInput = $('bridgeUrlInput');
  const bridgeTokenInput = $('bridgeTokenInput');
  const bridgeStatus = $('bridgeStatus');
  $('settingsBtn').addEventListener('click', () => {
    bridgeUrlInput.value = bridgeUrl;
    bridgeTokenInput.value = bridgeToken;
    settingsModal.hidden = false;
  });
  $('closeSettings').addEventListener('click', () => { settingsModal.hidden = true; });
  $('saveBridgeBtn').addEventListener('click', () => {
    bridgeUrl = bridgeUrlInput.value.trim();
    bridgeToken = bridgeTokenInput.value.trim();
    store.save({ bridgeUrl, bridgeToken });
    bridgeStatus.textContent = bridgeUrl ? 'Saved! Tap Test Connection to verify.' : 'Cleared.';
  });
  $('testBridgeBtn').addEventListener('click', async () => {
    const u = bridgeUrlInput.value.trim().replace(/\/+$/, '');
    const t = bridgeTokenInput.value.trim();
    if (!u || !t) { bridgeStatus.textContent = 'Enter both URL and token first.'; return; }
    bridgeStatus.textContent = 'Testing…';
    try {
      const r = await fetch(`${u}/api/health`, { headers: { Authorization: `Bearer ${t}` } });
      const d = await r.json();
      bridgeStatus.textContent = d.ok ? `Connected! Vault: ${d.vaultRoot}` : (d.error || 'Connection failed.');
    } catch {
      bridgeStatus.textContent = 'Could not reach PC bridge. Check Tailscale and firewall.';
    }
  });

  syncTheme();
  syncComposer();
})();
