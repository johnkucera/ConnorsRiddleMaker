import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';

interface SpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onaudiostart: (() => void) | null;
  onaudioend: (() => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionConstructor = new () => SpeechRecognition;

function getRecognition(): RecognitionConstructor | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const browser = window as Window & {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

interface SpeechSession {
  recognition: SpeechRecognition;
  timeout?: ReturnType<typeof setTimeout>;
  unsubscribe: () => void;
  requestResult: () => void;
}

type SpeechPhase = 'idle' | 'starting' | 'listening' | 'processing';

const speechErrors: Record<string, string> = {
  'no-speech': 'No speech detected. Wait for “Listening…” before you speak.',
  'not-allowed': 'Microphone access is blocked. Allow it in your browser’s site settings.',
  'audio-capture': 'The browser couldn’t use a microphone. Check your audio input.',
  network: 'The browser couldn’t reach its speech service. Try opening the app in Chrome or Safari directly.',
  'service-not-allowed': 'Voice input is unavailable in this browser. Try opening the app in Chrome or Safari directly.',
  'language-not-supported': 'English voice input is unavailable. You can still type your guess.',
};

export function useSpeechInput(onTranscript: (text: string) => void) {
  const navigation = useNavigation();
  const session = useRef<SpeechSession | null>(null);
  const [supported, setSupported] = useState(false);
  const [phase, setPhase] = useState<SpeechPhase>('idle');
  const [speechFeedback, setSpeechFeedback] = useState('');

  const endSession = useCallback((abort: boolean) => {
    const active = session.current;
    if (!active) return;

    session.current = null;
    clearTimeout(active.timeout);
    active.unsubscribe();
    active.recognition.onaudiostart = null;
    active.recognition.onaudioend = null;
    active.recognition.onresult = null;
    active.recognition.onerror = null;
    active.recognition.onend = null;
    if (abort) {
      try {
        active.recognition.abort();
      } catch {
        // Some browsers already stop recognition when the input loses focus.
      }
    }
  }, []);

  useEffect(() => {
    setSupported(Boolean(getRecognition()));
    return () => endSession(true);
  }, [endSession]);

  function stopListening() {
    endSession(true);
    setPhase('idle');
    setSpeechFeedback('');
  }

  function toggleListening() {
    const current = session.current;
    if (current) {
      if (phase === 'starting') stopListening();
      if (phase === 'listening') current.requestResult();
      return;
    }
    const Recognition = getRecognition();
    if (!Recognition) return;

    const recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;
    let transcript = '';
    let processing = false;

    function finish(message: string, abort = false, keepTranscript = true) {
      if (session.current?.recognition !== recognition) return;
      endSession(abort);
      setPhase('idle');
      if (keepTranscript && transcript) {
        onTranscript(transcript);
        setSpeechFeedback('');
      } else {
        setSpeechFeedback(message);
      }
    }

    function setTimeoutFor(callback: () => void, delay: number) {
      const active = session.current;
      if (active?.recognition !== recognition) return;
      clearTimeout(active.timeout);
      active.timeout = setTimeout(callback, delay);
    }

    function waitForResult() {
      if (session.current?.recognition !== recognition || processing) return;
      processing = true;
      setPhase('processing');
      setSpeechFeedback('Checking what the mic heard…');
      setTimeoutFor(() => finish('The browser didn’t return a guess. Try again or type it.', true), 8000);
    }

    function requestResult() {
      if (processing) return;
      waitForResult();
      recognition.stop();
    }

    recognition.onaudiostart = () => {
      if (session.current?.recognition !== recognition) return;
      setPhase('listening');
      setSpeechFeedback('Listening… Say your guess.');
      setTimeoutFor(requestResult, 20000);
    };
    recognition.onaudioend = waitForResult;
    recognition.onresult = event => {
      if (session.current?.recognition !== recognition) return;
      const result = Array.from(event.results, entry => entry[0]?.transcript.trim()).filter(Boolean).join(' ');
      if (result) {
        transcript = result;
        setSpeechFeedback(`Heard: ${result}`);
      }
    };
    recognition.onerror = event => finish(speechErrors[event.error] ?? 'Voice input stopped. Try again or type your guess.');
    recognition.onend = () => finish('I didn’t catch that. Try again or type your guess.');

    session.current = {
      recognition,
      requestResult,
      unsubscribe: navigation.addListener('blur', () => finish('', true, false)),
    };
    setPhase('starting');
    setSpeechFeedback('Waiting for the microphone…');
    setTimeoutFor(() => finish('The microphone didn’t start. Check your browser permissions and try again.', true), 30000);

    try {
      recognition.start();
    } catch {
      finish('The mic is unavailable. You can still type your guess.');
    }
  }

  return { supported, phase, speechFeedback, stopListening, toggleListening };
}
