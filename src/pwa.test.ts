/// <reference types="node" />
import { readFileSync, existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import vm from 'node:vm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerServiceWorker } from './pwa'

const root = resolve(import.meta.dirname, '..')
const read = (p: string) => readFileSync(resolve(root, p), 'utf8')

describe('web app manifest', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'))

  it('names the app and starts at the home screen, with relative paths so any address works', () => {
    expect(manifest.name).toBe('Chicago Housing Finder')
    expect(manifest.short_name).toBe('Housing Finder')
    expect(manifest.short_name.length).toBeLessThanOrEqual(18)
    expect(manifest.display).toBe('standalone')
    expect(manifest.start_url).toBe('./')
    expect(manifest.scope).toBe('./')
  })

  it('has icons that exist at the sizes they claim, including a maskable one', () => {
    const sizes = new Set<string>()
    for (const icon of manifest.icons) {
      const file = resolve(root, 'public', icon.src)
      expect(existsSync(file)).toBe(true)
      expect(statSync(file).size).toBeGreaterThan(500)
      expect(icon.src.startsWith('/')).toBe(false)
      // A PNG records its width and height at bytes 16 to 24.
      const png = readFileSync(file)
      const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)]
      expect(`${w}x${h}`).toBe(icon.sizes)
      sizes.add(icon.sizes + ':' + icon.purpose)
    }
    expect(sizes).toContain('192x192:any')
    expect(sizes).toContain('512x512:any')
    expect(sizes).toContain('512x512:maskable')
  })

  it('has a colour and a description', () => {
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i)
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i)
    expect(manifest.description.length).toBeGreaterThan(20)
  })
})

describe('the page', () => {
  const html = read('index.html')
  it('links the manifest, the phone home-screen icon and the theme colour', () => {
    expect(html).toContain('<link rel="manifest" href="./manifest.webmanifest" />')
    expect(html).toMatch(/<link rel="apple-touch-icon" href="\.\/apple-touch-icon\.png"/)
    expect(html).toMatch(/<meta name="theme-color" content="#000000"/)
    expect(existsSync(resolve(root, 'public/apple-touch-icon.png'))).toBe(true)
  })
})

describe('hosting headers', () => {
  const headers = JSON.parse(read('firebase.json')).hosting.headers as { source: string; headers: { key: string; value: string }[] }[]
  it('never lets the service worker or the manifest be cached for long, so updates arrive', () => {
    for (const source of ['/sw.js', '/manifest.webmanifest']) {
      const rule = headers.find((h) => h.source === source)
      expect(rule?.headers).toContainEqual({ key: 'Cache-Control', value: 'no-cache' })
    }
  })
})

describe('registerServiceWorker', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker')
  // Each test's "load" listener must go away afterwards, or the next test's load event would trigger it too.
  const spy = vi.spyOn(window, 'addEventListener')
  afterEach(() => {
    for (const [type, fn] of spy.mock.calls) if (type === 'load') window.removeEventListener('load', fn as EventListener)
    spy.mockClear()
    if (original) Object.defineProperty(navigator, 'serviceWorker', original)
    else Reflect.deleteProperty(navigator, 'serviceWorker')
  })

  it('registers the worker after the page has loaded, when enabled', () => {
    const register = vi.fn().mockResolvedValue({})
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { register } })
    registerServiceWorker(true)
    expect(register).not.toHaveBeenCalled()
    window.dispatchEvent(new Event('load'))
    expect(register).toHaveBeenCalledWith('./sw.js')
  })

  it('does nothing when disabled (development), or when the browser has no service workers', () => {
    const register = vi.fn().mockResolvedValue({})
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { register } })
    registerServiceWorker(false)
    window.dispatchEvent(new Event('load'))
    expect(register).not.toHaveBeenCalled()
    Reflect.deleteProperty(navigator, 'serviceWorker')
    expect(() => registerServiceWorker(true)).not.toThrow()
  })

  it('shrugs off a failed registration', async () => {
    const register = vi.fn().mockRejectedValue(new Error('blocked'))
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { register } })
    registerServiceWorker(true)
    window.dispatchEvent(new Event('load'))
    await Promise.resolve()
    expect(register).toHaveBeenCalled()
  })
})

// Runs public/sw.js in a bare environment with a pretend browser cache, and sends it requests.
function loadWorker(network: (req: FakeRequest) => Promise<Response>) {
  const store = new Map<string, Response>()
  const handlers: Record<string, (e: unknown) => void> = {}
  const calls = { skipWaiting: 0, claim: 0 }
  const key = (r: { url: string } | string) => (typeof r === 'string' ? new URL(r, 'https://example.org/').href : r.url)
  const cache = {
    put: async (r: FakeRequest, res: Response) => void store.set(key(r), res),
    keys: async () => [...store.keys()].map((k) => req(k)),
    delete: async (r: FakeRequest | string) => store.delete(key(r)),
  }
  const caches = {
    open: async () => cache,
    match: async (r: FakeRequest | string) => store.get(key(r))?.clone(),
    keys: async () => ['old-cache', 'cah-shell-v1', 'cah-shell-v2'],
    delete: vi.fn(async () => true),
  }
  const scope = {
    addEventListener: (type: string, fn: (e: unknown) => void) => void (handlers[type] = fn),
    skipWaiting: () => void calls.skipWaiting++,
    clients: { claim: async () => void calls.claim++ },
    location: new URL('https://example.org/'),
  }
  vm.runInNewContext(read('public/sw.js'), { self: scope, caches, fetch: network, URL, Response, Promise, Math })
  async function send(request: FakeRequest): Promise<Response | 'ignored'> {
    let answered: Promise<Response> | undefined
    handlers.fetch({ request, respondWith: (p: Promise<Response>) => void (answered = p) })
    return answered ? await answered : 'ignored'
  }
  return { send, handlers, store, caches, calls }
}

