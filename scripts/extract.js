// Shared helper: split index.html into its <style>, <script> and the rest, and put them back together.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'index.html');
const STYLE = /(<style>\n)([\s\S]*?)(\n<\/style>)/;
const SCRIPT = /(<script>\n)([\s\S]*?)(\n<\/script>)/;

function read() {
  const html = fs.readFileSync(FILE, 'utf8');
  return { html, css: html.match(STYLE)[2], js: html.match(SCRIPT)[2] };
}
function write(html, css, js) {
  const out = html
    .replace(STYLE, (m, a, b, c) => a + css + c)
    .replace(SCRIPT, (m, a, b, c) => a + js + c);
  fs.writeFileSync(FILE, out);
}
module.exports = { FILE, read, write };
