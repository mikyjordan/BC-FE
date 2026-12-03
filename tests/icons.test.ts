/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from '@jest/globals';
import * as lucide from 'lucide-react';
import { ICON_NAMES } from '../src/icons';
import { resolveIcon, toIconName } from '../src/icons/replaceable';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : [path.join(d, f)]));

describe('icone sostituibili dal Superadmin', () => {
  it('il sito usa le icone solo tramite src/icons (così ognuna è sostituibile)', () => {
    const direct = walk(SRC)
      .filter((f) => /\.tsx?$/.test(f) && !f.startsWith(path.join(SRC, 'icons')))
      .filter((f) => readFileSync(f, 'utf8').includes("from 'lucide-react'"))
      .map((f) => path.relative(SRC, f));
    expect(direct).toEqual([]);
  });

  it('ogni icona del sito esiste nella libreria', () => {
    for (const n of ICON_NAMES) expect([n, !!resolveIcon(lucide, n)]).toEqual([n, true]);
  });

  it('accetta i nomi come nel codice o come sul sito delle icone', () => {
    expect(toIconName('piggy-bank')).toBe('PiggyBank');
    expect(toIconName(' PiggyBank ')).toBe('PiggyBank');
    expect(toIconName('piggyBank')).toBe('PiggyBank');
    expect(toIconName('arrow down 0 1')).toBe('ArrowDown01');
    expect(resolveIcon(lucide, 'PiggyBank')).not.toBeNull();
    expect(resolveIcon(lucide, 'NonEsiste')).toBeNull();
    expect(resolveIcon(lucide, 'Icon')).toBeNull();
    expect(resolveIcon(lucide, 'icons')).toBeNull();
    expect(resolveIcon(lucide, 'createLucideIcon')).toBeNull();
  });
});
