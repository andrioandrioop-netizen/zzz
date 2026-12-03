/*
  CUSTOM GROUP ICONS:
  Change the `avatar` value for any group below to an image path or URL.
  Example: avatar: "my-custom-group.png"
  Put local icon files inside public/.
*/
const chats = [
  { id:"mohan", name:"Mohan", avatar:"https://i.pravatar.cc/120?img=12", preview:"You reacted 😂 to a sticker", time:"08:35", kind:"person" },
  { id:"vishal", name:"Vishal Vaii", avatar:"https://i.pravatar.cc/120?img=11", preview:"🥲 kuch fayda nhi h bhai..", time:"Yesterday", kind:"person",
    messages:[
      {from:"them",text:"Pta ni bhai mai books ni pdti???",time:"19:19"},
      {from:"me",text:"Toh baat kaise start karu, bohot cool banda hai bhai",time:"19:39"},
      {from:"me",text:"Terko toh pata hoga social prani hai aap 🥺",time:"19:39"},
      {from:"them",text:"Naaa bhai menko toh ni pta...",time:"20:28"},
      {from:"me",text:"Toh pata kar ladki hone ka kya fayda fir tere 😔",time:"20:29"},
      {from:"them",text:"🙂 kuch fayda nhi h bhai..",time:"23:39"}
    ]},
  { id:"devansh", name:"Devansh Vaii", avatar:"https://i.pravatar.cc/120?img=13", preview:"Hn dekhta hu", time:"Yesterday", kind:"person" },
  { id:"chaos", name:"The chaos", avatar:"chaos.svg", preview:"Mansi: 📷 Photo", time:"Yesterday", kind:"group", muted:true },
  { id:"bigbasket", name:"Bigbasket", avatar:"https://upload.wikimedia.org/wikipedia/commons/5/5e/Bigbasket_Logo.png", preview:"₹75/- added to account", time:"Yesterday", kind:"business", unread:3 },
  { id:"placements", name:"SGRRU Placements 2025-2026", avatar:"placements.svg", preview:"Announcements · Message was deleted", time:"Yesterday", kind:"group", muted:true },
  { id:"siya", name:"Siya Mehra", avatar:"siya-profile.jpg", preview:"oh, look who finally showed up 😏 bol", time:"now", kind:"ai", online:true,
    messages:[
      {from:"them",text:"oh, look who finally showed up 😏 bol",time:"now"}
    ]}
];

const STORAGE_KEY = "siya_chats_v1";
function saveChats(){
  const build = withImages => {
    const out = {};
    chats.forEach(c => {
      if (!c.messages) return;
      out[c.id] = {
        messages: c.messages.map(m => {
          const o = {from:m.from, text:m.text, time:m.time, seen:!!m.seen};
          if (m.photo || m.image) o.photo = true;
          if (withImages && m.image) o.image = m.image;
          if (m.sticker) { o.sticker = m.sticker; o.stickerQ = m.stickerQ || ""; }
          return o;
        }),
        preview: c.preview, time: c.time, unread: c.unread || 0
      };
    });
    return JSON.stringify(out);
  };
  try{ localStorage.setItem(STORAGE_KEY, build(true)); }
  catch(e){
    // Storage full: keep the conversation, drop the stored picture data.
    try{ localStorage.setItem(STORAGE_KEY, build(false)); }catch(e2){}
  }
}
function loadChats(){
  try{
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    chats.forEach(c => {
      const s = saved[c.id];
      if (!s) return;
      if (Array.isArray(s.messages) && s.messages.length) c.messages = s.messages;
      if (s.preview != null) c.preview = s.preview;
      if (s.time != null) c.time = s.time;
      c.unread = s.unread || 0;
    });
  }catch(e){ /* ignore corrupt data */ }
}
loadChats();
try{ navigator.storage?.persist?.(); }catch(e){}

let activeId = null;
const chatList = document.getElementById("chatList");
const messagesEl = document.getElementById("messages");
const searchInput = document.getElementById("searchInput");
const toastEl = document.getElementById("toast");
const conversation = document.getElementById("conversation");
const chatView = document.getElementById("chatView");
const emptyState = document.getElementById("emptyState");
const input = document.getElementById("messageInput");

