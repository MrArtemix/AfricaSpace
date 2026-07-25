import { config } from "dotenv";
import { resolve } from "path";

// Load from api/.env (two levels up from __tests__/)
config({ path: resolve(import.meta.dirname, "../../.env") });
