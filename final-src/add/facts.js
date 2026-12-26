// Who we are, for search engines (schema.org). Only what the page itself or its footer says: nothing here may go further.
module.exports = ({ BASE, url, page, lang, title, desc }) => {
  const ar = lang === 'ar', home = BASE + (ar ? '' : 'en/'), org = `${BASE}#organization`;
  const graph = [{
    '@type': 'Organization', '@id': org, name: ar ? 'أوبريشن جين' : 'Operation-Gen', alternateName: ar ? ['Operation-Gen', 'Operation Gen', 'OG'] : ['أوبريشن جين', 'Operation Gen', 'OG'],
    url: BASE, logo: `${BASE}logo.png`, email: 'team@ogoperation.com',
    description: ar ? 'وكالة نمو المتاجر الإلكترونية في أبوظبي: محتوى وإعلانات ومتاجر.' : 'E-commerce growth agency in Abu Dhabi: content, ads and online stores.',
    address: { '@type': 'PostalAddress', addressLocality: ar ? 'أبوظبي' : 'Abu Dhabi', addressCountry: 'AE' },
    areaServed: { '@type': 'Country', name: ar ? 'الإمارات العربية المتحدة' : 'United Arab Emirates' },
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: '+971505616292', email: 'team@ogoperation.com', availableLanguage: ['ar', 'en'] },
    sameAs: ['https://www.instagram.com/ogoperation.ae', 'https://www.tiktok.com/@ogoperation'],
  }];
  if (!page) graph.push({ '@type': 'WebSite', '@id': `${BASE}#website`, name: ar ? 'أوبريشن جين' : 'Operation-Gen', alternateName: ar ? 'Operation-Gen' : 'أوبريشن جين', url: BASE, inLanguage: ['ar', 'en'], publisher: { '@id': org } });
  else {
    const name = title.split(' | ')[0], steps = [[ar ? 'الرئيسية' : 'Home', home]];
    if (/^work\/./.test(page)) steps.push([ar ? 'أعمالنا' : 'Our work', `${home}work/`]);
    steps.push([name, url]);
    graph.push({ '@type': 'BreadcrumbList', itemListElement: steps.map(([n, item], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item })) });
    if (page === 'choose-agency/') graph.push({ '@type': 'Article', headline: name, description: desc, inLanguage: lang, datePublished: '2026-12-26', dateModified: '2026-12-26', author: { '@id': org }, publisher: { '@id': org }, mainEntityOfPage: url, image: `${BASE}og-share-${lang}.jpg` });
  }
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
};
