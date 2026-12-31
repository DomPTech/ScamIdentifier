import { isRunningInExpoGo } from 'expo';
import { type ExpoSpeechRecognitionOptions } from "expo-speech-recognition";
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

// Speech recognition doesn't work on Expo Go 
const isExpoGo = isRunningInExpoGo();

export enum SpeechStatus {
  IDLE,
  PREPARING,
  LISTENING,
}

const PAUSE_BUFFER_MS = 3000;

const RECOGNITION_OPTIONS: ExpoSpeechRecognitionOptions = {
  lang: "en-US",
  interimResults: true,
  maxAlternatives: 1,
  continuous: true,
  requiresOnDeviceRecognition: true,
  addsPunctuation: true,
  // contextualStrings: ["Carlsen", "Nepomniachtchi", "Praggnanandhaa"],
  androidIntentOptions: {
    EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
  },
  // TODO: Add audio source so people can upload their transcripts
  // audioSource: {
  //   uri: undefined,
  // },
};

export function useSpeechToText(onTranscript: (text: string) => void) {
  const [status, setStatus] = useState<SpeechStatus>(SpeechStatus.IDLE);
  const [error, setError] = useState<string | null>(null);

  // console.log(isExpoGo);
  // console.log(Constants.executionEnvironment);
  if (isExpoGo) {
    return {
      status: SpeechStatus.IDLE,
      error: "Expo Go doesn't support speech recognition.",
      supported: false,
      start: () => {},
      stop: () => {},
    }
  }

  const { ExpoSpeechRecognitionModule }: typeof import("expo-speech-recognition") = require("expo-speech-recognition");

  const [supported] = useState(
    () => ExpoSpeechRecognitionModule?.isRecognitionAvailable() ?? false
  );

  const finalizedRef = useRef('');
  const listeningRef = useRef(false);
  const stoppedByUserRef = useRef(false);
  const hasSpokenRef = useRef(false);
  const retriedColdStartRef = useRef(false);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef(onTranscript);

  const clearPauseTimer = useCallback(() => {
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  const resetPauseTimer = useCallback(() => {
    clearPauseTimer();
    pauseTimerRef.current = setTimeout(() => {
      pauseTimerRef.current = null;
      if (listeningRef.current) {
        stoppedByUserRef.current = true;
        // Stop capturing audio (and emit a final result if there is one)
        ExpoSpeechRecognitionModule.stop();
      }
    }, PAUSE_BUFFER_MS);
  }, [clearPauseTimer]);

  useEffect(() => {
    callbackRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    // Register event listeners
    const startListener = ExpoSpeechRecognitionModule.addListener("start", () => {
      console.log("Speech recognition started");
      resetPauseTimer();
    });

    const endListener = ExpoSpeechRecognitionModule.addListener("end", () => {
      console.log("Speech recognition ended");
      // From testing it seems like first-run warmup can immediately end the recognition before any speech is heard
      if (!stoppedByUserRef.current && !hasSpokenRef.current && !retriedColdStartRef.current) {
        retriedColdStartRef.current = true;
        try {
          ExpoSpeechRecognitionModule.start(RECOGNITION_OPTIONS);
          return;
        } catch {
          // Fall through to idle cleanup
        }
      }
      listeningRef.current = false;
      clearPauseTimer();
      setStatus(SpeechStatus.IDLE);
    });

    const resultListener = ExpoSpeechRecognitionModule.addListener(
      "result",
      (event) => {
        // event.results is an array of results (e.g. `[{ transcript: "hello", confidence: 0.5, segments: [] }]`)
        // console.log("results:", event.results, "final:", event.isFinal);
        hasSpokenRef.current = true;
        resetPauseTimer();
        const interim = event.results[0]?.transcript ?? '';
        const combined = finalizedRef.current
          ? `${finalizedRef.current} ${interim}`
          : interim;
        callbackRef.current(combined);
        if (event.isFinal) {
          finalizedRef.current = combined;
        }
      },
    );

    const errorListener = ExpoSpeechRecognitionModule.addListener(
      "error",
      (event) => {
        console.log("error code:", event.error, "error message:", event.message);
        switch (event.error) {
          // Transient or caused by our own stop(); the end handler transitions to idle
          case 'aborted':
          case 'busy':
          case 'no-speech':
          case 'speech-timeout':
            return;
          case 'not-allowed':
            setError('Microphone access was blocked. Enable it in your browser or device Settings to speak your message.');
            break;
          case 'service-not-allowed':
          case 'language-not-supported':
            setError("Voice input isn't available on this device. You can paste or type the message instead.");
            break;
          case 'network':
            setError('Voice input needs an internet connection right now. You can paste or type the message instead.');
            break;
          case 'audio-capture':
            setError('I could not hear anything. Please check your microphone and try again.');
            break;
          default:
            setError('Voice input stopped. Tap the button to try again.');
        }
        listeningRef.current = false;
        clearPauseTimer();
        setStatus(SpeechStatus.IDLE);
      },
    );

    return () => {
      startListener.remove();
      endListener.remove();
      resultListener.remove();
      errorListener.remove();
      const wasListening = listeningRef.current;
      stoppedByUserRef.current = true;
      listeningRef.current = false;
      clearPauseTimer();
      // Immediately cancel speech recognition (does not process the final result)
      if (wasListening) ExpoSpeechRecognitionModule.abort();
    };
  }, [clearPauseTimer, resetPauseTimer]);

  const start = useCallback(async () => {
    if (listeningRef.current) return;
    setError(null);
    finalizedRef.current = '';
    stoppedByUserRef.current = false;
    hasSpokenRef.current = false;
    retriedColdStartRef.current = false;
    clearPauseTimer();
    setStatus(SpeechStatus.PREPARING);

    if (!ExpoSpeechRecognitionModule || !ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
      setStatus(SpeechStatus.IDLE);
      setError("Voice input isn't available on this device. You can paste or type the message instead.");
      return;
    }

    if (Platform.OS !== 'web') {
      const permissions = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permissions.granted) {
        setStatus(SpeechStatus.IDLE);
        setError(
          permissions.canAskAgain
            ? 'Voice input needs microphone access. Please allow it when asked, then try again.'
            : 'Microphone access was blocked. Enable it in Settings to speak your message.'
        );
        return;
      }
    }

    try {
      // Start speech recognition
      ExpoSpeechRecognitionModule.start(RECOGNITION_OPTIONS);
      listeningRef.current = true;
      setStatus(SpeechStatus.LISTENING);
    } catch {
      clearPauseTimer();
      setStatus(SpeechStatus.IDLE);
      setError('Voice input could not start. Please try again.');
    }
  }, [clearPauseTimer]);

  const stop = useCallback(() => {
    stoppedByUserRef.current = true;
    clearPauseTimer();
    if (listeningRef.current) {
      // Stop capturing audio (and emit a final result if there is one)
      ExpoSpeechRecognitionModule.stop();
    } else {
      setStatus(SpeechStatus.IDLE);
    }
  }, [clearPauseTimer]);

  return { status, error, supported, start, stop };
}
