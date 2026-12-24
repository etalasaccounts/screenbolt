import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { expect, test } from 'vitest'

/** Enforces the import rules in docs/standards/architecture.md. */

const sourceDir = 'src'
const importPath = /(?:from|import)\s*\(?\s*['"]((?:#\/|\.{1,2}\/)[^'"?]+)/g

type Import = { from: string; to: string }

const imports: Import[] = readdirSync(sourceDir, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.gen.ts'))
  .flatMap((file) =>
    [...readFileSync(join(sourceDir, file), 'utf8').matchAll(importPath)].map(([, path = '']) => ({
      from: file,
      to: path.startsWith('#/') ? path.slice(2) : relative('.', join(dirname(file), path)),
    })),
  )

const layerOf = (path: string) => path.split('/')[0]
const featureOf = (path: string) => (layerOf(path) === 'features' ? path.split('/')[1] : undefined)
const describe = ({ from, to }: Import) => `${from} imports ${to}`

test('finds imports to check', () => {
  expect(imports.length).toBeGreaterThan(0)
})

test('shared code does not depend on features or routes', () => {
  const violations = imports.filter(
    ({ from, to }) => layerOf(from) === 'shared' && ['features', 'routes'].includes(layerOf(to) ?? ''),
  )
  expect(violations.map(describe)).toEqual([])
})

test('features do not depend on routes or on other features', () => {
  const violations = imports.filter(({ from, to }) => {
    const feature = featureOf(from)
    if (!feature) return false
    return layerOf(to) === 'routes' || (layerOf(to) === 'features' && featureOf(to) !== feature)
  })
  expect(violations.map(describe)).toEqual([])
})
