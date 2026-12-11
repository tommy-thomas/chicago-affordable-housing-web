# Spanish review

The Spanish wording that explains who can live where was written without a fluent person checking it. Until someone does, the
website shows this notice beside that wording: "Esta traducción al español aún no ha sido revisada por una persona. Confirme los detalles de elegibilidad con la propiedad."

This file puts the English and Spanish side by side so a reviewer can read them without running the website. A test
(`src/i18n/spanishReview.test.ts`) fails if this file falls out of step with the messages in `src/i18n/en.ts` and
`src/i18n/es.ts`, so update this file by hand after any change to that wording.

## How to finish the review

1. Ask a fluent Spanish speaker, ideally someone who has helped people look for housing in Chicago, to read every item below.
2. Fix anything unclear, too formal or too casual, or wrong in `src/i18n/es.ts`. Keep the formal "usted" and "sitio web".
3. Keep every number the same in both languages: percentages, ages, 250 square feet, and the phone number (877) 428-8844.
4. Update the items below to match (a test checks this), then fill in the record.
5. Set `REVIEWED` to `true` in `src/i18n/es.ts`. The notice then disappears everywhere.

## Record

| Reviewer | Date | What they changed |
| --- | --- | --- |
| _not reviewed yet_ | | |

## Property type: Multifamily (shown in Spanish as "Multifamiliar")

### Summary

- **English:** Apartment buildings with rent-restricted units, usually built or renovated with City or federal affordable-housing funding.
- **Español:** Edificios de apartamentos con unidades de renta restringida, por lo general construidos o renovados con fondos de la Ciudad o del gobierno federal para vivienda asequible.

### Who it is for

- **English:** Usually open to households under an income limit that depends on household size. There is generally no special population requirement.
- **Español:** Por lo general están abiertos a hogares con ingresos por debajo de un límite que depende del tamaño del hogar. Normalmente no se exige pertenecer a un grupo especial.

## Property type: ARO (shown in Spanish as "ARO")

### Summary

- **English:** Apartments in newer buildings that set aside some units at lower rents under Chicago's Affordable Requirements Ordinance (ARO).
- **Español:** Apartamentos en edificios nuevos que reservan algunas unidades con rentas más bajas según la Ordenanza de Requisitos de Vivienda Asequible (ARO) de Chicago.

### Who it is for

- **English:** Households whose income is at or below the unit's limit. The City's general guideline is about 60% of Area Median Income, but limits vary by unit, from about 40% to 100%. You apply to each building, since there is no central City waitlist, and the property verifies your income with documents such as pay stubs and tax returns.
- **Español:** Hogares cuyos ingresos son iguales o inferiores al límite de la unidad. La pauta general de la Ciudad es de aproximadamente el 60% del Ingreso Mediano del Área, pero los límites varían según la unidad, desde aproximadamente el 40% hasta el 100%. Usted presenta su solicitud en cada edificio, ya que no existe una lista de espera central de la Ciudad, y la propiedad verifica sus ingresos con documentos como talones de pago y declaraciones de impuestos.

## Property type: Senior (shown in Spanish as "Para personas mayores")

### Summary

- **English:** Housing for older adults. Age minimums vary by building, often 55 or 62.
- **Español:** Vivienda para personas mayores. La edad mínima varía según el edificio, con frecuencia 55 o 62 años.

### Who it is for

- **English:** Older adults with limited income. Buildings listed as HUD 202 are federal Section 202 housing: at least one household member must be 62 or older and household income must be very low (50% of Area Median Income or below).
- **Español:** Personas mayores con ingresos limitados. Los edificios identificados como HUD 202 son viviendas federales de la Sección 202: al menos un miembro del hogar debe tener 62 años o más y los ingresos del hogar deben ser muy bajos (50% del Ingreso Mediano del Área o menos).

## Property type: Supportive (shown in Spanish as "Con servicios de apoyo")

### Summary

- **English:** Affordable housing paired with services such as case management and help with health care or jobs. Some buildings focus on a group, such as youth, families, or people living with HIV/AIDS.
- **Español:** Vivienda asequible combinada con servicios como manejo de casos y ayuda con la atención médica o el empleo. Algunos edificios se centran en un grupo, como jóvenes, familias o personas que viven con VIH/SIDA.

### Who it is for

