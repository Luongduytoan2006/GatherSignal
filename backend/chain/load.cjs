// Preserve native import() when the CommonJS Nest build runs on Vercel.
exports.passport = () => import('./passport.mjs');
exports.devnet = () => import('./proof.mjs');
