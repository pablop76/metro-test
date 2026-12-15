import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, validateChanges, validateQuestions } from "./validate_questions.js";

const q = (id, extra = {}) => ({ id, question: `Pytanie ${id}`, content: ["a", "b", "c"], correct: 0, category: ["sop"], ...extra });
const file = (questions) => JSON.stringify({ questions }, null, 2) + "\n";
const images = new Set(["images/jest.png", "images/sop/tez.png"]);
const base = { questions: [q("q001"), q("q002"), q("q003")] };
const check = (questions, opts = {}) => validateQuestions(file(questions), { base, images, ...opts }).errors;

describe("validateQuestions", () => {
  it("przepuszcza poprawny plik, nowe pytanie z kolejnym id, bez id i wycofane", () => {
    expect(check([...base.questions, q("q004"), { ...q("x"), id: undefined }])).toEqual([]);
    expect(check([q("q001", { archived: true }), q("q002"), q("q003", { image: "./images/sop/tez.png" })])).toEqual([]);
  });

  it("nie przepuszcza skasowanego pytania ani zmienionego id", () => {
    expect(check([q("q001"), q("q002")]).join()).toMatch(/q003: pytanie zniknęło/);
    expect(check([q("q001"), q("q002"), q("q009")]).join()).toMatch(/q003: pytanie zniknęło/);
  });

  it("nowe id musi być większe od najwyższego na main i unikalne", () => {
    const wycofane = { questions: [q("q001"), q("q005", { archived: true })] };
    expect(check([q("q001"), q("q005", { archived: true }), q("q004")], { base: wycofane }).join()).toMatch(/q004: nowe pytanie musi mieć id większe niż q005/);
    expect(check([...base.questions, q("q004"), q("q004")]).join()).toMatch(/id powtarza się/);
    expect(check([...base.questions, q("4")]).join()).toMatch(/id musi mieć postać/);
  });

  it("pilnuje odpowiedzi, poprawnej odpowiedzi, kategorii, obrazków i pól", () => {
    const zle = (extra) => check([q("q001", extra), q("q002"), q("q003")]).join();
    expect(zle({ content: ["a", "b"] })).toMatch(/dokładnie 3 odpowiedzi/);
    expect(zle({ content: ["a", " ", "c"] })).toMatch(/każda odpowiedź musi mieć treść/);
    expect(zle({ correct: 3 })).toMatch(/correct musi być/);
    expect(zle({ correct: "1" })).toMatch(/correct musi być/);
    expect(zle({ category: ["all"] })).toMatch(/nieznana kategoria "all"/);
    expect(zle({ category: [] })).toMatch(/brak kategorii/);
    expect(zle({ image: "./images/brak.png" })).toMatch(/nie istnieje/);
    expect(zle({ image: "./images/zła nazwa.png" })).toMatch(/obrazek musi mieć postać/);
    expect(zle({ image: "./images/rysunek.svg" })).toMatch(/obrazek musi mieć postać/);
    expect(zle({ archived: false })).toMatch(/archived może mieć tylko wartość true/);
    expect(zle({ odpowiedz: 1 })).toMatch(/nieznane pole "odpowiedz"/);
    expect(zle({ question: "" })).toMatch(/brak treści pytania/);
  });

  it("odrzuca zepsuty JSON, zły kształt i inne formatowanie", () => {
    expect(validateQuestions("{ \"questions\": [", { images }).errors.join()).toMatch(/nie jest poprawnym JSON-em/);
    expect(validateQuestions("[]\n", { images }).errors.join()).toMatch(/musi mieć postać/);
    expect(validateQuestions(JSON.stringify({ questions: base.questions }), { images }).errors.join()).toMatch(/Formatowanie pliku/);
    expect(validateQuestions(file(base.questions).replace(/\n/g, "\r\n"), { images }).errors.join()).toMatch(/Formatowanie pliku/);
  });
});

describe("validateChanges", () => {
  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const blobs = { png: PNG, jpg: Buffer.from([0xff, 0xd8, 0xff, 0xe0]), tekst: Buffer.from("<svg onload=alert(1)>") };
  const opts = { blobSize: (sha) => (sha === "duzy" ? MAX_IMAGE_BYTES + 1 : blobs[sha].length), readBlob: (sha) => blobs[sha], imageDirs: new Set(["sop", "wskazniki"]) };
  const zmiana = (path, status = "A", sha = "png", mode = "100644") => ({ path, status, sha, mode });
  const check = (...changes) => validateChanges(changes, opts).join("\n");

  it("przepuszcza zmianę pytań i nowe obrazki", () => {
    expect(check(zmiana("public/questions.json", "M"), zmiana("public/images/nowy-1.png"), zmiana("public/images/sop/Nowy.jpg", "A", "jpg"))).toBe("");
  });

  it("odrzuca inne pliki, zmianę i usunięcie obrazka, nowy podfolder", () => {
    expect(check(zmiana("package.json", "M"))).toMatch(/tego pliku nie wolno zmieniać/);
    expect(check(zmiana(".github/workflows/bramka.yml", "M"))).toMatch(/tego pliku nie wolno zmieniać/);
    expect(check(zmiana("public/questions.json", "D"))).toMatch(/można tylko zmieniać/);
    expect(check(zmiana("public/images/jest.png", "M"))).toMatch(/istniejących obrazków nie zmieniasz/);
    expect(check(zmiana("public/images/jest.png", "D"))).toMatch(/istniejących obrazków nie zmieniasz/);
    expect(check(zmiana("public/images/nowy/x.png"))).toMatch(/nowych podfolderów/);
  });

  it("sprawdza nazwę, typ pliku, rozmiar i zawartość obrazka", () => {
    expect(check(zmiana("public/images/rysunek.svg", "A", "tekst"))).toMatch(/png, jpg albo webp/);
    expect(check(zmiana("public/images/żółty.png"))).toMatch(/png, jpg albo webp/);
    expect(check(zmiana("public/images/link.png", "A", "png", "120000"))).toMatch(/nie jest zwykły plik/);
    expect(check(zmiana("public/images/duzy.png", "A", "duzy"))).toMatch(/limit to 500 KB/);
    expect(check(zmiana("public/images/udaje.png", "A", "tekst"))).toMatch(/nie jest obrazkiem png/);
    expect(check(zmiana("public/images/udaje.jpg", "A", "png"))).toMatch(/nie jest obrazkiem jpg/);
  });
});
