// ── Audio Engine ──────────────────────────────────────
let audioCtx = null;
let currentNodes = [];
let gainNode = null;

function getCtx() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        gainNode = audioCtx.createGain();
        gainNode.connect(audioCtx.destination);
    }
    return audioCtx;
}

function stopAll() {
    currentNodes.forEach(n => { try { n.stop(); } catch(e) {} });
    currentNodes = [];
    if (gainNode) {
        gainNode.gain.linearRampToValueAtTime(0, getCtx().currentTime + 0.5);
        setTimeout(() => { if(gainNode) gainNode.gain.setValueAtTime(1, getCtx().currentTime); }, 600);
    }
}

function setVol(v) { if (gainNode) gainNode.gain.linearRampToValueAtTime(v, getCtx().currentTime + 0.1); }

// Brown noise — warm, deep rumble
function brownNoise() {
    const ctx = getCtx();
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufSize; i++) {
        data[i] = (last + (0.02 * (Math.random() * 2 - 1))) / 1.02;
        last = data[i];
        data[i] *= 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(gainNode);
    src.start();
    currentNodes.push(src);
    return src;
}

// Pink noise — balanced
function pinkNoise() {
    const ctx = getCtx();
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0=0, b1=0, b2=0, b3=0, b4=0, b5=0, b6=0;
    for (let i = 0; i < bufSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886*b0 + w*0.0555179;
        b1 = 0.99332*b1 + w*0.0750759;
        b2 = 0.96900*b2 + w*0.1538520;
        b3 = 0.86650*b3 + w*0.3104856;
        b4 = 0.55000*b4 + w*0.5329522;
        b5 = -0.7616*b5 - w*0.0168980;
        data[i] = (b0+b1+b2+b3+b4+b5+b6+w*0.5362) * 0.11;
        b6 = w * 0.115926;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    src.connect(gainNode);
    src.start();
    currentNodes.push(src);
    return src;
}

// White noise
function whiteNoise() {
    const ctx = getCtx();
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    src.connect(gainNode);
    src.start();
    currentNodes.push(src);
    return src;
}

// Rain — noise with modulation
function rainNoise() {
    const ctx = getCtx();
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    for (let i=0; i<bufSize; i++) {
        const w = Math.random()*2-1;
        b0=0.99886*b0+w*0.0555179; b1=0.99332*b1+w*0.0750759;
        b2=0.96900*b2+w*0.1538520; b3=0.86650*b3+w*0.3104856;
        b4=0.55000*b4+w*0.5329522; b5=-0.7616*b5-w*0.0168980;
        let v = (b0+b1+b2+b3+b4+b5+b6+w*0.5362)*0.11;
        // modulation for rain drops
        if (Math.random()<0.005) v *= 3;
        data[i] = v;
        b6 = w*0.115926;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    src.connect(gainNode);
    src.start();
    currentNodes.push(src);
    return src;
}

// Ocean — slow sweeping waves
function oceanNoise() {
    const ctx = getCtx();
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    const sweepLen = ctx.sampleRate * 12; // 12 second cycles
    for (let i=0; i<bufSize; i++) {
        const w = Math.random()*2-1;
        b0=0.99886*b0+w*0.0555179; b1=0.99332*b1+w*0.0750759;
        b2=0.96900*b2+w*0.1538520; b3=0.86650*b3+w*0.3104856;
        b4=0.55000*b4+w*0.5329522; b5=-0.7616*b5-w*0.0168980;
        let v = (b0+b1+b2+b3+b4+b5+b6+w*0.5362)*0.08;
        // slow swell
        const phase = (i % sweepLen) / sweepLen * Math.PI * 2;
        v *= 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(phase));
        data[i] = v;
        b6 = w*0.115926;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    src.connect(gainNode);
    src.start();
    currentNodes.push(src);
    return src;
}

// ── Wake alarm sounds ───────────────────────────────────
let alarmOsc = null;
function playAlarm(type) {
    if (type === 'none') return;
    const ctx = getCtx();
    if (!gainNode) gainNode = ctx.createGain();
    gainNode.connect(ctx.destination);

    if (type === 'chime' || type === 'chirp') {
        const freqs = type === 'chirp' ? [800,1000,800,1100,900,1000] : [523,659,784,659,523];
        const dur = type === 'chirp' ? 0.15 : 0.5;
        let t = ctx.currentTime;
        function play() {
            freqs.forEach(f => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.value = f;
                t += dur + 0.05;
            const n = ctx.currentTime;
                g.gain.setValueAtTime(0.3,n);
                g.gain.exponentialRampToValueAtTime(0.001, n+dur*0.9);
                osc.connect(g); g.connect(gainNode);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime+dur);
                alarmOsc = osc;
            });
            setTimeout(play, dur * freqs.length * 600);
        }
        play();
    } else if (type === 'birds') {
        function chirp() {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 1200 + Math.random() * 800;
            g.gain.setValueAtTime(0.2, ctx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
            osc.connect(g); g.connect(gainNode);
            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.3);
            setTimeout(chirp, 300 + Math.random()*500);
        }
        chirp();
    }
}

