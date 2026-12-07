import { defineConfig } from "vitest/config";

//Testene bruger deres egen database, så de aldrig ændrer i de rigtige guides, admins eller blokerede spillere
export default defineConfig({
    test: {
        env: { MONGODB_URI: "mongodb://127.0.0.1:27017/deadlock-test" },
    },
});
