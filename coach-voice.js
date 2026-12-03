// Speak only transitions from the same lesson state used by the on-screen coach.
export class CoachVoice {
  constructor(synthesis = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance) {
    this.synthesis = synthesis;
    this.Utterance = Utterance;
    this.lastStage = null;
    this.current = null;
  }

  get available() {
    return typeof this.synthesis?.speak === 'function' && typeof this.Utterance === 'function';
  }

  stop() {
    if (!this.current) return;
    this.current = null;
    try { this.synthesis.cancel(); } catch { /* The device may have lost its speech service. */ }
  }

  reset() {
    this.stop();
    this.lastStage = null;
  }

  announce(stage, title) {
    if (!this.available || this.lastStage === stage) return;
    this.lastStage = stage;
    this.stop();
    try {
      const line = new this.Utterance(title);
      line.lang = 'zh-TW';
      const voices = this.synthesis.getVoices();
      const voice = voices.find(v => v.localService && /^zh[-_]TW/i.test(v.lang))
        ?? voices.find(v => v.localService && /^zh[-_](?:Hant|HK|MO)/i.test(v.lang));
      if (voice) line.voice = voice;
      line.onend = line.onerror = () => {
        if (this.current === line) this.current = null;
      };
      this.current = line;
      this.synthesis.speak(line);
    } catch {
      this.current = null;
    }
  }
}
