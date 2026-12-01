const crypto=require('crypto');
const {getSignedUrl}=require('@aws-sdk/s3-request-presigner');
const {requireClient,requireOwner,b2,safeName,mimeForName,jsonError,httpError}=require('../lib/oveshcloud-client-cloud.js');
const {getDb}=require('../lib/oveshcloud-alerts.js');
const {PutObjectCommand,GetObjectCommand,DeleteObjectCommand,HeadObjectCommand}=require('@aws-sdk/client-s3');
const clientAdminHandler=require('../lib/oveshcloud-client-admin-handler.js');
const GB=1024*1024*1024,MAX_FILE=2*GB;
const validFileId=id=>/^[A-Za-z0-9_-]{1,150}$/.test(String(id||''));

function b64url(value){return Buffer.from(value).toString('base64url')}
function normalizeLiveKitUrl(value){
 const raw=String(value||'').trim();
 if(!raw)throw httpError(503,'LIVEKIT_URL is empty. Add the LiveKit project WebSocket URL in Vercel Production.');
 let url;
 try{url=new URL(raw)}catch{throw httpError(503,'LIVEKIT_URL is invalid. Use the wss:// URL shown in your LiveKit project settings.')}
 if(url.protocol==='wss:')url.protocol='https:';
 else if(url.protocol==='ws:')url.protocol='http:';
 else if(url.protocol!=='https:'&&url.protocol!=='http:')throw httpError(503,'LIVEKIT_URL must use wss:// (or https://).');
 const serverUrl=url.origin;
 const websocketUrl=(url.protocol==='https:'?'wss:':'ws:')+'//'+url.host;
 return {serverUrl,websocketUrl};
}
async function validateLiveKitCredentials(serverUrl,apiKey,secret,roomName){
 const {RoomServiceClient}=require('livekit-server-sdk');
 const service=new RoomServiceClient(serverUrl,apiKey,secret);
 try{await service.listRooms([roomName]);}
 catch(error){
  const status=Number(error?.status||error?.statusCode||error?.response?.status||0);
  console.error('OV CLOUD LiveKit credential check failed:',JSON.stringify({status,code:String(error?.code||''),message:String(error?.message||'').slice(0,180)}));
  if(status===401||/unauthori[sz]ed|invalid (api )?key|invalid token/i.test(String(error?.message||'')))throw httpError(503,'LiveKit rejected the API key/secret for this server URL. In LiveKit Cloud, copy the WebSocket URL, API Key and matching API Secret from the same project, update all three Vercel Production variables, then redeploy.');
  throw httpError(503,'Could not verify the LiveKit server connection. Check that LIVEKIT_URL is the correct project URL and that the LiveKit service is reachable.');
 }
}
async function meetingJwt(apiKey,secret,identity,name,roomName){
 const {AccessToken}=require('livekit-server-sdk');
 const token=new AccessToken(apiKey,secret,{
  identity:String(identity),
  name:String(name||identity),
  ttl:'1h'
 });
 token.addGrant({
  roomJoin:true,
  room:String(roomName),
  canPublish:true,
  canSubscribe:true,
  canPublishData:true
 });
 return await token.toJwt();
}
async function meetingHandler(req,res,action){
 if(req.method!=='POST')throw httpError(405,'Meeting requests must use POST.');
 let actor,owner=false,guest=false,db;
 const guestToken=String(req.body?.guestToken||'');
 if(action==='meeting-token'&&guestToken){db=getDb();guest=true;actor={uid:'guest-'+crypto.randomUUID(),email:'',account:{name:String(req.body?.guestName||'Guest').trim().slice(0,60)||'Guest'}}}
 else{try{actor=requireOwner(req);owner=true;db=getDb()}catch(e){actor=await requireClient(req);db=actor.db}}
 const uid=owner?'__owner__':actor.uid,email=owner?'owner@oveshmalpura.tech':String(actor.email||'').toLowerCase(),name=owner?'OV CLOUD Owner':String(actor.account?.name||actor.email||'Client');
 const rooms=db.collection('oveshCloudMeetings');
 if(action==='meeting-list'){
  const snap=owner?await rooms.limit(100).get():await rooms.where('memberUids','array-contains',uid).limit(100).get();
  const meetings=snap.docs.map(d=>{const x=d.data()||{};return{id:d.id,roomCode:x.roomCode,title:x.title||'OV CLOUD Meeting',status:x.status||'active',createdAt:x.createdAt?.toDate?x.createdAt.toDate().toISOString():x.createdAt||null,hostName:x.hostName||'Host',members:(x.members||[]).map(m=>({name:m.name||'Participant',email:m.email||''})),isHost:x.hostUid===uid||owner}}).filter(x=>x.status==='active').sort((x,y)=>String(y.createdAt||'').localeCompare(String(x.createdAt||'')));
  return res.status(200).json({ok:true,meetings});
 }
 if(action==='meeting-create'){
  if(!process.env.LIVEKIT_URL||!process.env.LIVEKIT_API_KEY||!process.env.LIVEKIT_API_SECRET)throw httpError(503,'Video meetings are not activated yet. Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET in Vercel environment variables.');
  const title=String(req.body?.title||'').trim().slice(0,100)||'OV CLOUD Meeting';
  const emails=[...new Set(String(req.body?.inviteEmails||'').split(/[;,\s]+/).map(x=>x.trim().toLowerCase()).filter(x=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)))].slice(0,20);
  if(!emails.length)throw httpError(400,'Enter at least one registered client email to invite.');
  const accounts=await db.collection('client_accounts').limit(1000).get();
  const invited=accounts.docs.map(d=>({uid:d.id,data:d.data()||{}})).filter(x=>x.data.status==='active'&&emails.includes(String(x.data.email||'').toLowerCase()));
  const found=new Set(invited.map(x=>String(x.data.email||'').toLowerCase()));
  const missing=emails.filter(x=>!found.has(x));
  if(missing.length)throw httpError(400,'These email addresses are not active OV CLOUD client accounts: '+missing.join(', '));
  const members=[{uid,email,name}],seen=new Set([uid]);
  for(const x of invited){if(!seen.has(x.uid)){members.push({uid:x.uid,email:String(x.data.email||'').toLowerCase(),name:String(x.data.name||x.data.email||'Client')});seen.add(x.uid)}}
  const roomCode=crypto.randomBytes(6).toString('hex').toUpperCase(),roomName='ovc-'+roomCode.toLowerCase(),ref=rooms.doc(roomCode),publicGuestToken=crypto.randomBytes(32).toString('hex'),guestTokenHash=crypto.createHash('sha256').update(publicGuestToken).digest('hex');
  await ref.create({roomCode,roomName,title,hostUid:uid,hostName:name,hostEmail:email,members,memberUids:members.map(m=>m.uid),guestTokenHash,guestAccess:true,status:'active',recordingEnabled:false,createdAt:new Date()});
  const base=(req.headers['x-forwarded-proto']||'https')+'://'+req.headers.host,shareUrl=base+'/oveshcloud/meetings.html?code='+encodeURIComponent(roomCode)+'&guest='+encodeURIComponent(publicGuestToken);
  return res.status(201).json({ok:true,meeting:{roomCode,title,status:'active',members:members.map(m=>({name:m.name,email:m.email})),shareUrl,createdAt:new Date().toISOString()}});
 }
 if(action==='meeting-token'){
  const roomCode=String(req.body?.roomCode||'').trim().toUpperCase();
  if(!/^[A-F0-9]{12}$/.test(roomCode))throw httpError(400,'Enter a valid 12-character meeting code.');
  const snap=await rooms.doc(roomCode).get();if(!snap.exists)throw httpError(404,'Meeting not found.');
  const meeting=snap.data()||{};if(meeting.status!=='active')throw httpError(410,'This meeting has ended.');
  if(guest){const suppliedHash=crypto.createHash('sha256').update(guestToken).digest('hex');if(!meeting.guestAccess||!meeting.guestTokenHash||suppliedHash!==meeting.guestTokenHash)throw httpError(403,'This public meeting link is invalid or has been revoked.');}
  else if(!owner&&(!Array.isArray(meeting.memberUids)||!meeting.memberUids.includes(uid)))throw httpError(403,'You were not invited to this meeting.');
  const apiKey=String(process.env.LIVEKIT_API_KEY||'').trim(),secret=String(process.env.LIVEKIT_API_SECRET||'').trim(),rawUrl=String(process.env.LIVEKIT_URL||'').trim();
  if(!apiKey||!secret||!rawUrl)throw httpError(503,'Video meetings are not activated yet. Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET in Vercel Production environment variables.');
  const livekit=normalizeLiveKitUrl(rawUrl);
  await validateLiveKitCredentials(livekit.serverUrl,apiKey,secret,meeting.roomName);
  const token=await meetingJwt(apiKey,secret,uid,name,meeting.roomName);
  return res.status(200).json({ok:true,token,url:livekit.websocketUrl,title:meeting.title,roomCode,identity:uid,isHost:!guest&&(owner||meeting.hostUid===uid),recordingEnabled:false});
 }
 if(action==='meeting-end'){
  const roomCode=String(req.body?.roomCode||'').trim().toUpperCase(),ref=rooms.doc(roomCode),snap=await ref.get();
  if(!snap.exists)throw httpError(404,'Meeting not found.');
  const meeting=snap.data()||{};if(!owner&&meeting.hostUid!==uid)throw httpError(403,'Only the meeting host can end this meeting.');
  await ref.update({status:'ended',endedAt:new Date(),endedBy:uid});return res.status(200).json({ok:true});
 }
 throw httpError(400,'Unknown meeting action.');
}

