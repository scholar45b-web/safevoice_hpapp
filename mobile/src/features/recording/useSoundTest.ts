import { AudioModule, createAudioPlayer, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { levelOf } from './levels';

export const TEST_SECONDS = 5;
type Step = 'idle' | 'recording' | 'playing' | 'done' | 'failed';

/**
 * The sound test in the consent pop-up: records 5 seconds, plays them back so the worker hears how clear the
 * client sounds, then deletes the clip. Nothing from the test is saved.
 */
export function useSoundTest() {
  const [level, setLevel] = useState(0);
  const { stream } = useAudioStream({ sampleRate: 16000, channels: 1, encoding: 'int16', onBuffer: (b) => setLevel(levelOf(b.data)) });
  const [step, setStep] = useState<Step>('idle');
  const [left, setLeft] = useState(TEST_SECONDS);
  const cancelled = useRef(false);

  useEffect(
    () => () => {
      cancelled.current = true;
      if (stream.isStreaming) stream.stop();
    },
    [stream],
  );

  const run = async () => {
    if (step === 'recording' || step === 'playing') return;
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) return setStep('failed');
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await stream.start();
      await stream.startFileRecordingAsync({ format: 'wav', directory: 'cache' });
      setStep('recording');
      for (let s = TEST_SECONDS; s > 0 && !cancelled.current; s--) {
        setLeft(s);
        await new Promise((r) => setTimeout(r, 1000));
      }
      const res = await stream.stopFileRecordingAsync();
      stream.stop();
      setLevel(0);
      if (cancelled.current) return;
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      setStep('playing');
      const player = createAudioPlayer({ uri: res.uri });
      player.play();
      await new Promise((r) => setTimeout(r, TEST_SECONDS * 1000 + 600));
      player.remove();
      new File(res.uri).delete();
      if (!cancelled.current) setStep('done');
    } catch {
      if (stream.isStreaming) stream.stop();
      setStep('failed');
    }
  };

  return { step, left, level, run };
}
