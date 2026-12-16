// Pull request checks: the deploy's own build and check steps. The build is a tarball, so nothing is published.
import { checks } from "@olivervea/pipelines";
import { GITHUB_TOKEN } from "./shared";
import { build, source } from "./steps/build";
import { check } from "./steps/check";

export const ci = checks({
  description: "Builds the nginx image like a deploy does (kaniko, to a tarball), checks the page's local links and lints the chart with the beta and prod settings; publishes nothing.",
  secrets: [GITHUB_TOKEN],
})
  .stage([source, from => ({ repo: from.input.repo, sha: from.input.sha })])
  .stage(build, check);
