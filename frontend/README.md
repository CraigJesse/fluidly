# Fluidly frontend

Fluidly is the React and Vite interface for the blood donation tracking system. The homepage shows partner blood banks and live stock; signed-in users get role-specific donor, requester, or blood bank admin pages.

## Run locally

From this directory, install dependencies and start Vite:

```sh
npm install
npm run dev
```

The Vite development server proxies `/api` to the PHP service at `http://localhost:8000` by default. Set `VITE_API_URL` in `.env.local` to a different API base URL (including `/api`). The PHP backend and MySQL database setup is documented in the repository [README](../README.md).

## Available commands

```sh
npm run dev      # start the local development server
npm run build    # create the production bundle in dist/
npm run preview  # serve the production bundle locally
npm run lint     # check the frontend source with ESLint
```

For Vercel or Netlify deployment, set the project root to `frontend` and configure `VITE_API_URL` for the deployed PHP API.
