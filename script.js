// --- DOM References ---
const blowBtn = document.getElementById('blowBtn');
const enableMicBtn = document.getElementById('enableMicBtn');
const micStatus = document.getElementById('micStatus');
const popup = document.getElementById('popup');
const closePopup = document.getElementById('closePopup');
const relightBtn = document.getElementById('relightBtn');

const flames = Array.from(document.querySelectorAll('.flame'));
const smokes = Array.from(document.querySelectorAll('.smoke'));
const sparkles = document.getElementById('sparkles');
const sparks = Array.from(document.querySelectorAll('.spark'));

const confettiCanvas = document.getElementById('confettiCanvas');
const ctx = confettiCanvas?.getContext('2d');

let blown = false;
let micStream = null;
let audioCtx, analyser, dataArray, source;
let listening = false;
let cooldown = false;

// --- Confetti System ---
class ConfettiParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 8 + 4;
    this.speedX = Math.random() * 6 - 3;
    this.speedY = Math.random() * -8 - 3;
    this.gravity = 0.15;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 10 - 5;
    this.opacity = 1;
    this.fade = Math.random() * 0.02 + 0.005;
    
    const colors = ['#FF69B4', '#FFD700', '#87CEEB', '#98FB98', '#DDA0DD', '#F0E68C', '#FFB6C1'];
    this.color = colors[Math.floor(Math.random() * colors.length)];
    
    this.shape = Math.random() > 0.5 ? 'rect' : 'circle';
  }
  
  update() {
    this.speedY += this.gravity;
    this.x += this.speedX + Math.sin(this.y * 0.01) * 0.5;
    this.y += this.speedY;
    this.rotation += this.rotationSpeed;
    this.opacity -= this.fade;
    
    if (this.opacity < 0) this.opacity = 0;
  }
  
  draw(ctx) {
    if (this.opacity <= 0) return;
    
    ctx.save();
    ctx.globalAlpha = this.opacity;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation * Math.PI / 180);
    
    ctx.fillStyle = this.color;
    
    if (this.shape === 'rect') {
      ctx.fillRect(-this.size/2, -this.size/2, this.size, this.size * 0.6);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, this.size/2, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }
}

let confettiPieces = [];
let confettiAnimation = null;

// Canvas resize handler
function resizeCanvas() {
  if (!confettiCanvas) return;
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Create confetti burst
function createConfettiBurst(x, y, count = 100) {
  if (!ctx) return;
  
  for (let i = 0; i < count; i++) {
    confettiPieces.push(new ConfettiParticle(
      x || Math.random() * confettiCanvas.width,
      y || confettiCanvas.height * 0.3
    ));
  }
  
  if (!confettiAnimation) {
    confettiAnimation = requestAnimationFrame(animateConfetti);
  }
}

function animateConfetti() {
  if (!ctx) return;
  
  ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  
  confettiPieces = confettiPieces.filter(particle => {
    particle.update();
    particle.draw(ctx);
    return particle.opacity > 0 && particle.y < confettiCanvas.height;
  });
  
  if (confettiPieces.length > 0) {
    confettiAnimation = requestAnimationFrame(animateConfetti);
  } else {
    confettiAnimation = null;
  }
}

// --- Sound Effects ---
const soundEffects = {
  blow: () => {
    try {
      const audio = new (window.AudioContext || window.webkitAudioContext)();
      const noise = audio.createBufferSource();
      const buffer = audio.createBuffer(1, audio.sampleRate * 0.4, audio.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.5);
        if (i % 100 < 50) data[i] *= 1.2;
      }

      const filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 800;
      filter.Q.value = 2;

      const gain = audio.createGain();
      gain.gain.setValueAtTime(0.4, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.4);

      noise.buffer = buffer;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      noise.start();
    } catch {}
  },
  
  chime: () => {
    try {
      const audio = new (window.AudioContext || window.webkitAudioContext)();
      const notes = [523.25, 659.25, 783.99, 1046.50];
      
      notes.forEach((freq, i) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, audio.currentTime + i * 0.1);
        
        gain.gain.setValueAtTime(0, audio.currentTime + i * 0.1);
        gain.gain.linearRampToValueAtTime(0.3, audio.currentTime + i * 0.1 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + i * 0.1 + 1.5);
        
        osc.connect(gain);
        gain.connect(audio.destination);
        
        osc.start(audio.currentTime + i * 0.1);
        osc.stop(audio.currentTime + i * 0.1 + 1.5);
      });
    } catch {}
  },
  
  birthday: () => {
    try {
      const audio = new (window.AudioContext || window.webkitAudioContext)();
      const melody = [
        {freq: 262, dur: 0.3},
        {freq: 262, dur: 0.3},
        {freq: 294, dur: 0.6},
        {freq: 262, dur: 0.6},
        {freq: 349, dur: 0.6},
        {freq: 330, dur: 1.2},
      ];
      
      let time = 0;
      melody.forEach(note => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        
        osc.type = "triangle";
        osc.frequency.setValueAtTime(note.freq, audio.currentTime + time);
        
        gain.gain.setValueAtTime(0.15, audio.currentTime + time);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + time + note.dur);
        
        osc.connect(gain);
        gain.connect(audio.destination);
        
        osc.start(audio.currentTime + time);
        osc.stop(audio.currentTime + time + note.dur);
        
        time += note.dur;
      });
    } catch {}
  }
};

