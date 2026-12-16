// Every push goes beta, then prod.
import { pipeline, steps } from "@olivervea/pipelines";
import * as M from "./models";
import { BETA_SET, HOST_KEY, SSH_PRIVATE_KEY } from "./shared";
import { betaTest } from "./steps/beta-test";
import { build, source } from "./steps/build";
import { check } from "./steps/check";
import { prodTest } from "./steps/prod-test";

export { ci } from "./ci";

const deployBeta = steps.helmDeployOverSsh({
  name: "deploy-beta",
  env: "beta",
  description: "Deploys the image to apps-beta with Helm, without an ingress, and checks it serves.",
  host: "oliver@bulwark-m2",
  hostKey: HOST_KEY,
  sshKey: SSH_PRIVATE_KEY,
  release: "homelab-dashboard",
  namespace: "apps-beta",
  chart: "helm",
  set: BETA_SET,
  healthUrl: "http://homelab-dashboard.apps-beta.svc.cluster.local/",
  timeoutSeconds: 600,
});

const deployProd = steps.helmDeployOverSsh({
  name: "deploy-prod",
  env: "prod",
  description: "Deploys the image to apps with Helm and checks it serves.",
  host: "oliver@bulwark-m2",
  hostKey: HOST_KEY,
  sshKey: SSH_PRIVATE_KEY,
  release: "homelab-dashboard",
  namespace: "apps",
  chart: "helm",
  healthUrl: "http://homelab-dashboard.apps.svc.cluster.local/",
  timeoutSeconds: 600,
});

export default pipeline({
  name: "homelab-dashboard",
  description: "Build the nginx image with kaniko and check the page and chart, deploy to apps-beta and check it serves this commit, then deploy the same image to apps and check it through the ingress. deployTo=beta stops after beta.",
  input: M.DeployRequest,
})
  .onPush(e => ({ repo: e.repository.full_name, sha: e.after, deployTo: "prod" }))
  .stage({ systemName: "source", displayName: "Source" }, [source, from => ({ repo: from.input.repo, sha: from.input.sha })])
  .stage({ systemName: "build", displayName: "Build and check" }, build, check)
  .stage({ systemName: "beta", displayName: "Beta" }, deployBeta)
  .stage({ systemName: "beta-test", displayName: "Beta test" }, betaTest)
  .when({ deployTo: "prod" }, p => p
    .stage({ systemName: "prod", displayName: "Production" }, deployProd)
    .stage({ systemName: "prod-test", displayName: "Production test" }, [prodTest, from => ({ source: from.source, release: from["deploy-prod"] })]));
