/**
 * Songwriter Studio — AI Coach endpoint for Cloudflare Workers.
 * Required Worker secrets/variables:
 *   OPENAI_API_KEY (secret)
 *   ALLOWED_ORIGIN (variable, e.g. https://dem1kc.github.io)
 * Optional variable:
 *   OPENAI_MODEL (defaults to gpt-6.3-astra)
 */
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers }
});

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowedOrigin = env.ALLOWED_ORIGIN || '';
    const corsOrigin = origin === allowedOrigin ? origin : 'null';
    const cors = {
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (origin !== allowedOrigin) return json({ error: 'Origin is not allowed.' }, 403, cors);
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, cors);
    if (!env.OPENAI_API_KEY) return json({ error: 'AI server is not configured.' }, 503, cors);

    let body;
    try { body = await request.json(); } catch { return json({ error: 'Invalid JSON.' }, 400, cors); }
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const focus = typeof body.focus === 'string' ? body.focus.slice(0, 120) : 'Общий разбор текста';
    const context = typeof body.context === 'string' ? body.context.slice(0, 1500) : '';
    if (!text) return json({ error: 'Добавь текст для разбора.' }, 400, cors);
    if (text.length > 6000) return json({ error: 'Текст слишком длинный. Максимум 6000 символов.' }, 413, cors);

    const instructions = `Ты — доброжелательный и требовательный преподаватель по написанию песен на русском языке. Твоя задача — обучать автора, а не писать песню вместо него. Не копируй стиль конкретных современных исполнителей. Анализируй только присланный материал и не выдумывай строки, которых нет. Отвечай на русском, уважительно и конкретно. Структура ответа: 1) Что уже работает (1–3 пункта); 2) Что можно улучшить (до 3 конкретных замечаний с объяснением); 3) Один улучшенный пример только для одной короткой строки, если это помогает показать приём; 4) Одно практическое задание автору. Сохраняй авторский замысел и не навязывай единственно правильный вариант. Не оценивай личность автора.`;
    const prompt = `Направление разбора: ${focus}\n${context ? `Контекст задания: ${context}\n` : ''}Текст автора:\n${text}`;

    try {
      const upstream = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || 'gpt-6.3-astra',
          instructions,
          input: prompt,
          max_output_tokens: 900,
          store: false
        })
      });
      const result = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return json({ error: result.error?.message || 'AI provider request failed.' }, 502, cors);
      }
      const answer = result.output_text || (result.output || [])
        .flatMap(item => item.content || [])
        .filter(item => item.type === 'output_text')
        .map(item => item.text)
        .join('\n').trim();
      if (!answer) return json({ error: 'AI returned an empty response.' }, 502, cors);
      return json({ answer }, 200, cors);
    } catch {
      return json({ error: 'Не удалось связаться с AI-сервисом.' }, 502, cors);
    }
  }
};
