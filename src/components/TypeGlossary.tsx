import { typeInfo } from '../data/propertyTypes'
import { typeName } from '../i18n/names'
import { useT } from '../i18n/useLanguage'
import { ReviewNotice } from './ReviewNotice'

interface Props {
  types: string[]
  defaultOpen?: boolean
}

export function TypeGlossary({ types, defaultOpen = false }: Props) {
  const t = useT()
  return (
    <details className="glossary" open={defaultOpen || undefined}>
      <summary>{t.eligibility.glossary.summary}</summary>
      <div className="glossary-scroll" role="region" aria-label={t.eligibility.glossary.region} tabIndex={0}>
        <dl>
          {types.map((type) => {
            const info = typeInfo(t, type)
            return (
              <div key={type} className="glossary-item">
                <dt>{typeName(t, type)}</dt>
                <dd>
                  {info.summary} <span className="muted-inline">{info.whoFor}</span>
                </dd>
              </div>
            )
          })}
        </dl>
      </div>
      <ReviewNotice />
      <p className="muted">{t.eligibility.glossary.closing}</p>
    </details>
  )
}
