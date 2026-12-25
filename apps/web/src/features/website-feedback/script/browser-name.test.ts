import { expect, it } from 'vitest'

import { readBrowserName } from './browser-name.ts'

const chrome =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'

it.each([
  [chrome, 'Chrome 143 on Windows'],
  [`${chrome} Edg/143.0.0.0`, 'Edge 143 on Windows'],
  [
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15',
    'Safari 26 on Mac',
  ],
  [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1',
    'Chrome 143 on iPhone',
  ],
  ['curl/8', 'Unknown browser'],
])('reads %s', (userAgent, name) => expect(readBrowserName(userAgent)).toBe(name))
