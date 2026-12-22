# Installer MARQIVO sur Plesk

Comptez une dizaine de minutes. Le nouveau site remplace les fichiers de l'ancien, jamais ses données.

1. **Sauvegarder.** Dans Plesk, ouvrez *Fichiers*, sélectionnez tout le contenu de `httpdocs`, puis *Archiver*. Téléchargez l'archive obtenue.
2. **Garder les données.** Ne supprimez pas les dossiers `App_Data`, `marqivo-data` et `marqivo-private` : ils contiennent vos réservations. Le nouveau site les relit au premier démarrage.
3. **Déposer.** Envoyez `marqivo-site.zip` dans `httpdocs`, puis *Extraire les fichiers* en acceptant de remplacer les fichiers existants. `index.html` doit se trouver directement dans `httpdocs`. **Supprimez ensuite `marqivo-site.zip` du serveur** : il contient les coordonnées des partenaires, et tout le monde pourrait le télécharger.
4. **Vérifier.** Ouvrez `https://marqivo.ma/`, puis `https://marqivo.ma/api/index.php?r=state`, qui doit répondre `{"ok":true,...}`.
5. **Entrer dans l'administration tout de suite.** Ouvrez `https://marqivo.ma/#/admin`. Si l'ancien compte est retrouvé, il fonctionne avec le même mot de passe. Sinon, la page propose de créer le compte : faites-le aussitôt, car la première personne qui remplit ce formulaire devient administratrice.
6. **Régler les e-mails.** *Réglages*, *Envoi des e-mails* : indiquez le serveur SMTP de votre boîte, envoyez-vous un test.
7. **Reprendre l'ancien navigateur.** Si vous administriez l'ancien site sur cet ordinateur, *Réglages*, *Données* propose de récupérer les partenaires et fiches qui y étaient restés.
8. **Donner les accès.** *Partenaires*, *Donner l'accès* : lien personnel à copier, à envoyer par WhatsApp ou par e-mail.

## Si quelque chose bloque

| Ce que vous voyez | Que faire |
| --- | --- |
| Erreur 500 sur tout le site | Renommez `web.config` en `web.config.bak` : le site fonctionne aussi sans lui. |
| « Le serveur ne peut pas écrire ses données » | Dans Plesk, donnez à l'utilisateur web le droit d'écriture sur `App_Data`. |
| L'API affiche du code au lieu de répondre | Activez PHP (7.4 ou plus récent) dans *Paramètres d'hébergement*. |
| Réglages, *Données* ne montre aucune reprise | Les anciens fichiers étaient ailleurs. Rien n'est perdu : envoyez une capture des dossiers de `httpdocs`. |

## Revenir en arrière

Extrayez l'archive de l'étape 1 dans `httpdocs`. Les données de l'ancien site n'ont pas été modifiées ; celles du nouveau portent un nom commençant par `v2-`.

Le site demande aux moteurs de recherche de ne pas l'indexer, comme l'ancien. Pour l'ouvrir à Google, retirez la ligne `noindex` de `index.html`.