- **English:** Often people who have experienced homelessness or who have a disability. Many buildings accept applicants by referral, so call first to ask how to apply.
- **Español:** Con frecuencia, personas que han estado sin hogar o que tienen una discapacidad. Muchos edificios aceptan solicitantes por referencia, así que llame primero para preguntar cómo presentar su solicitud.

## Property type: Disabilities / Homeless (shown in Spanish as "Discapacidad / Sin hogar")

### Summary

- **English:** Housing for people with disabilities or people who are experiencing or have experienced homelessness, often with support services.
- **Español:** Vivienda para personas con discapacidades o personas que están sin hogar o lo han estado, con frecuencia con servicios de apoyo.

### Who it is for

- **English:** Ask the property what documentation or referral is required before you apply.
- **Español:** Pregunte a la propiedad qué documentación o referencia se necesita antes de presentar su solicitud.

## Property type: Veterans (shown in Spanish as "Veteranos")

### Summary

- **English:** Housing for military veterans, sometimes with supportive services.
- **Español:** Vivienda para veteranos militares, a veces con servicios de apoyo.

### Who it is for

- **English:** Veterans with limited income. The property may ask for proof of service.
- **Español:** Veteranos con ingresos limitados. La propiedad puede pedirle un comprobante de servicio.

## Property type: SRO (shown in Spanish as "Habitación individual (SRO)")

### Summary

- **English:** Single-room occupancy: small rooms in a building where nearly all units are rooms. The City defines one as a single habitable room of up to 250 square feet, with or without a kitchen. Bathrooms and kitchens may be shared.
- **Español:** Ocupación de una sola habitación (SRO): habitaciones pequeñas en un edificio donde casi todas las unidades son habitaciones. La Ciudad define una como una sola habitación habitable de hasta 250 pies cuadrados, con o sin cocina. Los baños y las cocinas pueden ser compartidos.

### Who it is for

- **English:** Usually single adults who need a low-cost place to live. Ask whether the room is furnished and what is shared.
- **Español:** Por lo general, adultos solos que necesitan un lugar económico donde vivir. Pregunte si la habitación está amueblada y qué se comparte.

## Property type: Artist Housing (shown in Spanish as "Vivienda para artistas")

### Summary

- **English:** Affordable apartments, sometimes live/work spaces, for working artists.
- **Español:** Apartamentos asequibles, a veces espacios para vivir y trabajar, para artistas en activo.

### Who it is for

- **English:** Artists with limited income. The property may ask you to show that you are a practicing artist.
- **Español:** Artistas con ingresos limitados. La propiedad puede pedirle que demuestre que ejerce como artista.

## Property type: Inter-generational (shown in Spanish as "Intergeneracional")

### Summary

- **English:** Housing designed for people of different generations to live in the same community, such as older adults and families.
- **Español:** Vivienda diseñada para que personas de distintas generaciones vivan en la misma comunidad, como personas mayores y familias.

### Who it is for

- **English:** Ask the property who it serves and what the age and income requirements are.
- **Español:** Pregunte a la propiedad a quién atiende y cuáles son los requisitos de edad e ingresos.

## Type not described in the City data

### Summary

- **English:** This property's type is not described further in the City's data.
- **Español:** El tipo de esta propiedad no se describe con más detalle en los datos de la Ciudad.

### Who it is for

- **English:** Call the property to ask who it serves and what the requirements are.
- **Español:** Llame a la propiedad para preguntar a quién atiende y cuáles son los requisitos.

## Screen wording around the explanations

### Glossary heading

- **English:** What do these property types mean?
- **Español:** ¿Qué significan estos tipos de propiedad?

### Glossary closing

- **English:** Rules differ by building and change over time. Always confirm eligibility and availability with the property.
- **Español:** Las reglas varían según el edificio y cambian con el tiempo. Siempre confirme la elegibilidad y la disponibilidad con la propiedad.

### Housing-for note

- **English:** A property can fit more than one group, and the City's list does not say who qualifies. Always confirm with the property.
- **Español:** Una propiedad puede corresponder a más de un grupo, y la lista de la Ciudad no indica quién califica. Siempre confirme con la propiedad.

### About heading (example "Senior")

- **English:** About Senior
- **Español:** Acerca de este tipo: Para personas mayores

### About label, read by screen readers (example "Senior")

- **English:** About Senior housing
- **Español:** Acerca de la vivienda de tipo Para personas mayores

## How to apply