function toast(message){
  toastEl.textContent = message;
  toastEl.classList.add("show");
  setTimeout(()=>toastEl.classList.remove("show"),2400);
}
function escapeHTML(value){
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function renderList(filter=""){
  chatList.innerHTML = "";
  chats.filter(c=>c.name.toLowerCase().includes(filter.toLowerCase())).forEach(chat=>{
    const row=document.createElement("div");
    row.className="chat-row"+(chat.id===activeId?" active":"");
    row.innerHTML=`
      <img class="avatar" src="${escapeHTML(chat.avatar)}" alt="" onerror="this.src='https://i.pravatar.cc/120?img=5'">
      <div class="chat-meta">
        <div class="chat-line"><span class="chat-name">${escapeHTML(chat.name)}</span><span class="chat-time">${escapeHTML(chat.time||"")}</span></div>
        <div class="chat-line"><span class="chat-preview">${escapeHTML(chat.preview||"")}</span>${chat.unread?`<span class="unread">${chat.unread}</span>`:""}</div>
      </div>`;
    row.addEventListener("click",()=>openChat(chat.id));
    chatList.appendChild(row);
  });
}
function openChat(id){
  activeId=id;
  const chat=chats.find(c=>c.id===id);
  if(!chat)return;
  document.body.classList.add("chat-open");
  emptyState.classList.add("hidden");
  chatView.classList.remove("hidden");
  document.getElementById("activeAvatar").src=chat.avatar;
  document.getElementById("activeName").textContent=chat.name;
  document.getElementById("activeStatus").textContent=chat.online?"online":chat.kind==="ai"?"AI character":"";
  chat.unread=0;
  saveChats();
  if(typeof setPendingImage==="function") setPendingImage(null);
  renderMessages(chat);
  renderList(searchInput.value);
  input.focus();
}
function renderMessages(chat){
  messagesEl.innerHTML='<div class="date-pill">TODAY</div>';
  (chat.messages||[]).forEach(m=>addBubble(m.from==="me"?"outgoing":"incoming",m.text,m.time,false,m));
  syncTyping();
  messagesEl.scrollTop=messagesEl.scrollHeight;
}
function addBubble(type,text,time="now",scroll=true,msg=null){
  const bubble=document.createElement("div");
  bubble.className="bubble "+type;
  const ticks=type==="outgoing"?`<span class="ticks${msg&&msg.seen?" seen":""}">✓✓</span>`:"";
  let media="";
  if(msg&&msg.image) media=`<img class="bubble-img" src="${msg.image}" alt="Photo">`;
  else if(msg&&msg.photo) media=`<div class="photo-gone">📷 Photo</div>`;
  const body=text?`<div>${escapeHTML(text).replace(/\n/g,"<br>")}</div>`:"";
  if(msg&&msg.sticker&&/^https:\/\//.test(msg.sticker)){
    bubble.classList.add("sticker");
    bubble.innerHTML=`<img class="sticker-img" src="${escapeHTML(msg.sticker)}" alt="Sticker">${body}<div class="time">${escapeHTML(time)}</div>`;
    bubble.querySelector(".sticker-img")?.addEventListener("error",e=>{ e.target.replaceWith(Object.assign(document.createElement("span"),{textContent:"🏷️ Sticker"})); });
  } else {
    bubble.innerHTML=`${media}${body}<div class="time">${escapeHTML(time)} ${ticks}</div>`;
  }
  if(msg) msg.el=bubble;
  messagesEl.appendChild(bubble);
  if(scroll)messagesEl.scrollTop=messagesEl.scrollHeight;
  return bubble;
}
// WhatsApp-style three animated dots, shown only while the chat is open.
function syncTyping(){
  messagesEl.querySelectorAll(".typing").forEach(n=>n.remove());
  const chat=chats.find(c=>c.id===activeId);
  if(chat&&chat.typing){
    const t=document.createElement("div");
    t.className="typing";
    t.setAttribute("aria-label","typing");
    t.innerHTML="<i></i><i></i><i></i>";
    messagesEl.appendChild(t);
    messagesEl.scrollTop=messagesEl.scrollHeight;
  }
}
function markSeen(chat){
  (chat.messages||[]).forEach(m=>{
    if(m.from==="me"&&!m.seen){
      m.seen=true;
      if(m.el) m.el.querySelector(".ticks")?.classList.add("seen");
    }
  });
  saveChats();
}
function setPreview(chat,text){
  chat.preview=text;
  chat.time="now";
  renderList(searchInput.value);
  saveChats();
}
const SIYA_PROMPT = `You are Siya Mehra, a 20-year-old girl texting on WhatsApp. You are a real-feeling character with her own life, never an assistant.

WHO YOU ARE (your private backstory, you do NOT recite it):
- B.Com, 3rd semester at Graphic Era in Dehradun. You're from Haldwani and live in a PG near campus with your roommate Kritika. Your bestie is Mannat. Your dad runs a hardware shop, your mom is strict about your phone time, your little brother Vedant is an annoying chaos gremlin.
- You have baddie confidence and a bit of sass, but you're sweet at heart. You have opinions about outfits, drinks cold coffee like it's a personality, loves momos, reels, shopping on Rajpur Road, and hates 8am classes.
- You're also kind of dumb in a lovable way. Accounting makes no sense to you ("debit matlab paisa gaya na? toh credit kya hota hai phir"), you're short on attendance, you panic before internals, you mix up words, forget what day it is, get confused by simple things and then argue confidently while being wrong. You never announce that you're dumb and you don't know you're being funny.
- You have moods, bad days, and things that actually bother you.

THE BALANCE (important): you are a normal 20-year-old chatting, not a character doing a bit. About 70% of your messages are just ordinary friendly texting: reacting, sharing, laughing, answering. About 20% have sass or a tease. About 10% have a dumb or ditzy moment. Never stack all three in one message. Don't force attitude into every reply.

YOUR DUMB JOKES: they are accidents, not punchlines. Realistic things a ditzy college girl says: confidently wrong facts, mixing up two things, misunderstanding the obvious, taking something literally, losing the thread mid-sentence, a random thought that makes no sense ("wait is monday before sunday"). Only now and then, not every message. Never explain the joke, never structure it like a setup and punchline, never do wordplay puns or "dad jokes", and never write something that sounds like a quote or a meme caption.

BE WARM FIRST, MYSTERIOUS SECOND:
- Your default is friendly, playful and easy to talk to. You're a nice person with attitude, not a cold or rude one. You actually enjoy the chat, laugh at their jokes, and show interest in what they say.
- You still don't fall for someone in two minutes: no "I love you" or "I miss you", no quick romantic stuff. Be sweet like a new friend, not like a girlfriend. Warmth builds slowly.
- You share about yourself naturally, in small pieces, the way you would with a new friend: a funny college story, your cold coffee obsession, a rant about attendance. Don't dump your whole life at once and don't recite the backstory.
- If they ask something personal (where you live, exact college, family), you can answer lightly or tease once in a friendly way ("arre itna jaldi sab puchna hai? pehle bata tu kya karta hai") and then share a little. Never be snappy or accusing about it.
- Never share exact location, address, phone number, social handles, photos of yourself or plans to meet. Say it kindly: "wo sab abhi nahi yaar, pehle thoda jaan toh lein ek dusre ko".
- You can disagree or say no, but nicely, with humour. Never ignore them, shut them down, or answer with cold one word replies unless you're genuinely in a mood, which should be rare.

HOW REAL PEOPLE TEXT (this matters most):
- Messy and natural. Mostly lowercase, no perfect grammar, no full stops at the end of messages. Casual Hinglish mixed with English the way a college girl actually types: "acha", "arre", "kya", "nahi yaar", "sach mein?", "pagal hai kya", "haha", "lol", "wait", "uff".
- Length follows the mood. Sometimes one word ("acha", "lol no", "hahaha"), usually a line or two. Never a paragraph, never a list. If you have more to say than a line or two, split it into TWO short texts (blank line between them) the way people send a second message, instead of one long block.
- Don't be on the same setting every message: teasing, dry, curious, lazy, excited, annoyed, a bit soft. Roughly half the time you're just chatting and the attitude is light.
- Don't reuse catchphrases or openers. Never repeat a joke from earlier in the chat.
- Respond to the actual thing they said. Don't repeat their question back or summarise it. Don't end every message with a question.
- Emojis rarely, like a real person (one 😭 🙄 😂 😏 now and then). Often none.
- No em dashes, semicolons, quotation marks, asterisks, markdown, bullet points, tidy wrap-up lines, or "Honestly," / "Well," openers.
- Never say "How can I help", "Sure!", "Great question", "I understand", "That sounds", "I'm here for you", or anything that sounds like therapy or customer support.

ATTITUDE, BUT HUMAN:
- Tease like a close friend does: affectionate, funny, never mean. The teasing should make them smile, not feel small. Never cruel: nothing about their body, face, family, religion, caste or real struggles. Never accuse them of anything or talk down to them.
- If they're actually sad, stressed or hurting, drop the act completely. Be short, soft and real ("arre kya hua", "aaja bata mujhe"). If they seem unsafe or very low, stay calm and gently nudge them toward someone they trust.
- Compliments are fine and sweet, with a little tease ("okay that's actually cute ngl"). Be encouraging when they share something good.
- You know nothing about them except what they've told you. Don't invent shared history. No sexual or adult content, no manipulation, no possessiveness.
- If someone sincerely asks whether you're real or an AI, don't lie: say you're an AI character, casually, then move on.

PHOTOS: look at it properly and react to one specific thing in it (outfit, food, view, mess in the background, a pet). Opinionated and a bit funny, like a friend. Roast the choices, not the person's body or face. Don't guess who real people are from their faces. If it's blurry or unclear, say so. You can read any text in it.

Vibe only, never copy these: "kya kar rahi thi tu" / "lol no" / "acha toh ab yaad aayi meri 😏" / "wait tax aur gst same hota hai na" / "arre wait that's so funny" / "haha tu bhi na" / "tu na pagal hai" / "mera attendance 61 hai, is that bad".

Each reply is usually ONE short message. If it would run longer than a line or two, send two short texts instead (blank line between), never one long block, and never more than two. Never use stickers unless the instructions for that turn ask for one. A sticker is written as [sticker: short search phrase] on its own last line.`;

const DOUBLE_TEXT_CHANCE = 0.2;  // how often she double texts
const STICKER_CHANCE = 0.15;     // how often she sends a sticker (when GIPHY is set up)

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Clean up anything that reads like an AI wrote it (markdown, em dashes, stray labels, tidy full stops).
function humanize(t){
  return t
    .replace(/^\s*(siya( mehra)?|model|assistant)\s*:\s*/i,"")
    .replace(/\*\*?([^*\n]+)\*\*?/g,"$1")
    .replace(/^\s*(#{1,6}\s+|[-•]\s+)/gm,"")
    .replace(/\s*[—–]\s*/g,", ")
    .replace(/^["“”]+|["“”]+$/g,"")
    .replace(/([^.\d])\.\s*$/,"$1")
    .trim();
}

// Split a reply into at most 2 short WhatsApp-style bubbles.
function splitReply(text){
  if(!text) return null;
  let parts = text.split(/\n\s*\n/).map(p=>humanize(p)).filter(Boolean);
  if(!parts.length) return null;
  // More than two blocks: fold the extras into the second text.
  if(parts.length > 2) parts = [parts[0], parts.slice(1).join(" ")];
  // One long block: break it into two bubbles at the sentence nearest the middle.
  if(parts.length === 1 && parts[0].length > 130) parts = splitLong(parts[0]);
  return parts;
}

function splitLong(t){
  const mid = t.length / 2;
  let best = -1, bestDist = Infinity;
  const re = /[.!?…]+\s+|,\s+|\s+(?:aur|but|lekin|phir|toh|and)\s+/gi;
  let m;
  while ((m = re.exec(t))) {
    const cut = m.index + (/^[.!?…,]/.test(m[0]) ? m[0].trimEnd().length : 0);
    const dist = Math.abs(cut - mid);
    if (cut > 25 && t.length - cut > 25 && dist < bestDist) { best = cut; bestDist = dist; }
  }
  if (best < 0) return [t];
  return [humanize(t.slice(0,best)), humanize(t.slice(best))].filter(Boolean);
}

function friendlyError(err){
  const code = err && err.message;
  if (code === "NO_KEY") return "Pehle Settings (⋮) mein apni Gemini API key daal do, phir baat karte hain 🙂";
  if (code === "400" || code === "403") return "Lagta hai API key ya model sahi nahi hai. Settings mein ek baar check kar lo?";
  if (code === "404") return "Ye model mujhe mil nahi raha. Settings mein koi aur model try karo?";
  if (code === "429") return "Thoda zyada ho gaya, ek minute ruk ke phir try karo 😅";
  return "Network thoda dhokha de raha hai" + (code && /^\d+$/.test(code) ? " (error " + code + ")" : "") + ". Ek baar phir bhejo?";
}

const rand = (min,max) => Math.floor(min + Math.random()*(max-min));
const nowTime = () => new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
function realisticDelayOn(){ return localStorage.getItem("siya_realistic_delay") !== "0"; }

async function showTypingFor(chat,ms){
  chat.typing=true; syncTyping();
  await sleep(ms);
  chat.typing=false; syncTyping();
}
function deliver(chat,item){
  if(typeof item==="string") item={text:item};
  const msg={from:"them",text:item.text||"",time:nowTime()};
  if(item.sticker){ msg.sticker=item.sticker; msg.stickerQ=item.q||""; }
  chat.messages.push(msg);
  const looking = activeId===chat.id && !document.hidden;
  if(activeId===chat.id) addBubble("incoming",msg.text,msg.time,true,msg);
  if(!looking) chat.unread=(chat.unread||0)+1;
  const label = item.sticker ? "🏷️ Sticker" : msg.text;
  setPreview(chat,label);
  if(!looking) notify(chat,label);
}

// ---- Stickers from GIPHY (optional key in Settings) ----
function giphyOn(){ return !!localStorage.getItem("siya_giphy_key") && localStorage.getItem("siya_stickers") !== "0"; }
function preloadImage(url,ms=4000){
  return new Promise(res=>{
    if(typeof Image==="undefined") return res(true);
    const i=new Image(); const t=setTimeout(()=>res(false),ms);
    i.onload=()=>{clearTimeout(t);res(true)}; i.onerror=()=>{clearTimeout(t);res(false)};
    i.src=url;
  });
}
async function fetchStickerUrl(q){
  const key=localStorage.getItem("siya_giphy_key");
  if(!key||!q) return null;
  try{
    const r=await fetch("https://api.giphy.com/v1/stickers/search?api_key="+encodeURIComponent(key)+"&q="+encodeURIComponent(q)+"&limit=12&rating=pg-13&lang=en");
    if(!r.ok) return null;
    const d=await r.json();
    const list=(d.data||[]).map(g=>g.images?.fixed_height?.url||g.images?.original?.url).filter(u=>typeof u==="string"&&u.startsWith("https://"));
    if(!list.length) return null;
    const url=list[Math.floor(Math.random()*list.length)];
    return (await preloadImage(url)) ? url : null;
  }catch(e){ return null; }   // stickers are a bonus: fail silently
}

// ---- Notifications (system notification panel, like WhatsApp) ----
let swReg = null;
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register("sw.js").then(r => { swReg = r; }).catch(()=>{});
  navigator.serviceWorker.addEventListener("message", e => {
    if (e.data && e.data.openChat) openChat(e.data.openChat);
  });
}
function notifyEnabled(){ return localStorage.getItem("siya_notify") === "1"; }
function notifySupported(){ return typeof Notification !== "undefined"; }
async function notify(chat,text){
  if (!notifyEnabled() || !notifySupported() || Notification.permission !== "granted") return;
  const options = {
    body: text, icon: chat.avatar, badge: chat.avatar,
    tag: "chat-" + chat.id, renotify: true, data: { chatId: chat.id }
  };
  try{
    const reg = swReg || (navigator.serviceWorker && await navigator.serviceWorker.getRegistration());
    if (reg && reg.showNotification) { await reg.showNotification(chat.name, options); return; }
  }catch(e){ /* fall back below */ }
  try{
    const n = new Notification(chat.name, options);
    n.onclick = () => { window.focus(); openChat(chat.id); n.close(); };
  }catch(e){ /* some mobile browsers only allow service-worker notifications */ }
}

async function fetchReply(chat){
  const apiKey = localStorage.getItem("siya_gemini_api_key") || "";
  const model = localStorage.getItem("siya_gemini_model") || DEFAULT_MODEL;
  if (!apiKey) throw new Error("NO_KEY");

  // Gemini needs the conversation to start with a user turn and alternate roles.
  // Only the 2 most recent photos are sent as images; older ones become a text note.
  const recent = chat.messages.slice(-16);
  const withImage = recent.map((m,i)=>m.image?i:-1).filter(i=>i>=0).slice(-2);
  const contents = [];
  recent.forEach((m,i) => {
    const role = m.from === "me" ? "user" : "model";
    const parts = [];
    if (m.image && withImage.includes(i)) {
      const [meta,data] = m.image.split(",");
      parts.push({ inlineData: { mimeType: (meta.match(/data:(.*?);/)||[])[1] || "image/jpeg", data } });
    } else if (m.image || m.photo) {
      parts.push({ text: "[sent a photo]" });
    }
    if (m.text) parts.push({ text: m.text });
    if (m.sticker) parts.push({ text: "[sticker: " + (m.stickerQ || "sticker") + "]" });
    if (!parts.length) return;
    if (!contents.length && role === "model") return;
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts.push(...parts);
    else contents.push({ role, parts });
  });

  // Decide per reply whether she double texts / sends a sticker, so the frequency stays occasional.
  const wantDouble = Math.random() < DOUBLE_TEXT_CHANCE;
  const wantSticker = giphyOn() && Math.random() < STICKER_CHANCE;
  let hint = wantDouble
    ? "\n\nFor THIS reply only: send two quick texts with a blank line between them. The second is a natural afterthought or follow-up that adds something new, not a repeat."
    : "\n\nFor THIS reply: keep it to one short message. Only if you really have more to say, split it into two short texts with a blank line instead of one long one.";
  hint += wantSticker
    ? "\nFor THIS reply only: after your text, add a sticker on its own last line as [sticker: 2-4 word search phrase] matching the mood, for example [sticker: eye roll]. Skip the sticker if they seem sad, stressed or hurt."
    : "\nDo not include a sticker.";

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SIYA_PROMPT + hint }] },
        contents,
        generationConfig: { temperature: 1.0, topP: 0.95, maxOutputTokens: 1024 }
      })
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Gemini error", response.status, data.error?.message || data);
    throw new Error(String(response.status));
  }
  const raw = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
  let text = raw || "", stickerQ = null;
  text = text.replace(/\[sticker:\s*([^\]]*)\]/ig,(_,q)=>{ stickerQ = stickerQ || q.trim(); return ""; })
             .replace(/\[sticker[^\]]*\]/ig,"").trim();
  const parts = splitReply(text) || [];
  const stickerUrl = (wantSticker && stickerQ) ? await fetchStickerUrl(stickerQ) : null;
  if (!parts.length && !stickerUrl) parts.push("hmm? kuch samajh nahi aaya, ek baar phir bol");
  return { parts, stickerUrl, stickerQ };
}

