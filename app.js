const clock = document.getElementById('clock');
const response = document.getElementById('response');
const input = document.getElementById('chatInput');
const sectionTitle = document.getElementById('sectionTitle');

function updateClock(){
  const now = new Date();
  clock.textContent = now.toLocaleTimeString('es-MX',{hour12:false});
}
setInterval(updateClock,1000); updateClock();

function say(text){
  if('speechSynthesis' in window){
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang='es-MX'; utterance.rate=.94; utterance.pitch=.78;
    speechSynthesis.speak(utterance);
  }
}
function showResponse(text, speak=false){ response.textContent=`JARVIS: ${text}`; if(speak) say(text); }
function runCommand(command){
  input.value = command;
  showResponse(`Entendido. Preparando “${command}”...`, true);
  setTimeout(()=>showResponse('Esta función se conectará a tu servicio en la siguiente etapa.'),1800);
}

async function loadWeather(){
  const temp=document.getElementById('temperature'), text=document.getElementById('weatherText');
  try{
    const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=19.4326&longitude=-99.1332&current=temperature_2m,relative_humidity_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=America%2FMexico_City');
    const d=await r.json(); const c=d.current, daily=d.daily;
    const labels={0:'Despejado',1:'Principalmente despejado',2:'Parcialmente nublado',3:'Nublado',45:'Niebla',51:'Llovizna',61:'Lluvia',71:'Nieve',80:'Chubascos',95:'Tormenta'};
    temp.textContent=`${Math.round(c.temperature_2m)}°`; text.textContent=`${labels[c.weather_code]||'Condiciones variables'} · Ciudad de México`;
    document.getElementById('maxTemp').textContent=`Máx. ${Math.round(daily.temperature_2m_max[0])}°`;
    document.getElementById('minTemp').textContent=`Mín. ${Math.round(daily.temperature_2m_min[0])}°`;
    document.getElementById('humidity').textContent=`Humedad ${c.relative_humidity_2m}%`;
  }catch(e){text.textContent='Conecta internet para actualizar';}
}
async function loadRate(){
  const rate=document.getElementById('dollarRate'), label=document.getElementById('rateText');
  try{
    const r=await fetch('https://open.er-api.com/v6/latest/USD'); const d=await r.json();
    rate.textContent=`$${Number(d.rates.MXN).toFixed(2)}`; label.textContent='Pesos mexicanos por dólar';
    document.getElementById('rateUpdated').textContent=`Actualizado: ${new Date().toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}`;
  }catch(e){label.textContent='No se pudo actualizar';}
}
async function loadNews(){
  const headline=document.getElementById('newsHeadline'), label=document.getElementById('newsText');
  try{
    const r=await fetch('https://feeds.bbci.co.uk/mundo/rss.xml'); const xml=await r.text();
    const doc=new DOMParser().parseFromString(xml,'text/xml'); const item=doc.querySelector('item');
    if(!item) throw new Error('sin noticias');
    headline.textContent=item.querySelector('title')?.textContent || 'Noticias disponibles';
    label.textContent='Fuente: BBC Mundo · actualizado en internet';
  }catch(e){headline.textContent='Consulta las noticias con Jarvis';label.textContent='Pulsa el botón para actualizar cuando tengas conexión.';}
}
loadWeather(); loadRate(); loadNews();
document.getElementById('refreshRate').addEventListener('click',()=>{loadRate();showResponse('Actualizando el precio del dólar.',true)});
document.getElementById('newsButton').addEventListener('click',()=>{loadNews();showResponse('Actualizando las noticias.',true)});

document.querySelectorAll('[data-command]').forEach(btn=>btn.addEventListener('click',()=>runCommand(btn.dataset.command)));
document.getElementById('sendButton').addEventListener('click',()=>{
  const command=input.value.trim();
  if(command) runCommand(command); else showResponse('Escribe un comando para comenzar.');
});
input.addEventListener('keydown',e=>{if(e.key==='Enter')document.getElementById('sendButton').click()});

const mic=document.getElementById('micButton');
mic.addEventListener('click',()=>{
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition){showResponse('Tu navegador no permite reconocimiento de voz, pero sí puedo responder con voz.',true);return;}
  const recognition=new Recognition(); recognition.lang='es-MX'; recognition.interimResults=false;
  mic.classList.add('listening'); showResponse('Te escucho...');
  recognition.onresult=e=>{input.value=e.results[0][0].transcript;runCommand(input.value)};
  recognition.onerror=()=>showResponse('No logré escuchar el comando. Intenta otra vez.');
  recognition.onend=()=>mic.classList.remove('listening'); recognition.start();
});

document.getElementById('playButton').addEventListener('click',()=>showResponse('Spotify está listo para buscar música.',true));
document.querySelectorAll('.connect').forEach(btn=>btn.addEventListener('click',()=>{
  const service=btn.parentElement.querySelector('strong').textContent;
  showResponse(`La conexión con ${service} se configurará cuando autorices tu cuenta.`);
}));

document.getElementById('translateButton').addEventListener('click',async()=>{
  const text=document.getElementById('translationInput').value.trim(); const result=document.getElementById('translationResult');
  if(!text){result.textContent='Escribe una frase para traducir.';return;}
  const from=document.getElementById('fromLang').value, to=document.getElementById('toLang').value;
  result.textContent='Traduciendo...';
  try{
    const r=await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`); const d=await r.json();
    result.textContent=d.responseData?.translatedText || 'No encontré una traducción.';
  }catch(e){result.textContent='No se pudo conectar al traductor.';}
});

document.querySelectorAll('.nav-item').forEach(item=>item.addEventListener('click',()=>{
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active')); item.classList.add('active');
  const section=item.dataset.section; sectionTitle.textContent=section==='Inicio'?'Buenos días, Emilio':section;
  showResponse(`Módulo ${section} seleccionado.`);
}));
