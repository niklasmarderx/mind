import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { search } from './search.js';
import { getAllNotes, getStats } from './store.js';

export async function startMcp(): Promise<void> {
  const server = new McpServer({
    name: 'mind',
    version: '0.1.0',
  });

  server.tool(
    'search_notes',
    'Semantically search your indexed research notes',
    {
      query: z.string().describe('Search query'),
      limit: z.number().optional().default(5).describe('Max results'),
    },
    async ({ query, limit }) => {
      const results = await search(query, limit ?? 5);
      if (results.length === 0) {
        return { content: [{ type: 'text', text: 'No relevant notes found.' }] };
      }
      const text = results
        .map((r, i) => `${i + 1}. **${r.title}** (score: ${(r.score * 100).toFixed(1)}%)\n   ${r.path}\n   ${r.excerpt}`)
        .join('\n\n');
      return { content: [{ type: 'text', text }] };
    },
  );

  server.tool(
    'get_note',
    'Get the full content of a note by filename or path',
    { path: z.string().describe('Note filename or full path') },
    async ({ path }) => {
      const notes = getAllNotes();
      const note = notes.find(n => n.path === path || n.path.endsWith(path));
      if (!note) return { content: [{ type: 'text', text: `Note not found: ${path}` }] };
      return { content: [{ type: 'text', text: `# ${note.title}\n\n${note.content}` }] };
    },
  );

  server.tool(
    'list_notes',
    'List all indexed research notes',
    {},
    async () => {
      const { count, lastIndexed } = getStats();
      const notes = getAllNotes();
      const list = notes.map(n => `- ${n.title} (${n.path.split('/').pop()})`).join('\n');
      return {
        content: [{
          type: 'text',
          text: `${count} notes indexed (last: ${lastIndexed ?? 'never'})\n\n${list}`,
        }],
      };
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}
