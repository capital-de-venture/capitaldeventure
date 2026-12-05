# capital de venturé

astro + tailwind css v4 + typescript, deployed on vercel.

    npm install
    npm run dev

## contact form
`/api/contact` saves each pitch to turso and emails it to capitaldeventure@gmail.com via resend.
set these environment variables (locally in a `.env` file, and in vercel under settings, environment variables):

    TURSO_DATABASE_URL
    TURSO_AUTH_TOKEN
    RESEND_API_KEY

see `.env.example`. do not commit `.env`.
