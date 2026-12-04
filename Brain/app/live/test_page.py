"""A plain page for testing live transcription in the browser, served only when ENVIRONMENT=local.
It does what the recording room will do: get a ticket, capture the microphone, convert it to 16 kHz, stream
~100 ms PCM chunks, and show interim and final words. Open http://localhost:8001/v1/dev/live
"""

PAGE = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>KHAMEO Brain · Live test</title>
<style>
  body { font: 15px/1.5 system-ui, sans-serif; max-width: 760px; margin: 40px auto; color: #1A2320; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  p.hint { color: #59625E; margin: 0 0 20px; }
  .bar { display: flex; gap: 8px; align-items: center; margin-bottom: 16px; }
  button { height: 36px; padding: 0 16px; border-radius: 999px; border: 1px solid #ccc; background: #fff; font-weight: 600; cursor: pointer; }
  button.main { background: #154A42; color: #fff; border-color: #154A42; }
  button:disabled { opacity: .4; cursor: default; }
  #state { margin-left: auto; font-size: 13px; color: #59625E; }
  #transcript { min-height: 220px; border: 1px solid #e5e2dc; border-radius: 16px; padding: 16px; background: #F6F5F2; }
  .paragraph { margin: 0 0 12px; }
  .paragraph small { display: block; color: #59625E; font-size: 12px; }
  .interim { color: #59625E; font-style: italic; }
  details { margin-top: 16px; font-size: 13px; color: #59625E; }
  #log { margin-top: 8px; font: 12px ui-monospace, monospace; color: #59625E; white-space: pre-wrap; }
</style>
</head>
<body>
<h1>Live transcription test</h1>
<p class="hint">Speak in English, Filipino or Taglish. Fillers like “ano” and “um” should stay in the text.</p>
<div class="bar">
  <button id="start" class="main">Start</button>
  <button id="pause" disabled>Pause</button>
  <button id="stop" disabled>Stop</button>
  <span id="state">Not started</span>
</div>
<div id="transcript"><div id="finals"></div><p class="interim" id="notice"></p></div>
<details><summary>Messages from the Brain (for debugging)</summary><div id="log"></div></details>

<script>
const $ = (id) => document.getElementById(id);
let socket, context, source, worklet, stream, paused = false, saved = false;

// The transcript reads as paragraphs, not one row per settled line. A new paragraph starts after a sentence
// once the current one has PARAGRAPH_WORDS words, after MAX_WORDS words in any case, after a long gap, or after
// Pause. The words still changing show in grey at the end of the current paragraph.
const PARAGRAPH_WORDS = 40, MAX_WORDS = 80, GAP_MS = 20000;
let paragraph = null, paragraphWords = 0, lastAt = -Infinity, lastEnded = false, breakNext = false;
const interim = document.createElement('span');
interim.className = 'interim';

// Runs on the audio thread. Takes the microphone at its own rate (often 44.1 or 48 kHz), averages it down to
// 16 kHz mono 16-bit PCM itself (browsers differ in recording at 16 kHz directly), and posts 100 ms chunks.
const WORKLET = `
class Pcm16 extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / 16000;  // input samples per output sample
    this.sum = 0; this.count = 0; this.position = 0;
    this.buffer = new Int16Array(1600); this.length = 0;
  }
  process(inputs) {
    const channel = inputs[0][0];
    if (!channel) return true;
    for (let i = 0; i < channel.length; i++) {
      this.sum += channel[i]; this.count++; this.position++;
      if (this.position < this.step) continue;
      this.position -= this.step;
      const sample = Math.max(-1, Math.min(1, this.sum / this.count));
      this.sum = 0; this.count = 0;
      this.buffer[this.length++] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      if (this.length === this.buffer.length) {
        this.port.postMessage(this.buffer.buffer.slice(0));
        this.length = 0;
      }
    }
    return true;
  }
}
registerProcessor('pcm16', Pcm16);`;

function log(text) { $('log').textContent = text + '\n' + $('log').textContent; }
function setState(text) { $('state').textContent = text; }

async function start() {
  $('start').disabled = true;
  saved = false;
  $('finals').textContent = '';
  paragraph = null; paragraphWords = 0; lastAt = -Infinity; breakNext = false;
  const runId = 'dev-' + Date.now();
  const ticket = (await (await fetch('/v1/dev/ticket', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ run_id: runId }),
  })).json()).ticket;
  if (!ticket) { setState('No ticket: set TICKET_SECRET in .env'); $('start').disabled = false; return; }

  stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  context = new AudioContext();  // the microphone's own rate; the worklet converts to 16 kHz
  await context.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })));
  source = context.createMediaStreamSource(stream);
  worklet = new AudioWorkletNode(context, 'pcm16');

  const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
  socket = new WebSocket(`${scheme}://${location.host}/v1/live?ticket=${encodeURIComponent(ticket)}`);
  socket.binaryType = 'arraybuffer';
  socket.onmessage = (event) => onMessage(JSON.parse(event.data));
  socket.onclose = (event) => { if (!saved) setState('Closed (' + event.code + ')'); cleanUp(); };
  socket.onopen = () => {
    worklet.port.onmessage = (event) => {
      if (!paused && socket.readyState === WebSocket.OPEN) socket.send(event.data);
    };
    source.connect(worklet);
  };
}

