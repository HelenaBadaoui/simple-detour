/** Page de mot de passe, autonome : elle ne charge ni l'application ni ses données. */
export function renderPageAcces(message?: string): string {
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Simple Detour</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 1rem; background: #fdf5ef; color: #2b211d; font: 16px/1.5 system-ui, sans-serif; }
      form { width: 100%; max-width: 22rem; }
      h1 { margin: 0 0 1.25rem; font: 600 1.875rem/1.2 Georgia, serif; }
      label { display: block; margin-bottom: .5rem; }
      input, button { width: 100%; height: 3rem; border-radius: .75rem; font: inherit; }
      input { border: 1px solid #a8988e; background: #fff; padding: 0 1rem; color: inherit; }
      button { margin-top: .75rem; border: 0; background: #b54a26; color: #fff; font-weight: 600; cursor: pointer; }
      button:hover { background: #9c3e1e; }
      input:focus-visible, button:focus-visible { outline: 3px solid #2b211d; outline-offset: 2px; }
      p { margin: .75rem 0 0; color: #a3200d; }
    </style>
  </head>
  <body>
    <form method="post" action="/connexion">
      <h1>Simple Detour</h1>
      <label for="mot-de-passe">Mot de passe</label>
      <input id="mot-de-passe" name="mot-de-passe" type="password" autocomplete="current-password" required autofocus />
      <button type="submit">Entrer</button>
      ${message ? `<p role="alert">${message}</p>` : ""}
    </form>
  </body>
</html>`;
}
