import { describe, expect, it } from 'vitest';
import { extractYoutubeId, slugify } from './util';

describe('slugify', () => {
  it('normaliza acentos y espacios', () => {
    expect(slugify('  Guía de Instalación  ')).toBe('guia-de-instalacion');
  });
  it('colapsa símbolos', () => {
    expect(slugify('C++ & Node.js!!')).toBe('c-node-js');
  });
});

describe('extractYoutubeId', () => {
  it('acepta URL watch', () => {
    expect(extractYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });
  it('acepta youtu.be', () => {
    expect(extractYoutubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });
  it('acepta ID directo', () => {
    expect(extractYoutubeId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });
  it('rechaza basura', () => {
    expect(extractYoutubeId('no-es-youtube')).toBeNull();
  });
});
