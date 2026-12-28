#!/usr/bin/env node
import fs from 'fs/promises';
import path from 'path';
const __dirname = path.resolve();

async function copyRecursive(srcDir, destDir) {
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'test') continue;
      await copyRecursive(srcPath, destPath);
    } else {
      if (['.css', '.html', '.wav', '.js'].includes(path.extname(srcPath)) || srcPath.endsWith('.env'))
        await fs.copyFile(srcPath, destPath);
    }
  }
}

(async () => {
  const action = process.argv[2];

  const srcRoot = path.resolve(__dirname, 'src');
  const outRoot = (action === 'deploy') ? path.resolve(__dirname, '../dist/web/v2') : path.resolve(__dirname, 'dist');

  try {
    await copyRecursive(srcRoot, outRoot);
    console.log(`Runtime files copied to ${outRoot}`);
  } catch (err) {
    console.error('Error copying runtime files:', err);
    process.exit(1);
  }
})();

