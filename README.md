# Tessera

Web app per raccogliere le carte fedeltà in un unico portafoglio digitale.
Demo WIP: https://emjay79.github.io/Fidelity/

## Avvio e installazione

Per provare l’app in locale, avvia un server statico dalla cartella del progetto:

```sh
python -m http.server 8000
```

Poi apri `http://localhost:8000`. Su un sito pubblicato, usa HTTPS. L’app è una PWA: i browser compatibili mostrano il comando **Installa app**; su iOS si può usare **Condividi → Aggiungi alla schermata Home**. L’apertura diretta di `index.html` funziona per l’uso base, ma non permette installazione né service worker.

Le carte vengono salvate in `localStorage` sul dispositivo corrente e non vengono inviate a un server. La fotocamera richiede `localhost` o HTTPS e l’autorizzazione del browser.

## Funzioni

- Inserimento manuale di nome, categoria, codice a barre o QR code.
- Scansione dal vivo tramite la fotocamera sui browser che supportano `BarcodeDetector`.
- Visualizzazione del codice e copia del numero della tessera.
- Ricerca, filtri per categoria e rimozione delle tessere.
- Logo Simple Icons per alcuni marchi conosciuti, con possibilità di indicare l’URL del logo ufficiale.
- Installazione come app e cache del guscio dell’app per l’apertura offline.

La generazione dei codici e i loghi remoti usano librerie/CDN esterni; dopo la prima visita controllata dal service worker possono essere disponibili dalla cache offline. Se la scansione non è supportata, il codice può essere inserito manualmente.
