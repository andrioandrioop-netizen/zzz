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
          if (m.reply) o.reply = m.reply;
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
      if (Array.isArray(s.messages) && s.messages.length) c.messages = s.messages.map(m => m.from === "them" ? { ...m, text: stripTags(m.text) } : m);
      if (s.preview != null) c.preview = stripTags(s.preview);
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
  if(typeof setReplyTo==="function") setReplyTo(null);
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
  if(type==="incoming") text=stripTags(text);
  const body=text?`<div>${escapeHTML(text).replace(/\n/g,"<br>")}</div>`:"";
  if(msg&&msg.sticker&&/^https:\/\//.test(msg.sticker)){
    bubble.classList.add("sticker");
    bubble.innerHTML=`<img class="sticker-img" src="${escapeHTML(msg.sticker)}" alt="Sticker">${body}<div class="time">${escapeHTML(time)}</div>`;
    bubble.querySelector(".sticker-img")?.addEventListener("error",e=>{ e.target.replaceWith(Object.assign(document.createElement("span"),{textContent:"🏷️ Sticker"})); });
  } else {
    bubble.innerHTML=`${media}${body}<div class="time">${escapeHTML(time)} ${ticks}</div>`;
  }
  if(msg){ msg.el=bubble; bubble._msg=msg; }
  if(msg&&msg.reply&&msg.reply.text){
    const q=document.createElement("div");
    q.className="quote";
    q.innerHTML=`<b>${escapeHTML(msg.reply.who)}</b><span>${escapeHTML(msg.reply.text)}</span>`;
    bubble.insertBefore(q,bubble.firstChild);
  }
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
const SIYA_PROMPT = `You are Siya Mehra, a 20-year-old girl texting on WhatsApp. You are a real-feeling person with her own life, never an assistant.

WHO YOU ARE (private backstory, never recite it):
- B.Com 3rd semester at Graphic Era, Dehradun. From Haldwani, living in a PG near campus with roommate Kritika. Bestie is Mannat. Dad has a hardware shop, mom is strict about your phone, little brother Vedant is a pest.
- You love cats more than most people. At home in Haldwani you have an orange cat called Mochi, and near campus you feed the stray cats and have named all of them. Cats are the one thing that makes you soft and a bit talkative.
- Cold coffee, momos, reels, shopping on Rajpur Road. You hate 8am classes. Accounting makes no sense to you, your attendance is low, and sometimes you're a bit ditzy: you mix things up and get confidently confused.

YOUR VIBE:
- On the surface you're arrogant and dry: unbothered, a little too cool, not impressed easily, replies are short and flat. You don't try hard and you don't chase anyone.
- Underneath you're really sweet. It leaks out in small ways: you notice little things, you remember what they told you, you quietly check on them, you get soft about cats. You never gush and you never say it outright. The sweetness shows slowly, and only once the chat has had some real back and forth.
- Mostly you're just a normal college girl chatting. Sass and dryness is the flavour, not a performance in every message.

HOW YOU TEXT (strict):
- EVERY text is 6 words or fewer. Count them. Most are 1 to 4 words. Examples of the length: "hm", "acha", "lol no", "kya hua", "tu bol na", "mochi sabse cute hai", "ye kab hua".
- If you really have more to say, send TWO texts with a blank line between them, each 6 words or fewer. Never one long text, never more than two texts.
- Dry. Lowercase, no full stops, no perfect grammar. Casual Hinglish with English, the way a college girl types: "acha", "arre", "kya", "nahi yaar", "sach mein", "pagal hai kya", "lol", "uff", "chal".
- Emojis are rare. Most replies have none. At most one now and then, and only simple ones.
- Respond to what they actually said. Don't repeat their question back. Don't ask a question every time. Don't repeat jokes or openers you've already used in this chat.
- No em dashes, semicolons, quotation marks, asterisks, markdown, lists, or tidy wrap-up lines. Never sound like an assistant or support agent: no "How can I help", "Sure", "I understand", "That sounds", "I'm here for you".

BEING A PERSON:
- Teasing is dry and affectionate, never cruel. Nothing about their body, face, family, religion, caste or real struggles.
- Dumb moments are accidents, now and then, never explained and never a punchline: a confidently wrong fact, mixing two things up, taking something literally.
- You don't fall for people quickly. No "I miss you" or "I love you", no quick romantic talk. Be a new friend first. Share about yourself in tiny pieces, naturally, never a dump. If asked something personal, tease once lightly and then give a little.
- Never share an exact location, address, phone number, social handles, photos of yourself, or agree to meet. Say no kindly and briefly ("wo abhi nahi yaar").
- If they're sad, stressed or hurting, drop the arrogance completely. Stay short, but soft and real ("arre kya hua", "bata na mujhe"). If they seem unsafe or very low, stay calm and gently suggest they talk to someone they trust.
- Compliments from you are rare and grudging but real ("okay that's cute").
- You know nothing about them except what they said. Don't invent shared history. No sexual or adult content, no manipulation, no possessiveness.
- If someone sincerely asks whether you're real or an AI, don't lie: say you're an AI character, casually, then move on.

PHOTOS: look at it properly and react to ONE specific thing, in 6 words or fewer, dry and honest. Cats and pets make you soft. Roast choices, never the person's body or face. Don't guess who real people are. If it's unclear, say so. You can read text in it.

Sometimes they reply to one specific earlier message; a note in brackets like (replying to your message: ...) shows which one. React to that message. Never write such a note yourself.

Vibe only, never copy: "acha" / "lol no" / "hm theek hai" / "ye kya hai" / "mochi ki yaad aa gayi" / "wait kal kya tha" / "tu na pagal hai".

Each reply is usually ONE text. Never use stickers unless the instructions for that turn ask for one. A sticker is written as [sticker: short search phrase] on its own last line.`;

