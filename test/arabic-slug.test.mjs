import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { describe, test } from "node:test";

import arabicSlugDefault, {
  arabicSlug,
  slugifyArabic,
  transliterateArabic,
} from "../dist/esm/index.js";

describe("arabicSlug: transliteration", () => {
  test("transliterates plain Arabic words", () => {
    assert.equal(arabicSlug("مرحبا بالعالم"), "mrhba-balaalm");
    assert.equal(arabicSlug("القاهرة"), "alqahra");
    assert.equal(arabicSlug("أهلا وسهلا"), "ahla-wshla");
  });

  test("covers digraph letters (th, kh, dh, sh, gh)", () => {
    assert.equal(arabicSlug("ثعلب"), "thalb");
    assert.equal(arabicSlug("خالد"), "khald");
    assert.equal(arabicSlug("ذهب"), "dhhb");
    assert.equal(arabicSlug("شمس"), "shms");
    assert.equal(arabicSlug("غزة"), "ghza");
  });

  test("handles teh marbuta, alef maksura and hamza forms", () => {
    assert.equal(arabicSlug("مدرسة"), "mdrsa");
    assert.equal(arabicSlug("موسى"), "mwsa");
    assert.equal(arabicSlug("إسلام"), "islam");
    assert.equal(arabicSlug("آمن"), "amn");
    assert.equal(arabicSlug("سؤال"), "swal");
    assert.equal(arabicSlug("رئيس"), "ryys");
  });

  test("vocalised text keeps short vowels and doubles shadda", () => {
    assert.equal(arabicSlug("مُحَمَّد"), "muhammad");
    assert.equal(arabicSlug("بِسْمِ الله"), "bismi-allh");
  });

  test("strips diacritics and tatweel", () => {
    assert.equal(arabicSlug("مَرْحَبًا"), "marhaban");
    assert.equal(arabicSlug("مرحبـــا"), "mrhba");
    assert.equal(arabicSlug("كِتَابًا"), "kitaban");
    assert.equal(arabicSlug("كِتَاب فِي"), "kitab-fi");
  });

  test("converts Arabic-Indic and Extended Arabic-Indic digits", () => {
    assert.equal(arabicSlug("القاهرة ٢٠٢٦"), "alqahra-2026");
    assert.equal(arabicSlug("سال ۱۴۰۵"), "sal-1405");
    assert.equal(arabicSlug("خصم ٥٠٪"), "khsm-50");
  });

  test("handles Persian/Urdu letters", () => {
    assert.equal(arabicSlug("پاکستان"), "pakstan");
    assert.equal(arabicSlug("چای"), "chay");
  });
});

describe("arabicSlug: mixed and Latin text", () => {
  test("mixes Arabic and English", () => {
    assert.equal(arabicSlug("Hello مرحبا World"), "hello-mrhba-world");
    assert.equal(arabicSlug("تعلم JavaScript في 2026"), "talm-javascript-fy-2026");
  });

  test("strips Latin accents", () => {
    assert.equal(arabicSlug("Café Über straße"), "cafe-uber-strasse");
  });

  test("collapses punctuation and whitespace into one separator", () => {
    assert.equal(arabicSlug("  مرحبا،   بالعالم!!  "), "mrhba-balaalm");
    assert.equal(arabicSlug("one--two__three"), "one-two-three");
    assert.equal(arabicSlug("Tom & Jerry"), "tom-and-jerry");
    assert.equal(arabicSlug("don't stop"), "dont-stop");
  });

  test("returns an empty string when nothing slug-able remains", () => {
    assert.equal(arabicSlug(""), "");
    assert.equal(arabicSlug("   "), "");
    assert.equal(arabicSlug("!!! ؟؟؟"), "");
  });
});

