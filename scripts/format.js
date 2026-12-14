// Re-formats the CSS and JavaScript embedded in index.html (ESLint --fix, then Prettier) and leaves the
// HTML markup alone. Run it after every edit: `npm run format`.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { read, write } = require('./extract');
const changelog = require('./changelog');

const root = path.join(__dirname, '..');
const bin = name => path.join(root, 'node_modules', '.bin', name);
const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: 'utf8' });

const { html, css, js } = read();
const tmp = path.join(root, 'build'); // (git-ignored)
fs.mkdirSync(tmp, { recursive: true });
const jsFile = path.join(tmp, 'app.js');
fs.writeFileSync(jsFile, js);

// eslint --fix handles the "one declaration per statement" rule
run(bin('eslint'), ['--no-config-lookup', '-c', path.join(root, 'eslint.config.js'), '--fix', jsFile]);
const prettier = (text, parser) => {
  const r = spawnSync(bin('prettier'), ['--config', path.join(root, '.prettierrc'), '--parser', parser], {
    input: text,
    encoding: 'utf8',
  });
  if (r.status !== 0) {
    console.error(r.stderr);
    process.exit(1);
  }
  return r.stdout.replace(/\n+$/, '');
};
write(html, prettier(css, 'css'), prettier(fs.readFileSync(jsFile, 'utf8'), 'babel'));

const lint = run(bin('eslint'), ['--no-config-lookup', '-c', path.join(root, 'eslint.config.js'), jsFile]);
console.log(lint.stdout.trim() || 'Formatted. No lint problems.');
changelog.sync();
