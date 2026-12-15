import { api, apiConfigured } from '@/api/client';
import { getSetting, setSetting } from '@/db/repo';
import { decodeOnDevice, modelDownloaded, onDeviceSupported } from './onDevice';
import { modelById } from './models';
import { phoneMemory } from './phone';
import { sentences, type Decoded } from './prompt';

/**
 * Translator setting (this phone only). Off by default: client words only leave the phone if the worker picks
 * the server engine, and even then IC and phone numbers are masked by the server before the model sees them.
 */
export type Engine = 'off' | 'device' | 'server' | 'auto';
export const ENGINE_LABEL: Record<Engine, string> = {
  off: 'Off',
  device: 'On this phone',
  server: 'Hope Place server',
  auto: 'Phone first, server if needed',
};

export async function getEngine(): Promise<Engine> {
  const v = await getSetting('translator.engine');
  return v === 'device' || v === 'server' || v === 'auto' ? v : 'off';
}
export const setEngine = (e: Engine) => setSetting('translator.engine', e);
export const getModelId = () => getSetting('translator.model');
export const setModelId = (id: string) => setSetting('translator.model', id);

export interface DecodeOutcome extends Decoded {
  engine: 'device' | 'server';
  model: string;
  ms: number;
}

async function viaServer(text: string): Promise<Decoded & { model: string }> {
  if (!apiConfigured()) throw new Error('No server address is set, so the server translator cannot be used.');
  const r = await api<Partial<Decoded> & { english: string; model: string }>('/ai/decode', { method: 'POST', body: JSON.stringify({ text }) }, 90000);
  // An older server answers without statements: fall back to one line per sentence.
  return { languages: [], unclear: [], ...r, statements: r.statements?.length ? r.statements : sentences(r.english) };
}

export async function decode(text: string): Promise<DecodeOutcome> {
  const engine = await getEngine();
  if (engine === 'off') throw new Error('The translator is off. Turn it on in Profile › Translator.');
  const modelId = await getModelId();
  const started = Date.now();
  const deviceReady = onDeviceSupported() && modelDownloaded(modelById(modelId, phoneMemory()));
  if (engine === 'device' || (engine === 'auto' && deviceReady)) {
    const r = await decodeOnDevice(text, modelId);
    return { ...r, engine: 'device', ms: Date.now() - started };
  }
  const r = await viaServer(text);
  return { ...r, engine: 'server', ms: Date.now() - started };
}
