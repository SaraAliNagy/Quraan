import { config as reactConfig } from "@workspace/eslint-config/react-internal";

export default [
  ...reactConfig,
  {
    settings: {
      react: {
        version: "19.0",
      },
    },
  },
];
