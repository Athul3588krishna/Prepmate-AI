import { useRef, useState, useCallback } from 'react';

export function useVoiceInteraction() {
  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isRecognitionSupported = Boolean(SpeechRecognition);
  const isSynthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef(null);
  const startTimeRef = useRef(null);

  const startListening = useCallback(
    (onTranscript) => {
      if (!SpeechRecognition) {
        setVoiceError('Speech recognition is not supported in this browser. Use Chrome or Edge, or type your response.');
        return;
      }

      setVoiceError('');
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.continuous = false;
      recognitionRef.current = recognition;
      startTimeRef.current = Date.now();

      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = (event) => {
        setListening(false);
        setVoiceError(`Microphone error: ${event.error}`);
      };

      recognition.onresult = (event) => {
        const result = event.results?.[0]?.[0];
        if (!result) return;
        const transcript = result.transcript || '';
        const confidence = typeof result.confidence === 'number' ? Number(result.confidence.toFixed(2)) : undefined;
        const durationSec = Math.max(1, Math.round((Date.now() - (startTimeRef.current || Date.now())) / 1000));
        const wordCount = transcript.trim().split(/\s+/).filter(Boolean).length;
        const wpm = Math.round((wordCount / durationSec) * 60);

        onTranscript(transcript, { durationSec, wordCount, wpm, confidence });
      };

      recognition.start();
    },
    [SpeechRecognition]
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const speakText = useCallback(
    (text) => {
      if (!isSynthesisSupported || !text) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    },
    [isSynthesisSupported]
  );

  const stopSpeaking = useCallback(() => {
    if (isSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
  }, [isSynthesisSupported]);

  return {
    isRecognitionSupported,
    isSynthesisSupported,
    listening,
    voiceError,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
