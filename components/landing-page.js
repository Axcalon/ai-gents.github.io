import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { Fragment, useState } from 'react';
import { useTypewriter } from '../hooks/use-typewriter';
import { domain } from '../data/landing-domains';
import { localeLinks, localePath, translator } from '../data/i18n';

function Flags() {
 return <span aria-hidden="true" style={{"display": "inline-flex", "gap": "5px"}}>
  <svg width="18" height="12" viewBox="0 0 18 12"><path fill="#AA151B" d="M0 0h18v12H0z"/><path fill="#F1BF00" d="M0 3h18v6H0z"/></svg>
  <svg width="18" height="12" viewBox="0 0 18 12"><path fill="#003399" d="M0 0h18v12H0z"/><circle cx="9" cy="6" r="3.6" fill="none" stroke="#FFCC00" strokeWidth="1.1" strokeLinecap="round" strokeDasharray="0 1.885"/></svg>
 </span>;
}
function ContinuousBand({ label, title, text }) {
 return <div style={{"padding": "22px 24px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "8px", "background": "linear-gradient(90deg,rgba(75,240,192,0.1),rgba(255,255,255,0.018))", "border": "1px solid rgba(75,240,192,0.28)"}}>
  <span style={{"display": "inline-flex", "alignItems": "center", "gap": "8px", "fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "#4BF0C0"}}><span style={{"width": "6px", "height": "6px", "borderRadius": "50%", "background": "#4BF0C0", "boxShadow": "0 0 8px #4BF0C0", "animation": "nxpulse 1.8s ease-in-out infinite"}}></span>{label}</span>
  <h3 style={{"margin": "0", "fontSize": "20px", "fontWeight": "500", "letterSpacing": "-0.015em"}}>{title}</h3>
  <p style={{"margin": "0", "maxWidth": "860px", "fontSize": "14px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.68)", "textWrap": "pretty"}}>{text}</p>
 </div>;
}

export default function LandingPage({ locale }) {
 const t = translator(locale), other = t('es', 'en');
 const accessPath = localePath(locale, '/request-access/'), demoPath = localePath(locale, '/book-a-demo/');
 const typed = useTypewriter(locale === 'es' ? ['sean explotadas.', 'sean incidentes.', 'lleguen a producción.', 'afecten al servicio.'] : ['are exploited.', 'become incidents.', 'reach production.', 'disrupt your operations.']);
 const typedOrg = useTypewriter(['HackTricks']);
 const [menu, setMenu] = useState(false);
 const {backdrop, animState, services, commits, extAttacks, mobileSteps, reconRows, pipeline, routes, features} = (() => {
    const cy = '#4BF0C0', red = '#ff6b6b', grn = 'oklch(0.8 0.15 160)', vio = 'oklch(0.78 0.12 300)', amb = 'oklch(0.86 0.13 90)';
    return {
      backdrop: true,
      animState: 'running',
      typed: typed,
      typedOrg: typedOrg,
      services: [
        { n: '01', tag: t("CODE SCANNING", "AUDITORÍA DE CÓDIGO"), href: '#code', always: t("Agent teams keep reviewing your repositories, commits and PRs as they change.", "Equipos de agentes revisan tus repositorios, commits y PRs a medida que cambian."), c: cy, t: t("Zero-day research in your code, plus commit and PR monitoring", "Búsqueda de zero-days en tu código y revisión de commits y PRs"), input: t("A GitHub repo or a ZIP", "Un repositorio de GitHub o un ZIP"), does: [t("Full-repo search for unknown vulnerabilities", "Búsqueda de vulnerabilidades desconocidas en todo el repositorio"), t("Every new commit and PR checked before merge", "Revisión de cada commit y cada PR antes de integrarlo"), t("Each finding validated with a PoC and a fix", "Cada hallazgo, validado con una PoC y una solución")] },
        { n: '02', tag: t("EXTERNAL ATTACK SURFACE RED TEAM", "RED TEAM DE SUPERFICIE EXTERNA"), href: '#external', always: t("Agent teams keep mapping and testing your perimeter as new assets and exposures appear.", "Equipos de agentes mapean y evalúan tu perímetro a medida que aparecen activos y exposiciones."), c: vio, t: t("Organization recon plus full external blackbox testing", "Reconocimiento de la organización y prueba externa completa de caja negra"), input: t("A company name, or your own target list", "El nombre de la empresa o tu lista de objetivos"), does: [t("Finds the domains, IPs, repos and apps it owns", "Identifica sus dominios, IPs, repositorios y apps"), t("Detects leaked secrets and credentials", "Detecta secretos y credenciales filtrados"), t("Tests exposed services and network misconfigurations", "Evalúa servicios expuestos y errores de configuración de red"), t("Pentests every web app it finds", "Realiza un pentest de cada aplicación web que encuentra")] },
        { n: '03', tag: t("WEB APPLICATIONS", "APLICACIONES WEB"), href: '#websites', always: t("Agent teams keep retesting your apps as routes, roles and features change.", "Equipos de agentes vuelven a evaluar tus aplicaciones cuando cambian rutas, roles o funciones."), c: grn, t: t("Full web application blackbox pentest", "Pentest completo de caja negra de aplicaciones web"), input: t("A URL, with or without credentials", "Una URL, con o sin credenciales"), does: [t("Maps every route, API, role and technology", "Mapea rutas, APIs, roles y tecnologías"), t("Designs and runs threat checks specific to each app", "Diseña y ejecuta pruebas específicas para cada aplicación"), t("Access control, injection, auth and business logic", "Control de acceso, inyección, autenticación y lógica de negocio")] },
        { n: '04', tag: t("MOBILE APPLICATIONS", "APLICACIONES MÓVILES"), href: '#mobile', always: t("Agent teams keep testing new app releases and the APIs behind them.", "Equipos de agentes evalúan las nuevas versiones de tus apps y sus APIs."), c: red, t: t("Full mobile application blackbox pentest", "Pentest completo de caja negra de aplicaciones móviles"), input: t("A store link, an APK or an IPA", "Un enlace a la tienda, un APK o un IPA"), does: [t("Android and iOS, static and dynamic", "Android e iOS, análisis estático y dinámico"), t("Secrets, deep links, exported components, storage", "Secretos, deep links, componentes exportados y almacenamiento"), t("Tests the backend APIs the app talks to", "Evalúa las APIs con las que se comunica la app")] },
      ],
      commits: [
        { ref: 'PR #482', title: t("Add bulk certificate export", "Añadir exportación masiva de certificados"), status: t("BLOCKED · path traversal introduced", "BLOQUEADO · introduce path traversal"), fg: '#ff9a9a', bg: 'rgba(255,90,90,0.12)', bd: 'rgba(255,90,90,0.4)' },
        { ref: 'a91f3c2', title: t("Refactor session middleware", "Refactorizar el middleware de sesión"), status: t("clean · 214 checks", "sin hallazgos · 214 pruebas"), fg: '#4BF0C0', bg: 'rgba(75,240,192,0.08)', bd: 'rgba(75,240,192,0.3)' },
        { ref: '7c0de41', title: t("New GraphQL resolver for labs", "Nuevo resolver GraphQL para laboratorios"), status: t("HIGH · missing role check", "ALTA · falta comprobar el rol"), fg: '#ff9a9a', bg: 'rgba(255,90,90,0.12)', bd: 'rgba(255,90,90,0.4)' },
        { ref: 'PR #479', title: t("Bump jsonwebtoken to 9.0.2", "Actualizar jsonwebtoken a 9.0.2"), status: t("clean · 38 checks", "sin hallazgos · 38 pruebas"), fg: '#4BF0C0', bg: 'rgba(75,240,192,0.08)', bd: 'rgba(75,240,192,0.3)' },
        { ref: 'PR #477', title: t("Instructor grading dashboard", "Panel de calificación para instructores"), status: t("scanning…", "analizando…"), fg: 'rgba(230,236,244,0.7)', bg: 'rgba(255,255,255,0.04)', bd: 'rgba(255,255,255,0.12)' },
      ],
      extAttacks: [
        { t: t("Leaks", "Filtraciones"), d: t("Secrets, keys and credentials in public repos, packages, JS bundles and paste sites.", "Secretos, claves y credenciales en repositorios públicos, paquetes, bundles JS y sitios de paste.") },
        { t: t("Network issues", "Problemas de red"), d: t("Open ports, exposed admin panels, databases and outdated services, fingerprinted and tested.", "Puertos abiertos, paneles de administración, bases de datos y servicios obsoletos, identificados y evaluados.") },
        { t: t("Web applications", "Aplicaciones web"), d: t("Every site found is grouped, mapped and pentested as a full blackbox.", "Cada sitio encontrado se agrupa, se mapea y se somete a un pentest completo de caja negra.") },
        { t: t("Takeovers & misconfigurations", "Takeovers y configuraciones erróneas"), d: t("Dangling DNS, open buckets, weak TLS and forgotten staging hosts.", "DNS huérfanos, buckets abiertos, TLS débil y entornos de pruebas olvidados.") },
      ],
      mobileSteps: [
        { k: t("UNPACK", "EXTRAER"), kc: cy, t: t("Decompile the APK / IPA and read the code, manifest and plist", "Se descompila el APK / IPA y se analizan el código, el manifest y el plist") },
        { k: t("SECRETS", "SECRETOS"), kc: amb, t: t("Hardcoded keys, tokens and backend URLs extracted and tested", "Se extraen y prueban claves, tokens y URLs de backend incluidos en el código") },
        { k: t("SURFACE", "ENTRADAS"), kc: vio, t: t("Deep links, exported components, URL schemes and WebViews mapped", "Se mapean deep links, componentes exportados, esquemas URL y WebViews") },
        { k: t("RUN", "EJECUTAR"), kc: grn, t: t("App run on a test device, instrumented, with traffic intercepted", "Se ejecuta la app instrumentada en un dispositivo de pruebas y se intercepta el tráfico") },
        { k: t("STORAGE", "DATOS"), kc: amb, t: t("Local data, keychain, logs and cache checked for sensitive data", "Se buscan datos sensibles en almacenamiento local, keychain, logs y caché") },
        { k: t("BACKEND", "BACKEND"), kc: red, t: t("Every API the app calls is tested like a web app", "Cada API que usa la app se evalúa como una aplicación web") },
      ],
      reconRows: [
        { kind: t("DOMAIN", "DOMINIO"), value: 'hacktricks-training.com', quote: 'Registrant Organization: HackTricks', src: 'whois' },
        { kind: t("IP RANGE", "RANGO IP"), value: '185.199.42.0/26', quote: 'netname: HACKTRICKS-NET', src: 'ripe.net' },
        { kind: 'GITHUB', value: 'github.com/HackTricks-wiki', quote: 'Verified domain hacktricks.wiki', src: 'github.com' },
        { kind: t("ANDROID APP", "APP ANDROID"), value: 'wiki.hacktricks.reader', quote: '"package_name": "wiki.hacktricks.reader"', src: 'assetlinks.json' },
        { kind: t("SUBSIDIARY", "FILIAL"), value: 'HackTricks Training SL', quote: 'Operated by HackTricks Training SL', src: 'hacktricks-training.com/legal' },
      ],
      pipeline: [
        { n: '01', name: t("Organization recon", "Reconocimiento"), d: t("Owned assets found and verified with sources.", "Activos propios identificados y verificados con fuentes."), color: vio },
        { n: '02', name: t("Discovery", "Descubrimiento"), d: t("Subdomains, IPs, ports, websites and leaks mapped.", "Mapa de subdominios, IPs, puertos, webs y filtraciones."), color: cy },
        { n: '03', name: t("Finding review", "Revisión de hallazgos"), d: t("Every raw finding is re-validated before it is kept.", "Cada hallazgo inicial se vuelve a validar antes de conservarlo."), color: cy },
        { n: '04', name: t("Network services audit", "Auditoría de servicios de red"), d: t("Open TCP and UDP services found, fingerprinted and tested.", "Servicios TCP y UDP abiertos localizados, identificados y evaluados."), color: amb },
        { n: '05', name: t("Website discovery", "Descubrimiento web"), d: t("Routes, APIs and technologies catalogued.", "Catálogo de rutas, APIs y tecnologías."), color: grn },
        { n: '06', name: t("Web audits", "Auditorías web"), d: t("Checks designed per app, executed and proven.", "Pruebas diseñadas para cada app, ejecutadas y demostradas."), color: red },
      ],
      routes: [
        { m: 'POST', mc: amb, path: '/api/auth/login', note: 'email + GitHub SSO' },
        { m: 'GET', mc: cy, path: '/api/v1/exams/attempts/{id}', note: t("student-scoped", "limitado al alumno") },
        { m: 'POST', mc: amb, path: '/graphql', note: t("introspection on", "introspección activa") },
        { m: 'PUT', mc: vio, path: '/api/v1/certificates/{id}/pdf', note: t("file render", "genera archivo") },
        { m: 'GET', mc: cy, path: '/admin/labs', note: t("role: instructor", "rol: instructor") },
      ],
      features: [
        { t: t("Continuous agent teams", "Equipos de agentes continuos"), d: t("Continuously test code, dependencies, web apps, mobile apps, services and infrastructure for exploitable weaknesses.", "Prueban de forma continua código, dependencias, apps web y móviles, servicios e infraestructura en busca de debilidades explotables."), c: red },
        { t: t("Zero-day discovery", "Descubrimiento de zero-days"), d: t("Finds unknown vulnerabilities with deep reasoning and attack-path analysis.", "Encuentra vulnerabilidades desconocidas mediante razonamiento profundo y análisis de rutas de ataque."), c: red },
        { t: t("Zero false positives", "Cero falsos positivos"), d: t("Static plus dynamic validation proves real impact before anything is reported.", "La validación estática y dinámica demuestra el impacto real antes de informar."), c: red },
        { t: t("Fits your workflow", "Se integra en tu flujo de trabajo"), d: t("Connects to GitHub, CI/CD and the Xcalon API, with offensive checks wherever you build.", "Se conecta con GitHub, CI/CD y la API de Xcalon, con pruebas ofensivas allí donde desarrollas."), c: cy },
        { t: t("Red Team Mode", "Modo Red Team"), d: t("Deeper testing on critical paths, always within the scope you authorize.", "Mayor profundidad en las rutas críticas, siempre dentro del alcance que autorizas."), c: cy },
        { t: t("Autonomous research in depth", "Investigación autónoma en profundidad"), d: t("Combines code graphs with dynamic testing to investigate large, complex environments, with an auditable record of every check.", "Combina grafos de código y pruebas dinámicas para investigar entornos amplios y complejos, con un registro auditable de cada prueba."), c: cy },
      ],
    };})();
 const europe = [
  { t: t('Developed in Spain', 'Desarrollada en España'), d: t('Our own platform, with direct access to the people who build it, in Spanish or English.', 'Plataforma propia, con trato directo con quienes la desarrollan, en español o en inglés.') },
  { t: t('Less strategic dependence', 'Menos dependencia estratégica'), d: t('A European supplier for offensive security, a capability that has often depended on vendors outside the EU.', 'Un proveedor europeo de seguridad ofensiva, una capacidad que a menudo ha dependido de fabricantes de fuera de la UE.') },
  { t: t('Your choice of AI provider', 'Tú eliges el proveedor de IA'), d: t('Connect your organization’s own AI provider accounts and decide which ones each assessment can use.', 'Conecta las cuentas de IA de tu organización y decide cuáles puede usar cada evaluación.') },
  { t: t('Evidence for European regulation', 'Evidencias para la normativa europea'), d: t('Traceable tests and findings that can support your NIS2, DORA and ENS security work.', 'Pruebas y hallazgos trazables que pueden apoyar tu trabajo de seguridad en NIS2, DORA y ENS.') },
 ];
 return <><Head><title>{t('Xcalon · European AI offensive security for code, perimeter, web and mobile apps', 'Xcalon · Seguridad ofensiva europea con IA para código, perímetro, web y móvil')}</title><meta name="description" content={t('Spanish and European offensive security technology. AI agent teams continuously test your code, external attack surface, web and mobile apps, with evidence and a fix for every finding.', 'Tecnología española y europea de seguridad ofensiva. Equipos de agentes de IA evalúan de forma continua tu código, superficie externa y apps web y móviles, con evidencias y una solución para cada hallazgo.')}/>{localeLinks({ locale })}</Head>


<div style={{"position": "relative", "minHeight": "100vh", "overflow": "hidden", "backgroundColor": "#06080c", "backgroundImage": "linear-gradient(rgba(255,255,255,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.025) 1px,transparent 1px)", "backgroundSize": "44px 44px"}}>
  {backdrop && <>
    <div style={{"position": "absolute", "inset": "0", "pointerEvents": "none", "overflow": "hidden", "zIndex": "0"}}>
      <div style={{"position": "absolute", "width": "720px", "height": "720px", "left": "10%", "top": "-300px", "borderRadius": "50%", "background": "rgba(75,240,192,0.13)", "filter": "blur(130px)"}}></div>
      <div style={{"position": "absolute", "width": "560px", "height": "560px", "right": "-180px", "top": "900px", "borderRadius": "50%", "background": "rgba(60,220,170,0.08)", "filter": "blur(140px)"}}></div>
      <div style={{"position": "absolute", "width": "520px", "height": "520px", "left": "-200px", "top": "2100px", "borderRadius": "50%", "background": "rgba(75,240,192,0.08)", "filter": "blur(130px)"}}></div>
      <div style={{"position": "absolute", "width": "480px", "height": "480px", "right": "5%", "top": "3300px", "borderRadius": "50%", "background": "rgba(255,90,90,0.07)", "filter": "blur(130px)"}}></div>
    </div>
  </>}

  <div style={{"position": "relative", "zIndex": "1", "display": "flex", "flexDirection": "column"}}>


    <header className={menu ? "nx-nav open" : "nx-nav"} style={{"position": "sticky", "top": "0", "zIndex": "5", "padding": "14px 24px", "display": "flex", "justifyContent": "center"}}>
      <button className="nx-menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{t("Menu", "Menú")}</button><div style={{"width": "100%", "maxWidth": "1180px", "display": "flex", "alignItems": "center", "justifyContent": "space-between", "gap": "20px", "flexWrap": "wrap", "padding": "10px 12px 10px 18px", "borderRadius": "16px", "background": "rgba(10,14,20,0.55)", "backdropFilter": "blur(22px) saturate(150%)", "border": "1px solid rgba(255,255,255,0.08)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.05)"}}>
        <a href={"#home"} style={{"display": "flex", "alignItems": "center", "gap": "11px", "color": "#E6ECF4"}}>
          <Image unoptimized src="/xcalon.svg" alt="Xcalon" width={130} height={40} />
        </a>
        <nav style={{"display": "flex", "alignItems": "center", "gap": "6px", "flexWrap": "wrap", "fontSize": "13.5px"}}>
          <a href="#europe" style={{"padding": "8px 12px", "borderRadius": "9px", "color": "rgba(230,236,244,0.7)"}} className="nx-hover-0">{t("European tech", "Soberanía")}</a>
          <a href={"#code"} style={{"padding": "8px 12px", "borderRadius": "9px", "color": "rgba(230,236,244,0.7)"}} className="nx-hover-0">{t("Code", "Código")}</a>
          <a href={"#external"} style={{"padding": "8px 12px", "borderRadius": "9px", "color": "rgba(230,236,244,0.7)"}} className="nx-hover-1">Red team</a>
          <a href={"#websites"} style={{"padding": "8px 12px", "borderRadius": "9px", "color": "rgba(230,236,244,0.7)"}} className="nx-hover-2">{t("Web apps", "Apps web")}</a>
          <a href={"#mobile"} style={{"padding": "8px 12px", "borderRadius": "9px", "color": "rgba(230,236,244,0.7)"}} className="nx-hover-3">{t("Mobile apps", "Móviles")}</a>
          <a href={`https://docs.${domain}/`} style={{"padding": "8px 12px", "borderRadius": "9px", "color": "rgba(230,236,244,0.7)"}} className="nx-hover-4">Docs</a>
          <a href={"#contact"} style={{"padding": "8px 12px", "borderRadius": "9px", "color": "rgba(230,236,244,0.7)"}} className="nx-hover-5">{t("Contact", "Contacto")}</a>
          <a href={`https://dashboard.${domain}/auth/login`} style={{"padding": "8px 12px", "borderRadius": "9px", "color": "rgba(230,236,244,0.7)"}} className="nx-hover-6">{t("Log in", "Entrar")}</a>
          <Link href={localePath(other)} hrefLang={other} lang={other} aria-label={t("Ver en español", "View in English")} style={{"padding": "8px 12px", "borderRadius": "9px", "color": "rgba(230,236,244,0.7)"}} className="nx-hover-6 nx-keep">{other.toUpperCase()}</Link>
          <Link href={demoPath} style={{"marginLeft": "6px", "padding": "7px 15px", "borderRadius": "10px", "fontWeight": "500", "color": "#4BF0C0", "border": "1px solid rgba(75,240,192,0.5)"}} className="nx-hover-9 nx-keep">{t("Book a demo", "Reservar demo")}</Link>
          <Link href={accessPath} style={{"marginLeft": "6px", "padding": "8px 16px", "borderRadius": "10px", "fontWeight": "500", "color": "#04070a", "background": "#4BF0C0", "boxShadow": "0 0 24px -4px rgba(75,240,192,0.6)"}} className="nx-hover-7">{t("Request access", "Solicitar acceso")}</Link>
        </nav>
      </div>
    </header>

    <main id={"home"} style={{"display": "flex", "flexDirection": "column", "alignItems": "center", "padding": "0 24px"}}>


      <section style={{"width": "100%", "maxWidth": "1180px", "padding": "72px 0 56px", "display": "flex", "flexDirection": "column", "alignItems": "center", "gap": "26px", "textAlign": "center"}}>
        <span style={{"display": "inline-flex", "alignItems": "center", "gap": "8px", "padding": "6px 12px", "borderRadius": "999px", "fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.14em", "color": "#4BF0C0", "background": "rgba(75,240,192,0.08)", "border": "1px solid rgba(75,240,192,0.3)"}}><span style={{"width": "6px", "height": "6px", "borderRadius": "50%", "background": "#4BF0C0", "boxShadow": "0 0 8px #4BF0C0", "animation": "nxpulse 1.8s ease-in-out infinite"}}></span><Flags/>{t("SPANISH & EUROPEAN TECHNOLOGY", "TECNOLOGÍA ESPAÑOLA Y EUROPEA")}</span>
        <h1 style={{"margin": "0", "maxWidth": "960px", "fontSize": "clamp(40px,6.2vw,72px)", "lineHeight": "1.04", "fontWeight": "500", "letterSpacing": "-0.035em", "textWrap": "balance"}}>Xcalon - <span style={{"color": "#4BF0C0", "textShadow": "0 0 40px rgba(75,240,192,0.35)"}}>{t("European Agentic Offensive Security Platform", "Plataforma europea de seguridad ofensiva con agentes de IA")}</span></h1>
        <p style={{"margin": "0", "maxWidth": "660px", "fontSize": "18px", "lineHeight": "1.55", "color": "rgba(230,236,244,0.62)", "textWrap": "pretty"}}>{t("Built in Spain for large enterprises and public administrations. Agent teams continuously test your code, applications and infrastructure, and prove every finding with evidence and a fix.", "Desarrollada en España para grandes empresas y administraciones públicas. Equipos de agentes evalúan de forma continua tu código, tus aplicaciones y tu infraestructura, y demuestran cada hallazgo con evidencias y una solución.")}</p>
        <div style={{"display": "flex", "gap": "12px", "flexWrap": "wrap", "justifyContent": "center"}}>
          <Link href={accessPath} style={{"padding": "14px 24px", "borderRadius": "12px", "fontWeight": "500", "fontSize": "15px", "color": "#04070a", "background": "#4BF0C0", "boxShadow": "0 0 34px -6px rgba(75,240,192,0.7)"}} className="nx-hover-8">{t("Request access", "Solicitar acceso")}</Link>
          <Link href={demoPath} style={{"padding": "14px 24px", "borderRadius": "12px", "fontWeight": "500", "fontSize": "15px", "color": "#E6ECF4", "background": "rgba(255,255,255,0.05)", "border": "1px solid rgba(255,255,255,0.12)", "backdropFilter": "blur(12px)"}} className="nx-hover-9">{t("Book a demo", "Reservar demo")}</Link>
        </div>
        <span style={{"marginTop": "-12px", "fontSize": "13px", "color": "rgba(230,236,244,0.5)"}}>{t("Want to meet us first? Book a demo, no commitment. Platform access is by invitation.", "¿Quieres conocernos primero? Reserva una demo sin compromiso. El acceso a la plataforma es por invitación.")}</span>
        <div style={{"display": "flex", "gap": "8px", "flexWrap": "wrap", "justifyContent": "center", "fontFamily": "'Geist Mono',monospace", "fontSize": "12px"}}>
          <a href={"#code"} style={{"display": "inline-flex", "alignItems": "center", "gap": "8px", "padding": "8px 13px", "borderRadius": "10px", "color": "rgba(230,236,244,0.8)", "background": "rgba(255,255,255,0.04)", "border": "1px solid rgba(255,255,255,0.1)"}} className="nx-hover-10"><span style={{"color": "#4BF0C0"}}>01</span>{t("Code + PR monitoring", "Código + revisión de PRs")}</a>
          <a href={"#external"} style={{"display": "inline-flex", "alignItems": "center", "gap": "8px", "padding": "8px 13px", "borderRadius": "10px", "color": "rgba(230,236,244,0.8)", "background": "rgba(255,255,255,0.04)", "border": "1px solid rgba(255,255,255,0.1)"}} className="nx-hover-11"><span style={{"color": "#4BF0C0"}}>02</span>{t("External attack surface red team", "Red team de superficie externa")}</a>
          <a href={"#websites"} style={{"display": "inline-flex", "alignItems": "center", "gap": "8px", "padding": "8px 13px", "borderRadius": "10px", "color": "rgba(230,236,244,0.8)", "background": "rgba(255,255,255,0.04)", "border": "1px solid rgba(255,255,255,0.1)"}} className="nx-hover-12"><span style={{"color": "#4BF0C0"}}>03</span>{t("Web app pentest", "Pentest de apps web")}</a>
          <a href={"#mobile"} style={{"display": "inline-flex", "alignItems": "center", "gap": "8px", "padding": "8px 13px", "borderRadius": "10px", "color": "rgba(230,236,244,0.8)", "background": "rgba(255,255,255,0.04)", "border": "1px solid rgba(255,255,255,0.1)"}} className="nx-hover-13"><span style={{"color": "#4BF0C0"}}>04</span>{t("Mobile app pentest", "Pentest de apps móviles")}</a>
        </div>

        <div style={{"width": "100%", "maxWidth": "980px", "marginTop": "22px", "padding": "18px", "borderRadius": "22px", "textAlign": "left", "background": "linear-gradient(180deg,rgba(255,255,255,0.055),rgba(255,255,255,0.018))", "backdropFilter": "blur(24px) saturate(150%)", "border": "1px solid rgba(255,255,255,0.09)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.07),0 40px 90px -30px rgba(0,0,0,0.8)"}}>
          <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "12px", "flexWrap": "wrap", "padding": "2px 6px 14px"}}>
            <div style={{"display": "flex", "alignItems": "center", "gap": "10px"}}><span style={{"width": "7px", "height": "7px", "borderRadius": "50%", "background": "oklch(0.8 0.15 160)", "boxShadow": "0 0 8px oklch(0.8 0.15 160)"}}></span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.12em", "color": "rgba(230,236,244,0.6)"}}>{t("ATTACK PATH · LIVE", "RUTA DE ATAQUE · EN VIVO")}</span></div>
            <div style={{"display": "flex", "gap": "6px", "flexWrap": "wrap", "fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px"}}>
              <span style={{"padding": "4px 9px", "borderRadius": "7px", "background": "rgba(255,255,255,0.04)", "border": "1px solid rgba(255,255,255,0.08)", "color": "rgba(230,236,244,0.7)"}}>{t("entry: POST /api/export", "entrada: POST /api/export")}</span>
              <span style={{"padding": "4px 9px", "borderRadius": "7px", "background": "rgba(255,90,90,0.1)", "border": "1px solid rgba(255,90,90,0.35)", "color": "#ff9a9a"}}>{t("validated · PoC attached", "validado · PoC adjunta")}</span>
            </div>
          </div>
          <div style={{"borderRadius": "14px", "background": "rgba(0,0,0,0.35)", "border": "1px solid rgba(255,255,255,0.06)", "padding": "10px"}}>
            <svg viewBox={"0 0 880 240"} style={{"display": "block", "width": "100%", "height": "auto"}}>
              <g stroke={"rgba(75,240,192,0.7)"} strokeWidth={"1.4"} fill={"none"} strokeDasharray={"6 7"} style={{"animation": "nxdash 6s linear infinite", "animationPlayState": animState}}>
                <path d={"M70,120 L210,60"}></path><path d={"M70,120 L210,180"}></path><path d={"M210,60 L380,40"}></path><path d={"M210,60 L380,120"}></path><path d={"M210,180 L380,200"}></path><path d={"M380,40 L560,80"}></path><path d={"M380,120 L560,160"}></path><path d={"M380,200 L560,160"}></path><path d={"M560,80 L740,120"}></path>
              </g>
              <path d={"M70,120 L210,60 L380,120 L560,160 L740,120"} stroke={"#ff6b6b"} strokeWidth={"2"} fill={"none"} opacity={"0.9"}></path>
              <g fontFamily={"Geist Mono, monospace"} fontSize={"10"} fill={"rgba(230,236,244,0.55)"}>
                <circle cx={"70"} cy={"120"} r={"6"} fill={"#E6ECF4"}></circle><text x={"40"} y={"146"}>{t("entry", "entrada")}</text>
                <circle cx={"210"} cy={"60"} r={"5"} fill={"#4BF0C0"}></circle><text x={"182"} y={"44"}>auth.check</text>
                <circle cx={"210"} cy={"180"} r={"5"} fill={"#4BF0C0"}></circle><text x={"182"} y={"206"}>rate.limit</text>
                <circle cx={"380"} cy={"40"} r={"5"} fill={"rgba(230,236,244,0.6)"}></circle><text x={"352"} y={"26"}>cache.get</text>
                <circle cx={"380"} cy={"120"} r={"5"} fill={"#ff6b6b"}></circle><text x={"352"} y={"146"}>export.build</text>
                <circle cx={"380"} cy={"200"} r={"5"} fill={"rgba(230,236,244,0.6)"}></circle><text x={"352"} y={"226"}>audit.log</text>
                <circle cx={"560"} cy={"80"} r={"5"} fill={"rgba(230,236,244,0.6)"}></circle><text x={"532"} y={"64"}>s3.put</text>
                <circle cx={"560"} cy={"160"} r={"5"} fill={"#ff6b6b"}></circle><text x={"532"} y={"186"}>path.join</text>
                <circle cx={"740"} cy={"120"} r={"9"} fill={"#ff6b6b"} style={{"filter": "drop-shadow(0 0 8px #ff6b6b)"}}></circle><text x={"712"} y={"98"} fill={"#ff9a9a"}>0-DAY</text><text x={"700"} y={"148"} fill={"rgba(230,236,244,0.55)"}>{t("file read", "lee archivo")}</text>
              </g>
            </svg>
          </div>
        </div>
      </section>


      <section style={{"width": "100%", "maxWidth": "1180px", "display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(220px,1fr))", "gap": "12px"}}>
        <div style={{"padding": "22px 24px", "borderRadius": "16px", "background": "linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.015))", "border": "1px solid rgba(255,255,255,0.07)", "display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "28px", "fontWeight": "500", "letterSpacing": "-0.02em", "color": "#4BF0C0"}}>0 FP</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.1em", "color": "rgba(230,236,244,0.5)"}}>{t("FALSE-POSITIVE STANDARD", "ESTÁNDAR DE FALSOS POSITIVOS")}</span></div>
        <div style={{"padding": "22px 24px", "borderRadius": "16px", "background": "linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.015))", "border": "1px solid rgba(255,255,255,0.07)", "display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "28px", "fontWeight": "500", "letterSpacing": "-0.02em"}}>{t("100% traceable", "100 % trazable")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.1em", "color": "rgba(230,236,244,0.5)"}}>{t("EVERY CHECK IS LOGGED", "CADA PRUEBA QUEDA REGISTRADA")}</span></div>
        <div style={{"padding": "22px 24px", "borderRadius": "16px", "background": "linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.015))", "border": "1px solid rgba(255,255,255,0.07)", "display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "28px", "fontWeight": "500", "letterSpacing": "-0.02em"}}>{t("Fits your stack", "Se integra contigo")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.1em", "color": "rgba(230,236,244,0.5)"}}>GITHUB · CI/CD · API</span></div>
      </section>


      <section id="europe" style={{"width": "100%", "maxWidth": "1180px", "padding": "110px 0 0"}}>
        <div style={{"padding": "clamp(24px,4vw,44px)", "borderRadius": "26px", "display": "flex", "flexDirection": "column", "gap": "32px", "background": "linear-gradient(135deg,rgba(60,110,255,0.14),rgba(255,255,255,0.02) 60%)", "border": "1px solid rgba(120,155,255,0.3)"}}>
          <div style={{"display": "flex", "flexDirection": "column", "gap": "14px", "maxWidth": "780px"}}>
            <span style={{"display": "inline-flex", "alignItems": "center", "gap": "10px", "fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.16em", "color": "#4BF0C0"}}><Flags/>{t("TECHNOLOGICAL SOVEREIGNTY", "SOBERANÍA TECNOLÓGICA")}</span>
            <h2 style={{"margin": "0", "fontSize": "clamp(30px,4vw,46px)", "lineHeight": "1.08", "fontWeight": "500", "letterSpacing": "-0.03em", "textWrap": "balance"}}>{t("Spanish technology. European by conviction.", "Tecnología española. Europea por convicción.")}</h2>
            <p style={{"margin": "0", "fontSize": "16px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.7)", "textWrap": "pretty"}}>{t("Knowing where your organization is vulnerable is strategic information. Xcalon gives European companies and public administrations a home-grown option for one of the most sensitive functions in cybersecurity.", "Saber dónde es vulnerable tu organización es información estratégica. Xcalon ofrece a las empresas y administraciones públicas europeas una alternativa propia para una de las funciones más sensibles de la ciberseguridad.")}</p>
          </div>
          <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(230px,1fr))", "gap": "12px"}}>
            {europe.map(item => <article key={item.t} style={{"padding": "20px", "borderRadius": "16px", "display": "flex", "flexDirection": "column", "gap": "8px", "background": "rgba(6,8,12,0.5)", "border": "1px solid rgba(255,255,255,0.08)"}}><h3 style={{"margin": "0", "fontSize": "17px", "fontWeight": "500"}}>{item.t}</h3><p style={{"margin": "0", "fontSize": "13.5px", "lineHeight": "1.55", "color": "rgba(230,236,244,0.62)", "textWrap": "pretty"}}>{item.d}</p></article>)}
          </div>
          <Link href={demoPath} style={{"alignSelf": "flex-start", "fontSize": "15px", "fontWeight": "500"}}>{t("Talk to the team in Spain →", "Habla con el equipo en España →")}</Link>
        </div>
      </section>

      <section id={"platform"} style={{"width": "100%", "maxWidth": "1180px", "padding": "110px 0 0", "display": "flex", "flexDirection": "column", "gap": "36px"}}>
        <div style={{"display": "flex", "flexDirection": "column", "gap": "12px", "maxWidth": "720px"}}>
          <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.16em", "color": "#4BF0C0"}}>{t("WHAT XCALON DOES · FOUR SERVICES", "QUÉ HACE XCALON · CUATRO SERVICIOS")}</span>
          <h2 style={{"margin": "0", "fontSize": "clamp(30px,4vw,46px)", "lineHeight": "1.08", "fontWeight": "500", "letterSpacing": "-0.03em", "textWrap": "balance"}}>{t("Offensive security across your entire attack surface.", "Seguridad ofensiva para toda tu superficie de ataque.")}</h2>
          <p style={{"margin": "0", "fontSize": "16px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "textWrap": "pretty"}}>{t("Provide a repository, a company name, a URL or a mobile app. Xcalon runs a full assessment and reports only what it proved exploitable. Every service is available as a one-off assessment or as continuous pentesting.", "Indica un repositorio, el nombre de una empresa, una URL o una app móvil. Xcalon realiza una evaluación completa y solo informa de lo que ha demostrado que es explotable. Todos los servicios están disponibles de forma puntual o como pentesting continuo.")}</p>
        </div>
        <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(260px,1fr))", "gap": "14px"}}>
          {services.map((s, index) => <Fragment key={index}>
            <a href={s.href} style={{"padding": "24px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "14px", "color": "#E6ECF4", "background": "linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.018))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,255,255,0.08)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}} className="nx-hover-14">
              <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.12em", "color": "#4BF0C0"}}>{s.n} · {s.tag}</span>
              <h3 style={{"margin": "0", "fontSize": "21px", "lineHeight": "1.2", "fontWeight": "500", "letterSpacing": "-0.015em", "textWrap": "balance"}}>{s.t}</h3>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "4px", "padding": "10px 12px", "borderRadius": "10px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.06)"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10px", "letterSpacing": "0.1em", "color": "rgba(230,236,244,0.45)"}}>{t("YOU PROVIDE", "NOS FACILITAS")}</span><span style={{"fontSize": "13px", "color": "rgba(230,236,244,0.85)"}}>{s.input}</span></div>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "8px"}}>
                {s.does.map((d, index) => <Fragment key={index}>
                  <div style={{"display": "flex", "gap": "9px", "alignItems": "flex-start", "fontSize": "13.5px", "lineHeight": "1.45", "color": "rgba(230,236,244,0.7)"}}><span style={{"flex": "none", "width": "6px", "height": "6px", "marginTop": "6px", "transform": "rotate(45deg)", "background": s.c}}></span><span >{d}</span></div>
                </Fragment>)}
              </div>
              <div style={{"marginTop": "auto", "display": "flex", "flexDirection": "column", "gap": "5px", "padding": "10px 12px", "borderRadius": "10px", "background": "rgba(75,240,192,0.07)", "border": "1px solid rgba(75,240,192,0.28)"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10px", "letterSpacing": "0.1em", "color": "#4BF0C0"}}>{t("CONTINUOUS PENTESTING", "PENTESTING CONTINUO")}</span><span style={{"fontSize": "13px", "lineHeight": "1.45", "color": "rgba(230,236,244,0.85)"}}>{s.always}</span></div>
              <span style={{"paddingTop": "4px", "fontSize": "13.5px", "color": "#4BF0C0"}}>{t("See how it works →", "Ver cómo funciona →")}</span>
            </a>
          </Fragment>)}
        </div>
      </section>


      <section id={"code"} style={{"width": "100%", "maxWidth": "1180px", "padding": "120px 0 0", "display": "flex", "flexDirection": "column", "gap": "36px"}}>
        <div style={{"display": "flex", "flexDirection": "column", "gap": "12px", "maxWidth": "760px"}}>
          <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.16em", "color": "#4BF0C0"}}>{t("01 · CODE SCANNING", "01 · AUDITORÍA DE CÓDIGO")}</span>
          <h2 style={{"margin": "0", "fontSize": "clamp(30px,4vw,46px)", "lineHeight": "1.08", "fontWeight": "500", "letterSpacing": "-0.03em", "textWrap": "balance"}}>{t("Find zero-days in your code. Then review every commit and PR.", "Encuentra zero-days en tu código. Después, revisa cada commit y cada PR.")}</h2>
          <p style={{"margin": "0", "fontSize": "16px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "textWrap": "pretty"}}>{t("Connect GitHub or upload a ZIP. A full scan builds a code graph and looks for unknown vulnerabilities from every entry point. After that, Xcalon keeps watching: each new commit and pull request is checked before it ships.", "Conecta GitHub o sube un ZIP. Un análisis completo construye el grafo del código y busca vulnerabilidades desconocidas desde cada punto de entrada. A partir de ahí, Xcalon revisa cada nuevo commit y pull request antes de su despliegue.")}</p>
        </div>
        <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(340px,1fr))", "gap": "16px"}}>
          <div style={{"padding": "22px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "14px", "background": "linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.018))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,255,255,0.08)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
            <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "10px", "flexWrap": "wrap"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "rgba(230,236,244,0.45)"}}>{t("FULL REPOSITORY · ZERO-DAY RESEARCH", "REPOSITORIO COMPLETO · ZERO-DAYS")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "color": "rgba(230,236,244,0.7)"}}>hacktricks/training-platform</span></div>
            <div style={{"display": "grid", "gridTemplateColumns": "repeat(3,minmax(0,1fr))", "gap": "8px"}}>
              <div style={{"padding": "12px", "borderRadius": "12px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.06)", "display": "flex", "flexDirection": "column", "gap": "4px"}}><span style={{"fontSize": "20px", "fontWeight": "500"}}>30</span><span style={{"fontSize": "11.5px", "color": "rgba(230,236,244,0.5)"}}>{t("entry points", "puntos de entrada")}</span></div>
              <div style={{"padding": "12px", "borderRadius": "12px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.06)", "display": "flex", "flexDirection": "column", "gap": "4px"}}><span style={{"fontSize": "20px", "fontWeight": "500"}}>{t("1,367", "1.367")}</span><span style={{"fontSize": "11.5px", "color": "rgba(230,236,244,0.5)"}}>{t("threat checks", "pruebas")}</span></div>
              <div style={{"padding": "12px", "borderRadius": "12px", "background": "rgba(255,90,90,0.08)", "border": "1px solid rgba(255,90,90,0.3)", "display": "flex", "flexDirection": "column", "gap": "4px"}}><span style={{"fontSize": "20px", "fontWeight": "500", "color": "#ff9a9a"}}>46</span><span style={{"fontSize": "11.5px", "color": "rgba(230,236,244,0.5)"}}>{t("proven vulnerabilities", "vulnerabilidades demostradas")}</span></div>
            </div>
            <div style={{"padding": "16px", "borderRadius": "14px", "display": "flex", "flexDirection": "column", "gap": "10px", "background": "linear-gradient(180deg,rgba(255,90,90,0.07),rgba(0,0,0,0.25))", "border": "1px solid rgba(255,90,90,0.28)"}}>
              <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "10px", "flexWrap": "wrap"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.1em", "color": "#ff9a9a"}}>{t("0-DAY · CRITICAL", "0-DAY · CRÍTICA")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "color": "rgba(230,236,244,0.55)"}}>{t("PoC + fix attached", "PoC y solución adjuntas")}</span></div>
              <span style={{"fontSize": "15px", "fontWeight": "500", "textWrap": "pretty"}}>{t("Certificate export reads any file on the server", "La exportación de certificados permite leer cualquier archivo del servidor")}</span>
              <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11.5px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "overflowWrap": "anywhere"}}>POST /api/export → export.build() → path.join(BASE, req.body.name) → fs.readFile</span>
            </div>
            <div style={{"marginTop": "auto", "display": "flex", "gap": "6px", "flexWrap": "wrap", "fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "color": "rgba(230,236,244,0.65)"}}><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>GitHub</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>{t("ZIP upload", "Subida de ZIP")}</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>{t("Code graph", "Grafo de código")}</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>{t("Dynamic validation", "Validación dinámica")}</span></div>
          </div>

          <div style={{"padding": "22px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "14px", "background": "linear-gradient(180deg,rgba(75,240,192,0.07),rgba(255,255,255,0.018))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(75,240,192,0.28)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
            <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "10px", "flexWrap": "wrap"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "rgba(230,236,244,0.45)"}}>{t("CONTINUOUS MONITORING · COMMITS & PRs", "REVISIÓN CONTINUA · COMMITS Y PRs")}</span><span style={{"display": "inline-flex", "alignItems": "center", "gap": "6px", "fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "color": "#4BF0C0"}}><span style={{"width": "6px", "height": "6px", "borderRadius": "50%", "background": "#4BF0C0", "boxShadow": "0 0 8px #4BF0C0", "animation": "nxpulse 1.8s ease-in-out infinite"}}></span>{t("watching main", "revisando main")}</span></div>
            <div style={{"display": "flex", "flexDirection": "column", "borderRadius": "14px", "overflow": "hidden", "border": "1px solid rgba(255,255,255,0.07)"}}>
              {commits.map((c, index) => <Fragment key={index}>
                <div style={{"display": "grid", "gridTemplateColumns": "72px minmax(0,1fr)", "gap": "10px", "padding": "11px 14px", "background": "rgba(0,0,0,0.25)", "borderBottom": "1px solid rgba(255,255,255,0.05)"}}>
                  <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "color": "rgba(230,236,244,0.55)", "paddingTop": "1px"}}>{c.ref}</span>
                  <div style={{"display": "flex", "flexDirection": "column", "gap": "5px", "minWidth": "0"}}>
                    <span style={{"fontSize": "13px", "overflowWrap": "anywhere"}}>{c.title}</span>
                    <span style={{"alignSelf": "flex-start", "fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "padding": "2px 7px", "borderRadius": "6px", "color": c.fg, "background": c.bg, "border": `1px solid ${c.bd}`}}>{c.status}</span>
                  </div>
                </div>
              </Fragment>)}
            </div>
            <span style={{"fontSize": "12.5px", "lineHeight": "1.5", "color": "rgba(230,236,244,0.55)"}}>{t("Findings are posted on the PR with the PoC and a suggested fix, before anything is merged.", "Los hallazgos se publican en la PR con la PoC y una propuesta de solución, antes de integrar los cambios.")}</span>
            <div style={{"marginTop": "auto", "display": "flex", "gap": "6px", "flexWrap": "wrap", "fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "color": "rgba(230,236,244,0.65)"}}><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>{t("Every commit", "Cada commit")}</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>{t("PR review", "Revisión de PRs")}</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>{t("CI/CD gate", "Control en CI/CD")}</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>API</span></div>
          </div>
        </div>
        <ContinuousBand label={t("ALWAYS ON", "SIEMPRE ACTIVO")} title={t("Continuous code audits", "Auditorías de código continuas")} text={t("Always-on agent teams re-audit your repositories and review each commit and PR, so new code and newly discovered attack paths don’t wait for the next yearly audit.", "Equipos de agentes siempre activos vuelven a auditar tus repositorios y revisan cada commit y PR, sin esperar a la próxima auditoría anual.")}/>
      </section>


      <section id={"external"} style={{"width": "100%", "maxWidth": "1180px", "padding": "120px 0 0", "display": "flex", "flexDirection": "column", "gap": "36px"}}>
        <div style={{"display": "flex", "flexDirection": "column", "gap": "12px", "maxWidth": "760px"}}>
          <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.16em", "color": "#4BF0C0"}}>{t("02 · EXTERNAL ATTACK SURFACE RED TEAM", "02 · RED TEAM DE SUPERFICIE EXTERNA")}</span>
          <h2 style={{"margin": "0", "fontSize": "clamp(30px,4vw,46px)", "lineHeight": "1.08", "fontWeight": "500", "letterSpacing": "-0.03em", "textWrap": "balance"}}>{t("Understand your real exposure, starting from your organization’s name.", "Descubre tu exposición real a partir del nombre de tu organización.")}</h2>
          <p style={{"margin": "0", "fontSize": "16px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "textWrap": "pretty"}}>{t("A full external blackbox assessment, from recon to controlled exploitation. Research agents map what the organization owns and prove ownership with sources. Offensive agents then test leaked secrets, exposed network services, misconfigurations and every web application they find.", "Una evaluación externa completa de caja negra, del reconocimiento a la explotación controlada. Los agentes de investigación identifican los activos de la organización y acreditan su titularidad con fuentes. Después, los agentes ofensivos evalúan secretos filtrados, servicios expuestos, errores de configuración y cada aplicación web encontrada.")}</p>
        </div>

        <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(200px,1fr))", "gap": "10px"}}>
          {extAttacks.map((x, index) => <Fragment key={index}>
            <div style={{"padding": "16px", "borderRadius": "14px", "display": "flex", "flexDirection": "column", "gap": "6px", "background": "rgba(255,90,90,0.05)", "border": "1px solid rgba(255,90,90,0.22)"}}>
              <span style={{"fontSize": "14.5px", "fontWeight": "500"}}>{x.t}</span>
              <span style={{"fontSize": "12.5px", "lineHeight": "1.5", "color": "rgba(230,236,244,0.58)", "textWrap": "pretty"}}>{x.d}</span>
            </div>
          </Fragment>)}
        </div>

        <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(340px,1fr))", "gap": "16px", "alignItems": "stretch"}}>
          <div style={{"padding": "22px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "14px", "background": "linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.018))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,255,255,0.08)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
            <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "rgba(230,236,244,0.45)"}}>{t("NEW EXTERNAL SCAN", "NUEVO ANÁLISIS EXTERNO")}</span>
            <div style={{"display": "grid", "gridTemplateColumns": "1fr 1fr", "gap": "4px", "padding": "4px", "borderRadius": "12px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.08)", "fontSize": "13px", "textAlign": "center"}}>
              <span style={{"padding": "9px", "borderRadius": "9px", "background": "rgba(75,240,192,0.14)", "color": "#E6ECF4"}}>{t("Research an organization", "Investigar una organización")}</span>
              <span style={{"padding": "9px", "borderRadius": "9px", "color": "rgba(230,236,244,0.5)"}}>{t("I have target assets", "Ya tengo los objetivos")}</span>
            </div>
            <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "12px", "color": "rgba(230,236,244,0.55)"}}>{t("Organization name", "Nombre de la organización")}</span><div style={{"padding": "11px 12px", "borderRadius": "10px", "background": "rgba(0,0,0,0.35)", "border": "1px solid rgba(75,240,192,0.4)", "fontSize": "14px"}}>{typedOrg}<span style={{"display": "inline-block", "width": "7px", "height": "15px", "marginLeft": "2px", "verticalAlign": "-2px", "background": "#4BF0C0", "animation": "nxblink 1s steps(1) infinite"}}></span></div></div>
            <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "12px", "color": "rgba(230,236,244,0.55)"}}>{t("Known root domains · optional", "Dominios raíz conocidos · opcional")}</span><div style={{"padding": "11px 12px", "borderRadius": "10px", "background": "rgba(0,0,0,0.35)", "border": "1px solid rgba(255,255,255,0.1)", "fontSize": "14px", "color": "rgba(230,236,244,0.8)"}}>hacktricks.wiki, hacktricks-training.com</div></div>
            <div style={{"display": "flex", "flexDirection": "column", "gap": "8px"}}><span style={{"fontSize": "12px", "color": "rgba(230,236,244,0.55)"}}>{t("What to look for", "Qué buscar")}</span>
              <div style={{"display": "flex", "flexWrap": "wrap", "gap": "6px", "fontSize": "12px"}}>
                <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(75,240,192,0.1)", "border": "1px solid rgba(75,240,192,0.35)"}}>{t("Root domains", "Dominios raíz")}</span>
                <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(75,240,192,0.1)", "border": "1px solid rgba(75,240,192,0.35)"}}>{t("IP ranges", "Rangos IP")}</span>
                <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(75,240,192,0.1)", "border": "1px solid rgba(75,240,192,0.35)"}}>{t("GitHub accounts", "Cuentas de GitHub")}</span>
                <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(75,240,192,0.1)", "border": "1px solid rgba(75,240,192,0.35)"}}>{t("GitLab groups", "Grupos de GitLab")}</span>
                <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(75,240,192,0.1)", "border": "1px solid rgba(75,240,192,0.35)"}}>{t("iOS apps", "Apps iOS")}</span>
                <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(75,240,192,0.1)", "border": "1px solid rgba(75,240,192,0.35)"}}>{t("Android apps", "Apps Android")}</span>
                <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(75,240,192,0.1)", "border": "1px solid rgba(75,240,192,0.35)"}}>{t("Subsidiaries", "Filiales")}</span>
                <span style={{"padding": "5px 10px", "borderRadius": "8px", "border": "1px solid rgba(255,255,255,0.1)", "color": "rgba(230,236,244,0.55)"}}>{t("Package publishers", "Editores de paquetes")}</span>
              </div>
            </div>
            <div style={{"marginTop": "auto", "display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "10px", "flexWrap": "wrap", "paddingTop": "6px"}}>
              <span style={{"display": "flex", "alignItems": "center", "gap": "8px", "fontSize": "12.5px", "color": "rgba(230,236,244,0.6)"}}><span style={{"width": "28px", "height": "16px", "borderRadius": "9px", "background": "rgba(255,255,255,0.1)", "position": "relative"}}><span style={{"position": "absolute", "left": "2px", "top": "2px", "width": "12px", "height": "12px", "borderRadius": "50%", "background": "rgba(230,236,244,0.6)"}}></span></span>{t("Research only", "Solo investigar")}</span>
              <span style={{"padding": "9px 16px", "borderRadius": "10px", "fontSize": "13px", "fontWeight": "500", "color": "#04070a", "background": "#4BF0C0"}}>{t("Start research", "Iniciar investigación")}</span>
            </div>
          </div>

          <div style={{"padding": "22px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "14px", "background": "linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.018))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,255,255,0.08)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
            <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "flex-start", "gap": "10px", "flexWrap": "wrap"}}>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "4px"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "oklch(0.8 0.15 160)"}}>{t("VERIFIED ORGANIZATION", "ORGANIZACIÓN VERIFICADA")}</span><span style={{"fontSize": "18px", "fontWeight": "500"}}>HackTricks</span><span style={{"fontSize": "12px", "color": "rgba(230,236,244,0.5)"}}>{t("Also known as HackTricks Wiki · HackTricks Training", "También conocida como HackTricks Wiki · HackTricks Training")}</span></div>
              <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "padding": "4px 9px", "borderRadius": "7px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.08)", "color": "rgba(230,236,244,0.7)"}}>{t("14 assets", "14 activos")}</span>
            </div>
            <div style={{"display": "flex", "flexDirection": "column", "borderRadius": "14px", "overflow": "hidden", "border": "1px solid rgba(255,255,255,0.07)"}}>
              {reconRows.map((r, index) => <Fragment key={index}>
                <div style={{"display": "grid", "gridTemplateColumns": "118px minmax(0,1fr)", "gap": "12px", "padding": "11px 14px", "background": "rgba(0,0,0,0.25)", "borderBottom": "1px solid rgba(255,255,255,0.05)"}}>
                  <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.06em", "color": "rgba(230,236,244,0.45)", "paddingTop": "2px"}}>{r.kind}</span>
                  <div style={{"display": "flex", "flexDirection": "column", "gap": "4px", "minWidth": "0"}}>
                    <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "12.5px", "overflowWrap": "anywhere"}}>{r.value}</span>
                    <span style={{"fontSize": "12px", "lineHeight": "1.45", "color": "rgba(230,236,244,0.55)"}}>“{r.quote}” <span style={{"color": "#4BF0C0"}}>{r.src}</span></span>
                  </div>
                </div>
              </Fragment>)}
            </div>
            <span style={{"fontSize": "12px", "color": "rgba(230,236,244,0.5)"}}>{t("Unproven look-alikes are left out. Ranges too broad to scan are listed for review.", "Los activos sin titularidad demostrada se descartan. Los rangos demasiado amplios se listan para su revisión.")}</span>
          </div>
        </div>

        <div style={{"padding": "24px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "18px", "background": "linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.015))", "border": "1px solid rgba(255,255,255,0.07)"}}>
          <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "baseline", "gap": "12px", "flexWrap": "wrap"}}><span style={{"fontSize": "17px", "fontWeight": "500"}}>{t("From organization name to proven risk", "Del nombre de la organización al riesgo demostrado")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "color": "rgba(230,236,244,0.45)"}}>{t("or skip recon and enter up to 25 targets yourself", "o introduce directamente hasta 25 objetivos")}</span></div>
          <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(150px,1fr))", "gap": "10px"}}>
            {pipeline.map((p, index) => <Fragment key={index}>
              <div style={{"padding": "14px", "borderRadius": "14px", "display": "flex", "flexDirection": "column", "gap": "8px", "background": "rgba(0,0,0,0.28)", "border": "1px solid rgba(255,255,255,0.06)"}}>
                <div style={{"display": "flex", "alignItems": "center", "gap": "8px"}}><span style={{"width": "7px", "height": "7px", "transform": "rotate(45deg)", "background": p.color, "boxShadow": `0 0 8px ${p.color}`}}></span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "color": "rgba(230,236,244,0.45)"}}>{p.n}</span></div>
                <span style={{"fontSize": "14px", "fontWeight": "500"}}>{p.name}</span>
                <span style={{"fontSize": "12.5px", "lineHeight": "1.5", "color": "rgba(230,236,244,0.55)", "textWrap": "pretty"}}>{p.d}</span>
              </div>
            </Fragment>)}
          </div>
        </div>
        <ContinuousBand label={t("ALWAYS ON", "SIEMPRE ACTIVO")} title={t("Continuous red teaming", "Red teaming continuo")} text={t("Always-on agent teams rediscover your perimeter and test new domains, services and leaks as they appear, within the scope you authorize.", "Equipos de agentes siempre activos redescubren tu perímetro y evalúan nuevos dominios, servicios y filtraciones a medida que aparecen, dentro del alcance que autorizas.")}/>
      </section>


      <section id={"websites"} style={{"width": "100%", "maxWidth": "1180px", "padding": "120px 0 0", "display": "flex", "flexDirection": "column", "gap": "36px"}}>
        <div style={{"display": "flex", "flexDirection": "column", "gap": "12px", "maxWidth": "760px"}}>
          <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.16em", "color": "#4BF0C0"}}>{t("03 · WEB APPLICATION PENTEST", "03 · PENTEST DE APLICACIONES WEB")}</span>
          <h2 style={{"margin": "0", "fontSize": "clamp(30px,4vw,46px)", "lineHeight": "1.08", "fontWeight": "500", "letterSpacing": "-0.03em", "textWrap": "balance"}}>{t("A full blackbox pentest of your web apps, starting from a URL.", "Un pentest completo de tus aplicaciones web a partir de una URL.")}</h2>
          <p style={{"margin": "0", "fontSize": "16px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "textWrap": "pretty"}}>{t("No source code needed. Agents map every route, API, role and technology like a pentester would, then design and run checks for that specific app: access control, injection, auth flows and business logic, logged in or anonymous.", "Sin necesidad de código fuente. Los agentes mapean rutas, APIs, roles y tecnologías como lo haría un pentester, y diseñan y ejecutan pruebas específicas para la aplicación: control de acceso, inyección, autenticación y lógica de negocio, con o sin sesión iniciada.")}</p>
        </div>

        <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(340px,1fr))", "gap": "16px"}}>
          <div style={{"padding": "22px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "14px", "background": "linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.018))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,255,255,0.08)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
            <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "10px", "flexWrap": "wrap"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "rgba(230,236,244,0.45)"}}>{t("APPLICATION · TRAINING PLATFORM", "APLICACIÓN · PLATAFORMA DE FORMACIÓN")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "color": "oklch(0.8 0.15 160)"}}>{t("3 origins grouped", "3 orígenes agrupados")}</span></div>
            <div style={{"display": "flex", "flexWrap": "wrap", "gap": "6px", "fontFamily": "'Geist Mono',monospace", "fontSize": "11.5px"}}>
              <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.08)"}}>training.hacktricks.wiki</span>
              <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.08)"}}>api.hacktricks-training.com</span>
              <span style={{"padding": "5px 10px", "borderRadius": "8px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.08)"}}>staging.hacktricks-training.com</span>
            </div>
            <div style={{"display": "flex", "flexDirection": "column", "borderRadius": "14px", "overflow": "hidden", "border": "1px solid rgba(255,255,255,0.07)"}}>
              {routes.map((rt, index) => <Fragment key={index}>
                <div style={{"display": "grid", "gridTemplateColumns": "64px minmax(0,1fr) auto", "gap": "10px", "alignItems": "center", "padding": "10px 14px", "background": "rgba(0,0,0,0.25)", "borderBottom": "1px solid rgba(255,255,255,0.05)"}}>
                  <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "color": rt.mc}}>{rt.m}</span>
                  <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "12px", "overflowWrap": "anywhere"}}>{rt.path}</span>
                  <span style={{"fontSize": "11.5px", "color": "rgba(230,236,244,0.5)"}}>{rt.note}</span>
                </div>
              </Fragment>)}
            </div>
            <div style={{"display": "flex", "gap": "6px", "flexWrap": "wrap", "fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "color": "rgba(230,236,244,0.6)"}}><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>Next.js</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>GraphQL</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>JWT bearer</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "border": "1px solid rgba(255,255,255,0.08)"}}>Cloudflare</span></div>
          </div>

          <div style={{"display": "flex", "flexDirection": "column", "gap": "16px"}}>
            <div style={{"padding": "22px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "12px", "background": "linear-gradient(180deg,rgba(255,90,90,0.07),rgba(255,255,255,0.015))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,90,90,0.28)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
              <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "10px", "flexWrap": "wrap"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "rgba(230,236,244,0.45)"}}>{t("THREAT CHECK", "PRUEBA DE SEGURIDAD")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "padding": "3px 8px", "borderRadius": "6px", "background": "rgba(255,90,90,0.14)", "border": "1px solid rgba(255,90,90,0.4)", "color": "#ff9a9a"}}>{t("VULNERABLE · HIGH", "VULNERABLE · ALTA")}</span></div>
              <span style={{"fontSize": "16px", "fontWeight": "500", "textWrap": "pretty"}}>{t("Another student's exam attempt can be read by changing its ID", "Es posible leer el examen de otro alumno cambiando su ID")}</span>
              <div style={{"display": "grid", "gridTemplateColumns": "86px minmax(0,1fr)", "gap": "6px 12px", "fontSize": "12.5px", "lineHeight": "1.5"}}><span style={{"color": "rgba(230,236,244,0.45)"}}>{t("Expectation", "Esperado")}</span><span style={{"color": "rgba(230,236,244,0.75)"}}>{t("Exam attempts are only returned to the student who took them.", "Cada examen solo se devuelve al alumno que lo realizó.")}</span><span style={{"color": "rgba(230,236,244,0.45)"}}>{t("Tested", "Prueba")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11.5px", "color": "rgba(230,236,244,0.75)", "overflowWrap": "anywhere"}}>{t("GET /api/v1/exams/attempts/4821 as student B", "GET /api/v1/exams/attempts/4821 como alumno B")}</span><span style={{"color": "rgba(230,236,244,0.45)"}}>{t("Evidence", "Evidencia")}</span><span style={{"color": "rgba(230,236,244,0.75)"}}>{t("200 OK with student A's answers, score and email. Request and response attached.", "200 OK con las respuestas, la nota y el email del alumno A. Petición y respuesta adjuntas.")}</span></div>
            </div>
            <div style={{"padding": "22px", "borderRadius": "20px", "display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(150px,1fr))", "gap": "16px", "background": "linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.015))", "border": "1px solid rgba(255,255,255,0.07)"}}>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "14px", "fontWeight": "500"}}>{t("Logged-in testing", "Pruebas con sesión")}</span><span style={{"fontSize": "12.5px", "lineHeight": "1.5", "color": "rgba(230,236,244,0.55)"}}>{t("Add credentials or a header so agents reach what customers see.", "Añade credenciales o una cabecera para que los agentes accedan a lo que ven tus clientes.")}</span></div>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "14px", "fontWeight": "500"}}>{t("Traffic guidance", "Control del tráfico")}</span><span style={{"fontSize": "12.5px", "lineHeight": "1.5", "color": "rgba(230,236,244,0.55)"}}>{t("Tell agents what to avoid, like payments or emails to real users.", "Indica qué deben evitar los agentes, como pagos o emails a usuarios reales.")}</span></div>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "14px", "fontWeight": "500"}}>{t("You choose what's audited", "Tú decides qué se audita")}</span><span style={{"fontSize": "12.5px", "lineHeight": "1.5", "color": "rgba(230,236,244,0.55)"}}>{t("Set how many apps run automatically; launch the rest when you want.", "Define cuántas aplicaciones se evalúan automáticamente y lanza el resto cuando quieras.")}</span></div>
            </div>
          </div>
        </div>
        <ContinuousBand label={t("ALWAYS ON", "SIEMPRE ACTIVO")} title={t("Continuous web pentesting", "Pentesting web continuo")} text={t("Always-on agent teams retest your applications as they evolve, covering new routes, roles and business logic, not a single point in time.", "Equipos de agentes siempre activos vuelven a evaluar tus aplicaciones a medida que evolucionan: nuevas rutas, roles y lógica de negocio, no una foto fija.")}/>
      </section>


      <section id={"mobile"} style={{"width": "100%", "maxWidth": "1180px", "padding": "120px 0 0", "display": "flex", "flexDirection": "column", "gap": "36px"}}>
        <div style={{"display": "flex", "flexDirection": "column", "gap": "12px", "maxWidth": "760px"}}>
          <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.16em", "color": "#4BF0C0"}}>{t("04 · MOBILE APPLICATION PENTEST", "04 · PENTEST DE APLICACIONES MÓVILES")}</span>
          <h2 style={{"margin": "0", "fontSize": "clamp(30px,4vw,46px)", "lineHeight": "1.08", "fontWeight": "500", "letterSpacing": "-0.03em", "textWrap": "balance"}}>{t("A full blackbox pentest of your Android and iOS apps.", "Un pentest completo de caja negra de tus apps Android e iOS.")}</h2>
          <p style={{"margin": "0", "fontSize": "16px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "textWrap": "pretty"}}>{t("Send a store link, an APK or an IPA. Agents analyze the app, run it, intercept its traffic and test both the app and the backend APIs it talks to.", "Envía un enlace a la tienda, un APK o un IPA. Los agentes analizan la app, la ejecutan, interceptan su tráfico y evalúan tanto la app como las APIs con las que se comunica.")}</p>
        </div>

        <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(340px,1fr))", "gap": "16px"}}>
          <div style={{"padding": "22px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "14px", "background": "linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.018))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,255,255,0.08)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
            <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "10px", "flexWrap": "wrap"}}>
              <div style={{"display": "flex", "alignItems": "center", "gap": "12px"}}>
                <div style={{"width": "40px", "height": "40px", "borderRadius": "11px", "display": "flex", "alignItems": "center", "justifyContent": "center", "background": "rgba(75,240,192,0.12)", "border": "1px solid rgba(75,240,192,0.35)", "fontFamily": "'Geist Mono',monospace", "fontSize": "13px", "color": "#4BF0C0"}}>HT</div>
                <div style={{"display": "flex", "flexDirection": "column", "gap": "2px"}}><span style={{"fontSize": "15px", "fontWeight": "500"}}>HackTricks Reader</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "color": "rgba(230,236,244,0.5)"}}>wiki.hacktricks.reader</span></div>
              </div>
              <div style={{"display": "flex", "gap": "6px", "fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px"}}><span style={{"padding": "4px 9px", "borderRadius": "7px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.08)"}}>Android</span><span style={{"padding": "4px 9px", "borderRadius": "7px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.08)"}}>iOS</span></div>
            </div>
            <div style={{"display": "flex", "flexDirection": "column", "borderRadius": "14px", "overflow": "hidden", "border": "1px solid rgba(255,255,255,0.07)"}}>
              {mobileSteps.map((m, index) => <Fragment key={index}>
                <div style={{"display": "grid", "gridTemplateColumns": "76px minmax(0,1fr)", "gap": "10px", "alignItems": "baseline", "padding": "10px 14px", "background": "rgba(0,0,0,0.25)", "borderBottom": "1px solid rgba(255,255,255,0.05)"}}>
                  <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.06em", "color": m.kc}}>{m.k}</span>
                  <span style={{"fontSize": "13px", "lineHeight": "1.45", "color": "rgba(230,236,244,0.78)"}}>{m.t}</span>
                </div>
              </Fragment>)}
            </div>
          </div>

          <div style={{"display": "flex", "flexDirection": "column", "gap": "16px"}}>
            <div style={{"padding": "22px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "12px", "background": "linear-gradient(180deg,rgba(255,90,90,0.07),rgba(255,255,255,0.015))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,90,90,0.28)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
              <div style={{"display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "10px", "flexWrap": "wrap"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "rgba(230,236,244,0.45)"}}>{t("MOBILE FINDING", "HALLAZGO MÓVIL")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "padding": "3px 8px", "borderRadius": "6px", "background": "rgba(255,90,90,0.14)", "border": "1px solid rgba(255,90,90,0.4)", "color": "#ff9a9a"}}>{t("VULNERABLE · CRITICAL", "VULNERABLE · CRÍTICA")}</span></div>
              <span style={{"fontSize": "16px", "fontWeight": "500", "textWrap": "pretty"}}>{t("A malicious link steals the user's session token", "Un enlace malicioso roba el token de sesión del usuario")}</span>
              <div style={{"display": "grid", "gridTemplateColumns": "86px minmax(0,1fr)", "gap": "6px 12px", "fontSize": "12.5px", "lineHeight": "1.5"}}><span style={{"color": "rgba(230,236,244,0.45)"}}>{t("Entry", "Entrada")}</span><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11.5px", "color": "rgba(230,236,244,0.75)", "overflowWrap": "anywhere"}}>hacktricks://open?url=https://evil.example</span><span style={{"color": "rgba(230,236,244,0.45)"}}>{t("Tested", "Prueba")}</span><span style={{"color": "rgba(230,236,244,0.75)"}}>{t("Opened the deep link on a test device while logged in.", "Se abrió el deep link en un dispositivo de pruebas con la sesión iniciada.")}</span><span style={{"color": "rgba(230,236,244,0.45)"}}>{t("Evidence", "Evidencia")}</span><span style={{"color": "rgba(230,236,244,0.75)"}}>{t("The in-app WebView loaded the attacker page with the bearer token in a JS bridge. Screen recording and captured request attached.", "La WebView de la app cargó la página del atacante con el token accesible desde un puente JS. Grabación de pantalla y petición capturada adjuntas.")}</span></div>
            </div>
            <div style={{"padding": "22px", "borderRadius": "20px", "display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(150px,1fr))", "gap": "16px", "background": "linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.015))", "border": "1px solid rgba(255,255,255,0.07)"}}>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "14px", "fontWeight": "500"}}>{t("Static + dynamic", "Estático y dinámico")}</span><span style={{"fontSize": "12.5px", "lineHeight": "1.5", "color": "rgba(230,236,244,0.55)"}}>{t("Decompiled code is read, then the app is run and instrumented.", "Se analiza el código descompilado y después se ejecuta e instrumenta la app.")}</span></div>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "14px", "fontWeight": "500"}}>{t("Backend included", "Backend incluido")}</span><span style={{"fontSize": "12.5px", "lineHeight": "1.5", "color": "rgba(230,236,244,0.55)"}}>{t("APIs found in the app are tested like a web app.", "Las APIs encontradas en la app se evalúan como una aplicación web.")}</span></div>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}><span style={{"fontSize": "14px", "fontWeight": "500"}}>{t("Found by recon too", "También desde el reconocimiento")}</span><span style={{"fontSize": "12.5px", "lineHeight": "1.5", "color": "rgba(230,236,244,0.55)"}}>{t("Apps discovered in an external scan can be tested here.", "Las apps descubiertas en un análisis externo se pueden evaluar aquí.")}</span></div>
            </div>
          </div>
        </div>
        <ContinuousBand label={t("ALWAYS ON", "SIEMPRE ACTIVO")} title={t("Continuous mobile pentesting", "Pentesting móvil continuo")} text={t("Always-on agent teams test each new Android and iOS release, together with the backend APIs it depends on.", "Equipos de agentes siempre activos evalúan cada nueva versión de Android e iOS, junto con las APIs de las que depende.")}/>
      </section>


      <section style={{"width": "100%", "maxWidth": "1180px", "padding": "120px 0 0", "display": "flex", "flexDirection": "column", "gap": "32px"}}>
        <div style={{"display": "flex", "flexDirection": "column", "gap": "12px", "maxWidth": "720px"}}>
          <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.16em", "color": "#4BF0C0"}}>{t("SAME LIFECYCLE FOR ALL FOUR", "EL MISMO CICLO EN LOS CUATRO SERVICIOS")}</span>
          <h2 style={{"margin": "0", "fontSize": "clamp(30px,4vw,46px)", "lineHeight": "1.08", "fontWeight": "500", "letterSpacing": "-0.03em", "textWrap": "balance"}}>{t("An offensive lifecycle, not a passive scan.", "Un ciclo ofensivo completo, no un escaneo pasivo.")}</h2>
          <p style={{"margin": "0", "fontSize": "16px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "textWrap": "pretty"}}>{t("Only issues that matter, including unknown zero-days, reach your team, with dynamically tested proofs of concept.", "A tu equipo solo llegan los problemas relevantes, incluidos zero-days desconocidos, con pruebas de concepto verificadas dinámicamente.")}</p>
        </div>
        <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(230px,1fr))", "gap": "1px", "borderRadius": "20px", "overflow": "hidden", "background": "rgba(255,255,255,0.07)", "border": "1px solid rgba(255,255,255,0.07)"}}>
          <div style={{"padding": "26px", "display": "flex", "flexDirection": "column", "gap": "10px", "background": "#0a0e14"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "12px", "color": "#4BF0C0"}}>01</span><h3 style={{"margin": "0", "fontSize": "20px", "fontWeight": "500"}}>{t("Discover", "Descubrir")}</h3><p style={{"margin": "0", "fontSize": "14px", "lineHeight": "1.55", "color": "rgba(230,236,244,0.58)"}}>{t("Map code, assets, websites, mobile apps and their APIs.", "Mapea código, activos, webs, apps móviles y sus APIs.")}</p></div>
          <div style={{"padding": "26px", "display": "flex", "flexDirection": "column", "gap": "10px", "background": "#0a0e14"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "12px", "color": "#ff8a8a"}}>02</span><h3 style={{"margin": "0", "fontSize": "20px", "fontWeight": "500"}}>{t("Exploit", "Explotar")}</h3><p style={{"margin": "0", "fontSize": "14px", "lineHeight": "1.55", "color": "rgba(230,236,244,0.58)"}}>{t("Follow reachable flows and attack paths that scanners miss.", "Sigue flujos alcanzables y rutas de ataque que los escáneres no detectan.")}</p></div>
          <div style={{"padding": "26px", "display": "flex", "flexDirection": "column", "gap": "10px", "background": "#0a0e14"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "12px", "color": "#ff8a8a"}}>03</span><h3 style={{"margin": "0", "fontSize": "20px", "fontWeight": "500"}}>{t("Validate", "Validar")}</h3><p style={{"margin": "0", "fontSize": "14px", "lineHeight": "1.55", "color": "rgba(230,236,244,0.58)"}}>{t("Dynamic execution proves exploitability before anything is reported.", "La ejecución dinámica demuestra la explotabilidad antes de informar.")}</p></div>
          <div style={{"padding": "26px", "display": "flex", "flexDirection": "column", "gap": "10px", "background": "#0a0e14"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "12px", "color": "#4BF0C0"}}>04</span><h3 style={{"margin": "0", "fontSize": "20px", "fontWeight": "500"}}>{t("Remediate", "Corregir")}</h3><p style={{"margin": "0", "fontSize": "14px", "lineHeight": "1.55", "color": "rgba(230,236,244,0.58)"}}>{t("Fix guidance with proof your team can act on now.", "Guía de corrección con evidencias para que tu equipo actúe de inmediato.")}</p></div>
        </div>
      </section>


      <section id={"evidence"} style={{"width": "100%", "maxWidth": "1180px", "padding": "120px 0 0", "display": "flex", "flexDirection": "column", "gap": "36px"}}>
        <div style={{"display": "flex", "flexDirection": "column", "gap": "12px", "maxWidth": "760px"}}>
          <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11px", "letterSpacing": "0.16em", "color": "#4BF0C0"}}>{t("AUDITABLE EVIDENCE", "EVIDENCIAS AUDITABLES")}</span>
          <h2 style={{"margin": "0", "fontSize": "clamp(30px,4vw,46px)", "lineHeight": "1.08", "fontWeight": "500", "letterSpacing": "-0.03em", "textWrap": "balance"}}>{t("Know exactly what was tested, and why.", "Sabrás exactamente qué se ha probado y por qué.")}</h2>
          <p style={{"margin": "0", "fontSize": "16px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "textWrap": "pretty"}}>{t("Every agent run is grounded in a code graph or a site catalog, with a clear record of what it checked, so you know the coverage of the scan.", "Cada ejecución se basa en un grafo de código o un catálogo del sitio, con un registro claro de lo comprobado, para que conozcas la cobertura del análisis.")}</p>
        </div>
        <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(340px,1fr))", "gap": "16px"}}>
          <article style={{"padding": "26px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "18px", "background": "linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.018))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,255,255,0.08)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
            <div style={{"display": "flex", "flexDirection": "column", "gap": "8px"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "#4BF0C0"}}>{t("FULL TRACEABILITY", "TRAZABILIDAD COMPLETA")}</span><h3 style={{"margin": "0", "fontSize": "22px", "fontWeight": "500", "letterSpacing": "-0.015em"}}>{t("Proof of what we checked.", "Constancia de lo que hemos comprobado.")}</h3><p style={{"margin": "0", "fontSize": "14px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "textWrap": "pretty"}}>{t("Every threat check is recorded against what it targeted. Trace any finding, or any clean pass, back to the exact entry point it came from.", "Cada prueba queda registrada junto a su objetivo. Puedes trazar cualquier hallazgo, o cualquier resultado limpio, hasta el punto de entrada exacto.")}</p></div>
            <div style={{"marginTop": "auto", "display": "flex", "flexDirection": "column", "gap": "8px", "padding": "16px", "borderRadius": "14px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.06)", "fontFamily": "'Geist Mono',monospace", "fontSize": "12.5px"}}>
              <div style={{"display": "flex", "justifyContent": "space-between", "gap": "12px"}}><span style={{"color": "rgba(230,236,244,0.55)"}}>{t("Entry points detected", "Puntos de entrada detectados")}</span><span >30 / 30</span></div>
              <div style={{"display": "flex", "justifyContent": "space-between", "gap": "12px"}}><span style={{"color": "rgba(230,236,244,0.55)"}}>{t("Sensitive functions detected", "Funciones sensibles detectadas")}</span><span >56 / 56</span></div>
              <div style={{"display": "flex", "justifyContent": "space-between", "gap": "12px"}}><span style={{"color": "rgba(230,236,244,0.55)"}}>{t("Threat checks generated", "Pruebas generadas")}</span><span >{t("1,367 / 1,367", "1.367 / 1.367")}</span></div>
              <div style={{"display": "flex", "justifyContent": "space-between", "gap": "12px"}}><span style={{"color": "#ff9a9a"}}>{t("Vulnerabilities confirmed", "Vulnerabilidades confirmadas")}</span><span style={{"color": "#ff9a9a"}}>46</span></div>
              <div style={{"height": "5px", "marginTop": "6px", "borderRadius": "5px", "background": "#4BF0C0", "boxShadow": "0 0 12px rgba(75,240,192,0.6)"}}></div>
              <span style={{"fontSize": "11px", "color": "rgba(230,236,244,0.45)"}}>{t("coverage · 100% of in-scope surface", "cobertura · 100 % de la superficie en alcance")}</span>
            </div>
          </article>
          <article style={{"padding": "26px", "borderRadius": "20px", "display": "flex", "flexDirection": "column", "gap": "18px", "background": "linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.018))", "backdropFilter": "blur(22px)", "border": "1px solid rgba(255,255,255,0.08)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.06)"}}>
            <div style={{"display": "flex", "flexDirection": "column", "gap": "8px"}}><span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "10.5px", "letterSpacing": "0.12em", "color": "#ff9a9a"}}>{t("CODE-GRAPH INTELLIGENCE", "INTELIGENCIA DE GRAFOS DE CÓDIGO")}</span><h3 style={{"margin": "0", "fontSize": "22px", "fontWeight": "500", "letterSpacing": "-0.015em"}}>{t("Code graphs make it sharper and faster.", "Los grafos de código aportan precisión y velocidad.")}</h3><p style={{"margin": "0", "fontSize": "14px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.6)", "textWrap": "pretty"}}>{t("Xcalon builds a graph of functions, calls, data flows and dependencies, so agents reason about real reachability.", "Xcalon construye un grafo de funciones, llamadas, flujos de datos y dependencias, para que los agentes razonen sobre lo que es realmente alcanzable.")}</p></div>
            <div style={{"marginTop": "auto", "padding": "12px", "borderRadius": "14px", "background": "rgba(0,0,0,0.3)", "border": "1px solid rgba(255,255,255,0.06)"}}>
              <svg viewBox={"0 0 360 120"} style={{"display": "block", "width": "100%", "height": "auto"}}><g stroke={"rgba(75,240,192,0.5)"} strokeWidth={"1.2"} fill={"none"}><path d={"M30,60 L110,26"}></path><path d={"M30,60 L110,94"}></path><path d={"M110,26 L200,50"}></path><path d={"M110,94 L200,50"}></path><path d={"M110,94 L200,104"}></path><path d={"M200,50 L290,34"}></path><path d={"M200,104 L290,84"}></path></g><path d={"M200,50 L290,84"} stroke={"#ff6b6b"} strokeWidth={"1.6"}></path><circle cx={"30"} cy={"60"} r={"5"} fill={"#4BF0C0"}></circle><circle cx={"110"} cy={"26"} r={"4"} fill={"#E6ECF4"}></circle><circle cx={"110"} cy={"94"} r={"4"} fill={"#E6ECF4"}></circle><circle cx={"200"} cy={"50"} r={"4"} fill={"#E6ECF4"}></circle><circle cx={"200"} cy={"104"} r={"4"} fill={"#E6ECF4"}></circle><circle cx={"290"} cy={"34"} r={"4"} fill={"#4BF0C0"}></circle><circle cx={"290"} cy={"84"} r={"6"} fill={"#ff6b6b"} style={{"filter": "drop-shadow(0 0 6px #ff6b6b)"}}></circle></svg>
            </div>
            <div style={{"display": "flex", "gap": "14px", "flexWrap": "wrap", "fontFamily": "'Geist Mono',monospace", "fontSize": "11px"}}><span style={{"color": "#4BF0C0"}}>{t("↑ quality", "↑ calidad")}</span><span style={{"color": "#4BF0C0"}}>{t("↑ speed", "↑ velocidad")}</span><span style={{"color": "#ff9a9a"}}>{t("↓ wasted compute", "↓ cómputo desperdiciado")}</span></div>
          </article>
        </div>
      </section>


      <section style={{"width": "100%", "maxWidth": "1180px", "padding": "100px 0 0", "display": "grid", "gridTemplateColumns": "repeat(auto-fit,minmax(300px,1fr))", "gap": "12px"}}>
        {features.map((f, index) => <Fragment key={index}>
          <article style={{"padding": "22px", "borderRadius": "16px", "display": "flex", "flexDirection": "column", "gap": "8px", "background": "linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.012))", "border": "1px solid rgba(255,255,255,0.07)"}} className="nx-hover-15">
            <div style={{"display": "flex", "alignItems": "center", "gap": "9px"}}><span style={{"width": "7px", "height": "7px", "transform": "rotate(45deg)", "background": f.c}}></span><h3 style={{"margin": "0", "fontSize": "16px", "fontWeight": "500"}}>{f.t}</h3></div>
            <p style={{"margin": "0", "fontSize": "13.5px", "lineHeight": "1.55", "color": "rgba(230,236,244,0.58)", "textWrap": "pretty"}}>{f.d}</p>
          </article>
        </Fragment>)}
      </section>


      <section id={"contact"} style={{"width": "100%", "maxWidth": "1180px", "padding": "110px 0 80px"}}>
        <div style={{"position": "relative", "overflow": "hidden", "padding": "64px 32px", "borderRadius": "26px", "display": "flex", "flexDirection": "column", "alignItems": "center", "gap": "20px", "textAlign": "center", "background": "linear-gradient(180deg,rgba(75,240,192,0.09),rgba(255,255,255,0.02))", "backdropFilter": "blur(24px)", "border": "1px solid rgba(75,240,192,0.28)", "boxShadow": "inset 0 1px 0 rgba(255,255,255,0.08),0 0 100px -40px rgba(75,240,192,0.6)"}}>
          <svg width={"56"} height={"56"} viewBox={"0 0 32 32"} style={{"filter": "drop-shadow(0 0 12px rgba(75,240,192,0.7))"}}><polygon points={"16,3 29,16 16,29 3,16"} fill={"#020504"} stroke={"#4BF0C0"} strokeWidth={"1.6"} strokeLinejoin={"miter"}></polygon></svg>
          <h2 style={{"margin": "0", "fontSize": "clamp(30px,4.4vw,52px)", "lineHeight": "1.08", "fontWeight": "500", "letterSpacing": "-0.03em"}}>{t("Find your vulnerabilities", "Encuentra tus vulnerabilidades")}<br />{t("before they", "antes de que")} <span style={{"color": "#4BF0C0", "whiteSpace": "nowrap"}}>{typed}<span style={{"display": "inline-block", "width": "0.08em", "height": "0.9em", "marginLeft": "3px", "verticalAlign": "-0.08em", "background": "#4BF0C0", "animation": "nxblink 1s steps(1) infinite"}}></span></span></h2>
          <p style={{"margin": "0", "maxWidth": "560px", "fontSize": "16px", "lineHeight": "1.6", "color": "rgba(230,236,244,0.62)", "textWrap": "pretty"}}>{t("Book a demo to meet us and see the platform working. If you already know what you want tested, request access and tell us the scope.", "Reserva una demo para conocernos y ver la plataforma en funcionamiento. Si ya sabes qué quieres evaluar, solicita acceso y cuéntanos el alcance.")}</p>
          <div style={{"display": "flex", "gap": "12px", "flexWrap": "wrap", "justifyContent": "center"}}>
            <Link href={accessPath} style={{"padding": "14px 24px", "borderRadius": "12px", "fontWeight": "500", "fontSize": "15px", "color": "#04070a", "background": "#4BF0C0", "boxShadow": "0 0 34px -6px rgba(75,240,192,0.7)"}} className="nx-hover-16">{t("Request access", "Solicitar acceso")}</Link>
            <Link href={demoPath} style={{"padding": "14px 24px", "borderRadius": "12px", "fontWeight": "500", "fontSize": "15px", "color": "#E6ECF4", "background": "rgba(255,255,255,0.05)", "border": "1px solid rgba(255,255,255,0.12)"}} className="nx-hover-17">{t("Book a demo", "Reservar demo")}</Link>
          </div>
        </div>
      </section>
    </main>

    <footer style={{"padding": "0 24px 40px", "display": "flex", "justifyContent": "center"}}>
      <div style={{"width": "100%", "maxWidth": "1180px", "paddingTop": "24px", "borderTop": "1px solid rgba(255,255,255,0.07)", "display": "flex", "justifyContent": "space-between", "alignItems": "center", "gap": "16px", "flexWrap": "wrap"}}>
        <div style={{"display": "flex", "alignItems": "center", "gap": "12px"}}>
          <Image unoptimized src="/xcalon.svg" alt="Xcalon" width={104} height={32} />
          <span style={{"fontFamily": "'Geist Mono',monospace", "fontSize": "11.5px", "color": "rgba(230,236,244,0.4)"}}>{t("© 2026 · Spanish & European technology · All rights reserved", "© 2026 · Tecnología española y europea · Todos los derechos reservados")}</span>
        </div>
        <nav style={{"display": "flex", "gap": "20px", "flexWrap": "wrap", "fontSize": "13px"}}>
          <a href={`mailto:info@${domain}`} style={{"color": "rgba(230,236,244,0.6)"}}>{t("Contact", "Contacto")}</a>
          <a href={"https://discord.com/invite/NC9XxWvcjX"} style={{"color": "rgba(230,236,244,0.6)"}}>Discord</a>
          <a href={`https://docs.${domain}/`} style={{"color": "rgba(230,236,244,0.6)"}}>Docs</a>
          <a href={`https://docs.${domain}/privacy-policy`} style={{"color": "rgba(230,236,244,0.6)"}}>{t("Privacy", "Privacidad")}</a>
          <a href={`https://dashboard.${domain}/auth/login`} style={{"color": "rgba(230,236,244,0.6)"}}>{t("Log in", "Iniciar sesión")}</a>
        </nav>
      </div>
    </footer>
  </div>
</div>
</>;
}
