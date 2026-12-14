// Keeps the copy of CHANGELOG.md inside index.html up to date. The page is a single offline file, so it
// cannot read CHANGELOG.md itself. `npm run format` calls sync(); `npm run check` calls inSync().
const fs = require('fs');
const path = require('path');
const { FILE } = require('./extract');

const SOURCE = path.join(__dirname, '..', 'CHANGELOG.md');
const BLOCK = /(<!-- CHANGELOG-START -->\n)([\s\S]*?)(\n?<!-- CHANGELOG-END -->)/;

// "</script" would end the block early; nothing else in the text needs escaping
const text = () => fs.readFileSync(SOURCE, 'utf8').trim().replace(/<\/script/gi, '<\\/script');

function inSync() {
  return fs.readFileSync(FILE, 'utf8').match(BLOCK)[2] === text();
}
function sync() {
  const html = fs.readFileSync(FILE, 'utf8');
  fs.writeFileSync(FILE, html.replace(BLOCK, (m, a, b, c) => a + text() + '\n' + c.replace(/^\n/, '')));
}
module.exports = { inSync, sync };
