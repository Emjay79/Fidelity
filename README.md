# Tessera

Web app per raccogliere le carte fedeltà in un unico portafoglio digitale.
Demo WIP: https://emjay79.github.io/Fidelity/

## Avvio

Apri `index.html` in un browser moderno. Le carte vengono salvate in `localStorage` sul dispositivo corrente e non vengono inviate a un server. Per usare la fotocamera, apri la pagina da `localhost` o da un sito HTTPS e concedi l’autorizzazione richiesta dal browser.

## Funzioni

- Inserimento manuale di nome, categoria, codice a barre o QR code.
- Scansione dal vivo tramite la fotocamera sui browser che supportano `BarcodeDetector`.
- Visualizzazione del codice e copia del numero della tessera.
- Ricerca, filtri per categoria e rimozione delle tessere.
- Logo Simple Icons per alcuni marchi conosciuti, con possibilità di indicare l’URL del logo ufficiale.

La generazione dei codici e i loghi remoti usano librerie/CDN esterni; è necessaria una connessione internet per queste risorse. Se la scansione non è supportata, il codice può essere inserito manualmente.
