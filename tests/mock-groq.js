'use strict';
// Faux service Groq pour les tests : répond en s'appuyant uniquement sur la FAQ transmise dans le message système,
// comme le ferait le modèle. Permet de vérifier qu'une correction de la FAQ est bien reprise par la bulle.
const http = require('node:http');
const port = Number(process.argv[2] || 3211);
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ');
http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    if (req.url === '/health') return res.end('ok');
    res.setHeader('Content-Type', 'application/json');
    // Catalogue : les anciens modèles Llama sont retirés (comme chez Groq depuis août 2026)
    if (req.url === '/v1/models') return res.end(JSON.stringify({ data: [{ id: 'whisper-large-v3' }, { id: 'openai/gpt-oss-20b' }, { id: 'openai/gpt-oss-120b' }] }));
    const { messages, model } = JSON.parse(body || '{}');
    // Saturation simulée (quota de jetons par minute)
    const lastUser = (messages[messages.length - 1].content || '').toLowerCase();
    const tooMany = () => { res.statusCode = 429; res.setHeader('retry-after', '21'); return res.end(JSON.stringify({ error: { message: `Rate limit reached for model ${model} on tokens per minute (TPM): Limit 8000` } })); };
    if (lastUser.includes('saturation totale') && /gpt-oss/.test(model)) return tooMany();
    if (lastUser.includes('saturation partielle') && model === 'openai/gpt-oss-120b') return tooMany();
    if (!/gpt-oss/.test(model)) { res.statusCode = 404; return res.end(JSON.stringify({ error: { message: `The model ${model} does not exist`, code: 'model_not_found' } })); }
    const system = messages[0].content;
    // Conversation : question de relance avec réponses en un clic, puis réponse qui tient compte du fil
    const last = norm(messages[messages.length - 1].content);
    const past = messages.slice(1, -1);
    // Balises mal formées comme celles produites parfois par le vrai modèle
    if (last.includes('plusieurs sujets')) {
      return res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: '[[FAQ:id=5]] La première consultation dure 15 à 20 minutes. [[OFFICIELLE:id=7]] Elle coûte 23 €. [OFFICIELLE id=6] Pensez à apporter votre carte Vitale.' } }] }));
    }
    if (last.includes('traitement discret')) {
      return res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'Avec plaisir. Les options discrètes dépendent de l’âge : c’est pour vous ou pour votre enfant ? [[CHOIX: Pour moi | Pour mon enfant]] [[PAGE:invisalign]]' } }] }));
    }
    if (past.length && /pour moi|pour mon enfant/.test(last)) {
      return res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: `Pour un adulte, les aligneurs transparents ou les bagues céramiques sont les options discrètes (contexte : ${past.length} messages). [[PAGE:invisalign]]` } }] }));
    }
    const question = norm(messages[messages.length - 1].content);
    const entries = [...system.matchAll(/• Question n°(\d+)[^:]*: (.*)\n  Réponse : ([\s\S]*?)(?=\n\n•|\n\n===)/g)];
    let best = null; let score = 0;
    for (const e of entries) {
      const words = norm(e[2]).split(' ').filter((w) => w.length > 3);
      const s = words.filter((w) => question.includes(w)).length;
      if (s > score) { score = s; best = e; }
    }
    // Informations pratiques internes (réglages de Q)
    const notes = (system.split('=== INFORMATIONS PRATIQUES VALIDÉES PAR LE CABINET')[1] || '').split('\n').slice(1).filter(Boolean);
    let noteHit = null; let noteScore = 1;
    for (const line of notes) {
      const sc = norm(line).split(' ').filter((w) => w.length > 3 && question.includes(w)).length;
      if (sc > noteScore) { noteScore = sc; noteHit = line; }
    }
    const content = noteHit && noteScore >= score ? `Oui : ${noteHit}` : best ? `D'après le cabinet : ${best[3].trim()}` : "Je n'ai pas cette information, contactez le cabinet.";
    res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] }));
  });
}).listen(port, () => console.log(`mock groq ${port}`));
