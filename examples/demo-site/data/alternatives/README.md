# Alternatives data

Alternatives pages. Facts come from each company's own pricing or home page on the date in `checked`; a missing fact says so instead of guessing. Sites we make have "ours": true.

One file per category: its name, description and comparison columns, its products, and its "alternatives to X" pages. Written by `services/directory` (`apply`); read at build by `app/alternatives/data.ts`.
