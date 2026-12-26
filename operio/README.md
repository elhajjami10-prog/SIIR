# Operio

Caisse, stock, crédit clients et facturation pour les commerces au Maroc. Français et arabe, téléphone et ordinateur.

Application web sans étape de compilation : ouvrir `index.html` (ou servir le dossier avec n'importe quel serveur statique).

| Fichier | Rôle |
|---|---|
| `index.html` | Page et logo (tracé vectoriel) |
| `app.css` | Styles, thèmes clair et sombre, papier (ticket 80 mm, A4, étiquettes) |
| `data.js` | Dessins des produits, icônes, données d'exemple |
| `core.js` | État, calculs (TVA, timbre, marge, crédit, coût moyen), codes-barres, PDF |
| `views.js` | Écrans et documents imprimables |
| `actions.js` | Formulaires, paiement, scanner, événements |

Les prix sont saisis TTC. Les données sont enregistrées dans le navigateur (`localStorage`, clé `operio.v1`) : une version commerciale a besoin d'un serveur, de comptes utilisateurs et de licences.
