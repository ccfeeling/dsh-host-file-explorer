<div align="center">

[English](README.md) · [简体中文](README_zh.md) · [繁體中文](README_zh-TW.md) · [日本語](README_ja.md) · [한국어](README_ko.md) · [Türkçe](README_tr.md) · [Русский](README_ru.md) · [Tiếng Việt](README_vi.md) · [ไทย](README_th.md) · [Deutsch](README_de.md) · [Español](README_es.md) · [Français](README_fr.md) · [Українська](README_uk.md) · [Polski](README_pl.md) · [Português (Brasil)](README_pt-BR.md) · [العربية](README_ar.md) · [فارسی](README_fa.md) · [Bahasa Indonesia](README_id.md) · **Italiano**

# DSH Host Esploratore di File

### Un plugin DeepSeek Harness che aggiunge una voce nella barra laterale sinistra per sfogliare il file system della macchina su cui è in esecuzione l'Harness.

[![Licenza MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
[![Voce nella barra laterale](https://img.shields.io/badge/sidebar-entry-28-4CB1?style=flat-square)](#funzionalità)
[![Trasporto](https://img.shields.io/badge/transport-Host%2FClient_Remote-4CB1?style=flat-square)](#architettura)

</div>

---

Sfoglia il file system della macchina host dall'interno dell'Harness: elenchi di directory con tipo, dimensione e data di modifica, anteprime dei file di testo e creazione di cartelle. Ogni lettura passa dal canale Remote Host/Client, lo stesso confine che usano gli strumenti del file system dell'agente stesso. I file si possono scaricare nel browser e le immagini si visualizzano direttamente nel riquadro. I file possono anche essere caricati nella cartella aperta. I file si possono trascinare direttamente sul pannello, il pannello legge i primi byte di un file per capire che cosa contiene davvero, e la cartella aperta si può contare ed esportare.

![Pannello dei file dell’host](assets/screenshot-1.png)

## Funzionalità

| Funzionalità | Descrizione |
| --- | --- |
| Download del file | consegna il file al browser tramite la rotta di file autenticata dello stesso Harness, con il nome del file |
| Anteprima immagine | mostra in linea un'immagine PNG, JPEG, GIF, WebP, AVIF o SVG, invece di leggerla come testo |
| Elenco delle directory | Prima le directory, poi i file, ciascuno con dimensione e data di modifica; le voci nascoste sono attenuate |
| Navigazione nei percorsi | Salta a un percorso assoluto, sali alla directory superiore o usa le scorciatoie per HOME, tmp, cwd e la radice del file system |
| Anteprima dei file | Legge i primi 256 KiB di un file di testo e li visualizza; i file binari si dichiarano tali invece di stampare rumore |
| Creazione di cartelle | Crea una sottodirectory a un solo segmento dentro la directory corrente |
| Interfaccia multilingue | Ogni testo visibile passa per `ctx.locale`; il pannello porta con sé dodici lingue e segue la lingua dell’interfaccia |
| Caricamento file | Invia un file dal browser alla cartella aperta, in una chiamata Remote che porta con sé i byte |
| Caricamento trascinando | Prende i file e le cartelle rilasciati sul pannello e li scrive nella cartella aperta |
| Riconoscimento del contenuto | Legge i primi byte di un file: un'immagine rinominata resta un'immagine e un testo senza estensione resta testo |
| Caricamenti sicuri | Gli stessi byte non vengono mai scritti due volte: un caricamento che ripete ciò che c'è già resta dov'è, e byte diversi vengono scritti accanto con il primo nome libero |
| Riepilogo della cartella | Conta file, cartelle e byte della cartella aperta e mostra quali tipi di file occupano spazio |
| Esportazione dell'elenco | Scrive l'elenco aperto in un file CSV o JSON che il browser scarica |
| Manda a capo le righe lunghe | Un interruttore nell'anteprima manda a capo le righe lunghe; il browser ricorda la scelta |
| Creazione di file | Crea un file vuoto nella cartella aperta; un nome già preso non viene mai sovrascritto |
| Ricerca per nome | Cerca nell'albero aperto i file il cui nome contiene ciò che è stato digitato |
| Stato del repository | Mostra il branch e i file modificati del repository a cui appartiene la cartella aperta |
| Console dei comandi | Esegue un comando nella cartella aperta e stampa ciò che ha risposto |

## Installazione

### Con il gestore dei plugin (consigliato)

Clona questo repository, poi installalo dal gestore di plugin dell'Harness:

```bash
# clone
git clone https://github.com/ccfeeling/dsh-host-file-explorer.git

# install into a DSH profile (replace the profile name and path with yours)
dsh plugin --profile web add /path/to/dsh-host-file-explorer
```

La chiamata corrispondente è `plugin_manager { action: 'install_bundle', target: '<local path>' }`.

### Dal mercato dei plugin

Il plugin è nell’elenco [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin), quindi il mercato può installarlo direttamente da GitHub:

```bash
dsh plugin --profile web add github:ccfeeling/dsh-host-file-explorer
```

### Come dipendenza del profilo

```jsonc Un file caricato percorre il canale Remote come ogni altro comando: i suoi byte viaggiano dentro quella chiamata, non lungo la rotta dei file del browser.
// ~/.dsh/profiles/<profile>/package.json
{
  "dependencies": {
    "@local/dsh-host-file-explorer": "link:/abs/path/to/dsh-host-file-explorer"
  }
}
```

Dopo l'installazione compare una **icona di cartella** nella barra laterale, dopo Plugins e Schedules. Cliccala per aprire il pannello.

> **Nota**: se il tuo profilo ha una dipendenza che distribuisce agent skill (per esempio `dsh-answer-me-with-html`), pnpm 10.11+ e 12.x rifiutano di installare finché la directory delle skill non viene dichiarata, e falliscono con `ERR_PNPM_NO_AGENT_SKILLS_DIR`. Disattiva il collegamento delle skill di pnpm con un'unica stanza nel `pnpm-workspace.yaml` del profilo:
>
> ```yaml
> skills:
>   dirs: []
> ```

## Architettura

Il plugin è un bundle DSH standard con una metà Host e una metà Client:

```
index.js   (Host)    ctx.hostFiles  ——  thirteen verbs over node:fs/promises
client.js  (Client)  sidebar entry + main panel + Remote namespace mount
```

La **metà Host** fornisce il servizio `ctx.hostFiles` e contrassegna i suoi verbi per il trasporto Remote con il marcatore di prototipo `@deepseek-ai/dsh-typert-protocol/remote-methods`, così il gateway può scoprirlo in modalità SRC:

| Metodo | Parametri | Restituisce |
| --- | --- | --- |
| `roots()` | — | Percorsi noti (HOME, tmp, cwd, radice del file system) |
| `list(path, signal)` | `path` | `{ path, parent, home, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `stat(path, signal)` | `path` | `{ path, kind, size, modified, mime }` |
| `read(path, signal)` | `path` | `{ path, size, modified, binary, truncated, text }` |
| `mkdir(path, name, signal)` | `path`, `name` | `{ path }` |
| `upload(path, name, data, signal)` | `path`, `name`, `data` | `{ path, name, size, deduplicated }` |
| `inspect(path, signal)` | `path` | `{ path, kind, mime, size, modified }` |
| `mkdirp(path, relative, signal)` | `path`, `relative` | `{ path }` |
| `limits()` | — | Il file più grande che un download può trasportare |
| `createFile(path, name, signal)` | `path`, `name` | `{ path, name, size }` |
| `search(path, query, signal)` | `path`, `query` | `{ path, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `git(path, signal)` | `path` | `{ path, root, branch, changes[{ status, path }] }` |
| `exec(path, command, signal)` | `path`, `command` | `{ command, code, stdout, stderr }` |

`signal` deve essere l'ultimo parametro: il gateway analizza la firma del metodo con `Function.prototype.toString()` per ricavare i parametri sul filo e una firma malformata fa fallire la chiamata.

### Come i file arrivano al browser

La pagina non trasporta mai byte di file attraverso il canale Remote. Chiede all'Host l'indirizzo del file sulla rotta di file autenticata dello stesso Harness — la stessa usata dall'anteprima dei documenti inclusa per le immagini dentro un documento Markdown — e il browser lo recupera con la sessione che la pagina possiede già. Così un download mantiene il nome del file e un'anteprima riceve il vero tipo di contenuto: un PNG viene disegnato come PNG.

Una risposta è limitata dal limite di byte degli allegati di Harness (20 MiB per impostazione predefinita). La pagina legge quel numero dall'Host e rifiuta un download troppo grande spiegandone il motivo, invece di avviare un trasferimento che fallirebbe.

La **metà Client** scrive a mano un contributo Typert Remote, lo monta con `ctx.remote.$mount(...)` e poi registra due slot:

- `sidebar.panellist`: id `host-files`, ordine `30`, con la propria icona di cartella;
- `main`: key `host-files`, il pannello che il pulsante nella barra laterale apre.

### Due trappole da conoscere

1. **Il namespace non può essere dichiarato come inject del plugin stesso.** Il `remote.hostFiles` montato è un servizio a sé stante e compare solo dopo che il montaggio di questo plugin è avvenuto — una fiber che lo attende non si risveglierebbe mai, quindi il plugin non partirebbe mai. Leggilo invece con `ctx.get('remote.hostFiles')`, il punto d'ingresso del mixin Cordis che legge un servizio direttamente dal magazzino condiviso:

   ```js
   const namespace = ctx.get('remote.hostFiles');
   ```

   I plugin distribuiti possono scrivere `inject: ['remote.agentPresets']` solo perché un altro package monta quei namespace, il che lascia a un consumatore la libertà di dichiarare la dipendenza.

2. **La metà client si appoggia a due servizi client del Harness.** Il pannello legge l'elenco delle sessioni (`@deepseek-ai/dsh-api-session-controller`) per aprirsi nella cartella di lavoro della sessione e segnala a `@deepseek-ai/dsh-client-ui-layout` che è a schermo, così la barra laterale destra si fa da parte. Per il resto dipende solo da `react` e `zod`.

## Permessi e confini

- Il plugin legge il file system dell'host con i **privilegi del processo Harness stesso**: può leggere tutto ciò che l'account che lo esegue è in grado di leggere. Questo è intrinseco a ciò che un esploratore di file dell'host è, quindi abilitalo solo su macchine e account di cui ti fidi.
- Il plugin è **in sola lettura, a parte di ciò che scrive la pagina stessa**: crea un file o una cartella e carica un file. Non modifica, non elimina e non rinomina un file già presente: un caricamento non sostituisce mai un file, viene scritto accanto con un nome libero.
- Il plugin può **eseguire un comando** nella cartella aperta e leggere il branch e le modifiche del repository circostante. Il comando è quello digitato dalla persona; l'Harness lo limita a 20 secondi e 64 KiB di output.
- Un elenco restituisce al massimo 2000 voci e un'anteprima legge al massimo 256 KiB.
- Un download trasporta al massimo il limite di byte degli allegati di Harness (20 MiB per impostazione predefinita); se lo supera, il riquadro spiega prima il motivo.

## Sviluppo

```bash
node --check index.js
node --check client.js
npm pack --dry-run      # inspect the file list that actually ships
```

Durante lo sviluppo locale il profilo punta alla working directory con `link:`, quindi una modifica è attiva dopo un aggiornamento del browser (il modulo client è versionato in base all'hash del contenuto).

## Licenza

MIT, vedi [LICENSE](LICENSE).