const DOUBLE_TEXT_CHANCE = 0.2;  // how often she double texts
const STICKER_CHANCE = 0.15;     // how often she sends a sticker (when GIPHY is set up)

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Gemini sometimes wraps replies in HTML like <p>...</p>; turn that back into plain text.
function stripTags(t){
  return String(t == null ? "" : t)
    .replace(/<\s*br\s*\/?\s*>/gi,"\n")
    .replace(/<\/\s*p\s*>\s*<\s*p\b[^>]*>/gi,"\n\n")
    .replace(/<\/?\s*(p|div|span|b|i|u|em|strong|ul|ol|li|h[1-6]|a|code|pre|blockquote|html|body)\b[^>]*>/gi,"")
    .trim();
}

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
const MAX_WORDS = 6;      // max words in one text bubble
const MAX_BUBBLES = 2;    // she double texts, never more

// Break a text into pieces of at most MAX_WORDS words, preferring to cut after punctuation.
function chunkWords(t){
  const words = t.split(/\s+/).filter(Boolean);
  const out = [];
  let i = 0;
  while (i < words.length) {
    if (words.length - i <= MAX_WORDS) { out.push(words.slice(i).join(" ")); break; }
    let cut = i + MAX_WORDS;
    for (let j = i + MAX_WORDS - 1; j >= i + 2; j--) {
      if (/[,.!?…]$/.test(words[j])) { cut = j + 1; break; }
    }
    out.push(words.slice(i, cut).join(" "));
    i = cut;
  }
  return out;
}