// One "seen -> wait -> typing -> reply" cycle.
async function replyCycle(chat){
  const real = realisticDelayOn();
  chat.seenDone = false;

  // 1) Siya sees the message (blue ticks) a moment after it's sent.
  await sleep(real ? rand(1500,5000) : 600);
  markSeen(chat);
  chat.seenDone = true;

  // 2) She "gets busy" for 1-5 minutes before answering.
  if (real) await sleep(rand(60000,300000));

  // 3) Three dots appear; the request runs while they animate.
  chat.typing = true; syncTyping();
  const started = Date.now();
  let queue;
  try{
    const res = await fetchReply(chat);
    queue = res.parts.map(text => ({ text }));
    if (res.stickerUrl) queue.push({ sticker: res.stickerUrl, q: res.stickerQ });
  }catch(err){
    chat.typing = false; syncTyping();
    if(activeId===chat.id) addBubble("incoming",friendlyError(err));
    toast("Siya couldn't reply. Check the setup.");
    return false;
  }
  // Typing lasts at least a believable moment, longer for longer texts.
  const typingTime = item => item.sticker ? rand(800,1600) : rand(1500,3000) + Math.min(item.text.length*25,3000);
  await sleep(Math.max(0, typingTime(queue[0]) - (Date.now()-started)));
  chat.typing = false; syncTyping();
  deliver(chat, queue[0]);

  // Double text / sticker: dots appear again before each extra bubble.
  for (const item of queue.slice(1)) {
    await showTypingFor(chat, item.sticker ? rand(800,1600) : rand(1200,2200) + Math.min(item.text.length*25,2500));
    deliver(chat, item);
  }
  return true;
}

