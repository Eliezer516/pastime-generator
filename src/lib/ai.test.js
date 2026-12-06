import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, generateWords } from './ai.js';

test('incluye Gemini con el endpoint compatible con OpenAI', () => {
	const gemini = PRESETS.find((preset) => preset.id === 'gemini');
	assert.ok(gemini);
	assert.equal(gemini.url, 'https://generativelanguage.googleapis.com/v1beta/openai');
	assert.match(gemini.model, /^gemini-/);
});

test('generateWords rechaza una URL que no sea http', async () => {
	await assert.rejects(
		() => generateWords({ baseUrl: 'ftp://example.com', model: 'gemini-4-hydrogen' }),
		/La URL de la API/
	);
});
