import axe from 'axe-core'

/**
 * Run the axe accessibility checker and return readable violation summaries (empty means none).
 * jsdom has no layout or real colors, so color contrast is checked separately in a real browser.
 */
export async function axeViolations(context: Element | Document, options: { region?: boolean } = {}): Promise<string[]> {
  const result = await axe.run(context, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: options.region ?? false } },
  })
  return result.violations.map(
    (v) => `${v.id} [${v.impact}] ${v.help} (${v.nodes.length}): ${v.nodes[0]?.html.slice(0, 120)}`,
  )
}
