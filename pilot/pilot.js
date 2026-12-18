const large = document.getElementById('large');
large.onclick = () => large.setAttribute('aria-pressed', String(document.documentElement.classList.toggle('big')));
const speak = document.getElementById('speak');
const speech = window.speechSynthesis;
if (!speech) speak.hidden = true;
else {
  let current;
  const stop = () => { current = null; speech.cancel(); speak.textContent = 'Read aloud'; };
  speak.onclick = () => {
    if (current) return stop();
    const voice = speech.getVoices().find(v => v.localService && v.lang.startsWith('en'));
    if (!voice) { speak.textContent = 'No local voice found'; return; }
    current = new SpeechSynthesisUtterance(document.querySelector('main').innerText);
    current.voice = voice;
    current.onend = current.onerror = event => { if (event.target === current) stop(); };
    speak.textContent = 'Stop reading';
    speech.speak(current);
  };
  window.addEventListener('pagehide',stop);
}
