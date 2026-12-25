import type { ChristmasConfig } from "./christmas";

export type Cue = "lantern" | "star" | "ornament";
const cues: Record<Cue, { offset: number; duration: number; volume: number }> = {
  lantern: { offset: .04, duration: 0.74, volume: 4.3 },
  star: { offset: 3.06, duration: 1.22, volume: 4.8 },
  ornament: { offset: 5.8, duration: 0.78, volume: 8.2 },
};
const sceneVolumes = [0.26, 0.32, 0.38, 0.41, 0.44, 0.32, 0.2];

export class ExperienceAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private score?: AudioBuffer;
  private effects?: AudioBuffer;
  private finale?: AudioBuffer;
  private finalSource?: AudioBufferSourceNode;
  private finalPlayed = false;
  private finalTextComplete = false;
  private soundNodes = new Set<{ source: AudioBufferSourceNode; gain: GainNode }>();
  private repeat?: ReturnType<typeof setTimeout>;
  private activeScene = 0;
  private enabled = false;
  private initialized = false;
  private disposed = false;

  constructor(
    private music: ChristmasConfig["backgroundMusic"],
    private effectsSrc: string | null,
    private finalSrc?: string | null,
  ) {}

  async enable(on: boolean) {
    this.enabled = on;
    if (on && !this.initialized && !this.disposed) {
      this.initialized = true;
      const Audio = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) return;
      const context = this.context = new Audio();
      const master = this.master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      if (this.music) void this.decode(this.music.src).then((buffer) => {
        if (buffer && !this.disposed) {
          this.score = buffer;
          this.playChapter();
        }
      });
      if (this.effectsSrc) void this.decode(this.effectsSrc).then((buffer) => {
        if (buffer && !this.disposed) this.effects = buffer;
      });
      if (this.finalSrc) void this.decode(this.finalSrc).then((buffer) => {
        if (buffer && !this.disposed) {
          this.finale = buffer;
          this.playFinal();
        }
      });
    }
    if (!this.context || !this.master || this.disposed) return;
    if (on && this.context.state !== "running") await this.context.resume().catch(() => undefined);
    if (this.disposed) return;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.enabled ? 0.86 : 0, now, 0.12);
    this.playChapter();
    this.playFinal();
  }

  private async decode(src: string) {
    try {
      const r = await fetch(src);
      if (!r.ok) return;
      return await this.context?.decodeAudioData(await r.arrayBuffer());
    } catch {
      // An unavailable media file leaves the experience playable.
    }
  }

  scene(index: number) {
    this.finalTextComplete = false;
    if (index !== 7) {
      this.finalSource?.stop();
      this.finalSource = undefined;
      this.finalPlayed = false;
    }
    this.activeScene = index;
    this.playChapter();
    this.playFinal();
  }

  finaleReady() {
    this.finalTextComplete = true;
    this.playFinal();
  }

  private playFinal() {
    if (!this.finalTextComplete || this.activeScene !== 7 || this.finalPlayed || !this.enabled || !this.context || !this.master || !this.finale || this.disposed) return;
    const source = this.context.createBufferSource();
    source.buffer = this.finale;
    source.connect(this.master);
    source.onended = () => {
      source.disconnect();
      if (this.finalSource === source) this.finalSource = undefined;
    };
    this.finalSource = source;
    this.finalPlayed = true;
    source.start(this.context.currentTime + .4);
  }

  cue(name: Cue) {
    const context = this.context;
    if (!this.enabled || !context || !this.master || !this.effects) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const now = context.currentTime;
    const cue = cues[name];
    const duration = Math.min(cue.duration, this.effects.duration - cue.offset);
    if (duration <= 0) return;
    source.buffer = this.effects;
    source.connect(gain).connect(this.master);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(cue.volume, now + 0.027);
    gain.gain.setTargetAtTime(0, now + duration - 0.16, 0.05);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start(now, cue.offset, duration);
  }

  private playChapter() {
    clearTimeout(this.repeat);
    const context = this.context;
    const now = context?.currentTime ?? 0;
    for (const { source, gain } of this.soundNodes) {
      if (typeof gain.gain.cancelAndHoldAtTime === "function") gain.gain.cancelAndHoldAtTime(now);
      else {
        const volume = gain.gain.value;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(volume, now);
      }
      gain.gain.linearRampToValueAtTime(0, now + 0.9);
      source.stop(now + 0.93);
    }
    if (this.activeScene === 7 || !this.enabled || !context || !this.master || !this.score || this.disposed) return;

    const chapters = this.music?.chapters;
    const start = chapters?.[this.activeScene] ?? 0;
    const end = Math.min(chapters?.[this.activeScene + 1] ?? this.score.duration, this.score.duration);
    const length = end - start;
    if (length < 0.3 || start < 0) return;
    const fade = Math.min(1.65, length * 0.23);
    const volume = sceneVolumes[this.activeScene];

    const queue = () => {
      if (!this.score || !this.master || !this.enabled || this.disposed) return;
      const at = context.currentTime;
      const source = context.createBufferSource();
      const gain = context.createGain();
      const node = { source, gain };
      this.soundNodes.add(node);
      source.buffer = this.score;
      source.connect(gain).connect(this.master);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume, at + fade);
      gain.gain.setValueAtTime(volume, at + length - fade);
      gain.gain.linearRampToValueAtTime(0, at + length);
      source.onended = () => {
        this.soundNodes.delete(node);
        source.disconnect();
        gain.disconnect();
      };
      source.start(at, start, length);
      this.repeat = setTimeout(queue, (length - fade) * 1000);
    };
    queue();
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.repeat);
    this.soundNodes.clear();
    void this.context?.close().catch(() => undefined);
  }
}
