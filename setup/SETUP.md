# Set up your AI workspace

Follow these steps in order. Each one ends with a check. Do not move on until the check passes. Allow about two hours the first time.

This guide sets up the **base workspace** that every student needs. The tools for your particular job (Snowflake, BigQuery, Fabric, Tableau and so on) come later: the build file works them out from your job description and gives you a setup guide for exactly those tools.

## What you need before you start

- A Windows 10/11 or macOS computer you can install software on.
- A free [GitHub](https://github.com) account.
- An AI coding assistant. The kit is written for **Claude Code** (needs a paid Claude plan). **GitHub Copilot** agent mode in VS Code also works with the same files. Check current prices on each vendor's site.
- Your target job description as text, or a one-line description of what you want to build.

## Step 1. Install VS Code

Download and install [Visual Studio Code](https://code.visualstudio.com/).

**Check:** VS Code opens.

## Step 2. Install Git and tell it who you are

Install [Git](https://git-scm.com/downloads). On Windows, accept the defaults; this also installs Git Bash. Then open a terminal (in VS Code: **Terminal > New Terminal**) and run, with your own name and email:

```
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

**Check:** `git --version` prints a version number.

## Step 3. Install Node.js

Install the current **LTS** version of [Node.js](https://nodejs.org/) (version 22 or later). The kit's scripts and several AI tool connections run on it.

**Check:** `node --version` prints v22 or higher, and `npx --version` prints a version number.

## Step 4. Install Python

Install [Python](https://www.python.org/downloads/) **3.12**. On Windows, tick **"Add python.exe to PATH"** on the first installer screen. Python 3.12 is the safe choice: dbt and some cloud tools may not support the newest Python yet.

**Check:** `python --version` (or `python3 --version` on macOS) prints 3.12.x.

## Step 5. Get your own copy of this kit

1. On the kit's GitHub page, click **Use this template > Create a new repository** (or **Fork**). Name it, for example, `my-data-kit`. Keep it **private** while you work.
2. Copy it to your computer:

   ```
   git clone https://github.com/<your-account>/my-data-kit.git
   cd my-data-kit
   ```

3. In VS Code, choose **File > Open Folder** and open that folder.

**Check:** the VS Code file list shows `BUILD-KIT.md`, `setup/`, `stacks/` and `templates/`.

## Step 6. Install and sign in to your AI assistant

**Claude Code (recommended).** In VS Code, open **Extensions** (Ctrl+Shift+X), search for **Claude Code**, install it, then open it from the side bar and sign in with your Claude account. Follow the official [Claude Code documentation](https://docs.claude.com/en/docs/claude-code/overview) if the steps differ.

**GitHub Copilot (alternative).** Install the **GitHub Copilot** extension, sign in, open the Copilot chat and switch it to **Agent** mode.

**Check:** ask the assistant:

> What are the hard rules in this workspace?

It should describe the rules in `AGENTS.md`: stop at every gate, synthetic data only, never handle secrets, one source of numbers. If it does not mention them, it has not loaded the instruction file; make sure you opened the repository folder itself, not its parent.

## Step 7. Run the workspace check

In the VS Code terminal, from the repository folder:

```
node tools/check-workspace.js
```

**Check:** every line shows PASS. WARN lines are advice, not blockers. Fix any FAIL before continuing; the message says how.

## Step 8. Learn the five ideas you will use every day

| Idea | What it is | Where it is in this kit |
|---|---|---|
| **Instruction file** | A file the AI assistant reads at the start of every session: the house rules | `AGENTS.md`, `CLAUDE.md` |
| **Saved prompt (build file)** | A long, reusable instruction you run instead of retyping | `BUILD-KIT.md` |
| **MCP server** | A connector that lets the AI assistant use a tool directly (run SQL in Snowflake, build a Power BI model). MCP stands for Model Context Protocol | Listed in each `stacks/` guide |
| **Skill** | A packaged set of instructions for one kind of task that the assistant loads when needed | Optional; some stack guides suggest one |
| **Commit** | A saved snapshot of your files in Git, so you can see what changed and undo it | You commit after each stage of the build |

## Step 9. Add your starting point

Fill in **one** of these two files:
- **Job description:** open `job-description/JOB_DESCRIPTION.md`, follow the instructions at the top, and paste your job description below the line.
- **Short prompt:** open `job-description/PROJECT_PROMPT.md` and write what you want built, below the line, for example "A production-grade Power BI dashboard for the insurance claims industry". The assistant will write a draft brief for you to change.

To practise first, copy one of the samples from `job-description/examples/`.

**Check:** run `node tools/check-workspace.js` again. The "Starting point" line now shows PASS.

## Step 10. Start the build

In your AI assistant, type:

> Follow BUILD-KIT.md

The assistant starts at Stage 1 and stops after it to ask you to confirm. From here, the build file guides you.

## When things go wrong

These problems all happened while building the worked example. They are normal.

| What you see | What it usually means | What to do |
|---|---|---|
| A tool connection (MCP server) "timed out" | It took longer to start than the assistant waits, often on first use while it downloads | Retry: in Claude Code type `/mcp` and reconnect; in Copilot restart the server. Running the start command once by hand in the terminal often fixes it |
| The same tool works in Copilot but not in Claude Code (or the other way round) | Each assistant has its own list of tool connections | Check the connection is added to the assistant you are using |
| A local and a cloud version of the same tool get mixed up | Some vendors offer both, with similar names | The stack guide says which one the kit uses. Check the name in your assistant's tool list |
| The assistant "forgets" the plan | The conversation got long | Each stage writes its result to `my-kit/`. Start a new session and say: "Read my-kit/PROGRESS.md and continue Follow BUILD-KIT.md from the next stage" |
| A number in your dashboard does not match the preview | Something in your build differs from the generator | Good: this is what the preview is for. Use the verification checklist to trace it |
