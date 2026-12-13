const assert = require("assert");
const childProcess = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "bol-bill-build-config-"));
const mkdir = (p) => fs.mkdirSync(path.join(root, p), { recursive: true });
const runBuild = (env) =>
  childProcess.spawnSync(process.execPath, ["scripts/build-www.js"], {
    cwd: root,
    env,
    encoding: "utf8",
  });

try {
  for (const p of ["scripts", "src", "fonts", "icons", "node_modules/@capacitor-community/speech-recognition/dist"]) mkdir(p);
  fs.writeFileSync(path.join(root, "index.html"), "<!doctype html>");
  fs.writeFileSync(path.join(root, "download.html"), "<script>window.BB_APK_URL</script>");
  fs.writeFileSync(path.join(root, "manifest.json"), "{}");
  fs.copyFileSync(
    path.join(__dirname, "../scripts/build-www.js"),
    path.join(root, "scripts/build-www.js"),
  );
  fs.copyFileSync(
    require.resolve("@capacitor-community/speech-recognition/dist/plugin.js"),
    path.join(root, "node_modules/@capacitor-community/speech-recognition/dist/plugin.js"),
  );
  const sourceConfig = fs.readFileSync(
    path.join(__dirname, "../src/config.js"),
    "utf8",
  );
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  const render = fs.readFileSync(path.join(__dirname, "../render.yaml"), "utf8");
  const docker = fs.readFileSync(path.join(__dirname, "../Dockerfile"), "utf8");
  assert.match(docker, /COPY package\.json package-lock\.json/);
  assert.match(docker, /npm ci --omit=dev/);
  for (const key of ["SUPABASE_URL", "SUPABASE_ANON_KEY", "APK_URL"])
    assert.match(render, new RegExp(`key: ${key}`));
  assert.match(docker, /npm run build:www && node server\/index\.js/);
  assert.match(fs.readFileSync(path.join(__dirname, "../server/index.js"), "utf8"), /app\.get\("\/download"/);
  assert(html.indexOf('src="src/config.js"') < html.indexOf('src="src/cloud.js"'));
  fs.writeFileSync(path.join(root, "src/config.js"), sourceConfig);

  const env = { ...process.env };
  delete env.SUPABASE_URL;
  delete env.SUPABASE_ANON_KEY;
  env.API_URL = "https://api.placeholder.test/";
  env.SUPABASE_URL = "https://placeholder-project.supabase.co";
  env.SUPABASE_ANON_KEY = "placeholder-anon-key";
  env.APK_URL = "https://github.com/example/bol-bill/releases/download/v1/bol-bill.apk";
  let result = runBuild(env);
  assert.strictEqual(result.status, 0, result.stderr || result.stdout);
  let built = fs.readFileSync(path.join(root, "www/src/config.js"), "utf8");
  const browser = {};
  vm.runInNewContext(built, { window: browser });
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../src/cloud-config.js"), "utf8"),
    { window: browser },
  );
  assert.strictEqual(browser.BB_API, "https://api.placeholder.test");
  assert.strictEqual(browser.BB_SUPABASE_URL, env.SUPABASE_URL);
  assert.strictEqual(browser.BB_SUPABASE_ANON_KEY, env.SUPABASE_ANON_KEY);
  assert.strictEqual(browser.BB_SB.url, env.SUPABASE_URL);
  assert.strictEqual(browser.BB_SB.key, env.SUPABASE_ANON_KEY);
  assert.strictEqual(browser.BB_APK_URL, env.APK_URL);
  assert.match(fs.readFileSync(path.join(root, "www/download.html"), "utf8"), /BB_APK_URL/);
  assert.ok(fs.existsSync(path.join(root, "www/src/vendor/speech-recognition.js")));
  assert.strictEqual(fs.readFileSync(path.join(root, "src/config.js"), "utf8"), sourceConfig);
  console.log("PASS build embeds placeholder Supabase environment values");

  delete env.SUPABASE_URL;
  delete env.SUPABASE_ANON_KEY;
  delete env.API_URL;
  delete env.APK_URL;
  result = runBuild(env);
  assert.strictEqual(result.status, 0, result.stderr || result.stdout);
  built = fs.readFileSync(path.join(root, "www/src/config.js"), "utf8");
  const emptyBrowser = {};
  vm.runInNewContext(built, { window: emptyBrowser });
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../src/cloud-config.js"), "utf8"),
    { window: emptyBrowser },
  );
  assert.strictEqual(emptyBrowser.BB_API, "");
  assert.strictEqual(emptyBrowser.BB_SUPABASE_URL, "");
  assert.strictEqual(emptyBrowser.BB_SUPABASE_ANON_KEY, "");
  assert.strictEqual(emptyBrowser.BB_APK_URL, "");
  assert.match(result.stderr + result.stdout, /WARNING: CLOUD LOGIN IS OFF.*SUPABASE_URL.*SUPABASE_ANON_KEY/s);
  assert.match(fs.readFileSync(path.join(root, "www/download.html"), "utf8"), /BB_APK_URL/);
  console.log("PASS build leaves Supabase config empty when environment is absent");
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
