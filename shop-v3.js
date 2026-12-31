(function(){'use strict';
const fallback=[
{id:"cloud-security",name:"Cloud Security",category:"Cybersecurity",icon:"☁",price:15000,description:"Comprehensive cloud security assessments, configuration reviews, IAM hardening and risk reduction across modern cloud environments.",features:["Cloud Security Assessment","IAM Review","Storage & Database Security","Network Hardening","Misconfiguration Detection","Risk Assessment"],quote:true},
{id:"penetration-testing",name:"Penetration Testing",category:"Cybersecurity",icon:"⌁",price:25000,description:"Authorized penetration testing for web applications, APIs, networks and infrastructure with detailed findings and remediation guidance.",features:["Web App Testing","API Security Testing","Network Testing","Privilege Escalation","Auth Testing","Detailed Report"],quote:true},
{id:"vulnerability-assessment",name:"Vulnerability Assessment",category:"Cybersecurity",icon:"◉",price:10000,description:"Identify, analyze and prioritize vulnerabilities across websites, applications, networks and infrastructure with actionable remediation guidance.",features:["Vulnerability Scanning","Manual Verification","OWASP Top 10","CVE Identification","Risk Prioritization","Security Reports"],quote:true},
{id:"security-consulting",name:"Security Consulting",category:"Cybersecurity",icon:"◇",price:5000,description:"Practical cybersecurity guidance tailored to your organization, infrastructure, technology decisions and risk profile.",features:["Security Strategy","Risk Assessment","Architecture Review","Compliance Guidance","Vendor Advisory","Incident Response Planning"],quote:true},
{id:"security-audits",name:"Security Audits",category:"Cybersecurity",icon:"▣",price:15000,description:"Comprehensive audits of applications, infrastructure, configurations and security controls against recognized best practices and standards.",features:["Configuration Review","Infrastructure Assessment","Compliance Gap Analysis","Control Evaluation","Risk Assessment","Executive Report"],quote:true},
{id:"secure-website-development",name:"Secure Website Development",category:"Websites",icon:"◈",price:20000,description:"Fast, responsive and secure websites built with modern technologies, security best practices, SEO foundations and long-term scalability.",features:["Responsive Design","Secure Coding","Performance Optimization","SEO-Friendly Development","Security Hardening","Maintenance & Support"],quote:true},
{id:"ai-development",name:"AI Development",category:"AI",icon:"✦",price:30000,description:"Custom AI applications, assistants and intelligent systems using modern LLMs, machine learning and secure integrations.",features:["Custom AI Apps","AI Assistants","LLM Integration","AI Automation","Prompt Engineering","Secure AI Deployment"],quote:true},
{id:"seo-optimization",name:"SEO Optimization Services",category:"SEO",icon:"⌕",price:8000,description:"Data-driven SEO services covering technical audits, keyword strategy, on-page optimization, performance and search visibility.",features:["Technical SEO Audit","Keyword Research","On-Page SEO","Schema Markup","Search Console Setup","Performance Tracking"],quote:true},
{id:"ai-automation",name:"AI Automation",category:"AI",icon:"⚙",price:20000,description:"Streamline repetitive business processes with intelligent AI-powered workflows, integrations and automation systems.",features:["Workflow Automation","AI Chatbots","Document & Data Processing","CRM Automation","Email & Task Automation","Custom API Integrations"],quote:true},
{id:"website-security",name:"Website Security",category:"Cybersecurity",icon:"◈",price:7500,description:"Strengthen website defenses through security hardening, vulnerability mitigation, malware remediation and ongoing monitoring.",features:["Security Hardening","Vulnerability Mitigation","Malware Remediation","Security Headers","Monitoring","Risk Reduction"],quote:true},
{id:"osint-solutions",name:"OSINT Solutions",category:"Cybersecurity",icon:"◎",price:10000,description:"Ethical open-source intelligence solutions for digital footprint analysis, exposure assessment, investigations and security intelligence.",features:["Digital Footprint Analysis","Exposure Detection","Domain Intelligence","Threat Intelligence","SOCMINT","OSINT Reports"],quote:true},
{id:"digital-investigation",name:"Digital Investigation",category:"Cybersecurity",icon:"⌖",price:15000,description:"Evidence-based digital investigations for cyber incidents, online fraud, data breaches and suspicious digital activity.",features:["Incident Investigation","Digital Evidence Collection","Timeline Reconstruction","Fraud Investigation","Log Analysis","Confidential Reports"],quote:true},
{id:"api-security",name:"API Security",category:"Cybersecurity",icon:"⇄",price:15000,description:"Security assessment, testing and hardening for REST, GraphQL and other APIs against modern threats.",features:["REST API Testing","GraphQL Assessment","Authentication & Authorization Review","OWASP API Security Top 10","Rate Limiting","Input Validation"],quote:true},
{id:"custom-software-development",name:"Custom Software Development",category:"Software",icon:"⌘",price:35000,description:"Secure, scalable and high-performance software tailored to business requirements, including web applications, systems, automation tools and dashboards.",features:["Custom Web Applications","Business Systems","Secure API Development","Database Integration","Automation Solutions","Admin Dashboards & CMS"],quote:true},
{id:"ai-assistant",name:"AI Assistant",category:"AI",icon:"✦",price:10000,description:"A practical AI assistant for FAQs, lead capture and customer support.",features:["Prompt Design","Knowledge Setup","Lead Capture"],quote:true},
{id:"premium-website",name:"Premium Business Website",category:"Websites",icon:"◈",price:30000,description:"A fast, premium business website built around your goals and brand.",features:["Responsive UI","Deployment","Basic Security"],quote:true},
{id:"security-review",name:"Website Security Review",category:"Cybersecurity",icon:"⌁",price:7500,description:"A structured review of common web security risks and hardening opportunities.",features:["Security Review","Findings Report","Hardening Guidance"],quote:true},
{id:"automation-system",name:"Business Automation System",category:"Automation",icon:"↗",price:25000,description:"Connect forms, notifications, data and workflows into one operating system.",features:["Workflow Mapping","Integrations","Testing"],quote:true}
]
let products=[...fallback],cart=[],category='All';
try{const saved=localStorage.getItem('oveshShopCart');const parsed=saved?JSON.parse(saved):[];cart=Array.isArray(parsed)?parsed:[]}catch(e){console.warn('Shop cart storage reset.');cart=[];}
const $=id=>document.getElementById(id);
const countryOptions={IN:{name:'India',currency:'INR',locale:'en-IN'},US:{name:'United States',currency:'USD',locale:'en-US'},GB:{name:'United Kingdom',currency:'GBP',locale:'en-GB'},CA:{name:'Canada',currency:'CAD',locale:'en-CA'},AU:{name:'Australia',currency:'AUD',locale:'en-AU'},OTHER:{name:'Other countries',currency:'USD',locale:'en-US'}};
const regionalUSD={'cloud-security':349,'penetration-testing':649,'vulnerability-assessment':199,'security-consulting':79,'security-audits':349,'secure-website-development':499,'ai-development':899,'seo-optimization':249,'ai-automation':499,'website-security':169,'osint-solutions':249,'digital-investigation':349,'api-security':349,'custom-software-development':1099,'ai-assistant':249,'premium-website':699,'security-review':169,'automation-system':549};
const regionalINR={'cloud-security':24999,'penetration-testing':44999,'vulnerability-assessment':14999,'security-consulting':4999,'security-audits':24999,'secure-website-development':35000,'ai-development':59999,'seo-optimization':14999,'ai-automation':34999,'website-security':11999,'osint-solutions':17999,'digital-investigation':24999,'api-security':24999,'custom-software-development':74999,'ai-assistant':17999,'premium-website':50000,'security-review':11999,'automation-system':39999};
const currencyFactors={GBP:0.80,CAD:1.40,AUD:1.602};
function detectCountry(){try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';if(tz==='Asia/Kolkata'||tz==='Asia/Calcutta')return 'IN';const locale=(navigator.language||'').toUpperCase();const match=locale.match(/[-_]([A-Z]{2})$/);if(match&&countryOptions[match[1]])return match[1];if(match&&['US','GB','CA','AU'].includes(match[1]))return match[1];}catch(e){}return 'OTHER';}
let selectedCountry=(()=>{try{const saved=localStorage.getItem('oveshShopCountry');if(saved&&countryOptions[saved])return saved;}catch(e){}return detectCountry()})();
function selectedCurrency(){return countryOptions[selectedCountry].currency}
function money(n,currency=selectedCurrency()){const locales={INR:'en-IN',USD:'en-US',GBP:'en-GB',CAD:'en-CA',AUD:'en-AU'};try{return new Intl.NumberFormat(locales[currency]||'en-US',{style:'currency',currency,maximumFractionDigits:0}).format(Number(n||0));}catch(e){return currency+' '+Math.round(Number(n||0));}}
function regionalPrice(p,currency=selectedCurrency()){
 // Prefer admin-managed multi-currency fields from Firestore when present
 const fromDoc = {
   INR: Number(p.priceINR || 0),
   USD: Number(p.priceUSD || 0),
   GBP: Number(p.priceGBP || 0),
   CAD: Number(p.priceCAD || 0),
   AUD: Number(p.priceAUD || 0)
 };
 if (fromDoc[currency] > 0) return fromDoc[currency];
 // Fall back to legacy single price / hardcoded matrix
 const id=String(p.regionalKey||p.id||p.slug||'');
 const inr=Number(fromDoc.INR || regionalINR[id] || p.price || 0);
 const usd=Number(fromDoc.USD || regionalUSD[id] || Math.round(inr/70) || 0);
 if(currency==='INR')return inr;
 if(currency==='USD')return usd;
 if (fromDoc.USD > 0) {
   const factor=currencyFactors[currency]||1;
   return Math.max(1, Math.round(fromDoc.USD * factor));
 }
 const factor=currencyFactors[currency]||1;
 const raw=usd*factor;
 return Math.max(1,Math.round(raw));
}
function productPrice(p){const hasAnyPrice=Number(p.priceINR||0)>0||Number(p.priceUSD||0)>0||Number(p.priceGBP||0)>0||Number(p.priceCAD||0)>0||Number(p.priceAUD||0)>0||Number(p.price||0)>0||Number(regionalINR[p.regionalKey||p.id]||0)>0;if(p.showPrice===false||p.priceType==='Custom Quote'||!hasAnyPrice)return 'Request quote';const value=regionalPrice(p);const type=p.priceType||'Starting at';const prefix=type==='Fixed'?'':'From ';const suffix=type==='Hourly'?' / hour':type==='Monthly'?' / month':'';return prefix+money(value)+suffix+(p.priceNote?' <small>'+esc(p.priceNote)+'</small>':'');}
function refreshCartPrices(){cart=cart.map(item=>{const p=products.find(x=>x.id===item.id||String(x.name||'').trim().toLowerCase()===String(item.name||'').trim().toLowerCase());return p?{...item,id:p.id,name:p.name,price:regionalPrice(p),currency:selectedCurrency(),country:selectedCountry}:{...item,currency:selectedCurrency(),country:selectedCountry};});try{localStorage.setItem('oveshShopCart',JSON.stringify(cart))}catch(e){}renderCart();}
function renderCountryPicker(){const picker=$('shopCountry');if(!picker)return;picker.value=selectedCountry;const meta=countryOptions[selectedCountry];const label=$('shopCountryHint');if(label)label.textContent='Showing '+meta.name+' prices in '+meta.currency+'. Final quotes are tailored to your requirements.';}
function setCountry(code,persist=true){if(!countryOptions[code])return;selectedCountry=code;if(persist){try{localStorage.setItem('oveshShopCountry',code)}catch(e){}}renderCountryPicker();renderProducts();refreshCartPrices();}
async function applyServerCountry(){try{if(localStorage.getItem('oveshShopCountry'))return;const response=await fetch('/api/shop-country',{headers:{Accept:'application/json'},cache:'no-store'});if(!response.ok)return;const data=await response.json();if(data&&countryOptions[data.country])setCountry(data.country,false);}catch(e){/* Browser locale/time-zone estimate remains as fallback. */}}
function save(){try{localStorage.setItem('oveshShopCart',JSON.stringify(cart))}catch(e){console.warn('Could not save shop cart.')}renderCart()}
function bumpCart(){const btn=$('cartBtn');if(!btn)return;btn.classList.remove('cart-bump');void btn.offsetWidth;btn.classList.add('cart-bump');setTimeout(()=>btn.classList.remove('cart-bump'),650)}
async function load(){try{if(typeof db!=='undefined'){const s=await db.collection('shop_products').get();if(!s.empty){const allRemote=s.docs.map(d=>{const data=d.data();const remoteName=String(data.name||'').trim().toLowerCase();const match=fallback.find(f=>f.id===d.id||(data.slug&&f.slug===data.slug)||(remoteName&&String(f.name||'').trim().toLowerCase()===remoteName));return {...(match||{}),...data,id:d.id,regionalKey:match?.id||data.slug||d.id};});const allRemoteKeys=new Set(allRemote.flatMap(p=>[p.id,p.slug,String(p.name||'').trim().toLowerCase()].filter(Boolean)));const publishedRemote=allRemote.filter(p=>(p.status||'Published')==='Published').sort((a,b)=>Number(a.order??999999)-Number(b.order??999999));products=[...publishedRemote,...fallback.filter(p=>!allRemoteKeys.has(p.id)&&!allRemoteKeys.has(p.slug)&&!allRemoteKeys.has(String(p.name||'').trim().toLowerCase()))];}}}catch(e){console.info('Shop catalog fallback active.')}renderCategories();renderCountryPicker();refreshCartPrices();renderProducts()}
function renderCategories(){const cats=['All',...new Set(products.map(p=>p.category).filter(Boolean))];$('categories').innerHTML=cats.map(c=>'<button class="'+(c===category?'active':'')+'" data-cat="'+esc(c)+'">'+esc(c)+'</button>').join('');document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{category=b.dataset.cat;renderCategories();renderProducts()})}
function ensureDetailModal(){if($('shopDetailModal'))return;const m=document.createElement('div');m.id='shopDetailModal';m.className='shop-detail-modal';m.innerHTML='<div class="shop-detail-box" role="dialog" aria-modal="true" aria-labelledby="shopDetailTitle"><button class="detail-close" type="button" aria-label="Close details">×</button><div class="eyebrow" id="shopDetailCategory"></div><h2 id="shopDetailTitle"></h2><p id="shopDetailDescription"></p><div id="shopDetailFeatures" class="detail-features"></div><div id="shopDetailPrice" class="detail-price"></div><div class="detail-actions"><button class="details-btn" type="button" id="shopDetailClose">Close</button><button class="primary" type="button" id="shopDetailAdd">Add to Cart</button></div></div>';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m||e.target.closest('.detail-close')||e.target.id==='shopDetailClose')m.classList.remove('open')})}
window.viewService=id=>{const p=products.find(x=>x.id===id);if(!p)return;ensureDetailModal();$('shopDetailCategory').textContent=String(p.category||'SERVICE').toUpperCase();$('shopDetailTitle').textContent=p.name;$('shopDetailDescription').textContent=p.description||'Professional service delivered according to the approved project scope.';$('shopDetailFeatures').innerHTML=(p.features||[]).map(x=>'<div class="detail-feature">✓ '+esc(x)+'</div>').join('');$('shopDetailPrice').textContent=productPrice(p).replace(/<[^>]*>/g,'');$('shopDetailAdd').onclick=()=>{addToCart(p.id);$('shopDetailModal').classList.remove('open')};$('shopDetailModal').classList.add('open')};
function renderProducts(){
 const q=$('search').value.toLowerCase();
 const list=products.filter(p=>(category==='All'||p.category===category)&&(!q||(p.name+' '+p.description+' '+p.category).toLowerCase().includes(q)));
 const grid=$('products');
 grid.innerHTML=list.length?list.map((p,i)=>'<article class="product" style="animation-delay:'+Math.min(i*55,440)+'ms"><div class="icon">'+esc(p.icon||'◈')+'</div><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||'')+'</p><div class="chips">'+(p.features||[]).slice(0,4).map(x=>'<span class="chip">'+esc(x)+'</span>').join('')+'</div><div class="price">'+productPrice(p)+'</div><button class="primary add-service" type="button" data-service-id="'+esc(p.id)+'">Add to Cart</button><button class="details-btn view-service" type="button" data-service-id="'+esc(p.id)+'">View Details</button></article>').join(''):'<div class="empty-shop"><h3>No matching services</h3><p>Try another search or category.</p></div>';
 grid.querySelectorAll('.add-service').forEach(b=>b.onclick=()=>addToCart(b.dataset.serviceId));
 grid.querySelectorAll('.view-service').forEach(b=>b.onclick=()=>viewService(b.dataset.serviceId));
}
window.addToCart=id=>{const p=products.find(x=>x.id===id);if(!p)return;const currency=selectedCurrency(),price=regionalPrice(p,currency);const found=cart.find(x=>x.id===id);if(found){found.qty++;found.price=price;found.currency=currency;found.country=selectedCountry;}else cart.push({id:p.id,name:p.name,price,currency,country:selectedCountry,qty:1});save();bumpCart();openCart()};
function renderCart(){
 const total=cart.reduce((a,x)=>a+x.qty,0);
 $('cartCount').textContent=total;
 $('cartItems').innerHTML=cart.length?cart.map((x,i)=>'<div class="cart-line" data-cart-id="'+esc(x.id)+'" style="--cart-index:'+i+'"><div><strong>'+esc(x.name)+'</strong><button class="remove-cart" type="button" aria-label="Remove '+esc(x.name)+'" data-cart-id="'+esc(x.id)+'">×</button></div><div class="qty"><span>'+money(x.price*x.qty,x.currency||'INR')+'</span><span><button class="qty-minus" type="button" aria-label="Decrease quantity" data-cart-id="'+esc(x.id)+'">−</button> '+x.qty+' <button class="qty-plus" type="button" aria-label="Increase quantity" data-cart-id="'+esc(x.id)+'">+</button></span></div></div>').join(''):'<p class="muted">Your cart is empty.<br><small>Add a service to begin your request.</small></p>';
 const totals=cart.reduce((a,x)=>{const cur=x.currency||'INR';a[cur]=(a[cur]||0)+x.price*x.qty;return a;},{});$('cartTotal').textContent=Object.keys(totals).map(cur=>money(totals[cur],cur)).join(' + ')||money(0);
 $('checkoutBtn').disabled=!cart.length;
 $('cartItems').querySelectorAll('.remove-cart').forEach(b=>b.onclick=()=>removeCart(b.dataset.cartId));
 $('cartItems').querySelectorAll('.qty-minus').forEach(b=>b.onclick=()=>changeQty(b.dataset.cartId,-1));
 $('cartItems').querySelectorAll('.qty-plus').forEach(b=>b.onclick=()=>changeQty(b.dataset.cartId,1));
}
window.removeCart=id=>{const row=[...document.querySelectorAll('.cart-line')].find(el=>el.dataset.cartId===id);if(row){row.classList.add('cart-line-out');setTimeout(()=>{cart=cart.filter(x=>x.id!==id);save()},220)}else{cart=cart.filter(x=>x.id!==id);save()}};window.changeQty=(id,n)=>{const x=cart.find(x=>x.id===id);if(!x)return;const row=[...document.querySelectorAll('.cart-line')].find(el=>el.dataset.cartId===id);const button=row?.querySelector(n>0?'button[aria-label="Increase quantity"]':'button[aria-label="Decrease quantity"]');if(button){button.classList.remove('qty-pulse');void button.offsetWidth;button.classList.add('qty-pulse');setTimeout(()=>button.classList.remove('qty-pulse'),240)}x.qty+=n;if(x.qty<1){if(row){row.classList.add('cart-line-out');setTimeout(()=>{cart=cart.filter(y=>y.id!==id);save()},220);return}cart=cart.filter(y=>y.id!==id)}save()};
function openCart(){$('cartDrawer').classList.add('open');$('overlay').classList.add('open')};function closeCart(){$('cartDrawer').classList.remove('open');$('overlay').classList.remove('open')}
$('cartBtn').onclick=openCart;$('closeCart').onclick=closeCart;$('overlay').onclick=closeCart;$('search').oninput=renderProducts;if($('shopCountry'))$('shopCountry').onchange=e=>setCountry(e.target.value);
function waitForAuth(){return new Promise(resolve=>{if(typeof auth==='undefined')return resolve(null);if(auth.currentUser)return resolve(auth.currentUser);const unsub=auth.onAuthStateChanged(user=>{unsub();resolve(user||null);});});}
function serviceAgreementText(items){
  const names=(items||[]).map(x=>String(x.name||'')).filter(Boolean);
  const lower=names.join(' ').toLowerCase();
  if(lower.includes('ai automation')) return 'AI Automation: workflow mapping, approved AI integrations, automation setup and testing for the business processes described in the approved scope. AI output can require human review and depends on the selected AI provider and connected services.';
  if(lower.includes('ai assistant')) return 'AI Assistant: assistant configuration, knowledge setup, prompt/workflow configuration and lead or support functionality described in the approved scope. AI responses can require human review and depend on the connected model and knowledge sources.';
  if(lower.includes('security review')) return 'Website Security Review: authorized review of the website and agreed security areas, findings documentation and hardening guidance. Testing is limited to the systems and scope approved by the client.';
  if(lower.includes('premium business website')) return 'Premium Business Website: design, development, responsive implementation, deployment and the website features listed in the approved scope.';
  if(lower.includes('business automation system')) return 'Business Automation System: workflow mapping, approved integrations, automation configuration and testing for the business processes listed in the approved scope.';
  return 'The selected services will be delivered according to the final approved scope and quotation.';
}
function servicePolicyHtml(name){
  const n=String(name||'').toLowerCase();
  if(n.includes('ai automation')) return '<h4>AI Automation — Service-Specific Terms &amp; Policy</h4><p><strong>Scope:</strong> Design and implementation of the agreed business automation workflows, approved AI integrations, automation logic and testing.</p><p><strong>AI provider:</strong> The automation may use third-party AI models or APIs. Their availability, limits, pricing, policies and output are controlled by those providers.</p><p><strong>AI output:</strong> AI-generated content or decisions may be inaccurate and may require human review. The client remains responsible for reviewing important business outputs before relying on them.</p><p><strong>Data:</strong> The client must not provide sensitive, confidential or regulated information to an AI service unless that use has been specifically approved and the relevant provider terms have been reviewed.</p><p><strong>Changes:</strong> New workflows, integrations, model changes, additional automation steps or major revisions outside the approved scope may affect price and delivery time.</p><p><strong>Acceptance:</strong> The automation is considered delivered according to the agreed scope and acceptance criteria, not based on a guarantee of a particular AI response or business result.</p>';
  if(n.includes('ai assistant')) return '<h4>AI Assistant — Service-Specific Terms &amp; Policy</h4><p><strong>Scope:</strong> Assistant configuration, knowledge setup, prompt/workflow configuration and the agreed support, FAQ or lead-capture functionality.</p><p><strong>AI output:</strong> Responses are generated by AI and can be incorrect, incomplete or outdated. Human review may be required for important information or decisions.</p><p><strong>Knowledge:</strong> The client is responsible for supplying accurate source material and approving the information used by the assistant.</p><p><strong>Third-party services:</strong> Model providers, APIs, hosting and other connected services may have separate limits, charges and policies.</p><p><strong>Changes:</strong> Additional channels, integrations, knowledge sources, workflows or major revisions outside the approved scope may require a separate quote.</p>';
  if(n.includes('security review')) return '<h4>Website Security Review — Service-Specific Terms &amp; Policy</h4><p><strong>Authorization:</strong> Security testing is performed only against systems and assets the client has authority to test and that are included in the approved scope.</p><p><strong>Testing:</strong> The review may identify security risks, configuration issues and hardening opportunities. It does not guarantee that every vulnerability will be discovered.</p><p><strong>Safety:</strong> Testing is designed to avoid unnecessary disruption. No unauthorized access, credential theft, malware deployment or destructive activity is included.</p><p><strong>Report:</strong> Findings and recommendations are provided according to the agreed review scope. Remediation or implementation work is separate unless specifically included.</p><p><strong>Client responsibility:</strong> The client must provide accurate authorization, scope and access information before testing begins.</p>';
  if(n.includes('premium business website')) return '<h4>Premium Business Website — Service-Specific Terms &amp; Policy</h4><p><strong>Scope:</strong> Website design and development, responsive implementation, agreed pages and functionality, deployment and the features listed in the approved quotation.</p><p><strong>Content:</strong> The client is responsible for providing accurate text, images, branding, legal notices and other materials unless content creation is included.</p><p><strong>Revisions:</strong> Revisions are limited to the amount and scope stated in the quotation. New pages, major redesigns or new functionality may be charged separately.</p><p><strong>Third-party costs:</strong> Domain, hosting, paid fonts, plugins, APIs, stock assets and other external services may have separate charges.</p><p><strong>Delivery:</strong> Launch depends on timely client approvals and required access. Final ownership or transfer is subject to the agreed payment terms.</p>';
  if(n.includes('business automation system')) return '<h4>Business Automation System — Service-Specific Terms &amp; Policy</h4><p><strong>Scope:</strong> Workflow mapping, approved integrations, automation configuration, notifications, data flows and testing described in the approved scope.</p><p><strong>Integrations:</strong> Third-party platforms can change their APIs, limits, pricing or availability. Such changes may require additional work.</p><p><strong>Data:</strong> The client is responsible for ensuring that the data used by connected systems may lawfully be processed and shared for the intended workflow.</p><p><strong>Testing:</strong> Workflows are tested against the agreed scenarios. No guarantee is made for failures caused by third-party outages, policy changes or inputs outside the agreed design.</p><p><strong>Changes:</strong> New integrations, workflows, conditions or major changes outside the approved scope may require a separate quote.</p>';
  return '<h4>Service-Specific Terms &amp; Policy</h4><p>The selected service will be delivered only within the final scope approved in the quotation or project confirmation. Additional requirements, integrations, revisions or features may require a separate quote.</p>';
}
function renderAgreementServices(targetId){
  const box=$(targetId);
  if(!box)return;
  const names=cart.map(x=>String(x.name||'')).filter(Boolean);
  box.innerHTML='<div class="agreement-selected"><strong>Services covered by this request</strong><br>'+names.map(esc).join('<br>')+'</div><div class="agreement-service-policies">'+names.map(servicePolicyHtml).join('')+'</div><p class="agreement-notice"><strong>Important:</strong> These service-specific terms are read together with the full Client Service Agreement above. If a quotation contains more specific project terms, those approved project terms apply to that engagement.</p>';
}
function openAgreement(){
  renderAgreementServices('agreementServices');
  $('agreementModal').classList.add('open')
}
function closeAgreement(){$('agreementModal').classList.remove('open')}function renderAccount(user){const link=$('accountLink');if(!link)return;if(user){const email=String(user.email||'').trim();link.href='dashboard.html';link.textContent=email?'Account · '+email:'Account';link.title=email;}else{link.href='login.html?return=shop';link.textContent='Account';link.title='Sign in to your account';}}
$('agreementBtn').onclick=openAgreement;$('closeAgreement').onclick=closeAgreement;$('agreementDone').onclick=closeAgreement;
$('checkoutBtn').onclick=async()=>{const user=await waitForAuth();if(!user){localStorage.setItem('oveshShopReturn','1');window.location.href='login.html?return=shop';return;}$('checkoutSummary').innerHTML=cart.map(x=>esc(x.name)+' × '+x.qty+' — '+money(x.price*x.qty,x.currency||selectedCurrency())).join('<br>')+'<hr><strong>Estimated total: '+money(cart.reduce((sum,x)=>sum+x.price*x.qty,0),selectedCurrency())+'</strong><p class="muted">Estimate only. Final quotation may be lower or higher after reviewing your requirements.</p>';renderAgreementServices('checkoutAgreementServices');$('checkoutStatus').textContent='';$('checkoutModal').classList.add('open')};document.querySelector('[data-close]').onclick=()=>$('checkoutModal').classList.remove('open');
$('checkoutForm').onsubmit=async e=>{
  e.preventDefault();
  const user=await waitForAuth();
  if(!user){
    localStorage.setItem('oveshShopReturn','1');
    window.location.href='login.html?return=shop';
    return;
  }
  const f=new FormData(e.target);
  // Authenticated account email (identity) vs optional distinct checkout contact email
  const accountEmail=String(user.email||'').trim();
  const contactEmail=String(f.get('email')||'').trim()||accountEmail;
  const items=cart.map(x=>({productId:x.id,name:x.name,qty:x.qty,price:x.price,currency:x.currency||selectedCurrency(),country:selectedCountry}));
  const orderId='SHOP-'+Date.now().toString().slice(-8);
  const payload={
    source:'shop',
    orderId,
    fullName:String(f.get('fullName')||'').trim(),
    email:contactEmail,
    accountEmail:accountEmail,
    contactEmail:contactEmail,
    phone:String(f.get('phone')||'').trim(),
    selectedService:items.map(x=>x.name).join(', '),
    items,
    estimatedTotal:items.reduce((a,x)=>a+x.price*x.qty,0),
    currency:items[0]?.currency||selectedCurrency(),
    country:selectedCountry,
    pricingNote:'Displayed prices are estimates; final quotation depends on reviewed project requirements and may be lower or higher.',
    uid:user.uid,
    userId:user.uid,
    projectDescription:String(f.get('message')||'').trim(),
    agreementVersion:'1.1',
    agreementAccepted:true,
    agreementAcceptedAt:new Date().toISOString(),
    status:'Pending',
    paymentStatus:'Quote / payment pending',
    createdAt:firebase.firestore.FieldValue.serverTimestamp()
  };
  const s=$('checkoutStatus');
  s.textContent='Submitting…';
  try{
    await db.collection('service_requests').add(payload);

    try{
      const storageResponse=await fetch('/api/store-shop-agreement',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+(await user.getIdToken())},body:JSON.stringify({orderId})});
      if(!storageResponse.ok){console.warn('Shop agreement storage failed:',await storageResponse.text().catch(()=>''));}
    }catch(storageError){console.error('Shop agreement storage request failed:',storageError);}

    let emailSent=false;
    let welcomeEmailSent=false;
    let ownerEmailSent=false;
    try{
      const emailResponse=await fetch('/api/send-shop-confirmation',{
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          'Authorization':'Bearer '+(await user.getIdToken())
        },
        body:JSON.stringify({
          orderId,
          fullName:payload.fullName,
          email:payload.contactEmail||payload.email,
          contactEmail:payload.contactEmail||payload.email,
          accountEmail:payload.accountEmail||user.email||'',
          phone:payload.phone,
          items:payload.items,
          total:payload.estimatedTotal,
          country:payload.country,
          currency:payload.currency,
          requirements:payload.projectDescription,
          agreementVersion:payload.agreementVersion,
          agreementAcceptedAt:payload.agreementAcceptedAt
        })
      });
      emailSent=emailResponse.ok;
      if(emailResponse.ok){
        const emailResult=await emailResponse.json().catch(()=>({}));
        welcomeEmailSent=!!emailResult.customerWelcomeEmailSent;
        ownerEmailSent=!!emailResult.ownerNotificationEmailSent;
      }
      if(!emailResponse.ok){
        let emailResult={};
        try{emailResult=await emailResponse.json()}catch(_){}
        console.warn('Shop confirmation email failed:',emailResult);
      }
    }catch(emailError){
      console.error('Shop confirmation email request failed:',emailError);
    }

    s.innerHTML='<div class="request-success-card"><div class="request-success-icon">✓</div><div class="request-success-eyebrow">REQUEST SUBMITTED SUCCESSFULLY</div><h3>Thank You, '+esc(payload.fullName)+'!</h3><p class="request-success-main">Your service request has been received and everything is successfully submitted.</p><div class="request-reference"><span>REQUEST REFERENCE</span><strong>'+esc(orderId)+'</strong></div><div class="request-success-details"><p>📧 Confirmation email: <strong>'+esc(payload.email)+'</strong></p><p>'+(
      emailSent
        ? (welcomeEmailSent ? 'Your welcome email and Client Service Agreement have been sent to your account email.' : 'Your enquiry was saved. The welcome email could not be confirmed as sent; please check your inbox later.')
        : 'Your request was saved successfully. Email delivery could not be confirmed, but you can still download your Client Service Agreement below.'
    )+'</p><p>'+(ownerEmailSent?'Our team has also been notified by email.':'Our team notification email could not be confirmed; your request is still saved in the system.')+'</p></div><a class="shop-linkedin-cta" href="https://www.linkedin.com/in/ovesh-malpura/" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">in</span> Contact Ovesh on LinkedIn</a><p class="shop-contact-alternative">Prefer email? <a href="mailto:team.oveshmalpuracyberlabs@protonmail.com">team.oveshmalpuracyberlabs@protonmail.com</a></p><button type="button" class="primary" id="downloadAgreementCheckout">Download Agreement PDF</button><p class="request-success-next">We’ll review your request and contact you with the next steps. For an earlier response, LinkedIn is preferred.</p></div>';

    const downloadBtn=document.getElementById('downloadAgreementCheckout');
    if(downloadBtn)downloadBtn.onclick=async()=>{
      try{
        downloadBtn.disabled=true;
        downloadBtn.textContent='Preparing PDF…';
        // Force-refresh ID token to avoid stale/expired tokens after checkout
        const authUser = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser : user;
        if(!authUser) throw new Error('Please sign in again to download the agreement.');
        const token=await authUser.getIdToken(true);
        const headers={Authorization:'Bearer '+token};
        let r=await fetch('/api/shop-agreement-pdf?orderId='+encodeURIComponent(orderId),{headers});
        if(!r.ok){
          r=await fetch('/api/shop-agreement?orderId='+encodeURIComponent(orderId),{headers});
        }
        if(!r.ok){
          const errBody=await r.json().catch(()=>({}));
          const msg = errBody.error || ('Could not generate agreement PDF ('+r.status+')');
          if(r.status===401 || /invalid authentication|authentication required/i.test(msg)){
            throw new Error('Authentication expired. Please refresh the page, sign in again, then download the agreement.');
          }
          throw new Error(msg);
        }
        const blob=await r.blob();
        if(!blob||blob.size<100)throw new Error('Agreement PDF was empty or incomplete');
        const url=URL.createObjectURL(blob);
        const link=document.createElement('a');
        link.href=url;
        link.download='Ovesh-Client-Agreement-'+orderId+'.pdf';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        downloadBtn.textContent='Agreement PDF Downloaded';
        downloadBtn.disabled=false;
      }catch(err){
        downloadBtn.disabled=false;
        downloadBtn.textContent='Download Agreement PDF';
        console.error('Agreement PDF download failed:',err.message);
        alert('Could not download the agreement PDF: '+(err.message||'Please try again or contact support.'));
      }
    };

    cart=[];
    save();
    e.target.reset();
  }catch(err){
    console.error('Shop request submission failed:',err.code,err.message,err);
    const msg=err.code==='permission-denied'
      ? 'Your account is signed in, but this request is not permitted. Please contact the lab.'
      : err.code==='unauthenticated'
      ? 'Your session expired. Please sign in again.'
      : err.code==='unavailable'
      ? 'Service temporarily unavailable. Please try again.'
      : 'Could not submit right now. Please try again.';
    s.textContent=msg;
  }
};
function esc(v){return String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
if(typeof auth!=='undefined'&&auth.onAuthStateChanged)auth.onAuthStateChanged(renderAccount);else renderAccount(null);
load();renderCart();applyServerCountry();
})();