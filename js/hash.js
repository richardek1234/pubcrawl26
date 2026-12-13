/*
 * Hashovanie hesiel – rovnaká funkcia sa používa pri prihlásení aj v tools/hash.html.
 * Heslo sa pred hashovaním orezá o medzery a prevedie na malé písmená,
 * takže "Pivo " a "pivo" sú to isté heslo.
 *
 *  hashPassword(heslo) – hash, ktorý je verejne v data/config.js (overenie hesla)
 *  progressKey(heslo)  – INÝ hash, používa sa ako ID dokumentu s postupom teamu vo Firebase.
 *                        Nikde nie je zverejnený, takže bez hesla sa k postupu nedá dostať.
 */
(function () {
  function normalize(password) {
    return String(password).trim().toLowerCase();
  }

  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  window.hashPassword = (password) => sha256("best-pubcrawl:" + normalize(password));
  window.progressKey = (password) => sha256("best-pubcrawl-progress:" + normalize(password));
})();
