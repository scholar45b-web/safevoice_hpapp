import { describe, expect, it, jest } from '@jest/globals';
jest.mock('expo-notifications', () => ({}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
import { routeForCallNote } from '../callNotes';

describe('routeForCallNote', () => {
  it('opens the client profile for our prompt', () => {
    expect(routeForCallNote({ kind: 'call-notes', clientId: 'c-12' })).toBe('/clients/c-12');
  });
  it('ignores other notifications and bad data', () => {
    expect(routeForCallNote({ kind: 'other', clientId: 'c-12' })).toBeNull();
    expect(routeForCallNote({ kind: 'call-notes', clientId: '' })).toBeNull();
    expect(routeForCallNote({ kind: 'call-notes', clientId: 5 })).toBeNull();
    expect(routeForCallNote(null)).toBeNull();
  });
  it('opens Reports for a finished recording', () => {
    expect(routeForCallNote({ kind: 'recording-ready' })).toBe('/voice-notes');
  });
  it('escapes the id', () => {
    expect(routeForCallNote({ kind: 'call-notes', clientId: 'a/b' })).toBe('/clients/a%2Fb');
  });
});
