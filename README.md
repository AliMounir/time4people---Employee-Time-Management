# Time4People – Zeiterfassung & Urlaub für kleine Teams

Ein freundliches, modernes HR-Tool für **kleine EU-Unternehmen**: Arbeitszeiten erfassen, Urlaub beantragen, Freigaben erteilen. Ohne Enterprise-Overhead.

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

<!-- Screenshot des Dashboards einfügen -->

## Funktionen

- **Dashboard:** Verfügbarkeit, offene Freigaben, Timesheet- und Urlaubssignale auf einen Blick
- **Timesheets:** tägliche, wöchentliche und monatliche Erfassung
- **Teamkalender** mit Urlaubs- und Feiertagsstatus
- **Urlaubsanträge** mit Resturlaub
- **Mitarbeiterverzeichnis** und einfache Organigramm-Ansicht
- **Freigabe-Queue** mit konfigurierbaren Freigaberegeln

## Technik

| Baustein | Umsetzung |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind |
| Daten | Supabase/Postgres: Schema in `supabase/schema.sql`, Testdaten in `supabase/seed.sql` |
| Typen | Gemeinsame Domänentypen in `lib/types.ts` |

## Lokal starten

```bash
npm install
cp .env.example .env.local   # Supabase-URL und Anon-Key eintragen
npm run dev
```

Das Schema und die Seed-Daten führst du einmal im Supabase SQL-Editor aus.

## Nächste Schritte

- Row-Level-Security je Rolle (Mitarbeitende, Teamleitung, HR)
- Export für die Lohnabrechnung (CSV/DATEV)
