import { spawn } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const rootDir = path.resolve(import.meta.dirname, '..');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function launch(name, prefixDir, args, colorCode) {
  const child = spawn(npmCmd, ['--prefix', prefixDir, ...args], {
    cwd: rootDir,
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  });

  const prefix = `\x1b[${colorCode}m[${name}]\x1b[0m `;
  const forward = (stream, target) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        target.write(`${prefix}${line}\n`);
      }
    });
    stream.on('end', () => {
      if (buffer) target.write(`${prefix}${buffer}\n`);
    });
  };

  forward(child.stdout, process.stdout);
  forward(child.stderr, process.stderr);

  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      process.stderr.write(`${prefix}exited with code ${code}\n`);
    }
  });

  return child;
}

const server = launch('SERVER', 'server', ['run', 'dev'], '36');
const client = launch('CLIENT', 'client', ['run', 'dev'], '35');

const shutdown = () => {
  server.kill('SIGTERM');
  client.kill('SIGTERM');
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
