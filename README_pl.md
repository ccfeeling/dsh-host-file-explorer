<div align="center">

[English](README.md) · [简体中文](README_zh.md) · [繁體中文](README_zh-TW.md) · [日本語](README_ja.md) · [한국어](README_ko.md) · [Türkçe](README_tr.md) · [Русский](README_ru.md) · [Tiếng Việt](README_vi.md) · [ไทย](README_th.md) · [Deutsch](README_de.md) · [Español](README_es.md) · [Français](README_fr.md) · [Українська](README_uk.md) · **Polski** · [Português (Brasil)](README_pt-BR.md) · [العربية](README_ar.md) · [فارسی](README_fa.md) · [Bahasa Indonesia](README_id.md) · [Italiano](README_it.md)

# Eksplorer plików DSH Host

### Plugin DeepSeek Harness, który dodaje wpis na lewym pasku bocznym umożliwiający przeglądanie systemu plików maszyny, na której działa Harness.

[![Licencja MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
[![Wpis na pasku bocznym](https://img.shields.io/badge/sidebar-entry-28-4CB1?style=flat-square)](#funkcje)
[![Transport Host/Client Remote](https://img.shields.io/badge/transport-Host%2FClient_Remote-4CB1?style=flat-square)](#architektura)

</div>

---

Przeglądaj system plików maszyny Host z wnętrza Harness: listy katalogów z rodzajami, rozmiarami i czasami modyfikacji, podgląd plików tekstowych oraz tworzenie folderów. Każdy odczyt przechodzi przez kanał Remote Host/Client — tę samą granicę, której używają własne narzędzia systemu plików agenta. Pliki można pobrać do przeglądarki, a obrazy wyświetlać w miejscu. Pliki można też wgrać do otwartego katalogu. Pliki można przeciągnąć wprost na panel, panel czyta pierwsze bajty pliku i wie, co on naprawdę zawiera, a otwarty katalog można policzyć i wyeksportować.

![Пanel plików hosta](assets/screenshot-1.png)

## Funkcje

| Funkcja | Opis |
| --- | --- |
| Pobieranie pliku | Przekazuje plik przeglądarce przez uwierzytelnioną trasę plików samego Harness, pod jego własną nazwą |
| Podgląd obrazu | Wyświetla obraz PNG, JPEG, GIF, WebP, AVIF lub SVG w miejscu, zamiast czytać go jako tekst |
| Lista katalogów | Najpierw katalogi, potem pliki, każdy z rozmiarem i czasem modyfikacji; ukryte wpisy są przygaszone |
| Nawigacja po ścieżkach | Przejdź do ścieżki bezwzględnej, wróć do katalogu nadrzędnego lub skorzystaj ze skrótów dla HOME, tmp, cwd i katalogu głównego systemu plików |
| Podgląd pliku | Odczytuje pierwsze 256 KiB pliku tekstowego i go wyświetla; pliki binarne zgłaszają się zamiast wypisywać bałagan |
| Tworzenie folderów | Tworzy podkatalog jednopoziomowy w bieżącym katalogu |
| Interfejs wielojęzyczny | Każdy widoczny tekst przechodzi przez `ctx.locale`; panel ma dwanaście języków i podąża za językiem interfejsu |
| Wgrywanie pliku | Wysyła plik z przeglądarki do otwartego katalogu jednym wywołaniem Remote przenoszącym bajty |
| Przesyłanie przeciąganiem | Przyjmuje pliki i foldery upuszczone na panel i zapisuje je w otwartym katalogu |
| Rozpoznawanie zawartości | Czyta pierwsze bajty pliku: obraz po zmianie nazwy pozostaje obrazem, a tekst bez rozszerzenia pozostaje tekstem |
| Bezpieczne przesyłanie | Te same bajty nie są zapisywane dwa razy: przesłanie powtarzające to, co już jest, zostaje na miejscu, a inne bajty trafiają obok pod pierwszą wolną nazwą |
| Podsumowanie katalogu | Liczy pliki, foldery i bajty otwartego katalogu oraz pokazuje, jakie typy plików zajmują miejsce |
| Eksport listy | Zapisuje otwartą listę w pliku CSV lub JSON, który pobiera przeglądarka |
| Zawijanie długich wierszy | Przełącznik w podglądzie zawija długie wiersze; przeglądarka zapamiętuje wybór |
| Tworzenie pliku | Tworzy pusty plik w otwartym katalogu; nazwa już zajęta nigdy nie jest nadpisywana |
| Wyszukiwanie po nazwie | Przeszukuje otwarte drzewo w poszukiwaniu plików, których nazwa zawiera wpisany tekst |
| Stan repozytorium | Pokazuje gałąź i zmienione pliki repozytorium, do którego należy otwarty katalog |
| Konsola poleceń | Wykonuje polecenie w otwartym katalogu i wypisuje jego wynik |

## Instalacja

### Za pomocą menedżera pluginów (zalecane)

Sklonuj to repozytorium, a następnie zainstaluj je z menedżera pluginów Harness:

```bash
# clone
git clone https://github.com/ccfeeling/dsh-host-file-explorer.git

# install into a DSH profile (replace the profile name and path with yours)
dsh plugin --profile web add /path/to/dsh-host-file-explorer
```

Odpowiadające wywołanie narzędzia to `plugin_manager { action: 'install_bundle', target: '<local path>' }`.

### Z rynku wtyczek

Wtyczka znajduje się na liście [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin), więc rynek może zainstalować ją wprost z GitHub:

```bash
dsh plugin --profile web add github:ccfeeling/dsh-host-file-explorer
```

### Jako zależność profilu

```jsonc Wgrany plik idzie kanałem Remote tak jak każde inne polecenie: bajty pliku są w nim samym, a nie w ścieżce plikowej przeglądarki.
// ~/.dsh/profiles/<profile>/package.json
{
  "dependencies": {
    "@local/dsh-host-file-explorer": "link:/abs/path/to/dsh-host-file-explorer"
  }
}
```

Po instalacji na pasku bocznym, za Plugins i Schedules, pojawia się **ikona folderu**. Kliknij ją, aby otworzyć panel.

> **Uwaga**: jeśli Twój profil ma zależność, która dostarcza agent skills (na przykład `dsh-answer-me-with-html`), pnpm 10.11+ i 12.x odmawiają instalacji, dopóki katalog skills nie zostanie zadeklarowany, i kończą się błędem `ERR_PNPM_NO_AGENT_SKILLS_DIR`. Wyłącz własne linkowanie skills w pnpm za pomocą jednej sekcji w `pnpm-workspace.yaml` profilu:
>
> ```yaml
> skills:
>   dirs: []
> ```

## Architektura

Plugin to standardowy bundle DSH z połową Host i połową Client:

```
index.js   (Host)    ctx.hostFiles  ——  thirteen verbs over node:fs/promises
client.js  (Client)  sidebar entry + main panel + Remote namespace mount
```

**Połowa Host** udostępnia usługę `ctx.hostFiles` i oznacza jej werby dla transportu Remote znacznikiem prototypu `@deepseek-ai/dsh-typert-protocol/remote-methods`, dzięki czemu brama może ją wykryć w trybie SRC:

| Metoda | Parametry | Zwraca |
| --- | --- | --- |
| `roots()` | — | Znane lokalizacje (HOME, tmp, cwd, katalog główny systemu plików) |
| `list(path, signal)` | `path` | `{ path, parent, home, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `stat(path, signal)` | `path` | `{ path, kind, size, modified, mime }` |
| `read(path, signal)` | `path` | `{ path, size, modified, binary, truncated, text }` |
| `mkdir(path, name, signal)` | `path`, `name` | `{ path }` |
| `upload(path, name, data, signal)` | `path`, `name`, `data` | `{ path, name, size, deduplicated }` |
| `inspect(path, signal)` | `path` | `{ path, kind, mime, size, modified }` |
| `mkdirp(path, relative, signal)` | `path`, `relative` | `{ path }` |
| `limits()` | — | Największy plik, jaki jedno pobranie może przenieść |
| `createFile(path, name, signal)` | `path`, `name` | `{ path, name, size }` |
| `search(path, query, signal)` | `path`, `query` | `{ path, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `git(path, signal)` | `path` | `{ path, root, branch, changes[{ status, path }] }` |
| `exec(path, command, signal)` | `path`, `command` | `{ command, code, stdout, stderr }` |

`signal` musi być ostatnim parametrem: brama parsuje sygnaturę metody za pomocą `Function.prototype.toString()`, aby wyznaczyć parametry przesyłane po łączu, a uszkodzona sygnatura powoduje niepowodzenie wywołania.

### Jak pliki trafiają do przeglądarki

Strona nigdy nie przenosi bajtów pliku kanałem Remote. Pyta Host o adres pliku na uwierzytelnionej trasie plików samego Harness — tej samej, której używa dostarczany podgląd dokumentów dla obrazów wewnątrz dokumentu Markdown — a przeglądarka pobiera go przy użyciu sesji, którą strona już ma. Dzięki temu pobieranie zachowuje własną nazwę pliku, a podgląd otrzymuje rzeczywisty typ zawartości, więc PNG rysowany jest jako PNG.

Jedna odpowiedź jest ograniczona limitem bajtów załączników Harness (domyślnie 20 MiB). Strona odczytuje tę liczbę z Host i odrzuca zbyt duże pobranie, wyjaśniając powód, zamiast rozpoczynać transfer, który by się nie powiódł.

**Połowa Client** ręcznie tworzy wkład Remote w Typert, montuje go za pomocą `ctx.remote.$mount(...)`, a następnie rejestruje dwa sloty:

- `sidebar.panellist`: id `host-files`, kolejność `30`, z własną ikoną folderu;
- `main`: key `host-files`, panel otwierany przez przycisk na pasku bocznym.

### Dwie pułapki warte poznania

1. **Przestrzeni nazw nie można zadeklarować jako własnego inject pluginu.** Zamontowany `remote.hostFiles` jest odrębną usługą i pojawia się dopiero po wykonaniu montowania tego pluginu — fiber, który na niego czeka, nigdy by się nie obudził, więc plugin nigdy by nie wystartował. Odczytuj go zamiast tego za pomocą `ctx.get('remote.hostFiles')`, punktu wejścia mixina Cordis, który pobiera usługę wprost ze wspólnego magazynu:

   ```js
   const namespace = ctx.get('remote.hostFiles');
   ```

   Dystrybuowane pluginy mogą wpisać `inject: ['remote.agentPresets']` tylko dlatego, że inny pakiet montuje te przestrzenie nazw, co pozwala konsumentowi swobodnie zadeklarować zależność.

2. **Połowa kliencka opiera się na dwóch usługach klienckich Harnessa.** Panel odczytuje listę sesji (`@deepseek-ai/dsh-api-session-controller`), aby otworzyć się w katalogu roboczym sesji, i informuje `@deepseek-ai/dsh-client-ui-layout`, że jest na ekranie, więc prawy pasek boczny ustępuje miejsca. Reszta opiera się tylko na `react` i `zod`.

## Uprawnienia i granice

- Plugin czyta system plików hosta z **uprawnieniami samego procesu Harness**: może odczytać wszystko, co może odczytać konto, które go uruchamia. To jest nieodłączne od natury eksploratora plików hosta, więc włączaj go tylko na maszynach i kontach, którym ufasz.
- Wtyczka **tylko odczytuje, poza tym, co sama strona zapisuje**: tworzy plik lub katalog i wgrywa plik. Nie modyfikuje, nie usuwa i nie zmienia nazwy pliku, który już istnieje: wgranie nigdy nie zastępuje pliku, zapisuje się obok pod wolną nazwą.
- Wtyczka może **wykonać polecenie** w otwartym katalogu i odczytać gałąź oraz zmiany otaczającego repozytorium. Poleceniem jest to, co wpisała osoba; Harness ogranicza je do 20 sekund i 64 KiB wyniku.
- Jedno listowanie zwraca najwyżej 2000 wpisów, a jeden podgląd odczytuje najwyżej 256 KiB.
- Jedno pobranie przenosi najwyżej limit bajtów załączników Harness (domyślnie 20 MiB); przy przekroczeniu panel najpierw wyjaśnia powód.

## Rozwój

```bash
node --check index.js
node --check client.js
npm pack --dry-run      # inspect the file list that actually ships
```

Podczas lokalnego rozwoju profil wskazuje na katalog roboczy za pomocą `link:`, więc zmiana staje się widoczna po odświeżeniu przeglądarki (moduł client jest wersjonowany według skrótu zawartości).

## Licencja

MIT, zob. [LICENSE](LICENSE).
