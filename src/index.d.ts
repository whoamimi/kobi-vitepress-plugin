import type { UserConfig } from 'vitepress';

export interface KobiOptions {
  /** The site's GitHub repository, as `owner/repo`. Blocks use it unless they name another. */
  repository?: string;
  /** Issuers' public keys that you trust, in PEM format. Needed to show a certificate. */
  publicKeys?: string[];
  /** Pages that show the reading pill: those that state `aiUse` (the default), all of them, or none. */
  pill?: 'stated' | 'all' | false;
  /** Address of the Kobi service that draws badges. */
  serviceUrl?: string;
}

/** Adds Kobi to a VitePress configuration. */
export function withKobi<T extends UserConfig<any>>(config: T, options?: KobiOptions): T;
export function withKobi<T extends UserConfig<any>>(config: Promise<T>, options?: KobiOptions): Promise<T>;
export function withKobi<T extends UserConfig<any>>(
  config: (...args: any[]) => T | Promise<T>,
  options?: KobiOptions
): (...args: any[]) => Promise<T>;

/** Checks a certificate file without contacting Kobi. It cannot know about revocations. */
export function verifyBundle(
  bundle: unknown,
  publicKeys: string[]
): { authentic: true; certificate: any } | { authentic: false; reason: string };