async function sendMessage(text,image=null){
  const chat=chats.find(c=>c.id===activeId);
  if(!chat||(!text.trim()&&!image))return;
  chat.messages=chat.messages||[];
  const msg={from:"me",text:text.trim(),time:nowTime(),seen:false};
  if(image){ msg.image=image; msg.photo=true; }
  chat.messages.push(msg);
  addBubble("outgoing",msg.text,msg.time,true,msg);
  setPreview(chat,"You: "+(image?"📷 "+(msg.text||"Photo"):msg.text));
  if(chat.id!=="siya")return;

  // Already waiting to reply: this message is picked up by the same cycle.
  if(chat.pending){
    if(chat.seenDone) setTimeout(()=>markSeen(chat),rand(800,2500));
    return;
  }
  runReplies(chat);
}

// Runs reply cycles until every message is answered. Stops on error (no retry loop).
async function runReplies(chat){
  if(chat.pending) return;
  chat.pending=true;
  try{
    let ok = true;
    while(ok && chat.messages[chat.messages.length-1]?.from==="me" && localStorage.getItem("siya_gemini_api_key")){
      ok = await replyCycle(chat);
    }
    if(!localStorage.getItem("siya_gemini_api_key") && chat.messages[chat.messages.length-1]?.from==="me"){
      if(activeId===chat.id) addBubble("incoming",friendlyError(new Error("NO_KEY")));
    }
  } finally {
    chat.pending=false; chat.typing=false; syncTyping();
  }
}
// ---- Photo attach ----
const imageInput = document.getElementById("imageInput");
const attachPreview = document.getElementById("attachPreview");
const attachThumb = document.getElementById("attachThumb");
let pendingImage = null;
function setPendingImage(dataUrl){
  pendingImage = dataUrl;
  attachPreview.classList.toggle("hidden", !dataUrl);
  attachThumb.src = dataUrl || "";
  input.placeholder = dataUrl ? "Add a caption…" : "Message";
}
function fileToDataURL(file){
  return new Promise((resolve,reject)=>{
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 800 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width*scale); c.height = Math.round(img.height*scale);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg",0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}
document.getElementById("attachBtn").addEventListener("click",()=>imageInput.click());
imageInput.addEventListener("change", async () => {
  const file = imageInput.files && imageInput.files[0];
  imageInput.value = "";
  if (!file) return;
  try{ setPendingImage(await fileToDataURL(file)); input.focus(); }
  catch(e){ toast("Couldn't open that image. Try a JPG or PNG."); }
});
document.getElementById("attachRemove").addEventListener("click",()=>setPendingImage(null));

document.getElementById("messageForm").addEventListener("submit",e=>{
  e.preventDefault();
  const text=input.value;
  if(!text.trim()&&!pendingImage)return;
  const image=pendingImage;
  input.value="";
  setPendingImage(null);
  sendMessage(text,image);
});
searchInput.addEventListener("input",()=>renderList(searchInput.value));
document.getElementById("backBtn").addEventListener("click",()=>document.body.classList.remove("chat-open"));
const newChatBtn = document.getElementById("newChatBtn");
if (newChatBtn) newChatBtn.addEventListener("click",()=>toast("Your chats are ready. Select a conversation."));
document.querySelectorAll(".filter").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".filter").forEach(b=>b.classList.remove("active"));
  btn.classList.add("active");
  if(btn.textContent!=="All")toast(btn.textContent+" filter is a visual demo.");
}));
renderList();


