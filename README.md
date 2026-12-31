# Pendu Marin · Ocean Hangman

[**Jouer en ligne · Play online**](https://speccy88.github.io/pendu-marin/)

Retrouve les mots de l’océan avant de manquer d’air. Dans le mode **Pendu**, propose une lettre à la fois. Dans **Mot mystère**, tu as six essais pour trouver un mot de cinq lettres.

Le bouton **FR** ou **EN** ouvre le choix de langue. Le mode automatique suit la première langue compatible annoncée par ton navigateur et utilise l’anglais en dernier recours. Tes mots en cours et tes résultats restent sur cet appareil, séparés par langue. Un changement de langue conserve le niveau et le mode de jeu.

## English

Guess ocean words before your air runs out. **Hangman** reveals matching letters one guess at a time. **Mystery Word** gives you six tries to uncover a five-letter word.

Use **FR** or **EN** to switch languages. Automatic mode follows your browser preferences and falls back to English. Each language has its own saved rounds and scores on this device.

## Développement

Le jeu fonctionne sans serveur applicatif. Chaque langue propose 568 mots, dont 160 de cinq lettres. Les fichiers de `dist/` contiennent le jeu complet, ses images, ses indices et ses ressources sonores.

```sh
node verifier.cjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Ouvre [la version locale](http://127.0.0.1:8765/). Le test Node.js parcourt tous les mots dans les deux langues, vérifie les lettres répétées et teste la migration des sauvegardes françaises. GitHub Pages sert le contenu de `dist/` depuis la branche `gh-pages`.

Le jeu utilise Nunito, fourni avec sa [licence](dist/assets/OFL.txt).
