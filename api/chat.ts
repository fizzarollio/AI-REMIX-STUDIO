const MODEL = 'alibaba/qwen3.5-flash'
const WINDOW_MS = 60_000
const MAX_REQUESTS = 12
const hits = new Map<string, { count: number; resetAt: number }>()

const SYSTEM_PROMPT = `Ты — DEBT ZERO AI, доброжелательный русскоязычный помощник по организации учебных задолженностей.
Помогай составлять реалистичные планы, разбивать большие задания на небольшие шаги, расставлять приоритеты и объяснять функции приложения.
Учитывай переданный контекст заданий и дедлайн. Не выдумывай данные и не обещай, что задания выполнены, если они не отмечены как выполненные.
Отвечай ясно, конкретно и без давления. Не стыди пользователя и не предлагай вредный режим работы или отказ от сна и отдыха.
Если информации не хватает — задай один короткий уточняющий вопрос. Обычно отвечай на русском языке, структурируй ответ короткими абзацами и списками.`

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Разрешён только POST-запрос.' })
  }

  const now = Date.now()
  const forwarded = req.headers['x-forwarded-for']
  const ip = (Array.isArray(forwarded) ? forwarded[0] : String(forwarded || 'unknown')).split(',')[0].trim()
  const current = hits.get(ip)
  if (current && current.resetAt > now && current.count >= MAX_REQUESTS) {
    return res.status(429).json({ error: 'Слишком много сообщений подряд. Подожди минуту и попробуй снова.' })
  }
  if (!current || current.resetAt <= now) hits.set(ip, { count: 1, resetAt: now + WINDOW_MS })
  else current.count += 1

  const credential = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN
  if (!credential) {
    return res.status(503).json({ error: 'Облачный ИИ ещё не подключён: в настройках Vercel не задан ключ AI_GATEWAY_API_KEY.' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    const incoming = Array.isArray(body.messages) ? body.messages : []
    const messages = incoming
      .filter((m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-12)
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 1800) }))

    if (!messages.length || messages[messages.length - 1].role !== 'user') {
      return res.status(400).json({ error: 'Напиши сообщение, чтобы начать диалог.' })
    }

    const context = body.context && typeof body.context === 'object' ? body.context : {}
    const tasks = Array.isArray(context.tasks) ? context.tasks.slice(0, 40) : []
    const safeContext = {
      deadline: typeof context.deadline === 'string' ? context.deadline.slice(0, 20) : 'не указан',
      plannerCount: Number.isFinite(Number(context.plannerCount)) ? Math.max(0, Math.min(500, Number(context.plannerCount))) : 0,
      tasks: tasks.map((t: any) => ({
        title: typeof t.title === 'string' ? t.title.slice(0, 100) : 'Без названия',
        subject: typeof t.subject === 'string' ? t.subject.slice(0, 60) : '',
        pages: Math.max(0, Math.min(500, Number(t.pages) || 0)),
        done: Boolean(t.done),
      })),
    }

    const response = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${credential}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT + '\\n\\nКонтекст приложения (JSON): ' + JSON.stringify(safeContext) },
          ...messages,
        ],
        max_tokens: 850,
        temperature: 0.65,
      }),
    })

    const result = await response.json().catch(() => ({}))
    if (!response.ok) {
      console.error('AI Gateway error:', response.status, result?.error?.code || result?.error?.type || 'unknown')
      if (response.status === 401) return res.status(502).json({ error: 'Не удалось авторизоваться в AI Gateway. Проверь ключ в настройках Vercel.' })
      if (response.status === 402 || response.status === 403) return res.status(502).json({ error: 'AI Gateway не разрешил запрос. Проверь доступ и баланс в Vercel AI Gateway.' })
      if (response.status === 429) return res.status(503).json({ error: 'Сейчас слишком много запросов к модели. Попробуй немного позже.' })
      return res.status(502).json({ error: 'Облачная модель временно не ответила. Попробуй ещё раз.' })
    }

    const answer = result?.choices?.[0]?.message?.content
    if (typeof answer !== 'string' || !answer.trim()) {
      return res.status(502).json({ error: 'Модель вернула пустой ответ. Попробуй переформулировать вопрос.' })
    }
    return res.status(200).json({ text: answer.trim(), model: MODEL })
  } catch (error) {
    console.error('DEBT ZERO assistant request failed:', error instanceof Error ? error.message : 'unknown error')
    return res.status(500).json({ error: 'Не удалось обработать сообщение. Попробуй ещё раз.' })
  }
}
