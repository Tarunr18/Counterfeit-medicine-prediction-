let audioContext = null;
let isAudioInitialized = false;
let userInteracted = false;
let beepAudio = null;

export function initAudio() {
  if (!isAudioInitialized) {
    try {
      // Create audio context
      audioContext = new (window.AudioContext || window.webkitAudioContext());
      
      // Create audio element
      beepAudio = new Audio('/sounds/beep.mp3');
      beepAudio.preload = 'auto';
      
      isAudioInitialized = true;
      
      // Resume audio context if suspended
      if (audioContext.state === 'suspended') {
        audioContext.resume();
      }
    } catch (e) {
      console.error("Audio initialization failed:", e);
    }
  }
}

export function setUserInteracted() {
  userInteracted = true;
  initAudio();
}

export function playBeep() {
  if (!isAudioInitialized) {
    initAudio();
  }
  
  if (!beepAudio) {
    console.error("Audio not available");
    return false;
  }
  
  // Clone the audio element to allow multiple plays
  const beepClone = beepAudio.cloneNode();
  beepClone.volume = 0.5;
  
  // If audio context is suspended, resume it first
  if (audioContext && audioContext.state === 'suspended') {
    audioContext.resume().then(() => {
      beepClone.play().catch(e => {
        console.error("Audio play failed after resume:", e);
      });
    }).catch(e => {
      console.error("Failed to resume AudioContext:", e);
    });
  } else {
    beepClone.play().catch(e => {
      console.error("Audio play failed:", e);
    });
  }
  
  return true;
}