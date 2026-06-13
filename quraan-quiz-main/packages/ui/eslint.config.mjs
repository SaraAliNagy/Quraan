import { config as reactConfig } from "@workspace/eslint-config/react-internal";

export default [
  ...reactConfig,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react-hooks/exhaustive-deps": "off",
    },
  },
];
