import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const workspaceRoot = process.cwd();
const phpApiDir = join(workspaceRoot, 'php_api');

let phpProcess = null;
let viteProcess = null;
let shuttingDown = false;

function startProcess(command, args, cwd, label) {
  console.log(`[${label}] Starting: ${command} ${args.join(' ')}`);
  const child = spawn(command, args, {
    cwd,
    stdio: 'inherit',
    shell: true,
  });

  child.on('exit', (code) => {
    if (!shuttingDown) {
      shutdown(code ?? 0);
    }
  });

  child.on('error', (error) => {
    console.error(`[${label}] Error:`, error.message);
    shutdown(1);
  });

  return child;
}

function shutdown(code) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  if (viteProcess && !viteProcess.killed) {
    viteProcess.kill();
  }

  if (phpProcess && !phpProcess.killed) {
    phpProcess.kill();
  }

  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

if (!existsSync(phpApiDir)) {
  console.error('❌ Le dossier php_api est introuvable:', phpApiDir);
  process.exit(1);
}

// Start PHP built-in server to serve php_api with MySQL support
phpProcess = startProcess('php', ['-S', '127.0.0.1:8000'], phpApiDir, 'php');

// Start Vite dev server
viteProcess = startProcess('npm', ['run', 'dev', '--prefix', 'projetpi'], workspaceRoot, 'vite');