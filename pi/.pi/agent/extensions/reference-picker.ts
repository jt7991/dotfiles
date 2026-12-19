import type { ExtensionAPI, ExtensionCommandContext } from "@mariozechner/pi-coding-agent";
import { CustomEditor, DynamicBorder } from "@mariozechner/pi-coding-agent";
import {
	Container,
	SelectList,
	Text,
	fuzzyFilter,
	type AutocompleteItem,
	type AutocompleteProvider,
	type AutocompleteSuggestions,
	type SelectItem,
} from "@mariozechner/pi-tui";

const DOCS_ROOT = "/Users/jacobtraunero/notes";
const MAX_ITEMS = 100;
const MAX_SUGGESTIONS = 20;

type PullRequest = {
	number: number;
	title: string;
	state: string;
	url: string;
	author?: { login?: string };
	updatedAt?: string;
};

type PickItem = {
	value: string;
	label: string;
	description?: string;
};

function appendReference(ctx: { ui: { getEditorText(): string; pasteToEditor(text: string): void } }, reference: string): void {
	const currentText = ctx.ui.getEditorText();
	const prefix = currentText.length === 0 || /\s$/.test(currentText) ? "" : " ";
	ctx.ui.pasteToEditor(`${prefix}${reference}`);
}

function formatRelativeDocsPath(path: string): string {
	return path.startsWith(`${DOCS_ROOT}/`) ? path.slice(DOCS_ROOT.length + 1) : path;
}

function formatDocsReference(path: string): string {
	return `@${path}`;
}

function formatDocsItem(path: string): PickItem {
	const relativePath = formatRelativeDocsPath(path);
	return {
		value: formatDocsReference(path),
		label: relativePath,
		description: path,
	};
}

function formatPrItem(pullRequest: PullRequest): PickItem {
	const author = pullRequest.author?.login ? ` by ${pullRequest.author.login}` : "";
	return {
		value: pullRequest.url,
		label: `#${pullRequest.number} ${pullRequest.title}`,
		description: `[${pullRequest.state.toLowerCase()}]${author}`,
	};
}

function filterPickItems(items: PickItem[], query: string): PickItem[] {
	if (!query.trim()) {
		return items.slice(0, MAX_SUGGESTIONS);
	}

	return fuzzyFilter(items, query, (item) => `${item.label} ${item.description ?? ""}`).slice(0, MAX_SUGGESTIONS);
}

function toAutocompleteItem(item: PickItem): AutocompleteItem {
	return {
		value: item.value,
		label: item.label,
		description: item.description,
	};
}

function docsToken(textBeforeCursor: string): string | undefined {
	const match = textBeforeCursor.match(/(?:^|[ \t])docs:([^\s]*)$/);
	return match?.[1];
}

function prToken(textBeforeCursor: string): string | undefined {
	const match = textBeforeCursor.match(/(?:^|[ \t])pr:([^\s]*)$/);
	return match?.[1];
}

function isReferenceAutocompleteContext(textBeforeCursor: string): boolean {
	return /(?:^|[ \t])(?:docs:|pr:)[^\s]*$/.test(textBeforeCursor);
}

class ReferencePickerEditor extends CustomEditor {
	override handleInput(data: string): void {
		super.handleInput(data);

		const lines = this.getText().split("\n");
		// Safe because ReferencePickerEditor extends Pi's Editor, which owns cursor state and the autocomplete request method.
		const editorState = this as unknown as { state?: { cursorLine: number; cursorCol: number }; requestAutocomplete?: (options: { force: boolean; explicitTab: boolean }) => void };
		const cursorLine = editorState.state?.cursorLine ?? 0;
		const cursorCol = editorState.state?.cursorCol ?? 0;
		const currentLine = lines[cursorLine] ?? "";
		const textBeforeCursor = currentLine.slice(0, cursorCol);

		if (!this.isShowingAutocomplete() && isReferenceAutocompleteContext(textBeforeCursor)) {
			editorState.requestAutocomplete?.({ force: false, explicitTab: false });
		}
	}
}

async function listDocs(pi: ExtensionAPI, cwd: string): Promise<string[]> {
	const result = await pi.exec(
		"find",
		[DOCS_ROOT, "-type", "f", "-not", "-path", "*/.git/*", "-not", "-path", "*/node_modules/*"],
		{ cwd, timeout: 10_000 },
	);
	if (result.code !== 0) {
		throw new Error(result.stderr.trim() || `find exited with ${result.code}`);
	}

	return result.stdout
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean)
		.sort((left, right) => left.localeCompare(right));
}

async function listPullRequests(pi: ExtensionAPI, cwd: string): Promise<PullRequest[]> {
	const result = await pi.exec(
		"gh",
		[
			"pr",
			"list",
			"--state",
			"all",
			"--limit",
			String(MAX_ITEMS),
			"--json",
			"number,title,state,url,author,updatedAt",
		],
		{ cwd, timeout: 10_000 },
	);
	if (result.code !== 0) {
		throw new Error(result.stderr.trim() || `gh pr list exited with ${result.code}`);
	}

	return JSON.parse(result.stdout) as PullRequest[];
}

