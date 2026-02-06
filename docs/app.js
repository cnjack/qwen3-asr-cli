const toggleBtn = document.getElementById('toggleRecordBtn');
const canvas = document.getElementById('visualizer');
const timerElement = document.getElementById('timer');
const statusMessage = document.getElementById('statusMessage');
const recordingsContainer = document.getElementById('recordingsContainer');
const micSelect = document.getElementById('micSelect');

let audioContext;
let mediaStream;
let sourceNode;
let analyserNode;
let mediaRecorder;
let chunks = [];
let isRecording = false;
let startTime;
let timerInterval;

// Canvas setup
const canvasCtx = canvas.getContext('2d');
let animationId;

// Initialize devices
async function initDevices() {
    try {
        // Request permission primarily to list labels
        await navigator.mediaDevices.getUserMedia({ audio: true });
        const devices = await navigator.mediaDevices.enumerateDevices();
        const audioInputs = devices.filter(device => device.kind === 'audioinput');
        
        micSelect.innerHTML = '';
        
        audioInputs.forEach(device => {
            const option = document.createElement('option');
            option.value = device.deviceId;
            option.text = device.label || `Microphone ${micSelect.length + 1}`;
            micSelect.appendChild(option);
        });

        // Save selection
        const savedId = localStorage.getItem('selectedMicId');
        if (savedId && [...micSelect.options].some(o => o.value === savedId)) {
            micSelect.value = savedId;
        }

    } catch (err) {
        console.error('Error listing devices:', err);
        const option = document.createElement('option');
        option.text = "Default Microphone";
        micSelect.appendChild(option);
    }
}

// Listen for selection changes
micSelect.addEventListener('change', (e) => {
    localStorage.setItem('selectedMicId', e.target.value);
});

// Init on load
initDevices();

toggleBtn.addEventListener('click', async () => {
    if (isRecording) {
        await stopRecording();
    } else {
        await startRecording();
    }
});

function setStatus(msg) {
    statusMessage.textContent = msg;
}

async function startRecording() {
    try {
        const deviceId = micSelect.value;
        const constraints = {
            audio: {
                deviceId: deviceId ? { exact: deviceId } : undefined,
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        };

        // Init Audio Context for visualizer
        audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 44100 });
        if (audioContext.state === 'suspended') {
            await audioContext.resume();
        }

        mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        
        // Setup Visualizer
        sourceNode = audioContext.createMediaStreamSource(mediaStream);
        analyserNode = audioContext.createAnalyser();
        analyserNode.fftSize = 2048;
        sourceNode.connect(analyserNode);
        
        // Setup MediaRecorder
        let options = { mimeType: 'audio/webm;codecs=opus' };
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
             options = { mimeType: 'audio/webm' };
             if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                  options = undefined;
             }
        }
        
        mediaRecorder = new MediaRecorder(mediaStream, options);

        chunks = [];
        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
        };

        mediaRecorder.onstop = async () => {
             // Cleanup visualizer
            cancelAnimationFrame(animationId);
            if (sourceNode) sourceNode.disconnect();
            if (analyserNode) analyserNode.disconnect();
            if (audioContext) audioContext.close();
            // Stop tracks
            mediaStream.getTracks().forEach(track => track.stop());

            const blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' });
            createDownloadLink(blob, mediaRecorder.mimeType);
            setStatus('Ready to record');
        };

        mediaRecorder.start();
        isRecording = true;
        
        // Update UI
        updateUIState(true);
        startTimer();
        drawVisualizer();
        setStatus('Recording...');
        
    } catch (err) {
        console.error('Error starting recording:', err);
        setStatus('Could not access microphone');
    }
}

async function stopRecording() {
    if (!isRecording) return;
    isRecording = false;
    stopTimer();
    
    mediaRecorder.stop();
    updateUIState(false);
    setStatus('Finalizing recording...');
}

function updateUIState(recording) {
    if (recording) {
        toggleBtn.classList.add('recording');
        toggleBtn.innerHTML = '<i class="fa-solid fa-stop"></i>';
        toggleBtn.classList.remove('record-btn');
        toggleBtn.classList.add('stop-state');
        micSelect.disabled = true;
    } else {
        toggleBtn.classList.remove('recording');
        toggleBtn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
        toggleBtn.classList.add('record-btn');
        toggleBtn.classList.remove('stop-state');
        micSelect.disabled = false;
    }
}

function startTimer() {
    startTime = Date.now();
    timerInterval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const date = new Date(elapsed);
        const m = date.getMinutes().toString().padStart(2, '0');
        const s = date.getSeconds().toString().padStart(2, '0');
        timerElement.textContent = `${m}:${s}`;
    }, 100);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerElement.textContent = "00:00";
}

function drawVisualizer() {
    if (!isRecording) return;
    
    const bufferLength = analyserNode.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    analyserNode.getByteFrequencyData(dataArray);
    
    canvas.width = canvas.parentElement.offsetWidth;
    canvas.height = canvas.parentElement.offsetHeight;
    
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
    
    const barWidth = (canvas.width / bufferLength) * 2.5;
    let barHeight;
    let x = 0;
    
    const gradient = canvasCtx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#ec4899');
    gradient.addColorStop(1, '#6366f1');
    
    canvasCtx.fillStyle = gradient;
    
    for(let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2;
        const y = (canvas.height - barHeight) / 2;
        canvasCtx.fillRect(x, y, barWidth, barHeight);
        x += barWidth + 1;
    }
    
    animationId = requestAnimationFrame(drawVisualizer);
}

function createDownloadLink(blob, mimeType) {
    const url = URL.createObjectURL(blob);
    const date = new Date().toLocaleString();
    
    let extension = 'webm';
    if (mimeType && mimeType.includes('mp4')) extension = 'mp4';
    if (mimeType && mimeType.includes('ogg')) extension = 'ogg';
    
    const filename = `recording_${new Date().toISOString().slice(0,19).replace(/[:T]/g, '-')}.${extension}`;
    
    const item = document.createElement('div');
    item.className = 'recording-item';
    
    item.innerHTML = `
        <div class="recording-info">
            <span class="recording-name">${filename}</span>
            <span class="recording-date">${date}</span>
        </div>
        <div class="recording-actions">
            <button class="action-btn" onclick="playAudio('${url}')"><i class="fa-solid fa-play"></i></button>
            <a href="${url}" download="${filename}" class="action-btn" style="display:flex;align-items:center;justify-content:center;text-decoration:none;"><i class="fa-solid fa-download"></i></a>
        </div>
        <audio src="${url}" id="audio-${filename}" controls style="display:none"></audio>
    `;
    
    const emptyState = recordingsContainer.querySelector('.empty-state');
    if (emptyState) emptyState.remove();
    
    recordingsContainer.prepend(item);
}

// Global player helper
window.playAudio = function(url) {
    // Debug playback
    console.log("Playing:", url);
    const audio = new Audio();
    audio.src = url;
    
    audio.oncanplay = () => {
        console.log("Audio can play");
        audio.play().catch(e => {
            console.error("Playback failed (play):", e);
            alert("Playback failed: " + e.message);
        });
    };
    
    audio.onerror = (e) => {
        console.error("Audio error:", e, audio.error);
        alert("Error loading audio: " + (audio.error ? audio.error.message : "unknown"));
    };
    
    // Attempt play immediately as well
    audio.play().catch(e => console.log("Immediate play prevented (waiting for canplay):", e));
};