// Node cannot build a request in "navigate" mode (only a browser does), so requests are plain objects with what the worker reads.
type FakeRequest = { url: string; method: string; mode: string }
const req = (url: string, mode = 'no-cors', method = 'GET'): FakeRequest => ({ url, method, mode })
const page = req('https://example.org/', 'navigate')
const asset = req('https://example.org/assets/index-abc123.js')

describe('service worker (public/sw.js)', () => {
  it('takes over straight away on install and activate, and removes other versions\' caches', async () => {
    const w = loadWorker(async () => new Response('x'))
    w.handlers.install({})
    expect(w.calls.skipWaiting).toBe(1)
    let done: Promise<void> | undefined
    w.handlers.activate({ waitUntil: (p: Promise<void>) => void (done = p) })
    await done
    expect(w.caches.delete).toHaveBeenCalledWith('old-cache')
    expect(w.caches.delete).toHaveBeenCalledWith('cah-shell-v1')
    expect(w.caches.delete).not.toHaveBeenCalledWith('cah-shell-v2')
    expect(w.calls.claim).toBe(1)
  })

  it('asks the network for the page first, so a new version is picked up', async () => {
    const w = loadWorker(async () => new Response('fresh page'))
    const res = (await w.send(page)) as Response
    expect(await res.text()).toBe('fresh page')
  })

  it('serves the saved page when the network fails', async () => {
    let online = true
    const w = loadWorker(async () => {
      if (!online) throw new TypeError('offline')
      return new Response('saved page')
    })
    await w.send(page)
    online = false
    const res = (await w.send(page)) as Response
    expect(await res.text()).toBe('saved page')
  })

  it('serves the saved home page for another address when offline, and fails if nothing is saved', async () => {
    let online = true
    const w = loadWorker(async () => {
      if (!online) throw new TypeError('offline')
      return new Response('home')
    })
    await expect(w.send(req('https://example.org/other', 'navigate'))).resolves.toBeDefined()
    online = false
    const empty = loadWorker(async () => {
      throw new TypeError('offline')
    })
    await expect(empty.send(page)).rejects.toThrow()
  })

  it('serves app files from the saved copy first, and saves them the first time', async () => {
    let fetched = 0
    const w = loadWorker(async () => {
      fetched++
      return new Response('script')
    })
    await w.send(asset)
    const res = (await w.send(asset)) as Response
    expect(await res.text()).toBe('script')
    expect(fetched).toBe(1)
  })

  it('asks the network first for files whose name stays the same when they change (the install settings, icons), so a rename reaches people', async () => {
    let version = 'old name'
    const w = loadWorker(async () => new Response(version))
    const manifest = req('https://example.org/manifest.webmanifest')
    expect(await ((await w.send(manifest)) as Response).text()).toBe('old name')
    version = 'new name'
    expect(await ((await w.send(manifest)) as Response).text()).toBe('new name')
  })

  it('serves those files from the saved copy when offline, but never answers a missing icon with the home page', async () => {
    let online = true
    const w = loadWorker(async () => {
      if (!online) throw new TypeError('offline')
      return new Response('icon bytes')
    })
    const icon = req('https://example.org/icons/icon-192.png')
    await w.send(icon)
    await w.send(page)
    online = false
    expect(await ((await w.send(icon)) as Response).text()).toBe('icon bytes')
    await expect(w.send(req('https://example.org/icons/never-saved.png'))).rejects.toThrow()
  })

  it('does not save failed responses', async () => {
    const w = loadWorker(async () => new Response('nope', { status: 500 }))
    await w.send(asset)
    expect(w.store.size).toBe(0)
  })

  it('leaves other sites, non-GET requests and other files alone', async () => {
    const w = loadWorker(async () => new Response('x'))
    expect(await w.send(req('https://data.cityofchicago.org/resource/uahe-iimk.json'))).toBe('ignored')
    expect(await w.send(req('https://example.org/assets/x.js', 'no-cors', 'POST'))).toBe('ignored')
    expect(await w.send(req('https://example.org/api/something'))).toBe('ignored')
    // Map tiles are pictures from another site: they look like app files by name, but are not the app's to keep.
    expect(await w.send(req('https://tile.openstreetmap.org/12/1050/1512.png'))).toBe('ignored')
    expect(await w.send(req('https://elsewhere.example/assets/app.js'))).toBe('ignored')
  })

  it('keeps only the most recent files', async () => {
    const w = loadWorker(async () => new Response('x'))
    for (let i = 0; i < 90; i++) await w.send(req(`https://example.org/assets/file-${i}.js`))
    expect(w.store.size).toBeLessThanOrEqual(80)
    expect(w.store.has('https://example.org/assets/file-89.js')).toBe(true)
    expect(w.store.has('https://example.org/assets/file-0.js')).toBe(false)
  })
})
