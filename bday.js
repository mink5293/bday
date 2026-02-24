const videoElement = document.getElementById('webcam');
const matchElement = document.getElementById('match');
const cakeElement = document.getElementById('cake');
const loadingText = document.getElementById('loading');
const container = document.getElementById('camera-container');
const greetingElement = document.getElementById('greeting');

const bdayAudio = document.getElementById('bday-audio');
const hornAudio = document.getElementById('horn-audio');
const greetAudio = document.getElementById('greet-audio');

let cakeState = 0; 
let currentMatchX = 700; // Starting closer to new bottom-right
let currentMatchY = 500; 
let targetMatchX = 700;
let targetMatchY = 500;

let audioContext, analyser, microphone;

async function setupMicrophone() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        microphone = audioContext.createMediaStreamSource(stream);
        microphone.connect(analyser);
        analyser.fftSize = 256;
        monitorAudio();
    } catch (err) {
        console.error("Mic access denied.", err);
    }
}

function monitorAudio() {
    if (!audioContext) return;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    function checkVolume() {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for(let i = 0; i < bufferLength; i++) { sum += dataArray[i]; }
        let averageVolume = sum / bufferLength;

        if (cakeState === 1 && averageVolume > 85) {
            blowOutCake();
        }
        requestAnimationFrame(checkVolume);
    }
    checkVolume();
}

const hands = new Hands({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});

hands.setOptions({
    maxNumHands: 1, 
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

hands.onResults((results) => {
    loadingText.style.display = 'none'; 
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const indexFinger = results.multiHandLandmarks[0][8];
        targetMatchX = (1 - indexFinger.x) * container.offsetWidth;
        targetMatchY = indexFinger.y * container.offsetHeight;
    }
});

const camera = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}); },
    /* UPDATED TO MATCH CSS */
    width: 800, 
    height: 600
});

camera.start();
setupMicrophone();

function animate() {
    currentMatchX += (targetMatchX - currentMatchX) * 0.15;
    currentMatchY += (targetMatchY - currentMatchY) * 0.15;

    matchElement.style.left = (currentMatchX - 10) + 'px'; 
    matchElement.style.top = (currentMatchY - 10) + 'px';

    if (cakeState === 0) {
        const matchRect = matchElement.getBoundingClientRect();
        const cakeRect = cakeElement.getBoundingClientRect();
        const flameX = matchRect.left;
        const flameY = matchRect.top;

        // Collision logic
        if (flameX > cakeRect.left && flameX < cakeRect.right &&
            flameY > cakeRect.top - 20 && flameY < cakeRect.top + 50) {
            lightCake();
        }
    }
    requestAnimationFrame(animate);
}
animate();

function lightCake() {
    cakeState = 1; 
    if(audioContext && audioContext.state === 'suspended') audioContext.resume();

    cakeElement.src = 'Assets/Lit_Cake.png';
    greetingElement.innerText = "Make a Wish!";
    greetingElement.classList.add('pop-in');
    matchElement.style.opacity = '0';

    hornAudio.play().catch(e => console.log("Audio blocked:", e));
}

function blowOutCake() {
    cakeState = 2; 
    cakeElement.src = 'Assets/Unlit_Cake.png';
    greetingElement.classList.remove('pop-in');
    
    setTimeout(() => {
        greetingElement.innerText = "Happy Birthday Nicos!";
        greetingElement.style.color = "#FFD700"; 
        greetingElement.classList.add('pop-in');
        
        greetAudio.play().catch(e => console.log("Audio blocked:", e));
        bdayAudio.play().catch(e => console.log("Audio blocked:", e));
    }, 50);

    startFireworks();
}

function startFireworks() {
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };
    function randomInRange(min, max) { return Math.random() * (max - min) + min; }

    setInterval(function() {
        confetti(Object.assign({}, defaults, { 
            particleCount: 20, 
            origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } 
        }));
        confetti(Object.assign({}, defaults, { 
            particleCount: 20, 
            origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } 
        }));
    }, 250); 
}