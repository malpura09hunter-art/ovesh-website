const admin=require('firebase-admin');
const nodemailer=require('nodemailer');
const {getAdminDb,buildAgreementPdf}=require('./shop-agreement');
const LINKEDIN_URL='https://www.linkedin.com/in/ovesh-malpura/';
const OWNER_EMAIL='team.oveshmalpuracyberlabs@protonmail.com';
let transporter;
function getTransporter(){
  if(!transporter){
    const port=Number(process.env.ZOHO_SMTP_PORT||465);
    const secure=process.env.ZOHO_SMTP_SECURE!==undefined?String(process.env.ZOHO_SMTP_SECURE)!=='false':port===465;
    transporter=nodemailer.createTransport({
      host:String(process.env.ZOHO_SMTP_HOST||'smtp.zoho.in').trim(),
      port,
      secure,
      auth:{user:String(process.env.ZOHO_USER||'').trim(),pass:String(process.env.ZOHO_APP_PASSWORD||'').trim()},
      connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000
    });
  }
  return transporter;
}
async function sendVerifiedMail(transport,mailOptions){
  const RETRYABLE=new Set(['ETIMEDOUT','ECONNECTION','ESOCKET','ECONNRESET','EDNS']);
  let info;
  try{info=await transport.sendMail(mailOptions);}
  catch(err){if(RETRYABLE.has(err.code)){info=await transport.sendMail(mailOptions);}else throw err;}
  const accepted=Array.isArray(info?.accepted)?info.accepted:[];
  const rejected=Array.isArray(info?.rejected)?info.rejected:[];
  if(!accepted.length||rejected.length){throw Object.assign(new Error('Email provider rejected recipient'),{code:'SMTP_REJECTED'});}
  return info;
}
function esc(v){return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function money(n,currency){
  const locales={INR:'en-IN',USD:'en-US',GBP:'en-GB',CAD:'en-CA',AUD:'en-AU'};
  const cur=['INR','USD','GBP','CAD','AUD'].includes(currency)?currency:'INR';
  return new Intl.NumberFormat(locales[cur],{style:'currency',currency:cur,maximumFractionDigits:0}).format(Number(n||0));
}
async function authenticate(req){
  const header=String(req.headers.authorization||'');
  if(!header.startsWith('Bearer ')) throw Object.assign(new Error('Missing authentication'),{statusCode:401});
  const token=header.slice(7).trim();
  if(!token) throw Object.assign(new Error('Missing authentication'),{statusCode:401});
  try{
    getAdminDb();
    const decoded=await admin.auth().verifyIdToken(token);
    return {localId:decoded.uid,email:decoded.email||''};
  }catch(e){
    const msg=String(e.message||'');
    if(/credentials are not configured|Invalid Firebase service account|FIREBASE_/i.test(msg)){
      throw Object.assign(new Error('Server authentication is not configured'),{statusCode:503});
    }
    throw Object.assign(new Error('Invalid authentication'),{statusCode:401});
  }
}
module.exports=async(req,res)=>{
  if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
  let requestRef=null;
  try{
    const user=await authenticate(req);
    const {orderId,fullName,items,total,currency,requirements,phone,country,agreementVersion,agreementAcceptedAt,contactEmail:bodyContactEmail,accountEmail:bodyAccountEmail,email:bodyEmail}=req.body||{};
    if(!/^SHOP-\d{8}$/.test(String(orderId||''))||!Array.isArray(items)||items.length<1||items.length>20) return res.status(400).json({error:'Invalid request details'});
    const accountEmail=String(user.email||bodyAccountEmail||'').trim().toLowerCase();
    if(!accountEmail||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accountEmail)) return res.status(400).json({error:'Signed-in account has no valid email'});
    // Optional distinct checkout/contact email entered by the customer
    const rawContact=String(bodyContactEmail||bodyEmail||'').trim().toLowerCase();
    const contactEmail=(rawContact&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawContact))?rawContact:accountEmail;
    // Accept current and previous agreement versions
    if(!['1.0','1.1'].includes(String(agreementVersion||''))) return res.status(400).json({error:'Agreement acceptance required'});
    const safeItems=items.map(x=>({name:String(x.name||'').slice(0,160),qty:Math.max(1,Math.min(99,Number(x.qty)||1)),price:Math.max(0,Number(x.price)||0),currency:String(x.currency||currency||'INR')})).filter(x=>x.name);
    if(!safeItems.length) return res.status(400).json({error:'No valid items'});

    const db=getAdminDb();
    const snap=await db.collection('service_requests').where('orderId','==',String(orderId)).limit(1).get();
    if(snap.empty) return res.status(404).json({error:'Saved service request was not found'});
    requestRef=snap.docs[0].ref;
    const saved=snap.docs[0].data()||{};
    if(String(saved.uid||saved.userId||'')!==String(user.localId)) return res.status(403).json({error:'Not permitted'});

    const zohoUser=String(process.env.ZOHO_USER||'').trim();
    const zohoAppPassword=String(process.env.ZOHO_APP_PASSWORD||'').trim();
    if(!zohoUser||!zohoAppPassword) throw Object.assign(new Error('Zoho SMTP is not configured'),{code:'EMAIL_NOT_CONFIGURED'});
    const transport=getTransporter();
    const siteUrl=(process.env.SITE_URL||'https://oveshmalpura.tech').replace(/\/$/,'');
    const ownerEmail=String(process.env.SHOP_ENQUIRY_TO||OWNER_EMAIL).trim();
    const safeName=String(fullName||saved.fullName||'there').slice(0,120);
    const safePhone=String(phone||saved.phone||'').slice(0,50);
    const countryCodes={IN:'India',US:'United States',GB:'United Kingdom',CA:'Canada',AU:'Australia',OTHER:'Other countries'};
    const countryCode=String(country||saved.country||'').slice(0,20);
    const safeCountry=countryCodes[countryCode]||countryCode||'Not provided';
    const safeRequirements=String(requirements||saved.projectDescription||'').slice(0,6000);
    const serviceText=safeItems.map(x=>x.name+' × '+x.qty).join(', ');
    const rows=safeItems.map(x=>'<tr><td style="padding:9px 0;border-bottom:1px solid #e8e8e8">'+esc(x.name)+' × '+esc(x.qty)+'</td><td style="padding:9px 0;border-bottom:1px solid #e8e8e8;text-align:right">'+money(x.price*x.qty,x.currency)+'</td></tr>').join('');
    const greeting=esc(safeName);
    const totalCurrency=String(currency||safeItems[0].currency||'INR');
    const pdf=await buildAgreementPdf({orderId,fullName:safeName,items:safeItems,total:Number(total||0),currency:totalCurrency,acceptedAt:agreementAcceptedAt});

    let customerWelcomeEmailSent=saved.customerWelcomeEmailStatus==='SENT';
    let ownerNotificationEmailSent=saved.ownerNotificationEmailStatus==='SENT';
    let customerEmailError=null,ownerEmailError=null;
    const customerHtml='<div style="background:#f5f6f8;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#17191d"><div style="max-width:600px;margin:auto;background:#fff;border:1px solid #e7e9ed;border-radius:14px;padding:32px"><p style="font-size:12px;letter-spacing:2px;font-weight:700;color:#53606e">OVESH MALPURA CYBER LABS™</p><h1 style="font-size:26px;margin:12px 0">Welcome, '+greeting+'!</h1><p style="line-height:1.7;color:#424955">Thank you for choosing to explore our services. We have successfully received your project enquiry and our team will review your requirements.</p><div style="background:#f6f7f9;border-radius:10px;padding:18px;margin:22px 0"><p style="margin:0 0 6px;color:#697381;font-size:11px;letter-spacing:1px">YOUR ENQUIRY REFERENCE</p><strong style="font-size:18px">'+esc(orderId)+'</strong><table style="width:100%;border-collapse:collapse;margin-top:14px">'+rows+'</table><p style="margin:14px 0 0;padding-top:12px;border-top:1px solid #e2e5e9"><strong>Estimated total: '+money(total,totalCurrency)+'</strong></p></div><h2 style="font-size:17px">What happens next?</h2><p style="line-height:1.7;color:#424955">We will review the project scope, complexity, features, integrations and timeline. We will then contact you with the next steps and a tailored quotation. Your displayed Shop price is an estimate; the final quotation may be lower or higher after review.</p><p style="line-height:1.7;color:#424955">Need an earlier response? Connect directly with Ovesh on LinkedIn, our preferred contact method.</p><p style="margin:24px 0"><a href="'+LINKEDIN_URL+'" style="display:inline-block;background:#0a66c2;color:#fff;text-decoration:none;font-weight:700;padding:13px 20px;border-radius:8px">Contact Ovesh on LinkedIn</a></p><p style="font-size:14px;color:#424955">You can also reply to this email or write to <a href="mailto:'+esc(ownerEmail)+'">'+esc(ownerEmail)+'</a>.</p><p style="margin-top:26px"><a href="'+siteUrl+'/dashboard.html" style="color:#0a66c2">Open your Client Portal</a> · <a href="'+siteUrl+'/sign-agreement.html?orderId='+encodeURIComponent(orderId)+'" style="color:#0a66c2">Review and sign agreement</a></p><p style="font-size:12px;color:#7a8490;line-height:1.6;margin-top:28px">This is an enquiry confirmation, not a payment receipt or project acceptance. Final pricing and delivery terms will be confirmed in your quotation.</p><p style="margin-top:24px">Best regards,<br><strong>OVESH MALPURA CYBER LABS™</strong><br>Build. Secure. Scale.</p></div></div>';
    const customerText='Welcome, '+safeName+'!\n\nThank you for your enquiry. We received request '+orderId+' for: '+serviceText+'.\nEstimated total: '+money(total,totalCurrency)+'.\n\nWe will review your requirements and send a tailored quotation. Final pricing may be lower or higher than the displayed estimate.\n\nNeed an earlier response? Contact Ovesh on LinkedIn: '+LINKEDIN_URL+'\nEmail: '+ownerEmail+'\n\nBest regards,\nOVESH MALPURA CYBER LABS™';
    if(!customerWelcomeEmailSent){
      // Send to authenticated account email and distinct contact email (deduplicated)
      const recipientSet=new Set([accountEmail]);
      if(contactEmail) recipientSet.add(contactEmail);
      const customerRecipients=Array.from(recipientSet);
      try{
        const info=await sendVerifiedMail(transport,{from:'"Ovesh Malpura Cyber Labs" <'+zohoUser+'>',to:customerRecipients.join(', '),replyTo:ownerEmail,subject:'Welcome to OVESH MALPURA CYBER LABS™ — Enquiry '+orderId,text:customerText,html:customerHtml,attachments:[{filename:'Ovesh-Client-Agreement-'+orderId+'.pdf',content:pdf,contentType:'application/pdf'}],headers:{'X-Ovesh-Request-ID':String(orderId)}});
        customerWelcomeEmailSent=true;
        await requestRef.update({customerWelcomeEmailStatus:'SENT',customerWelcomeEmailSentAt:new Date(),customerWelcomeEmailId:String(info.messageId||''),customerWelcomeEmailError:null,customerWelcomeEmailTo:customerRecipients,confirmationEmailStatus:'SENT',confirmationEmailSentAt:new Date(),confirmationEmailProvider:'zoho-smtp',contactEmail:contactEmail,accountEmail:accountEmail});
      }catch(mailError){
        customerEmailError=String(mailError.code||mailError.message).slice(0,500);
        await requestRef.update({customerWelcomeEmailStatus:'FAILED',customerWelcomeEmailFailedAt:new Date(),customerWelcomeEmailError:customerEmailError,confirmationEmailStatus:'FAILED',customerWelcomeEmailTo:customerRecipients});
        console.error('SHOP CUSTOMER WELCOME EMAIL FAILED:',customerEmailError);
      }
    }

    if(!ownerNotificationEmailSent){
      const ownerRows=safeItems.map(x=>'<tr><td style="padding:8px;border-bottom:1px solid #e5e7eb">'+esc(x.name)+'</td><td style="padding:8px;border-bottom:1px solid #e5e7eb">'+esc(x.qty)+'</td><td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right">'+money(x.price*x.qty,x.currency)+'</td></tr>').join('');
      const ownerHtml='<div style="font-family:Arial,sans-serif;color:#20242a;max-width:720px"><h2>New Shop Service Enquiry</h2><p><strong>Reference:</strong> '+esc(orderId)+'</p><p><strong>Customer:</strong> '+esc(safeName)+'<br><strong>Email:</strong> '+esc(accountEmail)+'<br><strong>Phone:</strong> '+(safePhone?esc(safePhone):'Not provided')+'<br><strong>Country code:</strong> '+esc(safeCountry)+'</p><h3>Selected services</h3><table style="width:100%;border-collapse:collapse"><thead><tr><th align="left">Service</th><th align="left">Qty</th><th align="right">Estimate</th></tr></thead><tbody>'+ownerRows+'</tbody></table><p><strong>Estimated total:</strong> '+money(total,totalCurrency)+' ('+esc(totalCurrency)+')</p><h3>Project requirements</h3><p style="white-space:pre-wrap">'+esc(safeRequirements||'No additional requirements provided.')+'</p><p><strong>Agreement:</strong> Version 1.0 accepted at '+esc(agreementAcceptedAt||'')+'</p><p><a href="mailto:'+encodeURIComponent(accountEmail)+'">Reply to customer</a> · <a href="'+LINKEDIN_URL+'">Open Ovesh LinkedIn</a> · <a href="'+siteUrl+'/admin/admin-dashboard.html">Open Admin Dashboard</a></p></div>';
      const ownerText='New Shop enquiry\nReference: '+orderId+'\nCustomer: '+safeName+'\nEmail: '+accountEmail+'\nPhone: '+(safePhone||'Not provided')+'\nCountry: '+safeCountry+'\nServices: '+serviceText+'\nEstimated total: '+money(total,totalCurrency)+'\n\nRequirements:\n'+(safeRequirements||'Not provided')+'\n\nLinkedIn: '+LINKEDIN_URL;
      try{
        const info=await sendVerifiedMail(transport,{from:'"OVESH MALPURA CYBER LABS — Shop" <'+zohoUser+'>',to:ownerEmail,replyTo:accountEmail,subject:'New Shop Enquiry — '+safeName+' — '+orderId,text:ownerText,html:ownerHtml,headers:{'X-Ovesh-Request-ID':String(orderId)}});
        ownerNotificationEmailSent=true;
        await requestRef.update({ownerNotificationEmailStatus:'SENT',ownerNotificationEmailSentAt:new Date(),ownerNotificationEmailId:String(info.messageId||''),ownerNotificationEmailError:null,ownerNotificationEmailTo:ownerEmail});
      }catch(mailError){
        ownerEmailError=String(mailError.code||mailError.message).slice(0,500);
        await requestRef.update({ownerNotificationEmailStatus:'FAILED',ownerNotificationEmailFailedAt:new Date(),ownerNotificationEmailError:ownerEmailError,ownerNotificationEmailTo:ownerEmail});
        console.error('SHOP OWNER NOTIFICATION EMAIL FAILED:',ownerEmailError);
      }
    }
    if(!customerWelcomeEmailSent&&!ownerNotificationEmailSent){
      return res.status(502).json({ok:false,customerWelcomeEmailSent:false,ownerNotificationEmailSent:false,error:customerEmailError||ownerEmailError||'Email delivery failed',linkedinUrl:LINKEDIN_URL});
    }
    return res.status(200).json({ok:true,customerWelcomeEmailSent,ownerNotificationEmailSent,customerEmailError,ownerEmailError,linkedinUrl:LINKEDIN_URL});
  }catch(err){
    console.error('SHOP EMAIL WORKFLOW FAILED:',err.code||err.message);
    if(requestRef){try{await requestRef.update({shopEmailWorkflowError:String(err.code||err.message).slice(0,500),shopEmailWorkflowFailedAt:new Date()});}catch(_){}}
    return res.status(err.statusCode||500).json({error:err.statusCode===401?'Authentication required':err.code==='EMAIL_NOT_CONFIGURED'?'Email service is not configured':err.code==='EAUTH'?'Zoho Mail authentication failed — check the Zoho App Password':err.code==='ECONNECTION'||err.code==='ETIMEDOUT'?'Could not connect to Zoho Mail SMTP':'Could not complete Shop email notifications'});
  }
};
