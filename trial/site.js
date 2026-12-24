// Shared by the landing page and the thank-you page: settings, where the visitor came from, and the Meta Pixel.
(() => {
  // ── settings: fill these in, nothing else needs to change ──
  const CONFIG = {
    bookingUrl: 'https://og.zohobookings.com/portal-embed#/5028020000000041009', // Zoho Bookings embed (the /portal-embed address: the normal booking page refuses to load inside another page)
    videoUrl: '', // Omar's 30-second vertical welcome video (mp4), silent with captions
    videoCaptions: { ar: '', en: '' }, // optional .vtt files for the video
    pixelId: '', // off on the trial link: its visits are not ad data
  };
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  CONFIG.api = local ? 'http://localhost:4000/api/public' : 'https://system.ogoperation.com/api/public';
  window.OG_CONFIG = CONFIG;

  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
  const cookie = (n) => (document.cookie.match(new RegExp(`(?:^|; )${n}=([^;]*)`)) || [])[1] || '';

  // ── where the visitor came from: the first ad click is kept for 30 days ──
  const q = new URLSearchParams(location.search);
  const fresh = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].some((k) => q.get(k));
  let saved = null;
  try { saved = JSON.parse(ls.get('og-src') || 'null'); } catch { /* ignore */ }
  if (saved && Date.now() - saved.at > 30 * 864e5) saved = null;
  if (fresh || !saved) {
    saved = {
      at: Date.now(),
      utmSource: q.get('utm_source') || '', utmMedium: q.get('utm_medium') || '', utmCampaign: q.get('utm_campaign') || '',
      utmContent: q.get('utm_content') || '', utmTerm: q.get('utm_term') || '', fbclid: q.get('fbclid') || '',
      landingUrl: location.href.slice(0, 1000), referrer: document.referrer.slice(0, 1000),
    };
    ls.set('og-src', JSON.stringify(saved));
  }
  window.OG_SOURCE = () => {
    const { at, ...s } = saved;
    const fbc = cookie('_fbc') || (s.fbclid ? `fb.1.${at}.${s.fbclid}` : '');
    return Object.fromEntries(Object.entries({ ...s, fbc, fbp: cookie('_fbp') }).filter(([, v]) => v));
  };

  // ── Meta Pixel: loads only when an ID is set ──
  if (CONFIG.pixelId) {
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', CONFIG.pixelId);
    window.fbq('track', 'PageView');
  }
  // eventID is the lead's token, so a later server-side event for the same lead is not counted twice
  window.OG_TRACK_CUSTOM = (event, params = {}) => { if (window.fbq) window.fbq('trackCustom', event, params); };
  window.OG_TRACK = (event, params = {}, eventID) => { if (window.fbq) window.fbq('track', event, params, eventID ? { eventID } : undefined); };
})();
