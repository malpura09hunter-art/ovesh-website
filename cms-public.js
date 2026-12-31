(function () {
  'use strict';

  const firestore = window.db || (typeof db !== 'undefined' ? db : null);
  if (!window.firebase || !firestore) return;

  const page = getPageKey();

  function getPageKey() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('/services')) return 'services';
    if (path.includes('/blog')) return 'blog';
    if (path.includes('/contact')) return 'contact';
    if (path.includes('/about')) return 'about';
    if (path.includes('/shop')) return 'shop';
    return 'home';
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function has(value) {
    return value !== undefined && value !== null && String(value).trim() !== '';
  }

  function safeUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return '#';
    if (/^(https?:|mailto:|tel:|\/|\.\/|\.\.\/|#)/i.test(raw)) return raw;
    if (/^data:image\//i.test(raw)) return raw;
    if (/^[a-z0-9._-]+(\/[a-z0-9._-]+)*(\.html)?(\?.*)?(#.*)?$/i.test(raw)) return raw;
    return '#';
  }

  function setText(selector, value) {
    if (!has(value)) return;
    const el = document.querySelector(selector);
    if (el) el.textContent = value;
  }

  function setHtml(selector, value) {
    if (!has(value)) return;
    const el = document.querySelector(selector);
    if (el) el.innerHTML = esc(value).replace(/\n/g, '<br>');
  }

  function setAttr(selector, attr, value) {
    if (!has(value)) return;
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  }

  function isSynced(data) {
    return !!(data && Number(data.liveSyncVersion || 0) >= 2);
  }

  async function doc(collection, id) {
    try {
      const snap = await firestore.collection(collection).doc(id).get();
      return snap.exists ? snap.data() : {};
    } catch (error) {
      console.warn('CMS read failed:', collection, id, error.message);
      return {};
    }
  }

  async function list(collection, limit) {
    try {
      const snap = await firestore.collection(collection).get();
      return snap.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .filter((item) => isSynced(item) && (item.status || 'Published') === 'Published')
        .sort((a, b) => {
          const ao = (a.order === undefined || a.order === null || a.order === '') ? 999999 : Number(a.order);
          const bo = (b.order === undefined || b.order === null || b.order === '') ? 999999 : Number(b.order);
          return ao - bo;
        })
        .slice(0, limit || 50);
    } catch (error) {
      console.warn('CMS list failed:', collection, error.message);
      return [];
    }
  }

  function applySeo(seo) {
    if (!seo || !Object.keys(seo).length) return;
    if (has(seo.title)) document.title = seo.title;
    setMeta('name', 'description', seo.description);
    setMeta('name', 'keywords', seo.keywords);
    setMeta('name', 'author', seo.author);
    setMeta('name', 'robots', seo.robots);
    setMeta('name', 'theme-color', seo.themeColor);
    setMeta('property', 'og:title', seo.ogTitle || seo.title);
    setMeta('property', 'og:description', seo.ogDescription || seo.description);
    setMeta('property', 'og:image', seo.ogImage);
    setMeta('name', 'twitter:title', seo.twitterTitle || seo.ogTitle || seo.title);
    setMeta('name', 'twitter:description', seo.twitterDescription || seo.ogDescription || seo.description);
    setMeta('name', 'twitter:image', seo.twitterImage || seo.ogImage);
    setMeta('name', 'google-site-verification', seo.googleVerification);
    setMeta('name', 'msvalidate.01', seo.bingVerification);
    if (has(seo.canonical)) {
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = seo.canonical;
    }
    if (has(seo.schema)) {
      try {
        JSON.parse(seo.schema);
        const existing = document.querySelector('script[type="application/ld+json"]');
        const script = existing || document.createElement('script');
        script.type = 'application/ld+json';
        script.textContent = seo.schema;
        if (!existing) document.head.appendChild(script);
      } catch (error) {
        console.warn('Invalid CMS schema JSON-LD ignored:', error.message);
      }
    }
  }

  function setMeta(attr, key, value) {
    if (!has(value)) return;
    let tag = document.querySelector(`meta[${attr}="${key}"]`);
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute(attr, key);
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', value);
  }

  function applyCompany(company) {
    if (!company || !Object.keys(company).length) return;
    const brandName = company.shortName || company.companyName;
    if (has(brandName)) {
      const logoEl = document.querySelector('.nav-logo');
      if (logoEl) {
        if (brandName.toLowerCase().includes('cyber labs')) {
          const base = brandName.replace(/\s*cyber labs\s*$/i, '').trim();
          logoEl.innerHTML = esc(base) + ' <span>Cyber Labs</span>';
        } else {
          logoEl.textContent = brandName;
        }
      }
    }
    // Preserve the founder photograph (ovesh-malpura-founder.jpg); never overwrite it with company.logo.
  }

  function applyHome(home) {
    if (page !== 'home' || !home || !Object.keys(home).length) return;
    setHtml('.hero-content h1', home.heroTitle);
    setText('.hero-content .eyebrow', home.heroSubtitle);
    setText('.hero-content .lead', home.heroDescription);
    setText('.hero-actions .btn-primary', home.heroPrimaryLabel);
    if (has(home.heroPrimaryUrl)) setAttr('.hero-actions .btn-primary', 'href', safeUrl(home.heroPrimaryUrl));
    setText('.hero-actions .btn-secondary', home.heroSecondaryLabel);
    if (has(home.heroSecondaryUrl)) setAttr('.hero-actions .btn-secondary', 'href', safeUrl(home.heroSecondaryUrl));
    if (has(home.heroImage)) setAttr('.hero-portrait img', 'src', safeUrl(home.heroImage));
    renderStats(home.statistics);
    renderHighlights(home.highlights);
  }

  function renderStats(stats) {
    const rows = normalizeLines(stats).map((line) => line.split('|').map((part) => part.trim()));
    if (!rows.length) return;
    const wrap = document.querySelector('.hero-meta');
    if (!wrap) return;
    wrap.innerHTML = rows.map((row) => `
      <div class="hero-meta-item"><strong>${esc(row[0] || '')}</strong><span>${esc(row[1] || '')}</span></div>
    `).join('');
  }

  function renderHighlights(highlights) {
    const rows = normalizeLines(highlights);
    if (!rows.length || page !== 'home') return;
    if (document.querySelector('#cms-highlights')) return;
    const anchor = document.querySelector('main section.section-dark');
    if (!anchor) return;
    const section = document.createElement('section');
    section.id = 'cms-highlights';
    section.className = 'section';
    section.innerHTML = `
      <div class="container">
        <p class="eyebrow">Highlights</p>
        <div class="card-grid">
          ${rows.map((line) => `<article class="card"><p>${esc(line)}</p></article>`).join('')}
        </div>
      </div>`;
    anchor.parentNode.insertBefore(section, anchor);
  }

  function applyContact(contact, social) {
    if (page === 'contact') {
      if (has(contact.introTitle)) setText('.contact-info h3', contact.introTitle);
      if (has(contact.introText)) setText('.contact-info p', contact.introText);
      const emailLinks = document.querySelectorAll('.contact-info .contact-email');
      if (has(contact.email) && emailLinks[0]) {
        emailLinks[0].href = 'mailto:' + contact.email;
        emailLinks[0].textContent = contact.email;
      }
      if (has(contact.supportEmail) && emailLinks[1]) {
        emailLinks[1].href = 'mailto:' + contact.supportEmail;
        emailLinks[1].textContent = contact.supportEmail;
      }
      renderSocial(social, contact.email, '.contact-info .social-row', 'social-link');
    }
  }

  function renderSocial(social, email, selector, linkClass) {
    const wrap = document.querySelector(selector);
    if (!wrap) return;
    if (social && social.visible === false) {
      wrap.style.display = 'none';
      return;
    }
    const entries = [
      ['X', social && social.x],
      ['Instagram', social && social.instagram],
      ['GitHub', social && social.github],
      ['LinkedIn', social && social.linkedin],
      ['YouTube', social && social.youtube],
      ['Facebook', social && social.facebook],
      ['Discord', social && social.discord],
      ['Website', social && social.website],
      ['Email', email ? 'mailto:' + email : '']
    ].filter((entry) => has(entry[1]));
    if (!entries.length) return;
    wrap.innerHTML = entries
      .map(([label, url]) => `<a href="${esc(safeUrl(url))}" ${url.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener noreferrer" '}class="${esc(linkClass)}">${esc(label)}</a>`)
      .join('');
  }

  function applyFooter(footer) {
    if (!footer || !Object.keys(footer).length) return;
    const footerBottom = document.querySelector('.footer-bottom');
    if (footerBottom && has(footer.copyright)) {
      const firstSpan = footerBottom.querySelector('span');
      if (firstSpan) firstSpan.textContent = footer.copyright;
    }
    if (has(footer.companyDescription)) {
      const desc = document.querySelector('footer .container > div:first-child > div:first-child p.caption');
      if (desc) desc.textContent = footer.companyDescription;
    }
  }

  function normalizeLines(value) {
    if (Array.isArray(value)) return value.map(String).filter(has);
    return String(value || '').split('\n').map((line) => line.trim()).filter(Boolean);
  }

  function servicePriceMarkup(service) {
    if (service.showPrice === false) return '';
    const type = service.priceType || 'Starting at';
    const currency = service.currency === 'USD' ? 'USD' : 'INR';
    const amount = Number(service.priceINR || service.price || 0);
    const sale = Number(service.salePrice || 0);
    const money = (value) => new Intl.NumberFormat(currency === 'USD' ? 'en-US' : 'en-IN', {
      style: 'currency', currency, maximumFractionDigits: 0
    }).format(Number(value || 0));
    if (type === 'Custom Quote' || !amount) {
      return has(service.priceNote)
        ? `<p class="caption" style="margin-top:0.75rem;color:var(--ink-tertiary);">Custom quote · ${esc(service.priceNote)}</p>`
        : '';
    }
    const suffix = type === 'Hourly' ? ' / hour' : type === 'Monthly' ? ' / month' : '';
    const label = type === 'Fixed' ? '' : 'Starting at ';
    const current = sale > 0 && sale < amount ? sale : amount;
    return `<p class="caption" style="margin-top:0.75rem;color:var(--ink-secondary);">${current !== amount ? `<del style="opacity:0.65;margin-right:0.35rem;">${money(amount)}</del>` : ''}<strong>${label}${money(current)}</strong>${suffix}${has(service.priceNote) ? ` · ${esc(service.priceNote)}` : ''}</p>`;
  }

  function renderServices(services) {
    if (!services.length) return;
    if (page === 'services') {
      const grid = document.querySelector('main section .card-grid');
      if (!grid) return;
      const existingCards = Array.from(grid.querySelectorAll('.card'));
      services.forEach((service) => {
        const title = String(service.title || '').trim().toLowerCase();
        const existing = existingCards.find((card) => {
          const heading = card.querySelector('h3');
          return heading && heading.textContent.trim().toLowerCase() === title;
        });
        const priceHtml = servicePriceMarkup(service);
        if (existing) {
          if (has(service.description)) {
            const p = existing.querySelector('p');
            if (p) p.textContent = service.description;
          }
          const prevPrice = existing.querySelector('.cms-service-price');
          if (prevPrice) prevPrice.remove();
          if (priceHtml) {
            const wrap = document.createElement('div');
            wrap.className = 'cms-service-price';
            wrap.innerHTML = priceHtml;
            const link = existing.querySelector('a.text-link');
            if (link) existing.insertBefore(wrap, link);
            else existing.appendChild(wrap);
          }
          return;
        }
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
          <div class="card-icon" aria-hidden="true">${esc(service.icon || '◈')}</div>
          <h3>${esc(service.title || '')}</h3>
          <p>${esc(service.description || '')}</p>
          ${priceHtml ? `<div class="cms-service-price">${priceHtml}</div>` : ''}
          <a class="text-link" href="../contact.html" style="display:inline-block;margin-top:1rem;color:var(--link);font-size:var(--text-caption);font-weight:500;">Enquire →</a>`;
        grid.appendChild(card);
      });
    } else if (page === 'home') {
      const grid = document.querySelector('main .section-soft .card-grid');
      if (!grid) return;
      const existingCards = Array.from(grid.querySelectorAll('.card'));
      services.forEach((service) => {
        const title = String(service.title || '').trim().toLowerCase();
        const existing = existingCards.find((card) => {
          const heading = card.querySelector('h3');
          return heading && heading.textContent.trim().toLowerCase() === title;
        });
        if (existing) {
          if (has(service.description)) {
            const p = existing.querySelector('p');
            if (p) p.textContent = service.description;
          }
          return;
        }
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
          <span class="card-icon" aria-hidden="true">${esc(service.icon || '◈')}</span>
          <h3>${esc(service.title || '')}</h3>
          <p>${esc(service.description || '')}</p>
          <a class="card-link" href="contact.html">Enquire</a>`;
        grid.appendChild(card);
      });
    }
  }

  function renderFaq(items) {
    if (!items.length || page !== 'services') return;
    if (document.querySelector('#cms-faq')) return;
    const anchor = document.querySelector('#how-we-work');
    if (!anchor) return;
    const section = document.createElement('section');
    section.id = 'cms-faq';
    section.className = 'section';
    section.innerHTML = `
      <div class="container-narrow">
        <p class="eyebrow">FAQ</p>
        <h2 style="margin-bottom:var(--space-6);">Frequently Asked Questions</h2>
        <div style="display:grid;gap:1rem;">
          ${items.map((item) => `
            <details style="padding:1rem 1.25rem;border:1px solid var(--hairline);border-radius:var(--radius-md);background:var(--canvas);">
              <summary style="font-weight:600;cursor:pointer;">${esc(item.question || '')}</summary>
              <p style="margin-top:0.65rem;color:var(--ink-secondary);">${esc(item.answer || '')}</p>
            </details>`).join('')}
        </div>
      </div>`;
    anchor.parentNode.insertBefore(section, anchor);
  }

  function openBlogModal(post) {
    let modal = document.getElementById('cmsBlogModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'cmsBlogModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:200;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;padding:20px;';
      modal.innerHTML = '<div id="cmsBlogModalBody" style="background:var(--canvas,#fff);color:var(--ink,#111);max-width:760px;width:100%;max-height:88vh;overflow:auto;border-radius:16px;padding:32px;position:relative;box-shadow:0 24px 60px rgba(0,0,0,0.25);"></div>';
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
      document.body.appendChild(modal);
    }
    const body = document.getElementById('cmsBlogModalBody');
    body.innerHTML = `
      <button type="button" id="cmsBlogClose" aria-label="Close article" style="position:absolute;top:16px;right:16px;border:1px solid var(--hairline,#ddd);background:var(--canvas,#fff);border-radius:999px;width:36px;height:36px;cursor:pointer;font-size:18px;">×</button>
      <p class="meta" style="color:var(--ink-tertiary,#666);font-size:13px;margin-bottom:8px;">${esc(post.category || 'Article')}${has(post.publishedAt) ? ' · ' + esc(post.publishedAt) : ''}${has(post.readTime) ? ' · ' + esc(post.readTime) : ''}</p>
      <h2 style="margin-bottom:12px;">${esc(post.title || '')}</h2>
      ${has(post.author) ? `<p style="color:var(--ink-secondary,#555);font-size:14px;margin-bottom:18px;">By ${esc(post.author)}</p>` : ''}
      ${has(post.featuredImage) ? `<img src="${esc(safeUrl(post.featuredImage))}" alt="${esc(post.title || '')}" style="width:100%;max-height:360px;object-fit:cover;border-radius:12px;margin-bottom:20px;">` : ''}
      <div style="line-height:1.7;">${post.content || '<p>' + esc(post.excerpt || '') + '</p>'}</div>`;
    document.getElementById('cmsBlogClose').onclick = () => { modal.style.display = 'none'; };
    modal.style.display = 'flex';
  }

  function renderBlogs(posts) {
    if (!posts.length || page !== 'blog') return;
    const grid = document.querySelector('.blog-grid');
    if (!grid) return;
    const existingCards = Array.from(grid.querySelectorAll('a.blog-card'));
    posts.forEach((post) => {
      const slugMatch = post.slug ? `articles/${post.slug}.html` : '';
      const existing = existingCards.find((card) => {
        const href = (card.getAttribute('href') || '').toLowerCase();
        const heading = card.querySelector('h3');
        return (slugMatch && href.endsWith(slugMatch.toLowerCase())) ||
               (heading && heading.textContent.trim().toLowerCase() === String(post.title || '').trim().toLowerCase());
      });
      if (existing) {
        const meta = existing.querySelector('.meta');
        if (meta && has(post.category)) meta.textContent = post.category;
        const h3 = existing.querySelector('h3');
        if (h3 && has(post.title)) h3.textContent = post.title;
        const p = existing.querySelector('.blog-card-body p:not(.meta)');
        if (p && has(post.excerpt)) p.textContent = post.excerpt;
        return;
      }
      const card = document.createElement('a');
      card.className = 'blog-card';
      card.href = '#post=' + encodeURIComponent(post.slug || post.id);
      card.innerHTML = `<div class="blog-card-body">
        ${has(post.featuredImage) ? `<img src="${esc(safeUrl(post.featuredImage))}" alt="${esc(post.title || '')}" style="width:100%;height:160px;object-fit:cover;border-radius:10px;margin-bottom:12px;">` : ''}
        <p class="meta">${esc(post.category || 'Article')}</p>
        <h3>${esc(post.title || '')}</h3>
        <p>${esc(post.excerpt || '')}</p>
        <span class="read">Read →</span>
      </div>`;
      card.addEventListener('click', (e) => {
        e.preventDefault();
        openBlogModal(post);
      });
      grid.insertBefore(card, grid.firstChild);
    });
  }

  function renderProjects(projects) {
    if (!projects.length || page !== 'home') return;
    const anchor = document.querySelector('main section.section-dark');
    if (!anchor || document.querySelector('#cms-projects')) return;
    const section = document.createElement('section');
    section.id = 'cms-projects';
    section.className = 'section';
    section.innerHTML = `
      <div class="container">
        <p class="eyebrow">Projects</p>
        <h2 class="section-title" style="margin-bottom:var(--space-8);">Featured Projects</h2>
        <div class="card-grid">${projects.slice(0, 6).map((project) => `
          <article class="card">
            ${has(project.image) ? `<img src="${esc(safeUrl(project.image))}" alt="${esc(project.title || '')}" style="width:100%;height:180px;object-fit:cover;border-radius:10px;margin-bottom:1rem;">` : ''}
            <h3>${esc(project.title || '')}</h3>
            <p>${esc(project.description || '')}</p>
            ${has(project.liveDemo) ? `<a class="card-link" href="${esc(safeUrl(project.liveDemo))}" target="_blank" rel="noopener noreferrer">View Live</a>` : (has(project.github) ? `<a class="card-link" href="${esc(safeUrl(project.github))}" target="_blank" rel="noopener noreferrer">GitHub</a>` : '')}
          </article>`).join('')}</div>
      </div>`;
    anchor.parentNode.insertBefore(section, anchor);
  }

  function renderTestimonials(items) {
    if (!items.length || page !== 'home') return;
    const anchor = document.querySelector('main section.section-dark');
    if (!anchor || document.querySelector('#cms-testimonials')) return;
    const section = document.createElement('section');
    section.id = 'cms-testimonials';
    section.className = 'section section-soft';
    section.innerHTML = `
      <div class="container">
        <p class="eyebrow">Testimonials</p>
        <h2 class="section-title" style="margin-bottom:var(--space-8);">Client Feedback</h2>
        <div class="card-grid">${items.slice(0, 4).map((item) => `
          <article class="card">
            <p style="margin-bottom:1rem;">“${esc(item.quote || '')}”</p>
            <h3>${esc(item.client || '')}</h3>
            <p class="caption">${esc(item.company || '')}${has(item.rating) ? ` · ${esc(item.rating)}/5` : ''}</p>
          </article>`).join('')}</div>
      </div>`;
    anchor.parentNode.insertBefore(section, anchor);
  }

  function injectTracking(settings) {
    if (!settings) return;
    if (has(settings.googleTagManager) && !document.querySelector('[data-cms-gtm]')) {
      const script = document.createElement('script');
      script.dataset.cmsGtm = '1';
      script.textContent = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${String(settings.googleTagManager).replace(/[^A-Z0-9-]/gi, '')}');`;
      document.head.appendChild(script);
    }
    if (has(settings.googleAnalytics) && !document.querySelector('[data-cms-ga]')) {
      const id = String(settings.googleAnalytics).replace(/[^A-Z0-9-]/gi, '');
      const loader = document.createElement('script');
      loader.async = true;
      loader.dataset.cmsGa = '1';
      loader.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.appendChild(loader);
      const script = document.createElement('script');
      script.dataset.cmsGaInline = '1';
      script.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`;
      document.head.appendChild(script);
    }
  }

  async function boot() {
    const [company, home, contact, social, footer, seoDoc, settings, services, faq, blogs, projects, testimonials] = await Promise.all([
      doc('cms', 'company'),
      doc('cms', 'homepage'),
      doc('cms', 'contact'),
      doc('cms', 'social'),
      doc('cms', 'footer'),
      doc('cms', 'seo'),
      doc('cms', 'settings'),
      list('services', page === 'services' ? 100 : 12),
      list('faq', 50),
      list('blogs', page === 'blog' ? 50 : 6),
      list('projects', 12),
      list('testimonials', 12)
    ]);
    const seoPage = seoDoc && seoDoc[page];
    if (isSynced(seoPage)) applySeo(seoPage);
    if (isSynced(company)) applyCompany(company);
    if (isSynced(home)) applyHome(home);
    if (isSynced(contact) || isSynced(social)) applyContact(isSynced(contact) ? contact : {}, isSynced(social) ? social : {});
    if (isSynced(footer)) applyFooter(footer);
    renderServices(services);
    renderFaq(faq);
    renderBlogs(blogs);
    renderProjects(projects);
    renderTestimonials(testimonials);
    if (isSynced(settings)) injectTracking(settings);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
