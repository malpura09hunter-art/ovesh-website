const {getAuth}=require('firebase-admin/auth');
const {getDb,getAdminApp}=require('./oveshcloud-alerts.js');
const {requireOwner,jsonError,httpError,b2,safeName,mimeForName}=require('./oveshcloud-client-cloud.js');
const {getSignedUrl}=require('@aws-sdk/s3-request-presigner');
const {PutObjectCommand,HeadObjectCommand,DeleteObjectCommand,ListObjectVersionsCommand,DeleteObjectsCommand}=require('@aws-sdk/client-s3');
const GB=1024*1024*1024,MAX_OWNER_FILE=2*GB;

function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function buildPremiumInvitationUrl(firebaseLink,clientName){
 const generated=new URL(firebaseLink);
 const mode=generated.searchParams.get('mode'),oobCode=generated.searchParams.get('oobCode');
 if(mode!=='resetPassword'||!oobCode)throw httpError(502,'Firebase returned an invalid invitation action link.');
 const url=new URL('https://oveshmalpura.tech/oveshcloud/setup.html');
 url.searchParams.set('mode','invite');
 url.searchParams.set('oobCode',oobCode);
 if(clientName)url.searchParams.set('clientName',String(clientName).slice(0,100));
 return url.toString();
}
async function sendClientAccessEmail({to,name,company,setupLink,kind='welcome',quotaGb=10}){
 const user=String(process.env.ZOHO_USER||'').trim(),pass=String(process.env.ZOHO_APP_PASSWORD||'').trim();
 if(!user||!pass)throw httpError(503,'Transactional email is not configured. Check the existing Zoho SMTP environment variables in Vercel.');
 const safeName=escapeHtml(name||'there'),safeCompany=escapeHtml(company||''),safeLink=escapeHtml(setupLink);
 const reset=kind==='reset';
 const storageGb=Math.max(1,Math.round(Number(quotaGb)||10));
 const subject=reset?'Reset your OV CLOUD password':"You're invited to OV CLOUD";
 const preview=reset?'Use your secure link to reset your OV CLOUD password.':'Your private OV CLOUD workspace is ready. Accept your invitation to get started.';
 const headline=reset?'A fresh start.':'Your workspace awaits.';
 const intro=reset?'We received a request to reset the password for your OV CLOUD account.':'A private workspace has been prepared for you. Accept your invitation to set your password and access your client workspace.';
 const buttonLabel=reset?'Reset password':'Accept invitation';
 const html=[
 '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>',subject,'</title></head>',
 '<body style="margin:0;padding:0;background:#f5f5f3;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif;color:#1d1d1f;-webkit-text-size-adjust:100%">',
 '<div style="display:none;font-size:1px;color:#f5f5f3;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden">',preview,'&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>',
 '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background:#f5f5f3"><tr><td align="center" style="padding:44px 14px">',
 '<table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:560px;background:#ffffff;border:1px solid #e8e8e6;border-radius:4px">',
 '<tr><td style="padding:30px 42px 0">',
 '<div style="font-size:19px;line-height:1.2;font-weight:700;letter-spacing:-.7px;color:#111111">OV CLOUD<span style="font-size:9px;vertical-align:top;margin-left:2px;letter-spacing:0">™</span></div>',
 '<div style="height:1px;background:#ededeb;margin-top:24px;line-height:1px">&nbsp;</div>',
 '</td></tr>',
 '<tr><td style="padding:54px 42px 18px">',
 '<div style="font-size:11px;line-height:1.5;letter-spacing:1.8px;text-transform:uppercase;font-weight:600;color:#777773">',reset?'ACCOUNT SECURITY':'A PRIVATE WORKSPACE, PREPARED FOR YOU','</div>',
 '<div style="font-size:36px;line-height:1.12;letter-spacing:-1.7px;font-weight:650;color:#111111;margin-top:17px">',headline,'</div>',
 '<p style="font-size:16px;line-height:1.75;color:#555550;margin:22px 0 0">Hello ',safeName,',</p>',
 '<p style="font-size:15px;line-height:1.8;color:#555550;margin:10px 0 0">',intro,'</p>',
 !reset?'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;margin-top:27px;background:#f7f7f5;border:1px solid #e9e9e6;border-radius:5px"><tr><td style="padding:18px 20px;width:104px;vertical-align:middle"><div style="font-size:34px;line-height:1;font-weight:650;letter-spacing:-1.8px;color:#111111">'+storageGb+'</div><div style="font-size:10px;line-height:1.4;letter-spacing:1.4px;text-transform:uppercase;color:#777773;margin-top:5px">GB STORAGE</div></td><td style="padding:18px 18px 18px 0;vertical-align:middle"><div style="font-size:13px;line-height:1.5;font-weight:650;color:#222222">Included with your workspace</div><div style="font-size:12px;line-height:1.65;color:#777773;margin-top:3px">Secure cloud storage, provided by Ovesh Malpura Cyber Labs at no extra cost.</div></td></tr></table>':'',
 safeCompany?'<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:25px"><tr><td style="padding:11px 14px;background:#f7f7f5;border:1px solid #ededeb;font-size:12px;line-height:1.5;color:#777773">WORKSPACE <span style="padding-left:9px;color:#222222;font-size:13px;font-weight:600">'+safeCompany+'</span></td></tr></table>':'',
 '<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:30px 0 0"><tr><td align="center" bgcolor="#111111" style="background:#111111;border-radius:4px">',
 '<a href="',safeLink,'" style="display:inline-block;padding:16px 25px;color:#ffffff;text-decoration:none;font-size:14px;line-height:1.2;font-weight:600;letter-spacing:.1px">',buttonLabel,' &nbsp;&rarr;</a>',
 '</td></tr></table>',
 '<p style="font-size:12px;line-height:1.75;color:#777773;margin:22px 0 0">',reset?'If you did not request a password reset, you can ignore this email.':'This invitation is intended for you. If you were not expecting it, you can safely ignore this email.','</p>',
 '<div style="height:1px;background:#ededeb;margin:35px 0 23px;line-height:1px">&nbsp;</div>',
 '<p style="font-size:12px;line-height:1.7;color:#777773;margin:0 0 8px">Having trouble with the button? Use this secure link:</p>',
 '<p style="font-size:11px;line-height:1.7;margin:0"><a href="',safeLink,'" style="color:#555550;text-decoration:underline">Open secure OV CLOUD invitation</a></p>',
 '<p style="font-size:14px;line-height:1.7;color:#555550;margin:34px 0 0">We look forward to working with you.</p>',
 '</td></tr>',
 '<tr><td style="padding:22px 42px 30px;background:#fafaf9;border-top:1px solid #ededeb">',
 '<div style="font-size:12px;line-height:1.7;color:#333333;font-weight:600">OV CLOUD</div>',
 '<div style="font-size:11px;line-height:1.8;color:#888883;margin-top:3px">A private client workspace by Ovesh Malpura Cyber Labs.</div>',
 '<div style="font-size:10px;line-height:1.8;color:#999994;margin-top:14px">For your security, never share this invitation or your password. OV CLOUD will never ask you to send your password by email.</div>',
 '</td></tr></table>',
 '<div style="padding:18px 8px 0;font-size:10px;line-height:1.6;color:#999994;text-align:center">© ',String(new Date().getFullYear()),' Ovesh Malpura Cyber Labs. All rights reserved.</div>',
 '</td></tr></table></body></html>'
 ].join('');
 const textBody='Hello '+(name||'there')+',\n\n'+intro+'\n\n'+(reset?'':'Your OV CLOUD workspace includes '+storageGb+' GB of secure cloud storage, provided by Ovesh Malpura Cyber Labs at no extra cost.\n\n')+(reset?'Reset your OV CLOUD password':'Accept your OV CLOUD invitation')+': '+setupLink+'\n\n'+(reset?'If you did not request this reset, you can ignore this email.':'This invitation is intended for you. If you were not expecting it, you can safely ignore this email.')+'\n\nOV CLOUD — A private client workspace by Ovesh Malpura Cyber Labs.';
 const nodemailer=require('nodemailer');
 const transporter=nodemailer.createTransport({host:String(process.env.ZOHO_SMTP_HOST||'smtp.zoho.in').trim(),port:465,secure:true,auth:{user,pass},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000});
 try{const info=await transporter.sendMail({from:'OV CLOUD <'+user+'>',to,subject,html,text:textBody});const accepted=Array.isArray(info.accepted)?info.accepted.map(x=>String(x).toLowerCase()):[];const rejected=Array.isArray(info.rejected)?info.rejected.map(x=>String(x).toLowerCase()):[];if(!accepted.includes(String(to).trim().toLowerCase())||rejected.includes(String(to).trim().toLowerCase())){console.error('OV CLOUD SMTP did not accept recipient:',JSON.stringify({responseCode:info.responseCode||null,acceptedCount:accepted.length,rejectedCount:rejected.length}));throw httpError(502,'Zoho SMTP did not accept the recipient address. Check the recipient email and Zoho SMTP delivery settings.');}console.log('OV CLOUD SMTP accepted message:',JSON.stringify({messageId:info.messageId||null,responseCode:info.responseCode||null,acceptedCount:accepted.length}));}
 catch(e){console.error('OV CLOUD email delivery failed:',String(e?.code||''),String(e?.responseCode||''),String(e?.message||'').slice(0,300));if(e.statusCode)throw e;throw httpError(502,'Email delivery failed. Check the Zoho mailbox, app password, SMTP host (ZOHO_SMTP_HOST), and verified sender address in Vercel.');}
}
async function deleteQueryInBatches(query,db){
 let removed=0;
 while(true){
  const snap=await query.limit(400).get();
  if(snap.empty)break;
  const batch=db.batch();snap.docs.forEach(doc=>batch.delete(doc.ref));
  await batch.commit();removed+=snap.size;
 }
 return removed;
}
async function permanentlyDeleteClient({uid,expectedEmail,db,auth}){
 const accountRef=db.collection('client_accounts').doc(uid),accountSnap=await accountRef.get();
 if(!accountSnap.exists)throw httpError(404,'Client account not found.');
 const account=accountSnap.data()||{},email=String(account.email||'').trim().toLowerCase();
 if(!email||email!==String(expectedEmail||'').trim().toLowerCase())throw httpError(400,'The confirmation email does not match this client account.');
 const user=await auth.getUser(uid).catch(e=>{if(e.code==='auth/user-not-found')return null;throw e});
 if(user?.email&&String(user.email).trim().toLowerCase()!==email)throw httpError(409,'Firebase account email does not match the client record. Deletion stopped for safety.');
 // Lock the account before touching storage so new sessions and uploads are rejected.
 await accountRef.update({status:'deleting',deletionStartedAt:new Date(),deletionStartedBy:'OVESH_OWNER',updatedAt:new Date()});
 if(user){await auth.updateUser(uid,{disabled:true});await auth.revokeRefreshTokens(uid);}
 const {bucket,s3}=b2(),prefix='client-cloud/'+uid+'/';
 let keyMarker,versionMarker,deletedObjects=0;
 while(true){
  const page=await s3.send(new ListObjectVersionsCommand({Bucket:bucket,Prefix:prefix,KeyMarker:keyMarker,VersionIdMarker:versionMarker,MaxKeys:1000}));
  const entries=[...(page.Versions||[]),...(page.DeleteMarkers||[])].filter(x=>x.Key&&x.VersionId);
  for(let i=0;i<entries.length;i+=1000){
   const result=await s3.send(new DeleteObjectsCommand({Bucket:bucket,Delete:{Objects:entries.slice(i,i+1000).map(x=>({Key:x.Key,VersionId:x.VersionId})),Quiet:true}}));
   if(result.Errors?.length)throw httpError(502,'Backblaze could not delete every stored file version. The client remains disabled and marked for deletion; retry after checking the reported storage errors.');
   deletedObjects+=entries.slice(i,i+1000).length;
  }
  if(!page.IsTruncated)break;
  keyMarker=page.NextKeyMarker;versionMarker=page.NextVersionIdMarker;
  if(!keyMarker)throw httpError(502,'Backblaze returned an incomplete pagination marker. Deletion stopped safely.');
 }
 // Remove global records that reference this client.
 const reservationsRemoved=await deleteQueryInBatches(db.collection('client_upload_reservations').where('uid','==',uid),db);
 const sharesRemoved=await deleteQueryInBatches(db.collection('oveshCloudClientShares').where('uid','==',uid),db);
 // Remove the client from shared meeting rosters and end rooms hosted by this account.
 let meetingsUpdated=0;
 while(true){
  const meetings=await db.collection('oveshCloudMeetings').where('memberUids','array-contains',uid).limit(400).get();
  if(meetings.empty)break;
  const batch=db.batch();
  for(const doc of meetings.docs){
   const m=doc.data()||{},memberUids=(m.memberUids||[]).filter(x=>x!==uid),members=(m.members||[]).filter(x=>x.uid!==uid);
   const patch={memberUids,members,updatedAt:new Date()};
   if(m.hostUid===uid){patch.status='ended';patch.endedAt=new Date();patch.endedBy='CLIENT_ACCOUNT_DELETION';patch.guestAccess=false;patch.guestTokenHash=null;}
   batch.update(doc.ref,patch);
  }
  await batch.commit();meetingsUpdated+=meetings.size;
 }
 // Remove the Firebase identity while the deletion marker still exists, so a Firestore cleanup failure can be safely retried.
 if(user)await auth.deleteUser(uid);
 // Recursively remove the client document and all of its subcollections (files, notifications, audit, and future nested client data).
 if(typeof db.recursiveDelete==='function')await db.recursiveDelete(accountRef);
 else{
  for(const sub of await accountRef.listCollections()){
   await deleteCollectionRecursively(sub,db);
  }
  await accountRef.delete();
 }
 return {deletedObjects,reservationsRemoved,sharesRemoved,meetingsUpdated};
}
async function deleteCollectionRecursively(collection,db){
 while(true){
  const snap=await collection.limit(300).get();if(snap.empty)break;
  for(const doc of snap.docs){
   for(const sub of await doc.ref.listCollections())await deleteCollectionRecursively(sub,db);
  }
  const batch=db.batch();snap.docs.forEach(doc=>batch.delete(doc.ref));await batch.commit();
 }
}
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store, private');
 try{
  requireOwner(req);
  if(!['GET','POST','PATCH'].includes(req.method))return res.status(405).json({ok:false,error:'Method not allowed.'});
  const db=getDb(),auth=getAuth(getAdminApp()),body=req.body||{};
  if(req.method==='GET'){
   const [snap,requestSnap]=await Promise.all([db.collection('client_accounts').orderBy('createdAt','desc').limit(500).get(),db.collection('oveshCloudAccessRequests').orderBy('createdAt','desc').limit(100).get()]);
   const clients=snap.docs.map(d=>{const x=d.data()||{};return{uid:d.id,name:x.name||'',email:x.email||'',company:x.company||'',status:x.status||'pending',quotaBytes:Number(x.quotaBytes||10737418240),usedBytes:Number(x.usedBytes||0),reservedBytes:Number(x.reservedBytes||0),createdAt:x.createdAt?.toDate?x.createdAt.toDate().toISOString():x.createdAt||null,loginMethods:Array.isArray(x.loginMethods)?x.loginMethods:['password'],mustChangePassword:x.mustChangePassword===true}});
   const accessRequests=requestSnap.docs.map(d=>{const x=d.data()||{};return{id:d.id,name:x.name||'',email:x.email||'',status:x.status||'pending',createdAt:x.createdAt?.toDate?x.createdAt.toDate().toISOString():x.createdAt||null}});
   return res.status(200).json({ok:true,clients,accessRequests});
  }
  const action=String(body.action||'');
  if(req.method==='POST'&&action==='delete-client'){
   const uid=String(body.uid||''),confirmEmail=String(body.confirmEmail||'').trim().toLowerCase();
   if(!/^[A-Za-z0-9_-]{10,150}$/.test(uid))throw httpError(400,'Invalid client account.');
   if(!confirmEmail||confirmEmail.length>254)throw httpError(400,'Type the client email to confirm permanent deletion.');
   const result=await permanentlyDeleteClient({uid,expectedEmail:confirmEmail,db,auth});
   return res.status(200).json({ok:true,deleted:true,...result,message:'Client account, Firebase identity, private Backblaze files and associated records were permanently deleted.'});
  }
  if(req.method==='POST'&&action==='prepare-owner-upload'){
   const uid=String(body.uid||''),name=safeName(body.name),size=Number(body.size),contentType=String(body.contentType||mimeForName(name)).slice(0,160);
   if(!/^[A-Za-z0-9_-]{10,150}$/.test(uid))throw httpError(400,'Invalid client account.');
   if(!name||!Number.isSafeInteger(size)||size<1||size>MAX_OWNER_FILE)throw httpError(400,'File size must be between 1 byte and 2 GB.');
   const accountRef=db.collection('client_accounts').doc(uid),accountSnap=await accountRef.get();
   if(!accountSnap.exists)throw httpError(404,'Client account not found.');
   if((accountSnap.data()||{}).status!=='active')throw httpError(403,'This client account is not active.');
   const reservationId=require('crypto').randomUUID(),reservationRef=db.collection('client_upload_reservations').doc(reservationId),quota=Number(accountSnap.data().quotaBytes||10*GB);
   await db.runTransaction(async tx=>{const snap=await tx.get(accountRef);if(!snap.exists||snap.data().status!=='active')throw httpError(403,'Client account is not active.');const x=snap.data(),used=Number(x.usedBytes||0),reserved=Number(x.reservedBytes||0),q=Number(x.quotaBytes||quota);if(used+reserved+size>q)throw httpError(413,'This upload exceeds the client storage quota.');tx.update(accountRef,{reservedBytes:reserved+size,updatedAt:new Date()});tx.create(reservationRef,{uid,name,size,contentType,status:'pending',createdAt:new Date(),expiresAt:Date.now()+15*60*1000,uploadedBy:'OVESH_OWNER'})});
   const objectKey='client-cloud/'+uid+'/'+require('crypto').randomUUID()+'-'+name,{bucket,s3}=b2(),command=new PutObjectCommand({Bucket:bucket,Key:objectKey,ContentType:contentType,Metadata:{'client-uid':uid,'reservation-id':reservationId,'uploaded-by':'ovesh-owner'}});
   const uploadUrl=await getSignedUrl(s3,command,{expiresIn:900});await reservationRef.update({objectKey});
   return res.status(200).json({ok:true,uploadUrl,reservationId,contentType,expiresIn:900});
  }
  if(req.method==='POST'&&action==='complete-owner-upload'){
   const uid=String(body.uid||''),id=String(body.reservationId||'');
   if(!/^[A-Za-z0-9_-]{10,150}$/.test(uid)||!/^[a-f0-9-]{36}$/i.test(id))throw httpError(400,'Invalid client or upload reservation.');
   const accountRef=db.collection('client_accounts').doc(uid),rr=db.collection('client_upload_reservations').doc(id),rs=await rr.get();
   if(!rs.exists||rs.data().uid!==uid||rs.data().uploadedBy!=='OVESH_OWNER')throw httpError(404,'Owner upload reservation not found.');
   const r=rs.data();if(r.status!=='pending'||Number(r.expiresAt||0)<Date.now())throw httpError(409,'This upload reservation has expired or was already processed.');
   const {bucket,s3}=b2();let head;
   try{head=await s3.send(new HeadObjectCommand({Bucket:bucket,Key:r.objectKey}))}catch{throw httpError(409,'Backblaze has not confirmed the uploaded file yet. Please retry completion.')}
   if(Number(head.ContentLength)!==Number(r.size))throw httpError(400,'Uploaded file size does not match the reservation.');
   const fileId=id,fileRef=accountRef.collection('files').doc(fileId),accountSnap=await accountRef.get();if(!accountSnap.exists)throw httpError(404,'Client account not found.');
   await db.runTransaction(async tx=>{const [ar,rrs,fs]=await Promise.all([tx.get(accountRef),tx.get(rr),tx.get(fileRef)]);if(!rrs.exists||rrs.data().status!=='pending'||fs.exists)throw httpError(409,'Upload reservation has already been processed.');const x=ar.data()||{},used=Number(x.usedBytes||0),reserved=Number(x.reservedBytes||0),quota=Number(x.quotaBytes||10*GB);if(used+Number(head.ContentLength||0)>quota)throw httpError(413,'Client storage quota was exceeded.');tx.update(accountRef,{usedBytes:used+Number(head.ContentLength||0),reservedBytes:Math.max(0,reserved-Number(r.size||0)),updatedAt:new Date()});tx.create(fileRef,{id:fileId,name:r.name,objectKey:r.objectKey,size:Number(head.ContentLength||0),contentType:r.contentType,createdAt:new Date(),uploadedBy:'OVESH_OWNER'});tx.update(rr,{status:'complete',finishedAt:new Date()})});
   const batch=db.batch(),note=accountRef.collection('notifications').doc(),audit=accountRef.collection('audit').doc();batch.set(note,{title:'New file shared with you',message:'OVESH CLOUD has shared “'+r.name+'” with you. It is now available in My Files.',type:'share',fileId,read:false,createdAt:new Date(),createdBy:'OVESH_OWNER'});batch.set(audit,{event:'owner_shared_file',fileId,name:r.name,size:Number(head.ContentLength||0),actor:'OVESH_OWNER',createdAt:new Date()});await batch.commit();
   return res.status(200).json({ok:true,file:{id:fileId,name:r.name,size:Number(head.ContentLength||0)},notificationSent:true});
  }
  if(req.method==='POST'&&action==='notify'){
   const uid=String(body.uid||''),title=String(body.title||'').trim().slice(0,100),message=String(body.message||'').trim().slice(0,600),type=['deliverable','share','project','info'].includes(body.type)?body.type:'info',fileId=String(body.fileId||'').slice(0,150);
   if(!/^[A-Za-z0-9_-]{10,150}$/.test(uid))throw httpError(400,'Invalid client account.');
   if(title.length<2||message.length<3)throw httpError(400,'Enter a notification title and message.');
   const ref=db.collection('client_accounts').doc(uid),snap=await ref.get();if(!snap.exists)throw httpError(404,'Client account not found.');
   const created=await ref.collection('notifications').add({title,message,type,fileId:fileId||null,read:false,createdAt:new Date(),createdBy:'OVESH_OWNER'});
   await ref.collection('audit').add({event:'client_notification_sent',notificationId:created.id,title,actor:'OVESH_OWNER',createdAt:new Date()});
   return res.status(201).json({ok:true,notificationId:created.id,message:'Client notification sent.'});
  }
  if(req.method==='POST'&&action==='files'){
   const uid=String(body.uid||'');if(!/^[A-Za-z0-9_-]{10,150}$/.test(uid))throw httpError(400,'Invalid client account.');
   const ref=db.collection('client_accounts').doc(uid),snap=await ref.get();if(!snap.exists)throw httpError(404,'Client account not found.');
   const fs=await ref.collection('files').orderBy('createdAt','desc').limit(500).get();
   return res.status(200).json({ok:true,files:fs.docs.map(d=>{const f=d.data()||{};return{id:d.id,name:f.name||'File',size:Number(f.size||0),contentType:f.contentType||'',createdAt:f.createdAt?.toDate?f.createdAt.toDate().toISOString():f.createdAt||null}})});
  }
  if(req.method==='POST'&&action==='create'){
   const name=String(body.name||'').trim().slice(0,120),email=String(body.email||'').trim().toLowerCase(),company=String(body.company||'').trim().slice(0,160),quotaGb=Number(body.quotaGb||10);
   if(name.length<2||!/^\S+@\S+\.\S+$/.test(email))throw httpError(400,'Enter a client name and valid email address.');
   if(!Number.isFinite(quotaGb)||quotaGb<1||quotaGb>1000)throw httpError(400,'Storage quota must be between 1 and 1000 GB.');
   try{await auth.getUserByEmail(email);throw httpError(409,'A Firebase account with this email already exists. Use the existing account or reset its access.')}catch(e){if(e.statusCode)throw e;if(e.code!=='auth/user-not-found')throw e}
   const user=await auth.createUser({email,displayName:name,emailVerified:false,disabled:false});
   const quotaBytes=Math.round(quotaGb*1024*1024*1024);
   try{
    await db.collection('client_accounts').doc(user.uid).create({uid:user.uid,name,email,company,status:'active',quotaBytes,usedBytes:0,reservedBytes:0,loginMethods:['password'],mustChangePassword:true,createdAt:new Date(),updatedAt:new Date(),createdBy:'OVESH_OWNER',storagePrefix:'client-cloud/'+user.uid+'/'});
   }catch(e){await auth.deleteUser(user.uid).catch(()=>{});throw e}
   let setupLink;try{const firebaseSetupLink=await auth.generatePasswordResetLink(email,{url:'https://oveshmalpura.tech/client-login.html',handleCodeInApp:false});setupLink=buildPremiumInvitationUrl(firebaseSetupLink,name);}catch(e){await db.collection('client_accounts').doc(user.uid).delete().catch(()=>{});await auth.deleteUser(user.uid).catch(()=>{});console.error('OVESH CLOUD setup-link generation failed:',String(e?.code||''),String(e?.message||'').slice(0,300));throw httpError(502,'Firebase could not generate the setup link. Check Firebase Authentication email/password provider and authorized domains for oveshmalpura.tech.');}
   try{await sendClientAccessEmail({to:email,name,company,setupLink,kind:'welcome',quotaGb});}catch(e){await db.collection('client_accounts').doc(user.uid).delete().catch(()=>{});await auth.deleteUser(user.uid).catch(()=>{});throw e;}
   return res.status(201).json({ok:true,client:{uid:user.uid,name,email,company,status:'active',quotaBytes,usedBytes:0,reservedBytes:0,mustChangePassword:true},emailSent:true,message:'Client account created and the secure setup email was sent.'});
  }
  if(req.method==='PATCH'&&action==='access-request-status'){
   const id=String(body.id||''),status=body.status==='approved'?'approved':body.status==='rejected'?'rejected':null;
   if(!/^[A-Za-z0-9_-]{10,150}$/.test(id)||!status)throw httpError(400,'Invalid access request update.');
   const ref=db.collection('oveshCloudAccessRequests').doc(id),snap=await ref.get();
   if(!snap.exists)throw httpError(404,'Access request not found.');
   if((snap.data()||{}).status!=='pending')throw httpError(409,'This request has already been reviewed.');
   await ref.update({status,reviewedAt:new Date(),reviewedBy:'OVESH_OWNER'});
   return res.status(200).json({ok:true,status});
  }
  if(req.method==='PATCH'&&action==='status'){
   const uid=String(body.uid||'');if(!/^[A-Za-z0-9_-]{10,150}$/.test(uid))throw httpError(400,'Invalid client account.');
   const status=body.status==='active'?'active':body.status==='suspended'?'suspended':null;if(!status)throw httpError(400,'Status must be active or suspended.');
   const ref=db.collection('client_accounts').doc(uid),snap=await ref.get();if(!snap.exists)throw httpError(404,'Client account not found.');
   await ref.update({status,updatedAt:new Date(),updatedBy:'OVESH_OWNER'});
   await auth.updateUser(uid,{disabled:status!=='active'}).catch(async e=>{if(e.code!=='auth/user-not-found')throw e});
   await ref.collection('audit').add({event:'account_'+status,actor:'OVESH_OWNER',createdAt:new Date()});
   return res.status(200).json({ok:true,status});
  }
  if(req.method==='POST'&&action==='reset'){
   const uid=String(body.uid||'');if(!/^[A-Za-z0-9_-]{10,150}$/.test(uid))throw httpError(400,'Invalid client account.');
   const snap=await db.collection('client_accounts').doc(uid).get();if(!snap.exists)throw httpError(404,'Client account not found.');
   const user=await auth.getUser(uid);if(!user.email)throw httpError(400,'This client account does not have an email address.');
   let setupLink;try{setupLink=await auth.generatePasswordResetLink(user.email,{url:'https://oveshmalpura.tech/client-login.html',handleCodeInApp:false});}catch(e){console.error('OVESH CLOUD reset-link generation failed:',String(e?.code||''),String(e?.message||'').slice(0,300));throw httpError(502,'Firebase could not generate the password-reset link. Check Firebase Authentication email/password provider and authorized domains for oveshmalpura.tech.');}
   await sendClientAccessEmail({to:user.email,name:snap.data().name||user.displayName||'',company:snap.data().company||'',setupLink,kind:'reset'});
   await snap.ref.update({passwordResetRequestedAt:new Date(),updatedAt:new Date()});
   return res.status(200).json({ok:true,email:user.email,emailSent:true,message:'A password-reset email was sent to the client.'});
  }
  throw httpError(400,'Unknown client management action.');
 }catch(e){return jsonError(res,e)}
};