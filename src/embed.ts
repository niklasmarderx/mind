import { execSync } from 'child_process';

const OLLAMA_URL = process.env.MIND_OLLAMA_URL ?? 'http://localhost:11434';
const EMBED_MODEL = process.env.MIND_EMBED_MODEL ?? 'nomic-embed-text';

export const EMBEDDING_DIM = 768;

async function ensureModel(): Promise<void> {
  const res = await fetch(`${OLLAMA_URL}/api/tags`);
  if (!res.ok) throw new Error(`Ollama not running at ${OLLAMA_URL} — start it with: ollama serve`);
  const { models } = await res.json() as { models: { name: string }[] };
  const has = models.some(m => m.name.startsWith(EMBED_MODEL));
  if (!has) {
    console.error(`Pulling ${EMBED_MODEL} from Ollama…`);
    execSync(`ollama pull ${EMBED_MODEL}`, { stdio: 'inherit' });
  }
}

export async function embed(text: string): Promise<Float32Array> {
  await ensureModel();
  const res = await fetch(`${OLLAMA_URL}/api/embed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: EMBED_MODEL, input: text }),
  });
  if (!res.ok) throw new Error(`Ollama embed failed: ${res.status} ${await res.text()}`);
  const data = await res.json() as { embeddings: number[][] };
  return new Float32Array(data.embeddings[0]);
}

export async function embedBatch(texts: string[]): Promise<Float32Array[]> {
  await ensureModel();
  const res = await fetch(`${OLLAMA_URL}/api/embed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: EMBED_MODEL, input: texts }),
  });
  if (!res.ok) throw new Error(`Ollama embed failed: ${res.status} ${await res.text()}`);
  const data = await res.json() as { embeddings: number[][] };
  return data.embeddings.map(e => new Float32Array(e));
}
