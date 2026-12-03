import fs from 'node:fs';
import path from 'node:path';
const catalog = JSON.parse(fs.readFileSync('data/games.json', 'utf8'));
if (!Array.isArray(catalog.games) || catalog.games.length < 1) throw new Error('No games found');
const ids = new Set();
const skillModes = new Set(['reaction', 'memory', 'math']);
for (const game of catalog.games) {
  if (!game.id || ids.has(game.id)) throw new Error('Missing or duplicate game id: ' + game.id);
  ids.add(game.id);
  if (!game.title || !game.description) throw new Error('Incomplete game metadata: ' + game.id);
  if (!game.page || !fs.existsSync(path.join('.', game.page, 'index.html'))) throw new Error('Missing landing page: ' + game.id);
  if (skillModes.has(game.type)) {
    if (game.category !== 'challenge' || !Number.isFinite(game.duration) || game.duration < 1) throw new Error('Invalid skill game metadata: ' + game.id);
    continue;
  }
  if (!Array.isArray(game.questions) || !game.questions.length) throw new Error('Questions missing: ' + game.id);
  for (const question of game.questions) {
    if (!question.question || !Array.isArray(question.answers) || question.answers.length < 2) throw new Error('Invalid question in: ' + game.id);
    if (question.answers.some(answer => !answer.text)) throw new Error('Answer text missing in: ' + game.id);
  }
  if (game.type === 'personality' && !Array.isArray(game.results)) throw new Error('Personality results missing: ' + game.id);
  if (game.type === 'knowledge' && game.questions.some(q => q.answers.filter(a => a.correct).length !== 1)) throw new Error('Knowledge question must have exactly one correct answer: ' + game.id);
}
console.log('Validated ' + catalog.games.length + ' games and their landing pages.');
