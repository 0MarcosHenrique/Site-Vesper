import fs from 'node:fs';

const pages = await (await fetch('http://127.0.0.1:9233/json/list')).json();
const page = pages.find(item => item.type === 'page' && item.url.includes('127.0.0.1:8765'));
if (!page) throw new Error('Test page not found');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let id = 0;
const pending = new Map();
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (!message.id) return;
  const task = pending.get(message.id);
  if (!task) return;
  pending.delete(message.id);
  message.error ? task.reject(new Error(message.error.message)) : task.resolve(message.result);
};
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const next = ++id;
    pending.set(next, { resolve, reject });
    socket.send(JSON.stringify({ id: next, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function sample(label, y, file) {
  await evaluate(`window.scrollTo({top:${y},behavior:'instant'})`);
  await delay(110);
  const values = await evaluate(`(() => {
    const style = selector => {
      const el = document.querySelector(selector);
      const s = getComputedStyle(el);
      return {opacity:s.opacity, transform:s.transform, top:Math.round(el.getBoundingClientRect().top)};
    };
    return { y:Math.round(scrollY), width:innerWidth, hero:style('.hero'), room:style('.hero__showroom'), civic:style('.vehicle--civic'), raptor:style('.vehicle--raptor'), stage:style('.hero__stage'), intro:style('.showcase__intro'), card:style('.showcase__card'), horizontalOverflow:document.documentElement.scrollWidth > innerWidth };
  })()`);
  const result = await send('Page.captureScreenshot', { format:'png', captureBeyondViewport:false });
  fs.writeFileSync(file, Buffer.from(result.data, 'base64'));
  console.log(label, JSON.stringify(values));
}
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width:1440, height:900, deviceScaleFactor:1, mobile:false });
await evaluate("document.documentElement.style.scrollBehavior='auto'");
await sample('desktop-top', 0, 'desktop-top.png');
await sample('desktop-slow-1', 150, 'desktop-slow-1.png');
await sample('desktop-slow-2', 400, 'desktop-slow-2.png');
await sample('desktop-catalog', 850, 'desktop-catalog.png');
await sample('desktop-reverse', 200, 'desktop-reverse.png');
await sample('desktop-fast', 1400, 'desktop-fast.png');
await send('Emulation.setDeviceMetricsOverride', { width:390, height:844, deviceScaleFactor:1, mobile:true });
await evaluate('window.scrollTo({top:0,behavior:"instant"})');
await delay(200);
await sample('mobile-top', 0, 'mobile-top.png');
await sample('mobile-middle', 420, 'mobile-middle.png');
await sample('mobile-catalog', 850, 'mobile-catalog.png');
await sample('mobile-reverse', 200, 'mobile-reverse.png');
await send('Emulation.setEmulatedMedia', { features:[{name:'prefers-reduced-motion',value:'reduce'}] });
await sample('reduced-motion', 420, 'reduced-motion.png');
socket.close();
