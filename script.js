// Configuration
const SEGMENTS = {
    '0': ['a', 'b', 'c', 'd', 'e', 'f'],
    '1': ['b', 'c'],
    '2': ['a', 'b', 'g', 'e', 'd'],
    '3': ['a', 'b', 'g', 'c', 'd'],
    '4': ['f', 'g', 'b', 'c'],
    '5': ['a', 'f', 'g', 'c', 'd'],
    '6': ['a', 'f', 'g', 'e', 'c', 'd'],
    '7': ['a', 'b', 'c'],
    '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    '9': ['a', 'b', 'f', 'g', 'c'],
    ' ': []
};

// DOM Elements
const m1 = document.getElementById('m1');
const m2 = document.getElementById('m2');
const s1 = document.getElementById('s1');
const s2 = document.getElementById('s2');
const ms1 = document.getElementById('ms1');
const ms2 = document.getElementById('ms2');
const digitTemplate = document.getElementById('digit-template');
const startBtn = document.getElementById('btn-start');
const stopBtn = document.getElementById('btn-stop');
const resetBtn = document.getElementById('btn-reset');
const modeRadios = document.getElementsByName('timer-mode');
const inputSection = document.getElementById('input-section');
const targetTimeInput = document.getElementById('target-time');
const countdownOverlay = document.getElementById('countdown-overlay');
const countdownText = document.getElementById('countdown-text');

// Timer State
let timerId = null;
let startTime = 0;
let elapsedTime = 0; // In milliseconds
let lastTime = 0;
let currentMode = 'chronometer';
let isRunning = false;
let targetSeconds = 0;

// Initialize Display
function initDigit(container) {
    const clone = digitTemplate.content.cloneNode(true);
    container.appendChild(clone);
}

[m1, m2, s1, s2, ms1, ms2].forEach(initDigit);

function updateDigit(container, value) {
    const segments = container.querySelectorAll('.seg');
    const onSegments = SEGMENTS[value] || [];
    
    segments.forEach(seg => {
        const segName = seg.classList[1].split('-')[1];
        if (onSegments.includes(segName)) {
            seg.classList.add('on');
        } else {
            seg.classList.remove('on');
        }
    });
}

function updateDisplay(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const centiseconds = Math.floor((ms % 1000) / 10);

    const mmStr = String(minutes).padStart(2, '0');
    const ssStr = String(seconds).padStart(2, '0');
    const ccStr = String(centiseconds).padStart(2, '0');

    updateDigit(m1, mmStr[0]);
    updateDigit(m2, mmStr[1]);
    updateDigit(s1, ssStr[0]);
    updateDigit(s2, ssStr[1]);
    updateDigit(ms1, ccStr[0]);
    updateDigit(ms2, ccStr[1]);
}

// Audio API
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function beep(duration, frequency = 440, type = 'sine') {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(1, audioCtx.currentTime + 0.01);
    gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + duration / 1000);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration / 1000);
}

// Timer Logic
function tick(timestamp) {
    if (!isRunning) return;

    if (!lastTime) lastTime = timestamp;
    const delta = timestamp - lastTime;
    lastTime = timestamp;

    if (currentMode === 'count-down') {
        elapsedTime -= delta;
        if (elapsedTime <= 0) {
            elapsedTime = 0;
            stopTimer(true); // Final beep
        }
    } else {
        elapsedTime += delta;
        if (currentMode === 'count-up' && elapsedTime >= targetSeconds * 1000) {
            elapsedTime = targetSeconds * 1000;
            stopTimer(true); // Final beep
        }
    }

    updateDisplay(elapsedTime);
    timerId = requestAnimationFrame(tick);
}

async function startTimer() {
    if (isRunning) return;
    
    // Resume AudioContext if suspended
    if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
    }

    const startWithCountdown = currentMode === 'count-up' || currentMode === 'count-down';
    
    if (startWithCountdown) {
        countdownOverlay.style.display = 'flex';
        for (let i = 3; i > 0; i--) {
            countdownText.innerText = i;
            beep(100, 880);
            await new Promise(r => setTimeout(r, 1000));
        }
        countdownOverlay.style.display = 'none';
        beep(600, 440, 'square'); // Long start beep
    } else {
        // Chronometer starts immediately (or maybe user wants 3,2,1 for all? I'll follow prompt strictly)
        // Prompt says "when activated (countdown or count up) it must show countdown 3,2,1"
        // I'll skip it for chronometer as it's not explicitly mentioned for it.
    }

    isRunning = true;
    lastTime = 0;
    if (currentMode === 'count-down') {
        if (elapsedTime === 0) {
            targetSeconds = parseInt(targetTimeInput.value) || 0;
            elapsedTime = targetSeconds * 1000;
        }
    } else if (currentMode === 'count-up') {
        targetSeconds = parseInt(targetTimeInput.value) || 0;
    }
    
    timerId = requestAnimationFrame(tick);
}

function stopTimer(shouldBeep = true) {
    isRunning = false;
    cancelAnimationFrame(timerId);
    lastTime = 0;
    if (shouldBeep) {
        beep(600, 440, 'square'); // Long stop/finish beep
    }
}

function resetTimer() {
    stopTimer(false);
    elapsedTime = 0;
    updateDisplay(0);
}

// Event Listeners
startBtn.addEventListener('click', startTimer);
stopBtn.addEventListener('click', stopTimer);
resetBtn.addEventListener('click', resetTimer);

modeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        currentMode = e.target.value;
        if (currentMode === 'count-up' || currentMode === 'count-down') {
            inputSection.style.display = 'block';
        } else {
            inputSection.style.display = 'none';
        }
        resetTimer();
    });
});

// Initial Setup
updateDisplay(0);
inputSection.style.display = 'none'; // Default is chronometer
