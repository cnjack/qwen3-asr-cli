importScripts('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js');

let mp3Encoder;
let sampleRate = 44100;

self.onmessage = function(e) {
    const { command, config, buffer } = e.data;
    
    switch(command) {
        case 'init':
            init(config);
            break;
        case 'encode':
            if (buffer) {
                encode(buffer);
            }
            break;
        case 'finish':
            finish();
            break;
    }
};

function init(config) {
    sampleRate = config.sampleRate || 44100;
    // lamejs.Mp3Encoder(channels, sampleRate, kbps)
    mp3Encoder = new lamejs.Mp3Encoder(1, sampleRate, 128);
}

function encode(floatBuffer) {
    // Convert Float32 to Int16
    // The buffer passed is a Float32Array from AudioContext
    const samples = convertFloatToInt16(floatBuffer);
    
    if (mp3Encoder) {
        const mp3buf = mp3Encoder.encodeBuffer(samples);
        if (mp3buf.length > 0) {
            self.postMessage({ type: 'data', buffer: mp3buf });
            // Store or stream? For simple recorder, we can accumulate here or in main thread.
            // But we actually only have one final Blob event in this simple version.
            // Accumulating in worker memory is easier.
            if (!self.mp3Data) self.mp3Data = [];
            self.mp3Data.push(mp3buf);
        }
    }
}

function finish() {
    if (mp3Encoder) {
        const mp3buf = mp3Encoder.flush();
        if (mp3buf.length > 0) {
            if (!self.mp3Data) self.mp3Data = [];
            self.mp3Data.push(mp3buf);
        }
        
        // Combine all buffers
        const blob = new Blob(self.mp3Data, { type: 'audio/mp3' });
        self.mp3Data = []; // Clear memory
        
        self.postMessage({ type: 'mp3', blob: blob });
    }
}

function convertFloatToInt16(float32Array) {
    const l = float32Array.length;
    const int16Array = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        // Clamp between -1 and 1
        let s = Math.max(-1, Math.min(1, float32Array[i]));
        // Scale to 16-bit integer range
        s = s < 0 ? s * 0x8000 : s * 0x7FFF;
        int16Array[i] = s;
    }
    return int16Array;
}
