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
// Ordinary links (<a href>) are fine: they only load something when clicked. Anything the page
// loads by itself (scripts, stylesheets, images, frames, media) must not come from the network.
const loaders = /<(?:script|img|iframe|link|source|audio|video|embed|object|input)\b[^>]*\b(?:src|href|data)=["']?(?:https?:)?\/\/[^"'\s>]+/gi;
const external = html.match(loaders);
if (external) {
  console.error('The page must stay self-contained, but it references:', external.join(', '));
  process.exit(1);
}
if (!require('./changelog').inSync()) {
  console.error('The changelog copy in index.html is out of date. Run: npm run format');
  process.exit(1);
}
console.log('index.html: script parses, no external resources.');
