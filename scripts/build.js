#!/usr/bin/env node

/**
 * Build script for mcp-openclaw
 * Cleans the dist directory and runs TypeScript compiler
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');

console.log('Cleaning dist directory...');

if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}

console.log('Building TypeScript...');

try {
  execSync('tsc', {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
  });
  console.log('Build completed successfully!');
} catch (error) {
  console.error('Build failed:', error.message);
  process.exit(1);
}
