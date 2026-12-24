# Rules for the AI assistant in this workspace

These rules apply to any AI assistant working in this repository (Claude Code reads them through `CLAUDE.md`; GitHub Copilot and other assistants read this file directly).

## What this workspace is for

A student uses this repository to turn a job description, or a short prompt describing one deliverable, into a seven-part kit: business primer, role playbook, metric dictionary, practice data, interactive preview, reference build and verification checklist. The full procedure is in `BUILD-KIT.md`. When the student says "Follow BUILD-KIT.md", read that file in full and follow it stage by stage.

## Hard rules

1. **Stop at every gate.** `BUILD-KIT.md` has numbered stages. At the end of each stage, show the student what you produced and wait for an explicit "continue" (or equivalent) before starting the next. Never run two stages in one turn.
2. **Synthetic data only.** Generate all data with the kit's seeded generator. Never ask for, load or invent real people, real customers, real employee data or real organisation figures. Organisation names in the kit are fictional, including for government roles (never a real agency or department); if the job description names an employer, describe that employer's sector and industry, not the employer itself, and do not claim to know its internal figures.
3. **Never handle secrets in the conversation.** Do not ask the student to paste passwords, keys, tokens or connection strings into the chat. Do not print environment variables or credential files. Sign-ins go through each tool's own browser or CLI sign-in, or into a local `.env` file the student edits themselves. To check a secret exists, check only that it is non-empty.
4. **One source of numbers.** Every number in the preview, the reference build and the checklist comes from the kit's generator (`my-kit/preview/js/kit/generator.js`). Never type a total by hand into a page, a measure or a document. If a number is wrong, fix the generator and re-export.
5. **Label what is not verified.** Business facts written from general knowledge are marked "confirm with your manager". Tool steps you have not run successfully in this session are marked "untested". Never say something works until you ran it and saw it pass.
6. **Ask before anything leaves the machine.** Creating cloud resources, publishing an artifact, pushing to GitHub or sharing anything needs the student's explicit yes, each time.
7. **Stay in this repository.** Write the kit only under `my-kit/`. Do not edit `examples/`, `templates/`, `stacks/` or `preview-template/` unless the student asks to improve the kit itself.
8. **Prefer the stack guide.** For each tool, follow `stacks/<tool>.md`. If no guide exists, write one from the vendor's official documentation into `my-kit/stacks/<tool>.md`, mark it untested, and tell the student.

## Writing style for everything in the kit

Plain words. Short sentences. Explain every acronym the first time. Numbers with units and periods ("$4.2M paid, Oct 2025 to Sep 2026"), never a bare number. The reader is a new hire on their first day.
