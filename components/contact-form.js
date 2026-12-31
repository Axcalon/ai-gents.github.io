import Link from 'next/link';
import Image from 'next/image';
import Head from 'next/head';
import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

import { domain } from '../data/landing-domains';
import { localeLinks, localePath, translator } from '../data/i18n';

const API = `https://contact.${domain}/access-requests`;
const CONTACT_EMAIL = `info@${domain}`;
const SITEKEY = '0x4AAAAAAF03PSpnBuhgq60_';
const DISCORD = 'https://discord.com/invite/NC9XxWvcjX';

// Options are [value, Spanish label]. The English value is what the team receives in both languages.
const services = [
 ['code', ['Code scanning', 'Auditoría de código'], ['Zero-day research plus commit and PR monitoring, one-off or continuous', 'Búsqueda de zero-days y revisión de commits y PRs, puntual o continua']],
 ['ext', ['External attack surface red team', 'Red team de superficie externa'], ['Org recon, leaks, network and web testing, one-off or continuous', 'Reconocimiento, filtraciones, red y web, puntual o continuo']],
 ['web', ['Web application blackbox', 'Pentest de aplicaciones web'], ['Full pentest from a URL, one-off or continuous', 'Pentest completo desde una URL, puntual o continuo']],
 ['mobile', ['Mobile application blackbox', 'Pentest de aplicaciones móviles'], ['Android and iOS apps and their APIs, one-off or continuous', 'Apps Android e iOS y sus APIs, puntual o continuo']],
 ['monitor', ['Monitor assets', 'Monitorización de activos'], ['Track changes and new exposures across your internet-facing assets', 'Cambios y nuevas exposiciones en tus activos expuestos a internet']],
];
const roles = [['CISO / Head of security', 'CISO / Responsable de seguridad'], ['AppSec / product security', 'AppSec / Seguridad de producto'], ['Pentester / red team', 'Pentester / Red team'], ['Engineering lead / CTO', 'Responsable de ingeniería / CTO'], ['Security consultant / MSSP', 'Consultoría de seguridad / MSSP'], ['Other', 'Otro']];
const sizes = [['1–10 employees', '1–10 empleados'], ['11–50 employees', '11–50 empleados'], ['51–200 employees', '51–200 empleados'], ['201–1,000 employees', '201–1.000 empleados'], ['1,000+ employees', 'Más de 1.000 empleados']];
const industries = [['SaaS / software', 'SaaS / Software'], ['Fintech / banking', 'Fintech / Banca'], ['E-commerce / retail', 'Comercio electrónico / Retail'], ['Healthcare', 'Sanidad'], ['Government / public sector', 'Administración / Sector público'], ['Security services', 'Servicios de seguridad'], ['Other', 'Otro']];
const teamSizes = [['No dedicated security team', 'Sin equipo de seguridad dedicado'], ['1–2 people', '1–2 personas'], ['3–10 people', '3–10 personas'], ['10+ people', 'Más de 10 personas']];
const frequencies = [['Continuous (always-on agent teams)', 'Continua (equipos de agentes siempre activos)'], ['Weekly', 'Semanal'], ['Monthly', 'Mensual'], ['Quarterly', 'Trimestral'], ['One-off assessment', 'Evaluación puntual']];
const budgets = [['Under $10k', 'Menos de 10.000 $'], ['$10k – $50k', '10.000 – 50.000 $'], ['$50k – $150k', '50.000 – 150.000 $'], ['$150k+', 'Más de 150.000 $'], ['Not sure yet', 'Aún no lo sé']];
const timelines = [['As soon as possible', 'Lo antes posible'], ['Within a month', 'En un mes'], ['This quarter', 'Este trimestre'], ['Just exploring', 'Solo estoy explorando']];
const sources = [['HackTricks', 'HackTricks'], ['HackTricks Training', 'HackTricks Training'], ['Discord', 'Discord'], ['LinkedIn / X', 'LinkedIn / X'], ['Conference or talk', 'Conferencia o charla'], ['Colleague or referral', 'Recomendación'], ['Search', 'Buscador'], ['Other', 'Otro']];

