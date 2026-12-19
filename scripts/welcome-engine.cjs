const admin = require("firebase-admin");
const {spawnSync} = require("node:child_process");
const credentials = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "{}");
if(credentials.project_id !== "ccc-cosmic-broadcast-network" || !process.env.GRO_WELCOME_EMAIL_PASSWORD) throw new Error("Missing or mismatched configuration");
admin.initializeApp({credential:admin.credential.cert(credentials)});
const db=admin.firestore();
const config=db.doc("adminStats/welcome-engine");
const template="Greetings, fellow explorer!\n\nThank you for subscribing to the Green Rose Organization and becoming part of our growing community of conscious learners. 🌎\n\nOur mission is to cultivate the Mind, Mood, and Manners through education, creativity, self-discovery, and spiritual inquiry.\n\nAs a member, you're invited to explore:\n\n🎮 Yodabuntu — An interactive journey of wisdom and personal development.\n\n🎶 The Eternal Cosmic Jukebox — Music, meditation, and educational media.\n\n🐇 The Rabbit Hole — Explore unconventional ideas and alternative perspectives through independent inquiry.\n\n📚 The Church of Cosmic Consciousness — Spiritual education and philosophical exploration.\n\n✍️ The Cosmic Poetry Slam — A space for creative expression.\n\nBegin your adventure at our headquarters:\n\nhttps://greenroseorganization.com\n\nA personal note from our founder:\n\nThank you for becoming part of this journey. May our collective pursuit of knowledge, wisdom, and understanding inspire us to become better versions of ourselves.\n\nWith gratitude and respect,\n\nShawn Michael Malzahn\nFounder & Principal Director\n🌹 Green Rose Organization\n\n#GreenRoseOrganization #CosmicConsciousness #Yodabuntu #SelfDiscovery #PersonalGrowth";
const py="import os,sys,json,smtplib,ssl\nfrom email.message import EmailMessage\nfrom email.utils import formataddr\ndata=json.load(sys.stdin)\nmsg=EmailMessage()\nsender=\"greenroseorganizations@gmail.com\"\nmsg[\"From\"]=formataddr((\"Green Rose Organization\",sender))\nmsg[\"To\"]=data[\"email\"]\nmsg[\"Subject\"]=\"🌹 Welcome to the Green Rose Organization — Your Journey Begins!\"\nmsg.set_content(data[\"body\"])\nwith smtplib.SMTP_SSL(\"smtp.gmail.com\",465,timeout=20,context=ssl.create_default_context()) as smtp:\n    smtp.login(sender,os.environ[\"GRO_WELCOME_EMAIL_PASSWORD\"])\n    smtp.send_message(msg)\n";
(async()=>{
 const mode=process.env.WELCOME_MODE;
 const cfg=await config.get();
 if(mode==="initialize"){
   if(!cfg.exists) await config.create({enabled:true,cutoff:admin.firestore.FieldValue.serverTimestamp()});
   console.log("Welcome engine initialized; no email sent.");return;
 }
 if(!cfg.exists || cfg.get("enabled")!==true){console.log("Welcome engine not enabled.");return;}
 const cutoff=cfg.get("cutoff").toMillis();
 let token, sent=0, held=0;
 do{
  const page=await admin.auth().listUsers(1000,token);
  for(const u of page.users){
   if(sent+held>=25) break;
   if(!u.email || !u.emailVerified || u.disabled || Date.parse(u.metadata.creationTime)<cutoff) continue;
   const ref=config.collection("deliveries").doc(u.uid);
   const claimed=await db.runTransaction(async tx=>{
     const old=await tx.get(ref);if(old.exists)return false;
     tx.create(ref,{status:"sending",createdAt:admin.firestore.FieldValue.serverTimestamp()});return true;
   });
   if(!claimed)continue;
   const result=spawnSync("python3",["-c",py],{input:JSON.stringify({email:u.email,body:template}),encoding:"utf8",timeout:60000});
   if(result.status===0){await ref.update({status:"accepted",updatedAt:admin.firestore.FieldValue.serverTimestamp()});sent++;}
   else {await ref.update({status:"review_required",updatedAt:admin.firestore.FieldValue.serverTimestamp()});held++;}
  }
  token=page.pageToken;
 }while(token && sent+held<25);
 console.log("Accepted:",sent,"Review required:",held);
 if(held)process.exitCode=1;
})().catch(()=>{console.error("Welcome engine failed; inspect private delivery state before retrying.");process.exitCode=1;});
