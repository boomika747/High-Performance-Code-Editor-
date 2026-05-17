# High-Performance Code Editor

A browser-based code editor demonstrating complex keyboard event handling, state management, and performance optimization.

## Features
- Custom keyboard shortcuts (Save, Undo, Redo, Toggle Comments, Chord shortcuts).
- Cross-platform support (Ctrl/Cmd).
- Undo/redo state management stack.
- Real-time event debugging dashboard.

## Setup & Run

1. Clone the repository.
2. Ensure you have Docker and Docker Compose installed.
3. Copy `.env.example` to `.env` (optional).
4. Run the application using Docker Compose:
   ```bash
   docker-compose up --build -d
   ```
5. Access the application at `http://localhost:3000`.

## Architecture
- **Vanilla JavaScript**: Used for high performance without virtual DOM overhead.
- **Event Delegation & Throttling**: Efficiently handle keyboard events and debounce expensive operations like syntax highlighting.