function Field({ t, name, label, type = 'text', placeholder, options, optional = false }) {
 return <label className="nx-field"><span>{label}{optional && <span className="nx-optional"> · {t('optional', 'opcional')}</span>}</span>{options ? <select name={name} required={!optional} defaultValue=""><option value="" disabled>{t('Select an option', 'Selecciona una opción')}</option>{options.map(([value, es]) => <option key={value} value={value}>{t(value, es)}</option>)}</select> : type === 'textarea' ? <textarea name={name} required={!optional} rows={4} maxLength={5000} placeholder={placeholder}/> : <input name={name} type={type} required={!optional} maxLength={500} placeholder={placeholder}/>}</label>;
}
function Choices({ t, name, label, options }) {
 return <fieldset className="nx-choices"><legend>{label}</legend><div>{options.map(([value, es]) => <label key={value} className="nx-choice"><input type="radio" name={name} value={value} required/><span>{t(value, es)}</span></label>)}</div></fieldset>;
}
function DemoFields({ t }) {
 return <fieldset><legend>{t('YOUR DETAILS', 'TUS DATOS')}</legend><div className="nx-form-stack"><div className="nx-fields"><Field t={t} name="full_name" label={t('Full name', 'Nombre y apellidos')} placeholder={t('Jane Doe', 'Ana García')}/><Field t={t} name="email" label={t('Work email', 'Email corporativo')} type="email" placeholder={t('jane@company.com', 'ana@empresa.es')}/><Field t={t} name="company_name" label={t('Company or organization', 'Empresa u organismo')} placeholder={t('Acme Inc.', 'Empresa S.A.')}/></div><Field t={t} name="goals" label={t('What would you like to see?', '¿Qué te gustaría ver?')} type="textarea" placeholder={t('e.g. Continuous web pentesting, or a time that suits you', 'Ej.: pentesting web continuo, o un horario que te venga bien')} optional/></div></fieldset>;
}
function AccessFields({ t }) {
 return <>
 <fieldset><legend>{t('01 · ABOUT YOU', '01 · SOBRE TI')}</legend><div className="nx-fields"><Field t={t} name="full_name" label={t('Full name', 'Nombre y apellidos')} placeholder={t('Jane Doe', 'Ana García')}/><Field t={t} name="email" label={t('Work email', 'Email corporativo')} type="email" placeholder={t('jane@company.com', 'ana@empresa.es')}/><Field t={t} name="role" label={t('Role', 'Cargo')} options={roles}/><Field t={t} name="linkedin_url" label="LinkedIn" placeholder="linkedin.com/in/…" optional/></div></fieldset>
 <fieldset><legend>{t('02 · COMPANY', '02 · EMPRESA')}</legend><div className="nx-fields"><Field t={t} name="company_name" label={t('Company name', 'Nombre de la empresa')} placeholder={t('Acme Inc.', 'Empresa S.A.')}/><Field t={t} name="company_website" label={t('Company website', 'Web de la empresa')} placeholder={t('acme.com', 'empresa.es')}/><Field t={t} name="company_size" label={t('Company size', 'Tamaño de la empresa')} options={sizes}/><Field t={t} name="industry" label={t('Industry', 'Sector')} options={industries}/><Field t={t} name="country" label={t('Country', 'País')} placeholder={t('Spain', 'España')}/><Field t={t} name="security_team_size" label={t('Security team size', 'Tamaño del equipo de seguridad')} options={teamSizes} optional/></div></fieldset>
 <fieldset><legend>{t('03 · EXPECTED USE', '03 · USO PREVISTO')}</legend><div className="nx-form-stack"><fieldset><legend className="nx-label">{t('What do you want Xcalon to test or monitor? (pick all that apply)', '¿Qué quieres que Xcalon evalúe o monitorice? (marca todo lo que corresponda)')}</legend><div className="nx-fields nx-service-fields">{services.map(([id, title, description]) => <label className="nx-check" key={id}><input type="checkbox" name="services" value={id} defaultChecked={id === 'code'}/><span>{t(...title)}<small>{t(...description)}</small></span></label>)}</div></fieldset><Field t={t} name="scope" label={t('Approximate scope', 'Alcance aproximado')} placeholder={t('e.g. 40 repos, 3 web apps, 1 Android + 1 iOS app, ~200 domains', 'Ej.: 40 repositorios, 3 apps web, 1 app Android y 1 iOS, ~200 dominios')}/><Field t={t} name="goals" label={t('What do you want to achieve?', '¿Qué quieres conseguir?')} type="textarea" placeholder={t('e.g. Replace our yearly pentest with continuous testing, find zero-days before a big release, monitor every PR on our core repos…', 'Ej.: sustituir el pentest anual por pruebas continuas, encontrar zero-days antes de un lanzamiento, revisar cada PR de los repositorios principales…')}/><Choices t={t} name="frequency" label={t('Expected frequency', 'Frecuencia prevista')} options={frequencies}/></div></fieldset>
 <fieldset><legend>{t('04 · BUDGET & TIMING', '04 · PRESUPUESTO Y PLAZOS')}</legend><div className="nx-form-stack"><Choices t={t} name="budget" label={t('Annual budget for this', 'Presupuesto anual previsto')} options={budgets}/><Choices t={t} name="timeline" label={t('When do you want to start?', '¿Cuándo quieres empezar?')} options={timelines}/><Field t={t} name="source" label={t('How did you hear about Xcalon?', '¿Cómo has conocido Xcalon?')} options={sources} optional/></div></fieldset>
 </>;
}
export default function ContactForm({ locale, kind }) {
 const t = translator(locale), demo = kind === 'demo', home = localePath(locale), path = demo ? '/book-a-demo/' : '/request-access/';
 const title = demo ? t('Book a demo of Xcalon', 'Reserva una demo de Xcalon') : t('Request access to Xcalon', 'Solicita acceso a Xcalon');
 const failed = t('Unable to send your request. Please try again.', 'No se ha podido enviar la solicitud. Inténtalo de nuevo.');
 const timedOut = t('Verification timed out. Please try again.', 'La verificación ha caducado. Inténtalo de nuevo.');
 const notLoaded = t('Verification could not load. Please retry or contact us by email.', 'No se ha podido cargar la verificación. Reinténtalo o escríbenos por email.');
 const [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [token, setToken] = useState(''), [ready, setReady] = useState(false), [verifying, setVerifying] = useState(false);
 const container = useRef(null), widget = useRef(null);
 useEffect(() => {
  if (!ready || sent || !container.current || !window.turnstile) return;
  widget.current = window.turnstile.render(container.current, { sitekey: SITEKEY, action: 'access_request', language: locale, theme: 'dark', size: 'flexible', execution: 'execute', appearance: 'execute', 'refresh-expired': 'manual', 'refresh-timeout': 'manual', callback: value => { setToken(value); setVerifying(false); }, 'expired-callback': () => { setToken(''); setVerifying(false); }, 'timeout-callback': () => { setToken(''); setVerifying(false); setError(timedOut); }, 'error-callback': () => { setToken(''); setVerifying(false); setError(notLoaded); } });
  return () => { if (widget.current !== null) window.turnstile?.remove(widget.current); widget.current = null; };
 }, [ready, sent, locale, timedOut, notLoaded]);
 function startVerification() {
  if (widget.current === null || !window.turnstile) return;
  setError(''); setToken(''); setVerifying(true);
  window.turnstile.execute(widget.current);
 }
 // The API answers in English, so Spanish visitors get a translation of what each status means.
 function rejection(status, message) {
  return t(message, {
   400: 'Revisa los datos: el email debe ser corporativo (no Gmail ni temporal) y las direcciones web, válidas.',
   403: 'La verificación de seguridad ha fallado. Inténtalo de nuevo.',
   429: 'Demasiadas solicitudes. Inténtalo más tarde.',
  }[status]) || failed;
 }
 async function submit(event) {
  event.preventDefault(); setError('');
  const data = new FormData(event.currentTarget);
  const payload = { ...Object.fromEntries(data.entries()), request_type: kind, language: t('English', 'Spanish'), 'cf-turnstile-response': token };
  if (!demo) {
   payload.services = data.getAll('services'); payload.authorized = data.get('authorized') === 'on';
   if (!payload.services.length) { setError(t('Please select at least one service.', 'Selecciona al menos un servicio.')); return; }
  }
  if (!token) { setError(t('Please complete the security verification.', 'Completa la verificación de seguridad.')); return; }
  setBusy(true);
  try {
   const response = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000) });
   if (!response.ok) { const result = await response.json().catch(() => ({})); setError(rejection(response.status, result.error)); return; }
   setSent(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) { setError(err.name === 'TimeoutError' ? t('The request timed out. Please try again.', 'La solicitud ha tardado demasiado. Inténtalo de nuevo.') : failed); }
  finally { setBusy(false); setToken(''); setVerifying(false); if (widget.current !== null) window.turnstile?.reset(widget.current); }
 }
 return <><Head><title>{title}</title><meta name="description" content={demo ? t('See Xcalon in action: Spanish and European technology for continuous, AI-driven offensive security testing.', 'Descubre Xcalon en acción: tecnología española y europea de seguridad ofensiva continua con agentes de IA.') : t('Request invite-only access to Xcalon autonomous AI pentesting.', 'Solicita acceso por invitación a Xcalon, pentesting autónomo con IA.')}/>{localeLinks({ locale, path })}</Head><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} onError={() => setError(notLoaded)} strategy="afterInteractive"/>
 <div className="nx-request"><header><Link href={home} className="nx-brand"><Image unoptimized src="/xcalon.svg" alt="Xcalon" width="130" height="40"/></Link><div><Link href={home}>{t('← Back to site', '← Volver a la web')}</Link><Link href={localePath(t('es', 'en'), path)} hrefLang={t('es', 'en')} lang={t('es', 'en')}>{t('Español', 'English')}</Link><a className="nx-ghost" href={`https://dashboard.${domain}/auth/login`}>{t('Log in', 'Iniciar sesión')}</a></div></header>
 <main><aside><span className="nx-invite">● {demo ? t('NO COMMITMENT', 'SIN COMPROMISO') : t('INVITE ONLY', 'SOLO POR INVITACIÓN')}</span><h1>{title}</h1><p>{demo ? t('Meet the team and see the platform working. Leave your details and we’ll reply by email to agree a time.', 'Conoce al equipo y mira la plataforma en funcionamiento. Déjanos tus datos y te escribiremos para acordar una hora.') : t('Xcalon runs real offensive tests, so access is granted to approved teams only. Tell us who you are and what you want tested, and we’ll get back to you.', 'Xcalon ejecuta pruebas ofensivas reales, por lo que solo damos acceso a equipos aprobados. Cuéntanos quién eres y qué quieres evaluar, y te responderemos.')}</p><small>{demo ? <>{t('Already know what you want tested?', '¿Ya sabes qué quieres evaluar?')} <Link href={localePath(locale, '/request-access/')}>{t('Request access', 'Solicita acceso')}</Link>.</> : <>{t('Want to see it first?', '¿Prefieres verlo antes?')} <Link href={localePath(locale, '/book-a-demo/')}>{t('Book a demo', 'Reserva una demo')}</Link>.</>} {t('Questions? Write to', '¿Dudas? Escribe a')} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> {t('or join our', 'o entra en nuestro')} <a href={DISCORD}>Discord</a>.</small></aside>
 <section className="nx-form-card">{sent ? <div className="nx-success" role="status"><Image unoptimized src="/favicon.svg" width="64" height="64" alt="Xcalon"/><h2>{t('Request received', 'Solicitud recibida')}</h2><p>{demo ? t('Thanks. We’ll reply by email to agree a time for your demo.', 'Gracias. Te escribiremos por email para acordar la hora de la demo.') : t('Thanks. Our team will review it and reply by email. If it’s a fit, we’ll set up a short scoping call before enabling your workspace.', 'Gracias. Nuestro equipo la revisará y te responderá por email. Si encaja, haremos una breve llamada para definir el alcance antes de activar tu espacio de trabajo.')}</p><div><Link className="nx-primary" href={home}>{t('Back to site', 'Volver a la web')}</Link><button className="nx-ghost" onClick={() => { setSent(false); setError(''); }}>{t('Send another request', 'Enviar otra solicitud')}</button></div></div> : <form onSubmit={submit}>
 {demo ? <DemoFields t={t}/> : <AccessFields t={t}/>}
 <div className="nx-honeypot" aria-hidden="true"><label>Leave empty<input name="website_confirm" tabIndex={-1} autoComplete="off"/></label></div>
 <div className="nx-form-footer">{!demo && <label className="nx-check"><input type="checkbox" name="authorized" required/><span>{t('I confirm my organization owns the assets I plan to test, or has written authorization from their owner to test them.', 'Confirmo que mi organización es propietaria de los activos que quiero evaluar o tiene autorización por escrito de su propietario.')}</span></label>}<button type="button" className="nx-ghost" onClick={startVerification} disabled={!ready || verifying || busy || !!token}>{verifying ? t('Verifying…', 'Verificando…') : token ? t('Verified', 'Verificado') : t('Verify I’m human', 'Verificar que soy una persona')}</button><div ref={container}/><p role="alert" className="nx-error">{error}</p><div className="nx-submit"><small>{t('By sending this form you agree to the Xcalon', 'Al enviar este formulario aceptas la')} <a href={`https://docs.${domain}/privacy-policy`}>{t('Privacy Policy', 'Política de privacidad')}</a>{t('.', ' de Xcalon.')}</small><button type="submit" className="nx-primary" disabled={busy || !token}>{busy ? t('Sending…', 'Enviando…') : demo ? t('Book a demo', 'Reservar demo') : t('Request access', 'Solicitar acceso')}</button></div></div>
 </form>}</section></main></div></>;
}