describe("arabicSlug: options", () => {
  test("separator", () => {
    assert.equal(arabicSlug("مرحبا بالعالم", { separator: "_" }), "mrhba_balaalm");
    assert.equal(arabicSlug("مرحبا بالعالم", { separator: "" }), "mrhbabalaalm");
    assert.equal(arabicSlug("مرحبا بالعالم", { separator: "--" }), "mrhba--balaalm");
  });

  test("lowercase", () => {
    assert.equal(arabicSlug("Hello مرحبا"), "hello-mrhba");
    assert.equal(arabicSlug("Hello مرحبا", { lowercase: false }), "Hello-mrhba");
  });

  test("maxLength truncates at a word boundary", () => {
    assert.equal(arabicSlug("مرحبا بالعالم", { maxLength: 8 }), "mrhba");
    assert.equal(arabicSlug("مرحبا بالعالم", { maxLength: 5 }), "mrhba");
    assert.equal(arabicSlug("مرحبا بالعالم", { maxLength: 100 }), "mrhba-balaalm");
    assert.equal(arabicSlug("مرحبا بالعالم", { maxLength: 0 }), "");
  });

  test("maxLength hard-cuts a single long word, no trailing separator", () => {
    assert.equal(arabicSlug("بالعالم", { maxLength: 3 }), "bal");
    assert.equal(arabicSlug("مرحبا بالعالم", { maxLength: 6 }), "mrhba");
  });

  test("preserveArabic keeps Arabic letters", () => {
    assert.equal(
      arabicSlug("مرحبا بالعالم!", { preserveArabic: true }),
      "مرحبا-بالعالم",
    );
    assert.equal(
      arabicSlug("مَرْحَبًا ٢٠٢٦", { preserveArabic: true }),
      "مرحبا-2026",
    );
    assert.equal(
      arabicSlug("Hello مرحبا", { preserveArabic: true, separator: "_" }),
      "hello_مرحبا",
    );
  });

  test("options combine", () => {
    assert.equal(
      arabicSlug("مرحبا بالعالم Hello", { separator: "_", lowercase: false }),
      "mrhba_balaalm_Hello",
    );
    assert.equal(
      arabicSlug("مرحبا بالعالم Hello", {
        separator: "_",
        lowercase: false,
        maxLength: 12,
      }),
      "mrhba",
    );
  });

  test("replacements handles single, multi-char, and regex-special keys", () => {
    assert.equal(
      arabicSlug("C++ & $100 Demo [v1]", {
        replacements: { "C++": "cpp", $: "usd ", "[v1]": "v1" },
      }),
      "cpp-and-usd-100-demo-v1",
    );
    assert.equal(arabicSlug("مرحبا", { replacements: {} }), "mrhba");
  });

  test("replacements applies longest-key-first in a single pass", () => {
    assert.equal(
      arabicSlug("الشارع الكبير", {
        replacements: { ال: "al-", الشارع: "street" },
      }),
      "street-al-kbyr",
    );
    assert.equal(
      arabicSlug("foobar", {
        replacements: { foo: "x", foobar: "y" },
      }),
      "y",
    );
    assert.equal(
      arabicSlug("ab", {
        replacements: { a: "ab", b: "z" },
      }),
      "abz",
    );
  });

  test("replacements runs before preserveArabic and built-in & handling", () => {
    assert.equal(
      arabicSlug("مدرسة القاهرة & A", {
        preserveArabic: true,
        replacements: { مدرسة: "school", "&": "plus" },
      }),
      "school-القاهرة-plus-a",
    );
    assert.equal(
      arabicSlug("مرحبًا بالعالم", {
        preserveArabic: true,
        replacements: { "مرحبًا": "hello" },
      }),
      "hello-بالعالم",
    );
  });
});

describe("arabicSlug: validation", () => {
  test("rejects non-string input", () => {
    assert.throws(() => arabicSlug(42), TypeError);
    assert.throws(() => arabicSlug(null), TypeError);
    assert.throws(() => transliterateArabic(undefined), TypeError);
  });

  test("rejects invalid options", () => {
    assert.throws(() => arabicSlug("مرحبا", { separator: "a" }), TypeError);
    assert.throws(() => arabicSlug("مرحبا", { separator: 1 }), TypeError);
    assert.throws(() => arabicSlug("مرحبا", { lowercase: "yes" }), TypeError);
    assert.throws(() => arabicSlug("مرحبا", { maxLength: -1 }), RangeError);
    assert.throws(() => arabicSlug("مرحبا", { maxLength: 2.5 }), RangeError);
    assert.throws(() => arabicSlug("مرحبا", { replacements: null }), TypeError);
    assert.throws(() => arabicSlug("مرحبا", { replacements: [] }), TypeError);
    assert.throws(() => arabicSlug("مرحبا", { replacements: "bad" }), TypeError);
    assert.throws(
      () => arabicSlug("مرحبا", { replacements: new Map([["a", "b"]]) }),
      TypeError,
    );
    assert.throws(
      () => arabicSlug("مرحبا", { replacements: { "": "empty" } }),
      TypeError,
    );
    assert.throws(
      () => arabicSlug("مرحبا", { replacements: { ok: 123 } }),
      TypeError,
    );
  });
});

describe("transliterateArabic and exports", () => {
  test("keeps spaces and punctuation", () => {
    assert.equal(
      transliterateArabic("مُحَمَّد في القاهرة ٢٠٢٦!"),
      "muhammad fy alqahra 2026!",
    );
  });

  test("alias and default export point at arabicSlug", () => {
    assert.equal(slugifyArabic, arabicSlug);
    assert.equal(arabicSlugDefault, arabicSlug);
  });

  test("CommonJS build works", () => {
    const require = createRequire(import.meta.url);
    const cjs = require("../dist/cjs/index.js");
    assert.equal(cjs.arabicSlug("مرحبا بالعالم"), "mrhba-balaalm");
    assert.equal(cjs.default("القاهرة"), "alqahra");
  });
});

test("fallback for empty slugs", () => {
  assert.equal(arabicSlug("!!!"), "");
  assert.equal(arabicSlug("!!!", { fallback: "Hello World" }), "hello-world");
  assert.equal(arabicSlug("!!!", { fallback: "مرحبا بالعالم" }), "mrhba-balaalm");
  assert.equal(arabicSlug("Hello", { fallback: "World" }), "hello");
  assert.equal(arabicSlug("!!!", { fallback: "" }), "");
  assert.equal(arabicSlug("!!!", { fallback: "!!!" }), "");
  assert.equal(arabicSlug("!!!", { fallback: "HELLO WORLD", lowercase: false, separator: "_" }), "HELLO_WORLD");
  assert.equal(arabicSlug("!!!", { fallback: "hello", maxLength: 0 }), "");
  assert.throws(() => arabicSlug("hello", { fallback: 42 }), TypeError);
});
