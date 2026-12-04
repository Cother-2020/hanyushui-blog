import rss from "@astrojs/rss";
import { getSortedPosts } from "@utils/content-utils";
import { url } from "@utils/url-utils";
import type { APIContext } from "astro";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { siteConfig } from "@/config";

const parser = new MarkdownIt();

// Keep published IDs stable when article links move to the canonical domain.
const legacyGuids = new Map([
	["expressive-code", "https://fuwari.vercel.app/posts/expressive-code/"],
	["guide", "https://fuwari.vercel.app/posts/guide/"],
	["markdown", "https://fuwari.vercel.app/posts/markdown/"],
	["markdown-extended", "https://fuwari.vercel.app/posts/markdown-extended/"],
	[
		"pve-vm-disk-shrink-migration",
		"https://fuwari.vercel.app/posts/pve-vm-disk-shrink-migration/",
	],
	["video", "https://fuwari.vercel.app/posts/video/"],
]);

function stripInvalidXmlChars(str: string): string {
	return str.replace(
		// biome-ignore lint/suspicious/noControlCharactersInRegex: https://www.w3.org/TR/xml/#charsets
		/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g,
		"",
	);
}

export async function GET(context: APIContext) {
	if (!context.site) throw new Error("RSS requires an Astro site URL");

	const blog = await getSortedPosts();

	return rss({
		title: siteConfig.title,
		description: siteConfig.subtitle || "No description",
		site: context.site,
		items: blog.map((post) => {
			const content =
				typeof post.body === "string" ? post.body : String(post.body || "");
			const cleanedContent = stripInvalidXmlChars(content);
			const legacyGuid = legacyGuids.get(post.slug);
			return {
				title: post.data.title,
				pubDate: post.data.published,
				description: post.data.description || "",
				link: url(`/posts/${post.slug}/`),
				// IDs above are fixed, XML-safe literals from the published feed.
				customData: legacyGuid
					? `<guid isPermaLink="false">${legacyGuid}</guid>`
					: undefined,
				content: sanitizeHtml(parser.render(cleanedContent), {
					allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
				}),
			};
		}),
		customData: `<language>${siteConfig.lang}</language>`,
	});
}
