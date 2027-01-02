(function () {
  'use strict';
  let active = null;
  const unavailable = 'Voix française indisponible ici.';
  const busy = 'Une autre lecture est en cours. Arrête-la avant de réessayer.';
  const failed = 'Lecture interrompue. Réessaie ou utilise la lecture vocale de ton appareil.';

  function frenchVoice() {
    try {
      if (!window.SpeechSynthesisUtterance) return null;
      const voices = window.speechSynthesis.getVoices().filter(v =>
        v.localService === true && /^fr(?:[-_]|$)/i.test(v.lang));
      return voices.find(v => v.default) || voices.find(v => /^fr[-_]fr$/i.test(v.lang)) || voices[0];
    } catch { return null; }
  }

  // Une indication par écran, pas un avertissement sous chaque aide.
  // Les fiches n'exposent jamais une commande impossible à utiliser.
  const preference = document.createElement('p');
  preference.className = 'voice-info';
  preference.textContent = 'Ce navigateur ne propose pas de voix française locale. Tu peux utiliser la lecture vocale de ton appareil.';
  document.querySelector('#prefdone')?.before(preference);
  let ready;

  function setAvailability(host) {
    const play = host.querySelector('.listen-play');
    const status = host.querySelector('.listen-status');
    play.disabled = play.hidden = !ready;
    host.hidden = !ready && !!host.closest('.aidbody, .aid, .result-aid');
    if (!ready) {
      // Ne pas faire annoncer huit messages identiques aux lecteurs d'écran.
      status.setAttribute('aria-live', 'off');
      status.textContent = host.hidden ? '' : unavailable;
      host.dataset.voice = 'off';
    } else {
      if (host.dataset.voice === 'off') status.textContent = '';
      host.dataset.voice = 'on';
      status.setAttribute('aria-live', 'polite');
    }
  }

  function refreshVoices() {
    const next = !!frenchVoice();
    if (ready === next) return;
    if (!next) stop();
    ready = next;
    preference.hidden = ready;
    document.querySelectorAll('.listen[data-voice]').forEach(setAvailability);
  }

  function parts(text) {
    const clean = String(text || '').replace(/\s+/gu, ' ').trim()
      .replace(/\b1ᵉʳ/g, 'premier')
      .replace(/\b(\d+),(\d\d) ?€/g, '$1 euros et $2 centimes');
    const sentences = clean.replace(/([.!?…])\s+/gu, '$1\n').split('\n');
    const chunks = [];
    for (const sentence of sentences) {
      let chunk = '';
      for (const word of sentence.trim().split(/\s+/)) {
        if (chunk && chunk.length + word.length > 135) { chunks.push(chunk); chunk = ''; }
        chunk += (chunk ? ' ' : '') + word;
      }
      if (chunk) chunks.push(chunk);
    }
    return chunks;
  }

  // cancel() agit sur toute la file. Ne jamais le lancer pour une autre voix
  // ou si une seconde demande est en attente. Un seul fragment est soumis.
  let lastCancel = 0;
  function cancelOwn(u) {
    if (!u || !u.started) return;
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking && !synth.pending && !synth.paused) {
        lastCancel = Date.now();
        synth.cancel();
      }
    } catch {}
  }

  function stop(message) {
    const state = active;
    if (!state) return;
    active = null;
    clearTimeout(state.timer);
    clearTimeout(state.watchdog);
    state.playText.textContent = state.label;
    state.end.hidden = true;
    state.status.textContent = typeof message === 'string' ? message : '';
    cancelOwn(state.utterance);
  }

  function speak(state) {
    if (active !== state || state.paused) return;
    if (!state.host.isConnected || state.host.closest('[hidden], details:not([open])')) return stop();
    if (!state.chunks.length) return stop('Lecture terminée.');
    const voice = frenchVoice();
    if (!voice) return refreshVoices();
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending || synth.paused) {
        // Certains navigateurs ne libèrent la voix qu’après le retour de cancel().
        if (!synth.paused && Date.now() - lastCancel < 350) {
          state.timer = setTimeout(() => speak(state), 40);
          return;
        }
        return stop(busy);
      }
      const u = new window.SpeechSynthesisUtterance(state.chunks[0]);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.96;
      state.utterance = u;
      state.offset = 0;
      const current = () => active === state && state.utterance === u;
      u.onstart = () => {
        u.started = true;
        if (!current()) {
          if (!active?.utterance?.started) cancelOwn(u);
          return;
        }
        clearTimeout(state.watchdog);
      };
      u.onboundary = e => {
        if (current() && e.charIndex > 0 && e.charIndex < u.text.length) state.offset = e.charIndex;
      };
      u.onerror = () => {
        if (current()) { state.utterance = null; stop(failed); }
      };
      u.onend = () => {
        if (!current()) return;
        clearTimeout(state.watchdog);
        state.utterance = null;
        state.chunks.shift();
        state.timer = setTimeout(() => speak(state), 0);
      };
      state.end.hidden = false;
      state.playText.textContent = 'Pause';
      state.status.textContent = '';
      state.watchdog = setTimeout(() => {
        if (current() && !u.started) stop(failed);
      }, 7000);
      synth.speak(u);
    } catch { stop(failed); }
  }

  function mount(host, getText, label = 'Écouter le résumé') {
    if (!host) return;
    if (active && active.host === host) stop();
    host.classList.add('listen');
    host.innerHTML = '<button type="button" class="listen-play"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg><span></span></button><button type="button" class="listen-stop" hidden>Arrêter</button><span class="listen-status" role="status" aria-live="polite"></span>';
    const play = host.querySelector('.listen-play');
    const playText = play.querySelector('span');
    const end = host.querySelector('.listen-stop');
    const status = host.querySelector('.listen-status');
    playText.textContent = label;
    refreshVoices();
    setAvailability(host);
    end.onclick = () => { if (active && active.host === host) { stop(); play.focus(); } };
    play.onclick = () => {
      if (active && active.host === host) {
        const state = active;
        if (state.paused) { state.paused = false; speak(state); return; }
        // Sur mobile, la pause native peut interrompre définitivement la synthèse.
        state.paused = true;
        clearTimeout(state.timer);
        clearTimeout(state.watchdog);
        const u = state.utterance;
        state.utterance = null;
        if (u && state.offset) state.chunks[0] = u.text.slice(state.offset);
        cancelOwn(u);
        playText.textContent = 'Reprendre';
        status.textContent = 'Lecture en pause.';
        return;
      }
      stop();
      refreshVoices();
      if (!ready) return;
      const chunks = parts(getText());
      if (!chunks.length) { status.textContent = 'Aucun texte à lire.'; return; }
      active = {host, label, playText, end, status, chunks};
      speak(active);
    };
  }
  // getVoices() peut renvoyer une liste vide au premier affichage.
  // Certains moteurs mobiles ne déclenchent pas voiceschanged.
  try { window.speechSynthesis?.addEventListener?.('voiceschanged', refreshVoices); } catch {}
  refreshVoices();
  if (!ready && window.SpeechSynthesisUtterance) {
    [300, 1200, 3200].forEach(delay => setTimeout(() => { if (!ready) refreshVoices(); }, delay));
  }
  for (const event of ['pageshow', 'focus']) window.addEventListener(event, refreshVoices);
  for (const event of ['pagehide', 'hashchange', 'popstate']) window.addEventListener(event, stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else refreshVoices(); });
  document.addEventListener('close', e => { if (active && e.target.contains(active.host)) stop(); }, true);
  document.addEventListener('toggle', e => {
    if (active && !e.target.open && e.target.contains(active.host)) stop();
  }, true);
  window.EpListen = {mount, stop};
})();