### Heading

- **English:** How to apply
- **Español:** Cómo presentar su solicitud

### Step 1

- **English:** Call the property using the phone number on its page. Each building takes its own applications and keeps its own waitlist.
- **Español:** Llame a la propiedad al número de teléfono que aparece en su página. Cada edificio recibe sus propias solicitudes y mantiene su propia lista de espera.

### Step 2

- **English:** Ask whether they are accepting applications, whether there is a waitlist, what the income limit is for your household size, and what documents you need.
- **Español:** Pregunte si están aceptando solicitudes, si hay una lista de espera, cuál es el límite de ingresos para el tamaño de su hogar y qué documentos necesita.

### Step 3

- **English:** Have documents ready. Properties commonly ask for photo ID, recent pay stubs, tax returns, bank statements, and rental history.
- **Español:** Tenga listos sus documentos. Las propiedades suelen pedir identificación con foto, talones de pago recientes, declaraciones de impuestos, estados de cuenta bancarios e historial de renta.

### Statewide help

- **English:** For statewide listings and help finding affordable housing, visit ilhousingsearch.org or call (877) 428-8844.
- **Español:** Para ver listados de todo el estado y obtener ayuda para encontrar vivienda asequible, visite ilhousingsearch.org o llame al (877) 428-8844.

### Note

- **English:** Availability and eligibility rules change. This website is not affiliated with the City of Chicago.
- **Español:** La disponibilidad y las reglas de elegibilidad cambian. Este sitio web no está afiliado a la Ciudad de Chicago.

## Information page

### Disclaimer

- **English:** This website is not affiliated with or endorsed by the City of Chicago or any government entity. It is an independent website that uses data from www.cityofchicago.org for informational purposes. Users should refer to official government sources for authoritative information regarding affordable housing in Chicago.
- **Español:** Este sitio web no está afiliado a la Ciudad de Chicago ni a ninguna entidad gubernamental, ni cuenta con su respaldo. Es un sitio web independiente que usa datos de www.cityofchicago.org con fines informativos. Los usuarios deben consultar las fuentes oficiales del gobierno para obtener información autorizada sobre la vivienda asequible en Chicago.

### Data source

- **English:** The data displayed on this website is derived from the Chicago Data Portal. It does not constitute a complete list of affordable housing in Chicago. For information on affordable rental properties in Chicago and Illinois, call (877) 428-8844 or visit ilhousingsearch.org.
- **Español:** Los datos que se muestran en este sitio web provienen del Portal de Datos de Chicago. No constituyen una lista completa de la vivienda asequible en Chicago. Para obtener información sobre propiedades de renta asequibles en Chicago e Illinois, llame al (877) 428-8844 o visite ilhousingsearch.org.

### Add to home screen

- **English:** You can add this website to your phone's home screen or your computer so it opens like an app. On an iPhone, open it in Safari, tap Share, then Add to Home Screen. In Chrome or Edge, use the install icon in the address bar or the browser menu. After your first visit it keeps working with a poor connection. On an iPhone, the home-screen version keeps its own saved favorites and notes, separate from Safari, so use Export and Import on the Favorites page to move them.
- **Español:** Puede agregar este sitio web a la pantalla de inicio de su teléfono o de su computadora para que se abra como una aplicación. En un iPhone, ábralo en Safari, toque Compartir y luego Agregar a pantalla de inicio. En Chrome o Edge, use el ícono de instalación en la barra de direcciones o en el menú del navegador. Después de su primera visita, sigue funcionando con una conexión deficiente. En un iPhone, la versión de la pantalla de inicio guarda sus propios favoritos y notas, separados de los de Safari, así que use Exportar e Importar en la página de Favoritos para pasarlos de uno a otro.

### Feedback

- **English:** Found a mistake or have an idea? Tell us on GitHub. What you write there is public, so please leave out personal details. This website is not run by the City of Chicago.
- **Español:** ¿Encontró un error o tiene una idea? Cuéntenos en GitHub. Lo que escriba allí es público, así que no incluya datos personales. Este sitio web no está a cargo de la Ciudad de Chicago.

## The notice itself

### Notice shown until review

- **English:** This Spanish translation has not yet been reviewed by a person. Confirm eligibility details with the property.
- **Español:** Esta traducción al español aún no ha sido revisada por una persona. Confirme los detalles de elegibilidad con la propiedad.
