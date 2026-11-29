import { typeInfo } from '../data/propertyTypes'

interface Props {
  types: string[]
  defaultOpen?: boolean
}

export function TypeGlossary({ types, defaultOpen = false }: Props) {
  return (
    <details className="glossary" open={defaultOpen || undefined}>
      <summary>What do these property types mean?</summary>
      <div className="glossary-scroll" role="region" aria-label="Property type descriptions" tabIndex={0}>
      <dl>
        {types.map((t) => {
          const info = typeInfo(t)
          return (
            <div key={t} className="glossary-item">
              <dt>{t}</dt>
              <dd>
                {info.summary} <span className="muted-inline">{info.whoFor}</span>
              </dd>
            </div>
          )
        })}
      </dl>
      </div>
      <p className="muted">
        Rules differ by building and change over time. Always confirm eligibility and availability with the property.
      </p>
    </details>
  )
}
