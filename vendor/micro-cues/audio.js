// Each instance owns its context. Importing this module never opens an audio device.
const cues = {
  success: [[587.33, 0, .075], [880, .07, .12]],
  complete: [[523.25, 0, .08], [659.25, .075, .08], [783.99, .15, .16]],
  notice: [[659.25, 0, .11], [523.25, .15, .16]],
};

function cueVolume(volume) {
  return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : .15;
}

export function playCue(context, destination, name, volume = .15) {
  const level = cueVolume(volume);
  if (!level || context?.state !== 'running' || !Object.hasOwn(cues, name)) return false;
  const now = context.currentTime;
  try {
    for (const [frequency, offset, duration] of cues[name]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      const start = now + offset;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + .012);
      gain.gain.linearRampToValueAtTime(0, start + duration);
      oscillator.connect(gain);
      gain.connect(destination);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(start + duration);
    }
    return true;
  } catch {
    return false;
  }
}

export function createCuePlayer({ volume = .15 } = {}) {
  const level = cueVolume(volume);
  let context;
  let disposed = false;

  async function unlock() {
    if (disposed || !level) return false;
    try {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return false;
      if (!context || context.state === 'closed') context = new Context();
      if (context.state !== 'running') await context.resume();
      return !disposed && context?.state === 'running';
    } catch {
      return false;
    }
  }

  function play(name) {
    return !disposed && Boolean(context) && playCue(context, context.destination, name, level);
  }

  function dispose() {
    disposed = true;
    const current = context;
    context = undefined;
    if (current && current.state !== 'closed') void current.close().catch(() => {});
  }

  return { unlock, play, dispose };
}
