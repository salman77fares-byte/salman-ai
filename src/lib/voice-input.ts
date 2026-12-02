export type SpeechResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
export type SpeechEvent = { results: ArrayLike<SpeechResult> };
export interface SpeechRecognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
export type SpeechConstructor = new () => SpeechRecognizer;
export function speechConstructor(): SpeechConstructor | undefined {
  const w = window as unknown as { SpeechRecognition?: SpeechConstructor; webkitSpeechRecognition?: SpeechConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
// Results are a replacement snapshot, not new text to append at each interim event.
export function speechSnapshot(event: SpeechEvent): string {
  return Array.from(event.results, (r) => r[0]?.transcript ?? "").join(" ").replace(/\s+/g, " ").trim();
}
export function mergeDictation(base: string, transcript: string): string {
  return [base.trimEnd(), transcript.trim()].filter(Boolean).join(" ");
}
