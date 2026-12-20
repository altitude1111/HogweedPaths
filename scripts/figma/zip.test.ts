import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readZip } from './zip.ts'

// The plugin window's zip writer, taken from ui.html as it ships.
const html = readFileSync('figma-plugin/ui.html', 'utf8')
const source = /\/\* zip:start[^*]*\*\/([\s\S]*?)\/\* zip:end \*\//.exec(html)![1]
const { makeZip } = new Function(`${source}; return { makeZip, crc32 }`)() as {
  makeZip: (entries: { path: string; data: Uint8Array }[]) => Promise<Uint8Array[]>
}

async function zip(entries: { path: string; data: Uint8Array }[]): Promise<Buffer> {
  return Buffer.concat(await makeZip(entries))
}

describe('the plugin zip', () => {
  it('round-trips text and binary entries', async () => {
    const text = JSON.stringify({ hello: 'wörld', list: Array.from({ length: 2000 }, (_, i) => i) })
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5])
    const files = readZip(
      await zip([
        { path: 'raw/1-2.json', data: new TextEncoder().encode(text) },
        { path: 'screens/1-2.jpg', data: jpg },
        { path: 'empty.json', data: new Uint8Array() },
      ]),
    )
    expect([...files.keys()]).toEqual(['raw/1-2.json', 'screens/1-2.jpg', 'empty.json'])
    expect(files.get('raw/1-2.json')!.toString('utf8')).toBe(text)
    expect([...files.get('screens/1-2.jpg')!]).toEqual([...jpg])
    expect(files.get('empty.json')!.length).toBe(0)
  })

  it('deflates text and stores images', async () => {
    const text = new TextEncoder().encode('x'.repeat(10000))
    const bytes = await zip([
      { path: 'a.json', data: text },
      { path: 'b.png', data: new Uint8Array(1000) },
    ])
    expect(bytes.length).toBeLessThan(1300)
    // Compression method of each local header: 8 = deflate, 0 = stored.
    expect(bytes.readUInt16LE(8)).toBe(8)
    const second = bytes.indexOf('b.png') - 30
    expect(bytes.readUInt32LE(second)).toBe(0x04034b50)
    expect(bytes.readUInt16LE(second + 8)).toBe(0)
  })

  it('rejects a damaged entry', async () => {
    const bytes = await zip([{ path: 'a.png', data: new Uint8Array([1, 2, 3, 4]) }])
    bytes[30 + 'a.png'.length] ^= 0xff
    expect(() => readZip(bytes)).toThrow(/CRC/)
  })

  it('rejects a file that is not a zip', () => {
    expect(() => readZip(Buffer.from('not a zip at all, just some text'))).toThrow(/Not a zip/)
  })
})