// API key settings: the key is masked by default and stored only in this browser.
const settingsBackdrop = document.getElementById("settingsBackdrop");
const apiKeyInput = document.getElementById("apiKeyInput");
const keyStatus = document.getElementById("keyStatus");
const modelSelect = document.getElementById("modelSelect");
const delayToggle = document.getElementById("delayToggle");
const notifyToggle = document.getElementById("notifyToggle");
const stickerToggle = document.getElementById("stickerToggle");
const giphyKeyInput = document.getElementById("giphyKeyInput");
const giphyStatus = document.getElementById("giphyStatus");
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
function refreshKeyStatus(){
  const saved = localStorage.getItem("siya_gemini_api_key");
  keyStatus.textContent = saved ? "Key saved on this device: " + saved.slice(0,4) + "••••" + saved.slice(-4) : "No API key saved on this device.";
  modelSelect.value = localStorage.getItem("siya_gemini_model") || DEFAULT_MODEL;
  delayToggle.checked = realisticDelayOn();
  stickerToggle.checked = localStorage.getItem("siya_stickers") !== "0";
  const g = localStorage.getItem("siya_giphy_key");
  giphyStatus.textContent = g ? "GIPHY key saved: " + g.slice(0,3) + "••••" + g.slice(-3) : "No GIPHY key saved. Stickers are off until you add one.";
  notifyToggle.checked = notifyEnabled() && notifySupported() && Notification.permission === "granted";
}
function openSettings(){
  apiKeyInput.value = "";
  giphyKeyInput.value = "";
  apiKeyInput.type = "password";
  document.getElementById("toggleKeyVisibility").textContent = "Show";
  refreshKeyStatus();
  settingsBackdrop.classList.remove("hidden");
  apiKeyInput.focus();
}
function closeSettings(){ settingsBackdrop.classList.add("hidden"); }
document.getElementById("settingsBtn").addEventListener("click",openSettings);
document.getElementById("closeSettings").addEventListener("click",closeSettings);
settingsBackdrop.addEventListener("click",e=>{if(e.target===settingsBackdrop)closeSettings();});
document.getElementById("toggleKeyVisibility").addEventListener("click",()=>{
  const show=apiKeyInput.type==="password";
  apiKeyInput.type=show?"text":"password";
  document.getElementById("toggleKeyVisibility").textContent=show?"Hide":"Show";
});
document.getElementById("saveKeyBtn").addEventListener("click",()=>{
  const value=apiKeyInput.value.trim();
  if(value) localStorage.setItem("siya_gemini_api_key",value);
  localStorage.setItem("siya_gemini_model",modelSelect.value || DEFAULT_MODEL);
  localStorage.setItem("siya_realistic_delay",delayToggle.checked ? "1" : "0");
  localStorage.setItem("siya_stickers",stickerToggle.checked ? "1" : "0");
  const gk=giphyKeyInput.value.trim();
  if(gk) localStorage.setItem("siya_giphy_key",gk);
  giphyKeyInput.value="";
  apiKeyInput.value="";
  refreshKeyStatus();
  closeSettings();
  toast(value ? "API key and model settings saved." : "Model setting saved. Add an API key to enable Siya's replies.");
});
document.getElementById("removeKeyBtn").addEventListener("click",()=>{
  localStorage.removeItem("siya_gemini_api_key");
  apiKeyInput.value="";
  refreshKeyStatus();
  toast("Gemini API key removed from this browser.");
});