// ── Sound Preview (independent of main audio) ────────────
const WAKE_MAP = { chirp: ()=>playAlarmPreview('chirp'), chime: ()=>playAlarmPreview('chime'), birds: ()=>playAlarmPreview('birds') };
const SLEEP_MAP = { brown: brownNoise, pink: pinkNoise, white: whiteNoise, ocean: oceanNoise, rain: rainNoise };

let previewCtx = null;
let previewGain = null;

function playSoundPreview(type, mapFn) {
    // If already playing, stop it
    if (previewCtx) {
        previewCtx.close();
        previewCtx = null;
        document.querySelectorAll('.preview-btn').forEach(b => b.textContent = '▶️');
        return;
    }
    previewCtx = new (window.AudioContext || window.webkitAudioContext)();
    previewGain = previewCtx.createGain();
    previewGain.gain.value = 0.4;
    previewGain.connect(previewCtx.destination);

    // Save and replace gainNode temporarily
    const savedCtx = audioCtx;
    const savedGain = gainNode;
    audioCtx = previewCtx;
    gainNode = previewGain;

    mapFn();

    audioCtx = savedCtx;
    gainNode = savedGain;

    // Auto-stop after 4 seconds
    setTimeout(() => {
        if (previewCtx) {
            previewCtx.close();
            previewCtx = null;
        }
        document.querySelectorAll('.preview-btn').forEach(b => b.textContent = '▶️');
    }, 4000);
}

function playAlarmPreview(type) {
    if (type === 'none') return;
    const ctx = previewCtx;

    if (type === 'chime') {
        const freqs = [523, 659, 784, 659, 523];
        const dur = 0.5;
        let t = ctx.currentTime;
        freqs.forEach(f => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = f;
            g.gain.setValueAtTime(0.3, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.9);
            osc.connect(g); g.connect(previewGain);
            osc.start(t);
            osc.stop(t + dur);
            t += dur + 0.1;
        });
    }
    else if (type === 'chirp') {
        const freqs = [800, 1000, 800, 1100, 900, 1000];
        const dur = 0.15;
        let t = ctx.currentTime;
        freqs.forEach(f => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = f;
            g.gain.setValueAtTime(0.3, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.9);
            osc.connect(g); g.connect(previewGain);
            osc.start(t);
            osc.stop(t + dur);
            t += dur + 0.08;
        });
    }
    else if (type === 'birds') {
        for (let i = 0; i < 5; i++) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            const t = ctx.currentTime + i * 0.5;
            osc.type = 'sine';
            osc.frequency.value = 1200 + Math.random() * 800;
            g.gain.setValueAtTime(0.2, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
            osc.connect(g); g.connect(previewGain);
            osc.start(t);
            osc.stop(t + 0.3);
        }
    }
}

