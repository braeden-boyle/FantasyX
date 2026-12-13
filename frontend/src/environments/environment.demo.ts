// The demo-only build (npm run build:demo), for hosting the demo with no backend, as on Vercel.
// Every visit opens the demo league, and there's no import page or Exit demo to leave it by.
export const environment = {
  production: true,
  // Never called: the demo interceptor answers every request the demo makes.
  apiBaseUrl: '',
  demoOnly: true,
};
