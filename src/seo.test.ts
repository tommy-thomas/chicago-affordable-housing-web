import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SITE_NAME, SITE_URL } from './data/site'

// What search engines and link previews see before any script runs: index.html, robots.txt and sitemap.xml.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p: string) => readFileSync(resolve(root, p), 'utf8')
const html = new DOMParser().parseFromString(read('index.html'), 'text/html')
const meta = (key: string, by: 'name' | 'property' = 'name') => html.querySelector(`meta[${by}="${key}"]`)?.getAttribute('content') ?? ''
const HOME = `${SITE_URL}/`

describe('the page head', () => {
  it('has a title that names the website and says what it is, short enough not to be cut off', () => {
    expect(html.title.startsWith(SITE_NAME)).toBe(true)
    expect(html.title).toMatch(/affordable/i)
    expect(html.title.length).toBeLessThanOrEqual(60)
  })

  it('has a description that says what it does, in about a sentence or two', () => {
    const description = meta('description')
    expect(description.length).toBeGreaterThanOrEqual(70)
    expect(description.length).toBeLessThanOrEqual(160)
    expect(description).toMatch(/Chicago/)
    expect(description).toMatch(/affordable/i)
  })

  it('names one canonical address, the real one, so the old address and www never compete with it', () => {
    const links = [...html.querySelectorAll('link[rel="canonical"]')]
    expect(links).toHaveLength(1)
    expect(links[0].getAttribute('href')).toBe(HOME)
  })

  it('gives link previews (messages, email, social) the same title, description, address and a real picture', () => {
    expect(meta('og:title', 'property')).toBe(html.title)
    expect(meta('og:description', 'property')).toBe(meta('description'))
    expect(meta('og:url', 'property')).toBe(HOME)
    expect(meta('og:site_name', 'property')).toBe(SITE_NAME)
    expect(meta('og:type', 'property')).toBe('website')
    const image = meta('og:image', 'property')
    expect(image.startsWith(`${SITE_URL}/`)).toBe(true)
    expect(existsSync(resolve(root, 'public', image.slice(SITE_URL.length + 1)))).toBe(true)
    expect(meta('twitter:card')).toBe('summary')
  })

  it('describes the website to search engines as structured data that matches the page', () => {
    const script = html.querySelector('script[type="application/ld+json"]')
    expect(script).not.toBeNull()
    const data = JSON.parse(script?.textContent ?? '{}')
    expect(data['@context']).toBe('https://schema.org')
    expect(data['@type']).toBe('WebSite')
    expect(data.name).toBe(SITE_NAME)
    expect(data.url).toBe(HOME)
    expect(data.description).toBe(meta('description'))
    expect(data.isBasedOn).toMatch(/^https:\/\/data\.cityofchicago\.org\//)
  })

  it('does not stop search engines from reading the website', () => {
    expect(html.querySelector('meta[name="robots"]')).toBeNull()
    expect(read('index.html')).not.toMatch(/noindex/i)
  })
})

describe('the text in the page before the script loads', () => {
  const boot = html.querySelector('#root .boot')
  const text = boot?.textContent?.replace(/\s+/g, ' ').trim() ?? ''

  it('is one heading and a few sentences that say what the website is for, in the words people search', () => {
    expect(boot?.querySelectorAll('h1')).toHaveLength(1)
    expect(boot?.querySelector('h1')?.textContent).toBe(SITE_NAME)
    for (const word of ['affordable rental housing', 'Chicago', 'senior', 'veterans', 'supportive', 'SRO', 'ARO', 'City of Chicago']) {
      expect(text, word).toContain(word)
    }
  })

  it('says the City\'s list does not show availability, as the rest of the website does', () => {
    expect(text).toContain('does not show which apartments are available')
  })

  it('follows the wording rule: "website", never "app", "application", "tool" or "site"', () => {
    for (const words of [text, meta('description'), html.title]) expect(words).not.toMatch(/\b(app|application|tool|site)\b/i)
  })

  it('keeps out the old name, the owner\'s name and any email address', () => {
    for (const words of [text, read('index.html')]) {
      expect(words).not.toMatch(/Chicago Affordable Housing/)
      expect(words).not.toMatch(/[\w.+-]+@[\w-]+\.\w+/)
      expect(words).not.toMatch(/tommy/i)
    }
  })
})

describe('robots.txt and sitemap.xml', () => {
  const robots = read('public/robots.txt')
  const sitemap = new DOMParser().parseFromString(read('public/sitemap.xml'), 'application/xml')

  it('robots.txt lets everything be read and points to the sitemap at the real address', () => {
    expect(robots).toMatch(/^User-agent: \*$/m)
    expect(robots).toMatch(/^Allow: \/$/m)
    expect(robots).not.toMatch(/^Disallow:\s*\S/m)
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`)
  })

  it('the sitemap is valid and lists the home page at the real address, with no # addresses (search engines ignore them)', () => {
    expect(sitemap.querySelector('parsererror')).toBeNull()
    const locs = [...sitemap.querySelectorAll('url > loc')].map((l) => l.textContent)
    expect(locs).toEqual([HOME])
    for (const loc of locs) expect(loc).not.toContain('#')
  })

  it('hosting serves them as real files, not as the website\'s page (no catch-all rewrite)', () => {
    expect(JSON.parse(read('firebase.json')).hosting.rewrites).toBeUndefined()
  })
})
