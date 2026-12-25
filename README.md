# The Christmas Thread

Un conte interactif de Noël en huit scènes, réalisé avec Next.js, GSAP, Three.js et Web Audio. La caméra se déplace dans un décor continu, du sapin tracé au village, au ciel étoilé et à la lettre.

## Lancer le projet

```sh
npm ci
npm run dev
```

Le site s’ouvre à [localhost:3000](http://localhost:3000). Pour vérifier et construire la version de production, exécuter `npm run typecheck`, puis `npm run build`. Le dossier `out/` contient le site statique à publier.

## Personnaliser la surprise

Tout se règle dans [lib/christmas.ts](lib/christmas.ts). Camille et Jules sont les prénoms de démonstration.

- Modifier les prénoms, le lien avec le destinataire (`friend`, `family`, `colleague`, `partner`) et la langue (`fr` ou `en`).
- Placer les photos dans `public/` et renseigner les chemins qui commencent par `/` dans `recipientPhoto` et `memories`. Sans portrait, la boule à neige affiche la constellation des initiales.
- Laisser `personalMessage` et `finalMessage` à `null` pour les textes intégrés. Pour une lettre personnalisée, séparer les paragraphes par une ligne vide.
- Modifier les souhaits et la palette dans `wishes` et `theme`.
- Pour remplacer la bande originale, fournir un fichier audio autorisé et, au besoin, neuf repères en secondes dans `backgroundMusic.chapters` pour délimiter les huit passages. Sans repères, le fichier entier est utilisé. Les effets sonores et la musique se désactivent individuellement en mettant leur source à `null`. Un extrait autorisé placé dans `public/audio/` peut être joué une seule fois au final en renseignant `finalAudio`.


Les liens personnalisés suivent le format `/expéditeur&destinataire`. Par exemple, `/nehemie&Michel` signe la lettre « Néhémie » et l’adresse à Michel. Les espaces et accents sont acceptés dans les noms avec l’encodage habituel des URL.

Pour ajouter une photo dans la boule à neige, ajouter le paramètre `url` :

```text
https://ton-domaine.fr/nehemie&michel?url=https://ton-domaine.fr/photos/michel.jpg
```

Pour plusieurs photos, séparer leurs adresses par des virgules :

```text
https://ton-domaine.fr/nehemie&eliel?url=https://ton-domaine.fr/photos/1.jpg,https://ton-domaine.fr/photos/2.jpg,https://ton-domaine.fr/photos/3.jpg
```

Les photos chargées apparaissent dans la boule de cristal et défilent en boucle toutes les quatre secondes, avec un fondu. Les photos inaccessibles sont ignorées. Une seule photo reste affichée en continu.

L’image doit être accessible publiquement via HTTP ou HTTPS. Sans `url`, avec une valeur invalide ou si le chargement échoue, la boule conserve les initiales du destinataire. Si l’adresse de l’image contient ses propres paramètres (`&`, `+`, `#`, etc.), encoder toute cette adresse avec `encodeURIComponent` avant de l’ajouter :

```js
const lien = "https://ton-domaine.fr/nehemie&michel?url=" + encodeURIComponent(urlPubliqueDeLaPhoto);
```

Pour une liste :

```js
const lien = "https://ton-domaine.fr/nehemie&eliel?url=" + photos.map(encodeURIComponent).join(",");
```

Les liens de partage Google Drive au format `https://drive.google.com/file/d/IDENTIFIANT/view?usp=sharing` sont également acceptés et convertis automatiquement en adresse d’image. Le fichier Drive doit être accessible à « Tous les utilisateurs disposant du lien » en lecture. Il est aussi possible d’utiliser les formats Drive `/open?id=...` et `/uc?id=...`.

La photo est chargée directement par le navigateur ; elle n’est pas ajoutée à l’archive ZIP. Après cette modification du code, relancer `./build-static.sh` pour préparer la nouvelle version à publier.

## Décors et son

Le sapin du prélude est un tracé original animé avec GSAP. Le mouvement du point lumineux qui révèle le tracé s’inspire de [Merry Christmas From Chris! de Chris Gannon](https://codepen.io/chrisgannon/pen/KZMYmp).

Les WebP de [public/art](public/art) ont été créés avec l’outil ImageGen intégré. Les décors utilisés représentent un village endormi sous la neige, un ciel étoilé aux aurores diffuses, une forêt bleue avec une clairière et un bureau en noyer éclairé par des bougies. Chaque décor conserve une zone sombre à gauche pour le texte. Une version réduite est disponible pour chaque image.

La bande instrumentale de 86 secondes et les effets de [public/audio](public/audio) ont été générés avec Sound. Le navigateur les charge après une interaction et fond la musique d’un chapitre à l’autre.

La piste du final provient de la vidéo WhatsApp fournie par le propriétaire du projet. Elle est conservée intégralement, avec une baisse de volume de 3 dB et de courts fondus aux extrémités. Elle commence après la révélation des textes du final.

## Créer le ZIP pour un serveur mutualisé

À la racine du projet, lancer :

```sh
./build-static.sh
```

Le script installe les dépendances si elles sont absentes, vérifie le projet, construit le site statique et crée `build/the-christmas-thread-static.zip`. Il fonctionne aussi depuis un autre dossier en utilisant son chemin complet. Node.js, npm et `zip` doivent être installés sur l’ordinateur qui lance le script.

Déposer le ZIP sur le serveur avec cPanel ou FTP, puis l’extraire dans la racine du domaine (généralement `public_html`). `index.html`, `.htaccess`, `_next/`, `art/` et `audio/` doivent être directement dans cette racine. Le serveur mutualisé n’a besoin ni de Node.js ni de npm. Ce script prépare uniquement l’archive et ne transfère rien vers le serveur.

## Publier sur o2switch

Après `npm run build`, transférer le contenu du dossier `out/`, y compris le fichier caché `.htaccess`, dans la racine du domaine configurée dans cPanel. Pour le domaine principal, il s’agit généralement de `public_html`. Le site utilise HTML, CSS, JavaScript, images et audio. La personnalisation des liens est traitée dans le navigateur.

Le fichier `.htaccess` fournit `index.html` pour les chemins personnalisés tout en laissant l’URL intacte. L’archive `build/the-christmas-thread-static.zip` contient directement les fichiers à extraire à la racine du domaine.


## Déploiement statique automatisé

```sh
npm run deploy
```

Cette commande vérifie TypeScript, construit le site dans `out/` et crée `build/the-christmas-thread-static.zip` (avec `.htaccess` et `.nojekyll`). L’archive peut être extraite à la racine du domaine dans cPanel. Node.js et Python 3 sont nécessaires sur le poste qui prépare la publication ; le serveur ne sert que des fichiers statiques.

Pour publier directement sur o2switch ou un hébergement statique accessible en SSH :

```sh
npm run deploy -- --host utilisateur@serveur --path /home/utilisateur/public_html
```

Les variables `DEPLOY_HOST` et `DEPLOY_PATH` peuvent remplacer ces options. La connexion utilise votre configuration SSH et nécessite `rsync` sur les deux machines. `--dry-run` construit l’export et simule le transfert. Le script remplace les fichiers du site sans supprimer les autres fichiers distants. Les liens personnalisés nécessitent la réécriture définie dans `.htaccess` sur Apache, ou une règle équivalente vers `index.html` chez un autre hébergeur.

La neige réagit au pointeur et à l’inclinaison de l’appareil, avec une position neutre calibrée au premier événement. Sur iOS, l’autorisation des capteurs est demandée lors du clic sur « Suivre le fil ». Les capteurs exigent HTTPS (ou localhost) et les mouvements respectent la préférence de réduction des animations.
