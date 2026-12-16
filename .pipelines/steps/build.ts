import { steps } from "@olivervea/pipelines";
import { GITHUB_TOKEN, REGISTRY_MAP } from "../shared";

// Shared by the deploy and the pull request checks.
export const source = steps.gitHubSource({
  name: "source",
  description: "Fetches the pushed commit from GitHub.",
  token: GITHUB_TOKEN,
});

export const build = steps.imageBuild({
  name: "build",
  description: "Builds the nginx image with the page baked in, with kaniko.",
  repository: "homelab-dashboard",
  registryMap: REGISTRY_MAP,
  timeoutSeconds: 900,
});