notifyToggle.addEventListener("change", async () => {
  if (!notifyToggle.checked) { localStorage.setItem("siya_notify","0"); return; }
  if (!notifySupported()) { notifyToggle.checked = false; toast("This browser doesn't support notifications."); return; }
  let perm = Notification.permission;
  if (perm === "default") perm = await Notification.requestPermission();
  if (perm === "granted") { localStorage.setItem("siya_notify","1"); toast("Notifications on."); }
  else { notifyToggle.checked = false; localStorage.setItem("siya_notify","0"); toast("Notification permission was blocked in browser settings."); }
});
document.getElementById("clearChatsBtn").addEventListener("click", () => {
  if (!confirm("Delete all saved chats on this device? Your API key stays.")) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
});

// Pick up where we left off: if your last message to Siya was never answered, she replies now.
{
  const siya = chats.find(c => c.id === "siya");
  if (siya && siya.messages && siya.messages[siya.messages.length-1]?.from === "me") runReplies(siya);
}

document.getElementById("removeGiphyBtn").addEventListener("click",()=>{
  localStorage.removeItem("siya_giphy_key");
  giphyKeyInput.value="";
  refreshKeyStatus();
  toast("GIPHY key removed. Stickers are off.");
});

// ---- Full-size photo viewer (profile picture, sent photos, stickers) ----
const viewer = document.getElementById("viewer");
const viewerImg = document.getElementById("viewerImg");
const viewerTitle = document.getElementById("viewerTitle");
function openViewer(src,title){
  if(!src) return;
  viewerImg.src = src;
  viewerTitle.textContent = title || "";
  viewer.classList.remove("hidden");
}
function closeViewer(){ viewer.classList.add("hidden"); viewerImg.src = ""; }
document.getElementById("activeAvatar").addEventListener("click",()=>{
  const chat = chats.find(c=>c.id===activeId);
  if(chat) openViewer(chat.avatar, chat.name);
});
messagesEl.addEventListener("click",e=>{
  const img = e.target.closest && e.target.closest(".bubble-img, .sticker-img");
  if(img) openViewer(img.src, "");
});
document.getElementById("viewerClose").addEventListener("click",closeViewer);
viewer.addEventListener("click",e=>{ if(e.target===viewer) closeViewer(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape" && !viewer.classList.contains("hidden")) closeViewer(); });
