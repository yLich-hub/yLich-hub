// Gera os SVGs do perfil (banner e stack), em português e inglês, para computador e celular.
// Os textos viram contornos porque o GitHub não carrega fontes externas dentro de um SVG.
// Uso: cd scripts && npm install && npm run gerar
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import opentype from "opentype.js";

const require = createRequire(import.meta.url);
const out = new URL("../assets/", import.meta.url);
mkdirSync(out, { recursive: true });

const font = (p) => {
  const b = readFileSync(require.resolve(p));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const F = {
  bold: font("@fontsource/inter-tight/files/inter-tight-latin-600-normal.woff"),
  text: font("@fontsource/inter-tight/files/inter-tight-latin-400-normal.woff"),
  mono: font("@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff"),
  pixel: font("@fontsource/silkscreen/files/silkscreen-latin-400-normal.woff"),
};
const C = { ink: "#09090c", ink3: "#17171d", line: "#2a2a33", cream: "#f3f1ec", ash: "#a3a3ad", amber: "#fbbf24", ok: "#4ade80" };

// Números conferidos no log do CI de cada repositório em 22/12/2026.
const projetos = [
  { nome: "Ipsis", n: 2011 }, // 1.835 no Vitest + 176 no pytest
  { nome: "Clima Cascavel", n: 539 },
  { nome: "QA Workbench", n: 120 },
  { nome: "API ViaCEP", n: 113, verificacoes: true },
];
const T = {
  pt: {
    kicker: "Do atendimento ao código",
    papel: ["Estudante de Engenharia de Software", "Desenvolvimento web e testes automatizados"],
    lugar: "Cascavel, Paraná",
    comando: "testar meus-projetos",
    un: ["testes", "verificações"],
    fim: "4 projetos, tudo passando",
    num: "pt-BR",
  },
  en: {
    kicker: "From customer service to code",
    papel: ["Software Engineering student", "Web development and test automation"],
    lugar: "Cascavel, Brazil",
    comando: "test my-projects",
    un: ["tests", "checks"],
    fim: "4 projects, all passing",
    num: "en-US",
  },
};

const largura = (f, s, size, ls = 0) => f.getAdvanceWidth(s, size) + ls * size * (s.length - 1);
function txt(f, s, x, y, size, fill, { ls = 0, anchor = "start" } = {}) {
  let cx = anchor === "end" ? x - largura(f, s, size, ls) : anchor === "middle" ? x - largura(f, s, size, ls) / 2 : x;
  let d = "";
  for (const ch of s) {
    d += f.getPath(ch, cx, y, size).toPathData(1);
    cx += f.getAdvanceWidth(ch, size) + ls * size;
  }
  return `<path fill="${fill}" d="${d}"/>`;
}

const css = `<style>
.l{animation:e .5s cubic-bezier(.165,.84,.44,1) both}
.c{animation:p 1.1s steps(1) infinite}
.q{animation:t 5s ease-in-out infinite}
@keyframes e{from{opacity:0;transform:translateY(8px)}}
@keyframes p{50%{opacity:0}}
@keyframes t{50%{opacity:.15}}
@media (prefers-reduced-motion:reduce){.l,.c,.q{animation:none}}
</style>`;

// Pixels da identidade do portfólio; sorteio com semente fixa, para o arquivo não mudar a cada geração.
function pixels(w, h, forca) {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = 20;
  let o = "";
  for (let y = 0; y < h; y += g)
    for (let x = 0; x < w; x += g) {
      const p = forca(x / w, y / h);
      if (r() < p)
        o += `<rect class="q" x="${x + 7}" y="${y + 7}" width="6" height="6" fill="${C.amber}" fill-opacity="${(0.12 + r() * 0.5).toFixed(2)}" style="animation-delay:-${(r() * 5).toFixed(1)}s"/>`;
    }
  return o;
}

function terminal(t, x, y, w, k) {
  const passo = 50 * k, sz = 21 * k, pad = 28 * k;
  let o = `<rect x="${x}" y="${y}" width="${w}" height="${358 * k}" rx="${18 * k}" fill="${C.ink3}" stroke="${C.line}" stroke-width="1.5"/>`;
  let yy = y + 50 * k;
  o += txt(F.mono, "$", x + pad, yy, sz, C.amber) + txt(F.mono, t.comando, x + pad + 24 * k, yy, sz, C.cream);
  o += `<path d="M${x} ${y + 76 * k}H${x + w}" stroke="${C.line}" stroke-width="1.5"/>`;
  yy = y + 122 * k;
  projetos.forEach((p, i) => {
    const cy = yy - 7 * k, cx = x + pad + 7 * k;
    o += `<g class="l" style="animation-delay:${(0.5 + i * 0.4).toFixed(1)}s"><path d="M${cx - 7 * k} ${cy}l${5 * k} ${6 * k}l${10 * k} ${-12 * k}" fill="none" stroke="${C.ok}" stroke-width="${2.6 * k}" stroke-linecap="round" stroke-linejoin="round"/>`;
    o += txt(F.mono, p.nome, x + pad + 30 * k, yy, sz, C.cream);
    o += txt(F.mono, `${p.n.toLocaleString(t.num)} ${t.un[p.verificacoes ? 1 : 0]}`, x + w - pad, yy, sz, C.ash, { anchor: "end" }) + `</g>`;
    yy += passo;
  });
  yy += 6 * k;
  o += `<g class="l" style="animation-delay:2.3s">${txt(F.mono, t.fim, x + pad, yy, sz, C.ok)}<rect class="c" x="${x + pad + largura(F.mono, t.fim, sz) + 10 * k}" y="${yy - 17 * k}" width="${11 * k}" height="${21 * k}" fill="${C.amber}"/></g>`;
  return o;
}

function svg(w, h, titulo, corpo) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${titulo}"><title>${titulo}</title>${css}<defs><clipPath id="r"><rect width="${w}" height="${h}" rx="24"/></clipPath></defs><g clip-path="url(#r)"><rect width="${w}" height="${h}" fill="${C.ink}"/>${corpo}</g></svg>\n`;
}

for (const [loc, t] of Object.entries(T)) {
  const titulo = `Lucas Maciel Vieira. ${t.papel.join(". ")}.`;
  // computador
  let b = pixels(1280, 460, (x, y) => (x < 0.52 ? Math.max(0, y - 0.8) * 1.2 : 0.16 + (x - 0.5) * 0.3));
  b += txt(F.pixel, t.kicker, 64, 96, 22, C.amber);
  b += txt(F.bold, "Lucas Maciel", 60, 192, 92, C.cream, { ls: -0.04 }) + txt(F.bold, "Vieira", 60, 280, 92, C.cream, { ls: -0.04 });
  b += txt(F.text, t.papel[0], 64, 334, 25, C.cream) + txt(F.text, t.papel[1], 64, 368, 25, C.ash) + txt(F.text, t.lugar, 64, 402, 25, C.ash);
  b += terminal(t, 676, 51, 548, 1);
  writeFileSync(new URL(`banner-${loc}.svg`, out), svg(1280, 460, titulo, b));
  // celular
  b = pixels(640, 860, (x, y) => (y < 0.47 ? Math.max(0, x - 0.72) * 0.6 : 0.16));
  b += txt(F.pixel, t.kicker, 40, 72, 24, C.amber);
  b += txt(F.bold, "Lucas Maciel", 36, 168, 96, C.cream, { ls: -0.04 }) + txt(F.bold, "Vieira", 36, 260, 96, C.cream, { ls: -0.04 });
  b += txt(F.text, t.papel[0], 40, 318, 29, C.cream) + txt(F.text, t.papel[1], 40, 356, 29, C.ash) + txt(F.text, t.lugar, 40, 394, 29, C.ash);
  b += terminal(t, 32, 442, 576, 1.06);
  writeFileSync(new URL(`banner-${loc}-celular.svg`, out), svg(640, 860, titulo, b));
}

const icone = (pkg, n) => readFileSync(require.resolve(`${pkg}/icons/${n}.svg`), "utf8").match(/ d="([^"]+)"/)[1];
const stack = [
  ["TypeScript", "typescript"], ["JavaScript", "javascript"], ["Python", "python"], ["Next.js", "nextdotjs"],
  ["React", "react"], ["Astro", "astro"], ["Tailwind CSS", "tailwindcss"], ["Node.js", "nodedotjs"],
  ["PostgreSQL", "postgresql"], ["Supabase", "supabase"], ["Vitest", "vitest"], ["Playwright", "playwright"],
  ["Postman", "postman"], ["GitHub Actions", "githubactions"], ["Git", "git"], ["Vercel", "vercel"],
];
for (const [suf, cols, w, fs] of [["", 8, 1280, 19], ["-celular", 4, 640, 20]]) {
  const cel = (w - 48) / cols, alt = 138, h = (stack.length / cols) * alt + 40;
  let b = "";
  stack.forEach(([nome, id], i) => {
    const cx = 24 + cel * (i % cols) + cel / 2, y = 20 + alt * Math.floor(i / cols);
    const teste = ["vitest", "playwright", "postman", "githubactions"].includes(id);
    b += `<path transform="translate(${cx - 23} ${y + 24}) scale(1.92)" fill="${teste ? C.amber : C.cream}" d="${icone("simple-icons", id)}"/>`;
    b += txt(F.text, nome, cx, y + 108, fs, C.ash, { anchor: "middle" });
  });
  writeFileSync(new URL(`stack${suf}.svg`, out), svg(w, h, "Stack: " + stack.map((s) => s[0]).join(", "), b));
}
console.log("imagens geradas em assets/");
