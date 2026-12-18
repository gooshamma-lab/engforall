"use client";
import { createAuthClient } from "better-auth/react";
import { usernameClient, inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [
    usernameClient(),
    inferAdditionalFields({
      user: {
        role: { type: "string", input: false },
        birthYear: { type: "number", required: false },
        guardianConsent: { type: "boolean", required: false },
        marketingConsent: { type: "boolean", required: false },
      },
    }),
  ],
});
