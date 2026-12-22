# MARQIVO

Plateforme de réservation au Maroc : site public, espace partenaire et administration.

- `src/` : interface (Preact, regroupée par esbuild). `hero.js` : l'arc en WebGL ; `map.jsx` : la carte.
- `public/api/` : API PHP sans base de données (7.4 ou plus). `index.php` : actions ; `domain.php` : prix, disponibilités, reprise ; `core.php` : sécurité et stockage.
- `tools/partners.py` : crée `public/api/seed/partners.php` depuis la liste Excel. Ce fichier contient des coordonnées privées et n'est pas versionné.

```
npm install
npm run dev     # http://127.0.0.1:8080
npm test        # API sur données jetables
npm run zip     # marqivo-site.zip, à déposer dans httpdocs
```
