import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

beforeEach(() => {
  // Cookies persist across jsdom tests in the same file. The CSRF reader is
  // cookie-backed, so leaking one test's token into the next would let a broken
  // implementation pass by accident.
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0]?.trim();
    if (name) document.cookie = `${name}=; Max-Age=0; path=/`;
  }
});

afterEach(() => {
  cleanup();
});
