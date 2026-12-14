// Quick sanity check: the embedded script must parse, and the page must not reach for the network.
const vm = require('vm');
const { read } = require('./extract');

const { html, js } = read();
try {
  new vm.Script(js, { filename: 'index.html (script)' });
} catch (e) {
  console.error('Syntax error in the embedded script:', e.message);
  process.exit(1);
}
const external = html.match(/(src|href)=["']https?:\/\/[^"']+/g);
if (external) {
  console.error('The page must stay self-contained, but it references:', external.join(', '));
  process.exit(1);
}
console.log('index.html: script parses, no external resources.');
