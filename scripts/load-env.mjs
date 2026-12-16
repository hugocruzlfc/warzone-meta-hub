// Loads `.env` and then `.env.local` (which wins), matching Next.js precedence.
// Import this module FIRST in any Node entry point that reads DB_* variables.
import { config } from "dotenv";

config({ path: ".env", quiet: true });
config({ path: ".env.local", override: true, quiet: true });
