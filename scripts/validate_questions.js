// Sprawdza bazę pytań (public/questions.json) i — w pull requeście — listę zmienionych plików.
// Używają go bramka pull requestów (.github/workflows/bramka.yml) i wdrożenie (wdrozenie.yml).
//
//   node scripts/validate_questions.js                        -> plik z dysku wobec ostatniego commita
//   node scripts/validate_questions.js --head HEAD            -> plik z commita, bez porównania
//   node scripts/validate_questions.js --base A --head B      -> plik z B wobec A
//   node scripts/validate_questions.js --base A --head B --changes
//                                                             -> jak wyżej + zasady zmienionych plików (pull request)
//
// Wynik (lista błędów po polsku) idzie na stdout; kod wyjścia 0 = w porządku, 1 = są błędy.
// Git wołany bez powłoki (execFileSync), a pliki z pull requesta są czytane wyłącznie jako dane.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { CATEGORIES } from "../src/constants/index.js";

export const QUESTIONS_PATH = "public/questions.json";
export const MAX_IMAGE_BYTES = 500 * 1024;
const MAX_QUESTIONS_BYTES = 5 * 1024 * 1024;

// Kategorie zapisywane w pytaniach: bez wirtualnych "all" (pula) i "starred" (gwiazdki użytkownika)
export const CATEGORY_KEYS = Object.keys(CATEGORIES).filter((k) => k !== "all" && k !== "starred");

const ALLOWED_KEYS = ["id", "question", "content", "correct", "image", "category", "archived"];
const ID_PATTERN = /^q(\d{3,})$/;
const IMAGE_IN_QUESTION = /^\.\/images\/(?:[a-z0-9-]+\/)?[A-Za-z0-9-]+\.(png|jpe?g|webp)$/;
const IMAGE_FILE = /^public\/images\/(?:([a-z0-9-]+)\/)?[A-Za-z0-9-]+\.(png|jpe?g|webp)$/;

const MAGIC = {
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
};
MAGIC.jpeg = MAGIC.jpg;

const idNumber = (id) => Number(ID_PATTERN.exec(id)?.[1]);

/**
 * Sprawdza treść pliku z pytaniami.
 * @param {string} text surowa treść pliku
 * @param {{ base?: object|null, images: Set<string> }} opts
 *   base — dane z poprzedniej wersji (do porównania id), images — istniejące pliki, np. "images/sop/x.png"
 * @returns {{ errors: string[], summary: string }}
 */
