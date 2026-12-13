# Vizzo — Design system (aprobat 2026-12-13)

Direcție: standardul SaaS medical (Doctolib, Linear, Stripe) executat ca iverson.inc / identia.com. Calm, premium și ușor de folosit, pentru recepționere de 50 de ani la fel de bine ca pentru patroni de clinici.

## Fonturi
- **Titluri:** Rethink Sans 700 (măsurat pe macheta aprobată; Schibsted Grotesk a ieșit a doua), spațiere strânsă (-0.03em), titluri mari (până la ~7rem pe desktop). Are diacritice românești complete.
- **Text și interfață:** Geist 400/500/600, cu cifre tabulare (`font-variant-numeric: tabular-nums`) pentru ore, prețuri și date.
- Niciun text vizibil sub 16px. Fără Inter sau Roboto.

## Paletă (variabile CSS)
| Variabilă | Valoare | Rol |
|---|---|---|
| `--ground` | `#F4F4F0` | fundalul paginii, gri cald foarte deschis |
| `--surface` | `#FFFFFF` | panouri, widget, câmpuri |
| `--ink` | `#0F100D` | text, butonul principal |
| `--ink-2` | `#55584F` | text secundar |
| `--rule` | `#DCDDD6` | linii de 1px |
| `--accent` | `#0E7C5A` | singurul accent: smarald (ore libere, programare confirmată, link activ) |
| `--accent-wash` | `#E4F1EA` | fundalul orelor libere / selectate |
| `--danger` | `#B3261E` | doar erori și anulări, niciodată decor |

Modul întunecat există doar în panoul aplicației (opțional), nu pe site-ul de prezentare.

## Spațiere și grilă
- Scară fluidă: 4, 8, 12, 16, 24, 32, 48, 72, 112, 160px, secțiunile folosind `clamp()`.
- Container: max 1240px, margini laterale de 24px pe telefon și 48px pe desktop.
- Grilă de 12 coloane. Pe secțiunile principale textul stă pe 7 coloane, produsul pe 5.

## Forme
- **Linii în loc de cutii:** separatoare de 1px `--rule`, fără carduri cu umbră pe site.
- **Colțuri:** 10px la butoane și câmpuri, 16px la panourile de produs. Fără pastile rotunde peste tot.
- **Rânduri numerotate** (01, 02, 03…) cu o etichetă scurtă în dreapta, pentru funcții și pași.
- **Produsul e eroul:** capturi reale de interfață (widget, calendar, panou) desenate în cod, nu imagini.

## Sistemul de ilustrații: „hârtie tăiată”
- **Tehnică:** straturi de hârtie mată tăiată, cu fibră vizibilă și margini ușor neregulate. Singurul indiciu de adâncime e o umbră scurtă sub fiecare strat.
- **Paletă:** hârtie negru-cerneală, gri cald, alb-hârtie, smaraldul ca accent și o singură notă de alamă (clopoțelul de recepție).
- **Motive:** clopoțelul de pe birou, telefonul la 23:14, luna, pagina de calendar cu o oră completată, ușa de cabinet. Fără oameni.
- **Producție:** imagini generate (Z-Image), curățate și exportate PNG; textura e completată cu filtru SVG `feTurbulence` acolo unde e nevoie.
- **Tipografia se leagă de ilustrații** prin cifre: ora „23:14” apare și ca text mare în pagină.

## Mișcare
- O singură secvență-semnătură pe pagina principală: un pacient scrie în widget, Vizzo propune ore, pacientul alege, iar programarea „zboară” în calendarul recepției, în coloana medicului. Se face cu GSAP timeline și pornește la scroll.
- În rest doar mișcări discrete: linii care se desenează, numere care se schimbă, 150–250ms, `ease-out`.
- `prefers-reduced-motion`: secvența se afișează direct în starea finală.

## Interzis
Inter, Roboto, gradiente mov sau albastre de „AI”, grile de 3 carduri cu iconițe, iconițe strălucitoare, blob-uri, sticlă, etichete mici cu majuscule deasupra titlurilor, text de umplutură, statistici sau recenzii inventate, fotografii stock cu oameni.
