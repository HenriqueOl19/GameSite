/** Endereço público do site (produção da Vercel), sem barra no fim. */
const PRODUCTION = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = PRODUCTION ? `https://${PRODUCTION.replace(/\/+$/, "")}` : "https://game-site-blush-five.vercel.app";
export const SITE_NAME = "SavePoint";
