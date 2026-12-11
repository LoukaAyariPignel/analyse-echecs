# Analyse d'échecs et entraînement aux ouvertures

Site gratuit qui :

- **analyse tes parties chess.com** avec Stockfish, directement dans ton navigateur (rien n'est envoyé à un serveur) ;
- donne un **bilan de partie** (précision, Elo estimé, meilleurs coups, erreurs expliquées) ;
- t'**entraîne aux ouvertures** coup par coup, avec révisions espacées et parties contre l'adversaire.

Le moteur **Stockfish 19 Lite** n'est pas inclus dans le site : il se télécharge (1,9 Mo) la première fois
que tu analyses une partie, puis reste dans ton navigateur.

## Licences

- Stockfish : GPL v3 (voir `public/LICENCE-Stockfish-GPLv3.txt`), téléchargé depuis unpkg.com (paquet npm `stockfish`).
- chess.js : licence BSD-2.
- Police Nunito : SIL Open Font License (`public/www/fonts/OFL-Nunito.txt`).
- Ouvertures : base libre lichess-org/chess-openings (CC0) ; popularité calculée sur l'archive publique de parties Lichess.

Ce site n'est pas affilié à chess.com ni à Lichess.
