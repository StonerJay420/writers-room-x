# Contributing to Writers’ Room X

Thanks for your interest in contributing! This document describes how to
set up your development environment, run tests, and follow the project's
coding standards.

## Development Setup

1. **Clone the repository** and create a virtual environment:

   ```bash
   git clone <your-fork-url> writers-room-x
   cd writers-room-x
   python3 -m venv venv
   source venv/bin/activate
   ```

2. **Install backend dependencies**:

   ```bash
   pip install -r api/requirements.txt
   ```

3. **Install frontend dependencies**:

   ```bash
   cd ui
   npm install
   cd ..
   ```

4. **Set environment variables** – copy `.env.example` to `.env` and fill
   in any necessary values (especially `OPENROUTER_API_KEY` for LLM
   enabled features).

5. **Start services** – for local dev you can run the API and UI
   separately:

   ```bash
   # Start the API
   uvicorn api/app.main:app --reload
   # In another shell, start the UI
   cd ui
   npm run dev
   ```

Alternatively, use `docker compose up -d --build` to run all services.

## Testing

The project uses `pytest` for backend tests. To execute the test suite:

```bash
pytest -q api/tests
```

Before opening a pull request, ensure that your changes do not break
existing tests and, if applicable, add new tests covering your changes.

## Branching Strategy

* Use feature branches named `feature/<brief-description>` for new
  functionality.
* Use `fix/<brief-description>` for bug fixes.
* Submit pull requests against the `main` branch. Provide a clear
  description of your changes and reference related issues or prompts.

## Linting & Style

* Follow [PEP 8](https://www.python.org/dev/peps/pep-0008/) for Python code.
* Use TypeScript for the frontend and run `npm run lint` (if configured)
  before submitting.
* Write docstrings for new modules and functions.
* Do not commit secrets or API keys. Use environment variables and add
  new secret names to `.gitignore` when appropriate.

## Commit Messages

Write concise commit messages that describe the motivation of the change.
When fixing a prompt or adding features, reference the prompt number in
your message, e.g. `feat: implement Plot Twister agent (prompt 35)`.

## Reporting Issues

If you encounter bugs or unexpected behavior, please open an issue with
steps to reproduce and any relevant logs. Include your environment details
(operating system, Python/Node versions).