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
const timelines = [['As soon as possible', 'Lo antes posible'], ['Within a month', 'En un mes'], ['This quarter', 'Este trimestre'], ['Just exploring', 'Solo estoy explorando']];
function Field({ t, name, label, type = 'text', placeholder, options, optional = false }) {
 return <label className="nx-field"><span>{label}{optional && <span className="nx-optional"> · {t('optional', 'opcional')}</span>}</span>{options ? <select name={name} required={!optional} defaultValue=""><option value="" disabled>{t('Select an option', 'Selecciona una opción')}</option>{options.map(([value, es]) => <option key={value} value={value}>{t(value, es)}</option>)}</select> : type === 'textarea' ? <textarea name={name} required={!optional} rows={4} maxLength={5000} placeholder={placeholder}/> : <input name={name} type={type} required={!optional} maxLength={500} placeholder={placeholder}/>}</label>;
}
function DemoFields({ t }) {
 return <>
 <fieldset><legend>{t('01 · ABOUT YOU', '01 · SOBRE TI')}</legend><div className="nx-fields"><Field t={t} name="full_name" label={t('Full name', 'Nombre y apellidos')} placeholder={t('Jane Doe', 'Ana García')}/><Field t={t} name="email" label={t('Work email', 'Email corporativo')} type="email" placeholder={t('jane@company.com', 'ana@empresa.es')}/><Field t={t} name="role" label={t('Role', 'Cargo')} options={roles}/><Field t={t} name="company_name" label={t('Company or organization', 'Empresa u organismo')} placeholder={t('Acme Inc.', 'Empresa S.A.')}/><Field t={t} name="company_size" label={t('Company size', 'Tamaño de la empresa')} options={sizes}/><Field t={t} name="country" label={t('Country', 'País')} placeholder={t('Spain', 'España')}/></div></fieldset>
 <fieldset><legend>{t('02 · WHAT YOU NEED', '02 · QUÉ NECESITAS')}</legend><div className="nx-form-stack"><fieldset><legend className="nx-label">{t('What are you interested in? (pick all that apply)', '¿Qué te interesa? (marca todo lo que corresponda)')}</legend><div className="nx-fields nx-service-fields">{services.map(([id, title, description]) => <label className="nx-check" key={id}><input type="checkbox" name="services" value={id}/><span>{t(...title)}<small>{t(...description)}</small></span></label>)}</div></fieldset><Field t={t} name="timeline" label={t('When do you want to start?', '¿Cuándo quieres empezar?')} options={timelines}/><Field t={t} name="goals" label={t('Anything we should know?', '¿Algo que debamos saber?')} type="textarea" placeholder={t('e.g. approximate scope, goals, or times that suit you', 'Ej.: alcance aproximado, objetivos u horarios que te vengan bien')} optional/></div></fieldset>
 </>;
}
export default function DemoForm({ locale }) {
 const t = translator(locale), home = localePath(locale), path = '/request-a-demo/';
 const title = t('Request a demo of Xcalon', 'Solicita una demo de Xcalon');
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
   400: 'Revisa los datos: el email debe ser corporativo (no Gmail ni temporal).',
   403: 'La verificación de seguridad ha fallado. Inténtalo de nuevo.',
   429: 'Demasiadas solicitudes. Inténtalo más tarde.',
  }[status]) || failed;
 }
 async function submit(event) {
  event.preventDefault(); setError('');
  const data = new FormData(event.currentTarget);
  const payload = { ...Object.fromEntries(data.entries()), services: data.getAll('services'), language: t('English', 'Spanish'), 'cf-turnstile-response': token };
  if (!payload.services.length) { setError(t('Please select at least one service.', 'Selecciona al menos un servicio.')); return; }
  if (!token) { setError(t('Please complete the security verification.', 'Completa la verificación de seguridad.')); return; }
  setBusy(true);
  try {
   const response = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000) });
   if (!response.ok) { const result = await response.json().catch(() => ({})); setError(rejection(response.status, result.error)); return; }
   setSent(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) { setError(err.name === 'TimeoutError' ? t('The request timed out. Please try again.', 'La solicitud ha tardado demasiado. Inténtalo de nuevo.') : failed); }
  finally { setBusy(false); setToken(''); setVerifying(false); if (widget.current !== null) window.turnstile?.reset(widget.current); }
 }
 return <><Head><title>{title}</title><meta name="description" content={t('See Xcalon in action: Spanish and European technology for continuous, AI-driven offensive security testing.', 'Descubre Xcalon en acción: tecnología española y europea de seguridad ofensiva continua con agentes de IA.')}/>{localeLinks({ locale, path })}</Head><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} onError={() => setError(notLoaded)} strategy="afterInteractive"/>
 <div className="nx-request"><header><Link href={home} className="nx-brand"><Image unoptimized src="/xcalon.svg" alt="Xcalon" width="130" height="40"/></Link><div><Link href={home}>{t('← Back to site', '← Volver a la web')}</Link><Link href={localePath(t('es', 'en'), path)} hrefLang={t('es', 'en')} lang={t('es', 'en')}>{t('Español', 'English')}</Link><a className="nx-ghost" href={`https://dashboard.${domain}/auth/login`}>{t('Log in', 'Iniciar sesión')}</a></div></header>
 <main><aside><span className="nx-invite">● {t('NO COMMITMENT', 'SIN COMPROMISO')}</span><h1>{title}</h1><p>{t('Meet the team and see the platform working. Leave your details and we’ll reply by email to agree a time.', 'Conoce al equipo y mira la plataforma en funcionamiento. Déjanos tus datos y te escribiremos para acordar una hora.')}</p><small>{t('Questions? Write to', '¿Dudas? Escribe a')} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> {t('or join our', 'o entra en nuestro')} <a href={DISCORD}>Discord</a>.</small></aside>
 <section className="nx-form-card">{sent ? <div className="nx-success" role="status"><Image unoptimized src="/favicon.svg" width="64" height="64" alt="Xcalon"/><h2>{t('Request received', 'Solicitud recibida')}</h2><p>{t('Thanks. We’ll reply by email to agree a time for your demo.', 'Gracias. Te escribiremos por email para acordar la hora de la demo.')}</p><div><Link className="nx-primary" href={home}>{t('Back to site', 'Volver a la web')}</Link><button className="nx-ghost" onClick={() => { setSent(false); setError(''); }}>{t('Send another request', 'Enviar otra solicitud')}</button></div></div> : <form onSubmit={submit}>
 <DemoFields t={t}/>
 <div className="nx-honeypot" aria-hidden="true"><label>Leave empty<input name="website_confirm" tabIndex={-1} autoComplete="off"/></label></div>
 <div className="nx-form-footer"><button type="button" className="nx-ghost" onClick={startVerification} disabled={!ready || verifying || busy || !!token}>{verifying ? t('Verifying…', 'Verificando…') : token ? t('Verified', 'Verificado') : t('Verify I’m human', 'Verificar que soy una persona')}</button><div ref={container}/><p role="alert" className="nx-error">{error}</p><div className="nx-submit"><small>{t('By sending this form you agree to the Xcalon', 'Al enviar este formulario aceptas la')} <a href={`https://docs.${domain}/privacy-policy`}>{t('Privacy Policy', 'Política de privacidad')}</a>{t('.', ' de Xcalon.')}</small><button type="submit" className="nx-primary" disabled={busy || !token}>{busy ? t('Sending…', 'Enviando…') : t('Request a demo', 'Solicitar demo')}</button></div></div>
 </form>}</section></main></div></>;
}