export function validateQuestions(text, { base = null, images }) {
  const errors = [];
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { errors: [`Plik nie jest poprawnym JSON-em: ${e.message}`], summary: "" };
  }
  if (!data || typeof data !== "object" || Array.isArray(data) || !Array.isArray(data.questions)) {
    return { errors: ['Plik musi mieć postać { "questions": [ ... ] }.'], summary: "" };
  }
  Object.keys(data)
    .filter((k) => k !== "questions")
    .forEach((k) => errors.push(`Nieznane pole na górze pliku: "${k}".`));

  if (text !== JSON.stringify(data, null, 2) + "\n") {
    errors.push(
      'Formatowanie pliku: wcięcie 2 spacje, końce linii LF, nowa linia na końcu (w JS: JSON.stringify(dane, null, 2) + "\\n").'
    );
  }

  const seen = new Map();
  data.questions.forEach((q, i) => {
    const label = q && typeof q.id === "string" ? q.id : `pytanie nr ${i + 1}`;
    const err = (msg) => errors.push(`${label}: ${msg}`);
    if (!q || typeof q !== "object" || Array.isArray(q)) return err("to nie jest obiekt pytania.");

    Object.keys(q)
      .filter((k) => !ALLOWED_KEYS.includes(k))
      .forEach((k) => err(`nieznane pole "${k}".`));

    if (q.id !== undefined) {
      if (typeof q.id !== "string" || !ID_PATTERN.test(q.id)) err('id musi mieć postać "q" i co najmniej 3 cyfry, np. q344.');
      else if (seen.has(q.id)) err(`id powtarza się (pytania nr ${seen.get(q.id) + 1} i ${i + 1}).`);
      else seen.set(q.id, i);
    }
    if (typeof q.question !== "string" || !q.question.trim()) err("brak treści pytania.");
    if (!Array.isArray(q.content) || q.content.length !== 3) err("musi mieć dokładnie 3 odpowiedzi.");
    else if (q.content.some((c) => typeof c !== "string" || !c.trim())) err("każda odpowiedź musi mieć treść.");
    if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 2) err("correct musi być liczbą 0, 1 albo 2.");
    if (q.image !== undefined) {
      if (typeof q.image !== "string" || !IMAGE_IN_QUESTION.test(q.image)) {
        err('obrazek musi mieć postać "./images/nazwa.png" (png, jpg albo webp; litery bez polskich znaków, cyfry, myślniki).');
      } else if (!images.has(q.image.slice(2))) {
        err(`obrazek ${q.image} nie istnieje (dodaj plik w tym samym pull requeście).`);
      }
    }
    if (!Array.isArray(q.category) || q.category.length === 0) err("brak kategorii.");
    else {
      q.category
        .filter((c) => !CATEGORY_KEYS.includes(c))
        .forEach((c) => err(`nieznana kategoria ${JSON.stringify(c)} (dozwolone: ${CATEGORY_KEYS.join(", ")}).`));
      if (new Set(q.category).size !== q.category.length) err("kategoria powtarza się.");
    }
    if (q.archived !== undefined && q.archived !== true) err('pole archived może mieć tylko wartość true (albo nie występować).');
  });

  let added = 0;
  if (base && Array.isArray(base.questions)) {
    const baseIds = base.questions.map((q) => q?.id).filter((id) => typeof id === "string" && ID_PATTERN.test(id));
    const baseSet = new Set(baseIds);
    const maxBase = Math.max(0, ...baseIds.map(idNumber));
    baseIds
      .filter((id) => !seen.has(id))
      .forEach((id) =>
        errors.push(`${id}: pytanie zniknęło z pliku. Pytań się nie kasuje ani nie zmienia im id; nieaktualne wycofuje się polem "archived": true.`)
      );
    [...seen.keys()]
      .filter((id) => !baseSet.has(id))
      .forEach((id) => {
        added += 1;
        if (idNumber(id) <= maxBase) {
          errors.push(`${id}: nowe pytanie musi mieć id większe niż q${String(maxBase).padStart(3, "0")} (najwyższe na main) albo nie mieć id wcale.`);
        }
      });
  }
  added += data.questions.filter((q) => q && q.id === undefined).length;
  const archived = data.questions.filter((q) => q && q.archived === true).length;
  const summary = `${data.questions.length} pytań w pliku, nowych: ${added}, wycofanych: ${archived}.`;
  return { errors, summary };
}

/**
 * Sprawdza listę plików zmienionych w pull requeście.
 * @param {{ status: string, mode: string, sha: string, path: string }[]} changes
 * @param {{ blobSize: (sha: string) => number, readBlob: (sha: string) => Buffer, imageDirs: Set<string> }} opts
 *   imageDirs — istniejące podfoldery public/images (nowych nie wolno zakładać)
 * @returns {string[]} błędy
 */
export function validateChanges(changes, { blobSize, readBlob, imageDirs }) {
  const errors = [];
  for (const { status, mode, sha, path: file } of changes) {
    if (file === QUESTIONS_PATH) {
      if (status !== "M" || mode !== "100644") errors.push(`${file}: plik z pytaniami można tylko zmieniać (nie kasować ani nie przenosić).`);
      continue;
    }
    if (!file.startsWith("public/images/")) {
      errors.push(`${file}: tego pliku nie wolno zmieniać. Poprawka może zmieniać tylko ${QUESTIONS_PATH} i dodawać nowe obrazki.`);
      continue;
    }
    if (status !== "A") {
      errors.push(`${file}: istniejących obrazków nie zmieniasz ani nie usuwasz. Dodaj nowy plik pod nową nazwą i zmień pole image w pytaniu.`);
      continue;
    }
    const m = IMAGE_FILE.exec(file);
    if (!m) {
      errors.push(`${file}: obrazek musi być png, jpg albo webp, a nazwa tylko z liter bez polskich znaków, cyfr i myślników.`);
      continue;
    }
    if (m[1] && !imageDirs.has(m[1])) {
      errors.push(`${file}: nowych podfolderów nie zakładasz (są: ${[...imageDirs].join(", ")}).`);
      continue;
    }
    if (mode !== "100644") {
      errors.push(`${file}: to nie jest zwykły plik.`);
      continue;
    }
    const size = blobSize(sha);
    if (size > MAX_IMAGE_BYTES) {
      errors.push(`${file}: ma ${Math.ceil(size / 1024)} KB, a limit to ${MAX_IMAGE_BYTES / 1024} KB.`);
      continue;
    }
    if (!MAGIC[m[2]](readBlob(sha))) errors.push(`${file}: zawartość nie jest obrazkiem ${m[2]} (sama zmiana rozszerzenia nie wystarczy).`);
  }
  return errors;
}