function onMessage(message) {
  if (message.type === 'ready') {
    setState('Live · run ' + message.run_id);
    $('pause').disabled = false; $('stop').disabled = false;
    if (!message.transcription) $('notice').textContent = 'Live words are unavailable right now; your recording continues.';
  }
  else if (message.type === 'interim') { showInterim(message.text); }
  else if (message.type === 'final') { addFinal(message); }
  else if (message.type === 'state') {
    setState({ switching: 'Switching streams…', paused: 'Paused', saving: 'Saving…', live: 'Live' }[message.state]);
  }
  else if (message.type === 'stopped') { saved = true; interim.remove(); setState(`Saved · ${(message.recorded_ms / 1000).toFixed(1)}s · ${message.segments} segments`); }
  else if (message.type === 'transcription') {
    $('notice').textContent = message.available ? '' : 'Live words are unavailable right now; your recording continues.';
  }
  else if (message.type === 'error') { setState('Error: ' + message.message); }
  log(JSON.stringify(message));
}

function addFinal(message) {
  const words = message.text.split(/\s+/).filter(Boolean).length;
  const full = paragraphWords + words > MAX_WORDS;
  const longEnough = paragraphWords >= PARAGRAPH_WORDS && lastEnded;
  if (!paragraph || breakNext || full || longEnough || message.at_ms - lastAt > GAP_MS) {
    paragraph = document.createElement('p');
    paragraph.className = 'paragraph';
    paragraph.innerHTML = `<small>${clock(message.at_ms)}</small><span></span>`;
    $('finals').append(paragraph);
    paragraphWords = 0;
    breakNext = false;
  }
  const text = paragraph.querySelector('span');
  text.textContent += (paragraphWords ? ' ' : '') + message.text;
  paragraphWords += words;
  lastAt = message.at_ms;
  lastEnded = /[.?!]$/.test(message.text);
  interim.textContent = '';
  paragraph.append(interim);
}

function showInterim(text) {
  interim.textContent = (paragraphWords && !breakNext ? ' ' : '') + text;
  if (paragraph && !breakNext) paragraph.append(interim);
  else $('finals').append(interim);
}

function clock(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function togglePause() {
  paused = !paused;
  breakNext = true;
  socket.send(JSON.stringify({ type: paused ? 'pause' : 'resume' }));
  $('pause').textContent = paused ? 'Resume' : 'Pause';
}

function stop() {
  socket.send(JSON.stringify({ type: 'stop' }));
  $('pause').disabled = true; $('stop').disabled = true;
  source && source.disconnect();
}

function cleanUp() {
  stream && stream.getTracks().forEach((track) => track.stop());
  context && context.close();
  $('start').disabled = false; $('pause').disabled = true; $('stop').disabled = true;
  $('pause').textContent = 'Pause'; paused = false;
}

$('start').onclick = () => start().catch((error) => { setState('Error: ' + error.message); $('start').disabled = false; });
$('pause').onclick = togglePause;
$('stop').onclick = stop;
</script>
</body>
</html>
"""