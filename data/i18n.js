import { domain } from './landing-domains';

// English lives at the root and Spanish under /es/. Copy is written as t(english, spanish)
// next to its markup, so a change to one language shows the other in the same line.
export const translator = locale => (en, es) => (locale === 'es' ? es : en);
export const localePath = (locale, path = '/') => (locale === 'es' ? `/es${path}` : path);

export function localeLinks({ locale, path = '/' }) {
 return [
  <link key="canonical" rel="canonical" href={`https://${domain}${localePath(locale, path)}`}/>,
  <link key="en" rel="alternate" hrefLang="en" href={`https://${domain}${path}`}/>,
  <link key="es" rel="alternate" hrefLang="es" href={`https://${domain}${localePath('es', path)}`}/>,
  <link key="default" rel="alternate" hrefLang="x-default" href={`https://${domain}${path}`}/>,
 ];
}