// --- Blow Animation ---
function doBlow() {
  if (blown || cooldown) return;
  blown = true;
  cooldown = true;
  
  soundEffects.blow();
  
  // Blow out candles with sequential animation
  flames.forEach((flame, index) => {
    setTimeout(() => {
      flame.classList.add('blown');
      
      if (smokes[index]) {
        smokes[index].style.opacity = "1";
        smokes[index].classList.add("puff");
      }
      
      const candleGroup = flame.closest('.candle-group');
      if (candleGroup) {
        const rect = candleGroup.getBoundingClientRect();
        createConfettiBurst(rect.left + rect.width / 2, rect.top, 15);
      }
    }, index * 100);
  });
  
  // Show sparkles
  setTimeout(() => {
    if (sparkles) sparkles.setAttribute('opacity', '1');
    sparks.forEach((spark, i) => {
      setTimeout(() => spark.classList.add('visible'), i * 100);
    });
  }, 300);
  
  // Play celebration sounds
  setTimeout(() => {
    soundEffects.chime();
    setTimeout(() => soundEffects.birthday(), 500);
  }, 600);
  
  // Big confetti burst
  setTimeout(() => {
    createConfettiBurst(confettiCanvas.width / 2, confettiCanvas.height * 0.3, 200);
  }, 800);
  
  // Show popup
  setTimeout(() => {
    openPopup();
  }, 1500);
  
  // Show relight button
  if (relightBtn) {
    setTimeout(() => {
      relightBtn.style.display = 'inline-block';
      relightBtn.setAttribute('aria-hidden', 'false');
    }, 2000);
  }
  
  setTimeout(() => (cooldown = false), 3000);
}

function openPopup() {
  if (!popup) return;
  popup.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closePopupFn() {
  if (!popup) return;
  popup.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

// --- Relight Function (Fixed) ---
function relightCandles() {
  if (!blown) return;
  
  blown = false;
  
  // Relight candles with sequential animation
  flames.forEach((flame, index) => {
    setTimeout(() => {
      flame.classList.remove('blown');
    }, index * 50);
  });
  
  // Clear smoke
  smokes.forEach(smoke => {
    smoke.style.opacity = "0";
    smoke.classList.remove("puff");
  });
  
  // Hide sparkles
  sparks.forEach(spark => spark.classList.remove('visible'));
  if (sparkles) sparkles.setAttribute('opacity', '0');
  
  // Clear confetti
  confettiPieces = [];
  if (ctx) ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  
  // Hide relight button
  setTimeout(() => {
    relightBtn.style.display = 'none';
    relightBtn.setAttribute('aria-hidden', 'true');
  }, 300);
  
  // Play relight sound
  soundEffects.chime();
}

// --- Mic Handling ---
if (enableMicBtn) {
  enableMicBtn.addEventListener('click', async () => {
    if (listening) {
      stopMic();
      return;
    }
    
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      
      source = audioCtx.createMediaStreamSource(micStream);
      source.connect(analyser);
      
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      listening = true;
      enableMicBtn.textContent = 'Disable Mic';
      micStatus.textContent = 'Mic: listening... blow out the candles!';
      
      monitorMic();
    } catch (err) {
      console.error('Mic access error:', err);
      micStatus.textContent = 'Mic: access denied';
    }
  });
}

function stopMic() {
  if (micStream) {
    micStream.getTracks().forEach(track => track.stop());
  }
  
  if (audioCtx && audioCtx.state !== 'closed') {
    audioCtx.close().catch(() => {});
  }
  
  listening = false;
  if (enableMicBtn) {
    enableMicBtn.textContent = 'Enable Mic';
  }
  if (micStatus) {
    micStatus.textContent = 'Mic: off';
  }
}

function monitorMic() {
  if (!listening || !analyser) return;
  
  analyser.getByteFrequencyData(dataArray);
  
  let sum = 0;
  for (let i = 0; i < dataArray.length; i++) {
    sum += dataArray[i];
  }
  const average = sum / dataArray.length;
  
  // Blow detection
  if (average > 25 && !cooldown && !blown) {
    doBlow();
  }
  
  requestAnimationFrame(monitorMic);
}

// --- Event Listeners ---
if (blowBtn) {
  blowBtn.addEventListener('click', doBlow);
}

if (closePopup) {
  closePopup.addEventListener('click', closePopupFn);
}

if (relightBtn) {
  relightBtn.addEventListener('click', relightCandles);
}

// Click cake to relight
const cakeSvg = document.getElementById('cake');
if (cakeSvg) {
  cakeSvg.style.cursor = 'pointer';
  cakeSvg.addEventListener('click', () => {
    if (blown) {
      relightCandles();
    }
  });
}

// --- Floating Stars ---
const floatingContainer = document.querySelector('.floating-stars');
if (floatingContainer) {
  for (let i = 0; i < 35; i++) {
    const star = document.createElement('div');
    star.classList.add('floating-star');
    
    star.style.top = Math.random() * 100 + 'vh';
    star.style.left = Math.random() * 100 + 'vw';
    star.style.animationDuration = (10 + Math.random() * 20) + 's';
    star.style.animationDelay = (-Math.random() * 20) + 's';
    
    floatingContainer.appendChild(star);
  }
}

// --- Initialize ---
console.log('Happy Birthday Acha!');