// ===== Uruchomienie z wiersza poleceń =====

const git = (args, opts = {}) => execFileSync("git", args, { maxBuffer: 64 * 1024 * 1024, ...opts });

function parseRawDiff(raw) {
  // git diff --raw -z: ":srcmode dstmode srcsha dstsha status\0path\0"
  const parts = raw.toString("utf8").split("\0").filter(Boolean);
  const changes = [];
  for (let i = 0; i < parts.length; i += 2) {
    const [, dstMode, , dstSha, status] = parts[i].slice(1).split(" ");
    changes.push({ status: status[0], mode: dstMode, sha: dstSha, path: parts[i + 1] });
  }
  return changes;
}

function readTree(rev) {
  const size = Number(git(["cat-file", "-s", `${rev}:${QUESTIONS_PATH}`]).toString().trim());
  if (size > MAX_QUESTIONS_BYTES) throw new Error(`${QUESTIONS_PATH} ma ${size} bajtów — to za dużo jak na bazę pytań.`);
  const text = git(["show", `${rev}:${QUESTIONS_PATH}`]).toString("utf8");
  const files = git(["ls-tree", "-r", "--name-only", rev, "--", "public/images"]).toString("utf8").split("\n").filter(Boolean);
  return { text, images: new Set(files.map((f) => f.replace(/^public\//, ""))) };
}

function readDisk() {
  // Na Windows (core.autocrlf) kopia robocza ma CRLF, a git i tak zapisze LF — porównujemy to, co trafi do repo
  const text = fs.readFileSync(QUESTIONS_PATH, "utf8").replace(/\r\n/g, "\n");
  const files = fs.readdirSync("public/images", { recursive: true, withFileTypes: true }).filter((d) => d.isFile());
  const rel = (d) => path.relative("public", path.join(d.parentPath ?? d.path, d.name)).split(path.sep).join("/");
  return { text, images: new Set(files.map(rel)) };
}

function main(argv) {
  const arg = (name) => {
    const i = argv.indexOf(name);
    return i === -1 ? null : argv[i + 1];
  };
  let baseRev = arg("--base");
  const headRev = arg("--head");
  const checkChanges = argv.includes("--changes");
  if (!headRev && !baseRev) baseRev = "HEAD"; // tryb lokalny: dysk wobec ostatniego commita

  const head = headRev ? readTree(headRev) : readDisk();
  const base = baseRev ? JSON.parse(readTree(baseRev).text) : null;
  const errors = [];

  if (checkChanges) {
    if (!baseRev || !headRev) throw new Error("--changes wymaga --base i --head.");
    try {
      git(["merge-base", "--is-ancestor", baseRev, headRev], { stdio: "ignore" });
    } catch {
      errors.push("Gałąź jest nieaktualna względem main. Kliknij „Update branch” w pull requeście (albo zrób Sync fork i wyślij poprawkę jeszcze raz).");
    }
    const changes = parseRawDiff(git(["diff", "--raw", "-z", "--no-renames", "--no-abbrev", baseRev, headRev]));
    const imageDirs = new Set(
      git(["ls-tree", "-d", "--name-only", `${baseRev}:public/images`]).toString("utf8").split("\n").filter(Boolean)
    );
    errors.push(
      ...validateChanges(changes, {
        blobSize: (sha) => Number(git(["cat-file", "-s", sha]).toString().trim()),
        readBlob: (sha) => git(["cat-file", "blob", sha]),
        imageDirs,
      })
    );
  }

  const result = validateQuestions(head.text, { base, images: head.images });
  errors.push(...result.errors);

  if (errors.length) {
    console.log(errors.map((e) => `- ${e}`).join("\n"));
    return 1;
  }
  console.log(`Wszystko w porządku: ${result.summary}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    console.log(`- Bramka nie mogła sprawdzić poprawki: ${e.message}`);
    process.exitCode = 2;
  }
}
