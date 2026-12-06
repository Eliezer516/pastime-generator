import { cleanWords, MAX_WORDS } from './wordsearch.js';

export const PRESETS = [
	{ id: 'openai', label: 'OpenAI', url: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
	{
		id: 'gemini',
		label: 'Google Gemini',
		url: 'https://generativelanguage.googleapis.com/v1beta/openai',
		model: 'gemini-4-hydrogen'
	},
	{
		id: 'openrouter',
		label: 'OpenRouter',
		url: 'https://openrouter.ai/api/v1',
		model: 'openai/gpt-4o-mini'
	},
	{
		id: 'groq',
		label: 'Groq',
		url: 'https://api.groq.com/openai/v1',
		model: 'llama-3.3-70b-versatile'
	},
	{
		id: 'deepseek',
		label: 'DeepSeek',
		url: 'https://api.deepseek.com/v1',
		model: 'deepseek-chat'
	},
	{
		id: 'ollama',
		label: 'Ollama (local)',
		url: 'http://localhost:11434/v1',
		model: 'llama3.2'
	},
	{ id: 'custom', label: 'Personalizado', url: '', model: '' }
];

export async function generateWords({ baseUrl, model, apiKey, theme, count }) {
	const url = String(baseUrl ?? '').trim().replace(/\/+$/, '');
	const name = String(model ?? '').trim();
	if (!/^https?:\/\//i.test(url)) throw new Error('La URL de la API debe empezar por http:// o https://.');
	if (!name) throw new Error('Indica el modelo que quieres usar.');

	const total = Math.min(MAX_WORDS, Math.max(4, Number(count) || 12));
	const endpoint = /\/chat\/completions$/.test(url) ? url : `${url}/chat/completions`;
	const prompt = `Tema: ${String(theme ?? '').trim() || 'variado'}. Devuelve exactamente ${total} palabras sueltas en español (una sola palabra cada una, sin espacios), sin tildes, sin repetir y adecuadas para una sopa de letras. Responde solo con el array JSON.`;

	let response;
	try {
		response = await fetch(endpoint, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(String(apiKey ?? '').trim()
					? { Authorization: `Bearer ${String(apiKey).trim()}` }
					: {})
			},
			body: JSON.stringify({
				model: name,
				temperature: 0.8,
				messages: [
					{
						role: 'system',
						content:
							'Generas listas de palabras para sopas de letras en español. Respondes únicamente con un array JSON de strings, sin texto adicional.'
					},
					{ role: 'user', content: prompt }
				]
			}),
			signal: AbortSignal.timeout(30000)
		});
	} catch {
		throw new Error(
			'No se pudo conectar. Revisa la URL y que el proveedor permita peticiones desde el navegador (CORS).'
		);
	}

	if (!response.ok) {
		let detail = '';
		try {
			const data = await response.json();
			detail =
				data?.error?.message ??
				data?.[0]?.error?.message ??
				(typeof data?.error === 'string' ? data.error : '');
		} catch {
			// The error body is optional.
		}
		if (response.status === 401 || response.status === 403) {
			throw new Error('La API key no es válida o no tiene permiso.');
		}
		if (response.status === 429) {
			throw new Error('El proveedor ha limitado las peticiones. Espera un momento y vuelve a intentarlo.');
		}
		throw new Error(`El proveedor respondió ${response.status}.${detail ? ` ${detail}` : ''}`);
	}

	const data = await response.json().catch(() => null);
	const content = data?.choices?.[0]?.message?.content;
	if (typeof content !== 'string') {
		throw new Error('La respuesta del proveedor no tiene el formato esperado.');
	}

	const start = content.indexOf('[');
	const end = content.lastIndexOf(']');
	if (start === -1 || end <= start) throw new Error('La IA no devolvió una lista de palabras.');

	let list;
	try {
		list = JSON.parse(content.slice(start, end + 1));
	} catch {
		throw new Error('No se pudo leer la lista devuelta por la IA.');
	}
	if (!Array.isArray(list)) throw new Error('La IA no devolvió una lista de palabras.');

	const single = list
		.filter((word) => typeof word === 'string' && /^[a-záéíóúüñ]+$/i.test(word.trim()))
		.join('\n');
	const words = cleanWords(single).slice(0, total);
	if (!words.length) {
		throw new Error('La IA no devolvió palabras válidas (una sola palabra, sin espacios).');
	}
	return words;
}
