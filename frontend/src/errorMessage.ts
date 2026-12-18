// fetch throws TypeError when the server is unreachable (or CORS-blocked); res.json() throws SyntaxError on an empty/HTML error body.
export const errorMessage = (err: unknown, fallback: string) =>
  err instanceof TypeError || err instanceof SyntaxError
    ? 'The server is unavailable right now. Please try again in a few minutes.'
    : err instanceof Error ? err.message : fallback;
