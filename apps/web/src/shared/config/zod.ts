import { z } from "zod";

// Zod tests whether it can compile code as text, which the Content-Security-Policy
// reports on every page. It works without that, and this must run before the first schema.
if (typeof window !== "undefined") z.config({ jitless: true });
