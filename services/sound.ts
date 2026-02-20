export const playAlertSound = (soundType: 'beep' | 'alarm' | 'chime' = 'beep', volume: number = 0.5) => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;

    const ctx = new AudioContext();
    const now = ctx.currentTime;
    
    // Create master gain for volume control
    const masterGain = ctx.createGain();
    masterGain.gain.value = volume;
    masterGain.connect(ctx.destination);

    if (soundType === 'beep') {
      // Original Double Beep
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(masterGain);

      osc.type = 'sine';

      // First beep
      osc.frequency.setValueAtTime(880, now); // A5
      osc.frequency.linearRampToValueAtTime(440, now + 0.1);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      // Second beep
      osc.frequency.setValueAtTime(880, now + 0.15); 
      osc.frequency.linearRampToValueAtTime(440, now + 0.25);
      
      gain.gain.setValueAtTime(0, now + 0.15);
      gain.gain.linearRampToValueAtTime(1, now + 0.17);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.start(now);
      osc.stop(now + 0.3);

    } else if (soundType === 'alarm') {
      // Siren / Alarm
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(masterGain);

      osc.type = 'sawtooth';
      
      // Modulate frequency
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.linearRampToValueAtTime(1200, now + 0.2);
      osc.frequency.linearRampToValueAtTime(600, now + 0.4);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.8, now + 0.05);
      gain.gain.setValueAtTime(0.8, now + 0.35);
      gain.gain.linearRampToValueAtTime(0, now + 0.4);

      osc.start(now);
      osc.stop(now + 0.45);

    } else if (soundType === 'chime') {
      // Soft Chime
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(masterGain);

      osc.type = 'triangle';
      
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.5);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.8, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

      osc.start(now);
      osc.stop(now + 1.6);
    }

  } catch (error) {
    console.error('Error playing alert sound:', error);
  }
};