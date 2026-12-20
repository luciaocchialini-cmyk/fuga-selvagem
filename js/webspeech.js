// Ditado pelo microfone com a fala do próprio navegador (usado no app fora do Claude).
// Tem a mesma forma do ditado do Claude: start, stop, onPartial, onFinal e onState.
export function webDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  let rec = null;
  let onP = () => {}, onF = () => {}, onS = () => {};
  return {
    onPartial(f) { onP = f; },
    onFinal(f) { onF = f; },
    onState(f) { onS = f; },
    start() {
      return new Promise((resolve, reject) => {
        try {
          rec = new SR();
          rec.lang = 'pt-BR';
          rec.interimResults = true;
          rec.continuous = false;
          rec.onstart = () => { onS({ state: 'listening' }); resolve(); };
          rec.onresult = (e) => {
            let fin = '', part = '';
            for (let i = e.resultIndex; i < e.results.length; i++) {
              const r = e.results[i];
              if (r.isFinal) fin += r[0].transcript; else part += r[0].transcript;
            }
            if (fin.trim()) onF({ text: fin.trim() });
            else if (part.trim()) onP({ text: part.trim() });
          };
          rec.onerror = (e) => {
            const reason = /not-allowed|service-not-allowed/.test(e.error) ? 'not_granted' : e.error;
            onS({ state: 'idle', reason });
            if (reason === 'not_granted') reject({ code: 'not_granted' });
          };
          rec.onend = () => { rec = null; onS({ state: 'idle' }); };
          rec.start();
        } catch (err) {
          rec = null;
          onS({ state: 'idle' });
          reject(err);
        }
      });
    },
    stop() {
      try { if (rec) rec.stop(); } catch (_) {}
      return Promise.resolve();
    },
  };
}
