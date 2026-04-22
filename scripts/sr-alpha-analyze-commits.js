/**
 * Wraps `@semantic-release/commit-analyzer`. On `alpha`, forces release type
 * `patch` so only the prerelease counter increments (e.g. 0.0.1-alpha.1 → …-alpha.2).
 *
 * Without this, a `feat!:` commit with no prior tags would produce 1.0.0-alpha.1
 * because semantic-release applies the full semver bump before adding the channel.
 */
import { analyzeCommits as defaultAnalyzeCommits } from "@semantic-release/commit-analyzer";

export async function analyzeCommits(pluginConfig, context) {
	const type = await defaultAnalyzeCommits(pluginConfig, context);

	if (context.branch?.name !== "alpha" || !type) {
		return type;
	}

	return "patch";
}
