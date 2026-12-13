const assert = require("assert");
const I18N = require("../src/i18n.js");
const languages = ["hi", "mr", "hg", "en"];
assert.deepEqual([...I18N.languages].sort(), [...languages].sort());
const keys = Object.keys(I18N.dictionaries.hg);
assert(keys.length >= 80, "dictionary covers all app screens and spoken strings");
for (const lang of languages) {
  assert.deepEqual(Object.keys(I18N.dictionaries[lang]).sort(), [...keys].sort(), `${lang} contains every dictionary key`);
  for (const key of keys) assert(I18N.dictionaries[lang][key].trim(), `${lang}.${key} must be translated`);
}
assert.equal(I18N.t("home.title", "mr"), "माझा हिशोब");
assert.notEqual(I18N.t("home.title", "mr"), I18N.t("home.title", "en"));
assert.equal(I18N.voiceLocale("mr"), "mr-IN");
assert.equal(I18N.voiceLocale("hi"), "hi-IN");
assert.equal(I18N.voiceLocale("en"), "en-IN");
assert.equal(I18N.voiceLocale("hg"), "hi-IN");
console.log(`PASS all ${keys.length} UI and voice keys have Hindi, Marathi, Hinglish and English strings`);