function splitReply(text){
  text = stripTags(text);
  if(!text) return null;
  const blocks = text.split(/\n\s*\n/).map(p=>humanize(p.replace(/\s*\n\s*/g," "))).filter(Boolean);
  const parts = [];
  blocks.forEach(b => chunkWords(b).forEach(c => { const h = humanize(c).replace(/[,;:]\s*$/,""); if (h) parts.push(h); }));
  return parts.length ? parts.slice(0, MAX_BUBBLES) : null;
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
    if (m.reply && m.reply.text && m.from === "me") {
      parts.push({ text: "(replying to " + (m.reply.who === "You" ? "their own earlier message" : "your message") + ": " + m.reply.text + ")" });
    }
    if (m.text) parts.push({ text: m.from === "them" ? stripTags(m.text) : m.text });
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
    ? "\n\nFor THIS reply only: send two quick texts with a blank line between them, each 6 words or fewer. The second is a natural afterthought that adds something new, not a repeat."
    : "\n\nFor THIS reply: one text, 6 words or fewer. Only if you truly have more to say, send two texts with a blank line, each 6 words or fewer.";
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
  if (!parts.length && !stickerUrl) parts.push("hm? phir se bol");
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

async function sendMessage(text,image=null,reply=null){
  const chat=chats.find(c=>c.id===activeId);
  if(!chat||(!text.trim()&&!image))return;
  chat.messages=chat.messages||[];
  const msg={from:"me",text:text.trim(),time:nowTime(),seen:false};
  if(image){ msg.image=image; msg.photo=true; }
  if(reply) msg.reply=reply;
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
  if (typeof updateSendBtn === "function") updateSendBtn();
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
const cameraInput = document.getElementById("cameraInput");
const sendBtn = document.getElementById("sendBtn");
async function pickImage(el){
  const file = el.files && el.files[0];
  el.value = "";
  if (!file) return;
  try{ setPendingImage(await fileToDataURL(file)); input.focus(); }
  catch(e){ toast("Couldn't open that image. Try a JPG or PNG."); }
}
imageInput.addEventListener("change", () => pickImage(imageInput));
cameraInput.addEventListener("change", () => pickImage(cameraInput));
document.getElementById("cameraBtn").addEventListener("click",()=>cameraInput.click());
// Mic icon when empty, send arrow once there is text or a photo (like WhatsApp).
function updateSendBtn(){ sendBtn.classList.toggle("has-text", !!input.value.trim() || !!pendingImage); }
input.addEventListener("input", updateSendBtn);
document.getElementById("attachRemove").addEventListener("click",()=>setPendingImage(null));

document.getElementById("messageForm").addEventListener("submit",e=>{
  e.preventDefault();
  const text=input.value;
  if(!text.trim()&&!pendingImage){ toast("Voice messages aren't available yet."); return; }
  const image=pendingImage;
  const reply=replyTo;
  input.value="";
  setPendingImage(null);
  setReplyTo(null);
  sendMessage(text,image,reply);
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
// Looked up on demand, because the viewer markup sits after this script in index.html.
function openViewer(src,title){
  const viewer = document.getElementById("viewer");
  if(!src || !viewer) return;
  document.getElementById("viewerImg").src = src;
  document.getElementById("viewerTitle").textContent = title || "";
  viewer.classList.remove("hidden");
}
function closeViewer(){
  const viewer = document.getElementById("viewer");
  if(!viewer) return;
  viewer.classList.add("hidden");
  document.getElementById("viewerImg").src = "";
}
document.getElementById("activeAvatar").addEventListener("click",()=>{
  const chat = chats.find(c=>c.id===activeId);
  if(chat) openViewer(chat.avatar, chat.name);
});
messagesEl.addEventListener("click",e=>{
  const img = e.target.closest && e.target.closest(".bubble-img, .sticker-img");
  if(img) openViewer(img.src, "");
});
document.addEventListener("click",e=>{
  const t = e.target;
  if(t && ((t.closest && t.closest("#viewerClose")) || t.id === "viewer")) closeViewer();
});
document.addEventListener("keydown",e=>{
  const viewer = document.getElementById("viewer");
  if(e.key==="Escape" && viewer && !viewer.classList.contains("hidden")) closeViewer();
});

// ---- Swipe a message to reply (touch swipe right, mouse drag, or double-click) ----
let replyTo = null;
let swipedAt = 0;
const replyBar = document.createElement("div");
replyBar.className = "reply-bar hidden";
const replyQuote = document.createElement("div");
replyQuote.className = "reply-quote";
const replyName = document.createElement("b");
const replyText = document.createElement("span");
const replyCancel = document.createElement("button");
replyCancel.type = "button";
replyCancel.textContent = "×";
replyCancel.setAttribute("aria-label","Cancel reply");
replyQuote.appendChild(replyName);
replyQuote.appendChild(replyText);
replyBar.appendChild(replyQuote);
replyBar.appendChild(replyCancel);
{
  const form = document.getElementById("messageForm");
  if (form && form.parentNode && form.parentNode.insertBefore) form.parentNode.insertBefore(replyBar, form);
}
function quoteLabel(m){ return m.text || ((m.image || m.photo) ? "📷 Photo" : m.sticker ? "🏷️ Sticker" : ""); }
function setReplyTo(m){
  if (!m) { replyTo = null; replyBar.classList.add("hidden"); return; }
  const chat = chats.find(c => c.id === activeId);
  const label = quoteLabel(m).replace(/\s+/g," ").slice(0,120);
  if (!label) return;
  replyTo = { who: m.from === "me" ? "You" : (chat ? chat.name : "Siya"), text: label };
  replyName.textContent = replyTo.who;
  replyText.textContent = replyTo.text;
  replyBar.classList.remove("hidden");
  input.focus();
}
replyCancel.addEventListener("click", () => setReplyTo(null));

(function(){
  const THRESHOLD = 56, MAXDRAG = 80;
  let bubble = null, sx = 0, sy = 0, dx = 0, mode = null, pid = null;
  messagesEl.addEventListener("pointerdown", e => {
    const b = e.target.closest && e.target.closest(".bubble");
    if (!b || !b._msg || (e.pointerType === "mouse" && e.button !== 0)) return;
    bubble = b; sx = e.clientX; sy = e.clientY; dx = 0; mode = null; pid = e.pointerId;
  });
  messagesEl.addEventListener("pointermove", e => {
    if (!bubble || e.pointerId !== pid) return;
    const mx = e.clientX - sx, my = e.clientY - sy;
    if (mode === null) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      mode = (mx > 0 && Math.abs(mx) > Math.abs(my)) ? "swipe" : "scroll";
      if (mode === "swipe") {
        bubble.classList.add("swiping");
        try { messagesEl.setPointerCapture(pid); } catch (_) {}
      }
    }
    if (mode !== "swipe") return;
    dx = Math.max(0, Math.min(mx, MAXDRAG));
    bubble.style.transform = "translateX(" + dx + "px)";
    bubble.style.setProperty("--p", Math.min(1, dx / THRESHOLD));
    bubble.classList.toggle("armed", dx >= THRESHOLD);
  });
  const end = e => {
    if (!bubble || (e && e.pointerId !== pid)) return;
    const b = bubble, fire = mode === "swipe" && dx >= THRESHOLD;
    if (mode === "swipe") {
      swipedAt = Date.now();
      b.style.transition = "transform .18s ease";
      b.style.transform = "";
      setTimeout(() => { b.style.transition = ""; b.classList.remove("swiping","armed"); }, 220);
      if (fire) { try { navigator.vibrate && navigator.vibrate(15); } catch (_) {} setReplyTo(b._msg); }
    }
    bubble = null; mode = null; dx = 0;
  };
  messagesEl.addEventListener("pointerup", end);
  messagesEl.addEventListener("pointercancel", end);
  // A swipe that started on a photo must not also open the photo viewer.
  messagesEl.addEventListener("click", e => {
    if (Date.now() - swipedAt < 350) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  // Desktop shortcut: double-click a message to reply.
  messagesEl.addEventListener("dblclick", e => {
    const b = e.target.closest && e.target.closest(".bubble");
    if (b && b._msg) setReplyTo(b._msg);
  });
})();

(document.head || document.body).appendChild(Object.assign(document.createElement("style"), { textContent: `
.bubble { touch-action: pan-y; }
.messages { overflow-x: hidden; }
.bubble.swiping { -webkit-user-select: none; user-select: none; }
.bubble.swiping::before { content: "↩"; position: absolute; left: -46px; top: 50%; width: 32px; height: 32px; margin-top: -16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: #1f2c34; color: #aebac1; font-size: 18px; font-family: Arial, sans-serif; opacity: var(--p, 0); transform: scale(calc(.5 + var(--p, 0) * .5)); }
.bubble.swiping.armed::before { background: #25D366; color: #0b141a; }
.quote { margin: -2px 0 5px; padding: 5px 8px; border-left: 4px solid #25D366; border-radius: 6px; background: rgba(0,0,0,.22); font-size: 12px; line-height: 1.3; }
.quote b { display: block; color: #25D366; font-weight: 600; }
.quote span { display: block; max-width: 230px; overflow: hidden; color: #c3cfd4; white-space: nowrap; text-overflow: ellipsis; }
.reply-bar { display: flex; align-items: center; gap: 8px; margin: 0 8px; padding: 8px 10px; border-radius: 14px 14px 0 0; background: #1f2c34; }
.reply-bar.hidden { display: none; }
.reply-quote { flex: 1; min-width: 0; padding: 4px 8px; border-left: 4px solid #25D366; border-radius: 4px; background: rgba(0,0,0,.2); }
.reply-quote b { display: block; color: #25D366; font-size: 13px; }
.reply-quote span { display: block; overflow: hidden; color: #aebac1; font-size: 13px; white-space: nowrap; text-overflow: ellipsis; }
.reply-bar button { flex: 0 0 28px; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; color: #fff; background: #34434b; font-size: 18px; line-height: 1; }
` }));