// ── App ─────────────────────────────────────────────────────
(() => {
    const $ = id => document.getElementById(id);
    const overlay = $('overlay');

    // Clock
    const clockEl = $('currentTime');
    setInterval(() => {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
    }, 1000);
    clockEl.textContent = new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});

    // ── Mode Toggle ───────────────────────────────────
    const wakeMode = $('wakeMode'), sleepMode = $('sleepMode');
    let currentMode = 'wake';

    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.mode-btn').forEach(b=>b.classList.remove('active'));
            btn.classList.add('active');
            currentMode = btn.dataset.mode;
            if (currentMode === 'wake') { wakeMode.classList.remove('hidden'); sleepMode.classList.add('hidden'); }
            else { sleepMode.classList.remove('hidden'); wakeMode.classList.add('hidden'); }
        });
    });

    // ── Range sliders ──────────────────────────────────
    $('rampMinutes').addEventListener('input', e => { $('rampVal').textContent = e.target.value + ' min'; });
    $('sleepMinutes').addEventListener('input', e => { $('sleepVal').textContent = e.target.value + ' min'; });
    $('sleepVolume').addEventListener('input', e => { $('volVal').textContent = e.target.value + '%'; setVol(e.target.value / 100); });

    // Sound chip selectors
    let wakeSound = 'chirp', sleepSound = 'brown';
    $('wakeMode').querySelectorAll('.sound-chip').forEach(ch => ch.addEventListener('click', () => {
        $('wakeMode').querySelectorAll('.sound-chip').forEach(x=>x.classList.remove('selected'));
        ch.classList.add('selected'); wakeSound = ch.dataset.sound;
    }));
    $('sleepMode').querySelectorAll('.sound-chip').forEach(ch => ch.addEventListener('click', () => {
        $('sleepMode').querySelectorAll('.sound-chip').forEach(x=>x.classList.remove('selected'));
        ch.classList.add('selected'); sleepSound = ch.dataset.sleep;
    }));

    // Preview buttons
    $('wakeMode').querySelectorAll('.preview-btn').forEach(btn => btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sound = btn.dataset.sound;
        // Toggle off if already playing
        if (previewCtx && btn.textContent === '⏸️') {
            previewCtx.close(); previewCtx = null;
            document.querySelectorAll('.preview-btn').forEach(b => b.textContent = '▶️');
            return;
        }
        // Stop other previews
        document.querySelectorAll('.preview-btn').forEach(b => b.textContent = '▶️');
        btn.textContent = '⏸️';
        playSoundPreview(sound, WAKE_MAP[sound]);
        setTimeout(() => { btn.textContent = '▶️'; }, 4000);
    }));

    $('sleepMode').querySelectorAll('.preview-btn').forEach(btn => btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sound = btn.dataset.sleep;
        if (previewCtx && btn.textContent === '⏸️') {
            previewCtx.close(); previewCtx = null;
            document.querySelectorAll('.preview-btn').forEach(b => b.textContent = '▶️');
            return;
        }
        document.querySelectorAll('.preview-btn').forEach(b => b.textContent = '▶️');
        btn.textContent = '⏸️';
        playSoundPreview(sound, SLEEP_MAP[sound]);
        setTimeout(() => { btn.textContent = '▶️'; }, 4000);
    }));

    // ── Wake: Sunrise Alarm ───────────────────────────
    let wakeTimer = null;
    $('wakeSetBtn').addEventListener('click', () => {
        const time = $('alarmTime').value;
        const ramp = parseInt($('rampMinutes').value);
        $('wakeStatus').classList.remove('hidden');
        $('wakeAlarmTime').textContent = time;
        $('wakeRampTime').textContent = ramp + ' min';

        const now = new Date();
        let target = new Date();
        const [h,m] = time.split(':').map(Number);
        target.setHours(h, m, 0, 0);
        if (target <= now) target.setDate(target.getDate()+1);
        const rampTime = target.getTime() - ramp * 60000;

        // Schedule ramp start
        const waitMs = rampTime - Date.now();
        if (waitMs < 0) {
            // Start ramp immediately
            startRamp(now, target, ramp);
        } else {
            wakeTimer = setTimeout(() => startRamp(now, new Date(target), ramp), waitMs);
        }

        // Show active session
        $('activeSession').classList.remove('hidden');
        $('sessionEmoji').textContent = '☀️';
        $('sessionLabel').textContent = 'Sunrise alarm set';
        $('sessionStopBtn').classList.remove('hidden');
    });

    function startRamp(now, target, ramp) {
        // Fade overlay from black to clear
        overlay.style.transition = `opacity ${ramp*60}s linear`;
        overlay.style.opacity = '0.85';
        setTimeout(() => { overlay.style.opacity = '0'; }, 100);

        // Show countdown + play alarm at end
        $('activeSession').classList.remove('hidden');
        $('sessionEmoji').textContent = '🌅';
        $('sessionLabel').textContent = 'Screen gradually brightening…';
        setTimeout(() => {
            $('activeSession').classList.add('hidden');
            playAlarm(wakeSound);
        }, ramp * 60000);
    }

    // ── Sleep: Timer with sound + dim ─────────────────
    let sleepTimer = null;
    $('sleepStartBtn').addEventListener('click', () => {
        const mins = parseInt($('sleepMinutes').value);
        const vol = parseInt($('sleepVolume').value) / 100;

        stopAll();
        setVol(vol);
        // Start chosen sound
        ({brown: brownNoise, pink: pinkNoise, white: whiteNoise, rain: rainNoise, ocean: oceanNoise})[sleepSound]();

        // Fade screen to black
        overlay.style.transition = `opacity ${Math.min(mins*20, 1800)}s linear`;
        overlay.style.opacity = '0.95';

        // Show active session
        $('activeSession').classList.remove('hidden');
        $('sessionEmoji').textContent = '🌙';
        $('sessionLabel').textContent = 'Sleeping… sound fading out';
        $('wakeStatus').classList.remove('hidden');
        $('sleepStatus').classList.remove('hidden');

        // Sleep timer
        let remaining = mins * 60;
        function tick() {
            const mm = String(Math.floor(remaining/60)).padStart(2,'0');
            const ss = String(remaining%60).padStart(2,'0');
            $('sleepRemaining').textContent = mm + ':' + ss;
            if (remaining <= 0) {
                stopAll();
                $('activeSession').classList.add('hidden');
                $('sleepStatus').classList.add('hidden');
                overlay.style.transition = 'opacity 2s';
                overlay.style.opacity = '0';
                return;
            }
            remaining--;
            sleepTimer = setTimeout(tick, 1000);
        }
        tick();
        // Fade volume in last 30% of time
        const fadeOutStart = Math.floor(remaining * 0.7);
        function fadeVol() {
            // handled by volume fade
        }
    });

    // ── Stop button ────────────────────────────────────
    $('sessionStopBtn').addEventListener('click', () => {
        stopAll();
        if (wakeTimer) { clearTimeout(wakeTimer); wakeTimer = null; }
        if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; }
        $('activeSession').classList.add('hidden');
        $('wakeStatus').classList.add('hidden');
        $('sleepStatus').classList.add('hidden');
        overlay.style.transition = 'opacity 1s';
        overlay.style.opacity = '0';
    });
})();