async function pickReference(ctx: ExtensionCommandContext, title: string, items: PickItem[]): Promise<string | null> {
	if (items.length === 0) {
		ctx.ui.notify(`${title}: no items found`, "warning");
		return null;
	}

	const selectItems: SelectItem[] = items.map((item) => ({
		value: item.value,
		label: item.label,
		description: item.description,
	}));

	return ctx.ui.custom<string | null>((tui, theme, _keybindings, done) => {
		const container = new Container();
		container.addChild(new DynamicBorder((text: string) => theme.fg("accent", text)));
		container.addChild(new Text(theme.fg("accent", theme.bold(title)), 1, 0));

		const selectList = new SelectList(selectItems, Math.min(selectItems.length, 15), {
			selectedPrefix: (text: string) => theme.fg("accent", text),
			selectedText: (text: string) => theme.fg("accent", text),
			description: (text: string) => theme.fg("muted", text),
			scrollInfo: (text: string) => theme.fg("dim", text),
			noMatch: (text: string) => theme.fg("warning", text),
		});
		selectList.onSelect = (item) => done(item.value);
		selectList.onCancel = () => done(null);
		container.addChild(selectList);
		container.addChild(new Text(theme.fg("dim", "↑↓ navigate • type to filter • enter select • esc cancel"), 1, 0));
		container.addChild(new DynamicBorder((text: string) => theme.fg("accent", text)));

		return {
			render: (width: number) => container.render(width),
			invalidate: () => container.invalidate(),
			handleInput: (data: string) => {
				selectList.handleInput?.(data);
				tui.requestRender();
			},
		};
	});
}

function createReferenceAutocompleteProvider(
	current: AutocompleteProvider,
	getDocs: () => Promise<PickItem[] | undefined>,
	getPullRequests: () => Promise<PickItem[] | undefined>,
): AutocompleteProvider {
	return {
		async getSuggestions(lines, cursorLine, cursorCol, options): Promise<AutocompleteSuggestions | null> {
			const currentLine = lines[cursorLine] ?? "";
			const textBeforeCursor = currentLine.slice(0, cursorCol);

			const docsQuery = docsToken(textBeforeCursor);
			if (docsQuery !== undefined) {
				const docs = await getDocs();
				if (options.signal.aborted || !docs) {
					return current.getSuggestions(lines, cursorLine, cursorCol, options);
				}

				const items = filterPickItems(docs, docsQuery).map(toAutocompleteItem);
				return items.length > 0 ? { prefix: `docs:${docsQuery}`, items } : null;
			}

			const pullRequestQuery = prToken(textBeforeCursor);
			if (pullRequestQuery !== undefined) {
				const pullRequests = await getPullRequests();
				if (options.signal.aborted || !pullRequests) {
					return current.getSuggestions(lines, cursorLine, cursorCol, options);
				}

				const items = filterPickItems(pullRequests, pullRequestQuery).map(toAutocompleteItem);
				return items.length > 0 ? { prefix: `pr:${pullRequestQuery}`, items } : null;
			}

			return current.getSuggestions(lines, cursorLine, cursorCol, options);
		},

		applyCompletion(lines, cursorLine, cursorCol, item, prefix) {
			return current.applyCompletion(lines, cursorLine, cursorCol, item, prefix);
		},

		shouldTriggerFileCompletion(lines, cursorLine, cursorCol) {
			return current.shouldTriggerFileCompletion?.(lines, cursorLine, cursorCol) ?? true;
		},
	};
}

export default function (pi: ExtensionAPI): void {
	pi.on("session_start", (_event, ctx) => {
		ctx.ui.setEditorComponent((tui, theme, keybindings) => new ReferencePickerEditor(tui, theme, keybindings));

		let docsPromise: Promise<PickItem[] | undefined> | undefined;
		let pullRequestsPromise: Promise<PickItem[] | undefined> | undefined;

		const getDocs = async (): Promise<PickItem[] | undefined> => {
			docsPromise ||= listDocs(pi, ctx.cwd)
				.then((paths) => paths.map(formatDocsItem))
				.catch((error: unknown) => {
					ctx.ui.notify(`reference-picker docs failed: ${error instanceof Error ? error.message : String(error)}`, "error");
					return undefined;
				});
			return docsPromise;
		};

		const getPullRequests = async (): Promise<PickItem[] | undefined> => {
			pullRequestsPromise ||= listPullRequests(pi, ctx.cwd)
				.then((pullRequests) => pullRequests.map(formatPrItem))
				.catch((error: unknown) => {
					ctx.ui.notify(`reference-picker PRs failed: ${error instanceof Error ? error.message : String(error)}`, "error");
					return undefined;
				});
			return pullRequestsPromise;
		};

		ctx.ui.addAutocompleteProvider((current) => createReferenceAutocompleteProvider(current, getDocs, getPullRequests));
	});

	pi.registerCommand("docs", {
		description: "Pick a file from ~/notes and insert it into the editor",
		handler: async (args, ctx) => {
			try {
				const docs = await listDocs(pi, ctx.cwd).then((paths) => paths.map(formatDocsItem));
				const filteredDocs = args.trim() ? filterPickItems(docs, args.trim()) : docs.slice(0, MAX_ITEMS);
				const reference = await pickReference(ctx, "Pick a doc", filteredDocs);
				if (reference) {
					appendReference(ctx, reference);
				}
			} catch (error) {
				ctx.ui.notify(`reference-picker docs failed: ${error instanceof Error ? error.message : String(error)}`, "error");
			}
		},
	});

	pi.registerCommand("pr", {
		description: "Pick a GitHub PR and insert its URL into the editor",
		handler: async (args, ctx) => {
			try {
				const pullRequests = await listPullRequests(pi, ctx.cwd).then((items) => items.map(formatPrItem));
				const filteredPullRequests = args.trim() ? filterPickItems(pullRequests, args.trim()) : pullRequests;
				const reference = await pickReference(ctx, "Pick a PR", filteredPullRequests);
				if (reference) {
					appendReference(ctx, reference);
				}
			} catch (error) {
				ctx.ui.notify(`reference-picker PRs failed: ${error instanceof Error ? error.message : String(error)}`, "error");
			}
		},
	});
}