module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store, private');
 try{
  const body=req.body||{},action=String(body.action||'');
  if(action==='access-request'){
   if(req.method!=='POST')throw httpError(405,'Access requests must use POST.');
   const name=String(body.name||'').trim().replace(/\s+/g,' ').slice(0,100),email=String(body.email||'').trim().toLowerCase(),trap=String(body.website||'').trim();
   if(trap)return res.status(200).json({ok:true});
   if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))throw httpError(400,'Enter your name and a valid email address.');
   const crypto=require('crypto'),db=getDb(),ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'').split(',')[0].trim(),rateId=crypto.createHash('sha256').update(ip+'|ovcloud-access-request').digest('hex'),rateRef=db.collection('oveshCloudAccessRequestRate').doc(rateId),now=Date.now();let allowed=true;
   await db.runTransaction(async tx=>{const snap=await tx.get(rateRef),x=snap.exists?snap.data()||{}:{},windowStart=Number(x.windowStart||0),count=windowStart&&now-windowStart<3600000?Number(x.count||0):0;if(count>=5){allowed=false;return}tx.set(rateRef,{windowStart:count?windowStart:now,count:count+1,updatedAt:new Date(now)},{merge:true})});
   if(!allowed)throw httpError(429,'Too many requests from this connection. Please try again later.');
   const duplicate=await db.collection('oveshCloudAccessRequests').where('email','==',email).limit(10).get();
   if(duplicate.docs.some(doc=>(doc.data()||{}).status==='pending'))throw httpError(409,'A request for this email is already awaiting review.');
   const created=await db.collection('oveshCloudAccessRequests').add({name,email,status:'pending',source:'client-login',createdAt:new Date(),reviewedAt:null,reviewedBy:null});
   return res.status(201).json({ok:true,requestId:created.id,message:'Your request has been received. We’ll email you when there’s an update.'});
  }
  if(action.startsWith('meeting-'))return await meetingHandler(req,res,action);
  // Owner-only client administration shares this function to stay within Vercel Hobby's function cap.
  if(req.method==='GET'&&String(req.query?.action||'')==='public-share-open'){
   const token=String(req.query?.token||'');if(!/^[a-f0-9]{64}$/.test(token))throw httpError(404,'This client share link is invalid.');
   const hash=crypto.createHash('sha256').update(token).digest('hex'),snap=await require('../lib/oveshcloud-alerts.js').getDb().collection('oveshCloudClientShares').where('tokenHash','==',hash).limit(1).get();
   if(snap.empty)throw httpError(404,'This client share link is invalid.');
   const share=snap.docs[0].data()||{};if(share.revoked)throw httpError(410,'This client share link has been revoked.');
   if(share.expiresAt&&Number(share.expiresAt)<Date.now())throw httpError(410,'This client share link has expired.');
   const {bucket,s3}=b2(),name=safeName(share.name||'shared-file'),command=new GetObjectCommand({Bucket:bucket,Key:share.objectKey,ResponseContentDisposition:'inline; filename="'+name+'"',ResponseContentType:share.contentType||mimeForName(name)});
   const downloadUrl=await getSignedUrl(s3,command,{expiresIn:300});
   return res.status(200).json({ok:true,name,contentType:share.contentType||mimeForName(name),downloadUrl,expiresAt:share.expiresAt||null});
  }
  if(req.method==='GET'||req.method==='PATCH'||['create','reset','status','files','notify','prepare-owner-upload','complete-owner-upload','delete-client'].includes(action))return clientAdminHandler(req,res);
  if(req.method!=='POST')throw httpError(405,'Method not allowed.');
  const c=await requireClient(req,{allowSetup:action==='finish-setup'||action==='google-linked'||action==='profile'}),accountRef=c.ref,db=c.db;
  if(action==='notifications-list'){
   const snap=await accountRef.collection('notifications').orderBy('createdAt','desc').limit(50).get();
   return res.status(200).json({ok:true,notifications:snap.docs.map(d=>{const n=d.data()||{};return{id:d.id,title:n.title||'Update',message:n.message||'',type:n.type||'info',fileId:n.fileId||null,read:n.read===true,createdAt:n.createdAt?.toDate?n.createdAt.toDate().toISOString():n.createdAt||null}})});
  }
  if(action==='notification-read'||action==='notification-read-all'){
   if(action==='notification-read'){
    const id=String(body.id||'');if(!/^[A-Za-z0-9_-]{1,150}$/.test(id))throw httpError(400,'Invalid notification reference.');
    const ref=accountRef.collection('notifications').doc(id),snap=await ref.get();if(!snap.exists)throw httpError(404,'Notification not found.');await ref.update({read:true,readAt:new Date()});
   }else{
    const snap=await accountRef.collection('notifications').where('read','==',false).limit(200).get();const batch=db.batch();snap.docs.forEach(d=>batch.update(d.ref,{read:true,readAt:new Date()}));if(!snap.empty)await batch.commit();
   }
   return res.status(200).json({ok:true});
  }
  if(action==='profile'){return res.status(200).json({ok:true,profile:{name:c.account.name||'',email:c.email,company:c.account.company||'',status:c.account.status||'active'}})}
  if(action==='finish-setup'){
   // Kept for compatibility with existing clients; no forced password-setup gate.
   return res.status(200).json({ok:true});
  }
  if(action==='google-linked'){
   const user=await c.auth.getUser(c.uid),methods=(user.providerData||[]).map(p=>p.providerId);
   await accountRef.update({loginMethods:Array.from(new Set(['password',...(methods.includes('google.com')?['google']:[])])),updatedAt:new Date()});
   return res.status(200).json({ok:true,loginMethods:['password',...(methods.includes('google.com')?['google']:[])]});
  }
  if(action==='list'){
   const snap=await accountRef.collection('files').limit(1000).get();
   const files=snap.docs.map(d=>{const f=d.data()||{};return{id:d.id,name:f.name||'File',size:Number(f.size||0),contentType:f.contentType||mimeForName(f.name),uploadedBy:f.uploadedBy||'CLIENT',createdAt:f.createdAt?.toDate?f.createdAt.toDate().toISOString():f.createdAt||null}}).sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
   const used=Number(c.account.usedBytes||files.reduce((n,f)=>n+f.size,0)),quotaBytes=Number(c.account.quotaBytes||10*GB);
   return res.status(200).json({ok:true,files,usage:{usedBytes:used,quotaBytes,remainingBytes:Math.max(0,quotaBytes-used),fileCount:files.length}});
  }
  if(action==='prepare-upload'){
   const name=safeName(body.name),size=Number(body.size),contentType=String(body.contentType||mimeForName(name)).slice(0,160);
   if(!name||!Number.isSafeInteger(size)||size<1||size>MAX_FILE)throw httpError(400,'File size must be between 1 byte and 2 GB.');
   const pending=await db.collection('client_upload_reservations').where('uid','==',c.uid).limit(100).get();
   for(const doc of pending.docs){const old=doc.data()||{};if(old.status==='pending'&&Number(old.expiresAt||0)<Date.now()){await db.runTransaction(async tx=>{const [ar,rr]=await Promise.all([tx.get(accountRef),tx.get(doc.ref)]);if(!rr.exists||rr.data().status!=='pending'||Number(rr.data().expiresAt||0)>=Date.now())return;const a=ar.data()||{};tx.update(accountRef,{reservedBytes:Math.max(0,Number(a.reservedBytes||0)-Number(rr.data().size||0)),updatedAt:new Date()});tx.update(doc.ref,{status:'expired',finishedAt:new Date()})});if(old.objectKey){const {bucket,s3}=b2();await s3.send(new DeleteObjectCommand({Bucket:bucket,Key:old.objectKey})).catch(()=>{})}}}
   const reservationId=crypto.randomUUID(),reservationRef=db.collection('client_upload_reservations').doc(reservationId),quota=Number(c.account.quotaBytes||10*GB);
   await db.runTransaction(async tx=>{const snap=await tx.get(accountRef);if(!snap.exists||snap.data().status!=='active')throw httpError(403,'Client account is not active.');const a=snap.data(),used=Number(a.usedBytes||0),reserved=Number(a.reservedBytes||0),q=Number(a.quotaBytes||quota);if(used+reserved+size>q)throw httpError(413,'This upload exceeds your remaining storage quota.');tx.update(accountRef,{reservedBytes:reserved+size,updatedAt:new Date()});tx.create(reservationRef,{uid:c.uid,name,size,contentType,status:'pending',createdAt:new Date(),expiresAt:Date.now()+15*60*1000})});
   const objectKey='client-cloud/'+c.uid+'/'+crypto.randomUUID()+'-'+name,{bucket,s3}=b2(),command=new PutObjectCommand({Bucket:bucket,Key:objectKey,ContentType:contentType,Metadata:{'client-uid':c.uid,'reservation-id':reservationId}});
   const uploadUrl=await getSignedUrl(s3,command,{expiresIn:900});await reservationRef.update({objectKey});
   return res.status(200).json({ok:true,uploadUrl,objectKey,reservationId,contentType,expiresIn:900});
  }
  if(action==='complete-upload'||action==='cancel-upload'){
   const id=String(body.reservationId||'');if(!/^[a-f0-9-]{36}$/i.test(id))throw httpError(400,'Invalid upload reservation.');
   const rr=db.collection('client_upload_reservations').doc(id),rs=await rr.get();if(!rs.exists||rs.data().uid!==c.uid)throw httpError(404,'Upload reservation not found.');
   const r=rs.data();if(r.status!=='pending')throw httpError(409,'This upload reservation has already been processed.');
   if(action==='cancel-upload'){
    await db.runTransaction(async tx=>{const [ar,rrs]=await Promise.all([tx.get(accountRef),tx.get(rr)]);if(!rrs.exists||rrs.data().status!=='pending')return;const a=ar.data()||{};tx.update(accountRef,{reservedBytes:Math.max(0,Number(a.reservedBytes||0)-Number(r.size||0)),updatedAt:new Date()});tx.update(rr,{status:'cancelled',finishedAt:new Date()})});
    if(r.objectKey){const {bucket,s3}=b2();await s3.send(new DeleteObjectCommand({Bucket:bucket,Key:r.objectKey})).catch(()=>{})}
    return res.status(200).json({ok:true});
   }
   const {bucket,s3}=b2(),head=await s3.send(new HeadObjectCommand({Bucket:bucket,Key:r.objectKey}));
   if(Number(head.ContentLength)!==Number(r.size))throw httpError(400,'Uploaded file size does not match the reservation.');
   const fileRef=accountRef.collection('files').doc(id);
   await db.runTransaction(async tx=>{const [ar,rrs]=await Promise.all([tx.get(accountRef),tx.get(rr)]);if(!rrs.exists||rrs.data().status!=='pending')throw httpError(409,'Upload reservation has already been processed.');const a=ar.data()||{},used=Number(a.usedBytes||0),reserved=Number(a.reservedBytes||0),quota=Number(a.quotaBytes||10*GB);if(used+Number(head.ContentLength||0)>quota)throw httpError(413,'Storage quota was exceeded.');tx.update(accountRef,{usedBytes:used+Number(head.ContentLength||0),reservedBytes:Math.max(0,reserved-Number(r.size||0)),updatedAt:new Date()});tx.create(fileRef,{id,name:r.name,objectKey:r.objectKey,size:Number(head.ContentLength||0),contentType:r.contentType,createdAt:new Date(),uploadedBy:c.uid});tx.update(rr,{status:'complete',finishedAt:new Date()})});
   await Promise.all([accountRef.collection('audit').add({event:'file_uploaded',fileId:id,name:r.name,size:Number(head.ContentLength||0),actor:c.uid,createdAt:new Date()}),accountRef.collection('notifications').add({title:'File uploaded',message:'Your file “'+r.name+'” is now available in your workspace.',type:'upload',fileId:id,read:false,createdAt:new Date()})]);
   return res.status(200).json({ok:true,file:{id,name:r.name,size:Number(head.ContentLength||0)}});
  }
  if(action==='view'){
   const id=String(body.id||'');if(!validFileId(id))throw httpError(400,'Invalid file reference.');
   const snap=await accountRef.collection('files').doc(id).get();if(!snap.exists)throw httpError(404,'File not found.');
   const f=snap.data(),{bucket,s3}=b2(),name=safeName(f.name),command=new GetObjectCommand({Bucket:bucket,Key:f.objectKey,ResponseContentDisposition:'inline; filename="'+name+'"',ResponseContentType:f.contentType||mimeForName(name)});
   return res.status(200).json({ok:true,viewUrl:await getSignedUrl(s3,command,{expiresIn:300}),expiresIn:300});
  }
  if(action==='create-share'){
   const id=String(body.id||''),days=Number(body.days||7);if(!validFileId(id))throw httpError(400,'Invalid file reference.');
   if(![1,7,30].includes(days))throw httpError(400,'Choose a 1, 7 or 30 day share duration.');
   const snap=await accountRef.collection('files').doc(id).get();if(!snap.exists)throw httpError(404,'File not found.');
   const f=snap.data(),token=crypto.randomBytes(32).toString('hex'),tokenHash=crypto.createHash('sha256').update(token).digest('hex'),shareId=crypto.randomUUID(),expiresAt=Date.now()+days*86400000;
   await db.collection('oveshCloudClientShares').doc(shareId).set({shareId,tokenHash,uid:c.uid,fileId:id,objectKey:f.objectKey,name:f.name||'File',contentType:f.contentType||mimeForName(f.name),createdAt:new Date(),expiresAt,revoked:false});
   await accountRef.collection('notifications').add({title:'Share link created',message:'A secure share link was created for “'+(f.name||'File')+'”. It expires in '+days+' day(s).',type:'share',fileId:id,read:false,createdAt:new Date()});
   const base=(req.headers['x-forwarded-proto']||'https')+'://'+req.headers.host;
   return res.status(200).json({ok:true,shareId,shareUrl:base+'/client-share.html?token='+encodeURIComponent(token),expiresAt});
  }
  if(action==='revoke-share'){
   const shareId=String(body.shareId||'');if(!/^[a-f0-9-]{36}$/i.test(shareId))throw httpError(400,'Invalid share reference.');
   const ref=db.collection('oveshCloudClientShares').doc(shareId),snap=await ref.get();if(!snap.exists||snap.data().uid!==c.uid)throw httpError(404,'Share not found.');
   await ref.set({revoked:true,revokedAt:new Date()},{merge:true});return res.status(200).json({ok:true,revoked:true});
  }
  if(action==='download'){
   const id=String(body.id||'');if(!validFileId(id))throw httpError(400,'Invalid file reference.');
   const snap=await accountRef.collection('files').doc(id).get();if(!snap.exists)throw httpError(404,'File not found.');const f=snap.data(),{bucket,s3}=b2(),command=new GetObjectCommand({Bucket:bucket,Key:f.objectKey,ResponseContentDisposition:'attachment; filename="'+safeName(f.name)+'"'});return res.status(200).json({ok:true,downloadUrl:await getSignedUrl(s3,command,{expiresIn:300}),expiresIn:300});
  }
  if(action==='delete'){
   const id=String(body.id||'');if(!validFileId(id))throw httpError(400,'Invalid file reference.');
   const fr=accountRef.collection('files').doc(id),snap=await fr.get();if(!snap.exists)throw httpError(404,'File not found.');const f=snap.data(),{bucket,s3}=b2();await s3.send(new DeleteObjectCommand({Bucket:bucket,Key:f.objectKey}));
   await db.runTransaction(async tx=>{const [ar,fs]=await Promise.all([tx.get(accountRef),tx.get(fr)]);if(!fs.exists)return;const a=ar.data()||{};tx.update(accountRef,{usedBytes:Math.max(0,Number(a.usedBytes||0)-Number(fs.data().size||0)),updatedAt:new Date()});tx.delete(fr)});
   await accountRef.collection('audit').add({event:'file_deleted',fileId:id,name:f.name||'File',size:Number(f.size||0),actor:c.uid,createdAt:new Date()});
   return res.status(200).json({ok:true});
  }
  throw httpError(400,'Unknown client file operation.');
 }catch(e){return jsonError(res,e)}
};