(function () {
  'use strict';

  const now = () => firebase.firestore.FieldValue.serverTimestamp();
  let booted = false;
  let dirty = false;
  let activeUser = null;
  const listState = {};

  const singletonModules = [
    {
      key: 'company',
      title: 'Company',
      subtitle: 'Core brand and business information used across the website.',
      collection: 'cms',
      docId: 'company',
      fields: [
        f('companyName', 'Company Name', 'text', true),
        f('companyDescription', 'Company Description', 'textarea'),
        f('logo', 'Logo URL', 'url'),
        f('email', 'Email', 'email'),
        f('phone', 'Phone', 'text'),
        f('address', 'Address', 'textarea'),
        f('businessHours', 'Business Hours', 'textarea'),
        f('googleMaps', 'Google Maps URL / Embed', 'url'),
        f('legalName', 'Legal Name', 'text'),
        f('founded', 'Founded', 'text')
      ]
    },
    {
      key: 'homepage',
      title: 'Homepage',
      subtitle: 'Hero, calls to action, statistics, features, and highlights.',
      collection: 'cms',
      docId: 'homepage',
      fields: [
        f('heroTitle', 'Hero Title', 'text'),
        f('heroSubtitle', 'Hero Subtitle', 'text'),
        f('heroDescription', 'Hero Description', 'textarea'),
        f('heroPrimaryLabel', 'Primary Button Label', 'text'),
        f('heroPrimaryUrl', 'Primary Button URL', 'text'),
        f('heroSecondaryLabel', 'Secondary Button Label', 'text'),
        f('heroSecondaryUrl', 'Secondary Button URL', 'text'),
        f('heroImage', 'Hero Image URL', 'url'),
        f('statistics', 'Statistics', 'textarea', false, 'One stat per line: value | label'),
        f('features', 'Features', 'textarea', false, 'One feature per line: icon | title | description'),
        f('highlights', 'Highlights', 'textarea', false, 'One highlight per line')
      ]
    },
    {
      key: 'contact',
      title: 'Contact',
      subtitle: 'Contact details, support email, map links, and contact cards.',
      collection: 'cms',
      docId: 'contact',
      fields: [
        f('email', 'Email', 'email'),
        f('supportEmail', 'Support Email', 'email'),
        f('phone', 'Phone', 'text'),
        f('address', 'Address', 'textarea'),
        f('googleMaps', 'Google Maps URL', 'url'),
        f('introTitle', 'Contact Heading', 'text'),
        f('introText', 'Contact Text', 'textarea'),
        f('contactCards', 'Contact Cards', 'textarea', false, 'One card per line: title | value | url')
      ]
    },
    {
      key: 'social',
      title: 'Social',
      subtitle: 'Social profile URLs and visibility.',
      collection: 'cms',
      docId: 'social',
      fields: [
        f('visible', 'Show Social Links', 'checkbox'),
        f('github', 'GitHub', 'url'),
        f('linkedin', 'LinkedIn', 'url'),
        f('instagram', 'Instagram', 'url'),
        f('x', 'X / Twitter', 'url'),
        f('youtube', 'YouTube', 'url'),
        f('facebook', 'Facebook', 'url'),
        f('discord', 'Discord', 'url'),
        f('website', 'Website', 'url')
      ]
    },
    {
      key: 'footer',
      title: 'Footer',
      subtitle: 'Footer text, quick links, copyright, description, and social labels.',
      collection: 'cms',
      docId: 'footer',
      fields: [
        f('footerText', 'Footer Text', 'text'),
        f('companyDescription', 'Company Description', 'textarea'),
        f('copyright', 'Copyright', 'text'),
        f('quickLinks', 'Quick Links', 'textarea', false, 'One link per line: label | url'),
        f('socialLinks', 'Footer Social Links', 'textarea', false, 'One link per line: label | url')
      ]
    },
    {
      key: 'settings',
      title: 'Settings',
      subtitle: 'Global CMS settings and third-party integrations.',
      collection: 'cms',
      docId: 'settings',
      fields: [
        f('siteStatus', 'Site Status', 'select', false, '', ['Live', 'Maintenance', 'Draft']),
        f('maintenanceMessage', 'Maintenance Message', 'textarea'),
        f('defaultAuthor', 'Default Author', 'text'),
        f('googleAnalytics', 'Google Analytics ID', 'text'),
        f('googleTagManager', 'Google Tag Manager ID', 'text'),
        f('microsoftClarity', 'Microsoft Clarity ID', 'text'),
        f('facebookPixel', 'Facebook Pixel ID', 'text')
      ]
    }
  ];

  const seoFields = [
    f('title', 'Page Title', 'text'),
    f('description', 'Meta Description', 'textarea'),
    f('keywords', 'Meta Keywords', 'textarea'),
    f('canonical', 'Canonical URL', 'url'),
    f('robots', 'Robots', 'select', false, '', ['index, follow', 'noindex, follow', 'noindex, nofollow']),
    f('themeColor', 'Theme Color', 'text'),
    f('author', 'Author', 'text'),
    f('ogTitle', 'Open Graph Title', 'text'),
    f('ogDescription', 'Open Graph Description', 'textarea'),
    f('ogImage', 'Open Graph Image', 'url'),
    f('twitterTitle', 'Twitter Title', 'text'),
    f('twitterDescription', 'Twitter Description', 'textarea'),
    f('twitterImage', 'Twitter Image', 'url'),
    f('schema', 'Schema.org JSON-LD', 'textarea'),
    f('googleVerification', 'Google Verification', 'text'),
    f('bingVerification', 'Bing Verification', 'text')
  ];

  const listModules = [
    {
      key: 'services',
      title: 'Services',
      subtitle: 'Full CRUD for services with ordering, status, featured flags, icons, and images.',
      collection: 'services',
      search: ['title', 'description', 'status'],
      fields: [
        f('title', 'Service Title', 'text', true),
        f('slug', 'Slug', 'text'),
        f('description', 'Description', 'textarea', true),
        f('icon', 'Icon', 'text'),
        f('image', 'Image URL', 'url'),
        f('features', 'Features', 'textarea', false, 'One feature per line'),
        f('technologies', 'Technologies', 'textarea', false, 'One technology per line'),
        f('benefit', 'Benefit', 'text'),
        f('priceType', 'Price Type', 'select', false, '', ['Starting at', 'Fixed', 'Hourly', 'Monthly', 'Custom Quote']),
        f('priceINR', 'Price India (INR)', 'number'),
        f('priceUSD', 'Price USA / Other (USD)', 'number'),
        f('priceGBP', 'Price UK (GBP)', 'number'),
        f('priceCAD', 'Price Canada (CAD)', 'number'),
        f('priceAUD', 'Price Australia (AUD)', 'number'),
        f('price', 'Legacy Price Amount', 'number'),
        f('salePrice', 'Sale Price', 'number'),
        f('currency', 'Default Currency', 'select', false, '', ['INR', 'USD']),
        f('priceNote', 'Price Note', 'text'),
        f('showPrice', 'Display Price Publicly', 'checkbox'),
        f('status', 'Status', 'select', false, '', ['Published', 'Draft', 'Archived']),
        f('featured', 'Featured', 'checkbox'),
        f('order', 'Order', 'number')
      ]
    },
    {
      key: 'projects',
      title: 'Projects',
      subtitle: 'Portfolio projects with gallery, technologies, GitHub, live demo, and ordering.',
      collection: 'projects',
      search: ['title', 'description', 'technologies'],
      fields: [
        f('title', 'Project Title', 'text', true),
        f('slug', 'Slug', 'text'),
        f('description', 'Description', 'textarea', true),
        f('image', 'Cover Image URL', 'url'),
        f('gallery', 'Gallery URLs', 'textarea', false, 'One image URL per line'),
        f('technologies', 'Technologies', 'textarea', false, 'One technology per line'),
        f('github', 'GitHub URL', 'url'),
        f('liveDemo', 'Live Demo URL', 'url'),
        f('status', 'Status', 'select', false, '', ['Published', 'Draft', 'Archived']),
        f('featured', 'Featured', 'checkbox'),
        f('order', 'Order', 'number')
      ]
    },
    {
      key: 'blogs',
      title: 'Blogs',
      subtitle: 'Professional blog CMS with rich content, SEO, categories, tags, draft and publish workflow.',
      collection: 'blogs',
      search: ['title', 'excerpt', 'category', 'tags'],
      rich: true,
      fields: [
        f('title', 'Post Title', 'text', true),
        f('slug', 'Slug', 'text', true),
        f('excerpt', 'Excerpt', 'textarea'),
        f('content', 'Rich Text Content', 'rich'),
        f('category', 'Category', 'text'),
        f('tags', 'Tags', 'textarea', false, 'One tag per line'),
        f('featuredImage', 'Featured Image URL', 'url'),
        f('author', 'Author', 'text'),
        f('readTime', 'Read Time', 'text'),
        f('status', 'Status', 'select', false, '', ['Published', 'Draft', 'Archived']),
        f('featured', 'Featured', 'checkbox'),
        f('publishedAt', 'Published Date', 'text'),
        f('seoTitle', 'SEO Title', 'text'),
        f('seoDescription', 'SEO Description', 'textarea'),
        f('seoKeywords', 'SEO Keywords', 'textarea'),
        f('order', 'Order', 'number')
      ]
    },
    {
      key: 'faq',
      title: 'FAQ',
      subtitle: 'Frequently asked questions with ordering and publish status.',
      collection: 'faq',
      search: ['question', 'answer'],
      fields: [
        f('question', 'Question', 'text', true),
        f('answer', 'Answer', 'textarea', true),
        f('category', 'Category', 'text'),
        f('status', 'Status', 'select', false, '', ['Published', 'Draft', 'Archived']),
        f('order', 'Order', 'number')
      ]
    },
    {
      key: 'testimonials',
      title: 'Testimonials',
      subtitle: 'Client testimonials with rating, image, company, featured flag, and ordering.',
      collection: 'testimonials',
      search: ['client', 'company', 'quote'],
      fields: [
        f('client', 'Client', 'text', true),
        f('company', 'Company', 'text'),
        f('quote', 'Testimonial', 'textarea', true),
        f('rating', 'Rating', 'number'),
        f('image', 'Image URL', 'url'),
        f('status', 'Status', 'select', false, '', ['Published', 'Draft', 'Archived']),
        f('featured', 'Featured', 'checkbox'),
        f('order', 'Order', 'number')
      ]
    },
    {
      key: 'media',
      title: 'Media Library',
      subtitle: 'Upload-ready media manager with preview, folders, search, copy URL, and delete.',
      collection: 'media',
      search: ['fileName', 'alt', 'folder', 'url'],
      media: true,
      fields: [
        f('fileName', 'File Name', 'text', true),
        f('url', 'Image URL / Data URL', 'url', true),
        f('alt', 'Alt Text', 'text'),
        f('folder', 'Folder', 'text'),
        f('caption', 'Caption', 'textarea'),
        f('status', 'Status', 'select', false, '', ['Published', 'Draft', 'Archived']),
        f('order', 'Order', 'number')
      ]
    },
    {
      key: 'shop-products', title: 'Shop Products', subtitle: 'Storefront catalog: services, prices, categories, features and publishing.',
      collection: 'shop_products', search: ['name','description','category','status'],
      fields: [f('name','Product / Service Name','text',true),f('slug','Slug','text'),f('description','Description','textarea',true),f('category','Category','select',true,'',['AI','Websites','Cybersecurity','Automation']),f('icon','Icon','text'),f('image','Image URL','url'),f('features','Features','textarea',false,'One feature per line'),f('priceINR','Price India (INR)','number'),f('priceUSD','Price USA / Other (USD)','number'),f('priceGBP','Price UK (GBP)','number'),f('priceCAD','Price Canada (CAD)','number'),f('priceAUD','Price Australia (AUD)','number'),f('price','Legacy Starting Price','number',false,'Fallback if country prices empty'),f('salePrice','Sale Price','number'),f('currency','Default Currency','select',false,'',['INR','USD']),f('priceType','Price Type','select',false,'',['Starting at','Fixed','Hourly','Monthly','Custom Quote']),f('priceNote','Price Note','text'),f('showPrice','Display Price Publicly','checkbox'),f('status','Status','select',false,'',['Published','Draft','Archived']),f('featured','Featured','checkbox'),f('order','Order','number')]
    },
    {
      key: 'shop-categories', title: 'Shop Categories', subtitle: 'Manage storefront category labels and ordering.', collection: 'shop_categories', search: ['name','description','status'],
      fields: [f('name','Category Name','text',true),f('slug','Slug','text'),f('description','Description','textarea'),f('icon','Icon','text'),f('order','Order','number'),f('status','Status','select',false,'',['Published','Draft'])]
    },
    {
      key: 'shop-coupons', title: 'Shop Coupons', subtitle: 'Create discount codes for future checkout/payment flows.', collection: 'shop_coupons', search: ['code','description','status'],
      fields: [f('code','Coupon Code','text',true),f('description','Description','textarea'),f('discountType','Discount Type','select',true,'',['Percentage','Fixed INR']),f('discountValue','Discount Value','number'),f('expiresAt','Expires At','text'),f('usageLimit','Usage Limit','number'),f('status','Status','select',false,'',['Active','Paused','Expired'])]
    },
    {
      key: 'shop-reviews', title: 'Shop Reviews', subtitle: 'Moderate customer reviews before publishing them.', collection: 'shop_reviews', search: ['customerName','productName','review'],
      fields: [f('customerName','Customer Name','text',true),f('customerEmail','Customer Email','email'),f('productName','Product / Service','text'),f('rating','Rating','number'),f('review','Review','textarea',true),f('status','Status','select',false,'',['Published','Pending','Hidden'])]
    },

  ];

  function f(name, label, type, required, help, options) {
    return { name, label, type, required: !!required, help: help || '', options: options || [] };
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function valueToText(value) {
    if (Array.isArray(value)) return value.join('\n');
    if (value && typeof value === 'object') return JSON.stringify(value, null, 2);
    return value == null ? '' : String(value);
  }

  function slugify(value) {
    return String(value || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function parseLines(value) {
    return String(value || '').split('\n').map((line) => line.trim()).filter(Boolean);
  }

  function parseField(field, raw, checked) {
    if (field.type === 'checkbox') return !!checked;
    if (field.type === 'number') return raw === '' ? 0 : Number(raw);
    if (['features', 'technologies', 'tags', 'gallery'].includes(field.name)) return parseLines(raw);
    return raw.trim ? raw.trim() : raw;
  }

  function toast(message, type) {
    let stack = byId('cmsToastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'cmsToastStack';
      stack.className = 'cms-toast-stack';
      document.body.appendChild(stack);
    }
    const item = document.createElement('div');
    item.className = 'cms-toast ' + (type || 'success');
    item.textContent = message;
    stack.appendChild(item);
    setTimeout(() => item.remove(), 3600);
  }

  function setDirty(value) {
    dirty = value;
  }

  window.addEventListener('beforeunload', (event) => {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = '';
  });

  function confirmDialog(message) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'modal-overlay open';
      overlay.innerHTML = `
        <div class="modal-box">
          <h3>Confirm Action</h3>
          <div class="cms-confirm-text">${esc(message)}</div>
          <div class="modal-actions">
            <button class="btn-sm danger" data-yes="1">Confirm</button>
            <button class="modal-close" data-no="1">Cancel</button>
          </div>
        </div>`;
      document.body.appendChild(overlay);
      overlay.querySelector('[data-yes]').onclick = () => { overlay.remove(); resolve(true); };
      overlay.querySelector('[data-no]').onclick = () => { overlay.remove(); resolve(false); };
      overlay.onclick = (event) => {
        if (event.target === overlay) { overlay.remove(); resolve(false); }
      };
    });
  }

  function renderAll() {
    renderCmsOverview();
    renderPricingManager();
    singletonModules.forEach(renderSingleton);
    renderSeo();
    listModules.forEach(renderListModule);
    renderProfile();
    renderShopOrders();
  }

  async function renderPricingManager() {
    const root = byId('cmsPricingRoot');
    if (!root) return;
    root.innerHTML = shell('Central Pricing Manager', 'Manage Shop and Services pricing from the existing Firebase collections.', `
      <div class="cms-toolbar"><div class="cms-actions"><span class="cms-pill">LIVE FIREBASE DATA</span><span class="cms-muted">Shop · Services</span></div>
      <div class="cms-actions"><button class="cms-primary" type="button" id="pricingAddService">Add service</button><button class="cms-primary" type="button" id="pricingAddProduct">Add Shop product</button><button class="cms-secondary" type="button" id="pricingReload">Refresh prices</button></div></div>
      <div class="panel"><div class="cms-table-wrap"><table><thead><tr><th>Item</th><th>Section</th><th>Price</th><th>Sale Price</th><th>Visibility</th><th>Status</th><th></th></tr></thead>
      <tbody id="pricingRows"><tr><td colspan="7" class="loading">Loading pricing…</td></tr></tbody></table></div></div>`);
    const body = byId('pricingRows');
    const load = async () => {
      body.innerHTML = '<tr><td colspan="7" class="loading">Loading Shop and Services prices…</td></tr>';
      const sources = [
        {label:'Services', key:'services', collection:'services'},
        {label:'Shop', key:'shop-products', collection:'shop_products'}
      ];
      const results = await Promise.all(sources.map(async source => {
        try {
          const snap = await db.collection(source.collection).get();
          return {source, rows:snap.docs.map(doc => ({id:doc.id,...doc.data(),_section:source.label,_key:source.key})), error:null};
        } catch (error) { return {source, rows:[], error}; }
      }));
      const rows = results.flatMap(result => result.rows);
      const fmt = (n,c) => new Intl.NumberFormat(c === 'USD' ? 'en-US' : 'en-IN', {style:'currency',currency:c === 'USD' ? 'USD' : 'INR',maximumFractionDigits:0}).format(Number(n || 0));
      const errorRows = results.filter(result => result.error).map(result => '<tr><td colspan="7" class="empty">' + esc(result.source.label + ' could not load: ' + friendlyError(result.error)) + '</td></tr>');
      const dataRows = rows.map(item => {
        const name = item.title || item.name || item.id, cur = item.currency || 'INR';
        const amount = Number(item.priceINR || item.price || 0);
        const sale = Number(item.salePrice || 0);
        let price;
        if (item.priceType === 'Custom Quote') price = 'Custom quote';
        else if (item.priceINR || item.priceUSD) {
          const parts = [];
          if (Number(item.priceINR)) parts.push('₹' + Number(item.priceINR).toLocaleString('en-IN'));
          if (Number(item.priceUSD)) parts.push('$' + Number(item.priceUSD).toLocaleString('en-US'));
          if (Number(item.priceGBP)) parts.push('£' + Number(item.priceGBP).toLocaleString('en-GB'));
          price = parts.length ? parts.join(' · ') : 'Not set';
        } else {
          price = amount ? fmt(amount, cur) : 'Not set';
        }
        return '<tr><td><strong>' + esc(name) + '</strong></td><td>' + item._section + '</td><td>' + esc(price) + '</td><td>' + (sale > 0 ? esc(fmt(sale,cur)) : '—') + '</td><td>' + (item.showPrice === false ? 'Hidden' : 'Visible') + '</td><td>' + esc(item.status || 'Published') + '</td><td><button class="btn-sm" data-pricing-edit="' + esc(item.id) + '" data-pricing-section="' + item._section + '">Edit pricing</button></td></tr>';
      });
      if (!rows.length && !errorRows.length) body.innerHTML = '<tr><td colspan="7" class="cms-empty">No pricing records yet. Add a service or product first.</td></tr>';
      else body.innerHTML = dataRows.concat(errorRows).join('');
      body.querySelectorAll('[data-pricing-edit]').forEach(button => {
        button.onclick = () => {
          const section = button.dataset.pricingSection;
          const key = section === 'Shop' ? 'shop-products' : 'services';
          const config = listModules.find(x => x.key === key);
          const item = rows.find(x => x.id === button.dataset.pricingEdit && x._section === section);
          if (config && item) openItemEditor(config,item);
        };
      });
    };
    byId('pricingReload').onclick = load;
    byId('pricingAddService').onclick = () => openItemEditor(listModules.find(x => x.key === 'services'));
    byId('pricingAddProduct').onclick = () => openItemEditor(listModules.find(x => x.key === 'shop-products'));
    window.refreshCmsPricing = load;
    await load();
  }
  async function renderCmsOverview() {
    const root = byId('cmsOverviewRoot');
    if (!root) return;
    const modules = [
      { name: 'Company', pane: 'pane-company', collection: 'cms', docId: 'company' },
      { name: 'Homepage', pane: 'pane-homepage', collection: 'cms', docId: 'homepage' },
      { name: 'Contact', pane: 'pane-contact', collection: 'cms', docId: 'contact' },
      { name: 'Social', pane: 'pane-social', collection: 'cms', docId: 'social' },
      { name: 'Footer', pane: 'pane-footer', collection: 'cms', docId: 'footer' },
      { name: 'SEO', pane: 'pane-seo', collection: 'cms', docId: 'seo' },
      { name: 'Services', pane: 'pane-services', collection: 'services' },
      { name: 'Projects', pane: 'pane-projects', collection: 'projects' },
      { name: 'Blogs', pane: 'pane-blogs', collection: 'blogs' },
      { name: 'FAQ', pane: 'pane-faq', collection: 'faq' },
      { name: 'Testimonials', pane: 'pane-testimonials', collection: 'testimonials' },
      { name: 'Media', pane: 'pane-media', collection: 'media' }
    ];
    root.innerHTML = `
      <div class="cms-toolbar">
        <div>
          <h2>CMS</h2>
          <div class="pane-sub">Production content control for Ovesh Malpura Cyber Labs</div>
        </div>
        <button class="cms-secondary" type="button" id="cmsRefreshBtn">Refresh CMS</button>
      </div>
      <div class="cms-grid">
        ${modules.map((m) => `
          <div class="cms-card" data-cms-jump="${esc(m.pane)}" style="cursor:pointer;">
            <h3>${esc(m.name)}</h3>
            <p>Load, edit, validate, and save ${esc(m.name.toLowerCase())} content from Firestore without changing existing routes or design.</p>
            <div class="cms-pill-row"><span class="cms-pill" id="cmsStat-${esc(m.name.toLowerCase())}">Loading…</span><span class="cms-pill">Firestore</span><span class="cms-pill">SEO safe</span></div>
          </div>`).join('')}
      </div>`;
    root.querySelectorAll('[data-cms-jump]').forEach((card) => {
      card.onclick = () => {
        if (typeof window.switchPane === 'function') window.switchPane(card.dataset.cmsJump);
      };
    });
    byId('cmsRefreshBtn').onclick = () => {
      renderAll();
      toast('CMS refreshed.');
    };
    window.refreshCmsOverview = renderCmsOverview;
    await Promise.all(modules.map(async (m) => {
      const el = byId('cmsStat-' + m.name.toLowerCase());
      if (!el) return;
      try {
        if (m.docId) {
          const snap = await db.collection(m.collection).doc(m.docId).get();
          el.textContent = snap.exists ? 'Configured' : 'Default HTML';
        } else {
          const snap = await db.collection(m.collection).get();
          const docs = snap.docs.map((d) => d.data());
          const pub = docs.filter((d) => (d.status || 'Published') === 'Published').length;
          el.textContent = docs.length ? `${docs.length} total · ${pub} live` : '0 records';
        }
      } catch (e) {
        el.textContent = 'Unavailable';
      }
    }));
  }

  function renderSingleton(module) {
    const root = byId('cmsSingletonRoot-' + module.key);
    if (!root) return;
    root.innerHTML = shell(module.title, module.subtitle, `
      <form class="cms-form-grid" id="form-${module.key}" novalidate>
        ${module.fields.map((field) => fieldHtml(field, module.key)).join('')}
        <div class="full cms-actions">
          <button class="cms-primary" type="submit">Save ${esc(module.title)}</button>
          <button class="cms-secondary" type="button" data-reload="${module.key}">Reload</button>
        </div>
      </form>`);
    const form = byId('form-' + module.key);
    form.addEventListener('input', () => setDirty(true));
    form.addEventListener('submit', (event) => saveSingleton(event, module));
    form.querySelector('[data-reload]').onclick = () => loadSingleton(module);
    wireInlineImagePickers(form);
    loadSingleton(module);
  }

  async function loadSingleton(module) {
    const form = byId('form-' + module.key);
    if (!form) return;
    setFormDisabled(form, true);
    try {
      const doc = await db.collection(module.collection).doc(module.docId).get();
      const data = doc.exists ? doc.data() : {};
      module.fields.forEach((field) => {
        const input = form.elements[field.name];
        if (!input) return;
        if (field.type === 'checkbox') input.checked = !!data[field.name];
        else input.value = valueToText(data[field.name]);
      });
      setDirty(false);
    } catch (error) {
      toast(friendlyError(error), 'error');
    } finally {
      setFormDisabled(form, false);
    }
  }

  async function saveSingleton(event, module) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!validateForm(form, module.fields)) return;
    setFormDisabled(form, true);
    const payload = {};
    module.fields.forEach((field) => {
      const input = form.elements[field.name];
      payload[field.name] = parseField(field, input.value || '', input.checked);
    });
    payload.liveSyncVersion = 2;
    payload.updatedAt = now();
    payload.updatedBy = activeUser ? activeUser.uid : '';
    try {
      await db.collection(module.collection).doc(module.docId).set(payload, { merge: true });
      setDirty(false);
      toast(module.title + ' saved.');
    } catch (error) {
      toast(friendlyError(error), 'error');
    } finally {
      setFormDisabled(form, false);
    }
  }

  function renderSeo() {
    const root = byId('cmsSeoRoot');
    if (!root) return;
    root.innerHTML = shell('SEO', 'SEO defaults are preserved in HTML. Firestore values apply only when an admin saves non-empty fields.', `
      <div class="cms-toolbar">
        <div class="cms-field" style="min-width:220px;">
          <label for="seoPage">Page</label>
          <select id="seoPage"><option value="home">Home</option><option value="services">Services</option><option value="blog">Blog</option><option value="about">About</option><option value="contact">Contact</option><option value="shop">Shop</option></select>
        </div>
        <div class="cms-actions">
          <button class="cms-secondary" type="button" id="seoReloadBtn">Reload</button>
        </div>
      </div>
      <form class="cms-form-grid" id="form-seo" novalidate>
        ${seoFields.map((field) => fieldHtml(field, 'seo')).join('')}
        <div class="full cms-preview" id="seoPreview"></div>
        <div class="full cms-actions">
          <button class="cms-primary" type="submit">Save SEO</button>
        </div>
      </form>`);
    const form = byId('form-seo');
    form.addEventListener('input', () => { setDirty(true); updateSeoPreview(); });
    form.addEventListener('submit', saveSeo);
    byId('seoPage').addEventListener('change', loadSeo);
    byId('seoReloadBtn').onclick = loadSeo;
    wireInlineImagePickers(form);
    loadSeo();
  }

  async function loadSeo() {
    const page = byId('seoPage').value;
    const form = byId('form-seo');
    setFormDisabled(form, true);
    try {
      const doc = await db.collection('cms').doc('seo').get();
      const data = (doc.exists && doc.data()[page]) ? doc.data()[page] : {};
      seoFields.forEach((field) => {
        const input = form.elements[field.name];
        if (input) input.value = valueToText(data[field.name]);
      });
      updateSeoPreview();
      setDirty(false);
    } catch (error) {
      toast(friendlyError(error), 'error');
    } finally {
      setFormDisabled(form, false);
    }
  }

  async function saveSeo(event) {
    event.preventDefault();
    const page = byId('seoPage').value;
    const form = byId('form-seo');
    if (!validateForm(form, seoFields)) return;
    setFormDisabled(form, true);
    const payload = {};
    seoFields.forEach((field) => {
      const input = form.elements[field.name];
      payload[field.name] = parseField(field, input.value || '', false);
    });
    payload.liveSyncVersion = 2;
    payload.updatedAt = now();
    payload.updatedBy = activeUser ? activeUser.uid : '';
    try {
      await db.collection('cms').doc('seo').set({ [page]: payload }, { merge: true });
      setDirty(false);
      toast('SEO saved for ' + page + '.');
    } catch (error) {
      toast(friendlyError(error), 'error');
    } finally {
      setFormDisabled(form, false);
    }
  }

  function updateSeoPreview() {
    const form = byId('form-seo');
    const preview = byId('seoPreview');
    if (!form || !preview) return;
    const title = form.elements.title.value || 'Existing HTML title will remain';
    const url = form.elements.canonical.value || 'Existing canonical URL will remain';
    const desc = form.elements.description.value || 'Existing HTML meta description will remain until SEO is saved here.';
    preview.innerHTML = `
      <div class="cms-preview-title">${esc(title)}</div>
      <div class="cms-preview-url">${esc(url)}</div>
      <div class="cms-preview-desc">${esc(desc)}</div>`;
  }

  function getModuleStatuses(config) {
    const statusField = config.fields.find((item) => item.name === 'status');
    return (statusField && statusField.options && statusField.options.length)
      ? statusField.options
      : ['Published', 'Draft', 'Archived'];
  }

  function formatAdminProductPrice(item) {
    if (item.priceType === 'Custom Quote') return 'Custom quote';
    const parts = [];
    if (Number(item.priceINR) > 0) parts.push('₹' + Number(item.priceINR).toLocaleString('en-IN'));
    if (Number(item.priceUSD) > 0) parts.push('$' + Number(item.priceUSD).toLocaleString('en-US'));
    if (Number(item.priceGBP) > 0) parts.push('£' + Number(item.priceGBP).toLocaleString('en-GB'));
    if (parts.length) return parts.join(' · ');
    const fallbackAmount = Number(item.price || 0);
    if (fallbackAmount > 0) {
      return item.currency === 'USD'
        ? 'USD ' + fallbackAmount.toLocaleString('en-US')
        : '₹' + fallbackAmount.toLocaleString('en-IN');
    }
    return 'Not set';
  }

  function renderListModule(config) {
    const root = byId('cmsListRoot-' + config.key);
    if (!root) return;
    listState[config.key] = { docs: [], query: '', status: '' };
    const statuses = getModuleStatuses(config);
    root.innerHTML = shell(config.title, config.subtitle, `
      <div class="cms-toolbar">
        <div class="cms-actions">
          <input class="search-input" id="${config.key}Search" placeholder="Search ${esc(config.title.toLowerCase())}">
          <select class="filter-select" id="${config.key}Status">
            <option value="">All statuses</option>
            ${statuses.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
          </select>
        </div>
        <div class="cms-actions">
          <button class="cms-secondary" type="button" id="${config.key}Reload">Reload</button>
          <button class="cms-primary" type="button" id="${config.key}Add">Add ${esc(config.title.replace(/s$/, ''))}</button>
        </div>
      </div>
      <div class="panel">
        <div class="cms-table-wrap">
          <table>
            <thead><tr><th>Title</th><th>Status</th><th>Featured</th><th>Order</th><th>Updated</th><th></th></tr></thead>
            <tbody id="${config.key}Body"><tr><td class="loading" colspan="${config.key === 'shop-products' ? 7 : 6}">Loading...</td></tr></tbody>
          </table>
        </div>
      </div>`);
    byId(config.key + 'Search').addEventListener('input', (event) => {
      listState[config.key].query = event.target.value.toLowerCase();
      drawList(config);
    });
    byId(config.key + 'Status').addEventListener('change', (event) => {
      listState[config.key].status = event.target.value;
      drawList(config);
    });
    byId(config.key + 'Reload').onclick = () => loadList(config);
    byId(config.key + 'Add').onclick = () => openItemEditor(config);
    loadList(config);
  }

  async function loadList(config) {
    const state = listState[config.key];
    const body = byId(config.key + 'Body');
    const colSpan = config.key === 'shop-products' ? 7 : 6;
    if (body) body.innerHTML = `<tr><td class="loading" colspan="${colSpan}">Loading...</td></tr>`;
    try {
      const snap = await db.collection(config.collection).get();
      state.docs = snap.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) => {
          const ao = (a.order === undefined || a.order === null || a.order === '') ? 999999 : Number(a.order);
          const bo = (b.order === undefined || b.order === null || b.order === '') ? 999999 : Number(b.order);
          if (ao !== bo) return ao - bo;
          const at = a.updatedAt && a.updatedAt.toMillis ? a.updatedAt.toMillis() : 0;
          const bt = b.updatedAt && b.updatedAt.toMillis ? b.updatedAt.toMillis() : 0;
          return bt - at;
        });
      drawList(config);
    } catch (error) {
      if (body) body.innerHTML = `<tr><td class="empty" colspan="${colSpan}">${esc(friendlyError(error))}</td></tr>`;
    }
  }

  function drawList(config) {
    const state = listState[config.key];
    const body = byId(config.key + 'Body');
    if (!body) return;
    const colSpan = config.key === 'shop-products' ? 7 : 6;
    const defaultStatus = config.key === 'shop-coupons' ? 'Active' : (config.key === 'shop-reviews' ? 'Pending' : 'Published');
    const filtered = state.docs.filter((item) => {
      const statusOk = !state.status || (item.status || defaultStatus) === state.status;
      const haystack = config.search.map((key) => valueToText(item[key])).join(' ').toLowerCase();
      return statusOk && (!state.query || haystack.includes(state.query));
    });
    if (!filtered.length) {
      body.innerHTML = `<tr><td class="cms-empty" colspan="${colSpan}">No records found.</td></tr>`;
      return;
    }
    const publishLabel = (status) => {
      if (config.key === 'shop-coupons') return status === 'Active' ? 'Pause' : 'Activate';
      return status === 'Published' ? 'Unpublish' : 'Publish';
    };
    if (config.key === 'shop-products') {
      body.closest('table').querySelector('thead').innerHTML = '<tr><th>Product / Service</th><th>Price</th><th>Sale Price</th><th>Category</th><th>Status</th><th>Featured</th><th></th></tr>';
      body.innerHTML = filtered.map((item) => {
        const curStatus = item.status || 'Published';
        return `
        <tr>
          <td><strong>${esc(item.name || item.id)}</strong><br><span class="cms-muted">${esc(item.slug || '')}</span></td>
          <td><strong>${esc(formatAdminProductPrice(item))}</strong></td>
          <td>${Number(item.salePrice || 0) > 0 ? '<strong>' + (item.currency === 'USD' ? 'USD ' + Number(item.salePrice).toLocaleString('en-US') : '₹' + Number(item.salePrice).toLocaleString('en-IN')) + '</strong>' : '—'}</td>
          <td>${esc(item.category || '—')}</td>
          <td><span class="status-pill status-${esc(curStatus.replace(/\s/g, '-'))}">${esc(curStatus)}</span></td>
          <td>${item.featured ? 'Yes' : 'No'}</td>
          <td style="white-space:nowrap">
            <button class="btn-sm" data-edit="${esc(item.id)}">Manage</button>
            <button class="btn-sm" data-toggle-status="${esc(item.id)}">${publishLabel(curStatus)}</button>
            <button class="btn-sm" data-duplicate="${esc(item.id)}">Duplicate</button>
            <button class="btn-sm danger" data-delete="${esc(item.id)}">Delete</button>
          </td>
        </tr>`;
      }).join('');
    } else {
      body.innerHTML = filtered.map((item) => {
        const title = item.title || item.question || item.client || item.fileName || item.name || item.code || item.customerName || item.id;
        const curStatus = item.status || defaultStatus;
        return `
          <tr>
            <td>${esc(title)}</td>
            <td><span class="status-pill status-${esc(curStatus.replace(/\s/g, '-'))}">${esc(curStatus)}</span></td>
            <td>${item.featured ? 'Yes' : 'No'}</td>
            <td>${esc(item.order == null ? '' : item.order)}</td>
            <td>${fmtDate(item.updatedAt || item.createdAt)}</td>
            <td style="white-space:nowrap">
              <button class="btn-sm" data-edit="${esc(item.id)}">Edit</button>
              <button class="btn-sm" data-toggle-status="${esc(item.id)}">${publishLabel(curStatus)}</button>
              ${config.key === 'media' ? `<button class="btn-sm" data-copy="${esc(item.id)}">Copy URL</button>` : ''}
              <button class="btn-sm danger" data-delete="${esc(item.id)}">Delete</button>
            </td>
          </tr>`;
      }).join('');
    }
    body.querySelectorAll('[data-edit]').forEach((button) => {
      button.onclick = () => openItemEditor(config, state.docs.find((item) => item.id === button.dataset.edit));
    });
    body.querySelectorAll('[data-toggle-status]').forEach((button) => {
      button.onclick = () => toggleItemStatus(config, button.dataset.toggleStatus);
    });
    body.querySelectorAll('[data-duplicate]').forEach((button) => {
      button.onclick = () => duplicateShopProduct(button.dataset.duplicate);
    });
    body.querySelectorAll('[data-delete]').forEach((button) => {
      button.onclick = () => deleteItem(config, button.dataset.delete);
    });
    body.querySelectorAll('[data-copy]').forEach((button) => {
      button.onclick = () => copyMediaUrl(config, button.dataset.copy);
    });
  }

  async function toggleItemStatus(config, id) {
    const state = listState[config.key];
    const item = state && state.docs.find((doc) => doc.id === id);
    if (!item) return;
    const defaultStatus = config.key === 'shop-coupons' ? 'Active' : (config.key === 'shop-reviews' ? 'Pending' : 'Published');
    const current = item.status || defaultStatus;
    const nextStatus = config.key === 'shop-coupons'
      ? (current === 'Active' ? 'Paused' : 'Active')
      : (current === 'Published' ? 'Draft' : 'Published');
    try {
      await db.collection(config.collection).doc(id).set({
        status: nextStatus,
        liveSyncVersion: 2,
        updatedAt: now(),
        updatedBy: activeUser ? activeUser.uid : ''
      }, { merge: true });
      toast('Status updated to ' + nextStatus + '.');
      await loadList(config);
      if (['services', 'shop-products'].includes(config.key) && typeof window.refreshCmsPricing === 'function') window.refreshCmsPricing();
      if (typeof window.refreshCmsOverview === 'function') window.refreshCmsOverview();
    } catch (error) {
      toast(friendlyError(error), 'error');
    }
  }

  function openItemEditor(config, item) {
    const isEdit = !!item;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay open';
    overlay.innerHTML = `
      <div class="modal-box" style="max-width:760px;">
        <h3>${config.key === 'shop-products' ? (isEdit ? 'Manage Product / Service' : 'Add Product / Service') : (isEdit ? 'Edit' : 'Add') + ' ' + esc(config.title.replace(/s$/, ''))}</h3>
        <form class="cms-form-grid" id="itemEditorForm" novalidate>
          ${config.media ? `<div class="cms-field full"><label>${isEdit ? 'Replace Image' : 'Upload Image'}</label><input type="file" id="mediaFileInput" accept="image/*"><div class="cms-help" id="mediaUploadStatus">Uploads persistently to Firebase Storage when configured, with automatic compressed fallback.</div><img id="mediaPreview" class="cms-upload-preview" alt=""></div>` : ''}
          ${config.fields.map((field) => fieldHtml(field, 'editor', item ? item[field.name] : '')).join('')}
          <div class="full modal-actions">
            <button class="cms-primary" type="submit">${isEdit ? 'Save Changes' : 'Create'}</button>
            <button class="modal-close" type="button" data-close="1">Cancel</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(overlay);
    const closeModal = () => {
      document.removeEventListener('keydown', onEsc);
      overlay.remove();
    };
    const onEsc = (e) => { if (e.key === 'Escape') closeModal(); };
    document.addEventListener('keydown', onEsc);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    const form = overlay.querySelector('form');
    hydrateForm(form, config.fields, item || {});
    if (!isEdit && ['services', 'shop-products'].includes(config.key)) {
      if (form.elements.status) form.elements.status.value = 'Published';
      if (form.elements.priceType) form.elements.priceType.value = 'Starting at';
      if (form.elements.currency) form.elements.currency.value = 'INR';
      if (form.elements.showPrice) form.elements.showPrice.checked = true;
    }
    if (!isEdit && config.key === 'blogs' && form.elements.status) form.elements.status.value = 'Published';
    form.addEventListener('input', () => setDirty(true));
    form.querySelector('[data-close]').onclick = closeModal;
    if (config.media) wireMediaPreview(form);
    wireInlineImagePickers(form);

    const nameSourceInput = form.elements.title || form.elements.name;
    const slugInput = form.elements.slug;
    if (nameSourceInput && slugInput && !slugInput.value) {
      nameSourceInput.addEventListener('input', () => {
        if (!slugInput.dataset.touched) slugInput.value = slugify(nameSourceInput.value);
      });
      slugInput.addEventListener('input', () => { slugInput.dataset.touched = '1'; });
    }
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (!validateForm(form, config.fields)) return;
      if (config.key === 'shop-products') {
        const priceINR = Number(form.elements.priceINR && form.elements.priceINR.value || 0);
        const priceUSD = Number(form.elements.priceUSD && form.elements.priceUSD.value || 0);
        const price = Number(form.elements.price && form.elements.price.value || 0);
        const sale = Number(form.elements.salePrice && form.elements.salePrice.value || 0);
        const basePrice = form.elements.currency && form.elements.currency.value === 'USD'
          ? (priceUSD || price)
          : (priceINR || price);
        if (price < 0 || sale < 0 || priceINR < 0 || priceUSD < 0) { toast('Price cannot be negative.', 'error'); return; }
        if (sale > 0 && basePrice > 0 && sale >= basePrice) { toast('Sale price must be lower than the base price.', 'error'); return; }
      }
      setFormDisabled(form, true);
      const payload = {};
      config.fields.forEach((field) => {
        const input = form.elements[field.name];
        if (!input) return;
        if (field.type === 'rich') payload[field.name] = form.querySelector('[data-rich-name="' + field.name + '"]').innerHTML.trim();
        else payload[field.name] = parseField(field, input.value || '', input.checked);
      });
      if (!payload.slug && (payload.title || payload.name)) payload.slug = slugify(payload.title || payload.name);
      payload.liveSyncVersion = 2;
      payload.updatedAt = now();
      payload.updatedBy = activeUser ? activeUser.uid : '';
      if (!isEdit) payload.createdAt = now();
      try {
        if (isEdit) await db.collection(config.collection).doc(item.id).set(payload, { merge: true });
        else await db.collection(config.collection).add(payload);
        setDirty(false);
        closeModal();
        toast(config.title + ' saved.');
        await loadList(config);
        if (['services', 'shop-products'].includes(config.key) && typeof window.refreshCmsPricing === 'function') window.refreshCmsPricing();
        if (typeof window.refreshCmsOverview === 'function') window.refreshCmsOverview();
      } catch (error) {
        toast(friendlyError(error), 'error');
        setFormDisabled(form, false);
      }
    };
  }

  function compressImageToDataUrl(file, maxBytes) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read image file.'));
      reader.onload = () => {
        if (file.size <= (maxBytes || 600000)) {
          resolve(String(reader.result));
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(String(reader.result));
        img.onload = () => {
          const maxDim = 1400;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          let quality = 0.82;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length > (maxBytes || 750000) && quality > 0.35) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(dataUrl);
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadImageFile(file, folder, statusEl) {
    const safeFolder = String(folder || 'media').replace(/[^a-z0-9/_-]/gi, '').replace(/^\/+|\/+$/g, '') || 'media';
    const safeName = String(file.name || 'image').replace(/[^a-z0-9._-]/gi, '-').toLowerCase();
    const storageInstance = window.storage || (typeof firebase.storage === 'function' ? firebase.storage() : null);
    if (storageInstance && activeUser) {
      try {
        if (statusEl) statusEl.textContent = 'Uploading to Firebase Storage…';
        const ref = storageInstance.ref('cms/' + safeFolder + '/' + Date.now() + '-' + safeName);
        const snap = await ref.put(file, { contentType: file.type || 'application/octet-stream' });
        const url = await snap.ref.getDownloadURL();
        if (statusEl) statusEl.textContent = 'Uploaded to Firebase Storage. Save changes to keep it.';
        return { url, mode: 'storage' };
      } catch (err) {
        console.warn('Storage upload unavailable, falling back to compressed data URL:', err.message);
      }
    }
    if (statusEl) statusEl.textContent = 'Storage unavailable — compressing image for Firestore…';
    const dataUrl = await compressImageToDataUrl(file, 700000);
    if (dataUrl.length > 950000) {
      throw new Error('Image is too large for Firestore fallback. Deploy Storage rules or use a smaller image / hosted URL.');
    }
    if (statusEl) statusEl.textContent = 'Ready (embedded image). Save changes to persist it.';
    return { url: dataUrl, mode: 'dataurl' };
  }

  function wireInlineImagePickers(form) {
    const imageFieldNames = ['image', 'featuredImage', 'heroImage', 'logo', 'ogImage', 'twitterImage'];
    imageFieldNames.forEach((name) => {
      const input = form.elements[name];
      if (!input || input.dataset.uploadWired) return;
      input.dataset.uploadWired = '1';
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'display:flex;align-items:center;gap:10px;margin-top:6px;flex-wrap:wrap;';
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.style.cssText = 'font-size:12px;max-width:260px;';
      const status = document.createElement('span');
      status.className = 'cms-help';
      status.style.margin = '0';
      fileInput.addEventListener('change', async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        try {
          const result = await uploadImageFile(file, name, status);
          input.value = result.url;
          setDirty(true);
          toast(result.mode === 'storage' ? 'Image uploaded to Storage.' : 'Image ready — click Save to persist.');
        } catch (err) {
          status.textContent = err.message;
          toast(err.message, 'error');
        }
      });
      wrapper.appendChild(fileInput);
      wrapper.appendChild(status);
      input.parentNode.appendChild(wrapper);
    });
  }

  function wireMediaPreview(form) {
    const picker = form.querySelector('#mediaFileInput');
    const urlInput = form.elements.url;
    const fileNameInput = form.elements.fileName;
    const folderInput = form.elements.folder;
    const preview = form.querySelector('#mediaPreview');
    const statusEl = form.querySelector('#mediaUploadStatus');
    picker.addEventListener('change', async () => {
      const file = picker.files && picker.files[0];
      if (!file) return;
      if (fileNameInput && !fileNameInput.value) fileNameInput.value = file.name;
      try {
        const result = await uploadImageFile(file, folderInput ? folderInput.value : 'media', statusEl);
        urlInput.value = result.url;
        preview.src = result.url;
        preview.style.display = 'block';
        setDirty(true);
        toast(result.mode === 'storage' ? 'Image uploaded. Click Save Changes to persist.' : 'Image ready. Click Save Changes to persist.');
      } catch (err) {
        if (statusEl) statusEl.textContent = err.message;
        toast(err.message, 'error');
      }
    });
    urlInput.addEventListener('input', () => {
      if (urlInput.value && isValidUrl(urlInput.value)) {
        preview.src = urlInput.value;
        preview.style.display = 'block';
      }
    });
    if (urlInput.value) {
      preview.src = urlInput.value;
      preview.style.display = 'block';
    }
  }

  async function duplicateShopProduct(id) {
    const state = listState['shop-products'];
    const item = state && state.docs.find((x) => x.id === id);
    if (!item) return;
    const copy = { ...item };
    delete copy.id;
    copy.name = String(copy.name || 'Product') + ' Copy';
    copy.slug = slugify(copy.name);
    copy.status = 'Draft';
    copy.featured = false;
    copy.createdAt = now();
    copy.liveSyncVersion = 2;
    copy.updatedAt = now();
    copy.updatedBy = activeUser ? activeUser.uid : '';
    try {
      await db.collection('shop_products').add(copy);
      toast('Product duplicated as Draft.');
      await loadList(listModules.find((x) => x.key === 'shop-products'));
      if (typeof window.refreshCmsPricing === 'function') window.refreshCmsPricing();
    } catch (error) {
      toast(friendlyError(error), 'error');
    }
  }

  async function deleteItem(config, id) {
    if (!(await confirmDialog('Delete this item from ' + config.title + '? This cannot be undone.'))) return;
    try {
      await db.collection(config.collection).doc(id).delete();
      toast('Deleted.');
      await loadList(config);
      if (['services', 'shop-products'].includes(config.key) && typeof window.refreshCmsPricing === 'function') window.refreshCmsPricing();
      if (typeof window.refreshCmsOverview === 'function') window.refreshCmsOverview();
    } catch (error) {
      toast(friendlyError(error), 'error');
    }
  }

  function copyMediaUrl(config, id) {
    const item = listState[config.key].docs.find((doc) => doc.id === id);
    if (!item || !item.url) return toast('No URL available.', 'error');
    navigator.clipboard.writeText(item.url)
      .then(() => toast('Media URL copied.'))
      .catch(() => toast('Copy failed. Select and copy the URL manually.', 'error'));
  }

  function fieldHtml(field, scope, value) {
    const id = scope + '-' + field.name;
    const req = field.required ? ' required' : '';
    const help = field.help ? `<div class="cms-help">${esc(field.help)}</div>` : '';
    const full = ['textarea', 'rich'].includes(field.type) ? ' full' : '';
    if (field.type === 'checkbox') {
      return `
        <div class="cms-field cms-check">
          <input id="${esc(id)}" name="${esc(field.name)}" type="checkbox">
          <label for="${esc(id)}">${esc(field.label)}</label>
        </div>`;
    }
    if (field.type === 'select') {
      return `
        <div class="cms-field${full}">
          <label for="${esc(id)}">${esc(field.label)}</label>
          <select id="${esc(id)}" name="${esc(field.name)}"${req}>
            <option value="">Select</option>
            ${field.options.map((option) => `<option value="${esc(option)}">${esc(option)}</option>`).join('')}
          </select>${help}
        </div>`;
    }
    if (field.type === 'textarea') {
      return `
        <div class="cms-field full">
          <label for="${esc(id)}">${esc(field.label)}</label>
          <textarea id="${esc(id)}" name="${esc(field.name)}"${req}>${esc(valueToText(value))}</textarea>${help}
        </div>`;
    }
    if (field.type === 'rich') {
      return `
        <div class="cms-field full">
          <label>${esc(field.label)}</label>
          <div class="cms-editor-toolbar">
            <button type="button" data-cmd="bold">B</button>
            <button type="button" data-cmd="italic">I</button>
            <button type="button" data-cmd="insertUnorderedList">List</button>
            <button type="button" data-cmd="formatBlock" data-value="h3">H3</button>
            <button type="button" data-cmd="formatBlock" data-value="p">P</button>
          </div>
          <div class="cms-rich-editor" contenteditable="true" data-rich-name="${esc(field.name)}">${valueToText(value)}</div>
          <input type="hidden" name="${esc(field.name)}">
        </div>`;
    }
    const isUrlField = field.type === 'url';
    return `
      <div class="cms-field${full}">
        <label for="${esc(id)}">${esc(field.label)}</label>
        <input id="${esc(id)}" name="${esc(field.name)}" type="${isUrlField ? 'text' : esc(field.type)}"${isUrlField ? ' inputmode="url" data-url-field="1"' : ''}${req} value="${esc(valueToText(value))}">${help}
      </div>`;
  }

  function hydrateForm(form, fields, data) {
    fields.forEach((field) => {
      const input = form.elements[field.name];
      if (!input) return;
      if (field.type === 'checkbox') input.checked = field.name === 'showPrice' ? data[field.name] !== false : !!data[field.name];
      else if (field.type === 'rich') {
        const editor = form.querySelector('[data-rich-name="' + field.name + '"]');
        editor.innerHTML = data[field.name] || '';
      } else input.value = valueToText(data[field.name]);
    });
    form.querySelectorAll('[data-cmd]').forEach((button) => {
      button.onmousedown = (e) => e.preventDefault();
      button.onclick = () => {
        document.execCommand(button.dataset.cmd, false, button.dataset.value || null);
        setDirty(true);
      };
    });
  }

  function validateForm(form, fields) {
    for (const field of fields) {
      if (!field.required) continue;
      const input = form.elements[field.name];
      const value = field.type === 'rich'
        ? form.querySelector('[data-rich-name="' + field.name + '"]').textContent.trim()
        : (input && input.value ? input.value.trim() : '');
      if (!value) {
        toast(field.label + ' is required.', 'error');
        if (input && input.focus) input.focus();
        return false;
      }
    }
    const badUrl = Array.from(form.querySelectorAll('input[type="url"], input[data-url-field="1"]')).find((input) => input.value && input.value.trim() && !isValidUrl(input.value.trim()));
    if (badUrl) {
      toast('Enter a valid URL, path (e.g. /contact.html), or leave it empty.', 'error');
      badUrl.focus();
      return false;
    }
    return true;
  }

  function isValidUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return true;
    if (raw.startsWith('data:image/')) return true;
    if (raw.startsWith('/') || raw.startsWith('./') || raw.startsWith('../') || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) return true;
    if (/^[a-z0-9._-]+(\/[a-z0-9._-]+)*(\.html)?(\?.*)?(#.*)?$/i.test(raw)) return true;
    try {
      const parsed = new URL(raw);
      return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol);
    } catch (_) {
      return false;
    }
  }

  function setFormDisabled(form, disabled) {
    form.querySelectorAll('input, textarea, select, button').forEach((control) => {
      control.disabled = disabled;
    });
  }

  function shell(title, subtitle, body) {
    return `
      <div class="cms-toolbar">
        <div>
          <h2>${esc(title)}</h2>
          <div class="pane-sub">${esc(subtitle)}</div>
        </div>
      </div>
      <div class="panel" style="padding:20px;">${body}</div>`;
  }

  let shopOrders = [];

  function initShopAdminTabs() {
    document.querySelectorAll('[data-shop-tab]').forEach((tab) => {
      tab.onclick = () => activateShopView(tab.dataset.shopTab);
    });
    document.querySelectorAll('[data-shop-jump]').forEach((button) => {
      button.onclick = () => activateShopView(button.dataset.shopJump);
    });
  }

  function activateShopView(view) {
    document.querySelectorAll('[data-shop-tab]').forEach((tab) => tab.classList.toggle('active', tab.dataset.shopTab === view));
    document.querySelectorAll('[data-shop-view]').forEach((pane) => pane.classList.toggle('active', pane.dataset.shopView === view));
  }

  function shopMoney(value, currency) {
    const cur = currency || 'INR';
    const locales = { INR: 'en-IN', USD: 'en-US', GBP: 'en-GB', CAD: 'en-CA', AUD: 'en-AU' };
    try {
      return new Intl.NumberFormat(locales[cur] || 'en-IN', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(Number(value || 0));
    } catch (_) {
      return cur + ' ' + Math.round(Number(value || 0));
    }
  }

  async function renderShopOrders() {
    initShopAdminTabs();
    const root = byId('shopOrdersRoot');
    if (!root) return;
    root.innerHTML = '<div class="panel"><div class="panel-head"><h3>Orders</h3><span class="cms-muted">Loading…</span></div></div>';

    try {
      const snap = await db.collection('service_requests').get();
      shopOrders = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .filter((x) => x.source === 'shop' || String(x.orderId || '').startsWith('SHOP-'))
        .sort((a, b) => {
          const at = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
          const bt = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
          return bt - at;
        });
    } catch (e) {
      root.innerHTML = '<div class="panel"><div class="cms-empty">' + esc(friendlyError(e)) + '</div></div>';
      return;
    }

    const customers = new Set(shopOrders.map((x) => String(x.email || '').toLowerCase()).filter(Boolean));
    const openQuotes = shopOrders.filter((x) => !['Completed', 'Rejected', 'Cancelled'].includes(x.status || 'Pending')).length;
    const totalsByCurrency = shopOrders.reduce((acc, x) => {
      const cur = x.currency || 'INR';
      acc[cur] = (acc[cur] || 0) + Number(x.estimatedTotal || 0);
      return acc;
    }, {});
    const revenueText = Object.keys(totalsByCurrency).length
      ? Object.keys(totalsByCurrency).map((cur) => shopMoney(totalsByCurrency[cur], cur)).join(' · ')
      : shopMoney(0, 'INR');

    byId('shopStatOrders').textContent = shopOrders.length;
    byId('shopStatCustomers').textContent = customers.size;
    byId('shopStatQuotes').textContent = openQuotes;
    byId('shopStatRevenue').textContent = revenueText;

    renderRecentShopOrders();
    renderShopOrdersTable();
    renderShopCustomers();
    renderShopQuotes();
  }
  window.refreshCmsShopOrders = renderShopOrders;

  function renderRecentShopOrders() {
    const root = byId('shopRecentOrders');
    if (!root) return;
    const rows = shopOrders.slice(0, 6);
    if (!rows.length) {
      root.innerHTML = '<div class="cms-empty">No shop orders yet.</div>';
      return;
    }
    root.innerHTML = '<div class="shop-mini-table"><table><thead><tr><th>Order</th><th>Customer</th><th>Value</th><th>Payment</th><th>Status</th><th>Date</th></tr></thead><tbody>' +
      rows.map((x) => '<tr><td>' + esc(x.orderId || x.id) + '</td><td>' + esc(x.fullName || '—') + '</td><td>' + shopMoney(x.estimatedTotal, x.currency) + '</td><td>' + esc(x.paymentStatus || 'Pending') + '</td><td><span class="status-pill status-' + esc((x.status || 'Pending').replace(/\s/g, '-')) + '">' + esc(x.status || 'Pending') + '</span></td><td>' + fmtDate(x.createdAt) + '</td></tr>').join('') +
      '</tbody></table></div>';
  }

  function renderShopOrdersTable() {
    const root = byId('shopOrdersRoot');
    if (!root) return;
    root.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <h3>Orders</h3>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <input class="search-input" id="shopOrderSearch" placeholder="Search order, customer, email…">
            <select class="filter-select" id="shopOrderStatus">
              <option value="">All statuses</option>
              <option>Pending</option><option>Reviewing</option><option>Accepted</option><option>In Progress</option><option>Completed</option><option>Rejected</option>
            </select>
            <select class="filter-select" id="shopPaymentFilter">
              <option value="">All payment states</option>
              <option>Quote / payment pending</option><option>Paid</option><option>Failed</option><option>Refunded</option>
            </select>
          </div>
        </div>
        <div class="shop-mini-table"><table>
          <thead><tr><th>Order</th><th>Customer</th><th>Services</th><th>Total</th><th>Payment</th><th>Status</th><th>Created</th><th></th></tr></thead>
          <tbody id="shopOrdersBody"></tbody>
        </table></div>
      </div>`;
    const draw = () => {
      const q = (byId('shopOrderSearch').value || '').toLowerCase();
      const sf = byId('shopOrderStatus').value;
      const pf = byId('shopPaymentFilter').value;
      const rows = shopOrders.filter((x) =>
        (!sf || (x.status || 'Pending') === sf) &&
        (!pf || (x.paymentStatus || 'Quote / payment pending') === pf) &&
        (!q || [x.orderId, x.fullName, x.email, x.phone, x.selectedService].join(' ').toLowerCase().includes(q))
      );
      byId('shopOrdersBody').innerHTML = rows.length ? rows.map((x) => `
        <tr>
          <td><strong>${esc(x.orderId || x.id)}</strong></td>
          <td>${esc(x.fullName || '—')}<br><span class="cms-muted">${esc(x.email || '')}</span></td>
          <td>${esc(x.selectedService || '—')}</td>
          <td>${shopMoney(x.estimatedTotal, x.currency)}</td>
          <td>${esc(x.paymentStatus || 'Quote / payment pending')}</td>
          <td><select class="status-select" onchange="window.updateShopOrderStatus('${esc(x.id)}',this.value)">
            ${['Pending','Reviewing','Accepted','In Progress','Completed','Rejected'].map((s) => '<option ' + ((x.status || 'Pending') === s ? 'selected' : '') + '>' + s + '</option>').join('')}
          </select></td>
          <td>${fmtDate(x.createdAt)}</td>
          <td><button class="btn-sm" onclick="window.viewShopOrder('${esc(x.id)}')">View</button></td>
        </tr>`).join('') : '<tr><td class="cms-empty" colspan="8">No matching orders.</td></tr>';
    };
    byId('shopOrderSearch').oninput = draw;
    byId('shopOrderStatus').onchange = draw;
    byId('shopPaymentFilter').onchange = draw;
    draw();
  }

  function renderShopCustomers() {
    const root = byId('shopCustomersRoot');
    if (!root) return;
    const byEmail = {};
    shopOrders.forEach((x) => {
      const email = String(x.email || '').toLowerCase();
      if (!email) return;
      if (!byEmail[email]) byEmail[email] = { name: x.fullName || '—', email, phone: x.phone || '—', orders: 0, value: 0, last: x.createdAt, uid: x.userId || x.uid || '—' };
      byEmail[email].orders += 1;
      byEmail[email].value += Number(x.estimatedTotal || 0);
      if (x.fullName) byEmail[email].name = x.fullName;
      if (x.phone) byEmail[email].phone = x.phone;
      if (x.userId || x.uid) byEmail[email].uid = x.userId || x.uid;
      byEmail[email].last = x.createdAt || byEmail[email].last;
    });
    const customers = Object.values(byEmail).sort((a,b) => Number(b.value) - Number(a.value));
    root.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Customers</h3><input class="search-input" id="shopCustomerSearch" placeholder="Search name, email, phone…"></div>
        <div id="shopCustomerList"></div>
      </div>`;
    const draw = () => {
      const q = (byId('shopCustomerSearch').value || '').toLowerCase();
      const rows = customers.filter((x) => [x.name,x.email,x.phone,x.uid].join(' ').toLowerCase().includes(q));
      byId('shopCustomerList').innerHTML = rows.length ? rows.map((x) => `
        <div class="shop-customer-card">
          <div><span class="muted-label">Customer</span><strong>${esc(x.name)}</strong></div>
          <div><span class="muted-label">Contact</span><span>${esc(x.email)}<br>${esc(x.phone)}</span></div>
          <div><span class="muted-label">Activity</span><span>${x.orders} order${x.orders === 1 ? '' : 's'} · ${shopMoney(x.value)}</span></div>
          <div><span class="muted-label">Last request</span><span>${fmtDate(x.last)}</span></div>
        </div>`).join('') : '<div class="cms-empty">No customers found.</div>';
    };
    byId('shopCustomerSearch').oninput = draw;
    draw();
  }

  function renderShopQuotes() {
    const root = byId('shopQuotesRoot');
    if (!root) return;
    const quotes = shopOrders.filter((x) => !['Completed','Rejected','Cancelled'].includes(x.status || 'Pending'));
    root.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Quotes & Requirements</h3><span class="cms-muted">Requests awaiting review, acceptance or completion.</span></div>
        <div class="shop-mini-table"><table>
          <thead><tr><th>Reference</th><th>Customer</th><th>Services</th><th>Requirements</th><th>Value</th><th>Status</th><th></th></tr></thead>
          <tbody>${quotes.length ? quotes.map((x) => `
            <tr>
              <td>${esc(x.orderId || x.id)}</td>
              <td>${esc(x.fullName || '—')}<br><span class="cms-muted">${esc(x.email || '')}</span></td>
              <td>${esc(x.selectedService || '—')}</td>
              <td style="max-width:280px;white-space:normal;">${esc(x.projectDescription || '—')}</td>
              <td>${shopMoney(x.estimatedTotal, x.currency)}</td>
              <td><span class="status-pill status-${esc((x.status || 'Pending').replace(/\s/g,'-'))}">${esc(x.status || 'Pending')}</span></td>
              <td><button class="btn-sm" onclick="window.viewShopOrder('${esc(x.id)}')">Open</button></td>
            </tr>`).join('') : '<tr><td class="cms-empty" colspan="7">No open quotes.</td></tr>'}</tbody>
        </table></div>
      </div>`;
  }

  window.updateShopOrderStatus = async function(id, status) {
    try {
      await db.collection('service_requests').doc(id).update({ status, updatedAt: now(), updatedBy: activeUser ? activeUser.uid : '' });
      toast('Order status updated.');
      renderShopOrders();
      if (typeof window.loadRequests === 'function') window.loadRequests();
    } catch (e) {
      toast(friendlyError(e), 'error');
    }
  };

  window.viewShopOrder = function(id) {
    const x = shopOrders.find((o) => o.id === id);
    if (!x) return;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay open';
    overlay.innerHTML = `
      <div class="modal-box" style="max-width:820px">
        <h3>${esc(x.orderId || 'SHOP ORDER')}</h3>
        <div class="modal-row"><span>CUSTOMER</span><span>${esc(x.fullName || '—')}</span></div>
        <div class="modal-row"><span>EMAIL</span><span>${esc(x.email || '—')}</span></div>
        <div class="modal-row"><span>PHONE</span><span>${esc(x.phone || '—')}</span></div>
        <div class="modal-row"><span>FIREBASE UID</span><span style="font-family:'Share Tech Mono',monospace;font-size:11px;">${esc(x.userId || x.uid || 'Guest request')}</span></div>
        <div class="modal-row"><span>SERVICES</span><span>${esc(x.selectedService || '—')}</span></div>
        <div class="modal-row"><span>TOTAL</span><span>${shopMoney(x.estimatedTotal, x.currency)}</span></div>
        <div class="modal-row"><span>PAYMENT</span><span>${esc(x.paymentStatus || 'Quote / payment pending')}</span></div>
        <div class="modal-row"><span>STATUS</span><span>${esc(x.status || 'Pending')}</span></div>
        <div class="modal-row"><span>CREATED</span><span>${fmtDate(x.createdAt)}</span></div>
        <div style="margin-top:18px"><div class="cms-muted">REQUIREMENTS / MESSAGE</div><p style="white-space:pre-wrap;margin-top:8px">${esc(x.projectDescription || '—')}</p></div>
        <div style="margin-top:18px"><div class="cms-muted">ORDER ITEMS</div><pre style="white-space:pre-wrap;color:var(--text);font-size:12px">${esc(JSON.stringify(x.items || [], null, 2))}</pre></div>
        <div class="modal-actions"><button class="modal-close" onclick="this.closest('.modal-overlay').remove()">Close</button></div>
      </div>`;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  };

  function renderProfile() {
    const root = byId('cmsProfileRoot');
    if (!root || !activeUser) return;
    root.innerHTML = shell('Profile', 'Current admin session and account information.', `
      <div class="cms-grid">
        <div class="cms-card"><h3>Email</h3><p>${esc(activeUser.email || '')}</p></div>
        <div class="cms-card"><h3>UID</h3><p style="word-break:break-all;">${esc(activeUser.uid || '')}</p></div>
        <div class="cms-card"><h3>Verified</h3><p>${activeUser.emailVerified ? 'Yes' : 'No'}</p></div>
      </div>`);
  }

  
  function friendlyError(error) {
    const code = String(error && (error.code || error.message) || '');
    if (/permission-denied|Missing or insufficient permissions/i.test(code)) {
      return 'Permission denied. Your account must exist in the Firestore admins collection, and firestore.rules must allow admin writes. Deploy updated rules if you just changed them.';
    }
    if (/unauthenticated|auth\/invalid/i.test(code)) {
      return 'You are not signed in. Open admin login and sign in again.';
    }
    return (error && error.message) ? String(error.message) : 'Something went wrong.';
  }

  function boot(user) {
    if (booted) return;
    booted = true;
    activeUser = user;
    renderAll();
  }

  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      const gate = document.getElementById('cmsGate') || document.body;
      if (!document.getElementById('adminAuthBanner')) {
        const b = document.createElement('div');
        b.id = 'adminAuthBanner';
        b.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#0a0f0a;color:#c8ffd4;font-family:system-ui;padding:24px;text-align:center';
        b.innerHTML = '<div><h2 style="margin:0 0 12px">Admin sign-in required</h2><p style="opacity:.8;margin:0 0 20px">Open the admin login page to continue.</p><a href="admin.html" style="color:#00ff41">Go to Admin Login →</a></div>';
        document.body.appendChild(b);
      }
      return;
    }
    try {
      const adminDoc = await db.collection('admins').doc(user.uid).get();
      if (adminDoc.exists) {
        const banner = document.getElementById('adminAuthBanner');
        if (banner) banner.remove();
        boot(user);
      } else {
        console.error('CMS boot blocked: no admins/' + user.uid + ' document');
        if (!document.getElementById('adminAuthBanner')) {
          const b = document.createElement('div');
          b.id = 'adminAuthBanner';
          b.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#0a0f0a;color:#c8ffd4;font-family:system-ui;padding:24px;text-align:center';
          b.innerHTML = '<div><h2 style="margin:0 0 12px">Not authorized as admin</h2><p style="opacity:.8;margin:0 0 12px">Signed in as <strong>' + (user.email || user.uid) + '</strong>, but no document exists at <code>admins/' + user.uid + '</code>.</p><p style="opacity:.7;margin:0 0 20px;font-size:14px">Create that document in Firebase Console (empty map is enough), then refresh.</p><a href="admin.html" style="color:#00ff41">Back to Login →</a></div>';
          document.body.appendChild(b);
        }
      }
    } catch (error) {
      console.error('CMS boot failed:', error);
      alert('Admin panel could not start: ' + (error.message || error));
    }
  });
})();
