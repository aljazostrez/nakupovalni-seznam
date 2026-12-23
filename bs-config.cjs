// Lokalni razvoj: npx browser-sync start --config bs-config.cjs
// Streže brez predpomnjenja, vsakih 5 s naredi git pull in ob spremembi osveži brskalnik.
const { execFile } = require('node:child_process');

if (process.env.NO_PULL !== '1') {
  let busy = false;
  const pull = () => {
    if (busy) return;
    busy = true;
    execFile('git', ['pull', '-q', '--ff-only'], { windowsHide: true }, err => {
      busy = false;
      if (err && !/up to date/i.test(String(err.message))) console.log('[git pull] ' + String(err.message).split('\n')[0]);
    });
  };
  setInterval(pull, 5000).unref();
  pull();
}

module.exports = {
  server: { baseDir: './' },
  files: ['*.html', '*.css', '*.js', 'ocr/*'],
  ignore: ['bs-config.cjs'],
  port: 5173,
  notify: false,
  ghostMode: false,
  reloadDebounce: 300,
  middleware: [(req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); }]
};
