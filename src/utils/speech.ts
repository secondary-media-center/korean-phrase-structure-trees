/**
 * Zero-token, local browser Korean pronunciation helper using Web Speech API (SpeechSynthesis).
 */
export function isKoreanSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopKoreanSpeech(): void {
  if (!isKoreanSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore speech engine errors
  }
}

export function speakKorean(
  text: string,
  options?: { slow?: boolean; onStart?: () => void; onEnd?: () => void }
): boolean {
  if (!isKoreanSpeechSupported()) return false;
  const clean = text.trim();
  if (!clean) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'ko-KR';
    utterance.rate = options?.slow ? 0.72 : 0.98;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const koVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('ko') && v.localService) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('ko'));
    if (koVoice) {
      utterance.voice = koVoice;
    }

    if (options?.onStart) utterance.onstart = options.onStart;
    if (options?.onEnd) {
      utterance.onend = options.onEnd;
      utterance.onerror = options.onEnd;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options?.onEnd?.();
    return false;
  }
}

export function speakEnglish(
  text: string,
  options?: { slow?: boolean; onStart?: () => void; onEnd?: () => void }
): boolean {
  if (!isKoreanSpeechSupported()) return false;
  const clean = text.trim();
  if (!clean) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'en-US';
    utterance.rate = options?.slow ? 0.78 : 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('en-us') && v.localService) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (enVoice) {
      utterance.voice = enVoice;
    }

    if (options?.onStart) utterance.onstart = options.onStart;
    if (options?.onEnd) {
      utterance.onend = options.onEnd;
      utterance.onerror = options.onEnd;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options?.onEnd?.();
    return false;
  }
}
