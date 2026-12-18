/** 단어장 붙여넣기 파싱: "word - 뜻", "word\t뜻", "word: 뜻", "word 뜻(한글)" */
export function parseWordLines(text: string): { word: string; meaning: string }[] {
  const out: { word: string; meaning: string }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").trim();
    if (!line) continue;
    let m = /^(.+?)\s*(?:\t|\s[-–—:=]\s|:\s*|\s{2,})\s*(.+)$/.exec(line);
    if (!m) m = /^([A-Za-z][A-Za-z'’ .-]*?)\s+([^A-Za-z].*)$/.exec(line);
    if (!m) continue;
    const word = m[1].trim();
    const meaning = m[2].trim();
    if (word && meaning && word.length <= 60 && meaning.length <= 120) out.push({ word, meaning });
  }
  return out.slice(0, 500);
}
