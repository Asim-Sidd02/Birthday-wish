import { readFileSync } from 'node:fs';
import path from 'node:path';
import BirthdayExperience from './birthday-experience';

export default function Home() {
  const source = readFileSync(path.join(process.cwd(), 'app', 'source.html'), 'utf8');
  const body = source.match(/<body[^>]*>([\s\S]*?)<script>[\s\S]*?<\/script>\s*<\/body>/i);
  if (!body) throw new Error('Birthday page source is missing its body markup.');
  return <BirthdayExperience markup={body[1]} />;
}
