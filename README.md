# UpajInfo

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Run the FastAPI backend

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

The database tables are created when the server starts. The API is available at
`http://localhost:8000`; interactive API documentation is at
`http://localhost:8000/docs`. Alternatively, start with `uvicorn app:app --reload`.

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the backend to enable the
admin login. `FRONTEND_ORIGINS` can override the default Vite origins
(`http://localhost:5173,http://localhost:4173`) as a comma-separated list.

The backend creates and uses a SQLite database at `./upajinfo.db` by default.
Set `DATABASE_URL` to use another SQLAlchemy database URL. User accounts,
products, authentication sessions, and chat messages persist between restarts.
